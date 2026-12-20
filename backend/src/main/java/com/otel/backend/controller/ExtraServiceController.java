package com.otel.backend.controller;

import com.otel.backend.entity.ExtraService;
import com.otel.backend.repository.ExtraServiceRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/extra-services")
public class ExtraServiceController {

    private final ExtraServiceRepository extraServiceRepository;

    public ExtraServiceController(ExtraServiceRepository extraServiceRepository) {
        this.extraServiceRepository = extraServiceRepository;
    }

    @GetMapping
    public List<ExtraService> getAll() {
        return extraServiceRepository.findAll();
    }

    @PostMapping
    public ResponseEntity<ExtraService> create(@RequestBody ExtraService service) {
        return ResponseEntity.status(HttpStatus.CREATED).body(extraServiceRepository.save(service));
    }
}