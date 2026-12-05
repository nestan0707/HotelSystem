package com.otel.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "IslemLog")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ActionLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "log_id")
    private Long id;

    @Column(name = "tablo_adi", nullable = false, length = 50)
    private String tableName;

    @Column(name = "islem_turu", nullable = false, length = 20)
    private String actionType;

    @Column(name = "islem_tarihi", insertable = false, updatable = false)
    private LocalDateTime actionDate;

    @Column(name = "detay", columnDefinition = "TEXT")
    private String details;
}