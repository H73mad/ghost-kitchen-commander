# Ghost Kitchen Commander — CV Project Summary

## One-line pitch
Built a production-style full-stack operations platform for a multi-brand ghost kitchen with realtime order orchestration, typed APIs, and deployment-ready architecture.

## Stack
- Frontend: Next.js 15, React 19, TypeScript, Tailwind CSS
- Backend: Node.js, Express, Prisma ORM, Zod validation, Socket.IO
- Data & Infra: PostgreSQL, Redis, Docker Compose
- Engineering: npm workspaces monorepo, shared type package, GitHub Actions CI

## What I built
- Designed and implemented a monorepo architecture with isolated `apps/api`, `apps/web`, and shared contracts in `packages/shared`.
- Built API endpoints for creating, listing, and progressing orders through kitchen statuses.
- Modeled domain entities with Prisma (`Order`, `KitchenEvent`, `User`, `OrderStatus`) and integrated migrations.
- Implemented realtime updates via Socket.IO events (`order.created`, `order.status.updated`) to keep dashboard state synchronized.
- Delivered a professional kitchen dashboard with queue columns, ticket actions, menu/cuisine folders, service integrations, and ops messaging.
- Added exportable operational snapshots and local persistence for high-velocity demo workflows.

## Portfolio impact bullets
- Engineered a realtime full-stack system from scratch, including API design, schema modeling, and event-driven UI sync.
- Applied type-safe contracts across frontend and backend to reduce integration defects.
- Used Dockerized services and CI checks to make the project reproducible and deployment-ready.
- Solved runtime production-like incidents (port conflicts, stale artifacts, cache corruption) with systematic debugging.

## Suggested CV entry (paste-ready)
**Ghost Kitchen Commander | Full-Stack Engineer (Personal Project)**  
TypeScript, Next.js, Express, Prisma, PostgreSQL, Socket.IO, Docker, GitHub Actions  
- Built a realtime kitchen operations platform that manages ticket lifecycle from intake to dispatch with live status synchronization.
- Implemented typed REST APIs with validation and Prisma-backed persistence, plus a shared type package for frontend/backend contract safety.
- Developed a dashboard for queue control, menu-by-cuisine organization, partner integration toggles, and operational communication flows.
- Containerized infrastructure and added CI build/type checks, enabling reliable local setup and deployment workflows.
