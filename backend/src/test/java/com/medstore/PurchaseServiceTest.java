package com.medstore;

import com.medstore.dto.CreatePurchaseRequest;
import com.medstore.model.Batch;
import com.medstore.model.Medicine;
import com.medstore.model.Purchase;
import com.medstore.model.PurchaseItem;
import com.medstore.model.Store;
import com.medstore.model.Supplier;
import com.medstore.repository.BatchRepository;
import com.medstore.repository.MedicineRepository;
import com.medstore.repository.PurchaseRepository;
import com.medstore.repository.StoreRepository;
import com.medstore.repository.SupplierRepository;
import com.medstore.service.PurchaseService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class PurchaseServiceTest {

    private static final long STORE_ID = 10L;
    private PurchaseService service;
    private StoreRepository storeRepository;
    private SupplierRepository supplierRepository;
    private MedicineRepository medicineRepository;
    private BatchRepository batchRepository;
    private PurchaseRepository purchaseRepository;
    private Store store;
    private Supplier supplier;
    private Medicine medicine;

    @BeforeEach
    void setUp() {
        service = new PurchaseService();
        storeRepository = mock(StoreRepository.class);
        supplierRepository = mock(SupplierRepository.class);
        medicineRepository = mock(MedicineRepository.class);
        batchRepository = mock(BatchRepository.class);
        purchaseRepository = mock(PurchaseRepository.class);

        ReflectionTestUtils.setField(service, "storeRepository", storeRepository);
        ReflectionTestUtils.setField(service, "supplierRepository", supplierRepository);
        ReflectionTestUtils.setField(service, "medicineRepository", medicineRepository);
        ReflectionTestUtils.setField(service, "batchRepository", batchRepository);
        ReflectionTestUtils.setField(service, "purchaseRepository", purchaseRepository);

        store = new Store();
        store.setId(STORE_ID);
        supplier = new Supplier();
        supplier.setId(20L);
        supplier.setName("Local Distributor");
        supplier.setStatus("Active");
        medicine = new Medicine();
        medicine.setId(30L);
        medicine.setStore(store);
        medicine.setName("Paracetamol");
        medicine.setActive(true);

        when(storeRepository.findByIdAndActiveTrue(STORE_ID)).thenReturn(Optional.of(store));
        when(supplierRepository.findByIdAndStoreId(20L, STORE_ID)).thenReturn(Optional.of(supplier));
        when(batchRepository.findByStoreIdAndBatchNumber(STORE_ID, "BATCH-1")).thenReturn(Optional.empty());
        when(batchRepository.save(any(Batch.class))).thenAnswer(invocation -> {
            Batch batch = invocation.getArgument(0);
            batch.setId(40L);
            return batch;
        });
        when(purchaseRepository.save(any(Purchase.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void savesDistributorMedicineBatchAndCalculatedTotalWithinStore() {
        when(medicineRepository.findByIdAndStoreId(30L, STORE_ID)).thenReturn(Optional.of(medicine));

        Purchase purchase = service.createPurchase(STORE_ID, requestWithExistingMedicine());

        assertEquals(supplier, purchase.getSupplier());
        assertEquals("Local Distributor", purchase.getSupplierName());
        assertEquals(new BigDecimal("32.50"), purchase.getTotalAmount());
        assertEquals(1, purchase.getItems().size());

        PurchaseItem item = purchase.getItems().get(0);
        assertEquals(medicine, item.getMedicine());
        assertNotNull(item.getBatch());
        assertEquals(40L, item.getBatch().getId());
        assertEquals(LocalDate.of(2028, 1, 1), item.getExpiryDate());
        assertEquals(new BigDecimal("32.50"), item.getTotalCost());
        verify(supplierRepository).findByIdAndStoreId(20L, STORE_ID);
        verify(medicineRepository).findByIdAndStoreId(30L, STORE_ID);
        verify(purchaseRepository).save(any(Purchase.class));
    }

    @Test
    void rejectsDistributorOutsideAuthenticatedStoreBeforeCreatingInventory() {
        when(supplierRepository.findByIdAndStoreId(20L, STORE_ID)).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> service.createPurchase(STORE_ID, requestWithExistingMedicine()));

        verifyNoInteractions(medicineRepository, batchRepository, purchaseRepository);
    }

    @Test
    void quickAddReusesSameStoreMedicineInsteadOfCreatingDuplicate() {
        CreatePurchaseRequest request = requestWithExistingMedicine();
        CreatePurchaseRequest.ItemRequest item = request.getItems().get(0);
        item.setMedicineId(null);
        CreatePurchaseRequest.QuickMedicineRequest quick = new CreatePurchaseRequest.QuickMedicineRequest();
        quick.setName("  paracetamol ");
        quick.setCategory("Analgesics");
        item.setNewMedicine(quick);
        when(medicineRepository.findFirstByStoreIdAndNameIgnoreCase(STORE_ID, "paracetamol"))
                .thenReturn(Optional.of(medicine));

        Purchase purchase = service.createPurchase(STORE_ID, request);

        assertSame(medicine, purchase.getItems().get(0).getMedicine());
        verify(medicineRepository, never()).save(any(Medicine.class));
    }

    private CreatePurchaseRequest requestWithExistingMedicine() {
        CreatePurchaseRequest request = new CreatePurchaseRequest();
        request.setSupplierId(20L);
        request.setInvoiceNumber("DIST-100");
        CreatePurchaseRequest.ItemRequest item = new CreatePurchaseRequest.ItemRequest();
        item.setMedicineId(30L);
        item.setBatchNumber("batch-1");
        item.setQuantity(5);
        item.setPurchasePrice(new BigDecimal("6.50"));
        item.setSellingPrice(new BigDecimal("10.00"));
        item.setMfgDate(LocalDate.of(2026, 1, 1));
        item.setExpiryDate(LocalDate.of(2028, 1, 1));
        request.setItems(java.util.List.of(item));
        return request;
    }
}
