package com.otel.backend.service;

import com.otel.backend.dto.PaymentRequest;
import com.otel.backend.entity.Payment;
import com.otel.backend.entity.Reservation;
import com.otel.backend.entity.Stay;
import com.otel.backend.exception.BusinessRuleException;
import com.otel.backend.exception.ResourceNotFoundException;
import com.otel.backend.repository.PaymentRepository;
import com.otel.backend.repository.StayRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final StayRepository stayRepository;
    private final StayService stayService;

    @Transactional
    public Payment processPayment(PaymentRequest request) {
        if (request.getAmount() == null || request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("Ödeme tutarı sıfırdan büyük olmalıdır.");
        }

        Stay stay = stayRepository.findById(request.getStayId())
                .orElseThrow(() -> new ResourceNotFoundException("Konaklama kaydı bulunamadı. ID: " + request.getStayId()));

        BigDecimal grandTotal = stayService.calculateStayTotal(stay);

        if (grandTotal == null || grandTotal.compareTo(BigDecimal.ZERO) <= 0) {
            Reservation res = stay.getReservation();
            if (res != null && res.getRoom() != null && res.getRoom().getRoomType() != null) {
                long nights = ChronoUnit.DAYS.between(res.getCheckInDate(), res.getCheckOutDate());
                if (nights < 1) nights = 1;
                BigDecimal basePrice = res.getRoom().getRoomType().getBasePrice();
                if (basePrice != null) {
                    grandTotal = basePrice.multiply(BigDecimal.valueOf(nights));
                }
            }
        }

        if (grandTotal == null) {
            grandTotal = BigDecimal.ZERO;
        }

        BigDecimal alreadyPaid = paymentRepository.findByStayId(stay.getId())
                .stream()
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal remaining = grandTotal.subtract(alreadyPaid);
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("Bu konaklamanın ödemesi zaten tamamlanmıştır. Kalan borç: 0.00 TL");
        }
        if (request.getAmount().compareTo(remaining) > 0) {
            throw new BusinessRuleException("Ödeme tutarı kalan borcu aşıyor. Kalan tutar: " + remaining + " TL");
        }

        Payment payment = new Payment();
        payment.setStay(stay);
        payment.setAmount(request.getAmount());
        payment.setPaymentMethod(request.getPaymentMethod());
        payment.setPaymentDate(LocalDateTime.now());

        return paymentRepository.save(payment);
    }

    @Transactional(readOnly = true)
    public List<Payment> getPaymentsByStayId(Integer stayId) {
        return paymentRepository.findByStayId(stayId);
    }
}