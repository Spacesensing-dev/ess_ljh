package com.spacesensing.ess.report;

import java.util.List;
import java.util.Locale;

import org.springframework.context.MessageSource;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class ReportController {
    private final MessageSource messageSource;

    public ReportController(MessageSource messageSource) {
        this.messageSource = messageSource;
    }

    @GetMapping("/reports/generation")
    public String generationReport(Model model, Locale locale) {
        model.addAttribute("generationPlantOptions", List.of(message("report.common.allPlants", locale), "Plant A", "Plant B", "Plant C", "Plant D", "Plant E"));
        model.addAttribute("generationPeriodOptions", periodOptions(locale));
        model.addAttribute("generationComparisonOptions", List.of(message("report.generation.allComparisons", locale), message("report.generation.vsTarget", locale), message("report.generation.vsPreviousMonth", locale), message("report.generation.vsSameMonthLastYear", locale)));
        return "pages/reports/generation";
    }

    @GetMapping("/reports/performance")
    public String performanceReport(Model model, Locale locale) {
        model.addAttribute("performanceEquipmentOptions", List.of(message("report.performance.allEquipment", locale), "PV", "PCS", "BMS", message("report.common.powerMeter", locale), message("report.common.environmentModule", locale), message("report.common.combinerBox", locale)));
        model.addAttribute("performancePlantOptions", List.of(message("report.common.allPlants", locale), "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("performancePeriodOptions", periodOptions(locale));
        return "pages/reports/performance";
    }

    @GetMapping("/reports/ess")
    public String essReport(Model model, Locale locale) {
        model.addAttribute("essUnitOptions", List.of(message("report.ess.allEss", locale), "ESS-A-01", "ESS-A-02", "ESS-B-01", "ESS-C-01"));
        model.addAttribute("essPlantOptions", List.of(message("report.common.allPlants", locale), "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("essModeOptions", List.of(message("report.ess.allOperatingModes", locale), message("report.ess.charge", locale), message("report.ess.discharge", locale), message("report.ess.standby", locale), message("report.ess.inspection", locale)));
        return "pages/reports/ess";
    }

    @GetMapping("/reports/events")
    public String eventReport(Model model, Locale locale) {
        model.addAttribute("eventReportTypeOptions", List.of(message("report.events.allEvents", locale), message("report.events.bmsAlarm", locale), message("report.events.pcsAlarm", locale), message("report.events.inverterAlarm", locale), message("report.events.communicationEvent", locale)));
        model.addAttribute("eventReportPlantOptions", List.of(message("report.common.allPlants", locale), "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("eventReportSeverityOptions", List.of(message("report.events.allSeverities", locale), message("report.events.fault", locale), message("report.events.warning", locale), message("report.events.information", locale)));
        return "pages/reports/events";
    }

    private List<String> periodOptions(Locale locale) {
        return List.of(message("report.common.daily", locale), message("report.common.weekly", locale), message("report.common.monthly", locale), message("report.common.yearly", locale));
    }

    private String message(String key, Locale locale) {
        return messageSource.getMessage(key, null, locale);
    }
}
