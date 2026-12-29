package com.societydesk.backend;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    // Spring makes this query from the method name.
    boolean existsByFlatIdAndStatus(Long flatId, String status);

    // Locks the booking row. If one person approves and another rejects at the
    // same time, the second one waits and then sees the new status.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b WHERE b.id = :id")
    Optional<Booking> findAndLockById(Long id);

    // One row of the bookings list. Each getter matches a name in the query below.
    interface BookingRow {
        Long getId();
        Long getFlatId();
        String getFlatNumber();
        String getName();
        String getPhone();
        String getStatus();
        Instant getCreatedAt();
    }

    // The booking has only the flat id, so the JOIN brings the flat number.
    @Query("""
            SELECT b.id AS id,
                   b.flatId AS flatId,
                   f.flatNumber AS flatNumber,
                   b.name AS name,
                   b.phone AS phone,
                   b.status AS status,
                   b.createdAt AS createdAt
            FROM Booking b
            JOIN Flat f ON f.id = b.flatId
            ORDER BY b.createdAt DESC, b.id DESC
            """)
    List<BookingRow> findAllWithFlatNumber();
}
