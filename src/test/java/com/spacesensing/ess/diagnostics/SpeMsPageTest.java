package com.spacesensing.ess.diagnostics;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import org.eclipse.paho.client.mqttv3.MqttMessage;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class SpeMsPageTest {
    @LocalServerPort int port;
    @Autowired SpeMsReceiver receiver;
    private final HttpClient http = HttpClient.newHttpClient();

    private String call(String path, Boolean enabled) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path));
        if (enabled != null) {
            request.header("Content-Type", "application/json")
                    .PUT(HttpRequest.BodyPublishers.ofString("{\"enabled\":" + enabled + "}"));
        }
        var result = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
        assertThat(result.statusCode()).isEqualTo(200);
        return result.body();
    }

    @Test
    void routesEachDeviceToItsOwnTopicAndNavigationItem() throws Exception {
        for (String device : List.of("pcs", "bms", "pv", "meter", "plant", "edge")) {
            String path = "/test/page/" + device;
            assertThat(call(path, null))
                    .contains("href=\"" + path + "\" aria-current=\"page\"",
                            "data-topic=\"/SSEMS/DTS/DAT/TEST001/" + device.toUpperCase(Locale.ROOT) + "\"");
        }
        var unknown = http.send(HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/test/page/unknown")).build(),
                HttpResponse.BodyHandlers.discarding());
        assertThat(unknown.statusCode()).isEqualTo(404);
    }

    @Test
    void observesLatestPerTopicIndependentlyOfStorageSwitch() throws Exception {
        assertThat(call("/test/spems", null)).contains("사내 EMS 수신 확인");
        assertThat(call("/test", null)).contains("storage-toggle");
        String prefix = "/SSEMS/DTS/DAT/TEST001/";
        assertThat(call("/api/test/spems", null)).contains("\"filter\":\"" + prefix + "+\"");
        try {
            assertThat(call("/api/test/mqtt/storage", true)).contains("\"enabled\":true");
            receiver.accept(prefix + "PCS", message("{\"oldValue\":1}"));
            assertThat(call("/api/test/mqtt/storage", false)).contains("\"enabled\":false");
            receiver.accept(prefix + "PCS", message("{\"newValue\":2}"));
            receiver.accept(prefix + "BMS", message("{\"soc\":50}"));
            assertThat(call("/api/test/spems", null)).contains(prefix + "PCS", prefix + "BMS",
                    "newValue", "soc", "receivedAt").doesNotContain("oldValue");
            assertThat(call("/api/test/mqtt", null)).doesNotContain(prefix).contains("\"savedMessages\":0");
        } finally {
            call("/api/test/mqtt/storage", false);
        }
    }

    private MqttMessage message(String json) {
        return new MqttMessage(json.getBytes(StandardCharsets.UTF_8));
    }
}
