package com.otel.backend.service;

import com.otel.backend.entity.Guest;
import com.otel.backend.entity.Room;
import com.otel.backend.entity.RoomReview;
import com.otel.backend.repository.GuestRepository;
import com.otel.backend.repository.RoomRepository;
import com.otel.backend.repository.RoomReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class RoomReviewService {

    private final RoomReviewRepository reviewRepository;
    private final RoomRepository roomRepository;
    private final GuestRepository guestRepository;

    public List<RoomReview> getAll() {
        return reviewRepository.findAll();
    }

    public List<RoomReview> getByRoom(Integer roomId) {
        return reviewRepository.findByRoomIdOrderByCreatedAtDesc(roomId);
    }

    public RoomReview create(Integer roomId, Integer guestId, Integer rating, String comment) {
        if (rating < 1 || rating > 5) {
            throw new IllegalArgumentException("Puan 1 ile 5 arasında olmalıdır");
        }
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new RuntimeException("Oda bulunamadı: " + roomId));
        Guest guest = guestRepository.findById(guestId)
                .orElseThrow(() -> new RuntimeException("Misafir bulunamadı: " + guestId));

        RoomReview review = new RoomReview();
        review.setRoom(room);
        review.setGuest(guest);
        review.setRating(rating);
        review.setComment(comment.trim());
        review.setCreatedAt(LocalDateTime.now());

        return reviewRepository.save(review);
    }

    public Map<Integer, Map<String, Object>> getRoomAverages() {
        List<RoomReview> all = reviewRepository.findAll();
        Map<Integer, List<Integer>> ratingsByRoom = new HashMap<>();

        for (RoomReview rv : all) {
            Integer rId = rv.getRoom().getId();
            ratingsByRoom.computeIfAbsent(rId, k -> new ArrayList<>()).add(rv.getRating());
        }

        Map<Integer, Map<String, Object>> result = new HashMap<>();
        for (Map.Entry<Integer, List<Integer>> entry : ratingsByRoom.entrySet()) {
            List<Integer> list = entry.getValue();
            double avg = list.stream().mapToInt(Integer::intValue).average().orElse(0.0);
            double rounded = Math.round(avg * 10.0) / 10.0;

            Map<String, Object> info = new HashMap<>();
            info.put("average", rounded);
            info.put("count", list.size());
            result.put(entry.getKey(), info);
        }
        return result;
    }
}