package com.spacesensing.ess.company;

import java.util.List;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class CompanySelectionController {

    private static final List<CompanyOption> PROTOTYPE_COMPANIES = List.of(
            new CompanyOption("company-a", "Company A", 4),
            new CompanyOption("company-b", "Company B", 4),
            new CompanyOption("company-c", "Company C", 4),
            new CompanyOption("company-d", "Company D", 4)
    );

    @GetMapping("/company-select")
    public String companySelect(Model model) {
        model.addAttribute("companies", PROTOTYPE_COMPANIES);
        return "pages/company/company-select";
    }

    public record CompanyOption(String id, String name, int plantCount) {
    }
}
