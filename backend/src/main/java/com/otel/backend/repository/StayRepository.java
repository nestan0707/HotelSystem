package com.otel.backend.repository;

import com.otel.backend.entity.Stay;
import org.springframework.data.jpa.repository.JpaRepository;


import java.util.List;
import java.util.Optional;


public interface StayRepository extends JpaRepository<Stay, Integer> {
    Optional<Stay> findByReservationId(Integer reservationId);
    List<Stay> findByActualCheckOutIsNull();
}