package com.spacesensing.ess.navigation;

import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class NavigationController {

    private static final Map<String, PageDefinition> PAGES = Map.ofEntries(
            Map.entry("/reports/generation", new PageDefinition("보고서", "발전량 보고서", "발전량 분석 보고서를 확인합니다.", "report")),
            Map.entry("/reports/performance", new PageDefinition("보고서", "설비 성능 보고서", "설비 성능 분석 보고서를 확인합니다.", "report")),
            Map.entry("/reports/ess", new PageDefinition("보고서", "ESS 충방전 보고서", "ESS 충방전 분석 보고서를 확인합니다.", "report")),
            Map.entry("/reports/events", new PageDefinition("보고서", "이벤트 분석", "이벤트 분석 보고서를 확인합니다.", "report")),
            Map.entry("/calendar", new PageDefinition("운영 관리", "달력 보기", "일정과 운영 이력을 확인합니다.", "calendar")),
            Map.entry("/maintenance", new PageDefinition("운영 관리", "유지보수 이력", "설비 유지보수 이력을 확인합니다.", "maintenance")),
            Map.entry("/settings", new PageDefinition("시스템 관리", "설정", "시스템 환경을 관리합니다.", "settings"))
    );

    @GetMapping({
            "/reports/generation", "/reports/performance", "/reports/ess", "/reports/events",
            "/calendar", "/maintenance", "/settings"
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
