package com.otel.backend.repository;

import com.otel.backend.entity.StayService;
import org.springframework.data.jpa.repository.JpaRepository;


import java.util.List;


public interface StayServiceRepository extends JpaRepository<StayService, Integer> {
    List<StayService> findByStayId(Integer stayId);
}