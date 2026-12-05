package com.otel.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "KonaklamaHizmeti")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class StayService {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "kh_id")
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "konaklama_id", nullable = false)
    private Stay stay;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "ek_hizmet_id", nullable = false)
    private ExtraService extraService;

    @Column(name = "adet")
    private Integer quantity = 1;

    @Column(name = "tarih", insertable = false, updatable = false)
    private LocalDateTime date;
}