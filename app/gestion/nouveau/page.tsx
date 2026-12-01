import type { Metadata } from "next";
import { MealEditor } from "@/components/meal-editor";

export const metadata: Metadata = { title: "Nouveau repas · Sama Agn" };

export default function Page() {
  return <MealEditor />;
}
