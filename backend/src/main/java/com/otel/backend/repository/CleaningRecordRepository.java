package com.otel.backend.repository;

import com.otel.backend.entity.CleaningRecord;
import org.springframework.data.jpa.repository.JpaRepository;


import java.util.List;


public interface CleaningRecordRepository extends JpaRepository<CleaningRecord, Integer> {
    List<CleaningRecord> findByRoomId(Integer roomId);
    List<CleaningRecord> findByStaffId(Integer staffId);
}