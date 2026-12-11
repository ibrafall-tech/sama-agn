/** The chef's own app: installed from his screen, it opens /chef, which remembers his word. */
export const dynamic = "force-static";

export function GET() {
  return Response.json(
    {
      id: "/chef",
      name: "Sama Agn · Chef",
      short_name: "Chef",
      description: "Les commandes du jour, en direct.",
      lang: "fr",
      start_url: "/chef",
      scope: "/chef",
      display: "standalone",
      orientation: "portrait",
      background_color: "#f1f8f8",
      theme_color: "#168d97",
      icons: [
        { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/icons/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
