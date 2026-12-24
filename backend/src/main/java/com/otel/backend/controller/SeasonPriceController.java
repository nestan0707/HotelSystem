package com.otel.backend.controller;

import com.otel.backend.entity.SeasonPrice;
import com.otel.backend.service.SeasonPriceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/seasonal-prices")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class SeasonPriceController {

    private final SeasonPriceService seasonPriceService;

    @GetMapping
    public ResponseEntity<List<SeasonPrice>> getAll() {
        return ResponseEntity.ok(seasonPriceService.getAll());
    }

    @GetMapping("/active")
    public ResponseEntity<SeasonPrice> getActivePrice(
            @RequestParam Integer roomTypeId,
            @RequestParam String date) {
        return seasonPriceService.getActivePrice(roomTypeId, LocalDate.parse(date))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.noContent().build());
    }

    @PostMapping
    public ResponseEntity<SeasonPrice> create(@RequestBody Map<String, Object> body) {
        Integer roomTypeId = Integer.parseInt(String.valueOf(body.get("roomTypeId")));
        LocalDate startDate = LocalDate.parse(String.valueOf(body.get("startDate")));
        LocalDate endDate = LocalDate.parse(String.valueOf(body.get("endDate")));
        BigDecimal nightlyPrice = new BigDecimal(String.valueOf(body.get("nightlyPrice")));

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(seasonPriceService.create(roomTypeId, startDate, endDate, nightlyPrice));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        seasonPriceService.delete(id);
        return ResponseEntity.noContent().build();
    }
}