package com.otel.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "SezonFiyati")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SeasonPrice {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "sezon_id")
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "oda_tipi_id", nullable = false)
    private RoomType roomType;

    @Column(name = "baslangic_tarihi", nullable = false)
    private LocalDate startDate;

    @Column(name = "bitis_tarihi", nullable = false)
    private LocalDate endDate;

    @Column(name = "gecelik_fiyat", nullable = false, precision = 10, scale = 2)
    private BigDecimal nightlyPrice;
}