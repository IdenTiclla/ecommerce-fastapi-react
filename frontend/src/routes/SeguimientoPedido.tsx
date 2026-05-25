import { useEffect, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";

import { resolveMedia, trackOrder } from "../services/api";
import type { Order } from "../types";
import { formatPrice } from "../utils/format";
import { buildWhatsappUrl } from "../utils/whatsapp";

export default function SeguimientoPedido() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrder = async () => {
      if (!id || !token) {
        setError("Faltan parámetros para rastrear el pedido.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await trackOrder(Number(id), token);
        setOrder(data);
        setError(null);
      } catch (err: any) {
        console.error(err);
        setError(
          err?.response?.data?.detail ||
            "No se pudo encontrar el pedido. Verifica el enlace o vuelve a intentarlo."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [id, token]);

  const handleWhatsappContact = () => {
    if (!order) return;
    const msg = `Hola, te escribo para consultar sobre el estado de mi pedido *#${order.id}*. \n\n🔗 *Seguimiento:* ${window.location.origin}/pedido/${order.id}?token=${order.token}`;
    window.open(buildWhatsappUrl(msg), "_blank", "noopener");
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 animate-pulse">
        <span className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></span>
        <p className="mt-4 text-slate-600 font-medium font-outfit">Sincronizando estado de tu pedido...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 animate-fade-in-up">
        <div className="text-6xl mb-4">⚠️</div>
        <h1 className="text-2xl font-bold font-syne text-slate-900 mb-2">Error de Seguimiento</h1>
        <p className="text-slate-600 font-outfit mb-6">{error || "Pedido no encontrado."}</p>
        <div className="flex flex-col gap-2">
          <Link
            to="/mis-pedidos"
            className="inline-block bg-slate-900 hover:bg-slate-800 text-white font-semibold px-6 py-3 rounded-xl transition-all font-outfit"
          >
            Ver Mis Pedidos
          </Link>
          <Link to="/" className="text-emerald-700 hover:underline font-outfit text-sm mt-2">
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  const date = new Date(order.created_at).toLocaleDateString("es-ES", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Determinar los estados del progreso de la línea de tiempo
  const isPending = order.status === "pending";
  const isCompleted = order.status === "completed";
  const isCancelled = order.status === "cancelled";

  return (
    <div className="max-w-3xl mx-auto py-4 animate-fade-in-up">
      {/* Cabecera del pedido */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <Link to="/mis-pedidos" className="text-slate-600 hover:text-slate-900 font-outfit text-sm">
              ← Mis Pedidos
            </Link>
          </div>
          <h1 className="text-3xl font-bold font-syne text-slate-900 mt-1">Pedido #{order.id}</h1>
          <p className="text-sm text-slate-500 font-outfit">Registrado el {date}</p>
        </div>

        <button
          onClick={handleWhatsappContact}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2.5 rounded-xl shadow-sm transition-all font-outfit text-sm"
        >
          💬 Consultar por WhatsApp
        </button>
      </div>

      {/* Banner de Cancelado */}
      {isCancelled && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-5 mb-6 flex items-start gap-3">
          <span className="text-2xl">🚨</span>
          <div>
            <h3 className="font-bold font-syne">Este pedido ha sido cancelado</h3>
            <p className="text-sm font-outfit mt-1">
              Las cantidades compradas han sido reintegradas al stock de la tienda. Si tienes alguna duda, por favor contáctanos.
            </p>
          </div>
        </div>
      )}

      {/* Línea de tiempo interactiva (Timeline) */}
      {!isCancelled && (
        <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm mb-6">
          <h2 className="font-syne font-bold text-lg text-slate-900 mb-6">Seguimiento en Vivo</h2>
          
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-8 md:gap-0">
            {/* Barra de progreso conectora en escritorio */}
            <div className="absolute top-1/2 left-0 right-0 h-1 bg-slate-100 -translate-y-1/2 hidden md:block z-0">
              <div
                className={`h-full bg-emerald-500 transition-all duration-700 ${
                  isCompleted ? "w-full" : "w-1/2"
                }`}
              ></div>
            </div>

            {/* Paso 1: Recibido */}
            <div className="flex md:flex-col items-center gap-4 md:gap-3 z-10 md:w-1/3 text-left md:text-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all font-bold font-outfit ${
                  isPending
                    ? "bg-amber-100 text-amber-800 border-amber-400 ring-4 ring-amber-50"
                    : "bg-emerald-600 text-white border-emerald-600"
                }`}
              >
                {isPending ? "🟡" : "✓"}
              </div>
              <div>
                <h4 className="font-bold font-syne text-sm text-slate-800">1. Recibido</h4>
                <p className="text-xs text-slate-500 font-outfit mt-0.5">El comercio recibió tu pedido</p>
              </div>
            </div>

            {/* Paso 2: Preparando / En camino */}
            <div className="flex md:flex-col items-center gap-4 md:gap-3 z-10 md:w-1/3 text-left md:text-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all font-bold font-outfit ${
                  isPending
                    ? "bg-blue-50 text-blue-800 border-blue-300 ring-4 ring-blue-50 animate-pulse"
                    : isCompleted
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-slate-50 text-slate-400 border-slate-200"
                }`}
              >
                {isCompleted ? "✓" : "🔵"}
              </div>
              <div>
                <h4 className="font-bold font-syne text-sm text-slate-800">2. Preparando / En Camino</h4>
                <p className="text-xs text-slate-500 font-outfit mt-0.5">
                  {isPending ? "Preparando tu orden..." : "Tu pedido está listo y empacado"}
                </p>
              </div>
            </div>

            {/* Paso 3: Entregado */}
            <div className="flex md:flex-col items-center gap-4 md:gap-3 z-10 md:w-1/3 text-left md:text-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all font-bold font-outfit ${
                  isCompleted
                    ? "bg-emerald-600 text-white border-emerald-600 ring-4 ring-emerald-50"
                    : "bg-slate-50 text-slate-400 border-slate-200"
                }`}
              >
                {isCompleted ? "🟢" : "📦"}
              </div>
              <div>
                <h4 className="font-bold font-syne text-sm text-slate-800">3. Entregado</h4>
                <p className="text-xs text-slate-500 font-outfit mt-0.5">Pedido entregado exitosamente</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Grid de detalles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Desglose de Productos */}
        <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm md:col-span-2 flex flex-col gap-4">
          <h2 className="font-syne font-bold text-lg text-slate-900 border-b pb-3">Resumen de Compra</h2>
          
          <ul className="flex flex-col gap-4 divide-y divide-slate-100">
            {order.items.map((item) => {
              const img = resolveMedia(item.thumbnail_url);
              return (
                <li key={item.id} className="flex items-center gap-4 pt-4 first:pt-0">
                  <div className="w-14 h-14 bg-slate-50 rounded-xl flex-shrink-0 overflow-hidden flex items-center justify-center border border-slate-100">
                    {img ? (
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span aria-hidden className="text-xl text-slate-400">📦</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="font-semibold text-slate-800 block truncate font-outfit">
                      {item.product_name}
                    </span>
                    <span className="text-xs text-slate-500 font-outfit">
                      {item.quantity} {item.quantity === 1 ? "unidad" : "unidades"} · {formatPrice(item.price_cents)} c/u
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-bold text-slate-800 font-outfit">
                      {formatPrice(item.price_cents * item.quantity)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="border-t border-slate-100 pt-4 mt-2 flex flex-col gap-2">
            <div className="flex justify-between items-center text-sm text-slate-600 font-outfit">
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotal_cents)}</span>
            </div>
            <div className="flex justify-between items-center text-lg font-bold text-slate-900 font-syne border-t pt-2 border-dashed">
              <span>Total de la orden</span>
              <span className="text-emerald-700">{formatPrice(order.subtotal_cents)}</span>
            </div>
          </div>
        </section>

        {/* Datos de Entrega (Glassmorphism Sidebar) */}
        <section className="glass-panel rounded-2xl p-6 shadow-sm flex flex-col gap-4 self-start border border-white">
          <h2 className="font-syne font-bold text-lg text-slate-900 border-b border-white pb-3">Detalles de Entrega</h2>
          
          <div className="flex flex-col gap-3.5 text-sm font-outfit">
            <div>
              <span className="text-xs text-slate-500 block font-outfit">Cliente</span>
              <span className="font-semibold text-slate-800">{order.customer_name}</span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block font-outfit">Teléfono</span>
              <span className="font-semibold text-slate-800">{order.customer_phone}</span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block font-outfit">Método de entrega</span>
              <span className="font-semibold text-slate-800">
                {order.delivery_method === "envio" ? "🚚 Envío a domicilio" : "🏪 Retiro en tienda"}
              </span>
            </div>
            {order.delivery_method === "envio" && order.delivery_address && (
              <div>
                <span className="text-xs text-slate-500 block font-outfit">Dirección</span>
                <p className="font-semibold text-slate-850 text-xs leading-relaxed">{order.delivery_address}</p>
              </div>
            )}
            {order.notes && (
              <div>
                <span className="text-xs text-slate-500 block font-outfit">Notas adicionales</span>
                <p className="text-slate-700 italic text-xs leading-relaxed">"{order.notes}"</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
