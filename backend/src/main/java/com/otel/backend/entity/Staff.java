package com.otel.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "Personel")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Staff {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "personel_id")
    private Integer id;

    @Column(name = "ad", nullable = false, length = 50)
    private String firstName;

    @Column(name = "soyad", nullable = false, length = 50)
    private String lastName;

    @Column(name = "gorev", nullable = false, length = 50)
    private String position;

    @Column(name = "ise_giris_tarihi", nullable = false)
    private LocalDate hireDate;
}