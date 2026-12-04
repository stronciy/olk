# AGENTS.md - OLK Project Guide

## Project Overview

Artist portfolio website for Oksana Levchenya built with Next.js 16, React 19, and MariaDB. Features a public gallery, info sections (about, news, contacts, fairs, awards, exhibitions, websites), and an admin CMS.

**Live domain**: Oksana Levchenya Personal Site

## Tech Stack

- **Framework**: Next.js 16.0.7 (App Router, standalone output)
- **React**: 19.2.0
- **Database**: MariaDB 11.4 via mysql2 (NOT Prisma Client - see Database section)
- **ORM**: Prisma schema only for migrations/generation; queries use raw SQL
- **UI**: shadcn/ui (new-york style) + Tailwind CSS v4 + Radix UI
- **Auth**: Custom HMAC-SHA256 session tokens (no JWT/library)
- **Validation**: Zod
- **Deployment**: Docker + CapRover (captain-definition) or PM2 (ecosystem.config.js)

## Critical Architecture Decisions

### Database Access Pattern

**IMPORTANT**: This project does NOT use Prisma Client for queries. Despite having `prisma/schema.prisma` and `@prisma/client` installed, all database operations use raw SQL via `mysql2/promise` connection pool.

```typescript
// lib/db.ts exports a mysql2 pool
import { pool } from "@/lib/db"
const conn = await pool.getConnection()
try {
  const [rows] = await conn.query("SELECT * FROM WorkSection")
  // use rows
} finally {
  conn.release()
}
```

### Auto-Creating Tables Pattern

API routes include `CREATE TABLE IF NOT EXISTS` statements at the start of handlers. This is intentional - the app bootstraps its own schema on first request. Don't remove these.

### Response Helpers

Use `ok()` and `fail()` from `@/lib/api` for consistent API responses:
```typescript
import { ok, fail } from "@/lib/api"
return ok(req, { data }, "Success message")
return fail(req, 400, "VALIDATION_ERROR", "Error message")
```

### Auth System

Admin auth uses HMAC-SHA256 signed cookies (not sessions/JWT):
- Cookie: `admin_session` = `{userId}:{timestamp}.{hmac_signature}`
- 24-hour expiry
- Helper: `requireAdmin(req)` checks cookie validity
- CSRF: `csrf_token` cookie (non-httpOnly) for client-side reads

## Developer Commands

```bash
# Development (auto-creates DB if needed)
npm run dev

# Build (standalone output for Docker)
npm run build

# Production
npm run start

# Lint
npm run lint

# Prisma (schema only - generates client, doesn't run migrations automatically)
npx prisma generate
npx prisma migrate dev

# Seed database (from data/*.json files)
node scripts/seed.js

# Ensure DB exists (runs automatically on dev/start)
node scripts/ensure-db.js
```

## Environment Variables

Required in `.env` (gitignored):
```
DATABASE_URL=mysql://user:pass@host:3306/dbname
# OR individual vars:
MARIADB_USER=olk_usr
MARIADB_PASSWORD=...
MARIADB_DATABASE=olk_db
MARIADB_PORT=3307  # Docker maps 3307->3306

# Admin auth
ADMIN_SECRET=...  # or ADMIN_PASSWORD

# Optional
SITE_VISIBLE=true  # Set false to show "Under Construction" page
MARIADB_SOCKET=/path/to/socket  # Auto-detected on macOS
```

## Docker / Local DB

```bash
# Start MariaDB + phpMyAdmin
docker compose up -d

# MariaDB: localhost:3307
# phpMyAdmin: localhost:9090
```

## Key Directories

```
app/
  api/                  # API routes (raw SQL, Zod validation)
    work/               # Work sections, items, media
    information/        # About, news, contacts, fairs, awards, solo, group, websites
    admin/              # Login, logout, CSRF, password, reset
    health/             # Health check endpoint
  admin/                # Admin UI (server component + client)
  page.tsx              # Main portfolio page (client component)
lib/
  db.ts                 # mysql2 connection pool (socket auto-detection)
  auth.ts               # HMAC session auth
  api.ts                # ok/fail response helpers with security headers
  utils.ts              # cn() for Tailwind class merging
  generated/prisma/     # Generated Prisma client (not used for queries)
prisma/
  schema.prisma         # Schema definition (WorkSection, WorkItem, WorkMedia, WorkTag)
  migrations/           # DB migrations
scripts/
  ensure-db.js          # Creates database if not exists (runs on dev/start)
  seed.js               # Seeds from data/catalog_seed.json + data/seed_dump.json
  export-seed.js        # Export utility
data/
  catalog_seed.json     # Work items catalog
  seed_dump.json        # Info tables dump (news, contacts, fairs, awards, etc.)
components/
  ui/                   # shadcn/ui components
  UnderConstruction.tsx  # Maintenance page
```

## Common Patterns

### API Route Template
```typescript
import { NextResponse } from "next/server"
import { pool } from "@/lib/db"
import { requireAdmin } from "@/lib/auth"
import { z } from "zod"

export const runtime = "nodejs"

export async function GET() {
  const conn = await pool.getConnection()
  try {
    await conn.query("CREATE TABLE IF NOT EXISTS ...")
    const [rows] = await conn.query("SELECT * FROM ...")
    return NextResponse.json({ data: rows })
  } finally {
    conn.release()
  }
}

export async function POST(req: Request) {
  if (!requireAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const body = await req.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  // ... insert logic
}
```

### Client Component Data Fetching
```typescript
useEffect(() => {
  fetch("/api/work/items?section=all")
    .then(res => res.json())
    .then(data => setItems(data.items))
}, [])
```

## Testing & Quality

- No test suite configured
- Lint: `npm run lint` (ESLint v9 flat config, warns on console.log)
- TypeScript: `ignoreBuildErrors: true` in next.config.mjs (builds despite TS errors)
- No pre-commit hooks

## Deployment

### CapRover (Primary)
- `captain-definition` points to `Dockerfile`
- Standalone Next.js output
- PM2 runs on port 3100

### Docker Build
- Multi-stage: deps -> builder -> runner
- Generates Prisma client with dummy DATABASE_URL during build
- Installs mysql2/sharp/bcryptjs separately for standalone mode

## Gotchas

1. **Prisma is schema-only**: Don't use `prisma.workSection.findMany()` - use raw SQL via pool
2. **Socket auto-detection**: `lib/db.ts` checks macOS Homebrew socket paths automatically
3. **Port 3307**: Docker maps MariaDB to 3307 (not default 3306)
4. **Images unoptimized**: `next.config.mjs` sets `images.unoptimized: true`
5. **No RSC for main page**: `app/page.tsx` is `"use client"` - fetches all data client-side
6. **Auto-migration in routes**: API routes create tables if missing - don't remove these CREATE statements
7. **Seed scripts need mysql2**: `scripts/seed.js` and `ensure-db.js` require mysql2 in node_modules (Docker installs it separately)

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
