package com.societydesk.backend;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "complaints")
public class Complaint {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long residentId;
    private String title;
    private String description;
    private String status;
    private Instant createdAt;

    protected Complaint() {
    }

    // A new complaint is always open.
    public Complaint(Long residentId, String title, String description) {
        this.residentId = residentId;
        this.title = title;
        this.description = description;
        this.status = "open";
        this.createdAt = Instant.now();
    }

    // Only the status can change after a complaint is made.
    public void setStatus(String status) { this.status = status; }

    public Long getId() { return id; }
    public Long getResidentId() { return residentId; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
}
