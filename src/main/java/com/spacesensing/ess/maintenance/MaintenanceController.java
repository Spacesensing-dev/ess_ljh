package com.spacesensing.ess.maintenance;

import java.util.List;
import java.util.Locale;

import org.springframework.context.MessageSource;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class MaintenanceController {
    private final MessageSource messageSource;

    public MaintenanceController(MessageSource messageSource) {
        this.messageSource = messageSource;
    }

    @GetMapping("/maintenance")
    public String maintenance(Model model, Locale locale) {
        model.addAttribute("maintenancePlantOptions", List.of(message("maintenance.allPlants", locale), "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("maintenanceEquipmentOptions", List.of(message("maintenance.allEquipment", locale), message("maintenance.equipment.inverter", locale), message("maintenance.equipment.panelModule", locale), "PCS", "BMS", message("maintenance.equipment.combinerBox", locale), message("maintenance.equipment.other", locale)));
        model.addAttribute("maintenanceStatusOptions", List.of(message("maintenance.allStatuses", locale), message("maintenance.completed", locale), message("maintenance.inProgress", locale), message("maintenance.pending", locale), message("maintenance.cancelled", locale)));
        return "pages/maintenance/maintenance";
    }

    private String message(String key, Locale locale) {
        return messageSource.getMessage(key, null, locale);
    }
}
