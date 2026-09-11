package com.spacesensing.ess.equipment;

import java.util.List;
import java.util.Locale;

import org.springframework.context.MessageSource;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class EquipmentStatusController {

    private final MessageSource messageSource;

    public EquipmentStatusController(MessageSource messageSource) {
        this.messageSource = messageSource;
    }

    @GetMapping("/equipment")
    public String equipmentList(Model model, Locale locale) {
        model.addAttribute("equipmentTypeOptions", messages(locale, "equipment.option.allTypes", "equipment.type.pv", "equipment.type.pcs", "equipment.type.bms", "equipment.type.powerMeter", "equipment.type.environment", "equipment.type.combiner"));
        model.addAttribute("equipmentStatusOptions", messages(locale, "equipment.option.allStatuses", "equipment.common.normal", "equipment.common.warning", "equipment.common.fault", "equipment.common.maintenance"));
        model.addAttribute("equipmentPlantOptions", messages(locale, "equipment.option.allPlants", "equipment.plantA", "equipment.plantB", "equipment.plantC", "equipment.plantD"));
        model.addAttribute("equipmentMakerOptions", messages(locale, "equipment.option.allMakers", "equipment.maker.ls", "equipment.maker.hd", "equipment.maker.samsung", "equipment.maker.schneider"));
        return "pages/equipment/list";
    }

    @GetMapping("/equipment/pv")
    public String pvStatus(Model model, Locale locale) {
        model.addAttribute("pvPlantOptions", messages(locale, "equipment.option.allPlants", "equipment.plantA", "equipment.plantB", "equipment.plantC", "equipment.plantD"));
        model.addAttribute("pvArrayOptions", messages(locale, "equipment.option.allArrays", "equipment.arrayA1", "equipment.arrayA2", "equipment.arrayB1", "equipment.arrayB2"));
        model.addAttribute("pvStatusOptions", messages(locale, "equipment.option.allStatuses", "equipment.common.normal", "equipment.common.warning", "equipment.common.abnormal"));
        return "pages/equipment/pv";
    }

    @GetMapping("/equipment/pcs")
    public String pcsStatus(Model model, Locale locale) {
        model.addAttribute("pcsPlantOptions", messages(locale, "equipment.option.allPlants", "equipment.plantA", "equipment.plantB", "equipment.plantC", "equipment.plantD"));
        model.addAttribute("pcsModeOptions", messages(locale, "equipment.option.allModes", "equipment.common.discharge", "equipment.common.charge", "equipment.common.standby"));
        model.addAttribute("pcsStatusOptions", messages(locale, "equipment.option.allStatuses", "equipment.common.normal", "equipment.common.warning", "equipment.common.failure"));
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
    public String powerMeterStatus(Model model, Locale locale) {
        model.addAttribute("powerMeterPlantOptions", messages(locale, "equipment.option.allPlants", "equipment.plantA", "equipment.plantB", "equipment.plantC", "equipment.plantD"));
        model.addAttribute("powerMeterLocationOptions", messages(locale, "equipment.powerMeter.allLocations", "equipment.powerMeter.receivingPanel", "equipment.powerMeter.pcsBuilding", "equipment.powerMeter.combinerBox1", "equipment.powerMeter.combinerBox2"));
        model.addAttribute("powerMeterStatusOptions", messages(locale, "equipment.option.allStatuses", "equipment.common.normal", "equipment.common.alarm", "equipment.powerMeter.disconnected"));
        return "pages/equipment/power-meter";
    }

    @GetMapping("/equipment/environment")
    public String environmentStatus(Model model, Locale locale) {
        model.addAttribute("environmentPlantOptions", messages(locale, "equipment.option.allPlants", "equipment.plantA", "equipment.plantB", "equipment.plantC", "equipment.plantD"));
        model.addAttribute("environmentSensorOptions", messages(locale, "equipment.environment.allSensorTypes", "equipment.environment.integratedWeatherSensor", "equipment.environment.irradianceSensor", "equipment.environment.temperatureHumiditySensor", "equipment.environment.windSensor", "equipment.environment.rainSensor"));
        model.addAttribute("environmentStatusOptions", messages(locale, "equipment.option.allStatuses", "equipment.common.normal", "equipment.common.warning", "equipment.common.alarm", "equipment.powerMeter.disconnected"));
        return "pages/equipment/environment";
    }

    @GetMapping("/equipment/communications")
    public String combinerBoxStatus(Model model, Locale locale) {
        model.addAttribute("combinerPlantOptions", messages(locale, "equipment.option.allPlants", "equipment.plantA", "equipment.plantB", "equipment.plantC", "equipment.plantD"));
        model.addAttribute("combinerStatusOptions", messages(locale, "equipment.option.allStatuses", "equipment.common.normal", "equipment.common.warning", "equipment.common.failure", "equipment.powerMeter.disconnected"));
        model.addAttribute("combinerSpdOptions", messages(locale, "equipment.combiner.allSpdStatuses", "equipment.common.normal", "equipment.common.abnormal", "equipment.combiner.notReceived"));
        return "pages/equipment/combiner-box";
    }

    private List<String> messages(Locale locale, String... keys) {
        return List.of(keys).stream()
                .map(key -> messageSource.getMessage(key, null, locale))
                .toList();
    }
}
