import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { diagnostic } from "@/lib/diagnostics";
import { authCookieName } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { checkReconnectedSession, readSessionAccess } from "./store";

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
    const profile = await readSessionAccess(data.user.id);
    if (profile?.state === "disabled") return { status: "disabled" } as const;
    if (profile?.reconnect_after) {
      const { data: token, error: tokenError } = await supabase.auth.getClaims();
      if (tokenError && (!tokenError.status || tokenError.status >= 500 || tokenError.status === 429)) {
        return { status: "unavailable" } as const;
      }
      const sessionId = token?.claims.session_id;
      if (tokenError || token?.claims.sub !== data.user.id ||
          typeof sessionId !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(sessionId) ||
          !await checkReconnectedSession(data.user.id, sessionId)) {
        return { status: "signed-out" } as const;
      }
    }
    return { status: "verified", userId: data.user.id } as const;
  } catch {
    return { status: "unavailable" } as const;
  }
}

export async function requireInternalIdentity() {
  const identity = await verifiedIdentity();
  if (identity.status !== "verified") {
    diagnostic(identity.status === "unavailable" ? "acces.indisponible" : "acces.refuse",
      identity.status === "unavailable" ? "error" : "warn");
  }
  if (identity.status === "signed-out") redirect("/connexion?session=requise");
  if (identity.status !== "verified") redirect("/interne/acces");
  return identity.userId;
}
