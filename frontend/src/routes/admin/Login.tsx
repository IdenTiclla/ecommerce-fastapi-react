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
    <div className="relative min-h-screen w-full flex items-stretch bg-[#f8f9fa] overflow-hidden select-none">
      
      {/* LEFT SIDE: Immersive E-commerce Brand Visual (Desktop Only) */}
      <section className="hidden lg:flex lg:w-1/2 relative bg-slate-900 overflow-hidden">
        {/* Background Image of high-quality premium women's accessories */}
        <div className="absolute inset-0 z-0 opacity-75 mix-blend-luminosity">
          <img
            alt="LuxeRetail Premium Handbags and Designer Accessories"
            className="w-full h-full object-cover scale-105 animate-[pulse_10s_infinite_ease-in-out]"
            src="/luxury_bags_login.png"
          />
        </div>
        
        {/* Deep, refined Indigo gradient mesh overlay */}
        <div className="absolute inset-0 bg-gradient-to-tr from-[#3525cd]/50 via-slate-950/60 to-transparent z-10" />

        {/* Brand content */}
        <div className="relative z-20 flex flex-col justify-between p-16 w-full text-white">
          <div className="animate-fade-in-up">
            <h1 className="font-syne font-extrabold text-4xl tracking-tight text-white drop-shadow-sm flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#3525cd] to-[#4f46e5] flex items-center justify-center text-sm font-syne font-bold text-white shadow-lg">MC</span>
              Mundo Carteras
            </h1>
          </div>

          <div className="max-w-md animate-fade-in-up" style={{ animationDelay: "200ms" }}>
            <p className="font-syne text-3xl lg:text-4xl mb-4 font-bold leading-tight tracking-tight text-white drop-shadow-md">
              Colecciones exclusivas para ella.
            </p>
            <p className="font-outfit text-base text-slate-200/90 leading-relaxed font-light">
              Accede a la plataforma de gestión comercial para supervisar catálogos de carteras de lujo, accesorios exclusivos y gestionar pedidos premium.
            </p>
          </div>

          <div className="font-outfit text-xs text-slate-400/80 animate-fade-in-up" style={{ animationDelay: "400ms" }}>
            &copy; {new Date().getFullYear()} Mundo Carteras. Todos los derechos reservados.
          </div>
        </div>
      </section>

      {/* RIGHT SIDE: Redesigned Premium Login Form (SSO Removed) */}
      <section className="w-full lg:w-1/2 flex flex-col justify-center items-center p-6 sm:p-12 md:p-20 relative bg-white">
        
        {/* Mobile Brand Header */}
        <div className="lg:hidden absolute top-8 left-8 flex items-center gap-2 animate-fade-in-up">
          <span className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#3525cd] to-[#4f46e5] flex items-center justify-center text-xs font-syne font-bold text-white shadow-md">L</span>
          <h2 className="font-syne font-bold text-xl text-[#3525cd]">LuxeRetail</h2>
        </div>

        {/* Ambient background decoration details (subtle, high-contrast) */}
        <div className="absolute top-[15%] right-[15%] w-[250px] h-[250px] rounded-full bg-[#3525cd]/5 filter blur-[60px] pointer-events-none animate-pulse" />
        <div className="absolute bottom-[15%] left-[15%] w-[300px] h-[300px] rounded-full bg-[#4f46e5]/5 filter blur-[80px] pointer-events-none" />

        <div className="w-full max-w-[400px] flex flex-col z-10">
          
          {/* Form Header */}
          <div className="mb-8 text-center lg:text-left animate-fade-in-up">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100/60 text-[#3525cd] text-[10px] font-semibold font-outfit uppercase tracking-wider mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-[#3525cd] animate-pulse"></span>
              Acceso Administrativo
            </div>
            <h2 className="font-syne font-bold text-3xl text-slate-900 tracking-tight mb-2">
              Bienvenido de nuevo
            </h2>
            <p className="text-slate-500 font-outfit text-sm">
              Ingresa tus credenciales para administrar la tienda.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={onSubmit} className="flex flex-col gap-5" aria-labelledby="login-title">
            
            {/* Username Input Group */}
            <div className="flex flex-col gap-1.5 animate-fade-in-up" style={{ animationDelay: "100ms" }}>
              <label className="text-[11px] font-bold tracking-wider text-slate-500 uppercase font-outfit ml-0.5">
                Usuario / Email
              </label>
              <div className="relative group">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#3525cd] transition-colors">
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
                  className="w-full h-12 pl-11 pr-4 bg-[#f8f9fa] border border-slate-200/60 rounded-xl text-sm font-outfit text-slate-900 placeholder:text-slate-400/70 focus:outline-none focus:border-[#3525cd] focus:ring-4 focus:ring-[#3525cd]/5 focus:bg-white transition-all duration-300 shadow-sm"
                />
              </div>
            </div>

            {/* Password Input Group */}
            <div className="flex flex-col gap-1.5 animate-fade-in-up" style={{ animationDelay: "150ms" }}>
              <div className="flex justify-between items-center ml-0.5">
                <label className="text-[11px] font-bold tracking-wider text-slate-500 uppercase font-outfit">
                  Contraseña
                </label>
                <a href="#" className="text-[11px] font-semibold text-[#3525cd] hover:text-[#4f46e5] hover:underline font-outfit">
                  ¿Olvidaste tu contraseña?
                </a>
              </div>
              <div className="relative group">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#3525cd] transition-colors">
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
                  className="w-full h-12 pl-11 pr-4 bg-[#f8f9fa] border border-slate-200/60 rounded-xl text-sm font-outfit text-slate-900 placeholder:text-slate-400/70 focus:outline-none focus:border-[#3525cd] focus:ring-4 focus:ring-[#3525cd]/5 focus:bg-white transition-all duration-300 shadow-sm"
                />
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div role="alert" className="flex items-center gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-100 text-xs text-rose-700 animate-fade-in-up">
                <svg className="w-4 h-4 flex-shrink-0 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="font-outfit font-medium">{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="relative mt-4 h-12 w-full flex items-center justify-center gap-2 bg-[#3525cd] hover:bg-[#4f46e5] text-white text-sm font-semibold rounded-xl shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none font-outfit animate-fade-in-up"
              style={{ animationDelay: "250ms" }}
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
      </section>
    </div>
  );
}
