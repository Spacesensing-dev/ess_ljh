package com.spacesensing.ess.storage;

import jakarta.annotation.PreDestroy;
import java.nio.charset.StandardCharsets;
import java.sql.Statement;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.atomic.AtomicLong;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** 실제 수신 원문과 PCS/EDGE 측정값을 하나의 트랜잭션으로 저장한다. */
@Service
public class MeasurementStorage {
    private static final Logger log = LoggerFactory.getLogger(MeasurementStorage.class);
    private static final Pattern TOPIC = Pattern.compile("^/SMEMS/(?:PTS|DTS)/DAT/([A-Za-z0-9_-]{1,128})/(PCS|EDGE)$");
    private final JdbcTemplate jdbc;
    private final TransactionTemplate transaction;
    private volatile boolean enabled;
    // MQTT 콜백을 DB 대기에서 분리하되 무한 큐로 메모리가 증가하지 않도록 제한한다.
    private final ThreadPoolExecutor writer = new ThreadPoolExecutor(1, 1, 0, TimeUnit.MILLISECONDS,
            new ArrayBlockingQueue<>(1024), task -> {
                Thread thread = new Thread(task, "mqtt-db-writer");
                thread.setDaemon(true);
                return thread;
            });
    private final AtomicLong saved = new AtomicLong();
    private final AtomicLong failed = new AtomicLong();
    private final AtomicLong dropped = new AtomicLong();
    private volatile String lastError = "";
    private volatile Instant lastSavedAt;

    public MeasurementStorage(JdbcTemplate jdbc, PlatformTransactionManager manager,
            @Value("${ess.mqtt.storage.enabled:true}") boolean enabled) {
        this.jdbc = jdbc;
        this.transaction = new TransactionTemplate(manager);
        this.transaction.setTimeout(20);
        this.enabled = enabled;
    }

    public synchronized void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public synchronized void submit(String topic, String payload, Instant receivedAt, boolean retained) {
        // 적재 테스트는 새 PCS/EDGE DAT만 대상으로 한다. 기타 토픽은 기존 /test 원문 표시를 유지한다.
        var match = TOPIC.matcher(topic);
        if (!enabled || retained || !match.matches()) return;
        String plantCode = match.group(1);
        String type = match.group(2);
        try {
            writer.execute(() -> store(topic, payload, receivedAt, plantCode, type));
        } catch (RejectedExecutionException exception) {
            dropped.incrementAndGet();
            lastError = "Storage queue full or stopping";
            log.error("MQTT storage queue rejected a message for {}", topic);
        }
    }

    private void store(String topic, String payload, Instant receivedAt, String plantCode, String type) {
        try {
            var measurement = MeasurementMapper.parse(type, payload);
            transaction.executeWithoutResult(status -> {
                LocalDateTime received = LocalDateTime.ofInstant(receivedAt, ZoneOffset.UTC);
                // 현재 토픽에는 개별 장치 ID가 없으므로 발전소별 유형당 한 대로 등록한다.
                // UNIQUE 키를 이용한 upsert로 재시작/동시 실행에도 기본정보 중복 생성을 막는다.
                jdbc.update("INSERT INTO plant (plantCode,plantName,createdAt) VALUES (?,?,?) "
                        + "ON DUPLICATE KEY UPDATE plantId=plantId", plantCode, plantCode, received);
                Long plantId = jdbc.queryForObject("SELECT plantId FROM plant WHERE plantCode=?", Long.class, plantCode);
                String deviceCode = type + "-01";
                jdbc.update("INSERT INTO device (plantId,deviceCode,deviceType,deviceName,createdAt) VALUES (?,?,?,?,?) "
                        + "ON DUPLICATE KEY UPDATE deviceId=deviceId", plantId, deviceCode, type, type + " 1", received);
                var device = jdbc.queryForMap("SELECT deviceId,deviceType FROM device WHERE plantId=? AND deviceCode=?",
                        plantId, deviceCode);
                if (!type.equals(device.get("deviceType"))) throw new IllegalStateException("Device type conflict");
                Object deviceId = device.get("deviceId");
                Map<String, Object> raw = rawMessage(topic, payload, receivedAt, "SUCCESS");
                raw.put("plantId", plantId);
                raw.put("deviceId", deviceId);
                raw.put("measuredAt", measurement.measuredAt());
                long messageId = insert("mqtt_message", raw);
                Map<String, Object> header = new LinkedHashMap<>(measurement.header());
                header.put("deviceId", deviceId);
                header.put("messageId", messageId);
                header.put("measuredAt", measurement.measuredAt());
                header.put("receivedAt", received);
                long measurementId = insert(type.equals("PCS") ? "pcs_measurement" : "edge_measurement", header);
                for (var child : measurement.children()) {
                    Map<String, Object> values = new LinkedHashMap<>(child.values());
                    values.put("pcsMeasurementId", measurementId);
                    insert(child.table(), values);
                }
            });
            saved.incrementAndGet();
            lastSavedAt = Instant.now();
            lastError = "";
        } catch (RuntimeException exception) {
            failed.incrementAndGet();
            // 접속 정보나 수신 원문이 로그/API에 오류 메시지로 노출되지 않도록 예외 종류만 기록한다.
            lastError = exception.getClass().getSimpleName();
            log.error("MQTT storage failed for {} ({})", topic, lastError);
            try {
                // 본 저장 트랜잭션은 롤백되었다. 실패한 원문만 별도 트랜잭션으로 남긴다.
                transaction.executeWithoutResult(status -> insert("mqtt_message", rawMessage(topic, payload, receivedAt, "FAILED")));
            } catch (RuntimeException rawFailure) {
                log.error("Failed MQTT payload could not be stored ({})", rawFailure.getClass().getSimpleName());
            }
        }
    }

    private Map<String, Object> rawMessage(String topic, String payload, Instant receivedAt, String parseStatus) {
        Map<String, Object> values = new LinkedHashMap<>();
        values.put("topic", topic);
        values.put("payload", payload);
        values.put("payloadBytes", payload.getBytes(StandardCharsets.UTF_8).length);
        values.put("receivedAt", LocalDateTime.ofInstant(receivedAt, ZoneOffset.UTC));
        values.put("parseStatus", parseStatus);
        return values;
    }

    private long insert(String table, Map<String, Object> values) {
        // 테이블/컬럼 이름은 코드 내 매핑으로만 구성한다. 수신 데이터는 전부 바인딩한다.
        String columns = String.join("`,`", values.keySet());
        String placeholders = String.join(",", Collections.nCopies(values.size(), "?"));
        String sql = "INSERT INTO `" + table + "` (`" + columns + "`) VALUES (" + placeholders + ")";
        GeneratedKeyHolder keys = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            int index = 1;
            for (Object value : values.values()) statement.setObject(index++, value);
            return statement;
        }, keys);
        Number key = keys.getKey();
        return key == null ? 0 : key.longValue();
    }

    public Map<String, Object> snapshot() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("enabled", enabled);
        status.put("savedMessages", saved.get());
        status.put("failedMessages", failed.get());
        status.put("droppedMessages", dropped.get());
        status.put("pendingMessages", writer.getQueue().size());
        status.put("activeWrites", writer.getActiveCount());
        status.put("lastSavedAt", lastSavedAt);
        status.put("lastError", lastError);
        return status;
    }

    @PreDestroy
    void stop() {
        writer.shutdown();
        try {
            if (!writer.awaitTermination(30, TimeUnit.SECONDS)) {
                dropped.addAndGet(writer.shutdownNow().size());
                log.error("MQTT storage shutdown exceeded 30 seconds");
            }
        } catch (InterruptedException exception) {
            dropped.addAndGet(writer.shutdownNow().size());
            Thread.currentThread().interrupt();
        }
    }
}
