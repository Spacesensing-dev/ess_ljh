package com.spacesensing.ess.navigation;

import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class NavigationController {

    private static final Map<String, PageDefinition> PAGES = Map.ofEntries(
            Map.entry("/plants", new PageDefinition("발전소 현황", "발전소 목록", "등록된 발전소의 운영 현황을 확인합니다.", "plant")),
            Map.entry("/plants/regional-status", new PageDefinition("발전소 현황", "지역별 현황", "지역별 발전소의 운영 현황을 확인합니다.", "plant")),
            Map.entry("/plants/compare", new PageDefinition("발전소 현황", "발전소별 비교", "발전소별 주요 지표를 비교합니다.", "plant")),
            Map.entry("/equipment", new PageDefinition("설비 현황", "전체 설비", "전체 설비의 상태를 확인합니다.", "equipment")),
            Map.entry("/equipment/pv", new PageDefinition("설비 현황", "PV 설비", "태양광 발전 설비의 상태를 확인합니다.", "equipment")),
            Map.entry("/equipment/pcs", new PageDefinition("설비 현황", "PCS", "전력 변환 장치의 상태를 확인합니다.", "equipment")),
            Map.entry("/equipment/ess", new PageDefinition("설비 현황", "배터리 / ESS", "에너지 저장 장치의 상태를 확인합니다.", "equipment")),
            Map.entry("/equipment/power-grid", new PageDefinition("설비 현황", "전력 계통", "전력 계통의 상태를 확인합니다.", "equipment")),
            Map.entry("/equipment/environment", new PageDefinition("설비 현황", "환경 모듈", "환경 센서와 주변 설비의 상태를 확인합니다.", "equipment")),
            Map.entry("/equipment/communications", new PageDefinition("설비 현황", "접속반", "접속반과 통신 설비의 상태를 확인합니다.", "equipment")),
            Map.entry("/inverters", new PageDefinition("인버터 현황", "인버터 목록", "인버터별 운영 상태를 확인합니다.", "inverter")),
            Map.entry("/inverters/realtime", new PageDefinition("인버터 현황", "실시간 상태", "인버터의 실시간 상태를 확인합니다.", "inverter")),
            Map.entry("/inverters/faults", new PageDefinition("인버터 현황", "고장 정보", "인버터 고장 및 조치 이력을 확인합니다.", "inverter")),
            Map.entry("/events", new PageDefinition("이벤트 / 알람", "전체 알람", "발생한 전체 이벤트와 알람을 확인합니다.", "event")),
            Map.entry("/events/acknowledged", new PageDefinition("이벤트 / 알람", "조치 완료", "조치가 완료된 알람을 확인합니다.", "event")),
            Map.entry("/events/warnings", new PageDefinition("이벤트 / 알람", "경고", "주의가 필요한 경고를 확인합니다.", "event")),
            Map.entry("/events/battery", new PageDefinition("이벤트 / 알람", "배터리 알람", "배터리 관련 알람을 확인합니다.", "event")),
            Map.entry("/events/pcs", new PageDefinition("이벤트 / 알람", "PCS 알람", "PCS 관련 알람을 확인합니다.", "event")),
            Map.entry("/reports/generation", new PageDefinition("보고서", "발전량 보고서", "발전량 분석 보고서를 확인합니다.", "report")),
            Map.entry("/reports/performance", new PageDefinition("보고서", "설비 성능 보고서", "설비 성능 분석 보고서를 확인합니다.", "report")),
            Map.entry("/reports/ess", new PageDefinition("보고서", "ESS 충방전 보고서", "ESS 충방전 분석 보고서를 확인합니다.", "report")),
            Map.entry("/reports/events", new PageDefinition("보고서", "이벤트 분석", "이벤트 분석 보고서를 확인합니다.", "report")),
            Map.entry("/calendar", new PageDefinition("운영 관리", "달력 보기", "일정과 운영 이력을 확인합니다.", "calendar")),
            Map.entry("/maintenance", new PageDefinition("운영 관리", "유지보수 이력", "설비 유지보수 이력을 확인합니다.", "maintenance")),
            Map.entry("/settings", new PageDefinition("시스템 관리", "설정", "시스템 환경을 관리합니다.", "settings"))
    );

    @GetMapping({
            "/plants", "/plants/regional-status", "/plants/compare",
            "/equipment", "/equipment/pv", "/equipment/pcs", "/equipment/ess", "/equipment/power-grid",
            "/equipment/environment", "/equipment/communications",
            "/inverters", "/inverters/realtime", "/inverters/faults",
            "/events", "/events/acknowledged", "/events/warnings", "/events/battery", "/events/pcs",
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
