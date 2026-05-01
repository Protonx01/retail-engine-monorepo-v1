# Backend Architecture - Inventory & POS System

**Stack:** NestJS, Prisma, MariaDB, Redis, BullMQ, Docker  
**Language:** TypeScript in strict mode only  
**API:** REST only, all routes under `/api/v1/`  
**Payments:** Pine Labs Plutus terminal (local SDK / in-store card machine)  
**Schema reference:** `inventory_schema.md` - read before changing any module

---

## Critical rules for AI coding agents

These are not preferences. Violating them causes expensive bugs in a financial system.

1. Never disable TypeScript strict mode. No `any`. No `as unknown as X` unless absolutely unavoidable, and then add a comment explaining why.
2. Never write directly to `inventory_db` tables from the POS module. All stock mutations triggered by a sale go through `InventoryService`.
3. Never put Prisma queries in controllers or services. Prisma calls belong in repositories only.
4. The ledger is append-only. Never `UPDATE` or `DELETE` rows in `ledger_entries`; only `INSERT`.
5. All monetary values use Prisma `Decimal`. Never use JavaScript `number` for prices, costs, or totals.
6. All stock quantities also use `Decimal`. Some items are sold by weight or volume.
7. Never return `base_cost` or `margin_pct` to non-admin roles. Strip these in the service layer.
8. Every route must have `@Roles()`. The only unguarded routes are:
   - `POST /api/v1/auth/login`
   - `POST /api/v1/auth/refresh`
   These use `@Public()`.
9. BullMQ jobs must be idempotent. A job may run twice after crash recovery.
10. Cross-database consistency is the application's responsibility. Validate cross-DB references manually.
11. Never access `process.env` directly inside modules, services, or repositories. Always inject `ConfigService`.
12. All document numbers (`PO`, `GRN`, `TRF`, `ADJ`) are application-generated, not DB-generated.
13. Stock can never go below zero. Enforce this in `InventoryService` before any deduction.
14. Pine Labs payment results must be verified server-side before marking an order as paid.

---

## Project structure

```text
prisma/
  schema-auth.prisma
  schema-inventory.prisma
  migrations/
    auth/
    inventory/

src/
  main.ts
  app.module.ts

  common/                 # Shared across all modules; no business logic
    decorators/
    guards/
    interceptors/
    filters/
    pipes/
    dto/
    exceptions/
    types/

  config/
  database/
  redis/

  auth/
  users/
  roles/
  locations/
  suppliers/
  customers/
  categories/
  tax/
  products/
  pricing/
  inventory/
  purchase-orders/
  stock-transfers/
  stock-adjustments/
  purchase-returns/
  ledger/
  discounts/
  payments/
  reports/
  price-scheduler/
  admin/

test/
  unit/
  e2e/

docker/
  docker-compose*.yml
  config/

storage/reports/        # Generated PDF reports
```

### Module internal structure

Every module follows the same pattern:

- **Controller**: HTTP only. Parse request, call service, return response. No business logic.
- **Service**: Business rules, validation, and cross-module coordination. No direct Prisma calls.
- **Repository**: All Prisma queries. No business logic. No calls to other repositories.

Do not skip the repository layer. Prisma in services makes code hard to test and mixes query logic with business logic.

Standard pattern:

```text
products/
  products.module.ts
  products.controller.ts
  products.service.ts
  products.repository.ts
  dto/
  __tests__/
```

---

## Database

There are two logical databases inside one MariaDB instance, with separate schema files and separate generated Prisma clients.

### Schema files

- `prisma/schema-auth.prisma`
  - models: `User`, `Role`, `Permission`
- `prisma/schema-inventory.prisma`
  - models: `Location`, `Supplier`, `Customer`, `Category`, `TaxRule`, `Product`, `SkuVariant`, `ProductPrice`, `PriceHistory`, `PriceIncrementRule`, `Stock`, `LowStockThreshold`, `LowStockAlert`, `PurchaseOrder`, `PurchaseOrderItem`, `GoodsReceivedNote`, `GrnItem`, `StockTransfer`, `StockTransferItem`, `StockAdjustment`, `StockAdjustmentItem`, `PurchaseReturn`, `PurchaseReturnItem`, `LedgerEntry`, `DiscountRule`, `AuditLog`

### Prisma service providers

- `PrismaAuthService`
- `PrismaInventoryService`
- `PrismaInventoryReplicaService`

`PrismaInventoryReplicaService` is read-only and must only be injected into `ReportsRepository` and `AnalyticsRepository`. Never inject it into a module that writes data. In development, the replica URL may point to the same DB as the primary URL.

### Migration commands

Development:

```bash
npx prisma migrate dev --schema=prisma/schema-auth.prisma --name=describe_change_here
npx prisma migrate dev --schema=prisma/schema-inventory.prisma --name=describe_change_here
```

After any schema change, regenerate both clients:

```bash
npx prisma generate --schema=prisma/schema-auth.prisma
npx prisma generate --schema=prisma/schema-inventory.prisma
```

Staging / production:

```bash
npx prisma migrate deploy --schema=prisma/schema-auth.prisma
npx prisma migrate deploy --schema=prisma/schema-inventory.prisma
```

**Warning:** always run both `prisma generate` commands after any schema change. Forgetting one creates runtime type mismatches.

---

## Environment configuration

### Required environment variables

- `NODE_ENV` = `development | staging | production`
- `PORT`
- `AUTH_DB_URL`
- `INVENTORY_DB_URL`
- `INVENTORY_DB_REPLICA_URL`
- `REDIS_HOST`
- `REDIS_PORT`
- `REDIS_PASSWORD`
- `JWT_SECRET`
- `JWT_EXPIRY`
- `JWT_REFRESH_SECRET`
- `JWT_REFRESH_EXPIRY`
- `PINELABS_MERCHANT_ID`
- `PINELABS_SECURITY_TOKEN`
- `PINELABS_ALLOWED_TERMINAL_IPS`
- `PINELABS_MOCK_MODE`
- `REPORT_STORAGE_PATH`
- `DAILY_REPORT_CRON`
- `LOW_STOCK_CHECK_CRON`
- `STOCK_ADJUSTMENT_APPROVAL_THRESHOLD`

` .env.example` must be committed with empty values. Never commit real `.env` files.

### Config factory

Use a typed config factory backed by env validation. The app must refuse to start if required env values are invalid.

---

## Authentication and authorization

### JWT flow

- `POST /api/v1/auth/login`
  - body: `{ email, password }`
  - returns `{ accessToken }`
  - sets `refreshToken` cookie (`httpOnly`, `sameSite=strict`)
- `POST /api/v1/auth/refresh`
  - reads `refreshToken` from the cookie
  - checks the Redis blacklist
  - returns a new `accessToken`
- `POST /api/v1/auth/logout`
  - hashes refresh token into Redis blacklist with TTL equal to remaining token validity
  - clears the cookie

### JWT payload

- `sub`: user id serialized as string
- `email`
- `role`
- `locationId`: string or `null`
- `iat`
- `exp`

### Guards

`JwtAuthGuard` and `RolesGuard` are registered globally in `app.module.ts`.

- `JwtAuthGuard` validates JWTs on every request and skips `@Public()` routes.
- `RolesGuard` checks `@Roles()` against the role in the JWT.

### Location-based access filtering

Users with a `locationId` in their JWT can only see data for that location. Users with `locationId = null` (admin / superadmin) can see all locations.

Apply this in the service layer on every endpoint that returns location-scoped data: stock, orders, reports, transfers, and adjustments.

**Warning:** do this on every list and detail endpoint. A cashier must never access another location's data.

### Sensitive field stripping

`base_cost` and `margin_pct` must never reach non-admin roles. Strip them in the service method before returning the response, not in a generic interceptor.

---

## API response and error handling

All endpoints return the same wrapper:

```json
{ "success": true, "data": { } }
```

Paginated lists include `meta`:

```json
{
  "success": true,
  "data": [ ],
  "meta": { "page": 1, "limit": 20, "total": 143, "totalPages": 8 }
}
```

Errors use the same shape with a code, message, and status code.

Use typed exceptions for all domain errors. Never throw raw `Error` or generic `HttpException` from services.

`GlobalExceptionFilter` maps domain and Prisma errors to the standard response shape:
- Prisma `P2002` unique violation -> `409`
- Prisma `P2025` not found -> `404`

In production, 500 errors must hide internal details. In development, show the stack trace.

---

## Routing conventions

### Standard CRUD

- `GET /api/v1/products`
- `POST /api/v1/products`
- `GET /api/v1/products/:id`
- `PATCH /api/v1/products/:id`
- `DELETE /api/v1/products/:id` (soft delete via `deleted_at`)

### Document lifecycle actions

Use `POST` with a verb, not `PATCH` with a status field.

Examples:
- `POST /api/v1/purchase-orders/:id/confirm`
- `POST /api/v1/purchase-orders/:id/grn`
- `POST /api/v1/grn/:id/confirm`
- `POST /api/v1/stock-transfers/:id/approve`
- `POST /api/v1/stock-transfers/:id/dispatch`
- `POST /api/v1/stock-transfers/:id/complete`
- `POST /api/v1/stock-adjustments/:id/approve`
- `POST /api/v1/stock-adjustments/:id/apply`
- `POST /api/v1/payments/initiate`
- `POST /api/v1/payments/:id/confirm`
- `POST /api/v1/payments/:id/cancel`

### Reports

- `GET /api/v1/reports/daily?locationId=&date=`
- `GET /api/v1/reports/sales?startDate=&endDate=&locationId=`
- `GET /api/v1/reports/stock?locationId=`

**Warning:** URL params arrive as strings. Always parse IDs with `BigIntValidationPipe`.

---

## Inventory module

This is the most critical module. All stock mutations in the system go through `InventoryService`. No other module touches the stock table directly.

### Public API of `InventoryService`

Stock mutations:
- `addStock(...)`
- `deductStock(...)`
- `transferOut(...)`
- `transferIn(...)`
- `applyAdjustment(...)`

Read methods:
- `getStock(...)`
- `getStockForLocation(...)`
- `checkAvailability(...)`

### Transaction pattern

Every stock mutation runs inside a Prisma transaction:

1. Read current stock or create a row
2. Calculate new quantity
3. Validate that deductions do not go negative
4. Update `stock.quantity_on_hand` and `quantity_available`
5. Insert a `ledger_entries` row with `quantity_before` and `quantity_after`
6. Check low stock thresholds and create alerts if needed
7. Return the ledger entry

All steps are atomic. If any step fails, the whole transaction rolls back.

**Warning:** never call stock mutation methods outside a Prisma transaction. If the calling module already has an open transaction, pass the `tx` handle in the DTO.

### Ledger module

The ledger is read-only outside `InventoryService`. Nothing else writes to `ledger_entries`.

All ledger queries run against the read replica in staging and production. `LedgerRepository` injects `PrismaInventoryReplicaService`.

---

## Purchase order and GRN flow

Units-per-pack conversion happens only here.

1. Create PO -> `DRAFT`
2. Confirm PO -> `CONFIRMED`
3. Create GRN against PO -> `DRAFT`
4. Update GRN quantities while `DRAFT`
5. Confirm GRN:
   - for each item, convert received packs to base units
   - call `inventoryService.addStock(...)` using the single-unit SKU variant
   - update `purchase_order_items.received_quantity`
   - set PO to `RECEIVED` or `PARTIALLY_RECEIVED`

**Warning:** stock is always tracked in base units. The box/pack variant is only for receiving convenience. Do not store pack quantities in stock.

---

## Stock transfer flow

**Warning:** stock is deducted from the source at `DISPATCH`, not at `COMPLETE`. The goods have physically left the source location, so they are no longer available there.

Flow:
1. `POST /api/v1/stock-transfers` -> `DRAFT`
2. `POST /api/v1/stock-transfers/:id/approve` -> `APPROVED`
3. `POST /api/v1/stock-transfers/:id/dispatch`
   - deduct from source immediately
   - create `TRANSFER_OUT` ledger entry
   - status becomes `IN_TRANSIT`
4. `POST /api/v1/stock-transfers/:id/complete`
   - add stock to destination
   - create `TRANSFER_IN` ledger entry
   - status becomes `COMPLETED`

---

## Stock adjustment flow

1. `POST /api/v1/stock-adjustments` -> `DRAFT`
2. `POST /api/v1/stock-adjustments/:id/approve`
   - if `abs(quantity change)` is above `STOCK_ADJUSTMENT_APPROVAL_THRESHOLD`, require `ADMIN` or `SUPER_ADMIN`
   - otherwise `MANAGER` can self-approve
3. `POST /api/v1/stock-adjustments/:id/apply`
   - positive change = `ADJUSTMENT_IN`
   - negative change = `ADJUSTMENT_OUT`
   - status becomes `APPLIED`
   - `applied_at` is set

---

## Pricing module

### Price resolution

Resolve selling price in this order:
1. Location-specific price
2. Default channel price
3. If nothing matches, throw `NoPriceConfiguredException`

Location-specific rows always override default rows.

### Price updates

Every price change, manual or scheduled, must atomically:
1. update `product_prices`
2. insert `price_history` with before/after data and reason
3. write an `audit_log`

No code should update `product_prices` outside `PricingService.updatePrice()`.

---

## Price scheduler

BullMQ repeatable jobs are registered from active `price_increment_rules` on startup.

When a job runs:
1. Re-read the rule from the DB
2. Exit if `is_active = false`
3. Fetch current price
4. Calculate new price
5. Cap it if needed
6. Call `PricingService.updatePrice()`
7. Update `last_run_at` and `next_run_at`

**Warning:** repeatable jobs survive restarts. When a rule is deactivated, remove the queue job explicitly with `queue.removeRepeatable()`. Otherwise phantom price increments can continue.

---

## Reports module

All report queries run on the read replica. `ReportsRepository` must inject `PrismaInventoryReplicaService` only.

Daily report job:
- runs at `11:59 PM`
- runs for every active retail location
- reads completed POS orders for the day
- fetches `base_cost`
- computes sales, taxes, cost, gross profit, shrinkage loss, and net profit
- generates a PDF in `storage/reports/{YYYY-MM-DD}/{location_id}.pdf`
- inserts a row into `pos_db.daily_reports`

---

## Pine Labs payment integration

Pine Labs terminals expose a local HTTP server on the POS Windows machine. The NestJS backend does not call Pine Labs directly for terminal transactions. The Electron POS app talks to the local SDK and then reports the result to NestJS for server-side verification before the order is marked as paid.

### Payment flow

1. `POST /api/v1/payments/initiate`
   - create payment record
   - return `paymentId`
2. Electron app calls the local Pine Labs SDK
3. Customer taps / swipes
4. `POST /api/v1/payments/:id/confirm`
   - receives `terminalResponse`
   - NestJS verifies the transaction with Pine Labs server-side
5. If verification succeeds, the order becomes paid

**Warning:** never trust the Electron client alone.

### Mock mode

If `PINELABS_MOCK_MODE=true`, `PaymentsService` skips the terminal call and auto-approves after a 2-second delay for development testing.

---

## Redis usage

Use separate key prefixes. Never mix purposes.

1. **POS cart state**
   - key: `cart:{sessionId}`
   - TTL: 4 hours
   - value: JSON cart payload
   - written to `pos_db.orders` only on checkout confirmation

2. **Stock reservation**
   - key: `stock_reserve:{skuVariantId}:{locationId}`
   - TTL: 30 minutes
   - value: reserved quantity as a string
   - released on checkout or expiration

3. **JWT refresh token blacklist**
   - key: `blacklist:refresh:{sha256HashOfToken}`
   - TTL: remaining refresh token validity
   - value: `"1"`

4. **BullMQ queues**
   - `price-increment`
   - `daily-report`
   - `low-stock-check`
   - `payment-timeout`

---

## Document number generation

Generated by the application, not the database.

Format:

```text
{PREFIX}-{YYYY}-{5-digit-zero-padded-sequence}
```

Examples:
- `PO-2024-00123`
- `GRN-2024-00089`
- `TRF-2024-00045`
- `ADJ-2024-00012`
- `PRN-2024-00008`

**Warning:** generate document numbers inside the same transaction as the document insert. Doing it earlier creates a race condition.

---

## Audit log

Sensitive actions must write to `inventory_db.audit_logs` via `AuditService`.

Must log:
- any price change
- role assignment or change
- user creation or deactivation
- stock adjustment approval and application
- purchase order approval
- stock transfer approval
- GRN confirmation
- discount rule create/update/deactivate
- tax rule changes
- any amendment to a confirmed document

Use screaming-snake-case action names, and store before/after snapshots.

---

## App bootstrap

In `main.ts`:
- set global prefix to `api/v1`
- use `ValidationPipe` with `whitelist`, `forbidNonWhitelisted`, and `transform`
- disable implicit conversion
- register `cookieParser()`
- enable CORS with credentials
- listen on the configured port

---

## TypeScript strict config

Keep strict mode on:

```json
{
  "compilerOptions": {
    "strict": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "noImplicitAny": true,
    "noImplicitReturns": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true
  }
}
```

**Warning:** with `noUncheckedIndexedAccess`, array access returns `T | undefined`. Always null-check before using array results.

---

## Docker compose infrastructure

Services:
- `mariadb-primary`
- `mariadb-replica`
- `redis`
- `nestjs-api`
- `nginx`

Also included:
- `primary.cnf`
- `replica.cnf`
- `nginx.conf`

---

## Module ownership summary

| Module | Owns tables | May call |
|---|---|---|
| auth | `auth_db.users`, `roles`, `permissions` | - |
| users | `auth_db.users` | audit |
| roles | `auth_db.roles`, `permissions` | audit |
| locations | `locations` | audit |
| suppliers | `suppliers` | audit |
| customers | `customers` | audit |
| categories | `categories` | - |
| tax | `tax_rules` | audit |
| products | `products`, `sku_variants` | audit |
| pricing | `product_prices`, `price_history`, `price_increment_rules` | audit |
| inventory | `stock`, `low_stock_thresholds`, `low_stock_alerts`, `ledger_entries` | audit |
| purchase-orders | `purchase_orders`, `purchase_order_items`, `goods_received_notes`, `grn_items` | inventory, audit |
| stock-transfers | `stock_transfers`, `stock_transfer_items` | inventory, audit |
| stock-adjustments | `stock_adjustments`, `stock_adjustment_items` | inventory, audit |
| purchase-returns | `purchase_returns`, `purchase_return_items` | inventory, audit |
| ledger | `ledger_entries` (read only, replica) | - |
| discounts | `discount_rules` | audit |
| payments | `pos_db.payments` | audit |
| reports | reads all tables (replica only) | - |
| price-scheduler | reads `price_increment_rules` | pricing |
| admin | `audit_logs` | all read |

---

## Non-negotiable reminders

- Keep strict TypeScript on.
- Keep Prisma in repositories.
- Keep stock mutations inside `InventoryService`.
- Keep the ledger append-only.
- Keep all money as `Decimal`.
- Keep all payment verification server-side.
- Keep all warnings intact in implementation.

