import { z } from "zod";
import { PLATS } from "./types";

export const personName = z
  .string()
  .trim()
  .min(2, "Écrivez votre prénom et votre nom")
  .max(60, "Nom trop long")
  .transform((s) => s.replace(/\s+/g, " "));

export const identitySchema = z.object({ name: personName });

export const adminLoginSchema = z.object({ code: z.string().trim().min(1, "Entrez le code organisateur").max(64) });

const dish = z.string().trim().max(80).transform((s) => s.replace(/\s+/g, " "));

export const weekSchema = z.object({
  days: z
    .array(z.object({ weekday: z.number().int().min(1).max(5), senegalais: dish, europeen: dish }))
    .length(5)
    .refine((d) => new Set(d.map((x) => x.weekday)).size === 5, "Les cinq jours de la semaine sont attendus"),
  extras: z.array(z.object({ id: z.string().uuid().optional(), name: z.string().trim().min(1).max(60) })).max(30),
});

export const orderSchema = z.object({
  plat: z.enum(PLATS, { message: "Choisissez votre plat" }),
  extras: z.array(z.string().uuid()).max(30).default([]),
  note: z.string().trim().max(200).default(""),
});

/** Organizer entering an order for someone who asked out loud. */
export const adminOrderSchema = orderSchema.extend({
  personId: z.string().min(6).max(80).optional(),
  name: personName,
});

export const closeSchema = z.object({ closed: z.boolean() });

export function firstError(e: z.ZodError): string {
  return e.issues[0]?.message ?? "Données invalides";
}
