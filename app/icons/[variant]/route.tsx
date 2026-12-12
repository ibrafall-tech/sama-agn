import { ImageResponse } from "next/og";

/**
 * App icons drawn in code, with exactly the logo's plate (components/icones.tsx: r 23 / rim 16.25 / mango 9 on 48):
 * a lagoon-turquoise tile, a white plate seen from above, a pale rim, a mango centre.
 * "plate" is the plate's diameter relative to the icon; the maskable one keeps it inside the 80 % safe circle.
 */
const VARIANTS = {
  "192": { size: 192, radius: 0.22, plate: 0.68 },
  "512": { size: 512, radius: 0.22, plate: 0.68 },
  maskable: { size: 512, radius: 0, plate: 0.56 },
  apple: { size: 180, radius: 0, plate: 0.66 },
  // Android's small status-bar icon: only its shape counts, so a white plate on transparent.
  badge: { size: 96, radius: 0, plate: 0.9 },
} as const;

type Variant = keyof typeof VARIANTS;

export const dynamic = "force-static";

export function generateStaticParams() {
  return Object.keys(VARIANTS).map((variant) => ({ variant }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  const v = VARIANTS[(variant in VARIANTS ? variant : "512") as Variant];
  const s = v.size;
  const d = Math.round(s * v.plate);
  if (variant === "badge")
    return new ImageResponse(
      (
        <div style={{ width: s, height: s, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width={d} height={d} viewBox="1 1 46 46">
            <circle cx="24" cy="24" r="21" fill="none" stroke="#ffffff" strokeWidth="4" />
            <circle cx="24" cy="24" r="10" fill="#ffffff" />
          </svg>
        </div>
      ),
      { width: s, height: s },
    );
  return new ImageResponse(
    (
      <div style={{ width: s, height: s, display: "flex", alignItems: "center", justifyContent: "center", background: "#13808a", borderRadius: Math.round(s * v.radius) }}>
        <svg width={d} height={d} viewBox="1 1 46 46">
          <circle cx="24" cy="24" r="23" fill="#ffffff" />
          <circle cx="24" cy="24" r="16.25" fill="none" stroke="#cdeaec" strokeWidth="2.5" />
          <circle cx="24" cy="24" r="9" fill="#ffb84d" />
        </svg>
      </div>
    ),
    { width: s, height: s },
  );
}
