import { describe, expect, it } from "vitest";
import { hourLabel, pastDeadline, platsOf, summarize, tidyName, weekdayOf } from "@/lib/day";
import type { DayOrder } from "@/lib/types";

const order = (name: string, plat: DayOrder["plat"], platName: string): DayOrder => ({ personId: name, name, plat, platName, updatedAt: "" });

describe("week days", () => {
  it("maps dates to Monday…Friday and 0 on the weekend", () => {
    expect(weekdayOf("2026-11-30")).toBe(1); // lundi
    expect(weekdayOf("2026-12-04")).toBe(5); // vendredi
    expect(weekdayOf("2026-12-05")).toBe(0); // samedi
    expect(weekdayOf("2026-12-06")).toBe(0); // dimanche
  });

  it("only offers the dishes that are written", () => {
    expect(platsOf({ weekday: 1, senegalais: "Yassa", europeen: "" })).toEqual(["senegalais"]);
    expect(platsOf({ weekday: 1, senegalais: "Yassa", europeen: "Pâtes" })).toEqual(["senegalais", "europeen"]);
    expect(platsOf(null)).toEqual([]);
  });

  it("tidies names", () => {
    expect(tidyName("  yassa    poulet ")).toBe("Yassa poulet");
    expect(tidyName("   ")).toBe("");
  });
});

describe("today's orders", () => {
  const orders = [
    order("Moussa Ndiaye", "senegalais", "Thiéboudienne"),
    order("Awa Diop", "europeen", "Poulet frites"),
    order("Binta Sarr", "senegalais", "Thiéboudienne"),
  ];

  it("counts each dish for the restaurant", () => {
    const s = summarize(orders);
    expect(s.plats.map((p) => [p.name, p.qty])).toEqual([["Thiéboudienne", 2], ["Poulet frites", 1]]);
    expect(s.people.map((p) => p.name)).toEqual(["Awa Diop", "Binta Sarr", "Moussa Ndiaye"]);
  });

});

describe("choose before noon", () => {
  it("closes at the deadline, Dakar time", () => {
    expect(pastDeadline("12:00", new Date("2026-12-01T11:59:00Z"))).toBe(false);
    expect(pastDeadline("12:00", new Date("2026-12-01T12:00:00Z"))).toBe(true);
    expect(pastDeadline("12:00", new Date("2026-12-01T07:30:00Z"))).toBe(false);
  });

  it("says the hour simply", () => {
    expect(hourLabel("12:00")).toBe("12h");
    expect(hourLabel("11:30")).toBe("11h30");
  });
});
