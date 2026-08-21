package com.spacesensing.ess.auth;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.mvc.support.RedirectAttributesModelMap;

class AuthControllerTest {

    @Test
    void redirectsToCompanySelectionWhenConfiguredCredentialsMatch() {
        AuthController controller = new AuthController("admin", "correct-password");

        String view = controller.loginSubmit(
                "admin", "correct-password", new RedirectAttributesModelMap());

        assertThat(view).isEqualTo("redirect:/company-select");
    }

    @Test
    void redirectsBackToLoginWithErrorWhenCredentialsDoNotMatch() {
        AuthController controller = new AuthController("admin", "correct-password");
        RedirectAttributesModelMap redirectAttributes = new RedirectAttributesModelMap();

        String view = controller.loginSubmit("admin", "wrong-password", redirectAttributes);

        assertThat(view).isEqualTo("redirect:/login");
        assertThat(redirectAttributes.getFlashAttributes())
                .containsKey("loginError");
    }

    @Test
    void rejectsLoginWhenConfiguredCredentialsAreMissing() {
        AuthController controller = new AuthController("", "");

        String view = controller.loginSubmit(
                "", "", new RedirectAttributesModelMap());

        assertThat(view).isEqualTo("redirect:/login");
    }
}
