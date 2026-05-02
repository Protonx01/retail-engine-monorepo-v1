# Retail Engine Monorepo

![Retail Engine Banner](https://img.shields.io/badge/Retail%20Engine-Monorepo-blue?style=for-the-badge&logo=nestjs)
![Version](https://img.shields.io/badge/Version-1.0.0--MVP-green?style=for-the-badge)

A comprehensive, enterprise-grade retail management system designed for high scalability, auditability, and multi-location operations. This monorepo contains the backend services, frontend dashboards, and POS systems that power the Retail Engine.

---

## 🏗️ Project Architecture

The project is structured as a monorepo, separating different phases and services for modularity and scalability.

### Core Structure
- **`Phase-1-inventory-mvp/`**: The core inventory management system.
  - `backend-mvp/`: NestJS backend implementing the inventory engine, pricing scheduler, and ledger.
  - `forntend-dashboard/`: Admin dashboard for managing stock, suppliers, and reporting.
- **`Phase-2-pos-web/`**: The Point of Sale (POS) system.
  - `backend-pos-web/`: Backend service optimized for high-frequency POS transactions.
  - `frontend-pos-web/`: Web-based POS interface for retail staff.
- **`Docs-and-planning/`**: Technical documentation, architectural blueprints, and implementation roadmaps.

---

## 🚀 Key Features

### 📦 Inventory Management
- **Multi-Location Support**: Manage stock across multiple Warehouses and Retail locations.
- **Transactional Ledger**: Every stock mutation is backed by a ledger entry for 100% auditability.
- **Low Stock Alerts**: Automated monitoring and notification system for stock thresholds.

### 💰 Pricing Engine
- **Location-Specific Pricing**: Set different prices for different retail channels or locations.
- **Price Scheduler**: Automated price increments/decrements using BullMQ and Cron expressions.
- **Price History**: Full tracking of price changes over time.

### 🔄 Workflow Management
- **Purchase Orders (PO)**: Complete PO lifecycle from draft to fulfillment.
- **Goods Received Note (GRN)**: Seamless stock intake with automated base-unit conversion.
- **Stock Transfers**: Controlled movement of stock between locations (In-Transit tracking).
- **Stock Adjustments**: Manual adjustments with configurable approval thresholds.

### 🔐 Security & Access Control
- **RBAC**: Role-based access control (Superadmin, Admin, Manager, Cashier, Importer).
- **Location Scoping**: Users are restricted to data within their assigned location.
- **Audit Logging**: Comprehensive logging of all sensitive administrative actions.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | NestJS, TypeScript, Prisma ORM |
| **Databases** | MariaDB (Primary + Replica), Redis |
| **Queuing** | BullMQ |
| **Frontend** | React / Next.js (Dashboard & POS) |
| **Infrastructure** | Docker, Docker Compose |

---

## 🚦 Getting Started

### Prerequisites
- Docker & Docker Compose
- Node.js (v18+)
- npm / yarn

### Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd retail-engine-monorepo-v1
   ```

2. **Environment Setup:**
   Each service has its own `.env.example`. Copy these to `.env` and configure your local variables.
   ```bash
   cp Phase-1-inventory-mvp/backend-mvp/.env.example Phase-1-inventory-mvp/backend-mvp/.env
   ```

3. **Spin up Infrastructure:**
   ```bash
   docker-compose up -d
   ```

4. **Initialize Database:**
   ```bash
   cd Phase-1-inventory-mvp/backend-mvp
   npx prisma migrate dev
   npm run seed
   ```

5. **Run Development Server:**
   ```bash
   npm run start:dev
   ```

---

## 📖 Documentation

For detailed technical specifications, refer to the following documents in the `Docs-and-planning` directory:

- [Phase 1 Implementation Plan](Docs-and-planning/phase-1-backend-plan.md)
- [Backend Architecture](Docs-and-planning/other-docs/Backend-Architechture.md)
- [Database Schema V1](Docs-and-planning/other-docs/Database-Schema-V1.md)
- [POS Phase 2 Scope](Docs-and-planning/other-docs/Pos-Project-Phase2%20Scope.md)
- [CRM Phase 1 Scope](Docs-and-planning/other-docs/Crm-Project-Phase1%20Scope.md)

---

## ⚖️ License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
