package com.medstore.repository;

import com.medstore.model.Purchase;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PurchaseRepository extends JpaRepository<Purchase, Long> {

    @EntityGraph(attributePaths = {"items", "supplier", "items.medicine", "items.batch"})
    List<Purchase> findByStoreIdOrderByPurchaseDateDesc(Long storeId);

    @EntityGraph(attributePaths = {"items", "supplier", "items.medicine", "items.batch"})
    Optional<Purchase> findByIdAndStoreId(Long id, Long storeId);

    long countByStoreId(Long storeId);

    @Query("select count(p) from Purchase p where p.supplier.id = :supplierId and p.store.id = :storeId")
    long countBySupplierAndStore(@Param("supplierId") Long supplierId, @Param("storeId") Long storeId);

    @Query("select count(item) from PurchaseItem item where item.batch.id = :batchId and item.purchase.store.id = :storeId")
    long countPurchaseLinesForBatchAndStore(@Param("batchId") Long batchId, @Param("storeId") Long storeId);
}
