/** Small line icons, drawn inline: no request, no font, they follow the text colour. */
type P = { size?: number; className?: string };

function Svg({ size = 22, className, children }: P & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={className}>
      {children}
    </svg>
  );
}

export const IconeEnvoyer = (p: P) => (
  <Svg {...p}>
    <path d="M5 12h13" />
    <path d="m13 6 6 6-6 6" />
  </Svg>
);

export const IconeCoche = (p: P) => (
  <Svg {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Svg>
);

export const IconeRefaire = (p: P) => (
  <Svg {...p}>
    <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
    <path d="M3 4v4.5h4.5" />
  </Svg>
);

export const IconeCroix = (p: P) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
);

export const IconeCloche = (p: P) => (
  <Svg {...p}>
    <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" />
    <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
  </Svg>
);

export const IconeImprimer = (p: P) => (
  <Svg {...p}>
    <path d="M7 9V3.5h10V9" />
    <rect x="3.5" y="9" width="17" height="8" rx="2" />
    <path d="M7 14h10v6.5H7z" />
  </Svg>
);

export const IconePartager = (p: P) => (
  <Svg {...p}>
    <path d="M12 3.5v11" />
    <path d="m7.5 8 4.5-4.5L16.5 8" />
    <path d="M5 13v5.5A2 2 0 0 0 7 20.5h10a2 2 0 0 0 2-2V13" />
  </Svg>
);

/**
 * The plate seen from above: the one drawing of Sama Agn.
 * Same geometry everywhere (logo, header, app icon): a white plate, a pale rim, a mango centre.
 * Colours come from CSS variables so the plate can sit on turquoise, on white or in the dark.
 */
export function Assiette({ size = 32, className }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false" className={className}>
      <circle className="assiette-fond" cx="24" cy="24" r="23" />
      <circle className="assiette-lisere" cx="24" cy="24" r="16.25" fill="none" strokeWidth="2.5" />
      <circle className="assiette-mets" cx="24" cy="24" r="9" />
    </svg>
  );
}

/**
 * The "Baax na !" moment: the same plate, the mango drops in, the plate takes the blow,
 * a ring echoes the rim, then the tick is drawn. Pure CSS, under 600 ms.
 */
export function AssietteServie() {
  return (
    <span className="servie" aria-hidden="true">
      <span className="servie-onde" />
      <svg viewBox="0 0 48 48" focusable="false">
        <g className="servie-plat">
          <circle className="assiette-fond" cx="24" cy="24" r="23" />
          <circle className="assiette-lisere" cx="24" cy="24" r="16.25" fill="none" strokeWidth="2.5" />
        </g>
        <g className="servie-chute">
          <circle className="servie-mets" cx="24" cy="24" r="9" />
        </g>
        <path className="servie-coche" d="M19.8 24.4l2.9 2.9 5.6-5.8" fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/**
 * The plate tells the state, always with the same drawing:
 * "vide" nobody has ordered yet · "attente" the mango hangs above, waiting for the network ·
 * "glisse" the mango rolled off the plate (page not found).
 */
export function AssietteScene({ etat, className }: { etat: "vide" | "attente" | "glisse"; className?: string }) {
  return (
    <span className={`scene scene-${etat} ${className ?? ""}`} aria-hidden="true">
      <svg viewBox="0 0 48 48" focusable="false">
        <circle className="assiette-fond" cx="24" cy="24" r="23" />
        <circle className="assiette-lisere" cx="24" cy="24" r="16.25" fill="none" strokeWidth="2.5" />
        {etat === "attente" && <circle className="scene-mets" cx="24" cy="-6" r="9" />}
        {etat === "glisse" && <circle className="scene-mets" cx="47" cy="41" r="9" />}
      </svg>
    </span>
  );
}

export const IconeAlerte = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5.5" />
    <path d="M12 16.5h.01" />
  </Svg>
);

export function Logo() {
  return (
    <span className="logo">
      <Assiette className="logo-assiette" />
      Sama Agn
    </span>
  );
}
