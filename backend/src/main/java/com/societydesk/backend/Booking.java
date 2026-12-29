package com.societydesk.backend;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "bookings")
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long flatId;
    private String name;
    private String phone;
    private String status;
    private Instant createdAt;

    protected Booking() {
    }

    // A new booking always waits for the secretary.
    public Booking(Long flatId, String name, String phone) {
        this.flatId = flatId;
        this.name = name;
        this.phone = phone;
        this.status = "pending";
        this.createdAt = Instant.now();
    }

    // Only the status can change after a booking is made.
    public void setStatus(String status) { this.status = status; }

    public Long getId() { return id; }
    public Long getFlatId() { return flatId; }
    public String getName() { return name; }
    public String getPhone() { return phone; }
    public String getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
}
