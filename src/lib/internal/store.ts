import "server-only";
import { createHmac, randomUUID } from "node:crypto";
import { escapeLiteral, type PoolClient } from "pg";
import { clientAddress } from "@/lib/database/client-address";
import { databasePool } from "@/lib/database/pool";
import { diagnostic } from "@/lib/diagnostics";
import { pageSize, profileAccess, type ListFilters, type Profile, type RequestStatus, type TreatmentTarget } from "./contracts";

export type RequestSummary = {
  reference: string;
  subject: string;
  name: string;
  category: string;
  status: RequestStatus;
  receivedAt: Date;
};

export type RequestDetail = RequestSummary & { email: string; phone: string; description: string; version: number };
export type RequestEvent = {
  id: string; kind: string; status: RequestStatus; source: string; createdAt: Date;
  previousStatus: RequestStatus | null; actor: string | null; comment: string | null;
};
export type ConfirmationAttempt = {
  id: string;
  startedAt: Date;
  state: "queued" | "sending" | "accepted" | "failed" | "uncertain";
  manualActor: string | null;
  requestedAt: Date | null;
  acceptedAt: Date | null;
  providerAttemptCount: number | null;
  deliveryState: "deferred" | "delivered" | "failed" | null;
  observedAt: Date | null;
};
type ConfirmationAlert = { reason: "uncertain" | "failed" | "expired" | "cancelled"; createdAt: Date };

export async function asInternalUser<T>(userId: string | null, mode: "read" | "write", operation: (client: PoolClient) => Promise<T>) {
  const client = await databasePool("internal").connect().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "";
    diagnostic(message === "timeout exceeded when trying to connect" ? "sql.connexion.file.expiree" :
      message === "Connection terminated due to connection timeout" ? "sql.connexion.ouverture.expiree" :
      "sql.connexion.echec", "error");
    throw error;
  });
  let releaseError: Error | undefined;
  try {
    const transaction = mode === "read" ? "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY" : "BEGIN ISOLATION LEVEL READ COMMITTED";
    const identity = userId === null ? "NULL" : escapeLiteral(userId);
    // Le protocole simple permet d'ouvrir la transaction et de poser son identité
    // ensemble. Le pilote échappe la valeur et PostgreSQL en contrôle le type UUID.
    await client.query(`${transaction};
      SELECT set_config('role', 'nova_internal', true), set_config('nova.user_id', coalesce(${identity}::uuid::text, ''), true)`);
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch { releaseError = new Error("Transaction interne interrompue."); }
    throw error;
  } finally {
    client.release(releaseError);
  }
}

export async function readProfile(client: PoolClient, userId: string) {
  // La politique SQL limite déjà la lecture au profil de cette session.
  const { rows } = await client.query<Profile>("SELECT role, state FROM nova.profiles WHERE auth_user_id = $1", [userId]);
  return rows[0];
}

export function readInternalProfile(userId: string) {
  return asInternalUser(userId, "read", (client) => readProfile(client, userId));
}

export async function readSessionProfile(client: PoolClient, userId: string) {
  const { rows } = await client.query<Profile & { reconnect_after: Date | null }>(
    "SELECT role, state, reconnect_after FROM nova.profiles WHERE auth_user_id = $1", [userId],
  );
  return rows[0];
}

export async function checkReconnectedSession(client: PoolClient, sessionId: string) {
  const { rows } = await client.query<{ allowed: boolean }>(
    "SELECT nova.check_reconnected_session($1) AS allowed", [sessionId],
  );
  return rows[0].allowed;
}

export function requestSearch(todo: boolean, filters?: ListFilters) {
  const conditions = todo ? ["r.status IN ('Nouvelle', 'En cours')"] : [];
  const values: (string | string[])[] = [];
  function parameter(value: string | string[]) { return `$${values.push(value)}`; }
  if (filters?.text) {
    const text = parameter(filters.text);
    conditions.push(`(lower(r.reference) = lower(${text}::text) OR strpos(lower(r.subject), lower(${text}::text)) > 0 OR strpos(lower(r.name), lower(${text}::text)) > 0)`);
  }
  if (filters?.statuses.length) conditions.push(`r.status = ANY(${parameter(filters.statuses)}::text[])`);
  if (filters?.category) conditions.push(`r.category_id = ${parameter(filters.category)}`);
  if (filters?.from) conditions.push(`r.created_at >= (${parameter(filters.from)}::date::timestamp AT TIME ZONE 'Europe/Paris')`);
  if (filters?.to) conditions.push(`r.created_at < ((${parameter(filters.to)}::date + 1)::timestamp AT TIME ZONE 'Europe/Paris')`);
  return { where: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "", values };
}

export function readRequests(userId: string, requestedPage: number, todo: boolean, filters?: ListFilters) {
  return asInternalUser(userId, "read", async (client) =>
    readRequestsForProfile(client, await readProfile(client, userId), requestedPage, todo, filters));
}

export async function readRequestsForProfile(client: PoolClient, profile: Profile | undefined,
  requestedPage: number, todo: boolean, filters?: ListFilters) {
  if (!profile) return { access: "forbidden" } as const;
  const access = profileAccess(profile);
  if (access !== "allowed") return { access } as const;

  if (filters?.dateError) {
    const { rows: categories } = await client.query<{ id: string; name: string }>("SELECT id, name FROM nova.categories ORDER BY name, id");
    return { access, role: profile.role, rows: [], page: 1, pageCount: 1, total: 0, categories } as const;
  }
  const { where, values } = requestSearch(todo, filters);
  const size = `$${values.length + 1}::int`;
  const requested = `$${values.length + 2}::bigint`;
  // Une recherche de texte peut parcourir toutes les demandes. Réutiliser ses
  // correspondances pour le total et la page, tout en gardant l'index de tri sans texte.
  const matching = filters?.text ? `matching AS MATERIALIZED (
    SELECT r.reference, r.subject, r.name, r.category_id, r.status, r.created_at
    FROM nova.requests AS r ${where}
  ),` : "";
  const requests = matching ? "matching" : "nova.requests";
  const criteria = matching ? "" : where;
  const { rows: [result] } = await client.query<{
    total: number; page: number; pageCount: number;
    categories: { id: string; name: string }[];
    rows: (Omit<RequestSummary, "receivedAt"> & { receivedAt: string })[];
  }>(`
    WITH ${matching} totals AS (
      SELECT count(*)::int AS total FROM ${requests} AS r ${criteria}
    ), pages AS (
      SELECT total, greatest(1, (total + ${size} - 1) / ${size}) AS "pageCount" FROM totals
    ), bounds AS (
      SELECT total, "pageCount", least(${requested}, "pageCount")::int AS page FROM pages
    ), items AS (
      SELECT r.reference, r.subject, r.name, c.name AS category, r.status, r.created_at AS "receivedAt"
      FROM ${requests} AS r JOIN nova.categories AS c ON c.id = r.category_id
      ${criteria}
      ORDER BY r.created_at DESC, r.reference DESC
      LIMIT ${size} OFFSET (SELECT (page - 1) * ${size} FROM bounds)
    )
    SELECT bounds.*,
      coalesce((SELECT json_agg(items ORDER BY "receivedAt" DESC, reference DESC) FROM items), '[]'::json) AS rows,
      coalesce((SELECT json_agg(c ORDER BY c.name, c.id) FROM (SELECT id, name FROM nova.categories) AS c), '[]'::json) AS categories
    FROM bounds`, [...values, pageSize, requestedPage]);
  const { total, page, pageCount, categories } = result;
  const rows = result.rows.map((row) => ({ ...row, receivedAt: new Date(row.receivedAt) }));
  return { access, role: profile.role, rows, page, pageCount, total, categories } as const;
}

export function readRequestDetail(userId: string, reference: string) {
  return asInternalUser(userId, "read", async (client) => {
    const profile = await readProfile(client, userId);
    const access = profileAccess(profile);
    if (access !== "allowed") return { access } as const;

    const { rows: [request] } = await client.query<RequestDetail>(`
      SELECT r.reference, r.subject, r.name, c.name AS category, r.status, r.created_at AS "receivedAt",
             r.email, r.phone, r.description, r.version
      FROM nova.requests AS r JOIN nova.categories AS c ON c.id = r.category_id
      WHERE r.reference = $1`, [reference]);
    if (!request) return { access, role: profile.role, request: null, events: [] } as const;

    const { rows: events } = await client.query<RequestEvent>(`
      SELECT id, kind, new_status AS status, actor_source AS source, created_at AS "createdAt",
             previous_status AS "previousStatus", actor_label AS actor, comment
      FROM nova.request_events WHERE request_reference = $1 ORDER BY created_at, id`, [reference]);
    return { access, request, events, role: profile.role } as const;
  });
}

export function readConfirmationHistory(userId: string, reference: string) {
  return asInternalUser(userId, "read", async (client) => {
    const access = profileAccess(await readProfile(client, userId), ["admin"]);
    if (access !== "allowed") return { access } as const;
    const { rows: [job] } = await client.query<{ state: string }>(
      "SELECT state FROM nova.confirmation_queue WHERE request_reference = $1", [reference],
    );
    if (!job) return { access, job: null } as const;
    const { rows: [{ available }] } = await client.query<{ available: boolean }>(
      "SELECT to_regprocedure('nova.request_manual_confirmation(uuid,text,uuid)') IS NOT NULL AS available",
    );
    const { rows: attempts } = await client.query<ConfirmationAttempt>(`
      SELECT id, started_at AS "startedAt", state, accepted_at AS "acceptedAt",
             provider_attempt_count AS "providerAttemptCount", delivery_state AS "deliveryState", observed_at AS "observedAt",
             ${available ? 'manual_actor AS "manualActor", requested_at AS "requestedAt"' : 'NULL AS "manualActor", NULL AS "requestedAt"'}
      FROM nova.confirmation_attempts WHERE request_reference = $1
      ORDER BY ${available ? "coalesce(requested_at, started_at)" : "started_at"}, id`, [reference],
    );
    const alerts = available ? (await client.query<ConfirmationAlert>(`
      SELECT reason, created_at AS "createdAt" FROM nova.confirmation_alerts
      WHERE request_reference = $1 ORDER BY created_at, reason
    `, [reference])).rows : [];
    return { access, job, attempts, alerts, available } as const;
  });
}

type WriteResult = "saved" | "conflict" | "invalid-transition" | "too-long" | "required" | "missing" | "forbidden";

export function writeTreatment(userId: string, reference: string, version: number, target: TreatmentTarget, comment: string) {
  return asInternalUser(userId, "write", async (client) => {
    const { rows: [{ status }] } = await client.query<{ status: WriteResult }>(
      "SELECT nova.record_treatment($1, $2, $3, $4) AS status", [reference, version, target, comment],
    );
    return status;
  });
}

export async function reserveLogin(headers: Headers, email: string, recovery = false) {
  const secret = process.env.NOVA_LOGIN_HASH_SECRET;
  const address = clientAddress(headers, process.env.NOVA_INTERNAL_TRUST_PROXY === "1", secret);
  const hash = (scope: string, value: string) => createHmac("sha256", secret ?? "nova-connexion-local")
    .update(scope).update("\0").update(value).digest("hex");
  const id = randomUUID();
  const scope = recovery ? "recovery-" : "";
  const { rows: [{ retryAfter }] } = await databasePool("internal").query<{ retryAfter: number }>(
    'SELECT nova.reserve_login($1, $2, $3) AS "retryAfter"', [id, hash(scope + "address", address), hash(scope + "account", email)],
  );
  return { id, retryAfter };
}

export async function finishLogin(id: string, failed: boolean) {
  await databasePool("internal").query("SELECT nova.finish_login($1, $2)", [id, failed]);
}
