package com.otel.backend.controller;

import com.otel.backend.entity.ActionLog;
import com.otel.backend.repository.ActionLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/action-logs")
@RequiredArgsConstructor
public class ActionLogController {

    private final ActionLogRepository actionLogRepository;

    @GetMapping
    public List<ActionLog> getAllLogs() {
        return actionLogRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }
}