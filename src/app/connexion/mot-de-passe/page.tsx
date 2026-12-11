import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { linkCookie, readLinkSession } from "@/lib/internal/account-links";
import AccessFrame from "../access-frame";
import AccountLinkForm, { ExpiredLink } from "../account-link-form";

type Props = { searchParams: Promise<{ token_hash?: string | string[]; type?: string | string[] }> };

async function PasswordScreen({ searchParams }: Props) {
  await connection();
  const { token_hash: token, type } = await searchParams;
  const session = readLinkSession((await cookies()).get(linkCookie)?.value);
  const hasLink = typeof token === "string" && /^[\w-]{20,200}$/.test(token) && (type === "invite" || type === "recovery");
  return <AccessFrame>
    <h1>{hasLink ? "Confirmer le lien" : "Définir mon mot de passe"}</h1>
    {hasLink ? <AccountLinkForm mode="confirm" token={token} flow={type} />
      : token === undefined && session ? <AccountLinkForm mode="password" />
      : <ExpiredLink invitation={type === "invite"} />}
    <p><Link href="/connexion">Retour à la connexion</Link></p>
  </AccessFrame>;
}

export default function PasswordPage(props: Props) {
  return <Suspense fallback={<main className="access-page" role="status">Chargement…</main>}>
    <PasswordScreen {...props} />
  </Suspense>;
}
