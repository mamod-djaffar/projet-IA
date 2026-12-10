import type { ReactNode } from "react";
import { logout } from "@/app/connexion/actions";
import SupportContact from "@/app/support-contact";
import { listHref } from "@/lib/internal/contracts";
import PrivateSnapshot from "./private-snapshot";

export default function InternalFrame({ children }: { children: ReactNode }) {
  return (
    <PrivateSnapshot>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <header className="internal-header">
        <div><span className="brand">Nova Services</span><p className="internal-context">Espace collaborateurs</p></div>
        <nav aria-label="Espace interne"><a href={listHref(false)} aria-current="page">Demandes</a></nav>
        <form action={logout}><button className="secondary-action" type="submit">Se déconnecter</button></form>
      </header>
      <main className="requests-page" id="contenu" tabIndex={-1}>
        {children}
        <SupportContact />
      </main>
    </PrivateSnapshot>
  );
}
