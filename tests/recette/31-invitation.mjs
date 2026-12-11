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

  const invitation = (email, retry, user = admin) => internal(user,
    "SELECT * FROM nova.reserve_team_invite($1, 'collaborator', $2)", [email, retry]);
  const address = "invite@example.test";
  assert.equal((await invitation(address, true)).result, "missing");
  assert.equal((await invitation(address, false, collaborator)).result, "forbidden");
  const first = await invitation(address, false);
  assert.equal(first.result, "reserved");
  assert.equal((await invitation(address, false)).result, "duplicate");
  await db.query("UPDATE nova.team_invitations SET retry_after = now() - interval '1 minute' WHERE email = $1", [address]);
  assert.equal((await invitation(address, false)).result, "duplicate");

  const account = randomUUID();
  await db.query("INSERT INTO auth.users(id, email, raw_user_meta_data) VALUES ($1, $2, jsonb_build_object('nova_invitation', $3::text))",
    [account, address, first.marker]);
  assert.equal((await invitation(address, false)).result, "duplicate");
  const retry = await invitation(address, true);
  assert.equal(retry.result, "reserved");
  assert.equal(retry.marker, first.marker);
  assert.equal((await internal(admin, "SELECT nova.finish_team_invite($1, $2) AS saved", [address, retry.command])).saved, true);
  assert.equal((await invitation(address, false)).result, "duplicate");
  const { rows } = await db.query("SELECT state, role FROM nova.profiles WHERE auth_user_id = $1", [account]);
  assert.deepEqual(rows, [{ state: "pending", role: "collaborator" }]);

  console.log("Doublon bloque et reprise explicite sur le meme compte.");
});
