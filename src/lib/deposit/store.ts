import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { Pool } from "pg";
import type { Category, SubmissionResult, Values } from "./fields";

const localPools = globalThis as typeof globalThis & { novaDepositPool?: Pool };

function database() {
  if (localPools.novaDepositPool) return localPools.novaDepositPool;

  const connectionString = process.env.NOVA_DEPOSIT_DATABASE_URL;
  if (!connectionString) throw new Error("Connexion du dépôt absente.");
  const url = new URL(connectionString);
  if (process.env.NODE_ENV === "production" && url.searchParams.get("sslmode") !== "verify-full") {
    throw new Error("La connexion de production exige la vérification TLS.");
  }

  const pool = new Pool({
    connectionString,
    max: 4,
    connectionTimeoutMillis: 3000,
    statement_timeout: 5000,
    query_timeout: 7000,
  });
  pool.on("error", () => console.error("Connexion inactive du dépôt interrompue."));
  localPools.novaDepositPool = pool;
  return pool;
}

export async function readPublicSettings() {
  const db = database();
  const [categories, support] = await Promise.all([
    db.query<Category>("SELECT id, name FROM nova.active_categories ORDER BY name"),
    db.query<{ email: string }>("SELECT email FROM nova.support_settings"),
  ]);
  const email = support.rows[0]?.email;
  if (!email) throw new Error("Contact de support absent.");
  return { categories: categories.rows, supportEmail: email };
}

export function depositNetworkKey(headers: Headers) {
  const behindProxy = process.env.NOVA_DEPOSIT_TRUST_PROXY === "1";
  const secret = process.env.NOVA_DEPOSIT_IP_SECRET;
  if (process.env.NODE_ENV === "production" && (!behindProxy || !secret)) {
    throw new Error("Configuration du réseau de dépôt absente.");
  }
  // En production, Nginx remplace cet en-tête. Le port Next.js reste privé.
  const ip = behindProxy ? headers.get("x-real-ip") ?? "" : "127.0.0.1";
  if (!isIP(ip)) throw new Error("Adresse réseau du dépôt indisponible.");
  return createHmac("sha256", secret ?? "nova-depot-local").update(ip).digest("hex");
}

export async function saveDeposit(key: string, networkKey: string, values: Values) {
  const result = await database().query<{
    result: SubmissionResult | { status: "category" };
  }>(
    "SELECT nova.submit_request($1, $2, $3, $4, $5, $6, $7, $8) AS result",
    [key, networkKey, values.category, values.name, values.email.trim(),
      values.phone, values.subject, values.description],
  );
  return result.rows[0].result;
}
