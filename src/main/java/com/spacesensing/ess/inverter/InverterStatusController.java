package com.spacesensing.ess.inverter;

import java.util.List;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class InverterStatusController {

    @GetMapping("/inverters")
    public String inverterList(Model model) {
        model.addAttribute("inverterPlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("inverterStatusOptions", List.of("전체 상태", "정상", "주의", "고장", "통신 오류"));
        model.addAttribute("inverterMakerOptions", List.of("전체 제조사", "Sungrow", "LS ELECTRIC", "Huawei", "SMA"));
        model.addAttribute("inverterCapacityOptions", List.of("전체 용량", "100 kW 이하", "100 ~ 300 kW", "300 ~ 500 kW", "500 kW 이상"));
        return "pages/inverters/list";
    }

    @GetMapping("/inverters/realtime")
    public String inverterRealtimeStatus() {
        return "pages/inverters/realtime";
    }

    @GetMapping("/inverters/faults")
    public String inverterFaults(Model model) {
        model.addAttribute("faultPlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("faultSeverityOptions", List.of("전체 심각도", "심각", "경고"));
        model.addAttribute("faultTypeOptions", List.of("전체 고장 유형", "출력 불능", "통신 두절", "과열 경고", "절연 이상", "효율 저하", "팬 이상"));
        model.addAttribute("faultStatusOptions", List.of("전체 조치 상태", "조치 중", "점검 대기", "원인 분석", "현장 출동", "조치 완료"));
        return "pages/inverters/faults";
    }
}
