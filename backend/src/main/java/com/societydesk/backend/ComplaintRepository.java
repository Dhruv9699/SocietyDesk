package com.societydesk.backend;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    // The newest complaint comes first.
    List<Complaint> findAllByOrderByCreatedAtDesc();
}
