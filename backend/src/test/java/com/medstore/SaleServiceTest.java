package com.medstore;

import com.medstore.model.Batch;
import com.medstore.model.Sale;
import com.medstore.model.SaleItem;
import com.medstore.model.Store;
import com.medstore.repository.BatchRepository;
import com.medstore.repository.SaleRepository;
import com.medstore.repository.StoreRepository;
import com.medstore.service.SaleService;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class SaleServiceTest {

    @Test
    void recalculatesSaleTotalsAndAllocatesDiscountAndTaxAcrossItems() {
        long storeId = 10L;
        Store store = new Store();
        store.setId(storeId);

        Batch firstBatch = availableBatch("BATCH-1");
        Batch secondBatch = availableBatch("BATCH-2");
        StoreRepository storeRepository = mock(StoreRepository.class);
        BatchRepository batchRepository = mock(BatchRepository.class);
        SaleRepository saleRepository = mock(SaleRepository.class);
        when(storeRepository.findByIdAndActiveTrue(storeId)).thenReturn(Optional.of(store));
        when(batchRepository.findByStoreIdAndBatchNumber(storeId, "BATCH-1")).thenReturn(Optional.of(firstBatch));
        when(batchRepository.findByStoreIdAndBatchNumber(storeId, "BATCH-2")).thenReturn(Optional.of(secondBatch));
        when(saleRepository.save(any(Sale.class))).thenAnswer(invocation -> invocation.getArgument(0));

        SaleService service = new SaleService();
        ReflectionTestUtils.setField(service, "storeRepository", storeRepository);
        ReflectionTestUtils.setField(service, "batchRepository", batchRepository);
        ReflectionTestUtils.setField(service, "saleRepository", saleRepository);

        Sale sale = new Sale(store, null, null, null, null, "Cash",
                new BigDecimal("999.00"), new BigDecimal("5.00"), new BigDecimal("2.00"),
                new BigDecimal("1.00"), LocalDate.now(), null);
        SaleItem first = new SaleItem(null, "Medicine A", "BATCH-1", 2, new BigDecimal("10.00"), null);
        SaleItem second = new SaleItem(null, "Medicine B", "BATCH-2", 1, new BigDecimal("30.00"), null);
        sale.setItems(List.of(first, second));

        Sale saved = service.createSale(storeId, sale);

        assertEquals(new BigDecimal("50.00"), saved.getSubtotal());
        assertEquals(new BigDecimal("47.00"), saved.getGrandTotal());
        assertEquals(new BigDecimal("2.00"), first.getDiscount());
        assertEquals(new BigDecimal("0.80"), first.getTax());
        assertEquals(new BigDecimal("3.00"), second.getDiscount());
        assertEquals(new BigDecimal("1.20"), second.getTax());
        assertEquals(98, firstBatch.getQuantity());
        assertEquals(99, secondBatch.getQuantity());
    }

    private Batch availableBatch(String batchNumber) {
        Batch batch = new Batch();
        batch.setBatchNumber(batchNumber);
        batch.setQuantity(100);
        batch.setExpiryDate(LocalDate.now().plusMonths(6));
        return batch;
    }
}
