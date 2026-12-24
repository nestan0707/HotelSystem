package com.otel.backend.controller;

import com.otel.backend.dto.CheckInRequest;
import com.otel.backend.dto.StayResponse;
import com.otel.backend.service.StayService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stays")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class StayController {

    private final StayService stayService;

    @PostMapping("/check-in")
    public ResponseEntity<StayResponse> checkIn(@Valid @RequestBody CheckInRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(stayService.checkIn(request));
    }

    @PostMapping({"/{stayId}/check-out", "/check-out/{stayId}"})
    public ResponseEntity<StayResponse> checkOut(@PathVariable Integer stayId) {
        return ResponseEntity.ok(stayService.checkOut(stayId));
    }

    @GetMapping
    public ResponseEntity<List<StayResponse>> getAllStays() {
        return ResponseEntity.ok(stayService.getAllStays());
    }

    @GetMapping("/{id}")
    public ResponseEntity<StayResponse> getStayById(@PathVariable Integer id) {
        return ResponseEntity.ok(stayService.getStayById(id));
    }
}