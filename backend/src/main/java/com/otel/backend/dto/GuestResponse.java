package com.otel.backend.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class GuestResponse {
    private Integer id;
    private String firstName;
    private String lastName;
    private String identityNumber;
    private String phone;
    private String email;
    
}