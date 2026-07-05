# Online Quiz System

<p align="center">
  <b>Modern role-based quiz platform</b><br/>
  Admin • Instructor • Student • Anti-cheat • Live ranking • PDF reports
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Backend-Express-111827?style=for-the-badge&logo=express" />
  <img src="https://img.shields.io/badge/Database-MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white" />
  <img src="https://img.shields.io/badge/Auth-JWT%20%2B%20bcrypt-16a34a?style=for-the-badge" />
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
- MySQL 8+ (and `mysql` CLI)

### 2) Bootstrap everything

```bash
make bootstrap
```

This will:
1. install npm dependencies
2. create/update `.env`
3. create MySQL database + app user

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
make bootstrap
make deps
make env
make mysql
make backend
make frontend
make dev
make clean
```

You can override DB values:

```bash
make bootstrap MYSQL_USER=myuser MYSQL_PASSWORD=mypass MYSQL_DATABASE=mydb
```

---

## Environment Variables

Configured in `.env`:

```env
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=quiz_user
MYSQL_PASSWORD=quiz_pass_123
MYSQL_DATABASE=online_quiz_system
```

> Use `.env.example` as template for new setups.

---

## Default Admin Login

- Email: `admin@quiz.com`
- Password: `admin123`

---

## Tech Stack

- **Frontend:** React, Vite, React Router
- **Backend:** Express, Helmet, Rate Limiting
- **Database:** MySQL (`mysql2/promise`)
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
- If MySQL auth fails, verify credentials in `.env`.
- Keep `.env` private (already ignored in `.gitignore`).

---

## Deployment

Production is verified locally (`npm run build` + API at `/api/health`). Pick one path below.

### Step 0 — You push to GitHub (your account only)

Commit and push when ready. The platform deploys from your repo.

---

### Option A: Railway (recommended — no local Docker needed)

Railway builds the `Dockerfile` in the cloud and provides managed MySQL.

1. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub** → select `Online-Quiz-System`.
2. In the project, click **+ New** → **Database** → **MySQL**.
3. Click your **web service** → **Variables** → add:

| Variable | Value |
|----------|--------|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | long random string (run `openssl rand -hex 32`) |
| `MYSQL_HOST` | `${{MySQL.MYSQLHOST}}` or copy from MySQL service |
| `MYSQL_PORT` | `${{MySQL.MYSQLPORT}}` |
| `MYSQL_USER` | `${{MySQL.MYSQLUSER}}` |
| `MYSQL_PASSWORD` | `${{MySQL.MYSQLPASSWORD}}` |
| `MYSQL_DATABASE` | `${{MySQL.MYSQLDATABASE}}` |

4. **Settings** → **Networking** → **Generate Domain** for a public URL.
5. Open the URL → login with `admin@quiz.com` / `admin123` → **change admin password**.

`railway.toml` is already configured to use the Dockerfile.

---

### Option B: Render (Blueprint)

1. Go to [render.com](https://render.com) → **New** → **Blueprint** → connect your GitHub repo.
2. Render reads `render.yaml` (web service + MySQL + env wiring).
3. After deploy, open the service URL and change the default admin password.

> Note: Render MySQL free tier availability may vary by region/plan.

---

### Option C: Docker on a VPS

```bash
cp .env.example .env
# Set JWT_SECRET, MYSQL_ROOT_PASSWORD, MYSQL_PASSWORD

docker compose up --build -d
```

Open **http://YOUR_SERVER_IP:4000**

---

### Option D: VPS without Docker

```bash
cp .env.example .env
npm ci && npm run build
NODE_ENV=production npm run start:prod
```

Use **pm2** + **nginx/Caddy** for HTTPS.

---

### Production checklist

| Item | Action |
|------|--------|
| JWT secret | Set `JWT_SECRET` in environment |
| Admin password | Change after first deploy |
| MySQL | Use strong passwords; restrict network access |
| HTTPS | Use platform SSL or nginx/Caddy |
| Backups | Back up MySQL regularly |
