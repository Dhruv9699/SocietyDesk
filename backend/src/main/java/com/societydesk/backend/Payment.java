package com.societydesk.backend;

import java.math.BigDecimal;
import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "payments")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long billId;
    private BigDecimal amount;
    private String method;
    private Instant paidAt;

    protected Payment() {
    }

    public Payment(Long billId, BigDecimal amount, String method) {
        this.billId = billId;
        this.amount = amount;
        this.method = method;
        this.paidAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getBillId() { return billId; }
    public BigDecimal getAmount() { return amount; }
    public String getMethod() { return method; }
    public Instant getPaidAt() { return paidAt; }
}
