import type { Metadata } from "next";
import { WeekMenu } from "@/components/week-menu";

export const metadata: Metadata = { title: "Menu de la semaine · Sama Agn" };

export default function Page() {
  return <WeekMenu />;
}
