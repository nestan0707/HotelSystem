package com.otel.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "Konaklama")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Stay {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "konaklama_id")
    private Integer id;

    @OneToOne
    @JoinColumn(name = "rez_id", nullable = false, unique = true)
    private Reservation reservation;

    @Column(name = "gercek_giris_zamani", insertable = false, updatable = false)
    private LocalDateTime actualCheckIn;

    @Column(name = "gercek_cikis_zamani")
    private LocalDateTime actualCheckOut;

    @Column(name = "toplam_tutar", precision = 10, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;
}
