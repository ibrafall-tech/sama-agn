import { AssietteScene, Logo } from "@/components/icones";

export const metadata = { title: "Page introuvable · Sama Agn", robots: { index: false } };

export default function Introuvable() {
  return (
    <main className="page page-etat">
      <Logo />
      <div className="etat-centre">
        <AssietteScene etat="glisse" className="etat-grande" />
        <h1 className="h-moyen">Cette page n&apos;existe pas</h1>
        <p className="discret">Le plat a glissé. Reviens à l&apos;accueil.</p>
        <a className="btn btn-principal" href="/">
          Passer une commande
        </a>
      </div>
    </main>
  );
}
