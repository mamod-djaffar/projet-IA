import { Suspense } from "react";
import { connection } from "next/server";
import { emailLink } from "@/lib/deposit/fields";
import { readPublicSettings } from "@/lib/deposit/store";
import { readPrivacyNotice } from "@/lib/deposit/privacy-notice";
import { diagnostic } from "@/lib/diagnostics";
import DepositForm from "./deposit-form";
import DepositPrivacyNotice from "./privacy-notice";

async function getSettings() {
  try {
    return await readPublicSettings();
  } catch {
    console.error("Impossible de charger les paramètres publics du dépôt.");
    return null;
  }
}

async function PublicDeposit() {
  await connection();
  const [settings, notice] = await Promise.all([
    getSettings(),
    readPrivacyNotice().catch(() => {
      diagnostic("confidentialite.notice.indisponible", "error");
      return null;
    }),
  ]);
  if (settings?.categories.length) {
    return <DepositForm {...settings} privacy={<DepositPrivacyNotice notice={notice} supportEmail={settings.supportEmail} />} />;
  }

  return (
    <div className="panel" role="status">
      <h1>Déposer une demande</h1>
      <p>Le formulaire est momentanément indisponible. Réessayez dans quelques instants.</p>
      {settings && <p>Besoin d’aide ? <a href={emailLink(settings.supportEmail)}>{settings.supportEmail}</a></p>}
    </div>
  );
}

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <header className="site-header">
        <span className="brand">Nova Services</span>
        <div className="public-header-links">
          <span>Espace clients et prospects</span>
          {/* Un départ complet déclenche l’avertissement du formulaire. */}
          <a className="public-return" href="/connexion">Espace interne</a>
        </div>
      </header>
      <main className="deposit-page" id="contenu" tabIndex={-1}>
        <Suspense fallback={(
          <div className="panel" role="status">
            Chargement du formulaire…
          </div>
        )}>
          <PublicDeposit />
        </Suspense>
      </main>
    </>
  );
}
