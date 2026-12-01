import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OrganizerLogin } from "@/components/organizer-login";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Espace organisateur · Sama Agn" };

export default async function Page() {
  if ((await getSession())?.admin) redirect("/gestion");
  return <OrganizerLogin />;
}
