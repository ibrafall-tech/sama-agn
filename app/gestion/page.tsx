import type { Metadata } from "next";
import { OrganizerList } from "@/components/organizer-list";

export const metadata: Metadata = { title: "Vos repas · Sama Agn" };

export default function Page() {
  return <OrganizerList />;
}
