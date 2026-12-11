"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { isEmail } from "@/lib/deposit/fields";
import {
  areAccountEmailsEnabled, changeLinkedPassword, linkCookie, linkLifetime, linkPath,
  readLinkSession, sendPasswordRecovery, verifyAccountLink,
} from "@/lib/internal/account-links";
import { finishLogin, reserveLogin } from "@/lib/internal/store";

export async function requestPasswordLink(_previous: string, form: FormData) {
  const raw = form.get("email");
  if (typeof raw !== "string" || raw.length > 254 || !isEmail(raw.trim())) return "invalid";
  const email = raw.trim().toLowerCase();
  if (areAccountEmailsEnabled()) {
    const requestHeaders = await headers();
    after(async () => {
      try {
        const reservation = await reserveLogin(requestHeaders, email, true);
        if (reservation.retryAfter) return;
        try {
          await sendPasswordRecovery(null, email, null);
        } finally {
          await finishLogin(reservation.id, true);
        }
      } catch {
        console.error("La récupération de compte n’a pas pu être traitée.");
      }
    });
  }
  return "requested";
}

function temporaryCookie(maxAge: number) {
  return { path: linkPath, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, maxAge };
}

export async function confirmAccountLink(_previous: string, form: FormData) {
  const hash = form.get("token");
  const type = form.get("type");
  if (typeof hash !== "string" || !/^[\w-]{20,200}$/.test(hash) || (type !== "invite" && type !== "recovery")) return "expired";
  try {
    const result = await verifyAccountLink(hash, type);
    if (result === "expired" || result === "unavailable") return result;
    (await cookies()).set(linkCookie, result, temporaryCookie(linkLifetime));
  } catch {
    return "unavailable";
  }
  redirect(linkPath);
}

export async function saveLinkedPassword(_previous: string, form: FormData) {
  const password = form.get("password");
  if (typeof password !== "string" || password.length < 12 || password.length > 72 ||
      Buffer.byteLength(password, "utf8") > 72 || password !== form.get("confirmation")) return "invalid";
  const store = await cookies();
  const session = readLinkSession(store.get(linkCookie)?.value);
  if (!session) return "expired";
  try {
    const result = await changeLinkedPassword(session, password);
    if (result !== "saved") return result;
    store.set(linkCookie, "", temporaryCookie(0));
  } catch {
    return "unavailable";
  }
  redirect("/connexion?mot-de-passe=modifie");
}
