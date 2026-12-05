# GreenQuote India — Embedded Clean Energy POS Lending & PM Surya Ghar Subsidy Infrastructure

> **A production-grade FinTech point-of-sale (POS) lending and subsidy orchestration platform connecting rooftop solar installers, residential homeowners, and institutional green lenders (State Bank of India, Tata Capital, IREDA) with ₹0 dealer fees, verified MNRE ALMM hardware catalogs, and strict RBI Digital Lending compliance.**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-blue.svg)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15.5-black.svg)](https://nextjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20+-green.svg)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%207.0-green.svg)](https://www.mongodb.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8.svg)](https://tailwindcss.com/)
[![Jest](https://img.shields.io/badge/Jest-29.7-red.svg)](https://jestjs.io/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 1. Overview & Core Engineering Highlights

Residential clean energy adoption in India (rooftop solar, hybrid inverters, battery storage) has historically faced major friction: opaque contractor pricing, unverified subsidy promises, high upfront capital expenditure, hidden dealer fees, and complex bank loan applications.

**GreenQuote India** solves this by embedding transparent, multi-lender credit and instant government subsidy netting directly into the installer's quote generation workflow and customer experience.

### Key Engineering Features

- **Integer Minor-Unit Financial Engine (`@greenquote/shared`):** Implements integer arithmetic in minor units (paise) across all loan calculations, completely eliminating IEEE 754 floating-point rounding errors in APR amortization, monthly EMI determination, and payment schedules.
- **₹0 Hidden Dealer Fees & Single-Price Policy:** Real-time parity validation ensuring that financed customer pricing matches cash pricing with zero hidden dealer fee markups.
- **PM Surya Ghar Instant POS Netting:** Upfront automated netting of central Direct Benefit Transfer (DBT) subsidies (₹60,000 to ₹78,000) directly on the customer invoice, eliminating consumer capital lockup.
- **Multi-Bank CIBIL Soft-Pull Integration:** Simultaneous parallel query fan-out across participating lenders (**State Bank of India**, **Tata Capital**, **IREDA**) returning personalized EMI offers in under 60 seconds with **zero impact** on the consumer's CIBIL credit score.
- **MNRE ALMM Hardware Catalog Verification:** Automatic validation of solar modules and inverters against the Ministry of New & Renewable Energy Approved List of Models and Manufacturers (**Waaree Energies**, **Tata Power Solar**, **Adani Solar**, **Havells**).
- **RBI Digital Lending & Key Fact Statement (KFS) Engine:** Generates legally binding Key Fact Statements detailing reducing-balance APR, zero foreclosure penalty, and a mandatory 3-day cooling-off cancellation period prior to execution.
- **Aadhaar OTP Digital E-Sign:** Seamless electronic signature workflow under Section 3A of the Information Technology Act 2000, sealed with SHA-256 tamper-evident integrity hashes.
- **AI-Powered Quote Digitizer & OCR:** Computer vision and multimodal parsing engine converting legacy paper/PDF contractor quotes into structured 3-tier Good / Better / Best digital proposals.
- **Four-Eyes Governance & Audit Logging:** Dual-authorization controls on lender credit policy changes, contractor KYB verification (GSTIN & MNRE Empanelment), and tamper-proof immutable audit logging.

---

## 2. System Architecture

```mermaid
flowchart TD
    subgraph Client ["Client Layer (Next.js 15 App Router, React 19)"]
        UI_HOME["Homeowner Portal /quote/[token]"]
        UI_BUILDER["Installer Quote Builder /contractor/quote/new"]
        UI_PIPELINE["Installer Pipeline /contractor/pipeline"]
        UI_LENDER["Lender Underwriting /lender/dashboard"]
        UI_ADMIN["Admin & Compliance /admin/review-queue"]
    end

    subgraph Gateway ["API Layer (Next.js Route Handlers under /v1, Node.js runtime)"]
        AUTH["Auth & MFA Service"]
        QUOTES["Quote & Pricing Engine (₹)"]
        PREQUAL["Multi-Lender Fan-Out Service"]
        KFS["KFS & E-Sign Engine"]
        DISCOM["Milestone & Settlement Engine"]
        GOV["Dual-Auth Governance"]
    end

    subgraph Core ["Shared Financial Core (@greenquote/shared)"]
        CALC["Actuarial EMI Engine (Integer Paise)"]
        SCHEMAS["Zod Validation & Sanitization"]
    end

    subgraph Data ["Data & Security Layer"]
        DB[("MongoDB Atlas (Mongoose)")]
        VAULT["AES-256-GCM Field-Level PII Encryption"]
    end

    Client --> Gateway
    Gateway --> Core
    Gateway --> DB
    Gateway --> VAULT
```

---

## 3. Monorepo Organization

```
greenquote/
├── apps/
│   ├── web/             # Next.js 15 full-stack app: pages AND the /v1 REST API
│   │   ├── src/app/     # Homeowner quote, installer pipeline, lender dashboard, admin console
│   │   ├── src/app/v1/  # REST API route handlers (auth, quotes, prequal, e-sign, milestones, admin)
│   │   ├── src/server/  # Services, Mongoose models, PII vault, config, demo seed
│   │   ├── src/components/ # Portal shell (responsive nav + mobile tab bar)
│   │   └── vercel.json  # Vercel install/build commands (Root Directory: greenquote/apps/web)
│   └── worker/          # Background worker (Agenda) for async jobs — not required for deployment
├── packages/
│   ├── shared/          # Financial calculator, APR amortization, Zod schemas, types
│   └── ui/              # Shared design tokens and Tailwind component styling
└── docs/                # Architecture specifications, API documentation, and database schemas
```

---

## 4. Indian Regulatory & Compliance Standards

| Standard / Regulation | Regulatory Body | Implementation in GreenQuote |
|---|---|---|
| **RBI Digital Lending Directions (2022/2024)** | Reserve Bank of India | Standardized Key Fact Statement (KFS), reducing balance APR, zero hidden dealer fees, direct milestone payouts |
| **CICRA 2005 (CIBIL Soft Bureau Inquiry)** | RBI / Credit Bureaus | Explicit consumer consent for soft bureau inquiry; zero score impact |
| **RBI Fair Practices Code** | Reserve Bank of India | Transparent fee schedule, adverse action notifications, grievance redressal mechanism |
| **RBI 3-Day Cooling-Off Directive** | Reserve Bank of India | Unconditional right to exit clean energy credit contracts within 3 business days without penalty |
| **Information Technology Act 2000 (Section 3A)** | MeitY | Aadhaar OTP electronic signature with SHA-256 tamper-evident digital seal |
| **DPDP Act 2023 (Data Protection)** | Government of India | AES-256-GCM field-level encryption for PAN, income, and bank credentials |
| **MNRE ALMM Mandate** | Ministry of New & Renewable Energy | Hardware catalog strictly verified against the Approved List of Models and Manufacturers |

---

## 5. Getting Started

### Prerequisites
- **Node.js**: v20.9 or higher (v22 recommended)
- **npm**: v10.0.0 or higher
- **MongoDB**: v7.0 or higher (Local or MongoDB Atlas)

### Installation & Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/MohitMulik/GreenQuote.git
cd GreenQuote/greenquote

# 2. Install dependencies across all monorepo workspaces
npm ci

# 3. Configure environment variables (MongoDB URI + secrets)
cp apps/web/.env.example apps/web/.env.local

# 4. Start the app (pages + /v1 API) on http://localhost:3000
#    An empty database is seeded with demo data on the first request (DEMO_MODE=true).
npm run dev

# Optional: reset the demo data at any time
npm run seed
```

---

## 6. Testing & Quality Assurance

The codebase includes comprehensive unit and integration test suites:

```bash
# Type check all workspaces
npm run typecheck

# Lint
npm run lint

# Unit tests (financial engine, APR solver, parity validation)
npm run test

# Production build (needs no secrets)
npm run build

# API smoke test against any running instance (local, Vercel or Render)
npm run test:smoke -- http://localhost:3000
```

### Demo accounts

Password for all: `Password123!`

| Role | Email |
|---|---|
| Installer owner | `sanjay@apexhvac.com` |
| Sales advisor | `rahul@apexhvac.com` |
| Operations (proposer) | `ayesha@greenquote.io` |
| Operations (approver, four-eyes) | `vikram@greenquote.io` |

Homeowner journey: `/quote/demo-token` (in demo mode the OTP is shown on screen).

---

## Deployment (Vercel and Render)

One Next.js app deploys unchanged to **Vercel** (Root Directory `greenquote/apps/web`) and **Render**
(Blueprint `render.yaml`). It can also run as a Vercel UI that proxies `/v1` to a Render API (`BACKEND_URL`).
See **[docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md)** for the step-by-step setup, environment variables and troubleshooting.


---

## 7. License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
