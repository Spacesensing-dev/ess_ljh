package com.spacesensing.ess.settings;

import java.util.List;
import java.util.Locale;

import org.springframework.context.MessageSource;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SettingsController {
    private final MessageSource messageSource;

    public SettingsController(MessageSource messageSource) {
        this.messageSource = messageSource;
    }

    @GetMapping("/settings")
    public String settings(Model model, Locale locale) {
        model.addAttribute("settingsPlantOptions", List.of(message("settings.keepLastSelection", locale), "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("settingsStartPageOptions", List.of(message("settings.mainDashboard", locale), message("settings.plantStatus", locale), message("settings.allEquipment", locale), message("settings.allAlarms", locale)));
        model.addAttribute("settingsRefreshOptions", List.of(message("settings.fiveSeconds", locale), message("settings.tenSeconds", locale), message("settings.thirtySeconds", locale), message("settings.oneMinute", locale), message("settings.noAutoRefresh", locale)));
        model.addAttribute("settingsTimeZoneOptions", List.of("Asia/Seoul (UTC+09:00)", "UTC", "Asia/Tokyo (UTC+09:00)"));
        model.addAttribute("settingsSessionOptions", List.of(message("settings.thirtyMinutes", locale), message("settings.oneHour", locale), message("settings.twoHours", locale), message("settings.fourHours", locale)));
        model.addAttribute("settingsRepeatOptions", List.of(message("settings.fiveMinutes", locale), message("settings.tenMinutes", locale), message("settings.thirtyMinutes", locale), message("settings.oneHour", locale), message("settings.noReminder", locale)));
        return "pages/settings/settings";
    }

    private String message(String key, Locale locale) {
        return messageSource.getMessage(key, null, locale);
    }
}
