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
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-3">
          <button
            type="button"
            aria-label="Abrir menú"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded hover:bg-slate-800"
          >
            <span aria-hidden className="text-2xl">☰</span>
          </button>
          <Link to="/admin" className="text-lg font-bold">
            PBM · Admin
          </Link>
          <nav className="hidden md:flex items-center gap-4 ml-6" aria-label="Admin">
            {ADMIN_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `py-2 ${isActive ? "text-emerald-300 font-semibold" : "text-slate-200 hover:text-white"}`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {username && <span className="hidden sm:inline text-sm text-slate-300">{username}</span>}
            <button
              type="button"
              onClick={logout}
              className="min-h-11 px-3 rounded bg-slate-700 hover:bg-slate-600 text-sm"
            >
              Salir
            </button>
          </div>
        </div>
        {open && (
          <nav className="md:hidden bg-slate-800" aria-label="Móvil">
            <ul className="px-4 py-2">
              {ADMIN_LINKS.map((l) => (
                <li key={l.to}>
                  <NavLink
                    to={l.to}
                    end={l.end}
                    onClick={() => setOpen(false)}
                    className="block py-3 text-slate-100"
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
