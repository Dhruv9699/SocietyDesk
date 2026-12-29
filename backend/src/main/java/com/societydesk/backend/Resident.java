package com.societydesk.backend;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "residents")
public class Resident {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String phone;
    private String passwordHash;
    private String role;

    protected Resident() {
    }

    // Used when a booking is approved for a new person.
    public Resident(String name, String phone) {
        this.name = name;
        this.phone = phone;
        // The column cannot be NULL. This is not a valid hash, so nobody can log in with it.
        this.passwordHash = "NOT_SET";
        this.role = "resident";
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getPhone() { return phone; }
    public String getRole() { return role; }
}