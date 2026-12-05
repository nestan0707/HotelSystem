package com.otel.backend.repository;

import com.otel.backend.entity.Staff;
import org.springframework.data.jpa.repository.JpaRepository;


import java.util.List;


public interface StaffRepository extends JpaRepository<Staff, Integer> {
    List<Staff> findByPosition(String position);
}