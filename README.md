# LessTaxi — Mini HR & Attendance Management System

A full-stack **Mini HR & Attendance Management System** built for the LessTaxi Software Engineer Trainee technical assignment. It enables administrators to manage employee accounts and review monthly attendance reports while allowing employees to securely record their working hours across multiple daily sessions.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Design](#database-design)
- [Security & Validation Highlights](#security--validation-highlights)
- [Getting Started (Local Setup)](#getting-started-local-setup)
- [Environment Variables](#environment-variables)
- [Sample Test Credentials](#sample-test-credentials)
- [API Reference](#api-reference)
- [Running Automated Tests](#running-automated-tests)
- [Deployment (Vercel + Render)](#deployment-vercel--render)

---

## Features

### 1. Authentication & Role-Based Access Control
- Secure email/password login for **Administrators** and **Employees** using **JWT** and **bcrypt** password hashing (12 salt rounds).
- **Admin-only account creation**: Public self-registration is disabled; only an administrator can create employee accounts and generate a secure temporary password.
- **Mandatory first-login password change**: Newly created employees are redirected to `/change-password` on first login and are **blocked at both the UI and API levels** (`403 PASSWORD_CHANGE_REQUIRED`) until they replace their temporary password.
- **Instant session revocation**: Each user has a `tokenVersion` checked on every request. Logging out, changing passwords, resetting passwords, or deactivating an employee immediately invalidates prior JWTs.
- Protected frontend routes and backend endpoints enforced strictly by role (`admin` vs `employee`).

### 2. Employee Management (Admin)
- **Add** new employee accounts with auto-generated `EMP-XXX` IDs (or custom IDs) and cryptographically random temporary passwords with one-click copy.
- **View** employee directory with live search (by name, employee ID, or email), status filter (`All` / `Active` / `Inactive`), and department filter.
- **Profile view** displaying Employee ID, Full Name, Email, Phone Number, Department, Designation, account status, password status, and current-month attendance summary.
- **Edit** employee records with full server-side validation.
- **Deactivate / Reactivate** employee accounts (deactivation revokes active tokens, blocks login, and cleanly closes any open attendance session).
- **Reset Temporary Password** action to issue a fresh temporary password when needed.

### 3. Attendance Tracking (Employee)
- **Check In / Check Out** with timestamps recorded strictly on the backend server (`new Date()`).
- **Multiple work sessions per day** (e.g., morning shift + afternoon/evening shift).
- **Strict invalid-action prevention** enforced in both backend logic and a MongoDB partial unique index:
  - Cannot check in again while already checked in (`409 ALREADY_CHECKED_IN`).
  - Cannot check out without an active check-in session (`409 NOT_CHECKED_IN`).
- Live active session timer, today's activity table, and monthly-filterable attendance history.
- Strict data isolation: employees can only view and manage their own attendance.

### 4. Monthly Attendance Report & Dashboard (Admin)
- **Admin Overview Dashboard** with live KPI summary cards (Total Employees, Active Staff, Currently Checked In, Today's Sessions & Completed Hours).
- **Monthly Attendance Report**: select any employee and any month (`YYYY-MM`) to inspect daily work sessions, total hours worked per day, and total monthly working hours.
- **CSV Export** for downloading any employee's monthly attendance report.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js, Express 5, TypeScript, Zod (validation), Helmet, CORS, Express Rate Limit |
| **Database** | MongoDB Atlas + Mongoose 8 |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`) + `bcryptjs` |
| **Testing** | Vitest + Supertest + `mongodb-memory-server` |
| **Hosting** | Vercel (Frontend) + Render (Backend) |

---

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/          # Environment loader & MongoDB connection
│   │   ├── controllers/     # Auth, Employee, Attendance, and Report handlers
│   │   ├── middleware/      # JWT auth, password-change guard, RBAC, Zod validation, error handler
│   │   ├── models/          # Mongoose schemas (User, AttendanceSession)
│   │   ├── routes/          # Express REST API routers
│   │   ├── seed/            # Seed script for initial Admin & sample data
│   │   ├── utils/           # Password hashing/generator, JWT helpers, server date/duration utils
│   │   ├── validators/      # Zod schemas for request body and query validation
│   │   ├── app.ts           # Express application factory
│   │   └── server.ts        # HTTP server entry point
│   ├── tests/
│   │   └── api.test.ts      # End-to-end REST API integration test suite
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── login/                 # Login page
│   │   │   ├── change-password/       # Forced first-login & voluntary password change
│   │   │   ├── admin/                 # Admin dashboard, employees directory/profile, monthly reports
│   │   │   └── employee/              # Employee check-in/out & attendance history
│   │   ├── components/                # AppShell, RoleGuard, EmployeeFormModal
│   │   ├── context/                   # AuthContext provider
│   │   ├── lib/                       # Typed API client & formatting/CSV utilities
│   │   └── types/                     # TypeScript domain interfaces
│   ├── .env.example
│   └── package.json
├── render.yaml              # Render deployment blueprint for backend
└── README.md
```

---

## Database Design

### `users` Collection (`User` model)
- `employeeId` (String, unique, uppercase — e.g. `ADM-001`, `EMP-001`)
- `fullName`, `email` (unique, lowercase), `phone`, `department`, `designation`
- `role` (`'admin' | 'employee'`)
- `passwordHash` (String, `select: false` so it is never serialized in JSON)
- `mustChangePassword` (Boolean — `true` for newly created employees until first password change)
- `isActive` (Boolean, indexed)
- `tokenVersion` (Number — incremented on logout, password change, reset, or deactivation)
- `lastLoginAt`, `passwordChangedAt`, `deactivatedAt`, `createdBy`, `createdAt`, `updatedAt`

### `attendancesessions` Collection (`AttendanceSession` model)
- `employee` (`ObjectId` ref `User`, indexed)
- `workDate` (String `YYYY-MM-DD`, computed on the server using `APP_TIMEZONE`)
- `checkInAt` (Date — server timestamp)
- `checkOutAt` (Date | `null` — server timestamp)
- `durationSeconds` (Number — computed on checkout)
- `status` (`'OPEN' | 'CLOSED'`)
- **Indexes**:
  - Compound index `{ employee: 1, workDate: -1, checkInAt: 1 }` for fast daily/monthly lookups.
  - Partial unique index `{ employee: 1 }` with `{ unique: true, partialFilterExpression: { status: 'OPEN' } }` guaranteeing at the database level that an employee cannot hold two open check-ins concurrently.

---

## Security & Validation Highlights

- Passwords are never stored in plain text (`bcryptjs`, 12 salt rounds) and `passwordHash` is excluded by default at the Mongoose schema level.
- All request bodies and query parameters are validated on the server with **Zod**, returning structured `400 VALIDATION_ERROR` responses.
- Brute-force protection via `express-rate-limit` on `/api/auth/login` and HTTP security headers via `helmet`.
- Server-side `requirePasswordChanged` middleware prevents bypassing the first-login password change UI via direct API calls.
- Attendance timestamps are always generated on the backend; any client-supplied timestamp is ignored.

---

## Getting Started (Local Setup)

### Prerequisites
- **Node.js 20+** and **npm 10+**
- A **MongoDB Atlas** cluster (or local MongoDB instance)

### 1. Clone & Install Dependencies

```bash
git clone <your-repository-url>
cd "Employee management system"

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment Variables

Copy the example files and fill in your values (never commit `.env` or `.env.local` files):

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env.local
```

### 3. Seed Sample Data (MongoDB Atlas / Local MongoDB)

```bash
cd backend
npm run seed
```

### 4. Run Backend & Frontend

In terminal 1 (Backend — `http://localhost:5000`):
```bash
cd backend
npm run dev
```

> **Quick zero-config demo mode (optional):** If you want to test locally without configuring MongoDB Atlas first, run `npm run dev:memory` in `backend/`. It starts a local in-memory MongoDB server and seeds the sample Admin and Employees automatically.

In terminal 2 (Frontend — `http://localhost:3000`):
```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Express server port (default: `5000`) |
| `NODE_ENV` | No | `development` or `production` |
| `MONGODB_URI` | Yes* | MongoDB Atlas connection string (*not required only when `USE_MEMORY_DB=true` in local dev) |
| `USE_MEMORY_DB` | No | Set `true` only for local zero-config in-memory MongoDB testing (default: `false`) |
| `JWT_SECRET` | Yes | Strong random secret (32+ characters) used to sign JWTs |
| `JWT_EXPIRES_IN` | No | JWT expiration window (default: `8h`) |
| `CORS_ORIGIN` | Yes | Allowed frontend origin(s), comma-separated (e.g. `http://localhost:3000` or your Vercel URL) |
| `APP_TIMEZONE` | No | IANA timezone used to group sessions by calendar day (default: `Asia/Colombo`) |
| `SEED_ADMIN_EMAIL` | No | Initial admin email used by `npm run seed` |
| `SEED_ADMIN_PASSWORD` | No | Initial admin password used by `npm run seed` |
| `SEED_ADMIN_NAME` | No | Initial admin display name |

### Frontend (`frontend/.env.local`)

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Yes | Base URL of the backend REST API (e.g. `http://localhost:5000/api`) |

---

## Sample Test Credentials

After running `npm run seed` (or `npm run dev:memory`), the following **test-only** accounts are available:

| Role | Email | Password | Notes |
|---|---|---|---|
| **Admin** | `admin@lesstaxi.com` | `Admin@123` | Full access to dashboard, employee CRUD, and monthly reports |
| **Employee (Active)** | `nimali.perera@lesstaxi.com` | `Employee@123` | Has sample multi-session attendance history; ready to check in/out |
| **Employee (First Login)** | `kasun.silva@lesstaxi.com` | `TempPass@123` | Demonstrates mandatory temporary password change on first login |
| **Employee (Deactivated)** | `tharindu.j@lesstaxi.com` | `Employee@123` | Demonstrates deactivated account login block (`403`) |

---

## API Reference

All endpoints are prefixed with `/api`. Protected routes expect `Authorization: Bearer <token>`.

### Authentication
- `POST /api/auth/login` — Authenticate admin or employee; returns JWT and user profile.
- `GET /api/auth/me` — Return currently authenticated user profile.
- `POST /api/auth/change-password` — Replace temporary or current password; issues fresh JWT and revokes old tokens.
- `POST /api/auth/logout` — Revokes active JWT (`tokenVersion` increment).

### Employee Management (Admin Only)
- `GET /api/employees?search=&status=&department=` — List & search employees.
- `POST /api/employees` — Create employee account and generate temporary password.
- `GET /api/employees/:id` — View employee profile and current-month attendance summary.
- `PUT /api/employees/:id` — Update employee record.
- `PATCH /api/employees/:id/deactivate` — Deactivate employee & revoke active sessions.
- `PATCH /api/employees/:id/activate` — Reactivate employee account.
- `POST /api/employees/:id/reset-password` — Regenerate temporary password & force change on next login.

### Attendance (Employee Only)
- `POST /api/attendance/check-in` — Start a work session (server timestamp; blocks if already checked in).
- `POST /api/attendance/check-out` — End active work session & compute duration (blocks if not checked in).
- `GET /api/attendance/today` — Get today's sessions, active session, and current-month summary.
- `GET /api/attendance/history?month=YYYY-MM` — Get grouped daily attendance history.

### Reports & Dashboard (Admin Only)
- `GET /api/reports/dashboard` — Live workforce summary metrics & today's check-ins.
- `GET /api/reports/attendance?employeeId=<id>&month=YYYY-MM` — Daily sessions, daily totals, and monthly total hours for the selected employee.

---

## Running Automated Tests

The backend includes a full integration test suite (Vitest + Supertest + in-memory MongoDB) covering authentication, forced password change, RBAC isolation, employee CRUD, deactivation, multi-session attendance rules, and monthly reports:

```bash
cd backend
npm test
```

Type-check and build both apps:
```bash
cd backend && npm run typecheck && npm run build
cd ../frontend && npm run typecheck && npm run build
```

---

## Deployment (Vercel + Render)

1. **Database (MongoDB Atlas)**: Create a free cluster, whitelist `0.0.0.0/0` (or Render IPs), and copy the `MONGODB_URI`.
2. **Backend (Render)**:
   - Connect your GitHub repository using the included `render.yaml` (Root Directory: `backend`, Build: `npm install && npm run build`, Start: `npm start`).
   - Configure `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN` (set to your Vercel frontend URL), and `APP_TIMEZONE`.
   - Run `npm run seed` once via Render Shell (or locally against Atlas) to create the initial Admin user.
3. **Frontend (Vercel)**:
   - Import the GitHub repository in Vercel and set **Root Directory** to `frontend`.
   - Set environment variable `NEXT_PUBLIC_API_URL` to `https://<your-render-service>.onrender.com/api`.
   - Deploy!
