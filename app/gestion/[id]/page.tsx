import type { Metadata } from "next";
import { Suspense } from "react";
import { OrganizerMeal } from "@/components/organizer-meal";

export const metadata: Metadata = { title: "Le repas · Sama Agn" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <OrganizerMeal id={id} />
    </Suspense>
  );
}
