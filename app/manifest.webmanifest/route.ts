/** The colleagues' app. A route (not app/manifest.ts) so that /chef can point to its own manifest. */
export const dynamic = "force-static";

export function GET() {
  return Response.json(
    {
      id: "/",
      name: "Sama Agn",
      short_name: "Sama Agn",
      description: "Le déjeuner du bureau : écris ton nom et ta commande, c'est envoyé.",
      lang: "fr",
      start_url: "/",
      scope: "/",
      display: "standalone",
      orientation: "portrait",
      background_color: "#f1f8f8",
      theme_color: "#13808a",
      categories: ["food", "productivity"],
      icons: [
        { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/icons/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
