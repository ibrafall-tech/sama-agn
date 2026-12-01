import { z } from "zod";
import { CATEGORIES } from "./types";

export const personName = z
  .string()
  .trim()
  .min(2, "Écrivez votre prénom et votre nom")
  .max(60, "Nom trop long")
  .transform((s) => s.replace(/\s+/g, " "));

export const identitySchema = z.object({ name: personName });

export const unlockSchema = z.object({ code: z.string().trim().regex(/^\d{4}$/, "Le code a 4 chiffres") });

export const adminLoginSchema = z.object({ code: z.string().trim().min(1, "Entrez le code organisateur").max(64) });

export const time = z.union([z.literal(""), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide")]);

export const mealSchema = z.object({
  title: z.string().trim().min(1, "Donnez un nom au repas").max(60),
  restaurant: z.string().trim().max(80).default(""),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
  deadline: time.default(""),
  dishes: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        name: z.string().trim().min(1, "Chaque plat doit avoir un nom").max(80),
        price: z.coerce.number().int().min(0).max(1_000_000).default(0), // no prices in the app any more
        category: z.enum(CATEGORIES).default("Plat"),
      }),
    )
    .min(1, "Ajoutez au moins un plat")
    .max(80),
});

export const mealPatchSchema = z.object({ closed: z.boolean() });

const items = z.array(z.object({ dishId: z.string().uuid(), qty: z.number().int().min(1).max(20) })).max(40);

export const orderSchema = z.object({
  note: z.string().trim().max(200).default(""),
  items,
});

/** Organizer entering an order for someone who asked out loud. */
export const adminOrderSchema = z.object({
  personId: z.string().min(6).max(80).optional(),
  name: personName,
  note: z.string().trim().max(200).default(""),
  items,
});

export type MealInput = z.infer<typeof mealSchema>;

export function firstError(e: z.ZodError): string {
  return e.issues[0]?.message ?? "Données invalides";
}
