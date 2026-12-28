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

INSERT INTO Misafir (ad, soyad, tc_pasaport_no, telefon, eposta, dogum_tarihi) VALUES
('Ahmet', 'Yilmaz', '12345678901', '05321112233', 'ahmet.yilmaz@example.com', '1992-05-14'),
('Elif', 'Sahin', '23456789012', '05332223344', 'elif.sahin@example.com', '1995-08-22'),
('Murat', 'Arslan', '34567890123', '05353334455', 'murat.arslan@example.com', '1988-11-03'),
('Zeynep', 'Kilic', '45678901234', '05364445566', 'zeynep.kilic@example.com', '1990-02-19');

INSERT INTO Rezervasyon (misafir_id, oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi, durum) VALUES
(1, 1, '2026-12-20', '2026-12-23', 2, 'tamamlandi'),
(2, 3, '2026-12-27', '2026-12-30', 2, 'onayli'),
(3, 5, '2027-01-10', '2027-01-14', 4, 'onayli'),
(4, 2, '2027-02-01', '2027-02-04', 2, 'onayli'),
(1, 1, '2027-02-10', '2027-02-12', 2, 'iptal');

INSERT INTO Konaklama (rez_id, islem_yapan_personel_id, gercek_giris_zamani, gercek_cikis_zamani) VALUES
(1, 1, '2026-12-20 14:15:00', '2026-12-23 11:30:00'),
(2, 1, '2026-12-27 15:00:00', NULL);

INSERT INTO KonaklamaHizmeti (konaklama_id, ek_hizmet_id, adet) VALUES
(1, 1, 2),
(1, 4, 1),
(2, 2, 1);

INSERT INTO Odeme (konaklama_id, tutar, odeme_turu) VALUES
(1, 6350.00, 'Kredi Karti'),
(2, 3000.00, 'Nakit');

INSERT INTO TemizlikKaydi (oda_id, personel_id, durum) VALUES
(1, 2, 'tamamlandi'),
(4, 2, 'devam_ediyor');