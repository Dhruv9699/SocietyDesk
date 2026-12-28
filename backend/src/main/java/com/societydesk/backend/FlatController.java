package com.societydesk.backend;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class FlatController {

    private final FlatRepository flatRepository;

    public FlatController(FlatRepository flatRepository) {
        this.flatRepository = flatRepository;
    }

    @GetMapping("/flats")
    public List<Flat> getFlats() {
        return flatRepository.findAll();
    }

    public record CreateFlatRequest(String flatNumber, Long residentId) {
    }

    @PostMapping("/flats")
    @ResponseStatus(HttpStatus.CREATED)
    public Flat createFlat(@RequestBody CreateFlatRequest request) {
        if (flatRepository.existsByFlatNumber(request.flatNumber())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Flat number already exists");
        }
        Flat flat = new Flat(request.flatNumber(), request.residentId());
        return flatRepository.save(flat);
    }
}