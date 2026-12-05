package com.otel.backend.service;

import com.otel.backend.dto.GuestRequest;
import com.otel.backend.dto.GuestResponse;
import com.otel.backend.entity.Guest;
import com.otel.backend.exception.BusinessRuleException;
import com.otel.backend.exception.ResourceNotFoundException;
import com.otel.backend.repository.GuestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class GuestService {

    private final GuestRepository guestRepository;

    @Transactional
    public GuestResponse createGuest(GuestRequest request) {
        if (guestRepository.existsByIdentityNumber(request.getIdentityNumber())) {
            throw new BusinessRuleException("Bu kimlik numarası ile kayıtlı bir misafir zaten mevcut: " + request.getIdentityNumber());
        }

        Guest guest = new Guest();
        guest.setFirstName(request.getFirstName());
        guest.setLastName(request.getLastName());
        guest.setIdentityNumber(request.getIdentityNumber());
        guest.setPhone(request.getPhone());
        guest.setEmail(request.getEmail());
       

        Guest savedGuest = guestRepository.save(guest);
        return mapToResponse(savedGuest);
    }

    @Transactional(readOnly = true)
    public List<GuestResponse> getAllGuests() {
        return guestRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public GuestResponse getGuestById(Integer id) {
        Guest guest = guestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Misafir bulunamadı. ID: " + id));
        return mapToResponse(guest);
    }

    @Transactional(readOnly = true)
    public GuestResponse getGuestByIdentityNumber(String identityNumber) {
        Guest guest = guestRepository.findByIdentityNumber(identityNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Kimlik numarasına ait misafir bulunamadı: " + identityNumber));
        return mapToResponse(guest);
    }

    @Transactional
    public GuestResponse updateGuest(Integer id, GuestRequest request) {
        Guest guest = guestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Misafir bulunamadı. ID: " + id));

        guest.setFirstName(request.getFirstName());
        guest.setLastName(request.getLastName());
        guest.setPhone(request.getPhone());
        guest.setEmail(request.getEmail());
        

        return mapToResponse(guestRepository.save(guest));
    }

    private GuestResponse mapToResponse(Guest guest) {
        return GuestResponse.builder()
                .id(guest.getId())
                .firstName(guest.getFirstName())
                .lastName(guest.getLastName())
                .identityNumber(guest.getIdentityNumber())
                .phone(guest.getPhone())
                .email(guest.getEmail())
                .build();
    }
}