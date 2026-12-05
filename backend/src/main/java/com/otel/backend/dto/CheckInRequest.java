package com.otel.backend.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CheckInRequest {

    @NotNull(message = "Rezervasyon ID zorunludur")
    private Integer reservationId;

    @NotNull(message = "İşlem yapan personel ID zorunludur")
    private Integer staffId;
}