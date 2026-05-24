import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartLine {
  id: number;
  slug: string;
  name: string;
  price_cents: number;
  qty: number;
  stock: number;
  thumbnail_url: string | null;
}

interface CartState {
  lines: CartLine[];
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (id: number, qty: number) => void;
  remove: (id: number) => void;
  clear: () => void;
}

const clampToStock = (qty: number, stock: number | undefined): number => {
  const cap = typeof stock === "number" && stock > 0 ? stock : Number.POSITIVE_INFINITY;
  return Math.max(1, Math.min(cap, qty));
};

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line, qty = 1) =>
        set((state) => {
          const existing = state.lines.find((l) => l.id === line.id);
          if (existing) {
            const nextStock = line.stock;
            const nextQty = clampToStock(existing.qty + qty, nextStock);
            return {
              lines: state.lines.map((l) =>
                l.id === line.id ? { ...l, qty: nextQty, stock: nextStock } : l,
              ),
            };
          }
          return {
            lines: [...state.lines, { ...line, qty: clampToStock(qty, line.stock) }],
          };
        }),
      setQty: (id, qty) =>
        set((state) => ({
          lines:
            qty <= 0
              ? state.lines.filter((l) => l.id !== id)
              : state.lines.map((l) =>
                  l.id === id ? { ...l, qty: clampToStock(qty, l.stock) } : l,
                ),
        })),
      remove: (id) => set((state) => ({ lines: state.lines.filter((l) => l.id !== id) })),
      clear: () => set({ lines: [] }),
    }),
    {
      name: "pbm-cart",
      version: 2,
      migrate: (state: unknown) => {
        const s = (state as { lines?: Partial<CartLine>[] }) ?? { lines: [] };
        const lines = (s.lines ?? []).map((l) => ({
          ...(l as CartLine),
          stock: typeof l.stock === "number" ? l.stock : (l.qty ?? 1),
        }));
        return { lines } as Pick<CartState, "lines">;
      },
    },
  ),
);

export const selectCartCount = (state: CartState): number =>
  state.lines.reduce((sum, l) => sum + l.qty, 0);

export const selectSubtotalCents = (state: CartState): number =>
  state.lines.reduce((sum, l) => sum + l.qty * l.price_cents, 0);
