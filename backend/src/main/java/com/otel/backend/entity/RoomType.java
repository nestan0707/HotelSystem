package com.otel.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "OdaTipi")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RoomType {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "oda_tipi_id")
    private Integer id;

    @Column(name = "tip_adi", nullable = false, length = 50)
    private String name;

    @Column(name = "kapasite", nullable = false)
    private Integer capacity;

    @Column(name = "aciklama", columnDefinition = "TEXT")
    private String description;

    @Column(name = "temel_fiyat", nullable = false, precision = 10, scale = 2)
    private BigDecimal basePrice;
    
    @Column(name = "gorsel_url", length = 500)
    private String imageUrl;
    

    
}