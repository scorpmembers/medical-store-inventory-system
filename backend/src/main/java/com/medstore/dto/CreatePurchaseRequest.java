package com.medstore.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class CreatePurchaseRequest {

    @NotNull(message = "A distributor must be selected.")
    private Long supplierId;

    @Size(max = 80, message = "Invoice number cannot exceed 80 characters.")
    private String invoiceNumber;

    private LocalDate purchaseDate;

    @NotEmpty(message = "Add at least one medicine to the purchase.")
    @Valid
    private List<ItemRequest> items = new ArrayList<>();

    public Long getSupplierId() {
        return supplierId;
    }

    public void setSupplierId(Long supplierId) {
        this.supplierId = supplierId;
    }

    public String getInvoiceNumber() {
        return invoiceNumber;
    }

    public void setInvoiceNumber(String invoiceNumber) {
        this.invoiceNumber = invoiceNumber;
    }

    public LocalDate getPurchaseDate() {
        return purchaseDate;
    }

    public void setPurchaseDate(LocalDate purchaseDate) {
        this.purchaseDate = purchaseDate;
    }

    public List<ItemRequest> getItems() {
        return items;
    }

    public void setItems(List<ItemRequest> items) {
        this.items = items;
    }

    public static class ItemRequest {

        private Long medicineId;

        @Valid
        private QuickMedicineRequest newMedicine;

        @NotBlank(message = "Batch number is required.")
        @Size(max = 50, message = "Batch number cannot exceed 50 characters.")
        private String batchNumber;

        @Positive(message = "Quantity must be greater than zero.")
        private int quantity;

        @NotNull
        @DecimalMin(value = "0.0", inclusive = false, message = "Purchase price must be greater than zero.")
        private BigDecimal purchasePrice;

        @NotNull
        @DecimalMin(value = "0.0", inclusive = false, message = "Selling price must be greater than zero.")
        private BigDecimal sellingPrice;

        private LocalDate mfgDate;

        @NotNull(message = "Expiry date is required.")
        private LocalDate expiryDate;

        public Long getMedicineId() {
            return medicineId;
        }

        public void setMedicineId(Long medicineId) {
            this.medicineId = medicineId;
        }

        public QuickMedicineRequest getNewMedicine() {
            return newMedicine;
        }

        public void setNewMedicine(QuickMedicineRequest newMedicine) {
            this.newMedicine = newMedicine;
        }

        public String getBatchNumber() {
            return batchNumber;
        }

        public void setBatchNumber(String batchNumber) {
            this.batchNumber = batchNumber;
        }

        public int getQuantity() {
            return quantity;
        }

        public void setQuantity(int quantity) {
            this.quantity = quantity;
        }

        public BigDecimal getPurchasePrice() {
            return purchasePrice;
        }

        public void setPurchasePrice(BigDecimal purchasePrice) {
            this.purchasePrice = purchasePrice;
        }

        public BigDecimal getSellingPrice() {
            return sellingPrice;
        }

        public void setSellingPrice(BigDecimal sellingPrice) {
            this.sellingPrice = sellingPrice;
        }

        public LocalDate getMfgDate() {
            return mfgDate;
        }

        public void setMfgDate(LocalDate mfgDate) {
            this.mfgDate = mfgDate;
        }

        public LocalDate getExpiryDate() {
            return expiryDate;
        }

        public void setExpiryDate(LocalDate expiryDate) {
            this.expiryDate = expiryDate;
        }
    }

    public static class QuickMedicineRequest {

        @NotBlank(message = "Medicine name is required.")
        @Size(max = 150, message = "Medicine name cannot exceed 150 characters.")
        private String name;

        @Size(max = 80, message = "Category cannot exceed 80 characters.")
        private String category;

        @Size(max = 150, message = "Generic name cannot exceed 150 characters.")
        private String genericName;

        @Size(max = 100, message = "Manufacturer cannot exceed 100 characters.")
        private String manufacturer;

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getCategory() {
            return category;
        }

        public void setCategory(String category) {
            this.category = category;
        }

        public String getGenericName() {
            return genericName;
        }

        public void setGenericName(String genericName) {
            this.genericName = genericName;
        }

        public String getManufacturer() {
            return manufacturer;
        }

        public void setManufacturer(String manufacturer) {
            this.manufacturer = manufacturer;
        }
    }
}
