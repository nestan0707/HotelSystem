package com.otel.backend.repository;

import com.otel.backend.entity.Guest;
import org.springframework.data.jpa.repository.JpaRepository;


import java.util.Optional;


public interface GuestRepository extends JpaRepository<Guest, Integer> {
    Optional<Guest> findByIdentityNumber(String identityNumber);
    Optional<Guest> findByEmail(String email);
    boolean existsByIdentityNumber(String identityNumber);
}