# AGRISENSE — AI-Powered Smart Agriculture Assistant

**AGRISENSE** is a complete, responsive full-stack agriculture platform built for Indian farmers — unified on **one Vercel deployment** (`React + Vite + Tailwind CSS + Vercel Serverless /api/*`) backed by **Supabase** (`PostgreSQL 17 + Auth + Storage + Row Level Security`).

---

## Architecture (Single Full-Stack Deployment)

```text
GitHub (jawaharj292-bot/AGRISENSE)
        │
        ▼
Vercel (Project: agrisense · Root Directory: frontend)
├── Frontend SPA (React 19, Vite 6, Tailwind CSS 4, Recharts, Lucide)
└── Serverless API Routes (/api/* — server-side secrets only!)
    ├── GET  /api/health          → Integration status check
    ├── GET  /api/weather         → Live Open-Meteo weather + 7-day forecast + alerts (no key needed)
    ├── POST /api/disease-detect  → Real ML inference proxy (awaits DISEASE_MODEL_API_URL)
    ├── GET  /api/market-prices   → Agmarknet / data.gov.in proxy (awaits MARKET_DATA_API_KEY)
    └── POST /api/assistant       → English & Tamil AI assistant (awaits GEMINI_API_KEY or OPENAI_API_KEY)
        │
        ▼
Supabase (Project: AGRISENSE · PostgreSQL 17)
├── 13 Tables with Row Level Security (RLS) on every table
├── Auth (farmer, expert, admin roles with privilege-escalation protection)
└── Storage (private bucket `disease-scans`, 5 MB limit, per-user folders)
```

---

## Modules & Pages (15)

| Route | Module | Access |
| --- | --- | --- |
| `/` | Landing page (live DB stats) | Public |
| `/login` | Sign In (Supabase Auth) | Public |
| `/register` | Registration (defaults securely to `farmer`) | Public |
| `/dashboard` | Farmer Dashboard (KPIs, weather summary, moisture chart, alerts) | Authenticated |
| `/farms` | Farm Management (CRUD + GPS geolocation) | Authenticated |
| `/crops` | Crop Cycles Management (growth stages + history) | Authenticated |
| `/disease-detection` | Leaf Upload (private Storage) + real ML hook + Expert review | Authenticated |
| `/weather` | Live Weather Intelligence (Open-Meteo + 7-day chart + advisories) | Authenticated |
| `/irrigation` | Smart Irrigation (Simulated vs ESP32 sensors + telemetry chart) | Authenticated |
| `/market-prices` | Market Price Intelligence (Agmarknet hook + honest source labels) | Authenticated |
| `/assistant` | AI Farming Assistant (English & தமிழ்) | Authenticated |
| `/notifications` | Notifications & Alerts | Authenticated |
| `/expert` | Expert Review Queue (signed leaf images + review verdicts) | `expert` / `admin` |
| `/admin` | Admin Panel (users/roles, crops, diseases, market prices) | `admin` |
| `/profile` | User Profile & Preferred Language (`en` / `ta`) | Authenticated |

---

## Environment Variables (Vercel Project Settings)

### Required Public Config (Vercel type: `Config`)
| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable key (`sb_publishable_...`) |

### Optional Server-Side Secrets (Vercel type: `Secret` — NEVER use `VITE_` prefix)
| Variable | Enables |
| --- | --- |
| `GEMINI_API_KEY` *(or `OPENAI_API_KEY`)* | English & Tamil AI Assistant (`/api/assistant`) |
| `DISEASE_MODEL_API_URL` / `DISEASE_MODEL_API_KEY` | Real crop disease ML classification (`/api/disease-detect`) |
| `MARKET_DATA_API_KEY` | Live Indian mandi prices from `data.gov.in` Agmarknet (`/api/market-prices`) |

*(Weather via Open-Meteo works live out-of-the-box with zero API keys required!)*

---

## Local Development

```powershell
cd frontend
Copy-Item .env.example .env.local
# Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

*(To test `/api/*` serverless functions locally too, run `npx vercel dev` inside `frontend/`.)*
