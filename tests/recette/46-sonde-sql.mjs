import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { avecBaseJetable } from "./base-jetable.mjs";

await avecBaseJetable(async (db) => {
  async function file() {
    await db.exec("SET ROLE nova_operational_reader");
    try { return (await db.query("SELECT nova.operational_queue_status() AS état")).rows[0].état; }
    finally { await db.exec("RESET ROLE"); }
  }

  assert.equal(await file(), "ok");
  const recipient = "sonde@example.test";
  async function submit() {
    const { rows: [{ résultat }] } = await db.query(`
    SELECT nova.submit_request($1, 'sonde-test', 'informations', 'Visiteur fictif', $2,
      '0100000000', 'Sonde fictive', 'Données fictives') AS résultat
    `, [randomUUID(), recipient]);
    return résultat.reference;
  }
  const reference = await submit();
  assert.equal(await file(), "ok");
  await db.query("UPDATE nova.confirmation_queue SET created_at = now() - interval '6 minutes' WHERE request_reference = $1", [reference]);
  assert.equal(await file(), "retard");
  await db.query("UPDATE nova.confirmation_queue SET next_attempt_at = now() + interval '10 minutes' WHERE request_reference = $1", [reference]);
  assert.equal(await file(), "ok");
  await db.query("UPDATE nova.confirmation_queue SET next_attempt_at = NULL WHERE request_reference = $1", [reference]);
  const { rows: [{ attempt_id: id }] } = await db.query("SELECT attempt_id FROM nova.reserve_confirmation($1, $2)", [recipient, reference]);
  assert.equal(await file(), "ok");
  await db.query("UPDATE nova.confirmation_attempts SET started_at = now() - interval '6 minutes' WHERE id = $1", [id]);
  assert.equal(await file(), "incertain");
  const providerId = randomUUID();
  await db.query("SELECT nova.finish_confirmation($1, 'accepted', $2)", [id, providerId]);
  assert.equal(await file(), "ok");
  await db.query("UPDATE nova.confirmation_queue SET created_at = now() - interval '25 hours' WHERE request_reference = $1", [reference]);
  assert.equal(await file(), "incertain");
  assert.equal(await file(), "incertain");
  assert.equal((await db.query("SELECT count(*)::int AS total FROM nova.confirmation_attempts")).rows[0].total, 1);
  assert.equal((await db.query("SELECT count(*)::int AS total FROM nova.confirmation_alerts")).rows[0].total, 0);

  await db.query("SELECT nova.observe_confirmation($1, $2, 'delivered', 1, now())", [id, providerId]);
  const failureReference = await submit();
  const { rows: [{ attempt_id: failedId }] } = await db.query(
    "SELECT attempt_id FROM nova.reserve_confirmation($1, $2)", [recipient, failureReference],
  );
  await db.query("SELECT nova.finish_confirmation($1, 'failed', NULL)", [failedId]);
  assert.equal(await file(), "echec");
  assert.equal(await file(), "echec");
  assert.equal((await db.query("SELECT count(*)::int AS total FROM nova.confirmation_attempts")).rows[0].total, 2);
  await db.query("UPDATE nova.confirmation_alerts SET created_at = now() - interval '16 minutes' WHERE request_reference = $1", [failureReference]);
  assert.equal(await file(), "ok");
  assert.equal((await db.query("SELECT count(*)::int AS total FROM nova.confirmation_alerts")).rows[0].total, 1);

  const expiredReference = await submit();
  await db.query("UPDATE nova.confirmation_queue SET created_at = now() - interval '25 hours' WHERE request_reference = $1", [expiredReference]);
  await db.query("SELECT nova.sweep_confirmation_queue($1, $2)", [recipient, expiredReference]);
  assert.equal(await file(), "echec");
  assert.equal((await db.query("SELECT count(*)::int AS total FROM nova.confirmation_attempts")).rows[0].total, 2);

  await db.exec("SET ROLE nova_operational_reader");
  try {
    await assert.rejects(db.query("SELECT email FROM nova.requests"), { code: "42501" });
    await assert.rejects(db.query("SELECT state FROM nova.confirmation_queue"), { code: "42501" });
    await assert.rejects(db.query("SELECT nova.reserve_confirmation()"), { code: "42501" });
  } finally { await db.exec("RESET ROLE"); }
  await db.exec("SET ROLE nova_deposit");
  try { await assert.rejects(db.query("SELECT nova.operational_queue_status()"), { code: "42501" }); }
  finally { await db.exec("RESET ROLE"); }
  console.log("Sonde SQL : retard, incertitude, échec définitif et échéance détectés, historique conservé et droits cloisonnés.");
});
