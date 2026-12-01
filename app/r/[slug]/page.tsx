import type { Metadata } from "next";
import { GuestMeal } from "@/components/guest-meal";
import { getMealBySlug } from "@/lib/repo";
import { longDate } from "@/lib/time";

type Props = { params: Promise<{ slug: string }> };

/** Nice preview when the link is pasted in WhatsApp. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const meal = await getMealBySlug(slug);
    if (meal) {
      const where = meal.restaurant ? ` chez ${meal.restaurant}` : "";
      return {
        title: `${meal.title} · Sama Agn`,
        description: `${longDate(meal.date)}${where}. Choisissez votre plat en deux touches.`,
        openGraph: { title: `${meal.title}${where}`, description: "Choisissez votre plat en deux touches.", siteName: "Sama Agn" },
      };
    }
  } catch {}
  return { title: "Sama Agn" };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <GuestMeal slug={slug} />;
}
