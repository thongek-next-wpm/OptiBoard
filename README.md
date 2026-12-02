# OptiBoard

Executive Dashboard & KPI Tracking System.

## Backend (`backend/`)

Node.js (JavaScript ESM) + Express + PostgreSQL.

### Quick Start

1. Copy environment file and set your PostgreSQL connection string:
   ```bash
   cd backend
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run PostgreSQL schema & sample seed data:
   ```bash
   npm run db:seed
   ```
4. Start development server:
   ```bash
   npm run dev
   ```

### Main API Endpoints

- `GET /health` — Health check
- `POST /api/auth/login` — Login and get JWT
- `GET /api/auth/me` — Current user profile
- `POST /api/admin/users` — Create user (Admin only)
- `GET /api/departments` / `POST /api/departments` — Organization hierarchy
- `GET /api/kpis` / `POST /api/kpis` — KPI definitions
- `PUT /api/kpis/:id/target` — Upsert period target
- `POST /api/kpis/:id/actuals` — Record actual measurement
- `GET /api/kpis/:id/history` — Target vs Actual time-series
- `POST /api/kpis/:id/action-plans` — Action plan for off-track KPIs
- `GET /api/dashboard/executive?period=2026-12` — Executive summary & scorecards
