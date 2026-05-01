# Inventory System — Database Schema Reference

**Database:** `inventory_db` **Engine:** MariaDB (InnoDB) **Charset:** utf8mb4

This document defines the complete schema for the centralized inventory system. The POS system lives in a separate `pos_db` and references `inventory_db` entities by ID. Cross-database foreign keys are NOT enforced at the DB level — the application layer (NestJS services) is responsible for referential integrity across databases.

---

## Conventions

- All tables use `id` as an unsigned `BIGINT` auto-increment primary key
- All timestamps are `DATETIME` stored in UTC
- Every table has `created_at` and `updated_at`
- Soft deletes use `deleted_at DATETIME NULL` — NULL means active, a timestamp means deleted
- Monetary values are `DECIMAL(10,2)` in INR
- Percentages are `DECIMAL(5,2)` (e.g. 18.00 for 18%)
- Enum-like fields use `VARCHAR` with defined allowed values listed in the Notes column — enforced at application layer
- Foreign keys within `inventory_db` are enforced at the DB level
- `snake_case` for all table and column names

---

## Database Overview

```
auth            (users, roles, permissions)
  ↓ referenced by
inventory_db
  ├── locations
  ├── suppliers
  ├── customers
  ├── categories + tax
  ├── products + sku_variants
  ├── pricing + price history + price rules
  ├── stock (current levels per location)
  ├── purchase orders + GRN (stock in)
  ├── stock transfers (warehouse ↔ retail)
  ├── stock adjustments (manual corrections)
  ├── purchase returns (returns to supplier)
  ├── ledger (unified movement log)
  ├── low stock thresholds + alerts
  └── audit log
```

---

## Section 1 — Auth & Users

> **Note:** Users are owned by `auth_db`. They are documented here because every table in `inventory_db` references `created_by`, `updated_by`, or `assigned_to` using `user_id`. The NestJS auth module manages this table. A read-only view or application-level join is used to resolve user names.

### `auth_db.users`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|name|VARCHAR(100)|Full name|
|email|VARCHAR(150) UNIQUE|Login identifier|
|password_hash|VARCHAR(255)|bcrypt|
|role_id|BIGINT UNSIGNED|FK → roles.id|
|location_id|BIGINT UNSIGNED NULL|FK → inventory_db.locations.id. NULL = access to all locations|
|is_active|BOOLEAN|Default TRUE|
|last_login_at|DATETIME NULL||
|created_at|DATETIME||
|updated_at|DATETIME||
|deleted_at|DATETIME NULL|Soft delete|

### `auth_db.roles`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|name|VARCHAR(50) UNIQUE|superadmin, admin, manager, cashier, importer|
|description|VARCHAR(255) NULL||
|created_at|DATETIME||
|updated_at|DATETIME||

### `auth_db.permissions`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|role_id|BIGINT UNSIGNED|FK → roles.id|
|module|VARCHAR(50)|e.g. products, pricing, inventory, reports|
|can_read|BOOLEAN|Default FALSE|
|can_write|BOOLEAN|Default FALSE|
|can_delete|BOOLEAN|Default FALSE|
|created_at|DATETIME||
|updated_at|DATETIME||

---

## Section 2 — Locations

Locations represent both physical warehouses and retail shops. Stock is tracked per product per location.

### `locations`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|name|VARCHAR(100)|e.g. "Main Warehouse", "Park Street Retail"|
|type|VARCHAR(20)|WAREHOUSE \| RETAIL|
|address|TEXT NULL||
|city|VARCHAR(100) NULL||
|state|VARCHAR(100) NULL|Used for IGST vs CGST+SGST determination|
|gstin|VARCHAR(20) NULL|Location-level GST registration number|
|is_active|BOOLEAN|Default TRUE|
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME||
|updated_at|DATETIME||
|deleted_at|DATETIME NULL||

---

## Section 3 — Suppliers

### `suppliers`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|name|VARCHAR(150)||
|contact_person|VARCHAR(100) NULL||
|phone|VARCHAR(20) NULL||
|email|VARCHAR(150) NULL||
|address|TEXT NULL||
|city|VARCHAR(100) NULL||
|state|VARCHAR(100) NULL||
|gstin|VARCHAR(20) NULL||
|payment_terms_days|INT NULL|e.g. 30 = net 30 days|
|notes|TEXT NULL||
|is_active|BOOLEAN|Default TRUE|
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME||
|updated_at|DATETIME||
|deleted_at|DATETIME NULL||

---

## Section 4 — Customers

Basic customer records for wholesale accounts and walk-in retail tracking. Detailed customer management (loyalty, credit limits) can be extended later.

### `customers`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|name|VARCHAR(150)||
|type|VARCHAR(20)|WHOLESALE \| RETAIL \| ONLINE|
|phone|VARCHAR(20) NULL|Primary identifier for walk-in lookup|
|email|VARCHAR(150) NULL||
|gstin|VARCHAR(20) NULL|For wholesale B2B invoicing|
|billing_address|TEXT NULL||
|shipping_address|TEXT NULL||
|credit_limit|DECIMAL(10,2)|Default 0.00. 0 = no credit|
|notes|TEXT NULL||
|is_active|BOOLEAN|Default TRUE|
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME||
|updated_at|DATETIME||
|deleted_at|DATETIME NULL||

---

## Section 5 — Categories & Tax

### `categories`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|name|VARCHAR(100)|e.g. "Electronics", "FMCG"|
|parent_id|BIGINT UNSIGNED NULL|FK → categories.id. Allows one level of sub-categories|
|tax_rule_id|BIGINT UNSIGNED NULL|FK → tax_rules.id. Default tax applied to products in this category|
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME||
|updated_at|DATETIME||
|deleted_at|DATETIME NULL||

### `tax_rules`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|name|VARCHAR(100)|e.g. "GST 18%", "GST 5% + Cess 12%"|
|cgst_rate|DECIMAL(5,2)|Central GST rate. e.g. 9.00|
|sgst_rate|DECIMAL(5,2)|State GST rate. e.g. 9.00|
|igst_rate|DECIMAL(5,2)|Inter-state GST rate. e.g. 18.00|
|cess_rate|DECIMAL(5,2)|Default 0.00|
|is_active|BOOLEAN|Default TRUE|
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME||
|updated_at|DATETIME||

> **Tax application logic:** If the selling location's state matches the buyer's state → apply CGST + SGST. If different states → apply IGST. This is handled in the NestJS tax service, not in the DB.

---

## Section 6 — Products & SKU Variants

### `products`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|name|VARCHAR(200)||
|description|TEXT NULL||
|category_id|BIGINT UNSIGNED|FK → categories.id|
|tax_rule_id|BIGINT UNSIGNED NULL|Overrides category tax rule if set|
|base_cost|DECIMAL(10,2)|Base procurement cost per unit. Visible to admin+ only|
|hsn_code|VARCHAR(20) NULL|HSN code for GST invoicing|
|image_url|VARCHAR(500) NULL|Product image reference|
|is_active|BOOLEAN|Default TRUE|
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME||
|updated_at|DATETIME||
|deleted_at|DATETIME NULL||

### `sku_variants`

One product can have multiple SKU variants representing different packaging sizes. Example: A product "Rice" could have variants — 1kg bag (SKU: RICE-1KG), 5kg bag (SKU: RICE-5KG), 25kg sack (SKU: RICE-25KG).

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|product_id|BIGINT UNSIGNED|FK → products.id|
|sku_code|VARCHAR(100) UNIQUE|Human-readable unique code. e.g. RICE-5KG|
|variant_name|VARCHAR(100)|e.g. "5kg Bag"|
|unit_type|VARCHAR(30)|PIECE \| KG \| LITRE \| BOX \| PACK \| BAG \| DOZEN|
|units_per_pack|DECIMAL(10,3)|How many base units this variant contains. e.g. 5 for 5kg bag, 20 for a box of 20 pieces. 1 for single unit items|
|barcode|VARCHAR(100) NULL UNIQUE|EAN-13, QR, or internal barcode. Used for scanner integration|
|weight_grams|DECIMAL(10,2) NULL|Physical weight for shipping calculations|
|is_active|BOOLEAN|Default TRUE|
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME||
|updated_at|DATETIME||
|deleted_at|DATETIME NULL||

> **Stock tracking level:** Stock is tracked at the `sku_variant` level, not the `product` level. When a box of 20 units is received, the ledger records quantity = 20 against the base unit variant, not quantity = 1 box. The conversion (units_per_pack) is applied at the time of GRN (goods receipt). The NestJS inventory service handles this conversion.

---

## Section 7 — Pricing

### `product_prices`

Stores the current active price per SKU variant per channel. This is the source of truth for current prices.

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|sku_variant_id|BIGINT UNSIGNED|FK → sku_variants.id|
|location_id|BIGINT UNSIGNED NULL|FK → locations.id. NULL = default price for this channel across all locations. A location-specific row overrides the NULL default|
|channel|VARCHAR(20)|WHOLESALE \| RETAIL \| ONLINE|
|price|DECIMAL(10,2)|Final selling price (tax-exclusive). Tax is calculated and added at billing time|
|margin_pct|DECIMAL(5,2) NULL|Margin over base_cost. Stored for reference. e.g. 25.00 = 25%. NULL if price was set directly|
|min_quantity|INT|Minimum order quantity for this price to apply. Default 1|
|updated_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME||
|updated_at|DATETIME||

**Unique constraint:** (sku_variant_id, location_id, channel, min_quantity)

> **Price resolution order:** When the POS or any service looks up a price, the NestJS pricing service checks in this order:
> 
> 1. Row where location_id = this location (location-specific price)
> 2. Row where location_id IS NULL (default channel price) This means you only create location-specific rows when a location needs to deviate from the default. Most products will only have NULL rows.

> **Visibility rule:** The `margin_pct` and the admin's ability to see `base_cost` vs `price` is enforced at the API layer via role guards, not at the DB level. Non-admin roles receive only the `price` field.

### `price_history`

Append-only log of every price change. Never updated, never deleted.

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|sku_variant_id|BIGINT UNSIGNED|FK → sku_variants.id|
|location_id|BIGINT UNSIGNED NULL|FK → locations.id. NULL = default channel price was changed|
|channel|VARCHAR(20)|WHOLESALE \| RETAIL \| ONLINE|
|old_price|DECIMAL(10,2)||
|new_price|DECIMAL(10,2)||
|change_reason|VARCHAR(255) NULL|e.g. "Supplier cost increase", "Scheduled increment"|
|change_type|VARCHAR(20)|MANUAL \| SCHEDULED \| IMPORT|
|changed_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME||

### `price_increment_rules`

Configuration for automatic scheduled price increases.

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|name|VARCHAR(150)|e.g. "Monthly retail increment - Rice"|
|sku_variant_id|BIGINT UNSIGNED NULL|FK → sku_variants.id. NULL = applies to entire category|
|category_id|BIGINT UNSIGNED NULL|FK → categories.id. Used if sku_variant_id is NULL|
|channel|VARCHAR(20)|WHOLESALE \| RETAIL \| ONLINE \| ALL|
|increment_type|VARCHAR(20)|PERCENTAGE \| FIXED|
|increment_value|DECIMAL(10,2)|e.g. 2.00 (for 2% or ₹2 flat)|
|cron_expression|VARCHAR(100)|e.g. "0 0 1 * *" = midnight on 1st of every month|
|max_price_cap|DECIMAL(10,2) NULL|Price will not exceed this value after increment|
|is_active|BOOLEAN|Default TRUE|
|last_run_at|DATETIME NULL|Set by BullMQ worker after each execution|
|next_run_at|DATETIME NULL|Computed after each run for reference|
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME||
|updated_at|DATETIME||

---

## Section 8 — Stock

### `stock`

Current stock levels per SKU variant per location. This is the live inventory count.

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|sku_variant_id|BIGINT UNSIGNED|FK → sku_variants.id|
|location_id|BIGINT UNSIGNED|FK → locations.id|
|quantity_on_hand|DECIMAL(10,3)|Current physical stock. Decimal for items sold by weight/volume|
|quantity_reserved|DECIMAL(10,3)|Stock reserved by open POS carts (via Redis, reconciled here). Default 0|
|quantity_available|DECIMAL(10,3)|Computed: quantity_on_hand - quantity_reserved. Maintained by application|
|updated_at|DATETIME|Updated on every stock movement|

**Unique constraint:** (sku_variant_id, location_id)

> `quantity_available` is denormalized here intentionally for fast POS lookups. It must be kept in sync by the NestJS inventory service on every movement.

### `low_stock_thresholds`

Configurable minimum stock levels per SKU per location.

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|sku_variant_id|BIGINT UNSIGNED|FK → sku_variants.id|
|location_id|BIGINT UNSIGNED|FK → locations.id|
|threshold_quantity|DECIMAL(10,3)|Alert fires when quantity_on_hand falls to or below this|
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME||
|updated_at|DATETIME||

**Unique constraint:** (sku_variant_id, location_id)

### `low_stock_alerts`

Log of triggered low stock alerts. Used for notification history and dashboard.

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|sku_variant_id|BIGINT UNSIGNED|FK → sku_variants.id|
|location_id|BIGINT UNSIGNED|FK → locations.id|
|quantity_at_trigger|DECIMAL(10,3)|Stock level when alert was triggered|
|threshold_quantity|DECIMAL(10,3)|Snapshot of threshold at time of alert|
|status|VARCHAR(20)|OPEN \| ACKNOWLEDGED \| RESOLVED|
|acknowledged_by|BIGINT UNSIGNED NULL|FK → auth_db.users.id|
|acknowledged_at|DATETIME NULL||
|resolved_at|DATETIME NULL||
|created_at|DATETIME||

---

## Section 9 — Purchase Orders (Stock In)

A Purchase Order (PO) is raised to a supplier before goods arrive. A Goods Received Note (GRN) is created when the goods physically arrive. One PO can have multiple GRNs (partial deliveries).

### `purchase_orders`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|po_number|VARCHAR(50) UNIQUE|Human-readable. e.g. PO-2024-00123. Generated by application|
|supplier_id|BIGINT UNSIGNED|FK → suppliers.id|
|destination_location_id|BIGINT UNSIGNED|FK → locations.id. Where stock will be received|
|status|VARCHAR(20)|DRAFT \| CONFIRMED \| PARTIALLY_RECEIVED \| RECEIVED \| CANCELLED|
|expected_delivery_date|DATE NULL||
|notes|TEXT NULL||
|total_amount|DECIMAL(12,2)|Sum of all line items. Computed by application|
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|approved_by|BIGINT UNSIGNED NULL|FK → auth_db.users.id|
|approved_at|DATETIME NULL||
|created_at|DATETIME||
|updated_at|DATETIME||
|deleted_at|DATETIME NULL|Only DRAFT POs can be soft deleted|

### `purchase_order_items`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|purchase_order_id|BIGINT UNSIGNED|FK → purchase_orders.id|
|sku_variant_id|BIGINT UNSIGNED|FK → sku_variants.id|
|ordered_quantity|DECIMAL(10,3)|Quantity ordered (in base units)|
|received_quantity|DECIMAL(10,3)|Total received so far across all GRNs. Default 0|
|unit_cost|DECIMAL(10,2)|Agreed cost per base unit from supplier|
|line_total|DECIMAL(12,2)|ordered_quantity × unit_cost|
|created_at|DATETIME||
|updated_at|DATETIME||

### `goods_received_notes`

Created when stock physically arrives. May partially fulfill a PO.

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|grn_number|VARCHAR(50) UNIQUE|e.g. GRN-2024-00089. Generated by application|
|purchase_order_id|BIGINT UNSIGNED|FK → purchase_orders.id|
|location_id|BIGINT UNSIGNED|FK → locations.id. Must match PO destination|
|received_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|supplier_invoice_number|VARCHAR(100) NULL|Supplier's own invoice reference|
|notes|TEXT NULL|e.g. "2 units damaged on arrival"|
|status|VARCHAR(20)|DRAFT \| CONFIRMED. Stock is added to inventory only on CONFIRMED|
|created_at|DATETIME||
|updated_at|DATETIME||

### `grn_items`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|grn_id|BIGINT UNSIGNED|FK → goods_received_notes.id|
|purchase_order_item_id|BIGINT UNSIGNED|FK → purchase_order_items.id|
|sku_variant_id|BIGINT UNSIGNED|FK → sku_variants.id|
|received_quantity|DECIMAL(10,3)|Actual units received and accepted|
|rejected_quantity|DECIMAL(10,3)|Units rejected (damaged, wrong item). Default 0|
|unit_cost|DECIMAL(10,2)|Snapshot of cost at time of receipt|
|created_at|DATETIME||

> When a GRN is CONFIRMED, the NestJS inventory service:
> 
> 1. Adds `received_quantity` to `stock.quantity_on_hand` for the location
> 2. Updates `purchase_order_items.received_quantity`
> 3. Writes a `STOCK_IN` entry to the `ledger_entries` table
> 4. Updates PO status to PARTIALLY_RECEIVED or RECEIVED accordingly

---

## Section 10 — Stock Transfers

Moves stock between locations (e.g. warehouse → retail shop).

### `stock_transfers`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|transfer_number|VARCHAR(50) UNIQUE|e.g. TRF-2024-00045|
|from_location_id|BIGINT UNSIGNED|FK → locations.id|
|to_location_id|BIGINT UNSIGNED|FK → locations.id|
|status|VARCHAR(20)|DRAFT \| APPROVED \| IN_TRANSIT \| COMPLETED \| CANCELLED|
|notes|TEXT NULL||
|requested_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|approved_by|BIGINT UNSIGNED NULL|FK → auth_db.users.id|
|approved_at|DATETIME NULL||
|dispatched_at|DATETIME NULL|When status moves to IN_TRANSIT|
|completed_at|DATETIME NULL|When status moves to COMPLETED|
|created_at|DATETIME||
|updated_at|DATETIME||

### `stock_transfer_items`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|transfer_id|BIGINT UNSIGNED|FK → stock_transfers.id|
|sku_variant_id|BIGINT UNSIGNED|FK → sku_variants.id|
|requested_quantity|DECIMAL(10,3)||
|dispatched_quantity|DECIMAL(10,3) NULL|May differ from requested if partial|
|received_quantity|DECIMAL(10,3) NULL|Confirmed on arrival at destination|
|created_at|DATETIME||
|updated_at|DATETIME||

> Stock is deducted from `from_location` when status → IN_TRANSIT. Stock is added to `to_location` when status → COMPLETED. Both movements write to `ledger_entries` (TRANSFER_OUT and TRANSFER_IN).

---

## Section 11 — Stock Adjustments

Manual corrections to stock — for shrinkage, damage, counting errors, etc.

### `stock_adjustments`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|adjustment_number|VARCHAR(50) UNIQUE|e.g. ADJ-2024-00012|
|location_id|BIGINT UNSIGNED|FK → locations.id|
|reason|VARCHAR(255)|e.g. "Damaged in storage", "Stock count correction"|
|status|VARCHAR(20)|DRAFT \| APPROVED \| APPLIED|
|notes|TEXT NULL||
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|approved_by|BIGINT UNSIGNED NULL|FK → auth_db.users.id. Adjustments above a threshold require approval|
|approved_at|DATETIME NULL||
|applied_at|DATETIME NULL||
|created_at|DATETIME||
|updated_at|DATETIME||

### `stock_adjustment_items`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|adjustment_id|BIGINT UNSIGNED|FK → stock_adjustments.id|
|sku_variant_id|BIGINT UNSIGNED|FK → sku_variants.id|
|quantity_before|DECIMAL(10,3)|Snapshot of stock before adjustment|
|quantity_change|DECIMAL(10,3)|Positive = increase, Negative = decrease|
|quantity_after|DECIMAL(10,3)|quantity_before + quantity_change|
|created_at|DATETIME||

---

## Section 12 — Purchase Returns

Stock returned to a supplier (damaged goods, wrong delivery, excess).

### `purchase_returns`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|return_number|VARCHAR(50) UNIQUE|e.g. PRN-2024-00008|
|supplier_id|BIGINT UNSIGNED|FK → suppliers.id|
|from_location_id|BIGINT UNSIGNED|FK → locations.id. Location stock is being returned from|
|grn_id|BIGINT UNSIGNED NULL|FK → goods_received_notes.id. Link to original receipt if applicable|
|reason|TEXT||
|status|VARCHAR(20)|DRAFT \| CONFIRMED \| DISPATCHED|
|notes|TEXT NULL||
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME||
|updated_at|DATETIME||

### `purchase_return_items`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|purchase_return_id|BIGINT UNSIGNED|FK → purchase_returns.id|
|sku_variant_id|BIGINT UNSIGNED|FK → sku_variants.id|
|quantity|DECIMAL(10,3)||
|unit_cost|DECIMAL(10,2)|Cost at which it was originally received|
|created_at|DATETIME||

---

## Section 13 — Unified Ledger

Every stock movement across the entire system writes one record here. This is the single source of truth for traceability. It is append-only.

### `ledger_entries`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|sku_variant_id|BIGINT UNSIGNED|FK → sku_variants.id|
|location_id|BIGINT UNSIGNED|FK → locations.id|
|entry_type|VARCHAR(30)|STOCK_IN \| STOCK_OUT \| TRANSFER_IN \| TRANSFER_OUT \| ADJUSTMENT_IN \| ADJUSTMENT_OUT \| RETURN_OUT \| SALE \| SALE_RETURN|
|quantity|DECIMAL(10,3)|Always positive. Direction determined by entry_type|
|quantity_before|DECIMAL(10,3)|Stock level at this location before this entry|
|quantity_after|DECIMAL(10,3)|Stock level at this location after this entry|
|reference_type|VARCHAR(30)|GRN \| TRANSFER \| ADJUSTMENT \| PURCHASE_RETURN \| POS_ORDER \| POS_RETURN|
|reference_id|BIGINT UNSIGNED|ID of the source document (grn_id, transfer_id, etc.)|
|note|VARCHAR(500) NULL|Human-readable description|
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME|Indexed for time-range queries on read replica|

> This table will grow large. Queries on this table (reports, traceability) should ALWAYS run against the MariaDB read replica, never the primary. Index on: (sku_variant_id, created_at), (location_id, created_at), (reference_type, reference_id)

---

## Section 14 — Discount Configuration

### `discount_rules`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|name|VARCHAR(150)|e.g. "Wholesale bulk discount"|
|applies_to|VARCHAR(20)|PRODUCT \| CATEGORY \| ORDER|
|product_id|BIGINT UNSIGNED NULL|FK → products.id|
|category_id|BIGINT UNSIGNED NULL|FK → categories.id|
|channel|VARCHAR(20)|WHOLESALE \| RETAIL \| ONLINE \| ALL|
|discount_type|VARCHAR(20)|PERCENTAGE \| FIXED|
|discount_value|DECIMAL(10,2)||
|min_quantity|INT NULL|Minimum quantity to trigger this discount|
|min_order_value|DECIMAL(10,2) NULL|Minimum order value to trigger|
|max_discount_amount|DECIMAL(10,2) NULL|Cap on discount amount|
|valid_from|DATE NULL||
|valid_until|DATE NULL|NULL = no expiry|
|is_active|BOOLEAN|Default TRUE|
|created_by|BIGINT UNSIGNED|FK → auth_db.users.id|
|created_at|DATETIME||
|updated_at|DATETIME||

---

## Section 15 — Audit Log

Immutable record of all sensitive actions. Never updated or deleted.

### `audit_logs`

|Column|Type|Notes|
|---|---|---|
|id|BIGINT UNSIGNED PK||
|user_id|BIGINT UNSIGNED|FK → auth_db.users.id|
|action|VARCHAR(100)|e.g. PRICE_UPDATED, ROLE_CHANGED, STOCK_ADJUSTED, USER_CREATED|
|module|VARCHAR(50)|e.g. pricing, users, inventory|
|entity_type|VARCHAR(50)|e.g. product_prices, users, stock_adjustments|
|entity_id|BIGINT UNSIGNED NULL|ID of the record that was changed|
|old_value|JSON NULL|Snapshot of data before change|
|new_value|JSON NULL|Snapshot of data after change|
|ip_address|VARCHAR(45) NULL||
|user_agent|VARCHAR(300) NULL||
|created_at|DATETIME|Indexed|

> Sensitive actions that MUST write to audit_log:
> 
> - Any price change (manual or scheduled)
> - Role assignment or change
> - User creation, deactivation
> - Stock adjustment approval and application
> - PO approval
> - Transfer approval
> - Discount rule changes
> - Tax rule changes

---

## Section 16 — Cross-Database Reference (inventory_db ↔ pos_db)

The POS system (`pos_db`) will reference the following inventory entities by ID. These are **not** enforced as foreign keys. The NestJS services enforce consistency.

|inventory_db entity|Referenced by in pos_db|Notes|
|---|---|---|
|sku_variants.id|pos_db.order_items.sku_variant_id|POS reads price from inventory at time of sale|
|product_prices|Fetched at checkout, price snapshot stored in order_items|POS never writes to pricing|
|stock.quantity_available|Checked before adding to cart|POS requests reservation via inventory API|
|ledger_entries|POS writes SALE entries via inventory service API|POS does not write to ledger directly|
|customers.id|pos_db.orders.customer_id||
|locations.id|pos_db.pos_sessions.location_id||
|tax_rules|Fetched at checkout, rates snapshotted into order_items||

> **Design rule:** The POS system NEVER writes directly to `inventory_db` tables. All stock mutations from POS (sales, returns) go through the NestJS inventory service API. This keeps inventory consistent regardless of how many POS instances are running simultaneously.

---

## Summary — Table Count

|Section|Tables|
|---|---|
|Auth (auth_db)|users, roles, permissions|
|Locations|locations|
|Suppliers|suppliers|
|Customers|customers|
|Categories & Tax|categories, tax_rules|
|Products & SKUs|products, sku_variants|
|Pricing|product_prices, price_history, price_increment_rules|
|Stock|stock, low_stock_thresholds, low_stock_alerts|
|Purchase Orders|purchase_orders, purchase_order_items, goods_received_notes, grn_items|
|Transfers|stock_transfers, stock_transfer_items|
|Adjustments|stock_adjustments, stock_adjustment_items|
|Purchase Returns|purchase_returns, purchase_return_items|
|Ledger|ledger_entries|
|Discounts|discount_rules|
|Audit|audit_logs|
|**Total**|**28 tables**|