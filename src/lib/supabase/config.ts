export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase : renseignez NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY dans .env.local, puis redémarrez Next.js.",
    );
  }

  return { url, key };
}

export function getSupabaseServerConfig() {
  const url = process.env.NOVA_AUTH_URL || (process.env.NODE_ENV === "production" ? "" : process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Renseignez NOVA_AUTH_URL et NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY pour l’accès interne.");
  return { url, key };
}

export const authCookieName = "nova-session";

export const authCookieOptions = {
  name: authCookieName,
  path: "/",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
};

export const authFetch: typeof fetch = (input, init) => {
  const timeout = AbortSignal.timeout(8000);
  const upstream = init?.signal ?? (input instanceof Request ? input.signal : null);
  return fetch(input, { ...init, cache: "no-store", signal: upstream ? AbortSignal.any([upstream, timeout]) : timeout });
};
