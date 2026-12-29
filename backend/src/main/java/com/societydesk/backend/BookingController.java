package com.societydesk.backend;

import java.util.List;
import java.util.Set;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class BookingController {

    // A pending booking can change only to one of these.
    private static final Set<String> DECISIONS = Set.of("approved", "rejected");

    private final BookingRepository bookingRepository;
    private final FlatRepository flatRepository;
    private final ResidentRepository residentRepository;

    public BookingController(BookingRepository bookingRepository, FlatRepository flatRepository,
            ResidentRepository residentRepository) {
        this.bookingRepository = bookingRepository;
        this.flatRepository = flatRepository;
        this.residentRepository = residentRepository;
    }

    @GetMapping("/bookings")
    public List<BookingRepository.BookingRow> getBookings() {
        return bookingRepository.findAllWithFlatNumber();
    }

    public record CreateBookingRequest(Long flatId, String name, String phone) {
    }

    // @Transactional keeps the flat locked until the booking is saved.
    @PostMapping("/bookings")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Booking createBooking(@RequestBody CreateBookingRequest request) {
        if (request.flatId() == null || request.name() == null || request.name().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Flat and name are required");
        }
        if (request.phone() == null || !request.phone().matches("[0-9]{10}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Phone must be 10 digits");
        }

        Flat flat = flatRepository.findAndLockById(request.flatId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Flat not found"));
        if (flat.getResidentId() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Flat is already occupied");
        }
        if (bookingRepository.existsByFlatIdAndStatus(flat.getId(), "pending")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Flat already has a pending booking");
        }

        try {
            // Flush sends the INSERT now, so a unique index error comes here and not later.
            return bookingRepository.saveAndFlush(
                    new Booking(flat.getId(), request.name().trim(), request.phone()));
        } catch (DataIntegrityViolationException error) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Flat already has a pending booking");
        }
    }

    public record UpdateBookingRequest(String status) {
    }

    // One transaction: the resident, the flat and the booking are all saved, or none.
    @PatchMapping("/bookings/{id}")
    @Transactional
    public Booking updateStatus(@PathVariable Long id, @RequestBody UpdateBookingRequest request) {
        if (request.status() == null || !DECISIONS.contains(request.status())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be approved or rejected");
        }

        Booking booking = bookingRepository.findAndLockById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (!booking.getStatus().equals("pending")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Booking is already " + booking.getStatus());
        }

        if (request.status().equals("approved")) {
            Flat flat = flatRepository.findAndLockById(booking.getFlatId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Flat not found"));
            // The flat may have got a resident after this booking was made.
            if (flat.getResidentId() != null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Flat is already occupied");
            }

            // The phone is unique, so it tells us if this person is already a resident.
            Resident resident = residentRepository.findByPhone(booking.getPhone())
                    .orElseGet(() -> residentRepository.save(new Resident(booking.getName(), booking.getPhone())));
            flat.setResidentId(resident.getId());
            flatRepository.save(flat);
        }

        booking.setStatus(request.status());
        return bookingRepository.save(booking);
    }
}
