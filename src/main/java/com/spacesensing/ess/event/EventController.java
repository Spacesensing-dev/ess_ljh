package com.spacesensing.ess.event;

import java.util.List;
import java.util.Locale;

import org.springframework.context.MessageSource;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class EventController {
    private final MessageSource messageSource;

    public EventController(MessageSource messageSource) {
        this.messageSource = messageSource;
    }

    @GetMapping("/events")
    public String allEvents(Model model, Locale locale) {
        model.addAttribute("eventPlantOptions", List.of(message("event.allPlant", locale), "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("eventEquipmentOptions", List.of(message("event.allEquipment", locale), "BMS", "PCS", message("event.type.inverter", locale), "ESS", message("event.type.environment", locale)));
        model.addAttribute("eventStatusOptions", List.of(message("event.allStatus", locale), message("event.active", locale), message("event.inProgress", locale), message("event.unresolved", locale), message("event.resolved", locale)));
        return "pages/events/all-events";
    }

    @GetMapping("/events/bms")
    public String bmsEvents(Model model, Locale locale) {
        model.addAttribute("bmsRackOptions", List.of(message("event.allRack", locale), "Rack-01", "Rack-02", "Rack-03", "Rack-04"));
        return "pages/events/bms-events";
    }

    @GetMapping("/events/pcs")
    public String pcsEvents(Model model, Locale locale) {
        model.addAttribute("pcsUnitOptions", List.of(message("event.allPcs", locale), "PCS-A-01", "PCS-A-02", "PCS-B-01", "PCS-B-02", "PCS-C-01"));
        model.addAttribute("pcsEventStatusOptions", List.of(message("event.allStatus", locale), message("event.occurred", locale), message("event.inProgress", locale), message("event.monitoring", locale), message("event.resolved", locale)));
        return "pages/events/pcs-events";
    }

    private String message(String key, Locale locale) {
        return messageSource.getMessage(key, null, locale);
    }
}
