# 3tero

<img src="docs/design/logo/symbol.svg" alt="" width="72">

*3tero* (read "trastero", a storage room): the shelf where the family keeps its 3D printing projects.

Self-hosted PWA to manage the family's 3D printing projects: 3D models (STL/STEP) and print files (3MF), photos, cost, status, tags, print log, print queue, a list of the filaments at home, and MakerWorld import.

Status: **MVP + v1.x complete** · see [docs/STATUS.md](docs/STATUS.md).

## Features

- Projects with photo gallery (camera upload), tags, status (idea → modeling → sliced → printed) with history, description, delete (no archive).
- Files: 3D models (STL, STEP) and print files (3MF). Bambu Studio / OrcaSlicer 3MF auto-fills time, grams per filament, plates, thumbnail; A1 mini build-volume check; in-browser 3D viewer.
- Print log with real grams, time, photos and cost (price snapshot); every print is logged from one of the project's 3MF.
- Print queue: ordered list of what to print next, each with one of the project's 3MF and copies; "Imprimir" logs the print and uses up a copy.
- Cost from the grams of each filament in the 3MF and the €/kg of PLA and PETG set in Ajustes (any other type is priced as PLA).
- Filaments: a plain list of the spools at home, not linked to projects.
- MakerWorld import: paste or share a link from Android → title, photos, tags, print profile (only those sliced for the A1 mini). When MakerWorld challenges the server, import with the "3tero" bookmarklet or by pasting the model data (ADR 0007). Optional "Traducir al español" with a self-hosted LibreTranslate (ADR 0008).
- Home: search, status / tag / source filters, saved filters, card grid.

## Quick start (development)

Requirements: Node ≥ 22 (Docker image uses Node 26 LTS), Docker.

```bash
cp .env.example .env                                  # defaults point to the dev database
docker compose -f docker-compose.dev.yml up -d --wait # PostgreSQL 19
npm install
npm run dev                                           # http://localhost:3000
```

Migrations are applied automatically when the server starts. Health: `GET /api/health`.

## Common tasks

| Task | Command |
|---|---|
| Change the DB schema | edit `server/db/schema.ts` → `npm run db:generate` → commit the new file in `server/db/migrations/` |
| Browse the DB | `npm run db:studio` (needs `NUXT_DATABASE_URL` in the shell env) |
| Type check | `npm run typecheck` |
| Tests | `npm test` |
| Regenerate PWA icons | edit `public/logo.svg` → `npm run pwa:assets` |
| Production image | `docker build -t trestero:latest .` |

## Production

Each `vX.Y.Z` tag publishes the image `ghcr.io/juanjoi/3tero:X.Y.Z` ([workflow](.github/workflows/image.yml)); every push and pull request runs typecheck, tests and build first. Use the published image instead of building on the host.

1. Create role + database on the PostgreSQL server ([docs/ops/database.md](docs/ops/database.md)).
2. Copy `docker-compose.yml` and a `.env` (from `.env.example`, with the real `NUXT_DATABASE_URL`) to the host.
3. `docker compose up -d` with `image: ghcr.io/juanjoi/3tero:<version>` (or `--build` to build locally) → container on port 3000 → point the reverse proxy to it.
4. Back up outside the app: `pg_dump` + the `./data` folder ([docs/ops/database.md](docs/ops/database.md#backups)).

## Project layout

```
app/                 Vue frontend (pages, layouts, components, theme)
server/api/          REST endpoints (Nitro)
server/db/           Drizzle schema + SQL migrations
server/plugins/      startup migrator (advisory lock)
server/utils/        db client, storage, projects, imports, settings helpers
server/lib/          pure, unit-tested parsers: Bambu 3MF, STL, importers (MakerWorld)
shared/utils/        domain constants, zod schemas, cost helpers (client + server)
test/                vitest unit tests (+ fixtures)
public/              PWA icons
docs/                plan, status, ADRs, design, research, ops
```

## Documentation
- [Project plan](docs/PROJECT_PLAN.md) · [Status](docs/STATUS.md) · [Decisions](docs/adr/) · [Design](docs/design/README.md) · [Research](docs/research/) · [Ops](docs/ops/)

## Stack
Nuxt 4 · plain CSS (no UI library) · @vite-pwa/nuxt · PostgreSQL + Drizzle · Docker
