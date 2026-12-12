import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { PoolClient } from "pg";
import { diagnostic } from "@/lib/diagnostics";
import { authCookieName } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "./contracts";
import { asInternalUser, checkReconnectedSession, readSessionProfile } from "./store";

type SessionRead<T> = (client: PoolClient, profile: Profile | undefined) => Promise<T>;

export async function verifiedIdentity<T = undefined>(read?: SessionRead<T>) {
  // Le SDK Auth consulte l’horloge. Le contrôle doit être hors du prérendu
  // et le signal de Next.js ne doit pas être intercepté par le traitement d’erreur.
  await connection();
  let source: "auth" | "sql" = "auth";
  try {
    const stored = await cookies();
    if (!stored.getAll().some(({ name }) => name === authCookieName || name.startsWith(`${authCookieName}.`))) {
      return { status: "signed-out" } as const;
    }
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error?.name === "AuthSessionMissingError") return { status: "signed-out" } as const;
    if (error && (!error.status || error.status >= 500 || error.status === 429)) return { status: "unavailable", source } as const;
    if (!data.user || error) return { status: "signed-out" } as const;
    source = "sql";
    const userId = data.user.id;
    return await asInternalUser(userId, "read", async (client) => {
      const profile = await readSessionProfile(client, userId);
      if (profile?.state === "disabled") return { status: "disabled" } as const;
      if (profile?.reconnect_after) {
        source = "auth";
        const { data: token, error: tokenError } = await supabase.auth.getClaims();
        if (tokenError && (!tokenError.status || tokenError.status >= 500 || tokenError.status === 429)) {
          return { status: "unavailable", source } as const;
        }
        const sessionId = token?.claims.session_id;
        if (tokenError || token?.claims.sub !== userId ||
            typeof sessionId !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(sessionId)) {
          return { status: "signed-out" } as const;
        }
        source = "sql";
        if (!await checkReconnectedSession(client, sessionId)) return { status: "signed-out" } as const;
      }
      return { status: "verified", userId, profile, result: read ? await read(client, profile) : undefined } as const;
    });
  } catch {
    return { status: "unavailable", source } as const;
  }
}

async function requireVerified<T>(read?: SessionRead<T>) {
  const identity = await verifiedIdentity(read);
  if (identity.status !== "verified") {
    diagnostic(identity.status === "unavailable" ? `acces.indisponible.${identity.source}` : "acces.refuse",
      identity.status === "unavailable" ? "error" : "warn");
  }
  if (identity.status === "signed-out") redirect("/connexion?session=requise");
  if (identity.status !== "verified") redirect("/interne/acces");
  return identity;
}

export async function requireInternalIdentity() {
  return (await requireVerified()).userId;
}

export async function readAsVerifiedIdentity<T>(read: SessionRead<T>) {
  return (await requireVerified(read)).result;
}
