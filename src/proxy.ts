import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const response = await updateSession(request);
  response.headers.set("Cache-Control", "private, no-store, max-age=0, must-revalidate");
  // Next.js vérifie l’origine même quand le navigateur envoie le formulaire avant le chargement du JavaScript.
  response.headers.set("Referrer-Policy", "same-origin");
  return response;
}

export const config = {
  matcher: ["/connexion", "/interne/:path*"],
};
