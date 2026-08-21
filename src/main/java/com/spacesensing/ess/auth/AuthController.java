package com.spacesensing.ess.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Controller;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
public class AuthController {

    private final String configuredUsername;
    private final String configuredPassword;

    public AuthController(
            @Value("${ID:}") String configuredUsername,
            @Value("${PASSWORD:}") String configuredPassword) {
        this.configuredUsername = configuredUsername;
        this.configuredPassword = configuredPassword;
    }

    @GetMapping({"/", "/login"})
    public String login() {
        return "pages/login/login";
    }

    @PostMapping("/login")
    public String loginSubmit(
            @RequestParam("username") String username,
            @RequestParam("password") String password,
            RedirectAttributes redirectAttributes) {
        if (credentialsMatch(username, password)) {
            return "redirect:/company-select";
        }

        redirectAttributes.addFlashAttribute("loginError", "아이디 또는 비밀번호가 올바르지 않습니다.");
        return "redirect:/login";
    }

    private boolean credentialsMatch(String username, String password) {
        return StringUtils.hasText(configuredUsername)
                && StringUtils.hasText(configuredPassword)
                && configuredUsername.equals(username)
                && configuredPassword.equals(password);
    }
}
