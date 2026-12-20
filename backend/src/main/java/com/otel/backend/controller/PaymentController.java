package com.otel.backend.controller;

import com.otel.backend.dto.PaymentRequest;
import com.otel.backend.entity.Payment;
import com.otel.backend.repository.PaymentRepository;
import com.otel.backend.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class PaymentController {

    private final PaymentService paymentService;
    private final PaymentRepository paymentRepository;

    @PostMapping
    public ResponseEntity<Payment> processPayment(@Valid @RequestBody PaymentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(paymentService.processPayment(request));
    }

    @GetMapping("/stay/{stayId}")
    public ResponseEntity<List<Payment>> getPaymentsByStayId(@PathVariable Integer stayId) {
        return ResponseEntity.ok(paymentService.getPaymentsByStayId(stayId));
    }
    @GetMapping
    public List<Payment> getAllPayments() {
        return paymentRepository.findAll();
}
}