import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { selectCartCount, useCartStore } from "../store/cartStore";

const NAV_LINKS = [
  { to: "/", label: "Inicio" },
  { to: "/catalogo", label: "Catálogo" },
  { to: "/mis-pedidos", label: "Mis Pedidos" },
];

export default function Layout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const cartCount = useCartStore(selectCartCount);
  const navigate = useNavigate();

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/catalogo?q=${encodeURIComponent(q)}` : "/catalogo");
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 bg-white shadow-sm">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-3">
          <button
            type="button"
            aria-label="Abrir menú"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded hover:bg-slate-100"
          >
            <span aria-hidden className="text-2xl leading-none">☰</span>
          </button>

          <Link to="/" className="text-xl font-bold tracking-tight">
            PBM
          </Link>

          <nav className="hidden md:flex items-center gap-4 ml-4" aria-label="Principal">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                className={({ isActive }) =>
                  `py-2 ${isActive ? "text-emerald-700 font-semibold" : "text-slate-700 hover:text-slate-900"}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <form onSubmit={onSearch} className="ml-auto flex-1 max-w-md md:max-w-sm" role="search">
            <label className="sr-only" htmlFor="search">
              Buscar productos
            </label>
            <input
              id="search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar productos…"
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </form>

          <Link
            to="/carrito"
            aria-label={`Carrito (${cartCount} ítems)`}
            className="relative inline-flex items-center justify-center w-11 h-11 rounded hover:bg-slate-100"
          >
            <span aria-hidden className="text-2xl">🛒</span>
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-emerald-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>
        </div>

        {drawerOpen && (
          <nav
            id="mobile-nav"
            className="md:hidden border-t border-slate-200 bg-white"
            aria-label="Móvil"
          >
            <ul className="px-4 py-2">
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    end={link.to === "/"}
                    onClick={() => setDrawerOpen(false)}
                    className="block py-3 text-base text-slate-800"
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-slate-600">
          © {new Date().getFullYear()} PBM Tienda · Pedidos por WhatsApp
        </div>
      </footer>
    </div>
  );
}
