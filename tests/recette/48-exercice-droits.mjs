import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { avecBaseJetable } from "./base-jetable.mjs";

await avecBaseJetable(async (db) => {
  const collaborateur = randomUUID();
  const adresse = "demandeur-fictif@example.test";
  const marqueur = "CONTENU-SENSIBLE-FICTIF-À-MASQUER";
  const corrections = { téléphone: "0100000042", masquage: "[Contenu masqué par intervention autorisée]" };
  await db.query("INSERT INTO auth.users(id, email) VALUES ($1, 'collaborateur@example.test')", [collaborateur]);
  await db.query("INSERT INTO nova.profiles VALUES ($1, 'collaborator', 'active')", [collaborateur]);

  async function déposer(cle, sujet, description) {
    const { rows: [{ result }] } = await db.query(`
      SELECT nova.submit_request($1, $2, 'informations', 'Demandeur fictif', $3, '0100000000', $2, $4) AS result
    `, [cle, sujet, adresse, description]);
    assert.equal(result.status, "ok");
    return result.reference;
  }

  const cle = randomUUID();
  const référence = await déposer(cle, "Exercice des droits", marqueur);
  const àSupprimer = await déposer(randomUUID(), "Dossier fictif à échéance", "Données fictives");
  const rouvert = await déposer(randomUUID(), "Dossier fictif rouvert", "Données fictives");
  const refermé = await déposer(randomUUID(), "Dossier fictif traité à nouveau", "Données fictives");
  await db.query("SELECT set_config('nova.user_id', $1::text, false)", [collaborateur]);
  async function traiter(reference, state) {
    const { rows: [{ traitement }] } = await db.query(`
    SELECT nova.record_treatment($1, (SELECT version FROM nova.requests WHERE reference = $1),
      $2, 'Traitement fictif') AS traitement
    `, [reference, state]);
    assert.equal(traitement, "saved");
  }
  for (const reference of [àSupprimer, rouvert, refermé]) await traiter(reference, "Traitée");
  await db.query(`
    UPDATE nova.request_events SET created_at = now() - interval '13 months'
    WHERE request_reference = ANY($1::text[]) AND new_status = 'Traitée'
  `, [[àSupprimer, rouvert, refermé]]);
  for (const reference of [rouvert, refermé]) await traiter(reference, "En cours");
  await traiter(refermé, "Traitée");
  const { rows: échéance } = await db.query(`
    SELECT r.reference FROM nova.requests r JOIN nova.request_events e ON e.request_reference = r.reference
    WHERE r.status = 'Traitée' AND e.new_status = 'Traitée'
    GROUP BY r.reference HAVING max(e.created_at) <= now() - interval '12 months'
  `);
  assert.deepEqual(échéance, [{ reference: àSupprimer }]);
  const journal = [];

  async function refusSQL(role, action) {
    await db.exec("BEGIN");
    try {
      await db.exec(role);
      if (role === "SET LOCAL ROLE nova_internal") {
        await db.query("SELECT set_config('nova.user_id', $1::text, true)", [collaborateur]);
      }
      await assert.rejects(action, { code: "42501" });
    } finally {
      await db.exec("ROLLBACK");
    }
  }

  await refusSQL("SET LOCAL ROLE nova_deposit", () => db.query(
    "SELECT description FROM nova.requests WHERE reference = $1", [référence],
  ));
  await refusSQL("SET LOCAL ROLE nova_internal", () => db.query(
    "UPDATE nova.requests SET phone = $2 WHERE reference = $1", [référence, corrections.téléphone],
  ));

  // Les accords ci-dessous représentent le résultat fictif du contrôle humain.
  const identitéContrôlée = randomUUID();
  const autorisations = new Map([
    ["accès", { reference: référence, identité: identitéContrôlée }],
    ["rectification", { reference: référence, identité: identitéContrôlée }],
    ["masquage", { reference: référence, identité: identitéContrôlée }],
    ["suppression", { reference: àSupprimer, identité: identitéContrôlée }],
  ]);
  async function exercer(operation, reference, identité, action) {
    const accord = autorisations.get(operation);
    if (!accord || accord.reference !== reference || accord.identité !== identité) return "refusé";
    await db.exec("BEGIN");
    try {
      const résultat = await action();
      await db.exec("COMMIT");
      journal.push({ opération: operation, référence: reference, date: new Date().toISOString(), résultat: "effectué" });
      return résultat;
    } catch (error) {
      await db.exec("ROLLBACK");
      throw error;
    }
  }

  const lire = async () => (await db.query("SELECT phone, email FROM nova.requests WHERE reference = $1", [référence])).rows[0];
  assert.equal(await exercer("accès", référence, null, lire), "refusé");
  assert.equal(await exercer("suppression", àSupprimer, randomUUID(), () => assert.fail("Autorisation absente")), "refusé");

  await exercer("masquage", référence, identitéContrôlée, () => db.query(
    "UPDATE nova.requests SET description = $2 WHERE reference = $1", [référence, corrections.masquage],
  ));
  await exercer("rectification", référence, identitéContrôlée, () => db.query(
    "UPDATE nova.requests SET phone = $2 WHERE reference = $1", [référence, corrections.téléphone],
  ));
  assert.deepEqual(await exercer("accès", référence, identitéContrôlée, lire), { phone: corrections.téléphone, email: adresse });
  const { rows: [dossier] } = await db.query(
    "SELECT reference, status, description FROM nova.requests WHERE reference = $1", [référence],
  );
  assert.deepEqual(dossier, { reference: référence, status: "Nouvelle", description: corrections.masquage });
  assert.equal((await db.query("SELECT count(*)::int AS total FROM nova.request_events WHERE request_reference = $1", [référence])).rows[0].total, 1);
  const { rows: [{ state }] } = await db.query("SELECT nova.read_confirmation_state($1, $2) AS state", [référence, cle]);
  assert.equal(state, "pending");

  await exercer("suppression", àSupprimer, identitéContrôlée, async () => {
    assert.equal((await db.query(
      "SELECT count(*)::int AS essais FROM nova.confirmation_attempts WHERE request_reference = $1", [àSupprimer],
    )).rows[0].essais, 0, "Le dossier fictif choisi ne possède aucune tentative.");
    await db.query("DELETE FROM nova.confirmation_queue WHERE request_reference = $1", [àSupprimer]);
    await db.query("DELETE FROM nova.request_events WHERE request_reference = $1", [àSupprimer]);
    await db.query("DELETE FROM nova.requests WHERE reference = $1", [àSupprimer]);
  });
  const { rows: surviving } = await db.query("SELECT reference FROM nova.requests");
  assert.deepEqual(new Set(surviving.map(({ reference }) => reference)), new Set([référence, rouvert, refermé]));
  assert.deepEqual(journal.map((entry) => entry.opération), ["masquage", "rectification", "accès", "suppression"]);
  const trace = JSON.stringify(journal);
  for (const valeur of [marqueur, adresse, identitéContrôlée, corrections.téléphone, cle]) assert.ok(!trace.includes(valeur));
  assert.equal((await db.query("SELECT count(*)::int AS essais FROM nova.confirmation_attempts")).rows[0].essais, 0);
  console.log("Exercice fictif réussi. Accès refusé sans preuve, dépôt en lecture seule pour le rôle métier, rectification, masquage, copie et suppression, avec trace minimale.");
});
