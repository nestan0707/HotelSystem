package com.otel.backend.entity;

import com.otel.backend.enums.UserRole;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "Kullanici")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "kullanici_id")
    private Integer id;

    @Column(name = "kullanici_adi", nullable = false, unique = true, length = 50)
    private String username;

    @Column(name = "sifre_hash", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "rol", nullable = false)
    private UserRole role;

    @OneToOne
    @JoinColumn(name = "misafir_id")
    private Guest guest;

    @OneToOne
    @JoinColumn(name = "personel_id")
    private Staff staff;
}