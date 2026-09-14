package com.spacesensing.ess.maintenance;

import java.util.List;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class MaintenanceController {

    @GetMapping("/maintenance")
    public String maintenance(Model model) {
        model.addAttribute("maintenancePlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("maintenanceEquipmentOptions", List.of("전체 설비", "인버터", "패널/모듈", "PCS", "BMS", "접속함", "기타 설비"));
        model.addAttribute("maintenanceStatusOptions", List.of("전체 상태", "완료", "진행 중", "대기", "취소"));
        return "pages/maintenance/maintenance";
    }
}
