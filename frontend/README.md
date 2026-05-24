# PBM Frontend

React + Vite + TypeScript SPA for the PBM storefront and admin panel.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

The app expects the backend at `VITE_API_URL`. UI copy is Spanish; identifiers
and code are English.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on :5173 |
| `npm run build` | Type-check and emit production bundle to `dist/` |
| `npm run preview` | Serve the built bundle locally |
| `npm run lint` | ESLint over `src/` |
| `npm run format` | Prettier write |
| `npm test` | Vitest one-shot run |
| `npm run test:watch` | Vitest watch mode |

## Tests

Vitest + React Testing Library + jsdom. Coverage includes:

- `cartStore` reducers and selectors (add/setQty/remove/clear/count/subtotal).
- `buildWhatsappMessage` template + `buildWhatsappUrl` encoding.
- `AdminRoute` redirect-vs-render behavior based on `authStore`.

## Security audit

```bash
npm audit
```

## State management

- `cartStore` (Zustand, persisted to `localStorage` under `pbm-cart`).
- `authStore` (Zustand, persisted under `pbm-auth`). Axios interceptor injects
  the bearer token; a 401 response clears the store and redirects to
  `/admin/login`.
