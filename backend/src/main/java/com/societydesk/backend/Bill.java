package com.societydesk.backend;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "bills")
public class Bill {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long flatId;

    // Always the first day of the month, for example 2027-01-01.
    private LocalDate billMonth;

    // BigDecimal is exact. double can give small errors with money.
    private BigDecimal amount;

    private LocalDate dueDate;

    protected Bill() {
    }

    public Bill(Long flatId, LocalDate billMonth, BigDecimal amount, LocalDate dueDate) {
        this.flatId = flatId;
        this.billMonth = billMonth;
        this.amount = amount;
        this.dueDate = dueDate;
    }

    public Long getId() { return id; }
    public Long getFlatId() { return flatId; }
    public LocalDate getBillMonth() { return billMonth; }
    public BigDecimal getAmount() { return amount; }
    public LocalDate getDueDate() { return dueDate; }
}
