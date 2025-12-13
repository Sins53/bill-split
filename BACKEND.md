# Backend Documentation (TypeScript)

## Overview
The backend is built with Node.js, Express, and TypeScript, connecting to a PostgreSQL database. It handles authentication, bill management, and debt simplification algorithms.

## Key Modules

### 1. Authentication (`authController.ts`, `middleware/auth.ts`)
- Uses **JWT (JSON Web Tokens)** for stateless authentication.
- `verifyToken` middleware protects private routes.
- `verifyAdmin` and `verifySuperAdmin` ensure role-based access control (RBAC).

### 2. Bill Management (`billController.ts`)
- **Create Bill**:
  - Handles multipart/form-data for image uploads using `multer`.
  - Transactional integrity: Uses `BEGIN/COMMIT/ROLLBACK` to ensure Bills, BillSplits, and BillImages are created atomically.
  - **Validation**: Enforces that standard 'Users' can only assign themselves as the payer.
- **Get Bills**: Returns a list of bills with joined split details and images.

### 3. Dashboard & Debt Logic (`dashboardController.ts`)
- **Net Balance**: Calculates `(Total Paid + Settlements Paid) - (Total Consumed + Settlements Received)` for the logged-in user.
- **Group Summary (Debt Simplification)**:
  - **Algorithm**:
    1. Calculate net balances for *every* user in the system.
    2. Separate users into `debtors` (negative balance) and `creditors` (positive balance).
    3. Use a greedy approach: Match the largest debtor with the largest creditor (or simply iterate) to generate a minimal set of transactions.
  - This ensures that if A owes B, and B owes C, the system suggests A pays C directly if mathematically equivalent.

### 4. Settlements (`settlementController.ts`)
- Records a direct payment between users.
- These records are treated as "payments made" (increasing balance) for the payer and "payments received" (decreasing balance) for the payee in the net calculation.

## Database Schema

- **users**: Stores username, password_hash, role.
- **bills**: Main expense record (amount, description, payer).
- **bill_splits**: Junction table linking Bills to Users with `amount_owed`.
- **bill_images**: Stores paths to uploaded receipts.
- **settlements**: Records direct P2P payments.

## API Endpoints

- **POST** `/api/auth/login`: Authenticate user.
- **POST** `/api/users`: Create user (Super Admin only).
- **GET** `/api/users`: List users.
- **POST** `/api/bills`: Create a bill (supports file upload).
- **GET** `/api/bills`: List recent bills.
- **GET** `/api/dashboard`: Get user's net balance.
- **GET** `/api/dashboard/summary`: Get simplified debt graph.
- **POST** `/api/settle`: Record a settlement.
