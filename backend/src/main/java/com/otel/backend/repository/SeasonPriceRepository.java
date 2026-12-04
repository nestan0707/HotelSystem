package com.otel.backend.repository;

import com.otel.backend.entity.SeasonPrice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;


import java.time.LocalDate;
import java.util.List;
import java.util.Optional;


public interface SeasonPriceRepository extends JpaRepository<SeasonPrice, Integer> {

    List<SeasonPrice> findByRoomTypeId(Integer roomTypeId);

    @Query("SELECT s FROM SeasonPrice s WHERE s.roomType.id = :roomTypeId " +
           "AND :targetDate BETWEEN s.startDate AND s.endDate")
    Optional<SeasonPrice> findActiveSeasonPrice(
            @Param("roomTypeId") Integer roomTypeId,
            @Param("targetDate") LocalDate targetDate
    );
}
