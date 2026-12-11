import { Logo } from "@/components/icones";

export default function ChefIntrouvable() {
  return (
    <main className="page centre">
      <Logo />
      <p className="code-erreur num" aria-hidden="true">404</p>
      <h1 className="h-moyen">Ce n&apos;est pas le bon mot</h1>
      <p className="discret">Vérifie le mot du chef et réessaie.</p>
      <a className="btn btn-principal" href="/chef">
        Entrer le mot du chef
      </a>
    </main>
  );
}
