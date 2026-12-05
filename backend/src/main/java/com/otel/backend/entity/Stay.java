package com.otel.backend.entity;

import jakarta.persistence.*;
import lombok.*;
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

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "islem_yapan_personel_id", nullable = false)
    private Staff staff;

    @Column(name = "gercek_giris_zamani", nullable = false)
    private LocalDateTime actualCheckIn;

    @Column(name = "gercek_cikis_zamani")
    private LocalDateTime actualCheckOut;
}