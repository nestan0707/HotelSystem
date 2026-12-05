package com.otel.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "TemizlikKaydi")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CleaningRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "temizlik_id")
    private Integer id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "oda_id", nullable = false)
    private Room room;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "personel_id", nullable = false)
    private Staff staff;

    @Column(name = "tarih", insertable = false, updatable = false)
    private LocalDateTime date;

    @Column(name = "durum", nullable = false, length = 50)
    private String status;
}