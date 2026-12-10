import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { authCookieName, authCookieOptions, authFetch, getSupabaseServerConfig } from "./config";

export async function createClient() {
  const { url, key } = getSupabaseServerConfig();
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookieOptions: authCookieOptions,
    global: { fetch: authFetch },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Les Server Components ne peuvent pas écrire les cookies.
          // Le proxy transmet les sessions rafraîchies au navigateur.
        }
      },
    },
  });
}

export async function clearSessionCookies() {
  const store = await cookies();
  for (const { name } of store.getAll()) {
    if (name === authCookieName || name.startsWith(`${authCookieName}.`)) store.delete(name);
  }
}
