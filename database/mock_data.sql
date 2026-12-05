USE hotel_system;

INSERT INTO OdaTipi (tip_adi, kapasite, aciklama, temel_fiyat) VALUES
('Standart Oda', 2, 'Tek cift kisilik yatak, klima, TV ve ucretsiz Wi-Fi', 1500.00),
('Deluxe Oda', 3, 'Genis balkonlu, deniz manzarali ve oturma alanli oda', 2500.00),
('Aile Suiti', 4, 'Iki ayri yatak odali, genis aile konaklamalarina uygun suit', 4000.00);

INSERT INTO Oda (oda_numarasi, kat, oda_tipi_id, durum) VALUES
('101', 1, 1, 'bos'),
('102', 1, 1, 'bos'),
('201', 2, 2, 'bos'),
('202', 2, 2, 'temizlikte'),
('301', 3, 3, 'bos');

INSERT INTO SezonFiyati (oda_tipi_id, baslangic_tarihi, bitis_tarihi, gecelik_fiyat) VALUES
(1, '2026-12-01', '2026-12-31', 1800.00),
(2, '2026-12-01', '2026-12-31', 2900.00),
(3, '2026-12-01', '2026-12-31', 4500.00);

INSERT INTO Personel (ad, soyad, gorev, ise_giris_tarihi) VALUES
('Mehmet', 'Kaya', 'Resepsiyonist', '2025-03-10'),
('Ayse', 'Demir', 'Kat Hizmetleri', '2025-06-15'),
('Can', 'Ozturk', 'Otel Muduru', '2024-01-20');

INSERT INTO EkHizmet (hizmet_adi, birim_fiyat) VALUES
('Acik Bufe Kahvalti', 350.00),
('Havaalani Transferi', 1200.00),
('Spa ve Masaj Paketi', 900.00),
('Minibar Kullanimi', 250.00);