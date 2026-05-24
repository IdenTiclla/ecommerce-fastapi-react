import { describe, it, expect, beforeEach } from "vitest";

import {
  selectCartCount,
  selectSubtotalCents,
  useCartStore,
} from "./cartStore";

const SAMPLE = {
  id: 1,
  slug: "cafe",
  name: "Café",
  price_cents: 1000,
  stock: 100,
  thumbnail_url: null,
};

describe("cartStore", () => {
  beforeEach(() => {
    useCartStore.getState().clear();
  });

  it("adds a new line with default qty 1", () => {
    useCartStore.getState().add(SAMPLE);
    const lines = useCartStore.getState().lines;
    expect(lines).toHaveLength(1);
    expect(lines[0].qty).toBe(1);
  });

  it("increments qty when adding the same product", () => {
    useCartStore.getState().add(SAMPLE, 2);
    useCartStore.getState().add(SAMPLE, 3);
    expect(useCartStore.getState().lines[0].qty).toBe(5);
  });

  it("setQty updates qty", () => {
    useCartStore.getState().add(SAMPLE);
    useCartStore.getState().setQty(1, 4);
    expect(useCartStore.getState().lines[0].qty).toBe(4);
  });

  it("setQty <= 0 removes the line", () => {
    useCartStore.getState().add(SAMPLE);
    useCartStore.getState().setQty(1, 0);
    expect(useCartStore.getState().lines).toHaveLength(0);
  });

  it("remove drops the line", () => {
    useCartStore.getState().add(SAMPLE);
    useCartStore.getState().remove(1);
    expect(useCartStore.getState().lines).toHaveLength(0);
  });

  it("clear empties everything", () => {
    useCartStore.getState().add(SAMPLE, 3);
    useCartStore.getState().clear();
    expect(useCartStore.getState().lines).toHaveLength(0);
  });

  it("selectCartCount sums all quantities", () => {
    useCartStore.getState().add(SAMPLE, 2);
    useCartStore
      .getState()
      .add({ id: 2, slug: "te", name: "Té", price_cents: 500, stock: 100, thumbnail_url: null }, 3);
    expect(selectCartCount(useCartStore.getState())).toBe(5);
  });

  it("selectSubtotalCents computes subtotal", () => {
    useCartStore.getState().add(SAMPLE, 2); // 2000
    useCartStore
      .getState()
      .add({ id: 2, slug: "te", name: "Té", price_cents: 500, stock: 100, thumbnail_url: null }, 3); // 1500
    expect(selectSubtotalCents(useCartStore.getState())).toBe(3500);
  });
});
