import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "pg";

const database = process.env.NOVA_RLS_TEST_DATABASE_URL;
const people = [process.env.NOVA_RLS_TEST_COLLABORATOR, process.env.NOVA_RLS_TEST_ADMIN, process.env.NOVA_RLS_TEST_DISABLED];

test("PostgreSQL laisse les demandes aux deux profils actifs seulement", {
  skip: !database || people.some((id) => !id) ? "Configurer les comptes fictifs d’une recette migrée." : false,
}, async () => {
  const client = new Client({ connectionString: database });
  await client.connect();
  try {
    const activeReferences = [];
    for (const [index, identity] of [null, ...people].entries()) {
      await client.query("BEGIN READ ONLY");
      try {
        await client.query("SET LOCAL ROLE nova_internal");
        if (identity) await client.query("SELECT set_config('nova.user_id', $1::uuid::text, true)", [identity]);
        const { rows: [privileges] } = await client.query(`
          SELECT has_any_column_privilege('nova.requests', 'INSERT,UPDATE') AS write_requests,
                 has_table_privilege('nova.requests', 'DELETE') AS delete_requests,
                 has_any_column_privilege('nova.request_events', 'INSERT,UPDATE') AS write_events,
                 has_table_privilege('nova.request_events', 'DELETE') AS delete_events
        `);
        assert.deepEqual(privileges, { write_requests: false, delete_requests: false, write_events: false, delete_events: false });
        const { rows } = await client.query("SELECT reference FROM nova.requests ORDER BY reference");
        if (index === 0 || index === 3) assert.equal(rows.length, 0);
        else {
          assert.ok(rows.length, "Déposer une demande fictive dans la recette avant le test.");
          activeReferences.push(rows);
          await assert.rejects(client.query("SELECT submission_key FROM nova.requests"), { code: "42501" });
        }
      } finally {
        await client.query("ROLLBACK");
      }
      const { rows: [{ actor }] } = await client.query("SELECT NULLIF(current_setting('nova.user_id', true), '') AS actor");
      assert.equal(actor, null);
    }
    assert.deepEqual(activeReferences[0], activeReferences[1]);
  } finally {
    await client.end();
  }
});
