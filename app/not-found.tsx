import { Logo } from "@/components/icones";

export const metadata = { title: "Page introuvable · Sama Agn", robots: { index: false } };

export default function Introuvable() {
  return (
    <main className="page centre">
      <Logo />
      <p className="code-erreur num" aria-hidden="true">404</p>
      <h1 className="h-moyen">Cette page n&apos;existe pas</h1>
      <a className="btn btn-principal" href="/">
        Passer une commande
      </a>
    </main>
  );
}
