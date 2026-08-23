# AGENTS.md — Agent instructions for this repository

Purpose: provide concise, actionable guidance to AI coding agents so they can be immediately productive in this codebase.

Key links
- Project README: [README.md](README.md)
- High-level project structure: [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)
- Prisma schema & config: [prisma/schema.prisma](prisma/schema.prisma) and [prisma.config.js](prisma.config.js)
- Env example: [.env.example](.env.example)

Quick commands (dev & DB)
- `npm install`
- `npx prisma generate`
- `npx prisma migrate dev --name init` (local dev migrations)
- `npx prisma db seed`
- `npm run dev` (start Next.js dev server)

What agents should know (short)
- Framework: Next.js 16 App Router (Server Components + Server Actions). Keep routing/SSR conventions in mind.
- DB: Prisma v7 (run `npx prisma generate` after schema changes). Migrations are handled with `migrate dev` locally and `migrate deploy` in production.
- Admin protection: `proxy.ts` is used instead of `middleware.ts` (see `src/proxy.ts`). Real authorization checks live in server components under `src/app/admin`.
- Anti-fraud: core logic lives under `src/lib/anti-fraud` (`evaluateOrderRisk`); shadow-banning stores shadow orders separately — do not expose differences to clients.
- Fingerprinting: browser-only logic in `src/lib/fingerprint`.
- Storage fallbacks: image uploads prefer Vercel Blob if `BLOB_READ_WRITE_TOKEN` is set, otherwise `public/uploads/products/` is used (dev only).
- Rate limiter: Upstash Redis is optional; code falls back to in-memory limiter for dev.

Conventions & pitfalls
- RTL Arabic UI by default; avoid changing global direction without testing RTL styling (`src/app/globals.css`).
- Prisma v7 requires explicit `npx prisma generate` — agents must run this after schema edits to avoid build failures.
- Avoid assuming serverless-unsafe patterns (local filesystem uploads are dev-only).

Where to look for common tasks
- Add product or category UI: `src/app/admin/products` and `src/app/admin/categories`.
- Order creation and anti-fraud flow: `src/app/api/orders/route.ts` and `src/lib/anti-fraud`.
- Checkout flow & selects: `src/app/(shop)/checkout/page.tsx`, `src/components/checkout/*`.

Agent behavior guidance
- Link to existing docs instead of copying them (use the links above).
- Keep changes minimal, preserve existing app router patterns and file layout.
- When changing DB schema, include `npx prisma generate` and migration guidance in the PR description.

Next recommended customizations
- Create a small `.github/copilot-instructions.md` that points to this file and highlights deploy secrets to never expose.
- Create a skill for common maintenance tasks (e.g., `db:seed`, `prisma:generate`) so agents can run them programmatically.

If you'd like, I can also create `.github/copilot-instructions.md` with a brief summary and a link to this file.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
