package com.otel.backend.service;

import com.otel.backend.dto.CheckInRequest;
import com.otel.backend.dto.StayResponse;
import com.otel.backend.entity.Reservation;
import com.otel.backend.entity.Room;
import com.otel.backend.entity.Staff;
import com.otel.backend.entity.Stay;
import com.otel.backend.enums.ReservationStatus;
import com.otel.backend.enums.RoomStatus;
import com.otel.backend.exception.BusinessRuleException;
import com.otel.backend.exception.ResourceNotFoundException;
import com.otel.backend.repository.ReservationRepository;
import com.otel.backend.repository.RoomRepository;
import com.otel.backend.repository.StaffRepository;
import com.otel.backend.repository.StayRepository;
import com.otel.backend.repository.StayServiceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class StayService {

    private final StayRepository stayRepository;
    private final ReservationRepository reservationRepository;
    private final StaffRepository staffRepository;
    private final StayServiceRepository stayServiceRepository;
    private final ReservationService reservationService;
    private final RoomRepository roomRepository;

    @Transactional
    public StayResponse checkIn(CheckInRequest request) {
        Reservation reservation = reservationRepository.findById(request.getReservationId())
                .orElseThrow(() -> new ResourceNotFoundException("Rezervasyon bulunamadı. ID: " + request.getReservationId()));

        if (reservation.getStatus() != ReservationStatus.onayli && reservation.getStatus() != ReservationStatus.beklemede) {
            throw new BusinessRuleException("Bu rezervasyon durumu ile giriş yapılamaz: " + reservation.getStatus());
        }

        Room room = reservation.getRoom();
        if (room != null && room.getStatus() == RoomStatus.temizlikte) {
            throw new BusinessRuleException("Bu oda şu an kirli. Giriş yapmadan önce odayı temizlendi olarak işaretleyin.");
        }

        Staff staff = staffRepository.findById(request.getStaffId())
                .orElseThrow(() -> new ResourceNotFoundException("Personel bulunamadı. ID: " + request.getStaffId()));

        Stay stay = new Stay();
        stay.setReservation(reservation);
        stay.setStaff(staff);
        stay.setActualCheckIn(LocalDateTime.now());

        reservation.setStatus(ReservationStatus.tamamlandi);
        reservationRepository.save(reservation);

        Stay savedStay = stayRepository.save(stay);
        return mapToResponse(savedStay);
    }

    @Transactional(rollbackFor = Exception.class)
    public StayResponse checkOut(Integer stayId) {
        Stay stay = stayRepository.findById(stayId)
                .orElseThrow(() -> new ResourceNotFoundException("Konaklama bulunamadı. ID: " + stayId));

        if (stay.getActualCheckOut() != null) {
            throw new BusinessRuleException("Bu konaklama için check-out işlemi zaten tamamlanmış.");
        }

        stay.setActualCheckOut(LocalDateTime.now());

        Reservation reservation = stay.getReservation();
        if (reservation != null) {
            reservation.setStatus(ReservationStatus.tamamlandi);
            reservationRepository.save(reservation);

            Room room = reservation.getRoom();
            if (room != null) {
                room.setStatus(RoomStatus.temizlikte);
                roomRepository.save(room);
            }
        }

        Stay saved = stayRepository.save(stay);
        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<StayResponse> getAllStays() {
        return stayRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public StayResponse getStayById(Integer id) {
        Stay stay = stayRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Konaklama kaydı bulunamadı. ID: " + id));
        return mapToResponse(stay);
    }

    public BigDecimal calculateStayTotal(Stay stay) {
        Reservation res = stay.getReservation();
        BigDecimal roomTotal = reservationService.calculateTotalPrice(
                res.getRoom(),
                res.getCheckInDate(),
                res.getCheckOutDate()
        );

        BigDecimal extrasTotal = stayServiceRepository.findByStayId(stay.getId())
                .stream()
                .map(item -> item.getExtraService().getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return roomTotal.add(extrasTotal);
    }

    private StayResponse mapToResponse(Stay stay) {
        Reservation res = stay.getReservation();
        return StayResponse.builder()
                .id(stay.getId())
                .reservationId(res.getId())
                .guestFullName(res.getGuest().getFirstName() + " " + res.getGuest().getLastName())
                .roomNumber(res.getRoom().getRoomNumber())
                .staffFullName(stay.getStaff().getFirstName() + " " + stay.getStaff().getLastName())
                .actualCheckIn(stay.getActualCheckIn())
                .actualCheckOut(stay.getActualCheckOut())
                .totalAmount(calculateStayTotal(stay))
                .build();
    }
}