package com.otel.backend.dto;

import com.otel.backend.enums.RoomStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class RoomResponse {
    private Integer id;
    private String roomNumber;
    private Integer floor;
    private RoomStatus status;
    private Integer roomTypeId;
    private String roomTypeName;
    private Integer capacity;
    private BigDecimal basePrice;
    private String description;
    private String imageUrl;
}