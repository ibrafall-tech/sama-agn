import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Chef } from "@/components/chef";
import { cleValide } from "@/lib/chef";
import { type Commande, jourDakar } from "@/lib/commande";
import { duJour } from "@/lib/repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sama Agn · Chef",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

function decoder(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export default async function PageChef({ params }: { params: Promise<{ cle: string }> }) {
  const { cle } = await params;
  const donnee = decoder(cle);
  if (!cleValide(donnee)) notFound();

  // The orders come with the page: nothing to wait for on the first screen.
  const date = jourDakar();
  let commandes: Commande[] | null = null;
  try {
    commandes = await duJour(date);
  } catch (e) {
    console.error("/chef", e); // the screen retries by itself
  }
  return <Chef cle={donnee} dateInitiale={date} initiales={commandes} />;
}
