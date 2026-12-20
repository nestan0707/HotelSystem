package com.otel.backend.entity;

import com.otel.backend.enums.RoomStatus;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "Oda")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Room {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "oda_id")
    private Integer id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "oda_tipi_id", nullable = false)
    private RoomType roomType;

    @Column(name = "oda_numarasi", nullable = false, unique = true, length = 10)
    private String roomNumber;

    @Column(name = "kat", nullable = false)
    private Integer floor;
    
    @Column(name = "aciklama", columnDefinition = "TEXT")
    private String description;

    @Column(name = "gorsel_url", columnDefinition = "LONGTEXT")
    private String imageUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "durum", nullable = false)
    private RoomStatus status = RoomStatus.bos;
}