import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { authFetch, getSupabaseServerConfig } from "@/lib/supabase/config";
import { asInternalUser } from "./store";
import type { AdminResult } from "./admin";
import type { InternalRole } from "./contracts";

type LinkFlow = "invite" | "recovery";
type LinkSession = { access: string; refresh: string; flow: LinkFlow; expires: number };
type InviteReservation = {
  result: "reserved" | "wait" | "duplicate" | "missing" | "forbidden" | "invalid";
  marker: string;
  command: string;
  confirmed: boolean;
};

export const linkCookie = "nova-compte-provisoire";
export const linkPath = "/connexion/mot-de-passe";
export const linkLifetime = 600;

export function areAccountEmailsEnabled() {
  return process.env.NOVA_AUTH_EMAIL_ENABLED === "1";
}

function config() {
  if (!areAccountEmailsEnabled()) throw new Error("Les emails de compte sont désactivés.");
  const { url, key } = getSupabaseServerConfig();
  const site = new URL(process.env.NOVA_AUTH_SITE_URL ?? "");
  const local = process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(site.hostname);
  if ((site.protocol !== "https:" && !(local && site.protocol === "http:")) || site.username || site.password) {
    throw new Error("L’adresse publique des liens de compte doit utiliser HTTPS.");
  }
  const secret = process.env.NOVA_AUTH_LINK_SECRET ?? "";
  if (!/^[a-f0-9]{64}$/i.test(secret)) throw new Error("Le secret des liens de compte est absent ou invalide.");
  return { url, key, secret: Buffer.from(secret, "hex"), redirectTo: new URL(linkPath, site).href };
}

function authClient(admin = false) {
  const settings = config();
  const key = admin ? process.env.NOVA_AUTH_ADMIN_SECRET_KEY : settings.key;
  if (!key) throw new Error("La clé serveur des invitations est absente.");
  const client = createClient(settings.url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { fetch: authFetch },
  });
  return { auth: client.auth, redirectTo: settings.redirectTo };
}

async function recoveryAddress(userId: string | null, email: string | null, target: string | null) {
  // La recherche publique passe par le rôle interne, sans identité de session.
  return asInternalUser(userId, "read", async (db) => {
    const { rows: [row] } = await db.query<{ email: string | null }>(
      "SELECT nova.password_recovery_address($1, $2) AS email", [email, target],
    );
    return row.email;
  });
}

export async function sendPasswordRecovery(userId: string | null, email: string | null, target: string | null) {
  const { auth, redirectTo } = authClient();
  const address = await recoveryAddress(userId, email, target);
  if (!address) return false;
  const { error } = await auth.resetPasswordForEmail(address, { redirectTo });
  return !error;
}

export async function inviteTeamMember(userId: string, email: string, role: InternalRole, retry: boolean): Promise<AdminResult> {
  const { auth, redirectTo } = authClient(true);
  const { auth: recovery } = authClient();
  const reservation = await asInternalUser(userId, "write", async (db) => {
    const { rows: [row] } = await db.query<InviteReservation>("SELECT * FROM nova.reserve_team_invite($1, $2, $3)", [email, role, retry]);
    return row;
  });
  if (reservation.result !== "reserved") return reservation.result;

  let sent = false;
  try {
    const result = reservation.confirmed ? await recovery.resetPasswordForEmail(email, { redirectTo })
      : await auth.admin.inviteUserByEmail(email, { redirectTo, data: { nova_invitation: reservation.marker } });
    sent = !result.error;
  } finally {
    const stored = await asInternalUser(userId, "write", async (db) => {
      const { rows: [row] } = await db.query<{ stored: boolean }>(
        "SELECT nova.finish_team_invite($1, $2) AS stored", [email, reservation.command],
      );
      return row.stored;
    });
    if (!stored) sent = false;
  }
  return sent ? "saved" : "email-unavailable";
}

export function protectLinkSession(session: LinkSession) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", config().secret, nonce);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(session), "utf8"), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), encrypted]).toString("base64url");
}

export function readLinkSession(cookie?: string): LinkSession | null {
  if (!cookie || cookie.length > 3900 || !/^[\w-]+$/.test(cookie)) return null;
  try {
    const encrypted = Buffer.from(cookie, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", config().secret, encrypted.subarray(0, 12));
    decipher.setAuthTag(encrypted.subarray(12, 28));
    const session = JSON.parse(Buffer.concat([decipher.update(encrypted.subarray(28)), decipher.final()]).toString("utf8")) as LinkSession;
    return session.expires > Date.now() ? session : null;
  } catch {
    return null;
  }
}

export async function verifyAccountLink(hash: string, flow: LinkFlow) {
  const { auth } = authClient();
  const { data, error } = await auth.verifyOtp({ token_hash: hash, type: flow });
  if (error || !data.session) return error?.status === 429 || (error && (!error.status || error.status >= 500)) ? "unavailable" : "expired";
  const value = protectLinkSession({
    access: data.session.access_token,
    refresh: data.session.refresh_token,
    flow,
    expires: Date.now() + linkLifetime * 1000,
  });
  return value.length <= 3900 ? value : "unavailable";
}

export async function changeLinkedPassword(session: LinkSession, password: string) {
  const { auth } = authClient();
  const signedIn = await auth.setSession({ access_token: session.access, refresh_token: session.refresh });
  if (signedIn.error || !signedIn.data.user) return "expired";
  const user = signedIn.data.user;
  const { data: token, error: tokenError } = await auth.getClaims();
  const sessionId = token?.claims.session_id;
  if (tokenError || token?.claims.sub !== user.id || typeof sessionId !== "string" ||
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(sessionId)) return "expired";
  const allowed = await asInternalUser(user.id, "write", async (db) => {
    const { rows: [row] } = await db.query<{ allowed: boolean }>(
      "SELECT nova.prepare_team_password($1, $2) AS allowed", [session.flow, sessionId],
    );
    return row.allowed;
  });
  if (!allowed) return "expired";

  const { error } = await auth.updateUser({ password });
  // Une reprise après une coupure entre Auth et la base peut retrouver le même mot de passe déjà enregistré.
  if (error && error.code !== "same_password") {
    return error.code === "weak_password" || error.code === "validation_failed" ? "password-rejected" : "unavailable";
  }
  const completed = await asInternalUser(user.id, "write", async (db) => {
    const { rows: [row] } = await db.query<{ completed: boolean }>(
      "SELECT nova.complete_team_password($1, $2) AS completed", [session.flow, sessionId],
    );
    return row.completed;
  });
  if (!completed) return "expired";
  await auth.signOut({ scope: "local" }).catch(() => undefined);
  return "saved";
}
