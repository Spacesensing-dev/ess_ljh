package com.spacesensing.ess.dashboard;

import java.util.Map;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@Controller
public class DashboardController {

    private static final Map<String, String> PROTOTYPE_COMPANY_NAMES = Map.of(
            "company-a", "Company A",
            "company-b", "Company B",
            "company-c", "Company C",
            "company-d", "Company D"
    );

    @GetMapping("/dashboard")
    public String dashboard(
            @RequestParam(defaultValue = "company-a") String company,
            Model model
    ) {
        model.addAttribute("selectedCompany", PROTOTYPE_COMPANY_NAMES.getOrDefault(company, "Company A"));
        return "pages/dashboard/dashboard";
    }
}
