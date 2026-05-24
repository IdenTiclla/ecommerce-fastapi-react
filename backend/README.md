# PBM Backend

FastAPI service for the PBM e-commerce platform.

## Setup

```bash
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload
```

Open http://localhost:8000/docs for the OpenAPI UI.

## Seed scripts

```bash
python -m app.scripts.create_admin --username admin --password change-me
python -m app.scripts.seed_demo
```

## Tests

```bash
pytest
```

Tests use an in-memory SQLite database; no Postgres required. The login rate-limit
is disabled when `APP_ENV=test` (set automatically by `tests/conftest.py`).

## Security audit

```bash
pip-audit
```

## Project layout

```
app/
  api/v1/          public + admin routers
  core/            config, db, security, errors, logging, rate_limit
  models/          SQLAlchemy models
  repositories/    persistence layer
  services/        domain services consumed by routers
  schemas/         Pydantic schemas
  scripts/         CLI scripts (admin seed, demo seed)
tests/             pytest + httpx + TestClient
alembic/           migrations
```

## Error shape

All errors return `{"detail": <message|errors>, "code": <slug>}`. Validation
errors return `code="validation_error"`, auth failures `code="unauthorized"`,
rate-limit hits `code="too_many_requests"`.

## Logging

`app.core.logging.configure_logging` switches to JSON when `APP_ENV=production`,
and human-readable otherwise.
