# ♻️ ReUseHub v2 — Give Products a Second Life

A full-stack platform where people **donate, sell or exchange** things they no longer need, and find what they need nearby.
Supports **UN SDG 12 – Responsible Consumption and Production**.

**Stack:** React 19 + Vite · Java 17 + Spring Boot 3.5 (REST, Spring Security, JPA/Hibernate) · MySQL 8 · JWT login

## What's new in v2

| Area | Upgrade |
|---|---|
| **Speed** | Server-side search / filter / sort / pagination · pictures stored separately, resized, thumbnailed and browser-cached · no more "download everything" calls · lazy-loaded pages · skeleton loaders |
| **Security** | JWT login (BCrypt passwords) · every write checks ownership · login brute-force limit · no passwords/IDs trusted from the browser · restricted CORS |
| **Features** | GPS "Near me" search with distance · prices for items on sale · edit listings · favorites saved in your account · request messages · **in-app chat** per request · **notifications** bell · contact e-mail revealed only after acceptance · "mark as handed over" · live impact stats · profile page · dark mode |
| **Deploy** | Dockerfiles, `docker-compose.yml`, env-based config, health endpoint, SPA routing files, demo-data seeder |

Details: [`docs/CHANGES.md`](docs/CHANGES.md) · Deploying: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) · Viva prep: [`docs/VIVA_NOTES.md`](docs/VIVA_NOTES.md)

## Run it on your computer

### Option A – Docker (easiest, one command)
```bash
docker compose up --build
```
Open http://localhost:3000. Demo login: `asha@demo.reusehub.app` / `Demo@1234` (demo data is created automatically).

### Option B – without Docker (Windows PowerShell)
Requirements: Java 17+, Node.js 20.19+ (or 22.12+), MySQL **8** running.

1. **Database** – nothing to do if your MySQL user can create databases (the backend creates `reusehub`). Otherwise run `docs/DATABASE.sql`.
2. **Backend** (new PowerShell window):
```powershell
cd backend
$env:DB_URL="jdbc:mysql://localhost:3306/reusehub?createDatabaseIfNotExist=true&serverTimezone=UTC"   # use port 3307 if that is yours
$env:DB_USERNAME="root"
$env:DB_PASSWORD="YOUR_MYSQL_PASSWORD"
$env:SEED_DEMO="true"      # optional: fills an empty database with demo users and items
.\mvnw.cmd spring-boot:run
```
3. **Frontend** (second window):
```powershell
cd frontend
copy .env.example .env
npm.cmd install
npm.cmd run dev
```
Open http://localhost:5173.

> Using an **IDE** (IntelliJ / VS Code)? The backend uses **Lombok**: enable annotation processing (IntelliJ: *Settings → Build → Compiler → Annotation Processors*; VS Code: install the Lombok extension). Maven itself needs no setup.
> **MySQL 5.7** is too old for the current Hibernate. Use MySQL 8 or the Docker option.

### Upgrading from v1 data?
Point the new backend at the same database. Old pictures are migrated automatically on first start, and `docs/DATABASE.sql` lists one optional `ALTER`. Back up first.

## Configuration (environment variables)

| Variable | Used by | Default | Meaning |
|---|---|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | backend | local MySQL, root, blank | database connection |
| `JWT_SECRET` | backend | dev value | **set a random 32+ char value in production** |
| `CORS_ORIGINS` | backend | `http://localhost:5173` | comma separated frontend URLs (wildcards ok) |
| `SEED_DEMO` | backend | `false` | `true` = add demo data to an *empty* database |
| `PORT` | backend | `8080` | set automatically by most hosts |
| `VITE_API_URL` | frontend (build time) | `http://localhost:8080` | public URL of the backend |

## API overview (all JSON under `/api`)

| Method & path | Auth | Purpose |
|---|---|---|
| `POST /auth/register`, `POST /auth/login` | – | returns `{token, user}` |
| `GET/PUT /auth/me` | ✔ | profile |
| `GET /items?q&category&condition&type&location&sort&lat&lng&radius&page&size` | – | search + pagination |
| `GET /items/{id}`, `GET /items/{id}/image?thumb=true` | – | detail, picture |
| `POST /items`, `PUT /items/{id}`, `PUT /items/{id}/status`, `DELETE /items/{id}`, `GET /items/mine` | ✔ owner | manage listings (multipart for create/edit) |
| `GET/POST/DELETE /favorites…` | ✔ | saved items |
| `POST /requests`, `GET /requests/sent`, `GET /requests/received`, `PUT /requests/{id}/status` | ✔ | request workflow |
| `GET/POST /requests/{id}/messages` | ✔ participants | chat |
| `GET /notifications`, `POST /notifications/read-all` | ✔ | notifications |
| `GET /stats` | – | home page numbers |

## Project structure
```
backend/   Spring Boot (controller → service → repository → entity, DTOs, security config)
frontend/  React app (pages, components, context, lib)
docs/      deployment guide, change log, viva notes, SQL
docker-compose.yml
```

## Known limitations (be honest in the viva)
- Pictures live in MySQL (resized to ≈100–200 KB). For large scale use object storage (S3/Cloudinary).
- Chat and notifications use polling (every 5 s / 30 s), not WebSockets.
- No payment or delivery; users arrange the handover themselves.
- No e-mail verification / password reset yet; no admin dashboard.
- Search uses SQL `LIKE`; for very large catalogs use MySQL FULLTEXT or Elasticsearch.
