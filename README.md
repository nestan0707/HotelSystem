 Otel Rezervasyon ve Konaklama Yönetim Sistemi

Bu proje, bir otel işletmesinin rezervasyon, konaklama, ek hizmet, ödeme ve personel yönetim süreçlerini otomatize etmek amacıyla geliştirilmiş kapsayıcı bir veritabanı ve backend/frontend otomasyon sistemidir.

Proje; ilişkisel veritabanı tasarımı (3NF), veri bütünlüğü kısıtları, iş kurallarının veritabanı seviyesinde (Trigger, Stored Procedure, Transaction) yürütülmesi, RESTful API mimarisi ve rol tabanlı yetkilendirme (JWT) ilkeleri doğrultusunda geliştirilmiştir.

📌 Proje Özellikleri ve Teknolojik Mimari

Veritabanı (DBMS): MySQL (InnoDB Engine)

Backend Teknolojisi: Java 17 / Spring Boot 3

Backend Mimari: Katmanlı Mimari (Entity, Repository, Service, Controller)

Güvenlik & Yetkilendirme: Spring Security + JWT (JSON Web Token) tabanlı Kimlik Doğrulama ve Rol Bazlı Erişim Control (Misafir, Resepsiyon, Yönetici)

Veritabanı Erişim Teknolojisi: Spring Data JPA + Stored Procedure / Native Query desteği

Frontend: Web Tabanlı Yönetim ve Rezervasyon Arayüzü (HTML5, TailwindCSS / Bootstrap, JavaScript)

