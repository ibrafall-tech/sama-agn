import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SwRegister } from "@/components/sw-register";

// Self-hosted at build time: no request to Google, no text jumping when the font arrives.
const police = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--police",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://sama-agn.vercel.app"),
  title: "Sama Agn",
  description: "Le déjeuner du bureau : écris ton nom et ta commande, c'est envoyé.",
  applicationName: "Sama Agn",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Sama Agn", statusBarStyle: "default" },
  formatDetection: { telephone: false, email: false, address: false },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/192", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#13808a",
  colorScheme: "light",
  // Android: the page shrinks above the keyboard instead of being covered by it.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={police.variable}>
      <body>
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
