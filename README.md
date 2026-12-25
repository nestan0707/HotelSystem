# 🏨 Otel Rezervasyon ve Konaklama Yönetim Sistemi
**Geliştirici:** Nestan Hamza Çetin

Bu proje; bir otel işletmesinin **oda, rezervasyon, konaklama (check-in/check-out), ek hizmet, ödeme, temizlik ve personel** süreçlerini uçtan uca otomatize etmek amacıyla geliştirilmiş tam kapsamlı (full-stack) bir veritabanı ve web otomasyon sistemidir.

## Kullanılan Teknolojiler

* **Veritabanı:** MySQL 8.0 (InnoDB Engine, 13 tablo, 3NF, Trigger, Stored Procedure, Transaction desteği)
* **Backend:** Java 17, Spring Boot 3, Spring Security, JWT (Bearer Token), Spring Data JPA
* **Frontend:** HTML5, TailwindCSS / Bootstrap, JavaScript
* **Ortam ve Test:** Docker Compose, Postman

## Proje Yapısı

* `backend/` — Spring Boot REST API (`Entity`, `Repository`, `Service`, `Controller`, `Security`) ve Dockerfile
* `frontend/` — Web tabanlı yönetim ve rezervasyon arayüzü
* `database/` — `schema.sql`, `mock_data.sql`, `triggers_procedures.sql`, `benchmark_and_transactions.sql`
* `docs/` — Güncel ER diyagramı (`Er_Diyagramı.png`) ve Postman API test ekran görüntüleri (`docs/postman_testleri/`)
* `docker-compose.yml` — MySQL, Backend ve Frontend konteyner tanımları

## Kurulum ve Çalıştırma (Docker Compose)

1. Proje kök dizininde tüm servisleri derleyip başlatın:
   ```bash
   docker compose up -d --build
   ```

### Çalışan Servisler

| Servis | Adres |
| :--- | :--- |
| **Backend (REST API)** | `http://localhost:8080/api` |
| **MySQL (Dış Bağlantı)** | `localhost:3306` |

## Hazır Test Hesabı

* **Yönetici:** `admin` / `123456`

## Veritabanı Mimarisi (ER Diyagramı)

Sistem 3NF uyumlu **13 ilişkisel tablodan** oluşmaktadır (`OdaTipi`, `Oda`, `SezonFiyati`, `Misafir`, `Personel`, `Kullanici`, `Rezervasyon`, `Konaklama`, `TemizlikKaydi`, `Odeme`, `EkHizmet`, `KonaklamaHizmeti`, `IslemLog`).

![ER Diyagramı](docs/Er_Diyagramı.png)

## API ve Veritabanı Testleri (Postman)

API güvenliği, iş kuralları, çakışma engeli ve log kayıtları Postman üzerinden uçtan uca test edilmiş ve tüm ekran görüntüleri aşağıda listelenmiştir:

### 1. Herkese Açık Oda Listesi (`GET /api/rooms` — `200 OK`)
![Oda Listesi](docs/postman_testleri/01_oda_listesi_200.jpg)

### 2. Yetkisiz Erişim Engeli (`GET /api/reservations` — `403 Forbidden`)
![Yetkisiz Erişim](docs/postman_testleri/02_yetkisiz_erisim_403.jpg)

### 3. Yönetici Girişi ve JWT Token Üretimi (`POST /api/auth/login` — `200 OK`)
![Admin Login](docs/postman_testleri/03_admin_login_token_200.jpg)

### 4. Rezervasyon Oluşturma (`POST /api/reservations` — `201 Created`)
![Rezervasyon Oluşturma](docs/postman_testleri/04_rezervasyon_olusturma_201.jpg)

### 5. Tarih Çakışma Engeli (`POST /api/reservations` — `400 Bad Request`)
![Tarih Çakışma Engeli](docs/postman_testleri/05_tarih_cakisma_engeli_400.jpg)

### 6. Rezervasyon Listesi ve Veri Bütünlüğü (`GET /api/reservations` — `200 OK`)
![Rezervasyon Listesi](docs/postman_testleri/06_rezervasyon_listesi_200.jpg)

### 7. İşlem Logları (`GET /api/action-logs` — `200 OK`)
![İşlem Logları](docs/postman_testleri/07_islem_loglari_200.jpg)