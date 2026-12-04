package com.medstore.service;

import com.medstore.dto.CreatePurchaseRequest;
import com.medstore.model.*;
import com.medstore.repository.BatchRepository;
import com.medstore.repository.MedicineRepository;
import com.medstore.repository.PurchaseRepository;
import com.medstore.repository.StoreRepository;
import com.medstore.repository.SupplierRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class PurchaseService {

    @Autowired
    private PurchaseRepository purchaseRepository;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private StoreRepository storeRepository;

    @Autowired
    private SupplierRepository supplierRepository;

    @Transactional(readOnly = true)
    public List<Purchase> getAllPurchases(Long storeId) {
        if (storeId == null) throw new IllegalArgumentException("Store ID is required.");
        return purchaseRepository.findByStoreIdOrderByPurchaseDateDesc(storeId);
    }

    @Transactional(readOnly = true)
    public Purchase getPurchaseById(Long id, Long storeId) {
        if (storeId == null) throw new IllegalArgumentException("Store ID is required.");
        return purchaseRepository.findByIdAndStoreId(id, storeId)
                .orElseThrow(() -> new IllegalArgumentException("Purchase record with ID " + id + " not found in your store."));
    }

    @Transactional
    public Purchase createPurchase(Long storeId, CreatePurchaseRequest request) {
        if (storeId == null) throw new IllegalArgumentException("Store ID is required.");
        if (request == null || request.getSupplierId() == null) {
            throw new IllegalArgumentException("A distributor must be selected.");
        }

        Store store = storeRepository.findByIdAndActiveTrue(storeId)
                .orElseThrow(() -> new IllegalArgumentException("Store not found: " + storeId));
        Supplier supplier = supplierRepository.findByIdAndStoreId(request.getSupplierId(), storeId)
                .orElseThrow(() -> new IllegalArgumentException("Distributor not found in your store."));
        if (!"Active".equalsIgnoreCase(supplier.getStatus())) {
            throw new IllegalArgumentException("The selected distributor is inactive.");
        }
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new IllegalArgumentException("Add at least one medicine to the purchase.");
        }

        Purchase purchase = new Purchase();
        purchase.setStore(store);
        purchase.setSupplier(supplier);
        purchase.setSupplierName(supplier.getName());
        purchase.setInvoiceNumber(request.getInvoiceNumber() == null || request.getInvoiceNumber().isBlank()
                ? null : request.getInvoiceNumber().trim());
        purchase.setPurchaseDate(request.getPurchaseDate() != null ? request.getPurchaseDate() : LocalDate.now());
        purchase.setPurchaseCode("PUR-" + System.currentTimeMillis());
        purchase.setStatus("Received");
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (CreatePurchaseRequest.ItemRequest itemRequest : request.getItems()) {
            if (itemRequest.getQuantity() <= 0
                    || itemRequest.getPurchasePrice() == null || itemRequest.getPurchasePrice().signum() <= 0
                    || itemRequest.getSellingPrice() == null || itemRequest.getSellingPrice().signum() <= 0
                    || itemRequest.getBatchNumber() == null || itemRequest.getBatchNumber().isBlank()) {
                throw new IllegalArgumentException("Each purchase item must have a batch number, positive quantity and valid prices.");
            }
            if ((itemRequest.getMedicineId() == null) == (itemRequest.getNewMedicine() == null)) {
                throw new IllegalArgumentException("Choose an existing medicine or enter quick-add medicine details for each line.");
            }
            if (itemRequest.getExpiryDate() == null) {
                throw new IllegalArgumentException("Expiry date is required for every purchase item.");
            }
            if (itemRequest.getMfgDate() != null && itemRequest.getExpiryDate().isBefore(itemRequest.getMfgDate())) {
                throw new IllegalArgumentException("Expiry date cannot be before the manufacturing date.");
            }

            Medicine medicine;
            if (itemRequest.getMedicineId() != null) {
                medicine = medicineRepository.findByIdAndStoreId(itemRequest.getMedicineId(), storeId)
                        .filter(Medicine::isActive)
                        .orElseThrow(() -> new IllegalArgumentException("Medicine not found in your store."));
            } else {
                CreatePurchaseRequest.QuickMedicineRequest quick = itemRequest.getNewMedicine();
                if (quick.getName() == null || quick.getName().isBlank()) {
                    throw new IllegalArgumentException("Quick-add medicine name is required.");
                }
                String name = quick.getName().trim();
                Medicine existing = medicineRepository.findFirstByStoreIdAndNameIgnoreCase(storeId, name)
                        .orElse(null);
                if (existing != null && !existing.isActive()) {
                    throw new IllegalArgumentException("The matching medicine is inactive. Reactivate it in your catalog before purchasing.");
                }
                medicine = existing != null ? existing : medicineRepository.save(new Medicine(
                                store,
                                name,
                                blankToNull(quick.getGenericName()),
                                blankToDefault(quick.getCategory(), "General"),
                                null,
                                null,
                                null,
                                15,
                                blankToNull(quick.getManufacturer()),
                                null
                        ));
            }

            String batchNumber = itemRequest.getBatchNumber().trim().toUpperCase();
            Batch batch = batchRepository.findByStoreIdAndBatchNumber(storeId, batchNumber).orElse(null);
            LocalDate mfgDate = itemRequest.getMfgDate() != null ? itemRequest.getMfgDate() : LocalDate.now();
            if (batch != null) {
                if (!batch.getMedicine().getId().equals(medicine.getId())) {
                    throw new IllegalArgumentException("Batch number " + batchNumber + " is already assigned to another medicine in your store.");
                }
                if (!batch.getExpiryDate().equals(itemRequest.getExpiryDate())) {
                    throw new IllegalArgumentException("Batch number " + batchNumber + " already exists with a different expiry date.");
                }
                batch.setQuantity(batch.getQuantity() + itemRequest.getQuantity());
                batch.setPurchasePrice(itemRequest.getPurchasePrice());
                batch.setSellingPrice(itemRequest.getSellingPrice());
                batch.setSupplierName(supplier.getName());
                if (batch.getMfgDate() == null) batch.setMfgDate(mfgDate);
                batchRepository.save(batch);
            } else {
                batch = batchRepository.save(new Batch(
                        store,
                        medicine,
                        batchNumber,
                        itemRequest.getQuantity(),
                        itemRequest.getPurchasePrice(),
                        itemRequest.getSellingPrice(),
                        mfgDate,
                        itemRequest.getExpiryDate(),
                        supplier.getName()
                ));
            }

            BigDecimal lineTotal = itemRequest.getPurchasePrice()
                    .multiply(BigDecimal.valueOf(itemRequest.getQuantity()));
            PurchaseItem item = new PurchaseItem(
                    purchase,
                    medicine.getName(),
                    batchNumber,
                    itemRequest.getQuantity(),
                    itemRequest.getPurchasePrice(),
                    itemRequest.getSellingPrice(),
                    itemRequest.getExpiryDate(),
                    lineTotal
            );
            item.setMedicine(medicine);
            item.setBatch(batch);
            item.setMfgDate(mfgDate);
            purchase.getItems().add(item);
            totalAmount = totalAmount.add(lineTotal);
        }

        purchase.setTotalAmount(totalAmount);
        return purchaseRepository.save(purchase);
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String blankToDefault(String value, String defaultValue) {
        String normalized = blankToNull(value);
        return normalized == null ? defaultValue : normalized;
    }
}
