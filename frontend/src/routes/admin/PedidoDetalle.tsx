import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import { getAdminOrder, updateOrderStatus } from "../../services/adminApi";
import { resolveMedia } from "../../services/api";
import type { Order, OrderStatus } from "../../types";
import { formatPrice } from "../../utils/format";

export default function PedidoDetalle() {
  const { id } = useParams<{ id: string }>();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrderDetails = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await getAdminOrder(Number(id));
      setOrder(data);
      setError(null);
    } catch (err: any) {
      console.error("Error al cargar detalle del pedido:", err);
      setError(
        err?.response?.data?.detail ||
          "No se pudo cargar la información de este pedido."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderDetails();
  }, [id]);

  const handleStatusChange = async (status: OrderStatus) => {
    if (!order) return;
    setActionLoading(true);
    try {
      const updated = await updateOrderStatus(order.id, status);
      setOrder(updated);
    } catch (err: any) {
      console.error("Error al actualizar estado del pedido:", err);
      alert(
        err?.response?.data?.detail ||
          "No se pudo actualizar el estado del pedido."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const openWhatsappChat = () => {
    if (!order) return;
    const cleanPhone = order.customer_phone.replace(/\D/g, "");
    const text = encodeURIComponent(
      `Hola ${order.customer_name}, te escribimos de PBM Tienda con respecto a tu pedido *#${order.id}* registrado por WhatsApp.`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${text}`, "_blank", "noopener");
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 animate-pulse">
        <span className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></span>
        <p className="mt-4 text-slate-600 font-medium font-outfit">
          Cargando detalles del pedido...
        </p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 animate-fade-in-up">
        <div className="text-6xl mb-4">⚠️</div>
        <h1 className="text-2xl font-bold font-syne text-slate-900 mb-2">
          Pedido no encontrado
        </h1>
        <p className="text-slate-600 font-outfit mb-6">
          {error || "No se pudo recuperar la información del pedido solicitado."}
        </p>
        <div className="flex flex-col gap-2">
          <Link
            to="/admin/pedidos"
            className="inline-block bg-slate-900 hover:bg-slate-800 text-white font-semibold px-6 py-3 rounded-xl transition-all font-outfit shadow-md"
          >
            Volver a la bandeja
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

  const isPending = order.status === "pending";
  const isCompleted = order.status === "completed";
  const isCancelled = order.status === "cancelled";

  return (
    <div className="max-w-4xl mx-auto py-2 animate-fade-in-up flex flex-col gap-6">
      {/* Botón Volver y Cabecera */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <Link
            to="/admin/pedidos"
            className="text-slate-500 hover:text-slate-800 font-outfit text-sm font-medium flex items-center gap-1 group transition-colors"
          >
            <span className="group-hover:-translate-x-1 transition-transform inline-block">
              ←
            </span>{" "}
            Volver a Pedidos
          </Link>
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <h1 className="text-3xl font-bold font-syne text-slate-900">
              Pedido #{order.id}
            </h1>
            {isPending && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                Pendiente 🟡
              </span>
            )}
            {isCompleted && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                Entregado 🟢
              </span>
            )}
            {isCancelled && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-850 border border-rose-200">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                Cancelado 🔴
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 font-outfit mt-1">
            Registrado el {date}
          </p>
        </div>

        <button
          onClick={openWhatsappChat}
          className="flex items-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold px-5 py-2.5 rounded-xl border border-emerald-200 transition-all font-outfit text-sm shadow-sm active:scale-95"
        >
          <span>💬 Abrir Chat de WhatsApp</span>
        </button>
      </div>

      {/* Alerta de Pedido Cancelado */}
      {isCancelled && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-5 flex items-start gap-3">
          <span className="text-2xl">🚨</span>
          <div>
            <h3 className="font-bold font-syne">Pedido Cancelado</h3>
            <p className="text-sm font-outfit mt-1 leading-relaxed">
              Este pedido ha sido marcado como cancelado. El stock de los productos
              involucrados fue reintegrado automáticamente a la tienda.
            </p>
          </div>
        </div>
      )}

      {/* Línea de tiempo interactiva (Timeline) */}
      {!isCancelled && (
        <section className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
          <h2 className="font-syne font-bold text-base text-slate-800 mb-6">
            Línea de Tiempo del Pedido
          </h2>

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-8 md:gap-0">
            {/* Barra de progreso conectora */}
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
                <h4 className="font-bold font-syne text-sm text-slate-800">
                  1. Recibido
                </h4>
                <p className="text-xs text-slate-500 font-outfit mt-0.5">
                  Pedido registrado en bandeja
                </p>
              </div>
            </div>

            {/* Paso 2: En preparación */}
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
                <h4 className="font-bold font-syne text-sm text-slate-800">
                  2. Preparando / En Camino
                </h4>
                <p className="text-xs text-slate-500 font-outfit mt-0.5">
                  {isPending
                    ? "Esperando empaque y despacho"
                    : "Productos listos y empacados"}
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
                <h4 className="font-bold font-syne text-sm text-slate-800">
                  3. Entregado
                </h4>
                <p className="text-xs text-slate-500 font-outfit mt-0.5">
                  Pedido entregado exitosamente
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Grid de Contenido */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Desglose de Productos */}
        <section className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm md:col-span-2 flex flex-col gap-4">
          <h2 className="font-syne font-bold text-lg text-slate-900 border-b border-slate-100 pb-3">
            Resumen de Compra
          </h2>

          <ul className="flex flex-col gap-4 divide-y divide-slate-100">
            {order.items.map((item) => {
              const img = resolveMedia(item.thumbnail_url);
              return (
                <li key={item.id} className="flex items-center gap-4 pt-4 first:pt-0">
                  <div className="w-14 h-14 bg-slate-50 rounded-xl flex-shrink-0 overflow-hidden flex items-center justify-center border border-slate-100">
                    {img ? (
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span aria-hidden className="text-xl text-slate-400">
                        📦
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="font-semibold text-slate-800 block truncate font-outfit text-sm">
                      {item.product_name}
                    </span>
                    <span className="text-xs text-slate-500 font-outfit">
                      {item.quantity} {item.quantity === 1 ? "unidad" : "unidades"}{" "}
                      · {formatPrice(item.price_cents)} c/u
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-bold text-slate-800 font-outfit text-sm">
                      {formatPrice(item.price_cents * item.quantity)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="border-t border-slate-100 pt-4 mt-2 flex flex-col gap-2">
            <div className="flex justify-between items-center text-sm text-slate-650 font-outfit">
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotal_cents)}</span>
            </div>
            <div className="flex justify-between items-center text-base font-bold text-slate-900 font-syne border-t pt-2 border-dashed border-slate-200">
              <span>Total de la orden</span>
              <span className="text-emerald-700 text-lg">
                {formatPrice(order.subtotal_cents)}
              </span>
            </div>
          </div>
        </section>

        {/* Datos de Entrega Sidebar */}
        <section className="bg-slate-50 rounded-2xl p-6 shadow-sm border border-slate-200/50 flex flex-col gap-4 self-start">
          <h2 className="font-syne font-bold text-base text-slate-900 border-b border-slate-200/80 pb-3">
            Detalles del Cliente
          </h2>

          <div className="flex flex-col gap-4 text-sm font-outfit">
            <div>
              <span className="text-xs text-slate-400 block font-outfit">
                Nombre del Cliente
              </span>
              <span className="font-semibold text-slate-800">
                {order.customer_name}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-outfit">
                Número de Teléfono
              </span>
              <span className="font-semibold text-slate-800 font-mono text-xs">
                {order.customer_phone}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block font-outfit">
                Método de Entrega
              </span>
              <span className="font-semibold text-slate-850">
                {order.delivery_method === "envio"
                  ? "🚚 Envío a domicilio"
                  : "🏪 Retiro en tienda"}
              </span>
            </div>
            {order.delivery_method === "envio" && order.delivery_address && (
              <div>
                <span className="text-xs text-slate-400 block font-outfit">
                  Dirección de Envío
                </span>
                <p className="font-medium text-slate-700 text-xs leading-relaxed bg-white rounded-xl p-2.5 border border-slate-200/50">
                  {order.delivery_address}
                </p>
              </div>
            )}
            {order.notes && (
              <div>
                <span className="text-xs text-slate-400 block font-outfit">
                  Notas adicionales
                </span>
                <p className="text-slate-650 italic text-xs leading-relaxed bg-white rounded-xl p-2.5 border border-slate-200/50">
                  "{order.notes}"
                </p>
              </div>
            )}
          </div>

          <div className="mt-2 pt-3 border-t border-slate-200/80 text-[10px] text-slate-400 font-mono break-all select-all">
            UUID: {order.token}
          </div>
        </section>
      </div>

      {/* Panel de Acciones de Administración */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200/85 shadow-md flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="text-center md:text-left">
          <h3 className="font-syne font-bold text-slate-800 text-base">
            Acciones de Administración
          </h3>
          <p className="text-xs text-slate-500 font-outfit mt-0.5">
            Actualiza el estado del pedido en tiempo real y gestiona la reserva de
            stock.
          </p>
        </div>

        <div className="flex gap-2 w-full md:w-auto font-outfit">
          {isPending && (
            <>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleStatusChange("completed")}
                className="flex-1 md:flex-initial bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold py-2.5 px-6 rounded-xl text-sm transition-all shadow-md disabled:opacity-50"
              >
                {actionLoading ? "Procesando..." : "Marcar Entregado"}
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleStatusChange("cancelled")}
                className="flex-1 md:flex-initial bg-rose-50 hover:bg-rose-100 active:scale-95 text-rose-800 font-bold py-2.5 px-6 rounded-xl text-sm transition-all border border-rose-200 disabled:opacity-50"
              >
                Cancelar Pedido
              </button>
            </>
          )}

          {isCompleted && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => handleStatusChange("cancelled")}
              className="w-full md:w-auto bg-rose-50 hover:bg-rose-100 active:scale-95 text-rose-800 font-bold py-2.5 px-6 rounded-xl text-sm transition-all border border-rose-200 disabled:opacity-50"
            >
              {actionLoading ? "Procesando..." : "Cancelar Pedido (Reintegrar Stock)"}
            </button>
          )}

          {isCancelled && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => handleStatusChange("pending")}
              className="w-full md:w-auto bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold py-2.5 px-6 rounded-xl text-sm transition-all shadow-md disabled:opacity-50"
            >
              {actionLoading ? "Procesando..." : "Reactivar Pedido (Descontar Stock)"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
