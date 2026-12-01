import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Sama Agn",
    short_name: "Sama Agn",
    description: "Les repas commandés ensemble : un lien, un code, chacun choisit, une seule commande au restaurant.",
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f1f8f8",
    theme_color: "#168d97",
    categories: ["food", "productivity"],
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "Espace organisateur", url: "/gestion", icons: [{ src: "/icons/192", sizes: "192x192" }] }],
  };
}
