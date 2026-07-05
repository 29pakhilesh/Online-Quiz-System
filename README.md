# Online Quiz System

<p align="center">
  <b>Modern role-based quiz platform</b><br/>
  Admin • Instructor • Student • Anti-cheat • Live ranking • PDF reports
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Backend-Express-111827?style=for-the-badge&logo=express" />
  <img src="https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/Auth-JWT%20%2B%20bcrypt-16a34a?style=for-the-badge" />
</p>

<p align="center">
  <b>Live Demo:</b> <a href="https://online-quiz-system-l94i.onrender.com">https://online-quiz-system-l94i.onrender.com</a>
</p>

---

## Why This Project

This app provides a complete online assessment workflow:
- Admin securely manages instructor accounts
- Instructors build, schedule, open/close, and evaluate quizzes
- Students attempt timed quizzes with anti-cheat options
- Detailed result analytics + marksheet PDFs + ranking checks

---

## Feature Highlights

### Admin
- Create/delete instructor accounts with password confirmation
- View quizzes + audit trail logs

### Instructor
- Create advanced quizzes with:
  - unique quiz ID
  - duration timer
  - marks visibility toggle
  - anti-tab-switch toggle
  - attempt limits (fixed/unlimited)
  - AI-assisted description generation
- Quizzes are created **closed by default**
- Open immediately or schedule opening with timer
- Close quiz to hide it from student dashboard
- View student results in dashboard (no PDF required)

### Student
- Attempt available quizzes
- Open-time countdown display (`Quiz opens in ...`)
- Auto-submit on time over
- Optional anti-cheat warnings + forced submit
- Dedicated result page with full option analysis
- PDF marksheet download
- Quiz ranking lookup from login page

---

## Quick Start (One Command Setup)

### 1) Prerequisites
- Node.js 18+
- PostgreSQL 16+ **or** a [Neon](https://neon.tech) `DATABASE_URL`

### 2) Setup

```bash
npm install
cp .env.example .env
# Paste your Neon DATABASE_URL into .env
```

### 3) Run app

```bash
make dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000`

---

## Makefile Commands

```bash
make help
make bootstrap   # install deps + create .env
make deps
make env
make backend
make frontend
make dev
make clean
```

---

## Environment Variables

Configured in `.env`:

```env
DATABASE_URL=postgresql://user:password@host/neondb?sslmode=require
JWT_SECRET=your-secret
```

> Use `.env.example` as template. For local Docker: `docker compose up --build`

---

## Default Admin Login

- Email: `admin@quiz.com`
- Password: `admin123`

---

## Tech Stack

- **Frontend:** React, Vite, React Router
- **Backend:** Express, Helmet, Rate Limiting
- **Database:** PostgreSQL (`pg`) — Neon for cloud
- **Auth/Security:** JWT, bcrypt
- **PDF:** jsPDF + autoTable

---

## Project Structure

Layered layout (adapters → domain → repositories → infrastructure):

```
server/
  index.js                          # Bootstrap entry point
  app.js                            # Express app factory
  config/
    env.config.js
  infrastructure/
    auth/
      jwt.provider.js
      password.provider.js
    database/
      database.connection.js
      schema.initializer.js
  repositories/
    user.repository.js
    quiz.repository.js
    question.repository.js
    attempt.repository.js
    attempt-answer.repository.js
    audit-log.repository.js
  domain/
    services/
      auth.service.js
      admin.service.js
      instructor.service.js
      student.service.js
      report.service.js
      quiz-scoring.service.js
      audit.service.js
    validators/
      email.validator.js
      quiz-payload.validator.js
  adapters/
    http/
      controllers/
      middlewares/
      routes/
      utils/

src/
  app/App.jsx                       # Root shell + routing
  api/api.client.js                 # HTTP client
  components/common/                # Shared UI
  components/auth/                  # Route guards
  pages/admin|instructor|student/   # Role dashboards
  utils/                            # Email, PDF helpers
  constants/                        # Storage keys
```

---

## Project Scripts

```bash
npm run dev       # frontend only
npm run server    # backend only
npm run dev:full  # both frontend + backend
npm run lint
```

---

## Notes

- Backend schema auto-initializes on startup.
- Set `DATABASE_URL` in `.env` (Neon connection string for cloud).
- Keep `.env` private (already ignored in `.gitignore`).

---

## Deployment

Production is verified locally (`npm run build` + API at `/api/health`). Uses **Neon PostgreSQL** + **Render** free web tier.

### Step 0 — You push to GitHub (your account only)

---

### Step 1 — Create Neon database

1. Go to **[neon.tech](https://neon.tech)** → sign up (free, no card)
2. **New Project** → name it `online-quiz-system`
3. Copy the **connection string** (`postgresql://...?sslmode=require`)

---

### Step 2 — Deploy on Render

1. **[dashboard.render.com](https://dashboard.render.com)** → **New +** → **Blueprint**
2. Connect repo → Apply `render.yaml`
3. When prompted, paste **`DATABASE_URL`** (Neon connection string)
4. **Settings** → confirm **Build Command:** `npm ci --include=dev && npm run build`
5. **Networking** → **Generate Domain**

---

### Step 3 — Verify

- **Live app:** [https://online-quiz-system-l94i.onrender.com](https://online-quiz-system-l94i.onrender.com)
- `https://online-quiz-system-l94i.onrender.com/api/health` → `{"ok":true}`
- Login: `admin@quiz.com` / `admin123` → change password after first login

**Note:** Render free tier sleeps when idle; Neon free tier may pause after ~5 min idle.

---

### Docker (local / VPS)

```bash
cp .env.example .env
# Set JWT_SECRET and DATABASE_URL (or use docker-compose defaults for local Postgres)

docker compose up --build -d
```

Open **http://localhost:4000**

---

### Production checklist

| Item | Action |
|------|--------|
| JWT secret | Set `JWT_SECRET` in environment |
| Admin password | Change after first deploy |
| Database | Use Neon `DATABASE_URL` with `sslmode=require` |
| HTTPS | Use Render SSL or nginx/Caddy |
| Backups | Use Neon backups / export snapshots |
