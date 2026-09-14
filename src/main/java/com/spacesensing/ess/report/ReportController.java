package com.spacesensing.ess.report;

import java.util.List;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class ReportController {

    @GetMapping("/reports/generation")
    public String generationReport(Model model) {
        model.addAttribute("generationPlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D", "Plant E"));
        model.addAttribute("generationPeriodOptions", periodOptions());
        model.addAttribute("generationComparisonOptions", List.of("전체 비교", "목표 대비", "전월 대비", "전년 동월 대비"));
        return "pages/reports/generation";
    }

    @GetMapping("/reports/performance")
    public String performanceReport(Model model) {
        model.addAttribute("performanceEquipmentOptions", List.of("전체 설비", "PV", "PCS", "BMS", "전력량계", "환경모듈", "접속반"));
        model.addAttribute("performancePlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("performancePeriodOptions", periodOptions());
        return "pages/reports/performance";
    }

    @GetMapping("/reports/ess")
    public String essReport(Model model) {
        model.addAttribute("essUnitOptions", List.of("전체 ESS", "ESS-A-01", "ESS-A-02", "ESS-B-01", "ESS-C-01"));
        model.addAttribute("essPlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("essModeOptions", List.of("전체 운전 모드", "충전", "방전", "대기", "점검"));
        return "pages/reports/ess";
    }

    @GetMapping("/reports/events")
    public String eventReport(Model model) {
        model.addAttribute("eventReportTypeOptions", List.of("전체 이벤트", "BMS 알람", "PCS 알람", "인버터 알람", "통신 이벤트"));
        model.addAttribute("eventReportPlantOptions", List.of("전체 발전소", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("eventReportSeverityOptions", List.of("전체 심각도", "장애", "경고", "정보"));
        return "pages/reports/events";
    }

    private List<String> periodOptions() {
        return List.of("일간", "주간", "월간", "연간");
    }
}
