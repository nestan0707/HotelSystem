package com.otel.backend.repository;

import com.otel.backend.entity.Reservation;
import com.otel.backend.enums.ReservationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;


import java.time.LocalDate;
import java.util.List;


public interface ReservationRepository extends JpaRepository<Reservation, Integer> {

    List<Reservation> findByGuestId(Integer guestId);

    List<Reservation> findByRoomId(Integer roomId);

    List<Reservation> findByStatus(ReservationStatus status);

    @Query("SELECT r FROM Reservation r WHERE r.room.id = :roomId " +
           "AND r.status IN ('beklemede', 'onayli') " +
           "AND (r.checkInDate < :checkOutDate AND r.checkOutDate > :checkInDate)")
    List<Reservation> findConflictingReservations(
            @Param("roomId") Integer roomId,
            @Param("checkInDate") LocalDate checkInDate,
            @Param("checkOutDate") LocalDate checkOutDate
    );
}