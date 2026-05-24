import { describe, it, expect } from "vitest";

import type { CartLine } from "../store/cartStore";
import {
  type CustomerInfo,
  buildWhatsappMessage,
  buildWhatsappUrl,
} from "./whatsapp";

const LINES: CartLine[] = [
  { id: 1, slug: "cafe", name: "Café 250g", price_cents: 12500, qty: 2, stock: 10, thumbnail_url: null },
  { id: 2, slug: "te", name: "Té verde", price_cents: 8000, qty: 1, stock: 10, thumbnail_url: null },
];

const ENVIO: CustomerInfo = {
  fullName: "Juan Pérez",
  phone: "+51 999 999 999",
  delivery: "envio",
  address: "Av. Siempre Viva 123",
  notes: "Casa azul",
};

describe("buildWhatsappMessage", () => {
  it("renders header, customer block, list with subtotals, and total", () => {
    const msg = buildWhatsappMessage(LINES, {
      customer: ENVIO,
      subtotalCents: 33000,
      productUrlBase: "https://tienda.test",
    });
    expect(msg.startsWith("*Nuevo pedido*")).toBe(true);
    expect(msg).toContain("👤 *Cliente:* Juan Pérez");
    expect(msg).toContain("📞 *Teléfono:* +51 999 999 999");
    expect(msg).toContain("📦 *Entrega:* Envío a domicilio");
    expect(msg).toContain("🏠 *Dirección:* Av. Siempre Viva 123");
    expect(msg).toContain("📝 *Referencias:* Casa azul");
    expect(msg).toContain("• *Café 250g* — 2 ×");
    expect(msg).toContain("• *Té verde* — 1 ×");
    expect(msg).toContain("https://tienda.test/producto/cafe-250g");
    expect(msg).toContain("https://tienda.test/producto/te-verde");
    expect(msg).toMatch(/\*Total: .+\*$/);
  });

  it("omits address line for retiro and omits empty notes", () => {
    const msg = buildWhatsappMessage(LINES, {
      customer: {
        fullName: "Ana",
        phone: "999",
        delivery: "retiro",
        address: "irrelevante",
        notes: "   ",
      },
      subtotalCents: 33000,
    });
    expect(msg).toContain("📦 *Entrega:* Retiro en tienda");
    expect(msg).not.toContain("🏠 *Dirección:*");
    expect(msg).not.toContain("📝 *Referencias:*");
  });

  it("omits product link when productUrlBase is not provided", () => {
    const msg = buildWhatsappMessage(LINES, { customer: ENVIO, subtotalCents: 33000 });
    expect(msg).not.toContain("/producto/cafe");
  });
});

describe("buildWhatsappUrl", () => {
  it("encodes message and uses wa.me", () => {
    const url = buildWhatsappUrl("Hola mundo & co");
    expect(url.startsWith("https://wa.me/")).toBe(true);
    expect(url).toContain("Hola%20mundo%20%26%20co");
  });
});
