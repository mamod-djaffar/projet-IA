import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { avecBaseJetable } from "./base-jetable.mjs";

await avecBaseJetable(async (db) => {
  const admin = randomUUID();
  const collaborator = randomUUID();
  await db.query("INSERT INTO auth.users(id, email) VALUES ($1, 'admin@example.test'), ($2, 'agent@example.test')", [admin, collaborator]);
  await db.query("INSERT INTO nova.profiles(auth_user_id, role, state) VALUES ($1, 'admin', 'active'), ($2, 'collaborator', 'active')", [admin, collaborator]);

  async function internal(user, statement, params) {
    await db.exec("BEGIN");
    try {
      await db.exec("SET LOCAL ROLE nova_internal");
      await db.query("SELECT set_config('nova.user_id', $1::text, true)", [user]);
      const { rows } = await db.query(statement, params);
      await db.exec("COMMIT");
      return rows[0];
    } catch (error) {
      await db.exec("ROLLBACK");
      throw error;
    }
  }

  const oldSupport = "support@example.test";
  const newSupport = "nouveau-support@example.test";
  const change = (user, value, previous = oldSupport) => internal(user, "SELECT nova.change_support($1, $2) AS result", [value, previous]);
  assert.equal((await change(admin, "adresse-invalide")).result, "invalid");
  assert.equal((await change(collaborator, newSupport)).result, "forbidden");
  assert.equal((await change(admin, newSupport)).result, "saved");
  assert.equal((await change(admin, oldSupport)).result, "conflict");
  await db.exec("SET ROLE nova_deposit");
  try {
    const { rows: [support] } = await db.query("SELECT email FROM nova.support_settings");
    assert.equal(support.email, newSupport);
  } finally { await db.exec("RESET ROLE"); }

  const { rows: [{ result }] } = await db.query(`
    SELECT nova.submit_request($1, 'support-fictif', 'informations', 'Visiteur fictif',
      'test@example.test', '0100000000', 'Support', 'Données fictives') AS result
  `, [randomUUID()]);
  const { rows: [confirmation] } = await db.query("SELECT support_email FROM nova.reserve_confirmation($1, $2)",
    ["test@example.test", result.reference]);
  assert.equal(confirmation.support_email, newSupport);
  console.log("Base jetable : nouveau contact visible par le dépôt et repris pour une confirmation non envoyée.");
});
