package com.spacesensing.ess.plant;

import java.util.List;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;

@Controller
public class PlantStatusController {

    @ModelAttribute
    public void plantFilterOptions(Model model) {
        model.addAttribute("regionOptions", List.of("전체 지역", "전북", "전남", "광주"));
        model.addAttribute("statusOptions", List.of("전체 상태", "정상", "경고"));
        model.addAttribute("capacityOptions", List.of("전체 용량", "5 MW 이상", "5 MW 미만"));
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
}
