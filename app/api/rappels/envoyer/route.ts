import webpush from "web-push";
import { jourDakar } from "@/lib/commande";
import { aRappeler, desabonner } from "@/lib/rappels";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Called by the scheduled job (vercel.json, "crons"), Monday to Friday only:
 * sends "Tu n'as pas encore commandé." to every phone that asked and has not ordered today.
 * Only the scheduler knows CRON_SECRET (Vercel sends it as a Bearer token).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Non autorisé", { status: 401 });

  const cle = process.env.NEXT_PUBLIC_VAPID_CLE;
  const privee = process.env.VAPID_CLE_PRIVEE;
  if (!cle || !privee) return Response.json({ erreur: "Clés VAPID manquantes" }, { status: 500 });

  webpush.setVapidDetails(process.env.VAPID_CONTACT || "https://sama-agn.vercel.app", cle, privee);
  const message = JSON.stringify({ titre: "Sama Agn", texte: "Tu n'as pas encore commandé.", url: "/" });

  const cibles = await aRappeler(jourDakar());
  let envoyes = 0;
  let retires = 0;
  await Promise.all(
    cibles.map(async (c) => {
      try {
        await webpush.sendNotification(c, message, { TTL: 60 * 60, urgency: "high", topic: "rappel" });
        envoyes++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        // The phone uninstalled the app or turned notifications off: forget it.
        if (code === 404 || code === 410) {
          await desabonner(c.endpoint).catch(() => {});
          retires++;
        } else console.error("rappel", code, (e as Error).message);
      }
    }),
  );
  return Response.json({ envoyes, retires, cibles: cibles.length });
}
