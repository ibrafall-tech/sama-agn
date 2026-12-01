import type { Metadata } from "next";
import { MealEditor } from "@/components/meal-editor";

export const metadata: Metadata = { title: "Modifier le repas · Sama Agn" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MealEditor id={id} />;
}
