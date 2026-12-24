package com.otel.backend.controller;

import com.otel.backend.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AuthController {

    private final JwtService jwtService;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> request) {
        String username = request.get("username");
        String password = request.get("password");

       
        if ("admin".equals(username) && "123456".equals(password)) {
            String token = jwtService.generateToken(username, "yonetici");
            return ResponseEntity.ok(Map.of(
                    "token", token,
                    "username", username,
                    "role", "yonetici"
            ));
        }

        return ResponseEntity.status(401).body(Map.of("message", "Kullanıcı adı veya şifre hatalı"));
    }
}