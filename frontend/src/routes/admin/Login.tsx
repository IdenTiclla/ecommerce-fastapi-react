import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { login } from "../../services/adminApi";
import { useAuthStore } from "../../store/authStore";

interface LocationState {
  from?: string;
}

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const setSession = useAuthStore((s) => s.setSession);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as LocationState | null)?.from ?? "/admin";

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { access_token } = await login(username, password);
      setSession(access_token, username);
      navigate(from, { replace: true });
    } catch (err) {
      const status = (err as { response?: { status?: number } } | null)?.response?.status;
      setError(status === 401 ? "Usuario o contraseña inválidos." : "Error al iniciar sesión.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-stone-50 overflow-hidden p-4 select-none">
      {/* Dynamic Floating Pastel Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] rounded-full bg-rose-200/30 mix-blend-multiply filter blur-[60px] sm:blur-[80px] pointer-events-none animate-float-1" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[400px] sm:w-[600px] h-[400px] sm:h-[600px] rounded-full bg-emerald-100/40 mix-blend-multiply filter blur-[80px] sm:blur-[100px] pointer-events-none animate-float-2" />
      <div className="absolute top-[30%] right-[10%] w-[300px] sm:w-[450px] h-[300px] sm:h-[450px] rounded-full bg-sky-200/30 mix-blend-multiply filter blur-[70px] sm:blur-[90px] pointer-events-none animate-float-3" />

      {/* Grid Pattern overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />

      {/* Glassmorphic Container Card */}
      <div className="relative w-full max-w-[440px] p-6 sm:p-10 glass-panel rounded-3xl shadow-[0_24px_50px_-15px_rgba(20,20,50,0.06),0_1px_2px_rgba(255,255,255,0.8)] border border-white/90 animate-fade-in-up z-10">
        
        {/* Decorative Badge */}
        <div className="flex justify-center mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100/80 text-emerald-800 text-[10px] sm:text-xs font-semibold font-outfit uppercase tracking-widest animate-fade-in-up" style={{ animationDelay: "100ms" }}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Panel de Control
          </div>
        </div>

        {/* Title */}
        <div className="text-center mb-8 animate-fade-in-up" style={{ animationDelay: "150ms" }}>
          <h1 className="font-syne font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
            Bienvenido
          </h1>
          <p className="font-outfit text-sm text-slate-500 mt-2">
            Inicia sesión para gestionar tu tienda
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={onSubmit} className="flex flex-col gap-5" aria-labelledby="login-title">
          {/* Username Input Group */}
          <div className="flex flex-col gap-1.5 animate-fade-in-up" style={{ animationDelay: "200ms" }}>
            <label className="text-xs font-semibold tracking-wider text-slate-500 uppercase font-outfit">
              Usuario
            </label>
            <div className="relative group">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-emerald-500 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </span>
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="Ingresa tu usuario"
                className="w-full h-12 pl-11 pr-4 bg-white/70 backdrop-blur-sm border border-slate-200/80 rounded-xl text-sm font-outfit text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:bg-white transition-all duration-300 shadow-sm"
              />
            </div>
          </div>

          {/* Password Input Group */}
          <div className="flex flex-col gap-1.5 animate-fade-in-up" style={{ animationDelay: "250ms" }}>
            <label className="text-xs font-semibold tracking-wider text-slate-500 uppercase font-outfit">
              Contraseña
            </label>
            <div className="relative group">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-emerald-500 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </span>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full h-12 pl-11 pr-4 bg-white/70 backdrop-blur-sm border border-slate-200/80 rounded-xl text-sm font-outfit text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:bg-white transition-all duration-300 shadow-sm"
              />
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div role="alert" className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-100 text-sm text-red-700 animate-fade-in-up" style={{ animationDelay: "100ms" }}>
              <svg className="w-5 h-5 flex-shrink-0 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="font-outfit font-medium">{error}</span>
            </div>
          )}

          {/* Extra utility options */}
          <div className="flex items-center justify-between mt-1 text-xs sm:text-sm font-outfit text-slate-500 animate-fade-in-up" style={{ animationDelay: "300ms" }}>
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500/30 cursor-pointer" />
              <span>Recordarme</span>
            </label>
            <a href="#" className="font-medium text-emerald-600 hover:text-emerald-700 hover:underline transition-colors">
              ¿Olvidaste tu contraseña?
            </a>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="relative mt-3 h-12 w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-sm font-semibold rounded-xl shadow-[0_4px_20px_rgba(5,150,105,0.15)] hover:shadow-[0_4px_25px_rgba(5,150,105,0.25)] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none font-outfit animate-fade-in-up"
            style={{ animationDelay: "350ms" }}
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Accediendo...</span>
              </div>
            ) : (
              <span>Ingresar al Panel</span>
            )}
          </button>
        </form>
      </div>

      {/* Subtle branding footer */}
      <div className="absolute bottom-4 left-0 right-0 text-center font-outfit text-[11px] sm:text-xs text-slate-400 select-none animate-fade-in-up" style={{ animationDelay: "450ms" }}>
        &copy; {new Date().getFullYear()} E-commerce Platform. Todos los derechos reservados.
      </div>
    </div>
  );
}

