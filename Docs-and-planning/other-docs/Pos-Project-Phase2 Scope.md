

# 🧾 Retail POS System (Phase 2 – Web-Based Production System)

## 1. Overview

This document outlines the scope for **Phase 2** of the system: a **web-based Retail Point-of-Sale (POS) platform**.

This phase builds upon the validated workflows from Phase 1 and transitions into a **production-oriented system** with real-time data updates and integrated payment processing.

**Phase 1 (The Inventory System) needs to be completed first for this product to be usable**

> 📌 This phase will be implemented entirely as a **web application**.  
> Desktop/offline-based solutions are **not included in this phase**.

---

## 2. Core Objectives

- Develop a **web-based POS interface** for retail billing
    
- Ensure **accurate inventory updates** with each transaction
    
- Integrate **online and physical payment systems**
    
- Provide **billing and reporting capabilities**
    
- Establish a scalable backend foundation
    

---

## 3. Included Features (Phase 2)

### 3.1 Web-Based POS Interface

- Browser-based billing interface
    
- Product search (by name / SKU)
    
- Manual product selection or entry
    
- Add-to-cart system with quantity controls
    
- Automatic price calculation
    

> ⚠️ Barcode scanning and QR-based workflows are **not supported in this phase**.  
> Products must be selected via search or manual entry.

---

### 3.2 Inventory Management

- Inventory updated immediately upon successful billing
    
- Centralized database as the source of truth
    
- Stock validation during transaction
    

---

### 3.3 Billing & Invoice Generation

- Generate invoices including:
    
    - Itemized list
        
    - Quantity and price
        
    - Applicable taxes
        
    - Total amount
        
    - Timestamp and unique bill ID
        
- Printable and downloadable invoice support
    

---

### 3.4 Payment Integration

#### Physical Payment Machine

- Integration with **Pine Labs** terminals for Upi payments
    
- ~~Card payment handling via external device~~
    

#### Supported Modes

- UPI  (via Pinelabs)
    
- ~~Card (via Pine Labs terminal)~~
    
- Cash
    

---

### 3.5 Transaction & Ledger System

- Store all transactions in centralized database
    
- Maintain records of:
    
    - Items sold
        
    - Prices at time of sale
        
    - Payment method
        
    - Tax applied
        
- Ensure consistency and traceability
    

---

### 3.6 Reporting & Analytics

#### Daily Reports (EOD)

- Total sales (including tax breakdown)
    
- Total tax collected
    
- Number of transactions
    
- Items sold
    
- Profit estimation (based on cost vs selling price)
    

#### Dashboard Insights

- Sales overview
    
- Product performance
    
- Inventory status
    

---

### 3.7 Role-Based Access Control

- Admin:
    
    - Full system access
        
    - Pricing and cost visibility
        
- Staff:
    
    - Limited access
        
    - Only selling price visibility

> Note: this is only on the pos portal, the central inventory on the warehouse will have different roles.

---

## 4. System Architecture

### Frontend

- **Next.js**
    
- Optimized web interface for retail usage
    

### Backend

- **NestJS**
    
- RESTful APIs for POS, inventory, and payments
    

### Database

- **MariaDB**
    
- Centralized cloud database
    

---

## 5. Key Design Principles

- **Centralized Data Management:**  
    All operations interact directly with the central database
    
- **Accuracy in Transactions:**  
    Each sale immediately reflects in inventory and reporting
    
- **Scalable Architecture:**  
    Designed to support increasing usage and future modules
    

---

## 6. Assumptions

- Stable internet connectivity at retail locations
    
- Users are trained to search/select products manually
    
- Payment devices (Pine Labs terminals) are available and configured
    

---

## 7. Excluded from Phase 2 (Future Enhancements)

- ❌ Desktop/offline POS application
    
- ❌ Mobile applications
    
- ❌ Barcode scanning / QR code scanning
    
- ❌ Advanced promotions and discount engine
    
- ❌ Customer relationship management (CRM)
    
- ❌ Multi-store inventory distribution
    

---

## 8. Deliverables

- Functional web-based POS system
    
- Integrated payment flows (Pine Labs)
    
- Real-time inventory updates
    
- Billing and reporting modules
    
- Deployment-ready backend and frontend
    

---

## 9. Timeline (Estimated)

- Development Duration: **3–4 weeks**
    

---

## 10. Summary

Phase 2 focuses on delivering a minimum **web-based retail POS system** with integrated payments, accurate inventory handling, and structured reporting. 
This is not the full system, as the desktop app will work much faster, offline-first, and will create a much more durable system. This is a minimum product, the proper pos system will work on a separate database, fast checkouts in terminals and resilient in network failures or system crash. 

It establishes the foundation for a scalable and extensible retail platform, with additional capabilities planned for future phases.

---
