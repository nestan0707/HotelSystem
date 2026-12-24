package com.otel.backend.controller;

import com.otel.backend.entity.RoomReview;
import com.otel.backend.service.RoomReviewService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class RoomReviewController {

    private final RoomReviewService reviewService;

    @GetMapping
    public ResponseEntity<List<RoomReview>> getAll() {
        return ResponseEntity.ok(reviewService.getAll());
    }

    @GetMapping("/room/{roomId}")
    public ResponseEntity<List<RoomReview>> getByRoom(@PathVariable Integer roomId) {
        return ResponseEntity.ok(reviewService.getByRoom(roomId));
    }

    @GetMapping("/averages")
    public ResponseEntity<Map<Integer, Map<String, Object>>> getRoomAverages() {
        return ResponseEntity.ok(reviewService.getRoomAverages());
    }

    @PostMapping
    public ResponseEntity<RoomReview> create(@RequestBody Map<String, Object> body) {
        Integer roomId = Integer.parseInt(String.valueOf(body.get("roomId")));
        Integer guestId = Integer.parseInt(String.valueOf(body.get("guestId")));
        Integer rating = Integer.parseInt(String.valueOf(body.get("rating")));
        String comment = String.valueOf(body.get("comment"));

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reviewService.create(roomId, guestId, rating, comment));
    }
}