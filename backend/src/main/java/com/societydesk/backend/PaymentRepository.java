package com.societydesk.backend;

import java.math.BigDecimal;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    // The money already paid for one bill. It is 0 when there is no payment.
    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.billId = :billId")
    BigDecimal sumByBillId(Long billId);
}
