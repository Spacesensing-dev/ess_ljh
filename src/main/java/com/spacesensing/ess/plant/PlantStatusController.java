package com.spacesensing.ess.plant;

import java.util.List;
import java.util.Locale;

import org.springframework.context.MessageSource;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;

@Controller
public class PlantStatusController {

    private final MessageSource messageSource;

    public PlantStatusController(MessageSource messageSource) {
        this.messageSource = messageSource;
    }

    @ModelAttribute
    public void plantFilterOptions(Model model, Locale locale) {
        model.addAttribute("regionOptions", messages(locale, "plant.list.allRegions", "plant.region.jeonbuk", "plant.region.jeonnam", "plant.region.gwangju"));
        model.addAttribute("statusOptions", messages(locale, "plant.list.allStatuses", "plant.common.normal", "plant.common.warning"));
        model.addAttribute("capacityOptions", messages(locale, "plant.list.allCapacities", "plant.list.capacityAtLeast", "plant.list.capacityBelow"));
    }

    @GetMapping("/plants")
    public String plantList() {
        return "pages/plants/list";
    }

    @GetMapping("/plants/regional-status")
    public String regionalStatus() {
        return "pages/plants/regional-status";
    }

    @GetMapping("/plants/compare")
    public String plantCompare() {
        return "pages/plants/compare";
    }

    private List<String> messages(Locale locale, String... keys) {
        return java.util.Arrays.stream(keys)
                .map(key -> messageSource.getMessage(key, null, locale))
                .toList();
    }
}
