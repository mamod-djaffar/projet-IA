import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import AccessFrame from "./access-frame";
import LoginForm from "./login-form";

type Props = { searchParams: Promise<{ session?: string; "mot-de-passe"?: string }> };

async function LoginScreen({ searchParams }: Props) {
  await connection();
  const { session, "mot-de-passe": password } = await searchParams;
  return (
    <AccessFrame>
      <h1>Connexion à l’espace interne</h1>
      {session === "requise" && <p className="access-info" role="status">Connectez-vous ou reconnectez-vous pour accéder aux demandes.</p>}
      {password === "modifie" && <p className="access-info" role="status">Mot de passe enregistré. Connectez-vous pour accéder aux demandes.</p>}
      <LoginForm />
      <p><Link href="/connexion/recuperation">Mot de passe oublié ?</Link></p>
    </AccessFrame>
  );
}

export default function LoginPage(props: Props) {
  return <Suspense fallback={<main className="access-page" role="status">Chargement de la connexion…</main>}><LoginScreen {...props} /></Suspense>;
}
