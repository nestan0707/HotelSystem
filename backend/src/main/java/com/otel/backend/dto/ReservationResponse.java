package com.otel.backend.dto;

import com.otel.backend.enums.ReservationStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
public class ReservationResponse {
    private Integer id;
    private Integer guestId;
    private String guestFullName;
    private Integer roomId;
    private String roomNumber;
    private String roomTypeName;
    private LocalDate checkInDate;
    private LocalDate checkOutDate;
    private Integer guestCount;
    private BigDecimal estimatedPrice;
    private ReservationStatus status;
    private LocalDateTime createdAt;
}