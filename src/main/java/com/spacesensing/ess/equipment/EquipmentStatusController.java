package com.spacesensing.ess.equipment;

import java.util.List;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class EquipmentStatusController {

    @GetMapping("/equipment")
    public String equipmentList(Model model) {
        model.addAttribute("equipmentTypeOptions", List.of("전체 유형", "PV", "PCS", "BMS", "전력량계", "환경모듈", "접속반"));
        model.addAttribute("equipmentStatusOptions", List.of("전체 상태", "정상", "주의", "장애", "유지보수"));
        model.addAttribute("equipmentPlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("equipmentMakerOptions", List.of("전체 제조사", "LS ELECTRIC", "HD현대일렉트릭", "SAMSUNG SDI", "Schneider"));
        return "pages/equipment/list";
    }

    @GetMapping("/equipment/pv")
    public String pvStatus(Model model) {
        model.addAttribute("pvPlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("pvArrayOptions", List.of("전체 어레이", "Array A1", "Array A2", "Array B1", "Array B2"));
        model.addAttribute("pvStatusOptions", List.of("전체 상태", "정상", "주의", "이상"));
        return "pages/equipment/pv";
    }

    @GetMapping("/equipment/pcs")
    public String pcsStatus(Model model) {
        model.addAttribute("pcsPlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("pcsModeOptions", List.of("전체 운전 모드", "방전", "충전", "대기"));
        model.addAttribute("pcsStatusOptions", List.of("전체 상태", "정상", "주의", "고장"));
        return "pages/equipment/pcs";
    }

    @GetMapping("/equipment/ess")
    public String bmsStatus() {
        return "pages/equipment/bms";
    }
}
