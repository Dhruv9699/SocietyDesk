package com.societydesk.backend;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;

public interface FlatRepository extends JpaRepository<Flat, Long> {
        boolean existsByFlatNumber(String flatNumber);

    // Locks the flat row (SELECT ... FOR UPDATE), so two people cannot get
    // the same flat at the same time.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT f FROM Flat f WHERE f.id = :id")
    Optional<Flat> findAndLockById(Long id);
}