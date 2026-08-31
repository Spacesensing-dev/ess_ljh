package com.spacesensing.ess.navigation;

import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class NavigationController {

    private static final Map<String, PageDefinition> PAGES = Map.ofEntries(
            Map.entry("/settings", new PageDefinition("시스템 관리", "설정", "시스템 환경을 관리합니다.", "settings"))
    );

    @GetMapping({
            "/settings"
    })
    public String page(HttpServletRequest request, Model model) {
        PageDefinition page = PAGES.get(request.getRequestURI());

        if (page == null) {
            return "redirect:/dashboard";
        }

        model.addAttribute("section", page.section());
        model.addAttribute("pageTitle", page.title());
        model.addAttribute("pageDescription", page.description());
        model.addAttribute("activeMenu", page.activeMenu());
        return "pages/common/placeholder";
    }

    private record PageDefinition(String section, String title, String description, String activeMenu) {
    }
}
