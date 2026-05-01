# Phase 1: Backend & Database Implementation Plan

This document outlines the step-by-step execution plan for building the Phase 1 MVP of the Inventory Management System backend, adhering strictly to the defined Architecture and Database Schema V1.

**Core Stack:** NestJS, Prisma, MariaDB (Primary + Replica), Redis, BullMQ, Docker
**Language:** TypeScript (strict mode)

---

## Step 1: Project Initialization & Infrastructure

1.  **Initialize NestJS Project:**
    *   Bootstrap the NestJS application in `Phase-1-inventory-mvp/backend-mvp/`.
    *   Set up strict TypeScript configuration (no `any`, no implicit conversions).
2.  **Docker & Environment Setup:**
    *   Setup `docker-compose.yml` with MariaDB, Redis, and BullMQ (if needed via Redis).
    *   Configure `ConfigModule` with Joi validation schema for environment variables.
    *   Create `.env.example` with required keys (DB URLs, Redis, JWT secrets).

---

## Step 2: Database Schemas & Prisma Clients

The system uses two separate logical databases within MariaDB.

1.  **Auth Schema (`prisma/schema-auth.prisma`):**
    *   Models: `User`, `Role`, `Permission`.
    *   Generate `@prisma/auth-client`.
2.  **Inventory Schema (`prisma/schema-inventory.prisma`):**
    *   Models defined in Phase 1: `Location`, `Supplier`, `Customer`, `Category`, `TaxRule`, `Product`, `SkuVariant`, `ProductPrice`, `PriceHistory`, `PriceIncrementRule`, `Stock`, `LowStockThreshold`, `LowStockAlert`, `PurchaseOrder`, `PurchaseOrderItem`, `GoodsReceivedNote`, `GrnItem`, `StockTransfer`, `StockTransferItem`, `StockAdjustment`, `StockAdjustmentItem`, `PurchaseReturn`, `PurchaseReturnItem`, `LedgerEntry`, `DiscountRule`, `AuditLog`.
    *   Ensure all monetary and stock quantities use `Decimal(10,2)` or `Decimal(10,3)`.
    *   Generate `@prisma/inventory-client`.
3.  **Database Module:**
    *   Create a global `DatabaseModule`.
    *   Export `PrismaAuthService`, `PrismaInventoryService`, and `PrismaInventoryReplicaService`.

---

## Step 3: Global Core Utilities

1.  **Authentication & Authorization:**
    *   Implement JWT strategy, `JwtAuthGuard`, and `RolesGuard`.
    *   Create decorators: `@Roles()`, `@CurrentUser()`, `@Public()`.
2.  **Standard API Handling:**
    *   Implement `ResponseInterceptor` for the standard `{ success, data, meta }` shape.
    *   Implement `GlobalExceptionFilter` mapping domain and Prisma exceptions to standard error format.
    *   Implement `BigIntValidationPipe` for handling stringified IDs in routes.
3.  **Audit Service:**
    *   Create a global `AuditService` to log sensitive actions (pricing, roles, adjustments) to `audit_logs`.
4.  **Types & Exceptions:**
    *   Define custom exception classes (e.g., `InsufficientStockException`).
    *   Define types/enums (`Role`, `JwtPayload`).

---

## Step 4: Module Implementation Sequence

All modules follow the strict `Controller -> Service -> Repository` pattern.

### Phase 4.1: Auth, Users, & Foundations
1.  **Roles Module:** Manage access roles (`superadmin`, `admin`, `manager`, `cashier`, `importer`).
2.  **Users Module:** Manage user accounts, linked to roles and optional `locationId`.
3.  **Auth Module:** Implement login, logout, and refresh token flows using Redis for blacklisting.
4.  **Locations Module:** Manage WAREHOUSE and RETAIL locations. Location-based access filtering starts here.
5.  **Suppliers & Customers Modules:** Basic CRUD for suppliers and customers.

### Phase 4.2: Catalog & Tax
1.  **Categories & Tax Modules:** Set up category hierarchies and tax rules.
2.  **Products & SKU Variants Module:**
    *   Implement product and SKU variant creation (`units_per_pack` logic).
    *   *Constraint:* Ensure `base_cost` is stripped for non-admin roles in the service layer.

### Phase 4.2.5: Architectural Alignment & Refactoring
*Crucial: This step must be completed before starting the Pricing or Inventory engines to prevent massive technical debt.*

1.  **Enforce Repository Pattern:**
    Refactor all existing modules to extract Prisma queries from Services into dedicated Repository files, strictly adhering to the `Controller -> Service -> Repository` pattern.
    - **Modules to refactor:** `Roles`, `Users`, `Auth`, `Locations`, `Suppliers`, `Customers`, `Categories`, `TaxRules`, `Products`, `SkuVariants`.
2.  **Soft Validation:**
    Perform "soft tests" (manual API verification via Postman/Curl) for all refactored endpoints to ensure response shapes, error handling, and audit logging remain 100% functional.
3.  **Core Fixes:**
    - Update `main.ts` to include `cookie-parser` and configure CORS (credentials: true).
    - Implement the missing Refresh Token logic in the `Auth` module using Redis.

*Once this cleanup is verified, proceed to feature development.*

### Phase 4.2.6: Hotfix — Post-Refactor Issues
*These issues were identified after the Phase 4.2.5 refactor. They must be resolved before proceeding to the Pricing Engine.*

1.  **Fix `as any` Type Casts (Architecture Rule #1: No `any`):**
    - In `UsersService.create()`, the `usersRepository.create()` call passes an `as any` cast to work around Prisma's `UserCreateInput` type.
    - In `ProductsService.create()`, the `productsRepository.create()` call similarly uses `as any`.
    - Fix: Define proper, explicit typed input interfaces or use Prisma's generated input types directly in the Repository method signatures, so the Service can pass data without unsafe casts.

2.  **Implement Redis Blacklist & `logout` Endpoint (Architecture Rule: Refresh Token Security):**
    - The current `AuthService.refresh()` only verifies the JWT signature and checks if the user exists. It does **not** consult a Redis blacklist, meaning a stolen refresh token cannot be invalidated before expiry.
    - Fix: Integrate `RedisService` into `AuthModule`. On `refresh`, check `blacklist:refresh:{sha256(token)}` before issuing new tokens. On `logout`, hash the token, write it to Redis with a TTL equal to the token's remaining validity, and clear the `httpOnly` cookie.
    - Add the missing `POST /api/v1/auth/logout` endpoint to `AuthController`.

3.  **Clean Up `AuthService` Dependency Inconsistency:**
    - `AuthService` currently injects **both** `UsersService` and `UsersRepository` directly. This bypasses the layered architecture — a Service in one module should never reach into the Repository of another module.
    - Fix: Remove the direct `UsersRepository` injection from `AuthService`. Move all user-related operations (including `updateLastLogin`) into `UsersService` methods, and have `AuthService` call only `UsersService`.

*Verify all three fixes before proceeding to Phase 4.3.*

### Phase 4.3: Pricing Engine
1.  **Pricing Module:**
    *   Manage `product_prices` (location-specific vs. default channel).
    *   Implement price resolution logic.
    *   Log all changes atomically to `product_prices`, `price_history`, and `audit_logs`.
    *   *Constraint:* Ensure `margin_pct` is stripped for non-admin roles.
2.  **Price Scheduler Module (BullMQ):**
    *   Implement scheduled price increments via BullMQ rules.

### Phase 4.3.5: Hotfix — Pricing Engine Issues
*These issues were identified after the Phase 4.3 implementation. They must be resolved before proceeding to the Inventory Engine.*

1.  **[x] Make Price Updates Atomic (Critical):**
    - Currently `PricingService.setPrice()` and `update()` perform three separate calls: update `product_prices`, insert `price_history`, and write `audit_log`. If the server crashes between any two steps, the data becomes inconsistent.
    - Fix: Wrap all three writes inside a single `prisma.$transaction()` call in the Repository layer. Expose a method like `updatePriceAtomically()` that accepts price data, history data, and audit data in one transactional unit.

2.  **[x] Wire Up BullMQ for Price Scheduler (Critical):**
    - The `PriceSchedulerService.executeRule()` exists but is only callable via a manual HTTP trigger. There is no BullMQ queue, processor, or startup registration.
    - Fix:
        - Create a `@Processor('price-increment')` class that calls `executeRule()` when a BullMQ job fires.
        - Add an `onModuleInit()` lifecycle hook that reads all active `price_increment_rules` and registers repeatable jobs using their `cronExpression`.
        - When a rule is deactivated, call `queue.removeRepeatable()` to prevent phantom price increments from continuing after the rule is turned off.

3.  **[x] Use `NoPriceConfiguredException` (Medium):**
    - `PricingService.resolvePrice()` currently throws a generic `NotFoundException`. The architecture doc requires `NoPriceConfiguredException` (already defined in `common/exceptions/domain.exceptions.ts`).
    - Fix: Replace the `NotFoundException` with `NoPriceConfiguredException` in the `resolvePrice()` fallback path.

4.  **[x] Replace `number` with `Decimal` for Monetary DTO Fields (Medium):**
    - `CreatePriceDto.price` is typed as `number`, and `executeRule()` uses `parseFloat()` to convert back from Decimal. This introduces floating-point rounding risk on monetary values.
    - Fix: Accept `price` as a `string` in the DTO and convert to Prisma `Decimal` in the Service/Repository layer. Remove all `parseFloat()` calls on monetary values.

5.  **[x] Calculate `nextRunAt` After Rule Execution (Medium):**
    - `PriceSchedulerService.executeRule()` always passes `null` for `nextRunAt` when updating the rule after execution, making it impossible to monitor when the next run will happen.
    - Fix: Parse the rule's `cronExpression` to calculate the next execution time and pass it to `updateLastRun()`.

*Verify all five fixes before proceeding to Phase 4.4.*

### Phase 4.4: Core Inventory Engine & Ledger
*Crucial: Only InventoryService writes to stock and ledger.*
1.  **[x] Ledger Module:** Read-only access to `ledger_entries` using `PrismaInventoryReplicaService`.
2.  **[x] Inventory Module:**
    *   [x] Implement strict, transaction-bound stock mutation methods (`addStock`, `deductStock`, `transferOut`, `transferIn`, `applyAdjustment`).
    *   [x] Enforce "stock cannot go below zero" check.
    *   [x] Atomically write `ledger_entries` for every stock update.
    *   [x] Monitor `low_stock_thresholds`.

### Phase 4.4.5: Hotfix — Inventory & Ledger Architecture Issues
*These issues were identified after the Phase 4.4 implementation. They must be resolved before proceeding to Phase 4.5 (Workflows).*

1.  **[x] Enforce Location-Based Access Filtering (Critical Security Issue):**
    - `LedgerController` and `InventoryController` currently ignore the `user.locationId` assigned in the JWT, allowing any user to view stock and ledger data for any location.
    - Fix: Inject `@CurrentUser()` into all GET routes in both controllers. Pass the `user.locationId` to the service methods. In the service layer, enforce `where.locationId = user.locationId` for all non-admin users (where `user.locationId` is not null).

2.  **[x] Make Threshold Alerts Atomic (Critical Data Integrity Issue):**
    - The `InventoryService.checkThresholds()` method is currently called *after* the repository's transaction completes. If creating an alert fails, the stock deduction has already been committed, breaking the strict transaction pattern.
    - Fix: Move the threshold check and alert creation logic entirely inside the `prisma.$transaction()` block within `InventoryRepository.mutateStockAtomic()`. It must succeed or fail together with the stock mutation and ledger entry.

*Verify both fixes before proceeding to Phase 4.5.*

### Phase 4.5: Workflows (PO, Transfers, Adjustments)
1.  **[x] Purchase Orders & GRN Module:**
    *   [x] PO creation and confirmation.
    *   [x] GRN creation and confirmation (handles `units_per_pack` to base unit conversion).
2.  **[x] Stock Transfers Module:**
    *   [x] Manage transfers between locations (DRAFT -> APPROVED -> IN_TRANSIT -> COMPLETED).
3.  **[x] Stock Adjustments Module:**
    *   [x] Handle manual adjustments with approval thresholds.

### Phase 4.5.5: Hotfix — Workflow Architecture Issues
*These issues were identified after the Phase 4.5 implementation. They must be resolved before proceeding to Phase 4.6 (Reporting).*

1.  **[x] Missing Audit Logs (Critical Compliance Issue):**
    - `AuditService` is completely missing from PO, Transfers, and Adjustments modules.
    - Fix: Inject `AuditService` and log all sensitive actions: PO approval, GRN confirmation, stock transfer approval, stock adjustment approval, and application.

2.  **[x] Stock Adjustment Approval Flow Bypassed (Critical Logic Issue):**
    - The `stock-adjustments` module skips the `approve` step and ignores the `STOCK_ADJUSTMENT_APPROVAL_THRESHOLD`.
    - Fix: Implement `POST /api/v1/stock-adjustments/:id/approve`. Require `ADMIN`/`SUPER_ADMIN` if `abs(quantity change) > STOCK_ADJUSTMENT_APPROVAL_THRESHOLD`, otherwise allow `MANAGER` self-approval. 

3.  **[x] Incorrect HTTP Verbs for Lifecycle Actions (Routing Violation):**
    - Controllers use `@Patch` instead of `@Post` for lifecycle actions.
    - Fix: Change `@Patch(':id/confirm')`, `@Patch(':id/dispatch')`, `@Patch(':id/apply')`, etc., to use the `@Post` decorator as specified in the routing conventions.

4.  **[x] Missing Location-Based Access Filtering (Critical Security Issue):**
    - The `findAll` endpoints in all three workflow controllers ignore the `user.locationId` assigned in the JWT.
    - Fix: Inject `@CurrentUser('locationId')` in GET routes and enforce location filtering in the database queries.

5.  **[x] Strict TypeScript Violation (`any` cast):**
    - `purchase-orders.service.ts` uses `(item.skuVariant as any).unitsPerPack`.
    - Fix: Properly include the `Product` relation in the repository query to access `unitsPerPack` safely without an `any` cast.

6.  **[x] Document Number Generation Race Condition:**
    - Document numbers are generated using `Date.now()` outside of the transaction.
    - Fix: Move document number generation inside the repository's transaction block to prevent race conditions.

*Verify all six fixes before proceeding to Phase 4.6.*

### Phase 4.6: Reporting & Dashboard
1.  **[x] Reports Module:**
    *   [x] Use `PrismaInventoryReplicaService`.
    *   [x] Implement Daily Report (EOD) via BullMQ cron job.
    *   [x] Endpoints for sales and stock reporting.

### Phase 4.6.5: Hotfix — Reports Security & Strategy
*These issues and decisions were identified after the Phase 4.6 implementation. They must be resolved before proceeding to Step 5 (Seeding & Demo Preparation).*

1.  **[x] Sensitive Financial Data Exposed to Non-Admins (Critical Security Issue):**
    - The `GET /api/v1/reports/stock` endpoint currently returns nested `Product` and `SkuVariant` records exactly as they come from the database, exposing `baseCost` and `marginPct` to any manager.
    - Fix: Inject `@CurrentUser('role')` in `ReportsController.getStockReport`. In `ReportsService`, check the role. If the user is not `ADMIN` or `SUPER_ADMIN`, iterate through the returned stock data and actively delete/strip the `baseCost` and `marginPct` fields before returning the JSON payload to the client.

2.  **[x] Implement HTML-to-PDF Templating (Architecture Decision):**
    - Decision: Implement rich PDF generation immediately using an HTML templating engine (like Handlebars) and a PDF generator (like Puppeteer).
    - Implementation note: Create an HTML template file (e.g., `daily-report.hbs`) to easily manage layout, company logos, and text placement. Update `daily-report.processor.ts` to compile this template with report data and generate a real PDF, saving it to the `storage/reports/` directory.
    - *TODO*: Add comments in the controllers indicating that the Data-Driven JSON API approach (serving raw data for interactive web dashboards) will be implemented in a later phase.

---

## Step 5: Seeding & Demo Preparation

1.  **Database Seeding:**
    *   Populate initial Roles, Users, Locations, Categories, Tax Rules.
    *   Create sample Products, SKU variants, and Prices.
    *   Perform initial stock adjustments to populate inventory for testing.
2.  **Validation:**
    *   Test Role-based access and data stripping (costs/margins).
    *   Test location scoping for stock and reports.
    *   Verify cross-database relationships in NestJS services.

---

## Proceeding with Execution

Once this plan is approved, we will begin executing **Step 1 & Step 2**, setting up the NestJS workspace in `Phase-1-inventory-mvp/backend-mvp/`, configuring the Docker environment, and defining the dual Prisma schemas.
