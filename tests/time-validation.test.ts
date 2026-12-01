import { describe, expect, it } from "vitest";
import { addDays, dateKey, formatLeft, isDateKey, minutesLeft } from "@/lib/time";
import { identitySchema, mealSchema, orderSchema, unlockSchema } from "@/lib/validation";

describe("dates (Dakar time)", () => {
  it("formats and shifts day keys", () => {
    expect(dateKey(new Date("2026-11-25T23:30:00Z"))).toBe("2026-11-25");
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("validates day keys", () => {
    expect(isDateKey("2026-11-25")).toBe(true);
    expect(isDateKey("2026-02-30")).toBe(false);
    expect(isDateKey("25/11/2026")).toBe(false);
  });

  it("counts down to the deadline", () => {
    const at = new Date("2026-11-25T10:48:00Z");
    expect(minutesLeft("11:30", at)).toBe(42);
    expect(minutesLeft("", at)).toBeNull();
    expect(formatLeft(42)).toBe("encore 42 min");
    expect(formatLeft(95)).toBe("encore 1 h35");
    expect(formatLeft(-3)).toBe("heure limite passée");
  });
});

describe("validation", () => {
  const meal = { title: "Repas de vendredi", date: "2026-12-04", dishes: [{ name: "Yassa", price: "2000" }] };

  it("accepts a normal meal and coerces prices", () => {
    const r = mealSchema.parse({ ...meal, restaurant: " Chez Fatou ", deadline: "11:30" });
    expect(r.restaurant).toBe("Chez Fatou");
    expect(r.dishes[0]).toEqual({ name: "Yassa", price: 2000, category: "Plat" });
  });

  it("refuses an empty menu, a missing title, a negative price or a bad time", () => {
    expect(mealSchema.safeParse({ ...meal, dishes: [] }).success).toBe(false);
    expect(mealSchema.safeParse({ ...meal, title: " " }).success).toBe(false);
    expect(mealSchema.safeParse({ ...meal, dishes: [{ name: "X", price: -5 }] }).success).toBe(false);
    expect(mealSchema.safeParse({ ...meal, deadline: "25:00" }).success).toBe(false);
  });

  it("needs a real name and tidies spaces", () => {
    expect(identitySchema.parse({ name: "  Awa   Diop " }).name).toBe("Awa Diop");
    expect(identitySchema.safeParse({ name: "A" }).success).toBe(false);
  });

  it("only takes a 4-digit code", () => {
    expect(unlockSchema.safeParse({ code: "0427" }).success).toBe(true);
    expect(unlockSchema.safeParse({ code: "427" }).success).toBe(false);
    expect(unlockSchema.safeParse({ code: "04a7" }).success).toBe(false);
  });

  it("limits quantities", () => {
    const dishId = "7f1c2a9e-3b4d-4e5f-8a6b-1c2d3e4f5a6b";
    expect(orderSchema.safeParse({ items: [{ dishId, qty: 2 }] }).success).toBe(true);
    expect(orderSchema.safeParse({ items: [{ dishId, qty: 500 }] }).success).toBe(false);
  });
});
