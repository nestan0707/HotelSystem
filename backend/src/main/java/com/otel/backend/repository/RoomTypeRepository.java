package com.otel.backend.repository;

import com.otel.backend.entity.RoomType;
import org.springframework.data.jpa.repository.JpaRepository;


import java.util.Optional;


public interface RoomTypeRepository extends JpaRepository<RoomType, Integer> {
    Optional<RoomType> findByName(String name);
}