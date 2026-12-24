package com.otel.backend.service;

import com.otel.backend.entity.RoomType;
import com.otel.backend.entity.SeasonPrice;
import com.otel.backend.repository.RoomTypeRepository;
import com.otel.backend.repository.SeasonPriceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class SeasonPriceService {

    private final SeasonPriceRepository seasonPriceRepository;
    private final RoomTypeRepository roomTypeRepository;

    public List<SeasonPrice> getAll() {
        return seasonPriceRepository.findAll();
    }

    public Optional<SeasonPrice> getActivePrice(Integer roomTypeId, LocalDate date) {
        return seasonPriceRepository.findActiveSeasonPrice(roomTypeId, date);
    }

    public SeasonPrice create(Integer roomTypeId, LocalDate startDate, LocalDate endDate, BigDecimal nightlyPrice) {
        if (endDate.isBefore(startDate)) {
            throw new IllegalArgumentException("Bitiş tarihi başlangıç tarihinden önce olamaz");
        }
        RoomType roomType = roomTypeRepository.findById(roomTypeId)
                .orElseThrow(() -> new RuntimeException("Oda tipi bulunamadı: " + roomTypeId));

        SeasonPrice sp = new SeasonPrice();
        sp.setRoomType(roomType);
        sp.setStartDate(startDate);
        sp.setEndDate(endDate);
        sp.setNightlyPrice(nightlyPrice);

        return seasonPriceRepository.save(sp);
    }

    public void delete(Integer id) {
        seasonPriceRepository.deleteById(id);
    }
}