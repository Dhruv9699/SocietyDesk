package com.societydesk.backend;

import org.springframework.data.jpa.repository.JpaRepository;

public interface FlatRepository extends JpaRepository<Flat, Long> {
        boolean existsByFlatNumber(String flatNumber);
}