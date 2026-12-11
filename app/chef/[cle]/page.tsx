import { notFound } from "next/navigation";
import { isChef } from "@/lib/chef";
import { Chef } from "@/components/chef";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ cle: string }> }) {
  const { cle } = await params;
  if (!isChef(cle)) notFound();
  return <Chef cle={cle} />;
}
