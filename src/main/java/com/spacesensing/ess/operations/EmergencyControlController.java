package com.spacesensing.ess.operations;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class EmergencyControlController {

    @GetMapping("/emergency")
    public String emergencyStop() {
        return "pages/operations/emergency-stop";
    }
}
