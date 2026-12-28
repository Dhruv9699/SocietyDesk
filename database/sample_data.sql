INSERT INTO residents (name, phone, password_hash, role)
VALUES
  ('Shah', '9000000001', 'test_hash', 'resident'),
  ('Patil', '9000000002', 'test_hash', 'secretary');

INSERT INTO flats (flat_number, resident_id)
VALUES ('101', 1), ('205', 1), ('302', NULL);

INSERT INTO bills (flat_id, bill_month, amount, due_date)
VALUES
  (1, '2026-12-01', 2500, '2026-12-10'),
  (2, '2026-12-01', 2500, '2026-12-10');

INSERT INTO payments (bill_id, amount, method)
VALUES (1, 2500, 'upi');

INSERT INTO complaints (resident_id, title, description)
VALUES (1, 'Lift not working', 'Lift is stuck on floor 2');