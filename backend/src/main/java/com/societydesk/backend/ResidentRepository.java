package com.societydesk.backend;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ResidentRepository extends JpaRepository<Resident, Long> {

    Optional<Resident> findByPhone(String phone);
}