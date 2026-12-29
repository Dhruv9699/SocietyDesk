package com.societydesk.backend;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "flats")
public class Flat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String flatNumber;

    private Long residentId;
    protected Flat() {
    }
    public Flat(String flatNumber, Long residentId) {
        this.flatNumber = flatNumber;
        this.residentId = residentId;
    }
    // Used when a booking is approved.
    public void setResidentId(Long residentId) { this.residentId = residentId; }

    public Long getId() { return id; }
    public String getFlatNumber() { return flatNumber; }
    public Long getResidentId() { return residentId; }
}