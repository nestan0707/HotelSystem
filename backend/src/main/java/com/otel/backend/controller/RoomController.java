package com.otel.backend.controller;

import com.otel.backend.dto.RoomResponse;
import com.otel.backend.entity.Room;
import com.otel.backend.entity.RoomType;
import com.otel.backend.enums.RoomStatus;
import com.otel.backend.repository.RoomRepository;
import com.otel.backend.repository.RoomTypeRepository;
import com.otel.backend.service.RoomService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/rooms")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class RoomController {

    private final RoomService roomService;
    private final RoomRepository roomRepository;
    private final RoomTypeRepository roomTypeRepository;

    @GetMapping
    public ResponseEntity<List<RoomResponse>> getAllRooms() {
        return ResponseEntity.ok(roomService.getAllRooms());
    }

    @GetMapping("/{id}")
    public ResponseEntity<RoomResponse> getRoomById(@PathVariable Integer id) {
        return ResponseEntity.ok(roomService.getRoomById(id));
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<RoomResponse>> getRoomsByStatus(@PathVariable RoomStatus status) {
        return ResponseEntity.ok(roomService.getRoomsByStatus(status));
    }

    @GetMapping("/available")
    public ResponseEntity<List<RoomResponse>> getAvailableRooms(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkIn,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOut) {
        return ResponseEntity.ok(roomService.getAvailableRooms(checkIn, checkOut));
    }

    @PostMapping
    public ResponseEntity<Room> createRoom(@RequestBody Map<String, Object> body) {
        Room room = new Room();
        room.setRoomNumber(String.valueOf(body.get("roomNumber")));
        room.setFloor(Integer.parseInt(String.valueOf(body.get("floor"))));
        room.setDescription(body.get("description") != null ? String.valueOf(body.get("description")) : "");
        room.setImageUrl(body.get("imageUrl") != null ? String.valueOf(body.get("imageUrl")) : "");

        String statusStr = body.get("status") != null ? String.valueOf(body.get("status")) : "bos";
        room.setStatus(RoomStatus.valueOf(statusStr));

        Integer roomTypeId = Integer.parseInt(String.valueOf(body.get("roomTypeId")));
        RoomType roomType = roomTypeRepository.findById(roomTypeId)
                .orElseThrow(() -> new RuntimeException("Oda tipi bulunamadı: " + roomTypeId));
        room.setRoomType(roomType);

        Room saved = roomRepository.save(room);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Room> updateRoom(@PathVariable Integer id, @RequestBody Map<String, Object> body) {
        Room room = roomRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Oda bulunamadı: " + id));

        if (body.get("imageUrl") != null) {
            room.setImageUrl(String.valueOf(body.get("imageUrl")));
        }
        if (body.get("description") != null) {
            room.setDescription(String.valueOf(body.get("description")));
        }
        if (body.get("status") != null) {
            room.setStatus(RoomStatus.valueOf(String.valueOf(body.get("status"))));
        }

        return ResponseEntity.ok(roomRepository.save(room));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<RoomResponse> updateRoomStatus(@PathVariable Integer id, @RequestParam RoomStatus status) {
        return ResponseEntity.ok(roomService.updateRoomStatus(id, status));
    }

    @PostMapping(value = "/upload-images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<List<String>> uploadRoomImages(@RequestParam("files") MultipartFile[] files) throws IOException {
        Path uploadDir = Paths.get("uploads", "rooms");
        Files.createDirectories(uploadDir);

        List<String> urls = new ArrayList<>();
        for (MultipartFile file : files) {
            if (file.isEmpty()) continue;
            String original = file.getOriginalFilename() != null ? file.getOriginalFilename() : "room.png";
            String safeName = UUID.randomUUID() + "_" + original.replaceAll("[^a-zA-Z0-9._-]", "_");
            Path target = uploadDir.resolve(safeName);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            urls.add("http://localhost:8080/uploads/rooms/" + safeName);
        }
        return ResponseEntity.ok(urls);
    }
}