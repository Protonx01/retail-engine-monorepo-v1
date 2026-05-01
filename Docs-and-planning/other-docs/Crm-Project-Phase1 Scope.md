
# Inventory Management System (Phase 1 – MVP Demo Scope)

## 1. Overview

This document outlines the scope for a **Phase 1 Minimum Viable Product (MVP)** of a multi-channel inventory management system.

The objective of this phase is to:

- Demonstrate core inventory workflows
    
- Validate business logic and operational feasibility
    
- Provide a working prototype for stakeholder evaluation
    

> ⚠️ This MVP is intended as a **demo system**, not a production-ready solution.  
> The final scalable system (including POS and advanced features) will be developed in subsequent phases.

---

## 2. Core Objectives

- Establish a **centralized inventory tracking system**
    
- Support **multi-channel pricing logic**
    
- Demonstrate **unit-level stock tracking**
    
- Provide **basic operational visibility via dashboard and reports**
    
- Enable **product-id-based tracking (basic implementation)**
    

---

## 3. Included Features (Phase 1 MVP)

### 3.1 Product & SKU Management

- Create and manage products
    
- Assign unique SKU codes
    
- Define packaging variations (e.g., box sizes)
    
- Store base cost and pricing metadata
    

---

### 3.2 Multi-Channel Pricing Configuration

- Define pricing per channel:
    
    - Wholesale
        
    - Retail
        
    - Online
        
- Admin-controlled margin configuration
    
- Role-based visibility:
    
    - Only final selling price visible to non-admin users
        

---

### 3.3 Inventory Tracking (Core Module)

- Track inventory at **unit level**
    
- Support **packaging-based conversions**
    
    - Example: Box of 20 → 20 units added to stock
        
- Maintain a **central stock ledger**
    
    - Stock In (purchases / intake)
        
    - Stock Out (manual deduction / adjustments)
        

> Note: Logic will be simplified for demo purposes but will reflect real-world workflow.

---

### 3.4 Barcode & Label Handling (Basic)

- Accept existing barcode / QR inputs
    
- Generate internal codes for unlabelled items
    
- Support manual entry fallback
    

> Note: Label printing and scanning workflows may be partially simulated.

---

### 3.5 Ledger System (Simplified)

- Record all stock movements with:
    
    - Timestamp
        
    - Quantity
        
    - Type (In / Out)
        
- Provide basic traceability of inventory changes
    

> Note: This is not a full audit-grade double-entry system in this phase.

---

### 3.6 Admin Dashboard

- Overview of:
    
    - Total stock levels
        
    - Product-wise inventory
        
    - Channel-based pricing visibility
        
- Simple UI for managing:
    
    - Products
        
    - Inventory updates
        
    - Pricing
        

---

### 3.7 Daily Reporting (EOD)

- Summary of:
    
    - Stock movement per day
        
    - Inventory balance
        
- Basic insights for operational review
    

> Note: Financial accuracy and advanced analytics will be part of later phases.

---

### 3.8 Role-Based Access Control (Basic)

- Admin role:
    
    - Full system access
        
- Staff role:
    
    - Limited visibility (no cost/margin access)
        

---

## 4. Excluded from MVP (Future Phases)

The following features are intentionally **out of scope** for this phase:

- ❌ Point-of-Sale (POS) system
    
- ❌ Billing and checkout workflows
    
- ❌ Customer management (CRM)
    
- ❌ Promotions and discount engine
    
- ❌ Product expiry tracking
    
- ❌ Mobile applications
    
- ❌ Advanced reporting and analytics
    
- ❌ High-scale performance optimization
    

---

## 5. Technical Stack

Proposed stack for MVP:

- **Backend:** Nest.js
    
- **Database:** MariaDB
    
- **Frontend:** Next.js
    

---

## 6. Assumptions

- Initial dataset will be limited (approx. 30–50 products)
    
- Daily transactions are simulated or minimal during demo phase
    
- Hardware integrations (barcode scanners, printers) may be mocked or partially implemented
    

---

## 7. Limitations (Important)

- This MVP prioritizes **speed and demonstration value** over scalability
    
- Some edge cases and validations may be simplified
    
- System is **not intended for long-term production use in current form, but we will work on top of this to create the full inventory backend**
    

---

## 8. Future Roadmap (Post-MVP)

Upon successful validation, the full system will include:

- Dedicated POS system (separate module/backend)
    
- Robust inventory engine with audit-grade accuracy
    
- CRM and customer insights
    
- Promotions and discount engine
    
- Expiry and batch tracking
    
- Mobile applications
    
- Scalable architecture for high transaction volumes
    

---

## 9. Deliverables

- Functional web-based inventory system (demo-ready)
    
- Admin dashboard interface
    
- Sample data setup
    
- Basic documentation for usage
    

---

## 10. Timeline (Estimated)

- Development Duration: **2–3 weeks**
    

---

## 11. Summary

This Phase 1 MVP is designed to:

- Quickly validate the proposed system
    
- Demonstrate key inventory workflows
    
- Provide a foundation for the full-scale product
    

It serves as a **strategic stepping stone** toward building a complete, production-grade multi-channel POS and inventory ecosystem.

Once this is validated, we will have a base for the final product. We can carry conversations, and planning based on what we will have created at that point

---