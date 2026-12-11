import type { Metadata } from "next";

// Everything under /chef: private, and an icon of its own on the home screen
// that opens the chef's screen (not the colleagues' page).
export const metadata: Metadata = {
  title: "Sama Agn · Chef",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
  manifest: "/chef/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Chef", statusBarStyle: "default" },
};

export default function LayoutChef({ children }: { children: React.ReactNode }) {
  return children;
}
