import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { createOrder, resolveMedia } from "../services/api";
import { selectSubtotalCents, useCartStore } from "../store/cartStore";
import { formatPrice } from "../utils/format";
import {
  type CustomerInfo,
  type DeliveryMethod,
  buildWhatsappMessage,
  buildWhatsappUrl,
} from "../utils/whatsapp";

const EMPTY_CUSTOMER: CustomerInfo = {
  fullName: "",
  phone: "",
  delivery: "envio",
  address: "",
  notes: "",
};

export default function Carrito() {
  const lines = useCartStore((s) => s.lines);
  const setQty = useCartStore((s) => s.setQty);
  const remove = useCartStore((s) => s.remove);
  const clear = useCartStore((s) => s.clear);
  const subtotal = useCartStore(selectSubtotalCents);

  const [customer, setCustomer] = useState<CustomerInfo>(EMPTY_CUSTOMER);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <h1 className="text-xl font-semibold">Tu carrito está vacío</h1>
        <Link to="/catalogo" className="text-emerald-700 underline">
          Ir al catálogo
        </Link>
      </div>
    );
  }

  const update = <K extends keyof CustomerInfo>(key: K, value: CustomerInfo[K]) =>
    setCustomer((c) => ({ ...c, [key]: value }));

  const errors = {
    fullName: !customer.fullName.trim() ? "Ingresa tu nombre completo." : null,
    phone: !customer.phone.trim()
      ? "Ingresa un teléfono de contacto."
      : !/^[+\d][\d\s()-]{6,}$/.test(customer.phone.trim())
        ? "Teléfono inválido."
        : null,
    address:
      customer.delivery === "envio" && !customer.address.trim()
        ? "La dirección es obligatoria para envío."
        : null,
  };
  const isValid = !errors.fullName && !errors.phone && !errors.address;

  const onCheckout = async () => {
    setSubmitted(true);
    if (!isValid) return;
    setLoading(true);

    try {
      const items = lines.map((l) => ({
        product_id: l.id,
        quantity: l.qty,
      }));

      const order = await createOrder({
        customer_name: customer.fullName.trim(),
        customer_phone: customer.phone.trim(),
        delivery_method: customer.delivery,
        delivery_address: customer.delivery === "envio" ? customer.address.trim() : null,
        notes: customer.delivery === "envio" && customer.notes ? customer.notes.trim() : null,
        items,
      });

      const existingOrdersStr = localStorage.getItem("pbm-guest-orders");
      const existingOrders = existingOrdersStr ? JSON.parse(existingOrdersStr) : [];
      const newOrderRecord = {
        id: order.id,
        token: order.token,
        created_at: order.created_at,
        subtotal_cents: order.subtotal_cents,
      };
      localStorage.setItem("pbm-guest-orders", JSON.stringify([newOrderRecord, ...existingOrders]));

      const message = buildWhatsappMessage(lines, {
        customer: { ...customer, fullName: customer.fullName.trim(), phone: customer.phone.trim() },
        subtotalCents: subtotal,
        productUrlBase: window.location.origin,
      });

      const orderHeader = `*Nuevo Pedido #${order.id}*\n`;
      const trackingUrl = `${window.location.origin}/pedido/${order.id}?token=${order.token}`;
      const orderFooter = `\n\n🔗 *Seguimiento de tu pedido:* \n${trackingUrl}`;
      const fullMessage = orderHeader + message.replace(/^\*Nuevo pedido\*\n\n/, "") + orderFooter;

      window.open(buildWhatsappUrl(fullMessage), "_blank", "noopener");
      clear();
      navigate(`/pedido/${order.id}?token=${order.token}`);
    } catch (err: any) {
      console.error(err);
      alert(
        err?.response?.data?.detail ||
          "Hubo un error al crear tu pedido. Revisa que haya stock disponible."
      );
    } finally {
      setLoading(false);
    }
  };

  const showError = (key: keyof typeof errors) => submitted && errors[key];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Tu carrito</h1>

      <ul className="flex flex-col gap-3">
        {lines.map((line) => {
          const img = resolveMedia(line.thumbnail_url);
          return (
            <li
              key={line.id}
              className="bg-white rounded-lg p-3 shadow-sm flex items-center gap-3"
            >
              <div className="w-16 h-16 bg-slate-100 rounded flex-shrink-0 overflow-hidden flex items-center justify-center">
                {img ? (
                  <img src={img} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span aria-hidden className="text-2xl text-slate-300">📦</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <Link
                  to={`/producto/${line.slug}`}
                  className="block font-medium truncate hover:underline"
                >
                  {line.name}
                </Link>
                <span className="text-sm text-slate-600">
                  {formatPrice(line.price_cents)} c/u · Subtotal{" "}
                  <strong>{formatPrice(line.price_cents * line.qty)}</strong>
                </span>
              </div>
              <div className="flex flex-col items-end gap-1">
                <div className="flex items-center gap-2">
                  <label className="sr-only" htmlFor={`qty-${line.id}`}>
                    Cantidad de {line.name}
                  </label>
                  <input
                    id={`qty-${line.id}`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={line.stock}
                    value={line.qty}
                    onChange={(e) =>
                      setQty(
                        line.id,
                        Math.max(1, Math.min(line.stock, Number(e.target.value) || 1)),
                      )
                    }
                    className="w-16 h-11 rounded border border-slate-300 px-2 text-center"
                  />
                  <button
                    type="button"
                    onClick={() => remove(line.id)}
                    aria-label={`Quitar ${line.name}`}
                    className="w-11 h-11 rounded text-red-600 hover:bg-red-50"
                  >
                    ✕
                  </button>
                </div>
                {line.qty >= line.stock && (
                  <span className="text-xs text-amber-700">
                    Máximo disponible: {line.stock}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <section
        aria-labelledby="datos-entrega"
        className="bg-white rounded-lg p-4 shadow-sm flex flex-col gap-3"
      >
        <h2 id="datos-entrega" className="text-lg font-semibold">
          Datos para el pedido
        </h2>

        <div className="flex flex-col gap-1">
          <label htmlFor="fullName" className="text-sm font-medium">
            Nombre completo *
          </label>
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            value={customer.fullName}
            onChange={(e) => update("fullName", e.target.value)}
            aria-invalid={Boolean(showError("fullName"))}
            className="h-11 rounded border border-slate-300 px-3"
          />
          {showError("fullName") && (
            <span className="text-xs text-red-600">{errors.fullName}</span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="phone" className="text-sm font-medium">
            Teléfono de contacto *
          </label>
          <input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+591 77016516"
            value={customer.phone}
            onChange={(e) => update("phone", e.target.value)}
            aria-invalid={Boolean(showError("phone"))}
            className="h-11 rounded border border-slate-300 px-3"
          />
          {showError("phone") && <span className="text-xs text-red-600">{errors.phone}</span>}
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">Método de entrega *</legend>
          <div className="flex flex-col sm:flex-row gap-2">
            {(["envio", "retiro"] as DeliveryMethod[]).map((opt) => (
              <label
                key={opt}
                className={`flex items-center gap-2 px-3 py-2 rounded border cursor-pointer ${
                  customer.delivery === opt
                    ? "border-emerald-600 bg-emerald-50"
                    : "border-slate-300"
                }`}
              >
                <input
                  type="radio"
                  name="delivery"
                  value={opt}
                  checked={customer.delivery === opt}
                  onChange={() => update("delivery", opt)}
                />
                <span>{opt === "envio" ? "Envío a domicilio" : "Retiro en tienda"}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {customer.delivery === "envio" && (
          <>
            <div className="flex flex-col gap-1">
              <label htmlFor="address" className="text-sm font-medium">
                Dirección *
              </label>
              <input
                id="address"
                type="text"
                autoComplete="street-address"
                value={customer.address}
                onChange={(e) => update("address", e.target.value)}
                aria-invalid={Boolean(showError("address"))}
                className="h-11 rounded border border-slate-300 px-3"
              />
              {showError("address") && (
                <span className="text-xs text-red-600">{errors.address}</span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="notes" className="text-sm font-medium">
                Notas o referencias (opcional)
              </label>
              <textarea
                id="notes"
                rows={3}
                placeholder="Casa azul, segundo piso, timbre 2…"
                value={customer.notes}
                onChange={(e) => update("notes", e.target.value)}
                className="rounded border border-slate-300 px-3 py-2"
              />
            </div>
          </>
        )}
      </section>

      <div className="bg-white rounded-lg p-4 shadow-sm flex flex-col gap-3">
        <div className="flex items-center justify-between text-lg">
          <span>Subtotal</span>
          <strong>{formatPrice(subtotal)}</strong>
        </div>
        <button
          type="button"
          onClick={onCheckout}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-lg disabled:bg-slate-300 flex items-center justify-center gap-2"
          disabled={loading || (submitted && !isValid)}
        >
          {loading ? (
            <>
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              Procesando pedido...
            </>
          ) : (
            "Pedir por WhatsApp"
          )}
        </button>
        {submitted && !isValid && (
          <p role="alert" className="text-sm text-red-600">
            Revisa los campos obligatorios.
          </p>
        )}
        <button
          type="button"
          onClick={clear}
          className="w-full text-sm text-slate-600 hover:text-slate-900 py-2"
        >
          Vaciar carrito
        </button>
      </div>
    </div>
  );
}
