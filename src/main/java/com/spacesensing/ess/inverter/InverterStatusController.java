package com.spacesensing.ess.inverter;

import java.util.List;
import java.util.Locale;

import org.springframework.context.MessageSource;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class InverterStatusController {

    private final MessageSource messageSource;

    public InverterStatusController(MessageSource messageSource) {
        this.messageSource = messageSource;
    }

    @GetMapping("/inverters")
    public String inverterList(Model model, Locale locale) {
        model.addAttribute("inverterPlantOptions", messages(locale, "inverter.common.allPlants", "equipment.plantA", "equipment.plantB", "equipment.plantC", "equipment.plantD"));
        model.addAttribute("inverterStatusOptions", messages(locale, "inverter.common.allStatuses", "inverter.common.normal", "inverter.common.warning", "inverter.common.fault", "inverter.common.communicationError"));
        model.addAttribute("inverterMakerOptions", messages(locale, "inverter.common.allManufacturers", "inverter.maker.sungrow", "equipment.maker.ls", "inverter.maker.huawei", "inverter.maker.sma"));
        model.addAttribute("inverterCapacityOptions", messages(locale, "inverter.common.allCapacities", "inverter.common.capacityUnder100", "inverter.common.capacity100To300", "inverter.common.capacity300To500", "inverter.common.capacityOver500"));
        return "pages/inverters/list";
    }

    @GetMapping("/inverters/realtime")
    public String inverterRealtimeStatus() {
        return "pages/inverters/realtime";
    }

    @GetMapping("/inverters/faults")
    public String inverterFaults(Model model, Locale locale) {
        model.addAttribute("faultPlantOptions", messages(locale, "inverter.common.allPlants", "equipment.plantA", "equipment.plantB", "equipment.plantC", "equipment.plantD"));
        model.addAttribute("faultSeverityOptions", messages(locale, "inverter.faults.allSeverities", "inverter.faults.critical", "inverter.faults.alert"));
        model.addAttribute("faultTypeOptions", messages(locale, "inverter.faults.allFaultTypes", "inverter.faults.unableToOutput", "inverter.faults.communicationLoss", "inverter.faults.overheatWarning", "inverter.faults.insulationFault", "inverter.faults.efficiencyDrop", "inverter.faults.fanFault"));
        model.addAttribute("faultStatusOptions", messages(locale, "inverter.faults.allActionStatuses", "inverter.faults.inProgress", "inverter.faults.awaitingInspection", "inverter.faults.causeAnalysis", "inverter.faults.onsiteDispatch", "inverter.faults.completed"));
        return "pages/inverters/faults";
    }

    private List<String> messages(Locale locale, String... keys) {
        return List.of(keys).stream()
                .map(key -> messageSource.getMessage(key, null, locale))
                .toList();
    }
}
