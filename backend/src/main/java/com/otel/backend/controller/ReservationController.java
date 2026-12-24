package com.otel.backend.controller;

import com.otel.backend.dto.ReservationRequest;
import com.otel.backend.dto.ReservationResponse;
import com.otel.backend.service.ReservationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.otel.backend.enums.ReservationStatus;
import java.time.LocalDate;
import java.util.Map;

import java.util.List;

@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ReservationController {

    private final ReservationService reservationService;

    @PostMapping
    public ResponseEntity<ReservationResponse> createReservation(@Valid @RequestBody ReservationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reservationService.createReservation(request));
    }

    @GetMapping
    public ResponseEntity<List<ReservationResponse>> getAllReservations() {
        return ResponseEntity.ok(reservationService.getAllReservations());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ReservationResponse> getReservationById(@PathVariable Integer id) {
        return ResponseEntity.ok(reservationService.getReservationById(id));
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<ReservationResponse> cancelReservation(@PathVariable Integer id) {
        return ResponseEntity.ok(reservationService.cancelReservation(id));
    }
    @PatchMapping("/{id}/dates")
    public ResponseEntity<ReservationResponse> updateDates(
            @PathVariable Integer id,
            @RequestBody Map<String, String> body) {
        LocalDate checkIn = LocalDate.parse(body.get("checkInDate"));
        LocalDate checkOut = LocalDate.parse(body.get("checkOutDate"));
        return ResponseEntity.ok(reservationService.updateReservationDates(id, checkIn, checkOut));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ReservationResponse> updateStatus(
            @PathVariable Integer id,
            @RequestParam String status) {
        ReservationStatus target = "onaylandi".equalsIgnoreCase(status)
                ? ReservationStatus.onayli
                : ReservationStatus.valueOf(status.toLowerCase());
        return ResponseEntity.ok(reservationService.updateReservationStatus(id, target));
    }
}