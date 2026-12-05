# Deploying ReUseHub

Three parts must be online: **database (MySQL)**, **backend (Spring Boot)**, **frontend (static files)**.
Do them in this order, because each needs the address of the previous one.

> Free hosting plans change often. Check each provider's current limits before you rely on them.
> As of December 2026: Render free web services sleep after 15 idle minutes and take about a minute to wake;
> Aiven **no longer offers new free MySQL** (cheapest MySQL there is about $5/month); TiDB Cloud Starter has a
> free MySQL-compatible tier.

## 0. Before anything: put the project on GitHub
```bash
cd ReUseHub-v2
git init
git add .
git commit -m "ReUseHub v2"
# create an empty repo on github.com, then:
git remote add origin https://github.com/<you>/reusehub.git
git branch -M main
git push -u origin main
```
`.gitignore` already excludes `node_modules`, `target` and `.env`. **Never commit passwords.**

## Option 1 – Demo on your laptop (best for the viva, zero risk)
`docker compose up --build`, open http://localhost:3000. Works offline, no sleeping server, demo data included.
To show it to someone else on the internet temporarily, run a tunnel such as `ngrok http 3000`
(and set `CORS_ORIGINS` / `VITE_API_URL` to the tunnel addresses, see step 3 below).

## Option 2 – Free cloud deployment

### Step 1 · Database
You need a MySQL-compatible database reachable from the internet.

**TiDB Cloud Starter (free tier, MySQL-compatible)**
1. Create an account and a *Starter* cluster.
2. In the SQL editor run: `CREATE DATABASE reusehub;`
3. Click **Connect**, choose a Java / JDBC connection and copy host, port, username and password.
4. Build your `DB_URL` like this (TiDB requires TLS):
   `jdbc:mysql://<host>:4000/reusehub?sslMode=VERIFY_IDENTITY&serverTimezone=UTC`
   Username looks like `abc123.root`.

*I could not test this build against TiDB from my sandbox.* TiDB is MySQL-compatible, not MySQL itself, so watch the
first start-up log for schema errors. If anything fails, a paid managed MySQL (about $5/month at Aiven, or similar)
is the safe fallback, and the app needs no code change.

### Step 2 · Backend on Render (Docker)
1. render.com → **New → Web Service** → connect your GitHub repo.
2. **Root directory:** `backend` · **Runtime:** Docker · **Instance type:** Free.
3. **Health check path:** `/actuator/health`
4. **Environment variables:**

| Key | Value |
|---|---|
| `DB_URL` | from step 1 |
| `DB_USERNAME` / `DB_PASSWORD` | from step 1 |
| `JWT_SECRET` | any random string of 40+ characters (e.g. from a password generator) |
| `CORS_ORIGINS` | leave a placeholder for now, fill in after step 3 |
| `SEED_DEMO` | `true` for the first deploy if you want sample data, then remove |

5. Deploy. The first build takes several minutes; the first start on a free instance can take 1–2 minutes.
6. Test: open `https://<your-service>.onrender.com/actuator/health` → should show `{"status":"UP"}`
   and `https://<your-service>.onrender.com/api/items` → JSON.

Free instances have 512 MB RAM. The Dockerfile already limits Java memory for this.
If the log shows `OutOfMemoryError`, upgrade the instance or lower `DB_POOL_SIZE` to `5`.

### Step 3 · Frontend
**Render Static Site** (or Vercel / Netlify, same idea):
- Root directory: `frontend` · Build command: `npm install && npm run build` · Publish directory: `dist`
- Environment variable: `VITE_API_URL` = `https://<your-service>.onrender.com` (no trailing slash, no `/api`)
- SPA routing: Render static sites need a *rewrite* rule `/*` → `/index.html` (Settings → Redirects/Rewrites).
  `vercel.json` and `public/_redirects` (Netlify) are already included for those hosts.

`VITE_API_URL` is baked in at **build time**: if you change it, redeploy the frontend.

### Step 4 · Connect them
Go back to the backend service and set `CORS_ORIGINS` to your frontend address, e.g.
`https://reusehub.onrender.com` (several allowed, separated by commas). Redeploy the backend.
If the browser console says "blocked by CORS policy", this value is wrong (check `https`, no trailing slash).

### Step 5 · Smoke test (2 minutes)
1. Open the frontend URL → listings load (first load may take a minute while the backend wakes).
2. Register → list an item with a photo → it appears in the marketplace with a thumbnail.
3. Log in as a second user (another browser/incognito) → request the item → first user gets a 🔔 notification → accept → chat.

### Keeping the free backend awake (optional)
Free Render services sleep. A free uptime monitor (e.g. UptimeRobot) pinging `/actuator/health` every 10–14 minutes avoids most cold starts.
Do this only for your demo period. Check that it fits the provider's usage limits.

## Production checklist (if real people will use it)
- [ ] Strong random `JWT_SECRET`, different from local
- [ ] `SEED_DEMO` unset; delete demo accounts
- [ ] `DDL_AUTO=validate` (or use Flyway migrations) once the schema exists
- [ ] HTTPS only (hosts above provide it)
- [ ] Database backups
- [ ] E-mail verification + password reset
- [ ] Move pictures to object storage (S3 / Cloudinary) if you expect many listings

## Troubleshooting
| Symptom | Likely cause / fix |
|---|---|
| Frontend shows "Cannot reach the server" | wrong `VITE_API_URL`, backend asleep/crashed (check Render logs), or CORS |
| Backend exits with `WeakKeyException` | `JWT_SECRET` shorter than 32 characters |
| `Access denied for user` / `Communications link failure` | wrong DB credentials, host, port, or missing `sslMode` for TLS-only databases |
| `Unknown database 'reusehub'` | run `CREATE DATABASE reusehub;` |
| Page refresh gives 404 on the frontend host | add the SPA rewrite rule (Step 3) |
| Images missing after moving DB | pictures live in table `item_images`: export/import it too |
| Lombok errors in the IDE | enable annotation processing / install the Lombok plugin |
