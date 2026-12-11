"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { loginInput, type LoginResult } from "@/lib/internal/contracts";
import { finishLogin, readInternalProfile, reserveLogin } from "@/lib/internal/store";
import { clearSessionCookies, createClient } from "@/lib/supabase/server";

export async function login(_previous: LoginResult, form: FormData): Promise<LoginResult> {
  const credentials = loginInput(form);
  if (!credentials) return { status: "invalid" };

  try {
    const supabase = await createClient();
    const reservation = await reserveLogin(await headers(), credentials.email);
    if (reservation.retryAfter) return { status: "limited", retryAfter: reservation.retryAfter };

    let failed = false;
    try {
      const { data, error } = await supabase.auth.signInWithPassword(credentials);
      failed = !!error && !!error.status && error.status < 500 && error.status !== 429;
      if (failed) return { status: "invalid" };
      if (error || !data.session || !data.user) return { status: "unavailable" };
      if ((await readInternalProfile(data.user.id))?.state === "disabled") {
        try { await supabase.auth.signOut({ scope: "local" }); }
        finally { await clearSessionCookies(); }
        return { status: "disabled" };
      }
    } finally {
      await finishLogin(reservation.id, failed);
    }
  } catch {
    await clearSessionCookies();
    console.error("Le service de connexion interne n’a pas pu terminer l’opération.");
    return { status: "unavailable" };
  }

  redirect("/interne/demandes");
}

export async function logout() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });
  } finally {
    await clearSessionCookies();
    redirect("/connexion");
  }
}
