import { Suspense } from "react";
import { connection } from "next/server";
import AccessFrame from "./access-frame";
import LoginForm from "./login-form";

type Props = { searchParams: Promise<{ session?: string }> };

async function LoginScreen({ searchParams }: Props) {
  await connection();
  const { session } = await searchParams;
  return (
    <AccessFrame>
      <h1>Connexion à l’espace interne</h1>
      {session === "requise" && <p className="access-info" role="status">Connectez-vous ou reconnectez-vous pour accéder aux demandes.</p>}
      <LoginForm />
    </AccessFrame>
  );
}

export default function LoginPage(props: Props) {
  return <Suspense fallback={<main className="access-page" role="status">Chargement de la connexion…</main>}><LoginScreen {...props} /></Suspense>;
}
