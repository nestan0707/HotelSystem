package com.otel.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "Misafir")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Guest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "misafir_id")
    private Integer id;

    @Column(name = "ad", nullable = false, length = 50)
    private String firstName;

    @Column(name = "soyad", nullable = false, length = 50)
    private String lastName;

    @Column(name = "tc_pasaport_no", nullable = false, unique = true, length = 20)
    private String identityNumber;

    @Column(name = "telefon", length = 20)
    private String phone;

    @Column(name = "eposta", length = 100)
    private String email;

    @Column(name = "dogum_tarihi")
    private LocalDate birthDate;
}
