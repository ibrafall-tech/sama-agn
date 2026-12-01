import type { Metadata } from "next";
import { OrganizerToday } from "@/components/organizer-today";

export const metadata: Metadata = { title: "Aujourd'hui · Sama Agn" };

export default function Page() {
  return <OrganizerToday />;
}
