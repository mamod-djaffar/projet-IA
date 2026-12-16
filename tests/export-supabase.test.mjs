import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

test("Le précontrôle d’export distingue les droits insuffisants et le périmètre entièrement lisible", async () => {
  const sql = await readFile(new URL("../scripts/exploitation/precontrole-export-supabase.sql", import.meta.url), "utf8");
  const db = new PGlite();
  const contrôler = async () => {
    const results = await db.exec(sql.replace(/^\\set[^\n]*\n/m, ""));
    const { rows } = results.find((result) => result.rows.length > 0);
    return rows.map((row) => Object.values(row).map(String));
  };
  try {
    await db.exec(`
      CREATE SCHEMA nova;
      CREATE SCHEMA auth;
      CREATE TABLE nova.requests (id int);
      CREATE TABLE nova.request_events (id int);
      CREATE TABLE nova.profiles (id int);
      CREATE TABLE auth.users (id int);
      ALTER TABLE nova.requests ENABLE ROW LEVEL SECURITY;
      CREATE ROLE recette_export;
      GRANT USAGE ON SCHEMA nova, auth TO recette_export;
      GRANT SELECT ON ALL TABLES IN SCHEMA nova TO recette_export;
      SET ROLE recette_export;
    `);
    assert.deepEqual(await contrôler(), [
      ["auth", "1", "1", "0", "1"],
      ["nova", "3", "0", "1", "0"],
    ]);
    await db.exec(`
      RESET ROLE;
      CREATE TABLE auth.identities (id int);
      GRANT SELECT ON ALL TABLES IN SCHEMA auth TO recette_export;
      ALTER TABLE nova.requests DISABLE ROW LEVEL SECURITY;
      SET ROLE recette_export;
    `);
    assert.deepEqual(await contrôler(), [
      ["auth", "2", "0", "0", "0"],
      ["nova", "3", "0", "0", "0"],
    ]);
  } finally {
    await db.close();
  }
});
