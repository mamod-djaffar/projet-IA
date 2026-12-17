import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { avecBaseJetable } from "./recette/base-jetable.mjs";

test("L’annulation administrative préserve les dépôts et interdit tout nouvel envoi", async () => {
  await avecBaseJetable(async (db) => {
    const actor = randomUUID();
    await db.query("INSERT INTO auth.users(id,email) VALUES ($1,'admin@example.test')", [actor]);
    await db.query("INSERT INTO nova.profiles(auth_user_id,role,state) VALUES ($1,'admin','active')", [actor]);

    async function déposer(email) {
      const key = randomUUID();
      const { rows: [{ result }] } = await db.query(`SELECT nova.submit_request($1,$2,'informations',
        'Visiteur fictif',$3,'0100000000','Sujet fictif','Description fictive') AS result`, [key, randomUUID(), email]);
      assert.match(result.reference, /^NS-[A-F0-9]{32}$/);
      return { key, reference: result.reference };
    }

    const fictif = await déposer("recette@example.test");
    const horsPérimètre = await déposer("personne@yahoo.fr");
    const annuler = (références, admin = actor) =>
      db.query("SELECT nova.cancel_fictitious_confirmations($1,$2) AS total", [admin, références]);
    const traces = async () => (await db.query(`SELECT
      (SELECT count(*)::int FROM nova.request_events) AS historique,
      (SELECT count(*)::int FROM nova.confirmation_attempts) AS tentatives,
      (SELECT count(*)::int FROM nova.confirmation_alerts WHERE reason='cancelled') AS annulations,
      (SELECT count(*)::int FROM nova.admin_events WHERE operation='cancel_fictitious_confirmation' AND actor_id=$1) AS acteur`, [actor])).rows[0];

    await assert.rejects(annuler([fictif.reference, horsPérimètre.reference]), { code: "22023" });
    await assert.rejects(annuler([fictif.reference], randomUUID()), { code: "42501" });
    await db.exec("SET ROLE nova_confirmation_worker");
    try { await assert.rejects(annuler([fictif.reference]), { code: "42501" }); }
    finally { await db.exec("RESET ROLE"); }
    assert.deepEqual(await traces(), { historique: 2, tentatives: 0, annulations: 0, acteur: 0 });

    const { rows: [preuve] } = await annuler([fictif.reference]);
    assert.equal(preuve.total, 1);
    await assert.rejects(annuler([fictif.reference]), { code: "22023" });
    const { rows: [{ état }] } = await db.query("SELECT nova.read_confirmation_state($1,$2) AS état", [fictif.reference, fictif.key]);
    assert.equal(état, "cancelled");
    assert.equal((await db.query("SELECT nova.read_confirmation_state($1,$2) AS état", [fictif.reference, randomUUID()])).rows[0].état, null);
    assert.equal((await db.query("SELECT * FROM nova.reserve_confirmation($1,$2)", ["recette@example.test", fictif.reference])).rows.length, 0);
    assert.deepEqual(await traces(), { historique: 2, tentatives: 0, annulations: 1, acteur: 1 });
    assert.equal((await db.query("SELECT state FROM nova.confirmation_queue WHERE request_reference=$1", [horsPérimètre.reference])).rows[0].state, "pending");

    const lot = [];
    for (let index = 0; index < 8; index++) {
      lot.push((await déposer("recette@example.test")).reference);
    }
    const dossiers = async () => (await db.query(`SELECT reference, to_jsonb(requests) AS demande,
      (SELECT jsonb_agg(to_jsonb(e)) FROM nova.request_events e WHERE e.request_reference = requests.reference) AS historique
      FROM nova.requests WHERE reference = ANY($1) ORDER BY reference`, [lot])).rows;
    const avant = await dossiers();
    await assert.rejects(annuler([...lot, horsPérimètre.reference]), { code: "22023" });
    await assert.rejects(annuler([...lot.slice(0, 7), lot[0]]), { code: "22023" });
    assert.equal((await annuler(lot)).rows[0].total, 8);
    assert.deepEqual(await dossiers(), avant);

    await db.query("SELECT set_config('nova.user_id', $1, false)", [actor]);
    await db.exec("SET ROLE nova_internal");
    try {
      const { rows: [relance] } = await db.query("SELECT nova.request_manual_confirmation($1,$2,NULL) AS résultat", [randomUUID(), lot[0]]);
      assert.equal(relance.résultat, "conflict");
    } finally {
      await db.exec("RESET ROLE");
    }
    assert.deepEqual(await traces(), { historique: 10, tentatives: 0, annulations: 9, acteur: 9 });
  });
});
