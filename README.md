# ChaiForms

A production-style form builder SaaS where creators can build dynamic forms, publish shareable links and collect responses with built-in analytics.

## Links


- **GitHub:** `https://github.com/Rajesh-Kumar71/chaiforms.git` 


## Demo Credentials

Email:    demo@chaiforms.dev
Password: Demo@1234

The demo account has 4 pre-built forms with responses and analytics ready to explore.

## Tech Stack

- **Monorepo** — Turborepo + pnpm workspaces
- **Frontend** — Next.js 15, Tailwind CSS, shadcn/ui, tRPC client, Recharts
- **Backend** — Express, tRPC v11, trpc-to-openapi
- **Database** — PostgreSQL, Drizzle ORM
- **Validation** — Zod (all inputs and outputs)
- **Auth** — JWT (access + refresh tokens), bcryptjs
- **Rate limiting** — express-rate-limit + Redis (falls back to memory)
- **Email** — Resend (console fallback when key is not set)
- **API Docs** — Scalar via OpenAPI spec

## Features

**Core**
- Creator authentication (register, login, refresh tokens)
- Create, edit, publish, unpublish and delete forms
- 10 field types: short text, long text, email, number, single select, multi select, checkbox, rating, date, dropdown
- Drag and drop field reordering
- Required / optional field configuration
- Per-field validation rules (min, max, minLength, maxLength, email format)
- Public and unlisted visibility modes
- Custom form slugs
- Form cloning
- Form expiry date and response limit
- Public form submission without login
- Thank you page after submission
- Respondent email copy on submission

**Analytics**
- Response trend chart (last 30 days)
- Per-field breakdown bar charts for select, rating and checkbox fields
- Dashboard overview with total forms, published count, total responses and top forms

**CSV Export**
- Download all responses for a form as a CSV file

**Explore Page**
- Public forms listed with pagination

**API Documentation**
- Full OpenAPI spec at `/openapi.json`
- Scalar UI at `/docs`

**Infrastructure**
- Rate limiting on public form submission (10 per IP per 15 min via Redis)
- General rate limit (200 per IP per min)
- Email notifications to creator on new response
- Seeded demo data with 4 themed forms

## Project Structure

chaiforms/
├── apps/
│   ├── api/          Express + tRPC backend
│   └── web/          Next.js frontend
└── packages/
├── database/     Drizzle schema, migrations, seed script
├── trpc/         tRPC router, procedures, context
├── services/     FormService, UserService, EmailService
├── logger/       Shared logger
└── eslint-config/ Shared ESLint config

## Setup

### Prerequisites

- Node.js 18+
- pnpm 9+
- PostgreSQL
- Redis (optional, falls back to memory store)

### 1. Clone and install

```bash
git clone https://github.com/Rajesh-Kumar71/chaiforms.git
cd chaiforms
pnpm install
```

### 2. Environment variables

Create a `.env` file in the root:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/chaiforms

# API
PORT=8000
NODE_ENV=development
BASE_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000

# JWT
JWT_SECRET=change-this-in-production
JWT_REFRESH_SECRET=change-this-in-production

# Redis (optional)
REDIS_URL=redis://localhost:6379

# Email via Resend (optional, logs to console if not set)
RESEND_API_KEY=re_your_key_here
FROM_EMAIL=noreply@yourdomain.com

# Frontend (used in email links)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Database setup

```bash
pnpm db:migrate
pnpm db:seed
```

### 4. Run

```bash
pnpm dev
```

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8000`
- API Docs: `http://localhost:8000/docs`

## API Documentation

The API is documented using OpenAPI + Scalar.

- Spec: `GET /openapi.json`
- UI: `GET /docs`

All tRPC procedures are also accessible via REST through trpc-to-openapi.

## Known Limitations

- Payment integration is not active — pricing page is for demo purposes only
- Email sending requires a Resend API key — falls back to console logs without one
- Redis is optional — rate limiting falls back to in-memory store if Redis is unavailable
- No Google OAuth in this version — email/password auth only

