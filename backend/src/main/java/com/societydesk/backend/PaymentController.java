package com.societydesk.backend;

import java.math.BigDecimal;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class PaymentController {

    // The same values as the CHECK rule in the payments table.
    private static final Set<String> METHODS = Set.of("cash", "upi", "bank_transfer");

    private final PaymentRepository paymentRepository;
    private final BillRepository billRepository;

    public PaymentController(PaymentRepository paymentRepository, BillRepository billRepository) {
        this.paymentRepository = paymentRepository;
        this.billRepository = billRepository;
    }

    public record CreatePaymentRequest(Long billId, BigDecimal amount, String method) {
    }

    // @Transactional keeps the bill locked until the payment is saved.
    @PostMapping("/payments")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Payment createPayment(@RequestBody CreatePaymentRequest request) {
        if (request.billId() == null || request.amount() == null || request.method() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bill, amount and method are required");
        }
        if (request.amount().compareTo(BigDecimal.ONE) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amount must be at least 1");
        }
        if (!METHODS.contains(request.method())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown payment method");
        }

        Bill bill = billRepository.findAndLockById(request.billId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bill not found"));

        // Do not accept more money than the bill still needs.
        BigDecimal pending = bill.getAmount().subtract(paymentRepository.sumByBillId(bill.getId()));
        if (request.amount().compareTo(pending) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Amount is more than the pending amount");
        }

        return paymentRepository.save(new Payment(bill.getId(), request.amount(), request.method()));
    }
}
