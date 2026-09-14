package com.spacesensing.ess.settings;

import java.util.List;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SettingsController {

    @GetMapping("/settings")
    public String settings(Model model) {
        model.addAttribute("settingsPlantOptions", List.of("마지막 선택 유지", "Plant A", "Plant B", "Plant C", "Plant D"));
        model.addAttribute("settingsStartPageOptions", List.of("메인 대시보드", "발전소 현황", "전체 설비", "전체 알람"));
        model.addAttribute("settingsRefreshOptions", List.of("5초", "10초", "30초", "1분", "자동 갱신 안 함"));
        model.addAttribute("settingsTimeZoneOptions", List.of("Asia/Seoul (UTC+09:00)", "UTC", "Asia/Tokyo (UTC+09:00)"));
        model.addAttribute("settingsSessionOptions", List.of("30분", "1시간", "2시간", "4시간"));
        model.addAttribute("settingsRepeatOptions", List.of("5분", "10분", "30분", "1시간", "재알림 안 함"));
        return "pages/settings/settings";
    }
}
