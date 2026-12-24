package com.otel.backend.repository;

import com.otel.backend.entity.RoomReview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RoomReviewRepository extends JpaRepository<RoomReview, Integer> {
    List<RoomReview> findByRoomIdOrderByCreatedAtDesc(Integer roomId);
}