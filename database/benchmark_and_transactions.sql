USE hotel_db;

EXPLAIN ANALYZE
SELECT r.id, r.room_number, r.status
FROM room r
WHERE r.status <> 'bakimda'
  AND r.id NOT IN (
      SELECT res.room_id
      FROM reservation res
      WHERE res.status IN ('beklemede', 'onayli')
        AND res.check_in_date < '2027-01-10'
        AND res.check_out_date > '2027-01-05'
  );

START TRANSACTION;
SELECT * FROM room WHERE id = 1 FOR UPDATE;
INSERT INTO reservation (guest_id, room_id, check_in_date, check_out_date, guest_count, status)
VALUES (1, 1, '2027-02-01', '2027-02-05', 2, 'onayli');
ROLLBACK;

START TRANSACTION;
UPDATE room SET status = 'temizlikte' WHERE id = 1;
SAVEPOINT sp_oda_guncellendi;
UPDATE room SET status = 'bakimda' WHERE id = 1;
ROLLBACK TO SAVEPOINT sp_oda_guncellendi;
COMMIT;