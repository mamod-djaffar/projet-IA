import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { avecBaseJetable } from "./recette/base-jetable.mjs";

test("Le précontrôle d’export vérifie la couverture du schéma réellement migré", async () => {
  const sql = await readFile(new URL("../scripts/exploitation/precontrole-export-supabase.sql", import.meta.url), "utf8");
  await avecBaseJetable(async (db) => {
    async function contrôler() {
      const results = await db.exec(sql.replace(/^\\set[^\n]*\n/m, ""));
      return results.find((result) => result.rows.length > 0).rows;
    }

    const conforme = await contrôler();
    assert.deepEqual(conforme.map(Object.values), [
      ["auth", 3, 0, 0, 0],
      ["nova", 12, 0, 0, 0],
    ]);

    await db.exec(`
      CREATE ROLE recette_export;
      GRANT SELECT ON ALL TABLES IN SCHEMA auth TO recette_export;
      SET ROLE recette_export;
    `);
    const [authSansUsage] = await contrôler();
    assert.deepEqual(Object.values(authSansUsage), ["auth", 3, 3, 0, 0]);

    await db.exec(`
      RESET ROLE;
      DROP TABLE auth.identities;
      ALTER TABLE nova.support_settings RENAME TO support_settings_fixture;
      CREATE VIEW nova.support_settings AS SELECT * FROM nova.support_settings_fixture;
      REVOKE SELECT ON ALL TABLES IN SCHEMA auth FROM recette_export;
      GRANT USAGE ON SCHEMA nova, auth TO recette_export;
      GRANT SELECT ON ALL TABLES IN SCHEMA nova TO recette_export;
      SET ROLE recette_export;
    `);
    const [auth, nova] = await contrôler();
    assert.deepEqual(Object.values(auth), ["auth", 2, 2, 0, 1]);
    assert.equal(nova.tables_obligatoires_absentes, 1);
    assert.ok(nova.lectures_filtrées > 0);
  });
});
