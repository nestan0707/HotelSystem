package com.otel.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class GuestRequest {

    @NotBlank(message = "Ad alanı boş olamaz")
    private String firstName;

    @NotBlank(message = "Soyad alanı boş olamaz")
    private String lastName;

    @NotBlank(message = "TC Kimlik / Pasaport numarası boş olamaz")
    @Size(min = 5, max = 20, message = "Kimlik numarası 5 ile 20 karakter arasında olmalıdır")
    private String identityNumber;

    @NotBlank(message = "Telefon numarası boş olamaz")
    private String phone;

    @Email(message = "Geçerli bir e-posta adresi giriniz")
    private String email;

   
}