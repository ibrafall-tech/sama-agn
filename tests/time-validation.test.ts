import { describe, expect, it } from "vitest";
import { addDays, dateKey, formatLeft, isDateKey, minutesLeft } from "@/lib/time";
import { identitySchema, orderSchema, weekSchema } from "@/lib/validation";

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
  const days = [1, 2, 3, 4, 5].map((weekday) => ({ weekday, senegalais: "Thiéboudienne", europeen: "" }));

  it("takes the five weekdays and optional extras", () => {
    expect(weekSchema.safeParse({ days, extras: [{ name: "Bissap" }] }).success).toBe(true);
    expect(weekSchema.safeParse({ days: days.slice(0, 4), extras: [] }).success).toBe(false);
    expect(weekSchema.safeParse({ days: days.map((d) => ({ ...d, weekday: 1 })), extras: [] }).success).toBe(false);
  });

  it("needs a real name and tidies spaces", () => {
    expect(identitySchema.parse({ name: "  Awa   Diop " }).name).toBe("Awa Diop");
    expect(identitySchema.safeParse({ name: "A" }).success).toBe(false);
  });

  it("needs one of the two dishes, extras are optional", () => {
    expect(orderSchema.parse({ plat: "senegalais" })).toEqual({ plat: "senegalais", extras: [], note: "" });
    expect(orderSchema.safeParse({ plat: "pizza" }).success).toBe(false);
    expect(orderSchema.safeParse({}).success).toBe(false);
  });
});
