import { Logo } from "@/components/icones";

export const dynamic = "force-static";
export const metadata = { title: "Pas de connexion · Sama Agn" };

export default function HorsLigne() {
  return (
    <main className="page centre">
      <Logo />
      <div className="vide-assiette" aria-hidden="true">
        <i />
      </div>
      <h1 className="h-moyen">Pas de connexion</h1>
      <p className="discret">Vérifie le Wi-Fi ou les données mobiles.</p>
      <a className="btn btn-principal" href="/">
        Réessayer
      </a>
    </main>
  );
}
