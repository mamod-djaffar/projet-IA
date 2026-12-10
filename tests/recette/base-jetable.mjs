import { readFile, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const migrations = new URL("../../supabase/migrations/", import.meta.url);

function packageRecette(name) {
  const directory = process.env.NOVA_RECETTE_PGLITE_MODULES;
  return require(directory ? resolve(directory, name) : name);
}

export async function avecBaseJetable(exercice, snapshot) {
  const { PGlite } = packageRecette("@electric-sql/pglite");
  const db = new PGlite(snapshot ? { loadDataDir: snapshot } : undefined);
  try {
    if (!snapshot) {
      await db.exec(`
        CREATE SCHEMA auth;
        CREATE TABLE auth.users (
          id uuid PRIMARY KEY, email text, email_confirmed_at timestamptz,
          encrypted_password text, raw_user_meta_data jsonb
        );
        CREATE TABLE auth.sessions (id uuid PRIMARY KEY, user_id uuid NOT NULL, created_at timestamptz NOT NULL);
      `);
      await db.exec(await readFile(new URL("../../db/001-depot-public.sql", import.meta.url), "utf8"));
      for (const file of (await readdir(migrations)).filter((name) => name.endsWith(".sql")).sort()) {
        await db.exec(await readFile(new URL(file, migrations), "utf8"));
      }
      await db.exec("INSERT INTO nova.support_settings(email) VALUES ('support@example.test')");
    }
    return await exercice(db);
  } finally {
    await db.close();
  }
}

export async function avecConnexionJetable(db, exercice) {
  const { PGLiteSocketServer } = packageRecette("@electric-sql/pglite-socket");
  const server = new PGLiteSocketServer({ db, port: 0, host: "127.0.0.1", maxConnections: 8 });
  try {
    await server.start();
    const address = server.getServerConn();
    if (!/^127\.0\.0\.1:[1-9]\d+$/.test(address)) throw new Error("La recette exige une base jetable sur le PC.");
    return await exercice(`postgresql://postgres@${address}/postgres`);
  } finally {
    await server.stop();
  }
}
