package com.spacesensing.ess.event;

import java.util.List;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class EventController {

    @GetMapping("/events")
    public String allEvents(Model model) {
        model.addAttribute("eventPlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("eventEquipmentOptions", List.of("전체 설비", "BMS", "PCS", "인버터", "ESS", "환경 모듈"));
        model.addAttribute("eventStatusOptions", List.of("전체 상태", "활성", "조치 중", "미조치", "해결 완료"));
        return "pages/events/all-events";
    }

    @GetMapping("/events/bms")
    public String bmsEvents(Model model) {
        model.addAttribute("bmsRackOptions", List.of("전체 랙/모듈", "Rack-01", "Rack-02", "Rack-03", "Rack-04"));
        return "pages/events/bms-events";
    }

    @GetMapping("/events/pcs")
    public String pcsEvents(Model model) {
        model.addAttribute("pcsUnitOptions", List.of("전체 PCS", "PCS-A-01", "PCS-A-02", "PCS-B-01", "PCS-B-02", "PCS-C-01"));
        model.addAttribute("pcsEventStatusOptions", List.of("전체 상태", "발생", "조치 중", "모니터링", "해결 완료"));
        return "pages/events/pcs-events";
    }
}
