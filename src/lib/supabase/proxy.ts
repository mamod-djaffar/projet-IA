import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authCookieOptions, authFetch, getSupabaseServerConfig } from "./config";

export async function updateSession(request: NextRequest) {
  let settings;
  try {
    settings = getSupabaseServerConfig();
  } catch {
    return NextResponse.next({ request });
  }
  const { url, key } = settings;
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookieOptions: authCookieOptions,
    global: { fetch: authFetch },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }

        const previousResponse = response;
        response = NextResponse.next({ request });

        for (const cookie of previousResponse.cookies.getAll()) {
          response.cookies.set(cookie);
        }

        for (const name of ["cache-control", "expires", "pragma"]) {
          const value = previousResponse.headers.get(name);
          if (value !== null) response.headers.set(name, value);
        }

        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }

        // Ne jamais mettre en cache une réponse qui renouvelle une session.
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  // Renouvelle les cookies. Les écrans vérifient ensuite la session et les droits.
  try {
    await supabase.auth.getClaims();
  } catch {
    // L'écran traite l'indisponibilité sans exposer de détails du fournisseur.
  }

  return response;
}
