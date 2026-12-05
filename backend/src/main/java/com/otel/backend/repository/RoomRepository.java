package com.otel.backend.repository;

import com.otel.backend.entity.Room;
import com.otel.backend.enums.RoomStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface RoomRepository extends JpaRepository<Room, Integer> {

    Optional<Room> findByRoomNumber(String roomNumber);

    List<Room> findByStatus(RoomStatus status);

    List<Room> findByRoomTypeId(Integer roomTypeId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Room r WHERE r.id = :id")
    Optional<Room> findByIdWithLock(@Param("id") Integer id);

    @Query(value = "CALL sp_musait_odalari_getir(:checkInDate, :checkOutDate)", nativeQuery = true)
    List<Object[]> findAvailableRoomsRaw(
            @Param("checkInDate") LocalDate checkInDate,
            @Param("checkOutDate") LocalDate checkOutDate
    );

    @Query("""
            SELECT r FROM Room r
            WHERE r.status <> com.otel.backend.enums.RoomStatus.bakimda
            AND r.id NOT IN (
                SELECT res.room.id FROM Reservation res
                WHERE res.status IN (
                    com.otel.backend.enums.ReservationStatus.beklemede,
                    com.otel.backend.enums.ReservationStatus.onayli
                )
                AND res.checkInDate < :checkOut
                AND res.checkOutDate > :checkIn
            )
            """)
    List<Room> findAvailableRooms(@Param("checkIn") LocalDate checkIn, @Param("checkOut") LocalDate checkOut);
}