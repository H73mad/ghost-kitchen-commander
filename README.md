# Ghost Kitchen Commander

A full-stack portfolio project for graduate placement applications.

## Why this project is CV-strong

- Realtime kitchen operations board with status transitions
- Production-style backend with typed validation and Prisma schema
- Shared types package across frontend/backend
- Dockerized local dependencies (Postgres + Redis)
- CI pipeline with typecheck and build

## Stack

- Frontend: Next.js 15, React 19, Tailwind CSS
- Backend: Express, Socket.IO, Prisma, Zod
- Data: PostgreSQL, Redis
- Tooling: TypeScript, npm workspaces, GitHub Actions

## Quick start

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start infrastructure:

   ```bash
   docker compose up -d
   ```

3. Copy env files:

   ```bash
   copy .env.example apps\\api\\.env
   copy apps\\web\\.env.example apps\\web\\.env.local
   ```

4. Run Prisma generate + migrate:

   ```bash
   npm run prisma:generate --workspace apps/api
   npm run prisma:migrate --workspace apps/api
   ```

5. Start apps:

   ```bash
   npm run dev
   ```

- Web: http://localhost:3000
- API: http://localhost:4000/health

## Next high-impact additions

- Authentication + role-based access (owner/chef/runner)
- Background jobs for reminder notifications
- Metrics dashboard (on-time %, avg prep time, delay risk)
- Automated tests (API integration + UI smoke)
