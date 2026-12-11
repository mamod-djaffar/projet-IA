import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { areAccountEmailsEnabled } from "@/lib/internal/account-links";
import AccessFrame from "../access-frame";
import AccountLinkForm from "../account-link-form";

async function RecoveryScreen() {
  await connection();
  return <AccessFrame>
    <h1>Réinitialiser mon mot de passe</h1>
    {areAccountEmailsEnabled() ? <AccountLinkForm mode="request" />
      : <p role="status">La récupération par email est momentanément indisponible. Contactez le support.</p>}
    <p><Link href="/connexion">Retour à la connexion</Link></p>
  </AccessFrame>;
}

export default function RecoveryPage() {
  return <Suspense fallback={<main className="access-page" role="status">Chargement…</main>}>
    <RecoveryScreen />
  </Suspense>;
}
