USE hotel_system;

DELIMITER //

CREATE TRIGGER trg_konaklama_after_insert
AFTER INSERT ON Konaklama
FOR EACH ROW
BEGIN
    DECLARE v_oda_id INT;
    
    SELECT oda_id INTO v_oda_id FROM Rezervasyon WHERE rez_id = NEW.rez_id;
    
    UPDATE Oda SET durum = 'dolu' WHERE oda_id = v_oda_id;
    UPDATE Rezervasyon SET durum = 'tamamlandi' WHERE rez_id = NEW.rez_id;
    
    INSERT INTO IslemLog (tablo_adi, islem_turu, detay)
    VALUES ('Konaklama', 'INSERT', CONCAT('Check-in yapıldı. Konaklama ID: ', NEW.konaklama_id, ', Oda ID: ', v_oda_id));
END//

CREATE TRIGGER trg_konaklama_after_update
AFTER UPDATE ON Konaklama
FOR EACH ROW
BEGIN
    DECLARE v_oda_id INT;
    
    IF OLD.gercek_cikis_zamani IS NULL AND NEW.gercek_cikis_zamani IS NOT NULL THEN
        SELECT oda_id INTO v_oda_id FROM Rezervasyon WHERE rez_id = NEW.rez_id;
        UPDATE Oda SET durum = 'temizlikte' WHERE oda_id = v_oda_id;
        
        INSERT INTO IslemLog (tablo_adi, islem_turu, detay)
        VALUES ('Konaklama', 'CHECK_OUT', CONCAT('Check-out yapıldı. Oda temizliğe alındı. Oda ID: ', v_oda_id));
    END IF;
END//

CREATE TRIGGER trg_temizlik_after_insert
AFTER INSERT ON TemizlikKaydi
FOR EACH ROW
BEGIN
    IF NEW.durum = 'tamamlandi' THEN
        UPDATE Oda SET durum = 'bos' WHERE oda_id = NEW.oda_id;
        
        INSERT INTO IslemLog (tablo_adi, islem_turu, detay)
        VALUES ('TemizlikKaydi', 'INSERT', CONCAT('Oda temizlendi ve boşa çekildi. Oda ID: ', NEW.oda_id));
    END IF;
END//

CREATE TRIGGER trg_rezervasyon_after_insert
AFTER INSERT ON Rezervasyon
FOR EACH ROW
BEGIN
    INSERT INTO IslemLog (tablo_adi, islem_turu, detay)
    VALUES ('Rezervasyon', 'INSERT', CONCAT('Yeni rezervasyon oluşturuldu. Rez ID: ', NEW.rez_id, ', Misafir ID: ', NEW.misafir_id));
END//

CREATE TRIGGER trg_odeme_after_insert
AFTER INSERT ON Odeme
FOR EACH ROW
BEGIN
    INSERT INTO IslemLog (tablo_adi, islem_turu, detay)
    VALUES ('Odeme', 'INSERT', CONCAT('Ödeme alındı. Konaklama ID: ', NEW.konaklama_id, ', Tutar: ', NEW.tutar, ' TL'));
END//

CREATE PROCEDURE sp_musait_odalari_getir(
    IN p_giris_tarihi DATE,
    IN p_cikis_tarihi DATE
)
BEGIN
    SELECT o.oda_id, o.oda_numarasi, o.kat, ot.tip_adi, ot.kapasite, ot.temel_fiyat
    FROM Oda o
    INNER JOIN OdaTipi ot ON o.oda_tipi_id = ot.oda_tipi_id
    WHERE o.durum != 'bakimda'
      AND o.oda_id NOT IN (
          SELECT r.oda_id
          FROM Rezervasyon r
          LEFT JOIN Konaklama k ON k.rez_id = r.rez_id
          WHERE r.durum IN ('beklemede', 'onayli', 'tamamlandi')
            AND k.gercek_cikis_zamani IS NULL
            AND (r.giris_tarihi < p_cikis_tarihi AND r.cikis_tarihi > p_giris_tarihi)
      );
END//

DELIMITER ;
CREATE OR REPLACE VIEW vw_aktif_konaklamalar AS
SELECT
    k.konaklama_id,
    r.rez_id,
    o.oda_numarasi,
    ot.tip_adi AS oda_tipi,
    CONCAT(m.ad, ' ', m.soyad) AS misafir_ad_soyad,
    m.tc_pasaport_no,
    m.telefon,
    r.giris_tarihi,
    r.cikis_tarihi,
    k.gercek_giris_zamani,
    (DATEDIFF(r.cikis_tarihi, r.giris_tarihi) * ot.temel_fiyat) AS toplam_tutar,
    COALESCE(SUM(od.tutar), 0) AS odenen_tutar,
    ((DATEDIFF(r.cikis_tarihi, r.giris_tarihi) * ot.temel_fiyat) - COALESCE(SUM(od.tutar), 0)) AS kalan_bakiye
FROM Konaklama k
INNER JOIN Rezervasyon r ON k.rez_id = r.rez_id
INNER JOIN Misafir m ON r.misafir_id = m.misafir_id
INNER JOIN Oda o ON r.oda_id = o.oda_id
INNER JOIN OdaTipi ot ON o.oda_tipi_id = ot.oda_tipi_id
LEFT JOIN Odeme od ON od.konaklama_id = k.konaklama_id
WHERE k.gercek_cikis_zamani IS NULL
GROUP BY k.konaklama_id, r.rez_id, o.oda_numarasi, ot.tip_adi,
         m.ad, m.soyad, m.tc_pasaport_no, m.telefon, r.giris_tarihi,
         r.cikis_tarihi, k.gercek_giris_zamani, ot.temel_fiyat;

CREATE OR REPLACE VIEW vw_oda_doluluk_ozeti AS
SELECT
    ot.oda_tipi_id,
    ot.tip_adi,
    ot.temel_fiyat,
    COUNT(o.oda_id) AS toplam_oda,
    SUM(CASE WHEN o.durum = 'bos' THEN 1 ELSE 0 END) AS musait_oda,
    SUM(CASE WHEN o.durum = 'dolu' THEN 1 ELSE 0 END) AS dolu_oda,
    SUM(CASE WHEN o.durum = 'temizlikte' THEN 1 ELSE 0 END) AS temizlikte_oda,
    SUM(CASE WHEN o.durum = 'bakimda' THEN 1 ELSE 0 END) AS bakimda_oda,
    ROUND(
        (SUM(CASE WHEN o.durum = 'dolu' THEN 1 ELSE 0 END) / NULLIF(COUNT(o.oda_id), 0)) * 100,
        2
    ) AS doluluk_yuzdesi
FROM OdaTipi ot
LEFT JOIN Oda o ON o.oda_tipi_id = ot.oda_tipi_id
GROUP BY ot.oda_tipi_id, ot.tip_adi, ot.temel_fiyat;

DELIMITER //

CREATE PROCEDURE sp_rezervasyon_olustur(
    IN p_misafir_id INT,
    IN p_oda_id INT,
    IN p_giris_tarihi DATE,
    IN p_cikis_tarihi DATE,
    IN p_kisi_sayisi INT,
    OUT p_yeni_rez_id INT
)
BEGIN
    DECLARE v_cakisma INT DEFAULT 0;

    IF p_cikis_tarihi <= p_giris_tarihi THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cikis tarihi giris tarihinden sonra olmalidir';
    END IF;

    SELECT COUNT(*) INTO v_cakisma
    FROM Rezervasyon
    WHERE oda_id = p_oda_id
      AND durum IN ('beklemede', 'onayli')
      AND (giris_tarihi < p_cikis_tarihi AND cikis_tarihi > p_giris_tarihi);

    IF v_cakisma > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Secilen tarih araliginda oda musait degil';
    END IF;

    INSERT INTO Rezervasyon (misafir_id, oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi, durum)
    VALUES (p_misafir_id, p_oda_id, p_giris_tarihi, p_cikis_tarihi, p_kisi_sayisi, 'beklemede');

    SET p_yeni_rez_id = LAST_INSERT_ID();
END//

CREATE PROCEDURE sp_aylik_gelir_raporu(
    IN p_yil INT,
    IN p_ay INT
)
BEGIN
    SELECT
        odeme_turu,
        COUNT(odeme_id) AS islem_sayisi,
        SUM(tutar) AS toplam_gelir
    FROM Odeme
    WHERE YEAR(tarih) = p_yil
      AND MONTH(tarih) = p_ay
    GROUP BY odeme_turu;
END//

DELIMITER ;