package com.otel.backend.repository;

import com.otel.backend.entity.ActionLog;
import org.springframework.data.jpa.repository.JpaRepository;


import java.util.List;


public interface ActionLogRepository extends JpaRepository<ActionLog, Long> {
    List<ActionLog> findByTableNameOrderByActionDateDesc(String tableName);
}