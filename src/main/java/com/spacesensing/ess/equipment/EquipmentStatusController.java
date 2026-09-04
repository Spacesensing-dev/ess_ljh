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

    @GetMapping("/equipment/bms")
    public String bmsStatus() {
        return "pages/equipment/bms";
    }

    @GetMapping("/equipment/ess")
    public String legacyBmsStatus() {
        return "redirect:/equipment/bms";
    }

    @GetMapping("/equipment/power-grid")
    public String powerMeterStatus(Model model) {
        model.addAttribute("powerMeterPlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("powerMeterLocationOptions", List.of("전체 위치", "수전반", "PCS동", "접속반 1", "접속반 2"));
        model.addAttribute("powerMeterStatusOptions", List.of("전체 상태", "정상", "알람", "통신 끊김"));
        return "pages/equipment/power-meter";
    }

    @GetMapping("/equipment/environment")
    public String environmentStatus(Model model) {
        model.addAttribute("environmentPlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("environmentSensorOptions", List.of("전체 센서 유형", "통합 기상센서", "일사량 센서", "온습도 센서", "풍향·풍속 센서", "강우량 센서"));
        model.addAttribute("environmentStatusOptions", List.of("전체 상태", "정상", "주의", "알람", "통신 끊김"));
        return "pages/equipment/environment";
    }

    @GetMapping("/equipment/communications")
    public String combinerBoxStatus(Model model) {
        model.addAttribute("combinerPlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("combinerStatusOptions", List.of("전체 상태", "정상", "주의", "고장", "통신 끊김"));
        model.addAttribute("combinerSpdOptions", List.of("전체 SPD 상태", "정상", "이상", "미수신"));
        return "pages/equipment/combiner-box";
    }
}
