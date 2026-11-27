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
          WHERE r.durum IN ('beklemede', 'onayli')
            AND (r.giris_tarihi < p_cikis_tarihi AND r.cikis_tarihi > p_giris_tarihi)
      );
END//

DELIMITER ;