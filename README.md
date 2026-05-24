# PBM E-commerce

Multi-category e-commerce platform with a public storefront (WhatsApp checkout) and a protected admin panel.

- **Frontend:** React + Vite + TypeScript + Tailwind + Zustand
- **Backend:** FastAPI + SQLAlchemy + Alembic + PostgreSQL
- **Deploy:** Docker Compose + Nginx

## Repository layout

```
backend/   FastAPI app, models, migrations, tests
frontend/  Vite SPA (storefront + admin), tests
docker/    Dockerfiles, nginx config
media/     Local image storage (served by FastAPI under /media)
docs/      Brief and implementation plan
```

## Quick start

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
docker compose up --build
```

- Storefront: http://localhost:5173
- API docs: http://localhost:8000/docs
- Health: http://localhost:8000/health

### Seed admin and demo data

```bash
docker compose exec backend python -m app.scripts.create_admin --username admin --password change-me
docker compose exec backend python -m app.scripts.seed_demo
```

## Environment variables

| Var | App | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | backend | Postgres DSN |
| `JWT_SECRET` | backend | **Must** be a random 32+ byte secret in prod |
| `JWT_EXPIRES_MINUTES` | backend | Access-token lifetime |
| `CORS_ORIGINS` | backend | Comma-separated allowlist of frontend origins |
| `MEDIA_ROOT` / `MEDIA_URL` | backend | On-disk path and public mount for uploaded images |
| `APP_ENV` | backend | `development` / `production` / `test` — toggles JSON logging and rate-limit middleware |
| `VITE_API_URL` | frontend | Base URL for the API |
| `VITE_MEDIA_URL` | frontend | Base URL for `/media` (used by image `srcset`) |
| `VITE_WHATSAPP_NUMBER` | frontend | E.164 number used in `wa.me` link |

`.env` files are ignored by git — only `.env.example` is tracked.

## Testing

```bash
# Backend (pytest, SQLite in-memory)
cd backend && pip install -e ".[dev]" && pytest

# Frontend (Vitest + RTL + jsdom)
cd frontend && npm install && npm test
```

## Security checklist

- `JWT_SECRET` rotated per environment, not committed.
- `CORS_ORIGINS` is an explicit allowlist (no wildcard in prod).
- HTTPS terminated at nginx in production (`docker-compose.prod.yml`); the API only issues tokens over HTTPS in real deploys.
- `/auth/login` is rate-limited (5 req/min/IP via `slowapi`) when `APP_ENV` is not `test`.
- Image uploads enforce extension whitelist, content-type sniff, and 5 MB cap.
- Dependency audits: `pip-audit` (backend) and `npm audit` (frontend) should run clean before each release.

## Phased plan

See [`docs/implementation-plans/PBM_Implementation_Plan.md`](docs/implementation-plans/PBM_Implementation_Plan.md).
