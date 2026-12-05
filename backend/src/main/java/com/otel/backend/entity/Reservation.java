package com.otel.backend.entity;

import com.otel.backend.enums.ReservationStatus;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "Rezervasyon")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Reservation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "rez_id")
    private Integer id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "misafir_id", nullable = false)
    private Guest guest;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "oda_id", nullable = false)
    private Room room;

    @Column(name = "giris_tarihi", nullable = false)
    private LocalDate checkInDate;

    @Column(name = "cikis_tarihi", nullable = false)
    private LocalDate checkOutDate;

    @Column(name = "kisi_sayisi", nullable = false)
    private Integer guestCount;

    @Enumerated(EnumType.STRING)
    @Column(name = "durum")
    private ReservationStatus status = ReservationStatus.beklemede;

    @Column(name = "olusturma_tarihi", insertable = false, updatable = false)
    private LocalDateTime createdAt;
}