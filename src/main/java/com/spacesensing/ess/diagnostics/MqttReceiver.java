package com.spacesensing.ess.diagnostics;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.eclipse.paho.client.mqttv3.*;
import org.eclipse.paho.client.mqttv3.persist.MemoryPersistence;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Autowired;
import com.spacesensing.ess.storage.MeasurementStorage;
import org.springframework.stereotype.Service;

/**
 * MQTT 브로커에 접속하는 클라이언트 브로커 자체는 별도 Mosquitto 프로세스이다.
 * 기본적으로 토픽 경로와 무관하게 원문을 관찰하고, 알려진 CHK/REG 규격만 자동 처리한다.
 * 수신 → 메모리의 최신 메시지 → snapshot() → HTTP API → /test 순서로 화면에 전달한다.
 * PCS/EDGE DAT 원문은 별도 저장 작업자에게 전달하여 측정 이력을 DB에 저장한다.
 */
@Service
public class MqttReceiver {
    private final boolean enabled;
    private final String uri, username, password, plantId, clientId;
    // 연결 재시도와 등록 응답을 한 작업 스레드에서 순서대로 실행한다.999999999999999999999999999999999999999999999999999
    // daemon 스레드는 이 작업만 남았다는 이유로 JVM 종료를 막지 않는다.
    private final ScheduledExecutorService worker = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "mqtt-diagnostics"); t.setDaemon(true); return t;
    });
    // 키는 전체 토픽, 값은 최신 한 건. 같은 토픽이 오면 이전 값을 교체한다.
    // 콜백/HTTP 요청 스레드가 함께 접근하므로 아래 accept/snapshot은 synchronized이다.
    private final Map<String, Received> latest = new LinkedHashMap<>();
    // volatile은 다른 스레드가 변경한 연결 상태를 읽을 때 보이도록 한다.
    private volatile MqttClient client;
    private volatile boolean subscribed;
    private volatile boolean stopping;
    private volatile String state = "DISABLED";
    private volatile int lastReasonCode;
    private long count;
    private long rejected;
    @Value("${ess.mqtt.registry-dir:infra/mqtt/local/plant-registry}")
    private String registryDir = "infra/mqtt/local/plant-registry";
    @Value("${ess.mqtt.all-plants:false}")
    boolean allPlants;
    // 토픽 경로가 바뀌어도 원문 수신이 중단되지 않도록 전체 구독을 기본값으로 둔다.
    @Value("${ess.mqtt.all-topics:true}")
    boolean allTopics = true;
    private long registrationResponses;
    private String registrationError = "";
    private MeasurementStorage storage;

    @Autowired
    void setStorage(MeasurementStorage storage) {
        this.storage = storage;
    }

    // Spring이 application.properties/.env 값을 생성자에 주입한다.
    // Client ID는 로그인 ID와 다르다. 브로커에 동시에 연결되는 클라이언트마다 고유해야 한다.
    public MqttReceiver(@Value("${ess.mqtt.enabled:false}") boolean enabled,
            @Value("${ess.mqtt.broker-uri:}") String uri,
            @Value("${ess.mqtt.username:}") String username,
            @Value("${ess.mqtt.password:}") String password,
            @Value("${ess.mqtt.plant-id:}") String plantId,
            @Value("${ess.mqtt.client-id:}") String clientId) {
        this.enabled=enabled; this.uri=uri; this.username=username; this.password=password;
        this.plantId=plantId;
        this.clientId=clientId.isBlank() ? "ess-"+UUID.randomUUID().toString().substring(0,16) : clientId;
    }

    @PostConstruct
    void start() {
        // 빈 생성과 @Value 주입 완료 후 호출된다. 전체 구독에는 고정 발전소 ID가 필요 없다.
        if (!enabled) return;
        if ((!uri.startsWith("tcp://") && !uri.startsWith("ssl://"))
                || (username.isBlank() && !password.isBlank())
                || (!allTopics && !plantId.matches("[A-Za-z0-9_-]{1,128}"))) {
            state="CONFIG_REQUIRED"; return;
        }
        state="CONNECTING";
        // 최초 즉시 실행, 각 실행이 끝난 후 5초 뒤 재확인. 데이터 발행 주기와는 무관하다.
        worker.scheduleWithFixedDelay(this::connect,0,5,TimeUnit.SECONDS);
    }

    private void connect() {
        if (stopping) return;
        try {
            if (client == null) {
                // MemoryPersistence는 Paho 전송 상태용이며 수신 이력/등록 파일 저장소가 아니다.
                client=new MqttClient(uri,clientId,new MemoryPersistence());
                client.setCallback(new MqttCallback() {
                    public void connectionLost(Throwable cause) { subscribed=false; state="DISCONNECTED"; }
                    public void deliveryComplete(IMqttDeliveryToken token) { }
                    public void messageArrived(String topic, MqttMessage message) {
                        // 원문 관찰은 프로토콜 해석과 분리한다. PTS, DTS, 임의 경로 모두 보관한다.
                        if (allTopics) accept(topic,message);
                        if (matchesTopic(registrationTopics(), topic)) {
                            // 콜백 반환 뒤에도 안전하게 사용할 수 있도록 복사한다.
                            // 콜백에서 동기 publish를 기다리면 Paho 처리와 교착될 수 있어 worker에 넘긴다.
                            byte[] payload = message.getPayload().clone();
                            boolean retained = message.isRetained();
                            worker.execute(() -> respondRegistration(topic, payload, retained));
                        } else if (!allTopics) accept(topic,message);
                    }
                });
                client.setTimeToWait(10000);
            }
            if (!client.isConnected()) {
                subscribed=false; state="CONNECTING";
                MqttConnectOptions options=new MqttConnectOptions();
                // 비어 있으면 MQTT CONNECT에 인증 정보를 넣지 않는다.
                if (!username.isBlank()) options.setUserName(username);
                if (!password.isBlank()) options.setPassword(password.toCharArray());
                options.setMqttVersion(MqttConnectOptions.MQTT_VERSION_3_1_1);
                // cleanSession=true: 재연결 때 다시 구독한다. 오프라인 데이터 재전송을 보장하지 않는다.
                // timeout은 접속 대기 제한, keepAlive는 연결 유지 확인 간격(초)이다.
                options.setCleanSession(true); options.setConnectionTimeout(10); options.setKeepAliveInterval(30);
                client.connect(options);
            }
            if (!subscribed) {
                // QoS 0으로 구독. 중복 구독을 피하려고 전체 구독 시 CHK/REG는 따로 구독하지 않는다.
                state="SUBSCRIBING";
                for (String topic : topics()) client.subscribe(topic,0);
                if (!allTopics) for (String topic : registrationTopics()) client.subscribe(topic,0);
                subscribed=true; lastReasonCode=0; state="SUBSCRIBED";
            }
        } catch (MqttException e) {
            lastReasonCode=e.getReasonCode(); state="CONNECTION_OR_SUBSCRIPTION_ERROR";
        } catch (RuntimeException e) {
            state="CONFIG_ERROR";
        }
    }

    List<String> topics() {
        // #은 일반 토픽 전체. MQTT에서 $로 시작하는 시스템 토픽은 별도 필터가 필요하다.
        // 여기서는 Mosquitto가 사용하는 $SYS/#를 추가한다. 다른 $ 접두사는 추가 설정이 필요하다.
        if (allTopics) return List.of("#", "$SYS/#");
        String prefix="/SMEMS/DTS/";
        String id=allPlants ? "+" : plantId;
        return List.of(prefix+"DAT/"+id+"/PCS",prefix+"DAT/"+id+"/EDGE",
                prefix+"DAT/"+id+"/METER",prefix+"EVT/"+id+"/EDGE");
    }

    private List<String> registrationTopics() {
        // 자동 응답은 문서에서 의미를 아는 DTS/CHK, DTS/REG에만 한정한다.
        // 새 경로의 메시지는 보여주되 이름만 보고 임의 등록/제어 작업을 수행하지 않는다.
        String id=allPlants ? "+" : plantId;
        return List.of("/SMEMS/DTS/CHK/"+id+"/PLANT", "/SMEMS/DTS/REG/"+id+"/PLANT");
    }

    private boolean matchesTopic(List<String> filters, String topic) {
        // 선행 / 때문에 split 결과의 0번은 빈 문자열, 4번이 발전소 ID이다.
        // 이는 문서 규격 처리용 검증이며 전체 토픽 원문 수신에는 적용하지 않는다.
        String[] parts=topic.split("/", -1);
        if(parts.length!=6 || !parts[4].matches("[A-Za-z0-9_-]{1,128}")) return false;
        return filters.stream().anyMatch(filter -> MqttTopic.isMatched(filter,topic));
    }

    private synchronized void respondRegistration(String topic, byte[] payload, boolean retained) {
        // 규격상 요청은 빈 JSON 객체 {}. 구독 시 재전달된 retained 요청으로 등록하지 않는다.
        if (retained || payload.length > 1024 ||
                !new String(payload,StandardCharsets.UTF_8).matches("\\s*\\{\\s*\\}\\s*")) {
            rejected++; return;
        }
        try {
            PlantRegistry registry = new PlantRegistry(java.nio.file.Path.of(registryDir));
            boolean check = topic.contains("/CHK/");
            String requestedPlant=topic.split("/")[4];
            // CHK는 조회, REG는 파일 생성. 실제 요청에 들어 있는 ID를 사용한다.
            boolean value = check ? registry.available(requestedPlant) : registry.register(requestedPlant);
            String json = "{\""+(check ? "available" : "registered")+"\":"+value+"}";
            client.publish(topic.replace("/DTS/", "/STD/"), json.getBytes(StandardCharsets.UTF_8), 0, false);
            registrationResponses++; registrationError = "";
        } catch (Exception e) {
            registrationError = e.getClass().getSimpleName();
            // 저장 실패 시 성공 응답을 보내지 않는다. 오류 종류만 API에 노출한다.
            // 저장 성공 후 응답 전송이 실패하면 파일은 남는다. 저장과 MQTT 응답은 하나의 트랜잭션이 아니다.
        }
    }

    synchronized void accept(String topic, MqttMessage message) {
        // JSON 파싱을 강제하지 않고 UTF-8 텍스트로 보관한다. 바이너리 원본 보존 용도는 아니다.
        // 메시지당 256 KiB, 토픽 256개로 메모리 사용을 제한한다.
        // 새 토픽으로 한도를 넘으면 최초 삽입된 토픽을 제거한다(LRU 캐시가 아님).
        if ((!allTopics && !matchesTopic(topics(),topic)) || message.getPayload().length>262144) { rejected++; return; }
        if (!latest.containsKey(topic) && latest.size()>=256) latest.remove(latest.keySet().iterator().next());
        count++;
        Received received = new Received(topic,new String(message.getPayload(),StandardCharsets.UTF_8),
                Instant.now(),message.isRetained(),message.getQos(),count);
        latest.put(topic, received);
        if (storage != null) storage.submit(topic, received.payload(), received.receivedAt(), received.retained());
    }

    public synchronized Map<String,Object> snapshot() {
        // 화면용 복사본. 실제 수신 토픽과 구독 필터(# 등)는 의미가 다르므로 별도 필드로 제공한다.
        // 계정/비밀번호/브로커 URI는 포함하지 않지만 수신 본문은 포함한다.
        Map<String,Object> result=new LinkedHashMap<>();
        result.put("state",state); result.put("connected",client!=null && client.isConnected());
        result.put("subscribed",subscribed); result.put("plantId",plantId);
        result.put("allPlants",allPlants);
        result.put("allTopics",allTopics);
        result.put("subscriptionFilters",enabled ? topics() : List.of());
        result.put("topics",enabled ? ((allPlants || allTopics) ? List.copyOf(latest.keySet()) : topics()) : List.of()); result.put("reasonCode",lastReasonCode);
        result.put("receivedCount",count); result.put("rejectedCount",rejected);
        result.put("registrationResponses",registrationResponses);
        result.put("registrationError",registrationError);
        if (storage != null) result.put("storage", storage.snapshot());
        result.put("messages",List.copyOf(latest.values())); result.put("serverTime",Instant.now());
        return result;
    }

    @PreDestroy
    void stop() {
        // 앱 종료/DevTools 재시작 시 작업을 중단하고 MQTT 연결을 정리한다.
        stopping=true; worker.shutdownNow();
        MqttClient current=client;
        if(current!=null) {
            try { current.disconnectForcibly(0,1000,false); } catch(MqttException ignored) { }
            try { current.close(true); } catch(MqttException ignored) { }
        }
    }

    // record는 불변 데이터 묶음. receivedAt은 장비 측정 시각이 아닌 서버 도착 시각이다.
    // sequence는 앱 기동 후 수신 순서이며 재시작하면 초기화된다.
    public record Received(String topic,String payload,Instant receivedAt,boolean retained,int qos,long sequence) { }
}
