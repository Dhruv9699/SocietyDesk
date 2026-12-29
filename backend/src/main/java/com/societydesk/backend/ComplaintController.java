package com.societydesk.backend;

import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class ComplaintController {

    // The same values as the CHECK rule in the complaints table.
    private static final Set<String> STATUSES = Set.of("open", "in_progress", "resolved");

    private final ComplaintRepository complaintRepository;
    private final ResidentRepository residentRepository;

    public ComplaintController(ComplaintRepository complaintRepository, ResidentRepository residentRepository) {
        this.complaintRepository = complaintRepository;
        this.residentRepository = residentRepository;
    }

    @GetMapping("/complaints")
    public List<Complaint> getComplaints() {
        return complaintRepository.findAllByOrderByCreatedAtDesc();
    }

    public record CreateComplaintRequest(Long residentId, String title, String description) {
    }

    @PostMapping("/complaints")
    @ResponseStatus(HttpStatus.CREATED)
    public Complaint createComplaint(@RequestBody CreateComplaintRequest request) {
        if (request.residentId() == null || isBlank(request.title()) || isBlank(request.description())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Resident, title and description are required");
        }
        if (!residentRepository.existsById(request.residentId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Resident not found");
        }
        return complaintRepository.save(
                new Complaint(request.residentId(), request.title().trim(), request.description().trim()));
    }

    public record UpdateStatusRequest(String status) {
    }

    // PATCH changes a part of something that already exists.
    @PatchMapping("/complaints/{id}")
    public Complaint updateStatus(@PathVariable Long id, @RequestBody UpdateStatusRequest request) {
        if (request.status() == null || !STATUSES.contains(request.status())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown status");
        }
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Complaint not found"));
        complaint.setStatus(request.status());
        return complaintRepository.save(complaint);
    }

    private static boolean isBlank(String text) {
        return text == null || text.isBlank();
    }
}
