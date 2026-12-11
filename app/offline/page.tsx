export const dynamic = "force-static";

export default function Offline() {
  return (
    <main className="page centre">
      <h1>Pas de connexion</h1>
      <p className="muted">Vérifie le Wi-Fi ou les données mobiles.</p>
      <a className="btn" href="/" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>Réessayer</a>
    </main>
  );
}
