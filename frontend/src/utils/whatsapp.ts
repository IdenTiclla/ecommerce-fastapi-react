import type { CartLine } from "../store/cartStore";
import { formatPrice } from "./format";

const WHATSAPP_NUMBER = (import.meta.env.VITE_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");

export type DeliveryMethod = "envio" | "retiro";

export interface CustomerInfo {
  fullName: string;
  phone: string;
  delivery: DeliveryMethod;
  address: string;
  notes: string;
}

export interface BuildMessageOptions {
  customer: CustomerInfo;
  subtotalCents: number;
  productUrlBase?: string;
}

function productLink(slug: string, base: string | undefined): string | null {
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/producto/${slug}`;
}

export function buildWhatsappMessage(lines: CartLine[], options: BuildMessageOptions): string {
  const { customer, subtotalCents, productUrlBase } = options;

  const header = ["*Nuevo pedido*", ""];

  const customerBlock: string[] = [
    `👤 *Cliente:* ${customer.fullName}`,
    `📞 *Teléfono:* ${customer.phone}`,
    `📦 *Entrega:* ${customer.delivery === "envio" ? "Envío a domicilio" : "Retiro en tienda"}`,
  ];
  if (customer.delivery === "envio" && customer.address.trim()) {
    customerBlock.push(`🏠 *Dirección:* ${customer.address.trim()}`);
  }
  if (customer.delivery === "envio" && customer.notes.trim()) {
    customerBlock.push(`📝 *Referencias:* ${customer.notes.trim()}`);
  }

  const itemsHeader = ["", "*Productos:*"];
  const itemLines = lines.flatMap((l) => {
    const subtotal = formatPrice(l.price_cents * l.qty);
    const unit = formatPrice(l.price_cents);
    const main = `• *${l.name}* — ${l.qty} × ${unit} = *${subtotal}*`;
    const url = productLink(l.slug, productUrlBase);
    return url ? [main, `   ${url}`] : [main];
  });

  const footer = ["", `*Total: ${formatPrice(subtotalCents)}*`];

  return [...header, ...customerBlock, ...itemsHeader, ...itemLines, ...footer].join("\n");
}

export function buildWhatsappUrl(message: string): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encoded}`;
}
