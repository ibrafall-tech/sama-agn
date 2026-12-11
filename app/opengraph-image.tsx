import { ImageResponse } from "next/og";

/** The picture WhatsApp shows when the link is shared: the header band, in big, with its plate. */
export const alt = "Sama Agn, le déjeuner du bureau";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default function ImagePartage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#13808a", color: "#fff", overflow: "hidden" }}>
        {/* The big plate, cut by the corner, exactly like on the phone. */}
        <svg width="700" height="700" viewBox="0 0 48 48" style={{ position: "absolute", right: -230, top: -170 }}>
          <circle cx="24" cy="24" r="23" fill="#2a96a0" />
          <circle cx="24" cy="24" r="16.25" fill="none" stroke="#3fa7b0" strokeWidth="1.4" />
          <circle cx="24" cy="24" r="9" fill="#ffb84d" />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 80px", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <svg width="76" height="76" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="23" fill="#ffffff" />
              <circle cx="24" cy="24" r="16.25" fill="none" stroke="#cdeaec" strokeWidth="2.5" />
              <circle cx="24" cy="24" r="9" fill="#ffb84d" />
            </svg>
            <span style={{ fontSize: 48, fontWeight: 700, letterSpacing: -1 }}>Sama Agn</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <span style={{ fontSize: 92, fontWeight: 700, letterSpacing: -3, lineHeight: 1.02 }}>Le déjeuner</span>
            <span style={{ fontSize: 92, fontWeight: 700, letterSpacing: -3, lineHeight: 1.02 }}>du bureau</span>
            <span style={{ fontSize: 38, color: "#e3f4f5", marginTop: 14 }}>Ton nom, ta commande, c&apos;est envoyé.</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
