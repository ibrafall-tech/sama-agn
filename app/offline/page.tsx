import { AssietteScene, Logo } from "@/components/icones";

export const dynamic = "force-static";
export const metadata = { title: "Pas de connexion · Sama Agn" };

export default function HorsLigne() {
  return (
    <main className="page page-etat">
      <Logo />
      <div className="etat-centre">
        <AssietteScene etat="attente" className="etat-grande" />
        <h1 className="h-moyen">Pas de connexion</h1>
        <p className="discret">Vérifie le Wi-Fi ou les données mobiles.</p>
        <a className="btn btn-principal" href="/">
          Réessayer
        </a>
      </div>
    </main>
  );
}
