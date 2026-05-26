import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { useAuthStore } from "../../store/authStore";

const ADMIN_LINKS = [
  { to: "/admin", label: "Inicio", end: true },
  { to: "/admin/productos", label: "Productos" },
  { to: "/admin/categorias", label: "Categorías" },
  { to: "/admin/pedidos", label: "Pedidos" },
];

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const username = useAuthStore((s) => s.username);
  const clear = useAuthStore((s) => s.clear);
  const navigate = useNavigate();

  const logout = () => {
    clear();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200/80 shadow-sm text-slate-850">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-3">
          <button
            type="button"
            aria-label="Abrir menú"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded hover:bg-slate-100 text-slate-600"
          >
            <span aria-hidden className="text-2xl">☰</span>
          </button>
          <Link to="/admin" className="text-lg font-bold text-slate-900 tracking-tight font-syne">
            PBM · Admin
          </Link>
          <nav className="hidden md:flex items-center gap-6 ml-8" aria-label="Admin">
            {ADMIN_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `py-2 text-sm transition-colors font-outfit font-medium ${
                    isActive ? "text-emerald-700 font-semibold border-b-2 border-emerald-600" : "text-slate-600 hover:text-slate-900"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            {username && <span className="hidden sm:inline text-sm text-slate-500 font-outfit">{username}</span>}
            <button
              type="button"
              onClick={logout}
              className="min-h-10 px-4 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-sm font-semibold font-outfit text-slate-700 transition-all shadow-sm active:scale-95"
            >
              Salir
            </button>
          </div>
        </div>
        {open && (
          <nav className="md:hidden border-t border-slate-200 bg-white shadow-inner" aria-label="Móvil">
            <ul className="px-4 py-2 divide-y divide-slate-100">
              {ADMIN_LINKS.map((l) => (
                <li key={l.to}>
                  <NavLink
                    to={l.to}
                    end={l.end}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `block py-3 text-base font-outfit font-medium ${
                        isActive ? "text-emerald-700 font-semibold" : "text-slate-600"
                      }`
                    }
                  >
                    {l.label}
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
    </div>
  );
}
