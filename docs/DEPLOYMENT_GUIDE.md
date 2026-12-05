# GreenQuote deployment guide (Vercel + Render)

GreenQuote is **one Next.js 15 application** (`greenquote/apps/web`). It serves the pages
and the REST API (`/v1/*` route handlers) from the same codebase. The old separate Express API
(`apps/api`) has been removed, so there is nothing to keep in sync between two servers.

The same commit deploys unchanged to Vercel, Render, or Docker. Pick one of these topologies:

| Topology | Vercel | Render | When to use it |
|---|---|---|---|
| **A. Vercel full-stack** (recommended) | pages + API | — | Simplest. No cold starts for the UI. |
| **B. Render full-stack** | — | pages + API | One always-on Node process, plus a Blueprint (`render.yaml`). |
| **C. Vercel UI + Render API** | pages, proxies `/v1/*` | API | You specifically want the API on Render. |
| **A + B side by side** | full-stack | full-stack | Two independent URLs sharing one MongoDB Atlas database. |

### Why there are no conflicts now

| Earlier problem | Fix |
|---|---|
| `render.yaml` and the guide pointed at a deleted `@greenquote/api` Express service | `render.yaml` builds and starts the Next.js app (`npm ci --include=dev && npm run build`, then `npm run start`). |
| `package-lock.json` out of sync with `package.json` (otplib 13 vs 12, stale `apps/api` entry), so `npm ci` and the build failed | Lockfile regenerated. CI runs the exact `npm ci` that Vercel runs. |
| `auth.cookies.ts` imported `express`, so typecheck and `next build` failed | Rewritten for `NextResponse`. |
| Login never set the session cookie (`result.tokens` was always undefined) | Fixed, and verified by `scripts/smoke-test.mjs`. |
| The frontend called Render cross-origin (`NEXT_PUBLIC_API_URL`), so the `*.onrender.com` cookies were invisible to Vercel middleware and every protected page bounced to login | The browser always calls same-origin `/v1`. For topology C, Vercel **proxies** `/v1/*` to Render (`BACKEND_URL`), so the cookies stay first-party. |
| Lender four-eyes approvals were kept in process memory, which breaks on Vercel (each request can hit a different serverless instance) | Stored in MongoDB (`LenderConfig` collection). |
| Fresh database: no demo users, `/quote/demo-token` returned 404 | With `DEMO_MODE` on, an empty database is seeded automatically on the first request (guarded by a lock so it seeds only once). |
| In production the homeowner OTP could never be entered (no SMS provider, code hidden) | `DEMO_MODE` returns the code and the UI shows it. Set `DEMO_MODE=false` once SMS is integrated. |
| Missing secrets silently fell back to public development values (forgeable JWTs) | In production, a missing `JWT_SECRET`, `JWT_REFRESH_SECRET`, `PII_ENCRYPTION_KEY` or `MONGODB_URI` returns a clear `SERVER_MISCONFIGURED` error. `/health?deep=1` lists which variables are missing (names only). |
| `POST /v1/system/seed` (wipes the DB) was unlocked by any `Authorization: Bearer …` header | Production requires `x-admin-seed-key: $ADMIN_SEED_SECRET`. It is disabled if that variable is unset. |
| Render used `NODE_ENV=production` with `npm install`, which skipped devDependencies (Tailwind, TypeScript), so the build failed | `npm ci --include=dev`. |
| Next.js 14.2.5 had a critical advisory, including a middleware auth bypass | Upgraded to Next.js 15.5.29 and React 19. |

---

## 1. MongoDB Atlas (all topologies)

1. Create a free **M0** cluster. Choose **Mumbai (ap-south-1)** if your users are in India.
2. **Database Access** → add a user with a strong password.
3. **Network Access** → **Allow access from anywhere** (`0.0.0.0/0`). Vercel and Render use dynamic IPs.
4. **Connect → Drivers** → copy the URI and add the database name:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/greenquote?retryWrites=true&w=majority`

Generate the secrets once and keep them in a password manager:

```bash
node -e "for (const k of ['JWT_SECRET','JWT_REFRESH_SECRET','PII_ENCRYPTION_KEY']) console.log(k + '=' + require('crypto').randomBytes(48).toString('hex'))"
```

> Use the **same** `JWT_SECRET` and `PII_ENCRYPTION_KEY` on every deployment that shares one database.
> Otherwise sessions and encrypted PII from one host cannot be read by the other.

## 2. Environment variables

| Variable | Required | Where | Notes |
|---|---|---|---|
| `MONGODB_URI` | yes | wherever the API runs | `MONGO_URI` is also accepted. |
| `JWT_SECRET` | yes | wherever the API runs | At least 32 characters. |
| `JWT_REFRESH_SECRET` | yes | wherever the API runs | At least 32 characters. |
| `PII_ENCRYPTION_KEY` | yes | wherever the API runs | AES-256-GCM key material for PAN, income and date of birth. |
| `DEMO_MODE` | no (default `true`) | wherever the API runs | Shows demo OTP codes and auto-seeds an empty database. |
| `ADMIN_SEED_SECRET` | no | wherever the API runs | Enables a production re-seed. **The re-seed wipes data.** |
| `BACKEND_URL` | topology C only | **Vercel only** | For example `https://greenquote.onrender.com`. Read at build time, so redeploy after changing it. |

**Delete** any old `NEXT_PUBLIC_API_URL`, `CORS_ORIGIN` or `MONGO_URI` → Express variables from existing
Vercel and Render projects. They are no longer used.

## 3. Topology A: Vercel full-stack (recommended)

1. Vercel → **Add New → Project** → import `MohitMulik/GreenQuote`.
2. **Root Directory:** `greenquote/apps/web`. Keep **"Include files outside the root directory"** enabled (the default).
   Framework, install and build commands come from `greenquote/apps/web/vercel.json`:
   - install: `cd ../.. && npm ci` (installs the npm workspace: `shared`, `ui`, `web`)
   - build: `npm run build` (builds `@greenquote/shared`, then `next build`)
3. Add the required variables from section 2 for **Production** and **Preview**. Do **not** set `BACKEND_URL`.
4. Deploy, then open `https://<project>.vercel.app/health?deep=1`. Expect `"database": {"status":"connected"}`.

## 4. Topology B: Render full-stack (Blueprint)

1. Render → **New → Blueprint** → select the repository. Render reads `render.yaml`:
   - `rootDir: greenquote`, Node 22, build `npm ci --include=dev && npm run build`, start `npm run start`
   - `JWT_SECRET`, `JWT_REFRESH_SECRET` and `PII_ENCRYPTION_KEY` are generated for you.
2. Paste `MONGODB_URI` when prompted. `ADMIN_SEED_SECRET` is optional.
3. Apply. The health check is `/health` (instant, does not touch MongoDB).
4. Open `https://<service>.onrender.com/health?deep=1`.

Free Render instances sleep after 15 minutes idle. The first request afterwards takes about 30–60 s.

**Manual setup without the Blueprint:** Web Service → Root Directory `greenquote` → Build Command
`npm ci --include=dev && npm run build` → Start Command `npm run start` → Health Check Path `/health`.
Add the variables from section 2 and `NODE_VERSION=22`. Do not set `PORT`; Render injects it and `next start` uses it.

## 5. Topology C: Vercel UI + Render API

1. Deploy Render as in section 4 (it holds `MONGODB_URI` and the secrets).
2. Deploy Vercel as in section 3, but set only **`BACKEND_URL=https://<service>.onrender.com`**.
   The secrets are optional on Vercel in this mode, because Vercel serves no API.
3. `next.config.mjs` rewrites `/v1/*` to Render **before** the local route handlers. The browser only ever
   talks to `*.vercel.app`, so there is no CORS, and the auth cookies are first-party for middleware.
4. Check `https://<project>.vercel.app/v1/health?deep=1`. The response comes from Render
   (`"platform": "render"`).

## 6. Verify a deployment

```bash
cd greenquote
npm run test:smoke -- https://<your-deployment-url>
```

This runs about 40 API checks: health, login and cookies, middleware refresh, validation, the full homeowner
journey (OTP, prequalification, e-sign, cancellation), four-eyes lender approval across two officers,
and the seed-endpoint guard.
**It creates demo records in the target database.** Point it at a demo database, not real customer data.

Demo accounts (password `Password123!`): `sanjay@apexhvac.com` (installer owner), `rahul@apexhvac.com`
(advisor), `ayesha@greenquote.io` and `vikram@greenquote.io` (operations, for four-eyes approval).
Homeowner demo: `/quote/demo-token`. In demo mode the OTP code is shown on screen.

## 7. Re-seed the demo data in production (optional)

```bash
curl -X POST https://<host>/v1/system/seed -H "x-admin-seed-key: $ADMIN_SEED_SECRET"
```

This **wipes** users, quotes, offers and audit logs and restores the demo dataset.

## 8. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `SERVER_MISCONFIGURED … JWT_SECRET is not set` | Add the variable in the dashboard and redeploy. |
| `DATABASE_UNAVAILABLE` / `/health?deep=1` shows a database error | Wrong `MONGODB_URI`, wrong password, or Atlas Network Access is missing `0.0.0.0/0`. |
| Signed in, but protected pages redirect to login | An old `NEXT_PUBLIC_API_URL` is still set on Vercel. Delete it. For topology C, set `BACKEND_URL` instead. |
| Vercel build: `npm ci` lockfile error | Commit `greenquote/package-lock.json` after any dependency change (`npm install` inside `greenquote/`). |
| Render build: `Cannot find module 'tailwindcss'` | The build command must be `npm ci --include=dev && npm run build`. |
| First request on Render takes about 50 s | The free plan sleeps. Use a paid instance or topology A. |

## 9. Local and Docker

```bash
cd greenquote
cp ../.env.example apps/web/.env.local   # then edit
npm ci
npm run dev                              # http://localhost:3000 (seeds an empty DB on first request)

# Production-like stack with MongoDB, from the repository root:
docker compose up -d --build             # http://localhost:3000
```
