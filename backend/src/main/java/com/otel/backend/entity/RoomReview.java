package com.otel.backend.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "OdaYorum")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RoomReview {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "yorum_id")
    private Integer id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "oda_id", nullable = false)
    private Room room;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "misafir_id", nullable = false)
    private Guest guest;

    @Column(name = "puan", nullable = false)
    private Integer rating;

    @Column(name = "yorum", nullable = false, columnDefinition = "TEXT")
    private String comment;

    @Column(name = "tarih")
    private LocalDateTime createdAt = LocalDateTime.now();
}