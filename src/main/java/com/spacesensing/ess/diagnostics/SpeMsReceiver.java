package com.spacesensing.ess.diagnostics;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.eclipse.paho.client.mqttv3.*;
import org.eclipse.paho.client.mqttv3.persist.MemoryPersistence;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** 사내 가상 EMS 전용 구독자. 토픽별 최신 원문만 메모리에 보관한다. */
@Service
public class SpeMsReceiver {
    static final String FILTER = "/SSEMS/DTS/DAT/TEST001/+";
    private final String uri;
    private final MqttConnectOptions options = new MqttConnectOptions();
    private final LinkedHashMap<String, Message> latest = new LinkedHashMap<>();
    private final java.util.concurrent.ScheduledExecutorService worker =
            Executors.newSingleThreadScheduledExecutor(r -> new Thread(r, "spems-mqtt"));
    private MqttClient client;
    private volatile String state = "CONFIG_REQUIRED";
    private volatile boolean subscribed;
    private volatile int reasonCode;

    public SpeMsReceiver(@Value("${ess.spems.broker-uri:}") String uri,
                         @Value("${ess.spems.username:}") String username,
                         @Value("${ess.spems.password:}") String password) {
        this.uri = uri;
        options.setMqttVersion(MqttConnectOptions.MQTT_VERSION_3_1_1);
        options.setCleanSession(true);
        options.setConnectionTimeout(5);
        options.setKeepAliveInterval(30);
        if (!username.isBlank()) options.setUserName(username);
        if (!password.isBlank()) options.setPassword(password.toCharArray());
    }

    @PostConstruct
    void start() {
        if (uri.isBlank()) return;
        state = "CONNECTING";
        worker.scheduleWithFixedDelay(this::ensureSubscription, 0, 5, TimeUnit.SECONDS);
    }

    private synchronized void ensureSubscription() {
        try {
            if (client == null) {
                String id = "spems-" + UUID.randomUUID().toString().substring(0, 16);
                client = new MqttClient(uri, id, new MemoryPersistence());
                client.setTimeToWait(5000);
                client.setCallback(new MqttCallback() {
                    public void connectionLost(Throwable cause) {
                        subscribed = false;
                        state = "DISCONNECTED";
                    }
                    public void deliveryComplete(IMqttDeliveryToken token) { }
                    public void messageArrived(String topic, MqttMessage message) {
                        accept(topic, message);
                    }
                });
            }
            if (!client.isConnected()) {
                subscribed = false;
                state = "CONNECTING";
                client.connect(options);
            }
            if (!subscribed) {
                state = "SUBSCRIBING";
                client.subscribe(FILTER, 0);
                subscribed = true;
                reasonCode = 0;
                state = "SUBSCRIBED";
            }
        } catch (MqttException e) {
            reasonCode = e.getReasonCode();
            state = "MQTT_ERROR";
        } catch (IllegalArgumentException e) {
            state = "CONFIG_ERROR";
        }
    }

    void accept(String topic, MqttMessage message) {
        if (message.getPayload().length > 262144) return;
        Message value = new Message(topic, new String(message.getPayload(), StandardCharsets.UTF_8), Instant.now());
        synchronized (latest) {
            if (latest.size() >= 256 && !latest.containsKey(topic)) latest.remove(latest.keySet().iterator().next());
            latest.put(topic, value);
        }
    }

    public Snapshot snapshot() {
        synchronized (latest) {
            return new Snapshot(state, reasonCode, FILTER, List.copyOf(latest.values()));
        }
    }

    @PreDestroy
    synchronized void stop() {
        worker.shutdownNow();
        if (client == null) return;
        try { client.disconnectForcibly(0, 1000, false); } catch (MqttException ignored) { }
        try { client.close(true); } catch (MqttException ignored) { }
    }

    public record Message(String topic, String payload, Instant receivedAt) { }
    public record Snapshot(String state, int reasonCode, String filter, List<Message> messages) { }
}
