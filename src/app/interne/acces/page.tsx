import { Suspense } from "react";
import { redirect } from "next/navigation";
import AccessFrame from "@/app/connexion/access-frame";
import { logout } from "@/app/connexion/actions";
import { profileAccess } from "@/lib/internal/contracts";
import { verifiedIdentity } from "@/lib/internal/session";
import { readInternalProfile } from "@/lib/internal/store";

type Props = { searchParams: Promise<{ motif?: string }> };

async function AccessScreen({ searchParams }: Props) {
  const identity = await verifiedIdentity();
  if (identity.status === "signed-out") redirect("/connexion?session=requise");

  const result = identity.status === "verified"
    ? await readInternalProfile(identity.userId).then((profile) => profileAccess(profile)).catch(() => "unavailable" as const)
    : identity.status;
  const adminOnly = (await searchParams).motif === "interdit";
  return (
    <AccessFrame>
      <h1>{result === "unavailable" ? "Espace interne indisponible" : "Accès à l’espace interne"}</h1>
      <p className="access-info" role="status">
        {result === "disabled" ? "Votre compte est désactivé. Contactez le support." :
          result === "unavailable" ? "Impossible de vérifier l’accès pour le moment. Réessayez dans quelques instants." :
            result === "allowed" && adminOnly ? "Cette page est réservée aux administrateurs." : "Vous ne pouvez pas accéder à cet espace."}
      </p>
      {result === "allowed" && (
        // eslint-disable-next-line @next/next/no-html-link-for-pages -- Revérifier la session par une navigation complète.
        <a className="secondary-action" href="/interne/demandes">Revenir aux demandes</a>
      )}
      {(identity.status === "verified" || identity.status === "disabled") && <form action={logout} className="form-actions"><button type="submit">Se déconnecter</button></form>}
    </AccessFrame>
  );
}

export default function AccessPage(props: Props) {
  return <Suspense fallback={<main className="access-page" role="status">Vérification de l’accès…</main>}><AccessScreen {...props} /></Suspense>;
}
