package com.medstore.service;

import com.medstore.model.*;
import com.medstore.repository.BatchRepository;
import com.medstore.repository.SaleRepository;
import com.medstore.repository.StoreRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class SaleService {

    @Autowired
    private SaleRepository saleRepository;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private StoreRepository storeRepository;

    @Transactional(readOnly = true)
    public List<Sale> getAllSales(Long storeId) {
        if (storeId == null) throw new IllegalArgumentException("Store ID is required.");
        return saleRepository.findByStoreIdOrderBySaleDateDesc(storeId);
    }

    @Transactional(readOnly = true)
    public Sale getSaleById(Long id, Long storeId) {
        if (storeId == null) throw new IllegalArgumentException("Store ID is required.");
        return saleRepository.findByIdAndStoreId(id, storeId)
                .orElseThrow(() -> new IllegalArgumentException("Sale record with ID " + id + " not found in your store."));
    }

    /**
     * Creates a new sale with strict validation:
     * - Validates batch exists in the user's store.
     * - Blocks sales of expired medicine batches.
     * - Blocks sales when requested quantity exceeds available stock.
     * - Decrements batch inventory in the same transaction.
     */
    @Transactional
    public Sale createSale(Long storeId, Sale sale) {
        if (storeId == null) throw new IllegalArgumentException("Store ID is required.");

        Store store = storeRepository.findByIdAndActiveTrue(storeId)
                .orElseThrow(() -> new IllegalArgumentException("Store not found: " + storeId));

        sale.setStore(store);
        if (sale.getSaleDate() == null) {
            sale.setSaleDate(LocalDate.now());
        }
        if (sale.getSaleTime() == null || sale.getSaleTime().trim().isEmpty()) {
            sale.setSaleTime(LocalTime.now().format(DateTimeFormatter.ofPattern("hh:mm a")));
        }
        if (sale.getInvoiceNumber() == null || sale.getInvoiceNumber().trim().isEmpty()) {
            sale.setInvoiceNumber("INV-" + System.currentTimeMillis());
        }

        if (sale.getItems() == null || sale.getItems().isEmpty()) {
            throw new IllegalArgumentException("Cannot create a sale without items.");
        }

        BigDecimal subtotal = BigDecimal.ZERO;
        for (SaleItem item : sale.getItems()) {
            if (item.getQuantity() <= 0 || item.getUnitPrice() == null || item.getUnitPrice().signum() < 0) {
                throw new IllegalArgumentException("Sale items must have a positive quantity and a valid unit price.");
            }
            BigDecimal lineTotal = item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
            item.setTotalPrice(lineTotal);
            subtotal = subtotal.add(lineTotal);
        }

        BigDecimal discount = sale.getDiscount() == null ? BigDecimal.ZERO : sale.getDiscount();
        BigDecimal tax = sale.getTax() == null ? BigDecimal.ZERO : sale.getTax();
        if (discount.signum() < 0 || tax.signum() < 0 || discount.compareTo(subtotal) > 0) {
            throw new IllegalArgumentException("Sale discount and tax must be non-negative, and discount cannot exceed subtotal.");
        }

        sale.setSubtotal(subtotal);
        sale.setDiscount(discount);
        sale.setTax(tax);
        sale.setGrandTotal(subtotal.subtract(discount).add(tax));

        BigDecimal allocatedDiscount = BigDecimal.ZERO;
        BigDecimal allocatedTax = BigDecimal.ZERO;
        for (int index = 0; index < sale.getItems().size(); index++) {
            SaleItem item = sale.getItems().get(index);
            item.setSale(sale);

            BigDecimal itemDiscount;
            BigDecimal itemTax;
            if (index == sale.getItems().size() - 1) {
                itemDiscount = discount.subtract(allocatedDiscount);
                itemTax = tax.subtract(allocatedTax);
            } else {
                itemDiscount = subtotal.signum() == 0 ? BigDecimal.ZERO
                        : discount.multiply(item.getTotalPrice()).divide(subtotal, 2, RoundingMode.DOWN);
                itemTax = subtotal.signum() == 0 ? BigDecimal.ZERO
                        : tax.multiply(item.getTotalPrice()).divide(subtotal, 2, RoundingMode.DOWN);
                allocatedDiscount = allocatedDiscount.add(itemDiscount);
                allocatedTax = allocatedTax.add(itemTax);
            }
            item.setDiscount(itemDiscount);
            item.setTax(itemTax);

            // Fetch and validate batch in this specific store
            Batch batch = batchRepository.findByStoreIdAndBatchNumber(storeId, item.getBatchNumber())
                    .orElseThrow(() -> new IllegalArgumentException("Batch '" + item.getBatchNumber() + "' does not exist in your store inventory."));

            // Check expiry
            if (batch.getExpiryDate() != null && batch.getExpiryDate().isBefore(LocalDate.now())) {
                throw new IllegalArgumentException("Cannot sell expired medicine: Batch " + batch.getBatchNumber() + " expired on " + batch.getExpiryDate());
            }

            // Check stock availability
            if (batch.getQuantity() < item.getQuantity()) {
                throw new IllegalArgumentException("Insufficient stock for batch " + batch.getBatchNumber() + ". Requested: " + item.getQuantity() + ", Available: " + batch.getQuantity());
            }

            // Decrement inventory
            batch.setQuantity(batch.getQuantity() - item.getQuantity());
            batchRepository.save(batch);
        }

        return saleRepository.save(sale);
    }
}
