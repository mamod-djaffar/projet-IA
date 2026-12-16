import "server-only";
import { Pool } from "pg";

const databaseOptions = {
  deposit: { env: "NOVA_DEPOSIT_DATABASE_URL", max: 4 },
  internal: { env: "NOVA_INTERNAL_DATABASE_URL", max: 4 },
  confirmation: { env: "NOVA_CONFIRMATION_DATABASE_URL", max: 2 },
  operations: { env: "NOVA_MONITOR_DATABASE_URL", max: 1 },
} as const;
type Database = keyof typeof databaseOptions;
const runtime = globalThis as typeof globalThis & { novaPools?: Partial<Record<Database, Pool>> };

export function databasePool(database: Database) {
  const pools = runtime.novaPools ??= {};
  if (pools[database]) return pools[database];

  const { env, max } = databaseOptions[database];
  const connectionString = process.env[env];
  if (!connectionString) throw new Error("Connexion PostgreSQL absente.");
  if (process.env.NODE_ENV === "production") {
    const url = new URL(connectionString);
    const modes = url.searchParams.getAll("sslmode");
    if (!["postgres:", "postgresql:"].includes(url.protocol) || modes.length !== 1 || modes[0] !== "verify-full") {
      throw new Error("La connexion de production exige la vérification TLS.");
    }
  }

  const connectionTimeoutMillis = database === "confirmation" ? 8000 : 3000;
  const pool = new Pool({ connectionString, max, connectionTimeoutMillis, statement_timeout: 5000, query_timeout: 7000 });
  pool.on("error", () => console.error("Connexion PostgreSQL inactive interrompue."));
  pools[database] = pool;
  return pool;
}
