import { Suspense, type ReactNode } from "react";
import { logout } from "@/app/connexion/actions";
import SupportContact from "@/app/support-contact";
import { listHref } from "@/lib/internal/contracts";
import PrivateSnapshot from "./private-snapshot";

export default function InternalFrame({ children, admin = false, current = "requests" }: {
  children: ReactNode; admin?: boolean; current?: "requests" | "team" | "settings";
}) {
  return (
    <PrivateSnapshot>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <header className="internal-header">
        <div><span className="brand">Nova Services</span><p className="internal-context">Espace collaborateurs</p></div>
        <nav aria-label="Espace interne">
          <a href={listHref(false)} aria-current={current === "requests" ? "page" : undefined}>Demandes</a>
          {admin && <>
            <a href="/interne/utilisateurs" aria-current={current === "team" ? "page" : undefined}>Utilisateurs</a>
            <a href="/interne/parametres" aria-current={current === "settings" ? "page" : undefined}>Paramètres</a>
          </>}
        </nav>
        <form action={logout}><button className="secondary-action" type="submit">Se déconnecter</button></form>
      </header>
      <main className="requests-page" id="contenu" tabIndex={-1}>
        {children}
        <Suspense fallback={null}><SupportContact /></Suspense>
      </main>
    </PrivateSnapshot>
  );
}
