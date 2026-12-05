package com.otel.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "EkHizmet")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExtraService {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ek_hizmet_id")
    private Integer id;

    @Column(name = "hizmet_adi", nullable = false, length = 100)
    private String name;

    @Column(name = "birim_fiyat", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;
}