package com.otel.backend.service;

import com.otel.backend.dto.ReservationRequest;
import com.otel.backend.dto.ReservationResponse;
import com.otel.backend.entity.Guest;
import com.otel.backend.entity.Reservation;
import com.otel.backend.entity.Room;
import com.otel.backend.entity.SeasonPrice;
import com.otel.backend.enums.ReservationStatus;
import com.otel.backend.enums.RoomStatus;
import com.otel.backend.exception.BusinessRuleException;
import com.otel.backend.exception.ResourceNotFoundException;
import com.otel.backend.repository.GuestRepository;
import com.otel.backend.repository.ReservationRepository;
import com.otel.backend.repository.RoomRepository;
import com.otel.backend.repository.SeasonPriceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReservationService {

    private final ReservationRepository reservationRepository;
    private final GuestRepository guestRepository;
    private final RoomRepository roomRepository;
    private final SeasonPriceRepository seasonPriceRepository;

    @Transactional
    public ReservationResponse createReservation(ReservationRequest request) {
        if (!request.getCheckOutDate().isAfter(request.getCheckInDate())) {
            throw new BusinessRuleException("Çıkış tarihi giriş tarihinden en az 1 gün sonra olmalıdır");
        }

        Guest guest = guestRepository.findById(request.getGuestId())
                .orElseThrow(() -> new ResourceNotFoundException("Misafir bulunamadı. ID: " + request.getGuestId()));

        Room room = roomRepository.findByIdWithLock(request.getRoomId())
                .orElseThrow(() -> new ResourceNotFoundException("Oda bulunamadı. ID: " + request.getRoomId()));

        if (room.getStatus() == RoomStatus.bakimda) {
            throw new BusinessRuleException("Seçilen oda şu anda bakımdadır");
        }

        if (request.getGuestCount() > room.getRoomType().getCapacity()) {
            throw new BusinessRuleException("Misafir sayısı oda kapasitesini aşıyor. Maksimum kapasite: " + room.getRoomType().getCapacity());
        }

        List<Object[]> availableRooms = roomRepository.findAvailableRoomsRaw(request.getCheckInDate(), request.getCheckOutDate());
        boolean isRoomAvailable = availableRooms.stream()
                .anyMatch(row -> ((Number) row[0]).intValue() == room.getId());
        if (!isRoomAvailable) {
            throw new BusinessRuleException("Seçilen oda belirtilen tarihler arasında dolu");
        }

        Reservation reservation = new Reservation();
        reservation.setGuest(guest);
        reservation.setRoom(room);
        reservation.setCheckInDate(request.getCheckInDate());
        reservation.setCheckOutDate(request.getCheckOutDate());
        reservation.setGuestCount(request.getGuestCount());
        reservation.setStatus(ReservationStatus.onayli);

        Reservation savedReservation = reservationRepository.save(reservation);
        return mapToResponse(savedReservation);
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> getAllReservations() {
        return reservationRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ReservationResponse getReservationById(Integer id) {
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Rezervasyon bulunamadı. ID: " + id));
        return mapToResponse(reservation);
    }

    @Transactional
    public ReservationResponse cancelReservation(Integer id) {
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Rezervasyon bulunamadı. ID: " + id));

        if (reservation.getStatus() == ReservationStatus.tamamlandi) {
            throw new BusinessRuleException("Tamamlanmış rezervasyon iptal edilemez");
        }

        reservation.setStatus(ReservationStatus.iptal);
        return mapToResponse(reservationRepository.save(reservation));
    }

    public BigDecimal calculateTotalPrice(Room room, LocalDate checkIn, LocalDate checkOut) {
        BigDecimal basePrice = room.getRoomType().getBasePrice();
        List<SeasonPrice> seasons = seasonPriceRepository.findAll();
        BigDecimal total = BigDecimal.ZERO;

        for (LocalDate date = checkIn; date.isBefore(checkOut); date = date.plusDays(1)) {
            LocalDate currentDate = date;
            BigDecimal nightlyRate = seasons.stream()
                    .filter(s -> s.getRoomType().getId().equals(room.getRoomType().getId()))
                    .filter(s -> !currentDate.isBefore(s.getStartDate()) && !currentDate.isAfter(s.getEndDate()))
                    .map(SeasonPrice::getNightlyPrice)
                    .findFirst()
                    .orElse(basePrice);

            total = total.add(nightlyRate);
        }

        return total;
    }

    private ReservationResponse mapToResponse(Reservation reservation) {
        BigDecimal estimated = calculateTotalPrice(
                reservation.getRoom(),
                reservation.getCheckInDate(),
                reservation.getCheckOutDate()
        );

        return ReservationResponse.builder()
                .id(reservation.getId())
                .guestId(reservation.getGuest().getId())
                .guestFullName(reservation.getGuest().getFirstName() + " " + reservation.getGuest().getLastName())
                .roomId(reservation.getRoom().getId())
                .roomNumber(reservation.getRoom().getRoomNumber())
                .roomTypeName(reservation.getRoom().getRoomType().getName())
                .checkInDate(reservation.getCheckInDate())
                .checkOutDate(reservation.getCheckOutDate())
                .guestCount(reservation.getGuestCount())
                .estimatedPrice(estimated)
                .status(reservation.getStatus())
                .createdAt(reservation.getCreatedAt())
                .build();
    }

    @Transactional
    public ReservationResponse updateReservationDates(Integer id, LocalDate checkInDate, LocalDate checkOutDate) {
        if (!checkOutDate.isAfter(checkInDate)) {
            throw new BusinessRuleException("Çıkış tarihi giriş tarihinden en az 1 gün sonra olmalıdır");
        }

        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Rezervasyon bulunamadı. ID: " + id));

        if (reservation.getStatus() == ReservationStatus.iptal) {
            throw new BusinessRuleException("İptal edilmiş rezervasyonun tarihleri değiştirilemez");
        }

        List<Reservation> conflicts = reservationRepository.findAll().stream()
                .filter(r -> !r.getId().equals(id))
                .filter(r -> r.getRoom().getId().equals(reservation.getRoom().getId()))
                .filter(r -> r.getStatus() != ReservationStatus.iptal)
                .filter(r -> r.getCheckInDate().isBefore(checkOutDate) && r.getCheckOutDate().isAfter(checkInDate))
                .toList();

        if (!conflicts.isEmpty()) {
            throw new BusinessRuleException("Seçilen yeni tarih aralığında oda başka bir rezervasyonla çakışıyor");
        }

        reservation.setCheckInDate(checkInDate);
        reservation.setCheckOutDate(checkOutDate);
        return mapToResponse(reservationRepository.save(reservation));
    }

    @Transactional
    public ReservationResponse updateReservationStatus(Integer id, ReservationStatus status) {
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Rezervasyon bulunamadı. ID: " + id));

        reservation.setStatus(status);
        return mapToResponse(reservationRepository.save(reservation));
    }
}