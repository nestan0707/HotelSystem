package com.otel.backend.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class ReservationRequest {

    @NotNull(message = "Misafir ID zorunludur")
    private Integer guestId;

    @NotNull(message = "Oda ID zorunludur")
    private Integer roomId;

    @NotNull(message = "Giriş tarihi zorunludur")
    @FutureOrPresent(message = "Giriş tarihi bugünden önce olamaz")
    private LocalDate checkInDate;

    @NotNull(message = "Çıkış tarihi zorunludur")
    @Future(message = "Çıkış tarihi gelecekte olmalıdır")
    private LocalDate checkOutDate;

    @NotNull(message = "Misafir sayısı zorunludur")
    @Min(value = 1, message = "En az 1 misafir olmalıdır")
    private Integer guestCount;
}