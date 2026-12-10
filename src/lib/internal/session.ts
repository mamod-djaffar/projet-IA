import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { authCookieName } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function verifiedIdentity() {
  // Le SDK Auth consulte l’horloge. Le contrôle doit être hors du prérendu
  // et le signal de Next.js ne doit pas être intercepté par le traitement d’erreur.
  await connection();
  try {
    const stored = await cookies();
    if (!stored.getAll().some(({ name }) => name === authCookieName || name.startsWith(`${authCookieName}.`))) {
      return { status: "signed-out" } as const;
    }
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error?.name === "AuthSessionMissingError") return { status: "signed-out" } as const;
    if (error && (!error.status || error.status >= 500 || error.status === 429)) return { status: "unavailable" } as const;
    if (!data.user || error) return { status: "signed-out" } as const;
    return { status: "verified", userId: data.user.id } as const;
  } catch {
    return { status: "unavailable" } as const;
  }
}

export async function requireInternalIdentity() {
  const identity = await verifiedIdentity();
  if (identity.status === "signed-out") redirect("/connexion?session=requise");
  if (identity.status === "unavailable") redirect("/interne/acces");
  return identity.userId;
}
