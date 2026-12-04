-- Additive migration for distributor-linked purchases and printable sale line totals.
-- Existing purchase rows and purchase items remain intact; their new references are nullable.
-- Apply once to an existing database after V2__multitenant.sql.

USE `medical_store_db`;

ALTER TABLE `purchases`
    ADD COLUMN `supplier_id` BIGINT NULL,
    ADD INDEX `idx_purchases_supplier` (`supplier_id`),
    ADD CONSTRAINT `fk_purchases_supplier`
        FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`);

ALTER TABLE `purchase_items`
    ADD COLUMN `medicine_id` BIGINT NULL,
    ADD COLUMN `batch_id` BIGINT NULL,
    ADD COLUMN `mfg_date` DATE NULL,
    ADD INDEX `idx_purchase_items_medicine` (`medicine_id`),
    ADD INDEX `idx_purchase_items_batch` (`batch_id`),
    ADD CONSTRAINT `fk_purchase_items_medicine`
        FOREIGN KEY (`medicine_id`) REFERENCES `medicines` (`id`),
    ADD CONSTRAINT `fk_purchase_items_batch`
        FOREIGN KEY (`batch_id`) REFERENCES `medicine_batches` (`id`);

ALTER TABLE `sale_items`
    ADD COLUMN `discount` DECIMAL(10,2) NOT NULL DEFAULT 0,
    ADD COLUMN `tax` DECIMAL(10,2) NOT NULL DEFAULT 0;
