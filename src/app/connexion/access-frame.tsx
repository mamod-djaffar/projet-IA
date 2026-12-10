import type { ReactNode } from "react";
import Link from "next/link";
import SupportContact from "../support-contact";

export default function AccessFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <header className="site-header"><span className="brand">Nova Services</span><span>Espace collaborateurs</span></header>
      <main className="access-page" id="contenu" tabIndex={-1}>
        <section className="panel access-panel">{children}</section>
        <SupportContact />
        <Link className="public-return" href="/" prefetch={false}>Retour au formulaire public</Link>
      </main>
    </>
  );
}
