package com.spacesensing.ess.diagnostics;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.ui.Model;
import java.util.Locale;
import java.util.Map;
import com.spacesensing.ess.storage.MeasurementStorage;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.server.ResponseStatusException;

/** MQTT와 브라우저 사이의 HTTP 창구. 이 컨트롤러가 MQTT를 직접 구독하지는 않는다. */
@Controller
public class TestController {
    private final MqttReceiver receiver;
    private final SpeMsReceiver speMs;
    private final MeasurementStorage storage;

    // Spring이 이미 관리 중인 MqttReceiver 인스턴스를 전달한다(요청마다 새 연결을 만들지 않는다).
    public TestController(MqttReceiver receiver, SpeMsReceiver speMs, MeasurementStorage storage) {
        this.receiver = receiver;
        this.speMs = speMs;
        this.storage = storage;
    }

    @GetMapping("/test/spems")
    public String speMsPage() { return "pages/test/spems"; }

    @GetMapping("/test/page")
    public String monitorPage() { return "pages/test/monitor"; }

    @GetMapping("/test/page/{device:pcs|bms|pv|meter|plant|edge}")
    public String devicePage(@PathVariable("device") String device, Model model) {
        String type = device.toUpperCase(Locale.ROOT);
        model.addAttribute("device", device);
        model.addAttribute("deviceType", type);
        model.addAttribute("topic", SpeMsReceiver.FILTER.substring(0, SpeMsReceiver.FILTER.length() - 1) + type);
        return "pages/test/device";
    }

    @GetMapping("/api/test/spems")
    @ResponseBody
    public SpeMsReceiver.Snapshot speMsStatus() { return speMs.snapshot(); }

    public record StorageSetting(Boolean enabled) { }

    @PutMapping(value = "/api/test/mqtt/storage", consumes = "application/json")
    @ResponseBody
    public Map<String,Object> setStorage(@RequestBody StorageSetting setting, HttpServletRequest request) {
        // 이 진단 페이지의 운영 설정 변경은 로컬 PC에서만 허용한다.
        if (!java.util.Set.of("127.0.0.1", "::1", "0:0:0:0:0:0:0:1").contains(request.getRemoteAddr())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        if (setting.enabled() == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        storage.setEnabled(setting.enabled());
        return storage.snapshot();
    }

    @GetMapping("/api/test/mqtt")
    @ResponseBody
    // @ResponseBody: Map을 뷰 이름이 아닌 JSON 응답으로 직렬화한다.
    // /test의 JavaScript가 약 2초마다 조회한다. 여기서 데이터를 새로 발행하라는 요청은 하지 않는다.
    public Map<String,Object> mqtt() { return receiver.snapshot(); }

    @GetMapping("/test")
    public String testPage() {
        // Thymeleaf가 templates/pages/test/test.html을 렌더링한다.
        return "pages/test/test";
    }
}
