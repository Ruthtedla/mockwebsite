# Maleda Dairy Management System

Complete platform for Maleda Dairy — public website with online ordering, plus an internal ops tool for employees and owners.

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, TypeScript, Tailwind CSS, Vite, Recharts |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL |
| Auth | JWT + Role-Based Access Control (Owner / Employee) |

## Features

### Public Website (no login)
- **Home** — branded landing page with Maleda story
- **Online Shop** — browse products, cart, place orders (creates sales in ops system)
- **About & Contact** — company info, phone, email, WhatsApp

### Operations Portal (`/app` — staff login)
- **Owner Dashboard** — today's & monthly KPIs, profit, charts, low stock alerts
- **Farmer Management** — milk collection, automatic balances, payments, statements
- **Customer & Sales** — orders, partial payments, outstanding balances
- **Inventory** — auto-updated on milk purchase & sales, no negative stock
- **Expenses** — dynamic categories including salaries
- **Packaging Costs** — monthly entry, auto cost-per-milk-unit
- **Returned Milk** — fasting season tracking
- **Damaged Products** — loss value auto-calculated
- **Reports** — daily view, weekly Excel, monthly PDF
- **Dark / Light mode**
- **Multi-branch ready** schema (single branch active)

## Quick Start

### 1. Start PostgreSQL

```bash
docker compose up -d
```

### 2. Install & setup

```bash
npm install
npm run setup:check   # starts Docker, migrates, seeds (or use npm run setup if DB is already up)
```

### 3. Run

```bash
npm run dev
```

- Public site: http://localhost:5173
- Staff portal: http://localhost:5173/login → `/app`
- API: http://localhost:4000

## Demo Accounts

Password: `password123`

| Email | Role |
|-------|------|
| owner@maleda.et | Owner (full access) |
| employee@maleda.et | Employee (forms only) |

## Project Structure

```
├── client/          React SPA
│   └── src/
│       ├── pages/       All module screens
│       ├── components/  UI + layout
│       └── api/         API client
├── server/          Express API
│   └── src/
│       ├── routes/      REST endpoints
│       ├── services/    Business calculations
│       ├── middleware/  JWT + RBAC + audit
│       └── db/          Schema + migrations + seed
└── docker-compose.yml
```

## API Endpoints

| Module | Base Path |
|--------|-----------|
| Auth | `/api/auth` |
| Dashboard | `/api/dashboard` |
| Farmers | `/api/farmers` |
| Products | `/api/products` |
| Inventory | `/api/inventory` |
| Customers | `/api/customers` |
| Sales | `/api/sales` |
| Expenses | `/api/expenses` |
| Packaging | `/api/packaging` |
| Damaged | `/api/damaged` |
| Returned Milk | `/api/returned-milk` |
| Employees | `/api/employees` |
| Users | `/api/users` |
| Reports | `/api/reports` |

## Automatic Calculations

- **Farmer balance** = total milk owed − payments
- **Customer balance** = total purchases − payments
- **Milk stock** = liters ÷ 0.5 (500ml units) on collection
- **Packaging per unit** = (plastic + yogurt cups) ÷ milk units produced
- **Net profit** = revenue − (milk purchases + expenses + packaging + damage losses)
- **Damage loss** = quantity × selling price

## Production

**Option A — local:**
```bash
npm start   # builds + serves on http://localhost:4000
```

**Option B — Docker (app + database):**
```bash
docker compose up -d postgres
npm run setup
docker compose up -d --build app   # http://localhost:4000
```

Set `JWT_SECRET` and `DATABASE_URL` in production `.env`.
