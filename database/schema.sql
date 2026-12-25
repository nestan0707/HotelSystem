
CREATE TABLE OdaTipi (
    oda_tipi_id INT PRIMARY KEY AUTO_INCREMENT,
    tip_adi VARCHAR(50) NOT NULL,
    kapasite INT NOT NULL,
    aciklama TEXT,
    gorsel_url VARCHAR(500),
    temel_fiyat DECIMAL(10,2) NOT NULL
);

CREATE TABLE Oda (
    oda_id INT PRIMARY KEY AUTO_INCREMENT,
    oda_numarasi VARCHAR(10) UNIQUE NOT NULL,
    kat INT NOT NULL,
    oda_tipi_id INT NOT NULL,
    gorsel_url VARCHAR(500),
    aciklama TEXT NULL,
    durum ENUM('bos', 'dolu', 'temizlikte', 'bakimda') DEFAULT 'bos',
    FOREIGN KEY (oda_tipi_id) REFERENCES OdaTipi(oda_tipi_id)
);

CREATE TABLE SezonFiyati (
    sezon_id INT PRIMARY KEY AUTO_INCREMENT,
    oda_tipi_id INT NOT NULL,
    baslangic_tarihi DATE NOT NULL,
    bitis_tarihi DATE NOT NULL,
    gecelik_fiyat DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (oda_tipi_id) REFERENCES OdaTipi(oda_tipi_id),
    CONSTRAINT chk_sezon_tarih CHECK (bitis_tarihi >= baslangic_tarihi)
);

CREATE TABLE Misafir (
    misafir_id INT PRIMARY KEY AUTO_INCREMENT,
    ad VARCHAR(50) NOT NULL,
    soyad VARCHAR(50) NOT NULL,
    tc_pasaport_no VARCHAR(20) UNIQUE NOT NULL,
    telefon VARCHAR(20),
    eposta VARCHAR(100) UNIQUE NOT NULL,
    dogum_tarihi DATE
);

CREATE TABLE Personel (
    personel_id INT PRIMARY KEY AUTO_INCREMENT,
    ad VARCHAR(50) NOT NULL,
    soyad VARCHAR(50) NOT NULL,
    gorev VARCHAR(50) NOT NULL,
    ise_giris_tarihi DATE NOT NULL
);

CREATE TABLE Kullanici (
    kullanici_id INT PRIMARY KEY AUTO_INCREMENT,
    kullanici_adi VARCHAR(50) UNIQUE NOT NULL,
    sifre_hash VARCHAR(255) NOT NULL,
    rol ENUM('misafir', 'resepsiyon', 'yonetici') NOT NULL,
    misafir_id INT NULL,
    personel_id INT NULL,
    FOREIGN KEY (misafir_id) REFERENCES Misafir(misafir_id),
    FOREIGN KEY (personel_id) REFERENCES Personel(personel_id),
    CONSTRAINT chk_kullanici_baglanti CHECK (
        (misafir_id IS NOT NULL AND personel_id IS NULL) OR 
        (misafir_id IS NULL AND personel_id IS NOT NULL) OR
        (misafir_id IS NULL AND personel_id IS NULL)
    )
);

CREATE TABLE Rezervasyon (
    rez_id INT PRIMARY KEY AUTO_INCREMENT,
    misafir_id INT NOT NULL,
    oda_id INT NOT NULL,
    giris_tarihi DATE NOT NULL,
    cikis_tarihi DATE NOT NULL,
    kisi_sayisi INT NOT NULL,
    durum ENUM('beklemede', 'onayli', 'iptal', 'tamamlandi') DEFAULT 'beklemede',
    olusturma_tarihi DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (misafir_id) REFERENCES Misafir(misafir_id),
    FOREIGN KEY (oda_id) REFERENCES Oda(oda_id),
    CONSTRAINT chk_rezervasyon_tarih CHECK (cikis_tarihi > giris_tarihi)
);

CREATE TABLE Konaklama (
    konaklama_id INT PRIMARY KEY AUTO_INCREMENT,
    rez_id INT UNIQUE NOT NULL,
    islem_yapan_personel_id INT NOT NULL,
    gercek_giris_zamani DATETIME NOT NULL,
    gercek_cikis_zamani DATETIME NULL,
    FOREIGN KEY (rez_id) REFERENCES Rezervasyon(rez_id),
    FOREIGN KEY (islem_yapan_personel_id) REFERENCES Personel(personel_id)
);

CREATE TABLE EkHizmet (
    ek_hizmet_id INT PRIMARY KEY AUTO_INCREMENT,
    hizmet_adi VARCHAR(100) NOT NULL,
    birim_fiyat DECIMAL(10,2) NOT NULL
);

CREATE TABLE KonaklamaHizmeti (
    kh_id INT PRIMARY KEY AUTO_INCREMENT,
    konaklama_id INT NOT NULL,
    ek_hizmet_id INT NOT NULL,
    adet INT DEFAULT 1,
    tarih DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (konaklama_id) REFERENCES Konaklama(konaklama_id),
    FOREIGN KEY (ek_hizmet_id) REFERENCES EkHizmet(ek_hizmet_id)
);

CREATE TABLE Odeme (
    odeme_id INT PRIMARY KEY AUTO_INCREMENT,
    konaklama_id INT NOT NULL,
    tutar DECIMAL(10,2) NOT NULL,
    odeme_turu ENUM('nakit', 'kart') NOT NULL,
    tarih DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (konaklama_id) REFERENCES Konaklama(konaklama_id)
);

CREATE TABLE TemizlikKaydi (
    temizlik_id INT PRIMARY KEY AUTO_INCREMENT,
    oda_id INT NOT NULL,
    personel_id INT NOT NULL,
    tarih DATETIME DEFAULT CURRENT_TIMESTAMP,
    durum VARCHAR(50) NOT NULL,
    FOREIGN KEY (oda_id) REFERENCES Oda(oda_id),
    FOREIGN KEY (personel_id) REFERENCES Personel(personel_id)
);

CREATE TABLE IslemLog (
    log_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    tablo_adi VARCHAR(50) NOT NULL,
    islem_turu VARCHAR(20) NOT NULL,
    islem_tarihi DATETIME DEFAULT CURRENT_TIMESTAMP,
    detay TEXT
);
CREATE TABLE OdaYorum (
    yorum_id INT PRIMARY KEY AUTO_INCREMENT,
    oda_id INT NOT NULL,
    misafir_id INT NOT NULL,
    puan INT NOT NULL,
    yorum TEXT NOT NULL,
    tarih DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (oda_id) REFERENCES Oda(oda_id),
    FOREIGN KEY (misafir_id) REFERENCES Misafir(misafir_id),
    CONSTRAINT chk_yorum_puan CHECK (puan >= 1 AND puan <= 5)
);

CREATE INDEX idx_odayorum_oda ON OdaYorum (oda_id);
CREATE INDEX idx_rezervasyon_tarih ON Rezervasyon (giris_tarihi, cikis_tarihi, durum);
CREATE INDEX idx_rezervasyon_oda ON Rezervasyon (oda_id, durum);
CREATE INDEX idx_oda_durum ON Oda (durum);
CREATE INDEX idx_odeme_tarih ON Odeme (tarih);