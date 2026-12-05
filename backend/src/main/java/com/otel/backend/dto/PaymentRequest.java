package com.otel.backend.dto;

import com.otel.backend.enums.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class PaymentRequest {

    @NotNull(message = "Konaklama (Stay) ID zorunludur")
    private Integer stayId;

    @NotNull(message = "Ödeme tutarı zorunludur")
    @DecimalMin(value = "0.01", message = "Ödeme tutarı 0'dan büyük olmalıdır")
    private BigDecimal amount;

    @NotNull(message = "Ödeme yöntemi zorunludur")
    private PaymentMethod paymentMethod;
}