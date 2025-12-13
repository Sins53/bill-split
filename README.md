# Group Budget Tracker

A full-stack web application for tracking shared expenses, supporting role-based permissions (Super Admin, Admin, User), complex bill splitting, and debt settlement.

## Tech Stack

- **Frontend**: React (Vite), TypeScript, Tailwind CSS v4, Lucide React
- **Backend**: Node.js, Express, TypeScript, PostgreSQL
- **Security**: JWT Auth, BCrypt, Helmet, Rate Limiting

## Prerequisites

- Node.js (v16 or higher)
- PostgreSQL (v13 or higher)

## Setup Instructions

### 1. Database Setup

#### Windows & Pop!_OS (Linux)
1.  **Install PostgreSQL**:
    - **Windows**: Download the installer from [postgresql.org](https://www.postgresql.org/download/windows/) and run it. Remember the password you set for the `postgres` user.
    - **Pop!_OS**:
        ```bash
        sudo apt update
        sudo apt install postgresql postgresql-contrib
        sudo systemctl start postgresql
        sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'yourpassword';"
        ```
2.  **Create Database**:
    Open a terminal (or pgAdmin) and run:
    ```bash
    createdb -U postgres bill_tracker
    ```
    (Enter the password when prompted).

3.  **Configure Environment**:
    Create a `.env` file in the `server/` directory:
    ```env
    PORT=5000
    DB_USER=postgres
    DB_HOST=localhost
    DB_NAME=bill_tracker
    DB_PASSWORD=yourpassword
    DB_PORT=5432
    JWT_SECRET=supersecretkey_change_this
    ```

4.  **Initialize Tables**:
    Run the setup script using `psql` or a database tool.

    *From the root directory:*
    ```bash
    psql -U postgres -d bill_tracker -f server/setup.sql
    ```

5.  **Seed Super Admin**:
    Run the seed script to create the initial admin user.
    ```bash
    cd server
    # Must build first or run with ts-node
    npx ts-node src/seed.ts # (You might need to convert seed.js to TS first, see Step 5 notes)
    ```
    *(Note: I need to ensure seed.js is converted or usable)*.

### 2. Project Installation

1.  **Install Dependencies**:
    From the root directory:
    ```bash
    cd server && npm install
    cd ../client && npm install
    ```

### 3. Running the Application

You can run both client and server simultaneously from the root directory:

```bash
# In the root directory
npm run dev
```

Alternatively:
- **Server**: `cd server && npm run dev` (Runs on http://localhost:5000)
- **Client**: `cd client && npm run dev` (Runs on http://localhost:5173)

### 4. Production Build

```bash
cd server
npm run build
npm start

cd client
npm run build
# Serve the client/dist folder using nginx or serve
```

## Features
- **Dark Mode**: Fully supported with a toggle.
- **Role-Based Access**: Granular control over who can create bills for whom.
- **Smart Debt Settlement**: Minimizes the number of transactions needed to settle up.
