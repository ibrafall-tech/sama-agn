import type { Metadata } from "next";
import { PrintSheet } from "@/components/print-sheet";

export const metadata: Metadata = { title: "Feuille du jour · Sama Agn" };

export default function Page() {
  return <PrintSheet />;
}
