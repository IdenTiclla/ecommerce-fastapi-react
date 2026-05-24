# PBM E-commerce — Phased Implementation Plan

## Context

The repository currently contains only the product brief (`PBM_Ecommerce_React_Vite_FastAPI.md`). The goal is to build a multi-category e-commerce platform with:

- A public storefront (no auth) where customers browse, search, add to cart, and checkout via WhatsApp.
- A protected admin panel for managing products, categories, stock, and images.
- A clean React + Vite frontend, a FastAPI + PostgreSQL backend, and Docker-based deployment.

**Conventions (apply to all phases):**
- Repository: **monorepo** with `frontend/` and `backend/` folders, plus `docker-compose.yml` and `.github/` at root.
- All code (identifiers, comments, commits, docs, API field names) is written in **English**.
- All user-facing UI copy (labels, buttons, messages, WhatsApp template) is written in **Spanish**.
- Frontend state: **Zustand** for cart and auth; React Context only for theme/locale wrappers.
- Image storage: **local filesystem** served by FastAPI via a `StaticFiles` mount on `/media`.
- Admin provisioning: **seed CLI script** (`python -m app.scripts.create_admin`), no public signup endpoint.
- **Mobile-first responsive design**: primary target is smartphones (most customers will browse and buy from their phones), with tablet and desktop as fully supported secondary breakpoints. Every screen, image, table, and admin form must work from ~360px wide up to large desktop widths — no horizontal scroll, no overlapping elements, no desktop-only interactions.

**Responsive design rules (apply to every UI phase):**
- Tailwind breakpoints used consistently: base = mobile (`<640px`), `sm` (≥640px), `md` (≥768px tablet), `lg` (≥1024px desktop), `xl` (≥1280px wide desktop).
- Layouts: stack vertically on mobile, switch to grid/multi-column from `md` upward. Product grid: 2 cols mobile → 3 cols `md` → 4 cols `lg`.
- Navigation: hamburger drawer on mobile, inline nav on `md+`. Cart icon always visible with badge count.
- Tap targets ≥44×44px; primary CTAs (add to cart, WhatsApp checkout) full-width on mobile.
- Images: `srcset` + `sizes` and `loading="lazy"`; product slider uses swipe gestures on touch.
- Admin tables collapse into card lists on mobile (label + value pairs) rather than horizontal-scrolling tables.
- Forms: single-column on mobile, multi-column on `md+`; native input types (`tel`, `number`, `email`) for correct mobile keyboards.
- Set viewport meta tag and a sensible base font-size; avoid fixed pixel widths; use `rem`/`%`/`vw` and `clamp()` for fluid typography.

---

## Phase 0 — Project Bootstrap

**Goal:** Empty but runnable scaffolding for both apps.

- Create monorepo structure:
  ```
  /frontend       # Vite + React + TS + Tailwind
  /backend        # FastAPI + SQLAlchemy + Alembic
  /docker         # Dockerfiles + nginx config
  docker-compose.yml
  .github/workflows/ci.yml
  README.md
  ```
- `frontend/`: `npm create vite@latest` (React + TS), add Tailwind, React Router, Axios, Zustand, ESLint + Prettier.
- `backend/`: Poetry or `pip-tools`; install FastAPI, SQLAlchemy, Alembic, Pydantic v2, psycopg, python-jose, passlib[bcrypt], python-multipart.
- Folder skeletons per brief (sections 7 and 8).
- `.env.example` for both apps; `core/config.py` using `pydantic-settings`.
- `docker-compose.yml` with services: `db` (postgres:16), `backend`, `frontend`, `nginx` (later phase can stub).

**Verify:** `docker compose up` brings DB up; `uvicorn app.main:app --reload` returns `{"status":"ok"}` from `GET /health`; `npm run dev` shows Vite welcome page.

---

## Phase 1 — Database & Core Domain

**Goal:** Persistent domain model and migrations.

- SQLAlchemy models in `backend/app/models/`:
  - `Category(id, name, slug, created_at)`
  - `Product(id, name, slug, description, price_cents, stock, status, category_id, created_at, updated_at)`
  - `ProductImage(id, product_id, image_url, sort_order)`
  - `AdminUser(id, username, password_hash, created_at)`
- Use `price_cents: int` to avoid float rounding; expose as decimal in API.
- Alembic setup; first migration creates all tables.
- Repository layer (`app/repositories/`) with one repo per aggregate (`product_repo.py`, `category_repo.py`, `admin_repo.py`).
- Seed scripts in `app/scripts/`:
  - `create_admin.py` (prompts or reads args for username/password).
  - `seed_demo.py` (a handful of categories + products for local dev).

**Verify:** `alembic upgrade head` succeeds; admin seed creates a row; demo seed inserts visible rows via `psql`.

---

## Phase 2 — Public Catalog API

**Goal:** Read-only endpoints used by the storefront.

- Pydantic schemas in `app/schemas/` (`ProductRead`, `ProductListItem`, `CategoryRead`, `Paginated[T]`).
- Service layer (`app/services/catalog_service.py`) composing repos; routers consume services only.
- Endpoints in `app/api/v1/`:
  - `GET /categories`
  - `GET /products` — query params: `category`, `q` (search), `page`, `page_size`, `status=active`.
  - `GET /products/{slug}` — includes images, returns 404 if `status != active`.
- CORS middleware allowing the frontend origin (from settings).
- `StaticFiles` mount at `/media` for image URLs returned by API.

**Verify:** With demo seed loaded, `curl /api/v1/products?q=...` returns paginated JSON; OpenAPI docs at `/docs` render all endpoints.

---

## Phase 3 — Auth & Admin API

**Goal:** JWT-protected CRUD for admin operations.

- `core/security.py`: bcrypt hashing, JWT issue/verify (HS256, configurable expiry).
- `POST /auth/login` returns `{access_token, token_type}`; rejects invalid credentials with 401.
- Dependency `get_current_admin` for protected routes.
- Admin routers under `/api/v1/admin/`:
  - Products: `POST`, `PUT /{id}`, `DELETE /{id}`, `PATCH /{id}/status`.
  - Categories: `POST`, `PUT /{id}`, `DELETE /{id}` (block delete if category has products).
  - Stock: `PATCH /products/{id}/stock`.
  - Images: `POST /products/{id}/images` (multipart upload, writes to `media/products/{id}/`), `DELETE /images/{id}`.
- Validate uploaded files: extension whitelist (`.jpg .jpeg .png .webp`), max size, content-type sniff.
- Pydantic validators enforce non-negative price/stock, slug format, unique name per category.

**Verify:** Login returns a token; calling an admin endpoint without it returns 401; full create→update→delete cycle for a product works via `curl` or the `/docs` UI.

---

## Phase 4 — Public Storefront Frontend

**Goal:** Customer-facing UI in Spanish, code in English.

- Tailwind theme, base `Layout` with header (logo + search + cart icon), footer.
- Routing (`src/routes/`):
  - `/` Home — banner, featured products, category tiles.
  - `/catalogo` — grid with category filter, search, pagination.
  - `/producto/:slug` — image slider, name, price, description, stock, quantity selector, “Agregar al carrito”.
  - `/carrito` — line items, qty edit, remove, subtotal, “Pedir por WhatsApp”.
- `services/api.ts` — Axios instance with base URL from env, response interceptors.
- `store/cartStore.ts` (Zustand) — persisted to `localStorage`; actions: `add`, `setQty`, `remove`, `clear`; selector for subtotal.
- WhatsApp checkout helper `utils/whatsapp.ts`:
  - Builds Spanish message exactly per brief section 5 (“Hola, quiero realizar el siguiente pedido…”).
  - Opens `https://wa.me/<WHATSAPP_NUMBER>?text=<encoded>`.
  - Number sourced from `VITE_WHATSAPP_NUMBER`.
- UI copy: all labels in Spanish; loading/error states (“Cargando…”, “No se encontraron productos”, etc.).
- Accessibility baseline: semantic landmarks, alt text, focus states, keyboard nav on cart controls.

**Verify:** `npm run dev`, browse catalog, add items, open WhatsApp link — message preview matches the brief template with correct totals. Test responsiveness in Chrome DevTools at 360px, 768px, and 1280px widths — no horizontal scroll, hamburger nav on mobile, multi-column grid on desktop.

---

## Phase 5 — Admin Panel Frontend

**Goal:** Protected SPA section for managing the catalog.

- Routes under `/admin/*` guarded by an `AdminRoute` wrapper that checks `authStore`.
- `store/authStore.ts` (Zustand) — token persisted; Axios interceptor injects `Authorization: Bearer …`; on 401, clears store and redirects to `/admin/login`.
- Screens:
  - `/admin/login` — username + password form.
  - `/admin` — dashboard summary (counts of products, categories, low-stock items).
  - `/admin/productos` — table with search, status toggle, edit/delete.
  - `/admin/productos/nuevo` and `/admin/productos/:id` — form including multi-image upload (drag-drop), category select, price/stock.
  - `/admin/categorias` — list + inline create/edit.
- Reusable form primitives (`Input`, `Select`, `TextArea`, `Button`) in `components/ui/`.
- Toast notifications for success/error; confirm dialogs for destructive actions.
- Admin UI copy is Spanish too (since admins are Spanish-speaking operators per brief).

**Verify:** Login as seeded admin, create a category, create a product with images, toggle availability, and confirm the public storefront reflects the changes after refresh. Verify the admin panel is usable on a phone-width viewport — tables become card lists, forms stack to single column, drawer navigation works.

---

## Phase 6 — Hardening, Testing & Docs

**Goal:** Production-readiness.

- Backend tests (`pytest` + `httpx.AsyncClient` against a test Postgres or SQLite):
  - Auth (login success/failure, token expiry).
  - Catalog filters and pagination.
  - Admin CRUD authorization.
  - Image upload validation.
- Frontend tests (Vitest + React Testing Library):
  - Cart store reducers (add/qty/remove/subtotal).
  - WhatsApp message builder snapshot.
  - `AdminRoute` redirect behavior.
- Centralized error handler in FastAPI returning consistent `{detail, code}` shape.
- Structured logging (`logging.config.dictConfig`) — JSON in prod.
- Rate-limit `/auth/login` (e.g., `slowapi`).
- Security pass: CORS allowlist from env, secure cookie/JWT settings, HTTPS-only assumptions documented, `.env` excluded from git, dependency audit (`pip-audit`, `npm audit`).
- README per app + a root README with setup, env vars, and seed instructions.

**Verify:** `pytest` and `npm test` both pass; `pip-audit` and `npm audit` report no high-severity issues.

---

## Phase 7 — Deployment

**Goal:** One-command deploy to a VPS.

- Multi-stage Dockerfiles:
  - `backend/Dockerfile`: builder installs deps, runtime runs `uvicorn` behind Gunicorn workers.
  - `frontend/Dockerfile`: build stage runs `vite build`, runtime is `nginx:alpine` serving `/dist`.
- `nginx` reverse proxy: `/` → frontend container; `/api` and `/media` → backend container; gzip + cache headers for static assets.
- `docker-compose.prod.yml` with named volumes for Postgres data and `media/`.
- GitHub Actions `.github/workflows/ci.yml`:
  - Lint + test on PRs (backend and frontend matrix).
  - On push to `main`: build images, push to registry, SSH-deploy step (script triggers `docker compose pull && up -d` on the VPS).
- Backup note: cron `pg_dump` + `media/` tarball to off-host storage (documented, not automated in MVP).

**Verify:** Fresh VPS bootstrap from README brings the full stack up; storefront loads over HTTPS; admin login works; uploaded image is reachable at `/media/...`.

---

## Out of Scope (per brief §13)

Payment gateway, multi-user roles, advanced analytics, favorites, coupons, order history, multi-language. Captured in §14 of the brief as future work.

---

## End-to-End Verification Checklist

1. `docker compose up --build` from a clean clone.
2. Run migrations and seed admin + demo data.
3. Storefront: search, filter by category, open product, add to cart, modify qty, generate WhatsApp link — message body matches brief template.
4. Admin: log in, create category, create product with 3 images, set stock, mark unavailable — verify it disappears from storefront.
5. Run `pytest` and `npm test` — all green.
6. Hit `/docs` — every endpoint documented and tagged (`public`, `admin`, `auth`).
7. Responsive smoke test: load the deployed storefront on a real phone (or DevTools device emulation) at 360–414px, on a tablet at 768–1024px, and on desktop at 1280px+. Verify catalog, product page, cart, WhatsApp flow, and admin login/CRUD all work without horizontal scrolling or layout breakage.
