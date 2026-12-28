-- Unpaid bills with flat and resident details
SELECT flats.flat_number, residents.name, residents.phone, bills.amount
FROM bills
LEFT JOIN payments ON payments.bill_id = bills.id
JOIN flats ON flats.id = bills.flat_id
LEFT JOIN residents ON residents.id = flats.resident_id
WHERE payments.id IS NULL;