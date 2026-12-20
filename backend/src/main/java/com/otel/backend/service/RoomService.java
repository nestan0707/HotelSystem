package com.otel.backend.service;

import com.otel.backend.dto.RoomResponse;
import com.otel.backend.entity.Room;
import com.otel.backend.enums.RoomStatus;
import com.otel.backend.exception.BusinessRuleException;
import com.otel.backend.exception.ResourceNotFoundException;
import com.otel.backend.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RoomService {

    private final RoomRepository roomRepository;

    @Transactional(readOnly = true)
    public List<RoomResponse> getAllRooms() {
        return roomRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public RoomResponse getRoomById(Integer id) {
        Room room = roomRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Oda bulunamadı. ID: " + id));
        return mapToResponse(room);
    }

    @Transactional(readOnly = true)
    public List<RoomResponse> getRoomsByStatus(RoomStatus status) {
        return roomRepository.findByStatus(status)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RoomResponse> getAvailableRooms(LocalDate checkIn, LocalDate checkOut) {
        if (!checkOut.isAfter(checkIn)) {
            throw new BusinessRuleException("Çıkış tarihi giriş tarihinden sonra olmalıdır");
        }
        return roomRepository.findAvailableRooms(checkIn, checkOut)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public RoomResponse updateRoomStatus(Integer id, RoomStatus newStatus) {
        Room room = roomRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Oda bulunamadı. ID: " + id));
        room.setStatus(newStatus);
        return mapToResponse(roomRepository.save(room));
    }

    private RoomResponse mapToResponse(Room room) {
        String description = (room.getDescription() != null && !room.getDescription().isBlank())
                ? room.getDescription()
                : room.getRoomType().getDescription();

        String imageUrl = (room.getImageUrl() != null && !room.getImageUrl().isBlank())
                ? room.getImageUrl()
                : room.getRoomType().getImageUrl();

        return RoomResponse.builder()
                .id(room.getId())
                .roomNumber(room.getRoomNumber())
                .floor(room.getFloor())
                .status(room.getStatus())
                .roomTypeId(room.getRoomType().getId())
                .roomTypeName(room.getRoomType().getName())
                .capacity(room.getRoomType().getCapacity())
                .basePrice(room.getRoomType().getBasePrice())
                .description(description)
                .imageUrl(imageUrl)
                .build();
    }
}