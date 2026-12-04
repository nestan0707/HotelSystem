package com.otel.backend.repository;

import com.otel.backend.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;


import java.util.List;


public interface PaymentRepository extends JpaRepository<Payment, Integer> {
    List<Payment> findByStayId(Integer stayId);
}