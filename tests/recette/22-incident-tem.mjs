import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { types } from "node:util";
import { loadModule } from "../helpers/load-module.mjs";
import { avecBaseJetable } from "./base-jetable.mjs";

await avecBaseJetable(async (db) => {
  const { rows: [{ prêt }] } = await db.query(
    "SELECT to_regprocedure('nova.reserve_confirmation(text,text)') IS NOT NULL AS prêt",
  );
  assert.ok(prêt, "Cet exercice se lance avec le lot du travailleur de confirmation et sa migration dans le dépôt.");
  const recipient = "incident@example.test";
  const providerId = randomUUID();
  const { rows: [{ result }] } = await db.query(`
    SELECT nova.submit_request($1, 'incident-test', 'informations', 'Visiteur fictif',
      $2, '0100000000', 'Incident de recette', 'Données fictives') AS result
  `, [randomUUID(), recipient]);
  assert.equal(result.status, "ok");
  const reference = result.reference;
  const { rows: [{ attempt_id: id }] } = await db.query("SELECT attempt_id FROM nova.reserve_confirmation($1, $2)", [recipient, reference]);
  await db.query("SELECT nova.finish_confirmation($1, 'accepted', $2)", [id, providerId]);

  const worker = loadModule("lib/confirmation/worker", {});
  const fields = loadModule("lib/deposit/fields", {});
  const { createScalewayTransport } = loadModule("lib/confirmation/scaleway", {}, {
    "@/lib/deposit/fields": fields, "./worker": worker,
  });
  const { runConfirmationWorker, refreshConfirmedDelivery } = loadModule("lib/confirmation/run", {}, {
    "server-only": {},
    "./worker": worker,
    "@/lib/database/pool": { databasePool: () => ({ query: async (sql, params) => {
      await db.exec("SET ROLE nova_confirmation_worker");
      // Le chargeur d’essai exécute le service dans un autre contexte JavaScript.
      const inputs = params.map((value) => types.isDate(value) ? new Date(value.getTime()) : value);
      try { return await db.query(sql, inputs); }
      finally { await db.exec("RESET ROLE"); }
    } }) },
  });
  const responses = [
    Response.json({ id: providerId, status: "sending", try_count: 0, updated_at: new Date().toISOString() }),
    new Response(null, { status: 503 }),
    Response.json({ id: providerId, status: "sending", try_count: 0, updated_at: new Date().toISOString() }),
  ];
  const methods = [];
  const transport = createScalewayTransport({
    token: "secret-fictif", project: randomUUID(), sender: "nova@example.test",
  }, async (url, options) => {
    methods.push(options.method ?? "GET");
    assert.ok(url.endsWith("/" + providerId));
    return responses.shift();
  });

  await runConfirmationWorker(transport, recipient, reference);
  for (const expired of [false, true]) {
    await db.query("UPDATE nova.confirmation_attempts SET check_after = now() - interval '1 second' WHERE id = $1", [id]);
    if (expired) await db.query("UPDATE nova.confirmation_queue SET created_at = now() - interval '25 hours' WHERE request_reference = $1", [reference]);
    await runConfirmationWorker(transport, recipient, reference);
  }
  assert.deepEqual(methods, ["GET", "GET", "GET"], "Un envoi déjà accepté ne doit déclencher aucun POST.");
  const { rows } = await db.query(`
    SELECT a.state, a.delivery_state, a.provider_attempt_count, a.automatic_number, q.state AS queue_state
    FROM nova.confirmation_attempts a JOIN nova.confirmation_queue q USING (request_reference)
    WHERE a.request_reference = $1
  `, [reference]);
  assert.deepEqual(rows, [{
    state: "accepted", delivery_state: "deferred", provider_attempt_count: 0, automatic_number: 1, queue_state: "accepted",
  }]);
  const { rows: alerts } = await db.query("SELECT reason FROM nova.confirmation_alerts WHERE request_reference = $1", [reference]);
  assert.deepEqual(alerts, [{ reason: "expired" }]);
  console.log("TEM simulé : trois lectures, zéro nouvel envoi. À 24 h, alerte interne unique et confirmation toujours en cours chez le prestataire.");

  const deliveredAt = new Date(Date.now() + 1000).toISOString();
  responses.push(
    Response.json({ id: providerId, status: "failed", flags: ["soft_bounce"], try_count: 1, updated_at: deliveredAt }),
    Response.json({ id: providerId, status: "sent", try_count: 1, updated_at: deliveredAt }),
  );
  const nextCheck = () => db.query("UPDATE nova.confirmation_attempts SET check_after = now() - interval '1 second' WHERE id = $1", [id]);
  await nextCheck();
  assert.equal(await refreshConfirmedDelivery(transport, recipient, reference), 0);
  await nextCheck();
  assert.equal(await refreshConfirmedDelivery(transport, recipient, reference), 1);
  assert.equal(await refreshConfirmedDelivery(transport, recipient, reference), 0);
  const { rows: [saved] } = await db.query(`
    SELECT a.delivery_state, a.provider_attempt_count, a.automatic_number, a.observed_at, q.state AS queue_state
    FROM nova.confirmation_attempts a JOIN nova.confirmation_queue q USING (request_reference)
    WHERE a.request_reference = $1
  `, [reference]);
  assert.equal(saved.delivery_state, "delivered");
  assert.equal(saved.provider_attempt_count, 1);
  assert.equal(saved.automatic_number, 1);
  assert.equal(saved.observed_at.toISOString(), deliveredAt);
  assert.equal(saved.queue_state, "accepted");
  assert.deepEqual(methods, Array(5).fill("GET"));
  console.log("Rapprochement ciblé : une livraison enregistrée, aucun POST TEM et compteur automatique inchangé.");
});
