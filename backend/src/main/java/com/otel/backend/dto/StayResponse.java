package com.otel.backend.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class StayResponse {
    private Integer id;
    private Integer reservationId;
    private String guestFullName;
    private String roomNumber;
    private String staffFullName;
    private LocalDateTime actualCheckIn;
    private LocalDateTime actualCheckOut;
    private BigDecimal totalAmount;
}