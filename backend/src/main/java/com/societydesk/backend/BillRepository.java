package com.societydesk.backend;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;

public interface BillRepository extends JpaRepository<Bill, Long> {

    // Spring makes this query from the method name.
    List<Bill> findByBillMonth(LocalDate billMonth);

    // Locks the bill row (SELECT ... FOR UPDATE). If two payments for the same
    // bill come together, the second one waits until the first one is saved.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Bill b WHERE b.id = :id")
    Optional<Bill> findAndLockById(Long id);

    // One row of the bills list. Each getter matches a column name in the query below.
    interface BillRow {
        Long getId();
        Long getFlatId();
        String getFlatNumber();
        LocalDate getBillMonth();
        BigDecimal getAmount();
        BigDecimal getPaidAmount();
        LocalDate getDueDate();
    }

    // LEFT JOIN keeps bills that have no payment.
    // COALESCE changes NULL to 0 for those bills.
    @Query(nativeQuery = true, value = """
            SELECT b.id          AS "id",
                   b.flat_id     AS "flatId",
                   f.flat_number AS "flatNumber",
                   b.bill_month  AS "billMonth",
                   b.amount      AS "amount",
                   COALESCE(SUM(p.amount), 0) AS "paidAmount",
                   b.due_date    AS "dueDate"
            FROM bills b
            JOIN flats f ON f.id = b.flat_id
            LEFT JOIN payments p ON p.bill_id = b.id
            GROUP BY b.id, f.flat_number
            ORDER BY b.bill_month DESC, f.flat_number
            """)
    List<BillRow> findAllWithPaidAmount();
}
