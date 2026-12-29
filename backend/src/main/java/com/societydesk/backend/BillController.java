package com.societydesk.backend;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class BillController {

    private final BillRepository billRepository;
    private final FlatRepository flatRepository;

    public BillController(BillRepository billRepository, FlatRepository flatRepository) {
        this.billRepository = billRepository;
        this.flatRepository = flatRepository;
    }

    @GetMapping("/bills")
    public List<BillRepository.BillRow> getBills() {
        return billRepository.findAllWithPaidAmount();
    }

    // month looks like "2027-01"
    public record CreateBillsRequest(YearMonth month, BigDecimal amount, LocalDate dueDate) {
    }

    public record CreateBillsResponse(int created) {
    }

    // One request creates the bill of every flat for that month.
    @PostMapping("/bills")
    @ResponseStatus(HttpStatus.CREATED)
    public CreateBillsResponse createBills(@RequestBody CreateBillsRequest request) {
        if (request.month() == null || request.amount() == null || request.dueDate() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Month, amount and due date are required");
        }
        if (request.amount().compareTo(BigDecimal.ONE) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amount must be at least 1");
        }

        LocalDate billMonth = request.month().atDay(1);
        if (request.dueDate().isBefore(billMonth)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Due date cannot be before the bill month");
        }

        // Remember which flats already have a bill for this month.
        Set<Long> billedFlatIds = new HashSet<>();
        for (Bill bill : billRepository.findByBillMonth(billMonth)) {
            billedFlatIds.add(bill.getFlatId());
        }

        // Make a bill only for the flats that are not in the set.
        List<Bill> newBills = new ArrayList<>();
        for (Flat flat : flatRepository.findAll()) {
            if (!billedFlatIds.contains(flat.getId())) {
                newBills.add(new Bill(flat.getId(), billMonth, request.amount(), request.dueDate()));
            }
        }

        if (newBills.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Every flat already has a bill for this month");
        }

        // saveAll is one transaction: all bills are saved, or none.
        billRepository.saveAll(newBills);
        return new CreateBillsResponse(newBills.size());
    }
}
