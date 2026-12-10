package com.spacesensing.ess.diagnostics;

import org.junit.jupiter.api.Test;
import org.eclipse.paho.client.mqttv3.MqttMessage;
import java.net.ServerSocket;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import static org.assertj.core.api.Assertions.*;

class MqttReceiverTest {
    @Test
    // 직접 생성해도 기본 전체 구독이며, JSON이 아닌 원문과 시스템 토픽도 보존한다.
    void defaultsToAllTopicsAndReceivesArbitraryMessages() {
        MqttReceiver receiver=new MqttReceiver(true,"tcp://localhost:1883","","","P1","");
        receiver.accept("test/device",new MqttMessage("hello".getBytes(StandardCharsets.UTF_8)));
        receiver.accept("$SYS/broker/uptime",new MqttMessage());
        receiver.accept("test/oversized",new MqttMessage(new byte[262145]));
        assertThat(receiver.topics()).containsExactly("#","$SYS/#");
        assertThat((List<?>)receiver.snapshot().get("topics")).hasSize(2);
        assertThat(receiver.snapshot().get("receivedCount")).isEqualTo(2L);
        assertThat(receiver.snapshot().get("rejectedCount")).isEqualTo(1L);
        receiver.stop();
    }
    @Test
    void receivesMultiplePlantsButRejectsUnrelatedTopics() {
        MqttReceiver receiver=new MqttReceiver(true,"tcp://localhost:1883","","","P1","");
        receiver.allPlants=true;
        receiver.allTopics=false;
        receiver.accept("/SMEMS/DTS/DAT/P1/PCS",new MqttMessage());
        receiver.accept("/SMEMS/DTS/DAT/P2/PCS",new MqttMessage());
        receiver.accept("/SMEMS/DTS/DAT/+/PCS",new MqttMessage());
        receiver.accept("/SMEMS/DTS/CTL/P2/PCS",new MqttMessage());
        assertThat(receiver.topics()).contains("/SMEMS/DTS/DAT/+/PCS");
        assertThat((List<?>)receiver.snapshot().get("topics")).hasSize(2);
        assertThat(receiver.snapshot().get("receivedCount")).isEqualTo(2L);
        assertThat(receiver.snapshot().get("rejectedCount")).isEqualTo(2L);
        receiver.stop();
    }
    @Test
    void connectsSubscribesAndReceivesFromLocalMqttPeer() throws Exception {
        try (ServerSocket broker=new ServerSocket(0)) {
            CompletableFuture<Void> peer=CompletableFuture.runAsync(()->{
                try(var socket=broker.accept()) {
                    socket.setSoTimeout(8000);
                    var in=socket.getInputStream(); var out=socket.getOutputStream();
                    assertThat(in.read()>>4).isEqualTo(1); packet(in);
                    out.write(new byte[]{0x20,2,0,0}); out.flush();
                    for(int i=0;i<2;i++) {
                        assertThat(in.read()>>4).isEqualTo(8);
                        byte[] subscribe=packet(in);
                        out.write(new byte[]{(byte)0x90,3,subscribe[0],subscribe[1],0}); out.flush();
                    }
                    byte[] topic="/SMEMS/DTS/DAT/PLANT_TEST/PCS".getBytes(StandardCharsets.UTF_8);
                    byte[] json="{\"soc\":84,\"pv_power\":3079}".getBytes(StandardCharsets.UTF_8);
                    int length=2+topic.length+json.length;
                    out.write(0x30); out.write(length); out.write(topic.length>>8); out.write(topic.length);
                    out.write(topic); out.write(json); out.flush();
                    // Keep the peer alive until the receiver closes it.
                    while(in.read()!=-1) { }
                } catch(Exception e) { throw new RuntimeException(e); }
            });
            MqttReceiver receiver=new MqttReceiver(true,"tcp://127.0.0.1:"+broker.getLocalPort(),"test-user","test-password","PLANT_TEST","ess-unit-test");
            try {
                receiver.start();
                long deadline=System.nanoTime()+Duration.ofSeconds(8).toNanos();
                while(((Long)receiver.snapshot().get("receivedCount"))==0 && System.nanoTime()<deadline) Thread.sleep(30);
                var status=receiver.snapshot();
                assertThat(status.get("receivedCount")).isEqualTo(1L);
                assertThat(status.get("subscribed")).isEqualTo(true);
                var message=(MqttReceiver.Received)((List<?>)status.get("messages")).get(0);
                assertThat(message.payload()).contains("\"soc\":84");
                assertThat(status).doesNotContainKeys("password","username","uri");
            } finally { receiver.stop(); }
            peer.get(5,java.util.concurrent.TimeUnit.SECONDS);
        }
    }

    private static byte[] packet(InputStream in) throws IOException {
        int size=0,multiplier=1,b;
        do { b=in.read(); if(b<0) throw new EOFException(); size+=(b&127)*multiplier; multiplier*=128; } while((b&128)!=0);
        return in.readNBytes(size);
    }

    @Test
    void rejectsWildcardPlantAndKeepsOnlyLatestAllowedMessage() {
        MqttReceiver invalid=new MqttReceiver(true,"tcp://localhost:1883","u","p","+","");
        invalid.allTopics=false;
        invalid.start();
        assertThat(invalid.snapshot().get("state")).isEqualTo("CONFIG_REQUIRED"); invalid.stop();
        MqttReceiver receiver=new MqttReceiver(false,"","","","P1","");
        receiver.allTopics=false;
        receiver.accept("/SMEMS/DTS/DAT/P1/PCS",new MqttMessage("{}".getBytes(StandardCharsets.UTF_8)));
        receiver.accept("/SMEMS/DTS/DAT/P1/PCS",new MqttMessage("{\"soc\":0}".getBytes(StandardCharsets.UTF_8)));
        receiver.accept("/SMEMS/DTS/DAT/OTHER/PCS",new MqttMessage());
        receiver.accept("/SMEMS/DTS/DAT/P1/PCS",new MqttMessage(new byte[262145]));
        assertThat((List<?>)receiver.snapshot().get("messages")).hasSize(1);
        assertThat(receiver.snapshot().get("receivedCount")).isEqualTo(2L);
        assertThat(receiver.snapshot().get("rejectedCount")).isEqualTo(2L); receiver.stop();
    }
}
