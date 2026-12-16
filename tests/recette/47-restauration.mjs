import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { avecBaseJetable } from "./base-jetable.mjs";
import { avecRestaurationNative } from "./47-postgres-natif.mjs";

const responsable = randomUUID();
const désactivé = randomUUID();
const rétrogradé = randomUUID();

async function asInternal(db, user, action) {
  await db.exec("BEGIN");
  try {
    await db.exec("SET LOCAL ROLE nova_internal");
    await db.query("SELECT set_config('nova.user_id', $1::text, true)", [user]);
    const result = await action();
    await db.exec("COMMIT");
    return result;
  } catch (error) {
    await db.exec("ROLLBACK");
    throw error;
  }
}

async function déposer(db, sujet) {
  const { rows: [{ result }] } = await db.query(`
    SELECT nova.submit_request($1, $2, 'informations', 'Visiteur fictif',
      'recette@example.test', '0100000000', $3, 'Contenu fictif') AS result
  `, [randomUUID(), sujet, sujet]);
  assert.equal(result.status, "ok");
  return result.reference;
}

async function exercer(source, sauvegarder, restaurer) {
  const { rows: [{ prêt }] } = await source.query(`
    SELECT to_regprocedure('nova.change_team_access(uuid,text,text,text)') IS NOT NULL
      AND to_regprocedure('nova.reserve_confirmation(text,text)') IS NOT NULL AS prêt
  `);
  assert.ok(prêt, "Cet exercice se lance avec les migrations d’administration et du travailleur de confirmation dans le dépôt.");
  const start = performance.now();
  await source.query(`
    INSERT INTO auth.users(id, email, email_confirmed_at, encrypted_password)
    VALUES ($1, 'responsable@example.test', now(), 'fictif'),
           ($2, 'ancien@example.test', now(), 'fictif'),
           ($3, 'roles@example.test', now(), 'fictif')
  `, [responsable, désactivé, rétrogradé]);
  await source.query(`
    INSERT INTO nova.profiles(auth_user_id, role, state)
    VALUES ($1, 'admin', 'active'), ($2, 'collaborator', 'active'), ($3, 'admin', 'active')
  `, [responsable, désactivé, rétrogradé]);
  const reference = await déposer(source, "Demande à conserver");
  const àSupprimer = await déposer(source, "Demande fictive supprimée");
  const { rows: [attempt] } = await source.query("SELECT attempt_id FROM nova.reserve_confirmation(NULL, $1)", [reference]);
  await source.query("SELECT nova.finish_confirmation($1, 'uncertain', NULL)", [attempt.attempt_id]);
  const snapshot = await sauvegarder();
  const journal = [
    { type: "désactivation", id: désactivé },
    { type: "rétrogradation", id: rétrogradé },
    { type: "suppression", ref: àSupprimer },
  ];

  async function rejouerJournal(db) {
    await asInternal(db, responsable, async () => {
      for (const [type, role, operation] of [["désactivation", "collaborator", "disable"], ["rétrogradation", "admin", "collaborator"]]) {
        const { id } = journal.find((entry) => entry.type === type);
        const { rows: [{ résultat }] } = await db.query(
          "SELECT nova.change_team_access($1, $2, 'active', $3) AS résultat", [id, role, operation],
        );
        assert.equal(résultat, "saved");
      }
    });
    const { ref } = journal.find((entry) => entry.type === "suppression");
    await db.exec("BEGIN");
    try {
      for (const table of ["confirmation_queue", "request_events"]) {
        await db.query(`DELETE FROM nova.${table} WHERE request_reference = $1`, [ref]);
      }
      await db.query("DELETE FROM nova.requests WHERE reference = $1", [ref]);
      await db.exec("COMMIT");
    } catch (error) {
      await db.exec("ROLLBACK");
      throw error;
    }
  }

  await rejouerJournal(source);
  const incident = new Date();
  const priseEnCharge = new Date();
  await restaurer(async (restaurée) => {
    const total = async (id) => (await asInternal(restaurée, id, () =>
      restaurée.query("SELECT count(*)::int AS total FROM nova.requests"))).rows[0].total;
    assert.equal(await total(désactivé), 2, "Un ancien instantané réintroduit le droit avant réapplication.");
    await rejouerJournal(restaurée);
    assert.equal(await total(désactivé), 0);
    await asInternal(restaurée, rétrogradé, async () => {
      const { rows: [profil] } = await restaurée.query("SELECT role, state FROM nova.profiles WHERE auth_user_id = $1", [rétrogradé]);
      assert.deepEqual(profil, { role: "collaborator", state: "active" });
      assert.deepEqual((await restaurée.query("SELECT * FROM nova.list_team()")).rows, []);
    });
    assert.equal(await total(responsable), 1);
    const { rows: [conservée] } = await restaurée.query("SELECT reference, version FROM nova.requests", []);
    assert.equal(conservée.reference, reference);
    assert.deepEqual((await restaurée.query("SELECT * FROM nova.reserve_confirmation(NULL, $1)", [reference])).rows, []);
    const { rows: [{ state }] } = await restaurée.query("SELECT state FROM nova.confirmation_queue WHERE request_reference = $1", [reference]);
    assert.equal(state, "uncertain");
    await asInternal(restaurée, responsable, async () => {
      const { rows: [{ action }] } = await restaurée.query(
        "SELECT nova.record_treatment($1, $2, 'En cours', 'Reprise après restauration') AS action", [reference, conservée.version],
      );
      assert.equal(action, "saved");
    });
    const nouveau = await déposer(restaurée, "Dépôt après reprise");
    assert.notEqual(nouveau, reference);
    if (stockageScaleway) {
      const retourVérifié = new Date();
      console.log(JSON.stringify({ incident, priseEnCharge, retourVérifié, pointRécupéré: snapshot.pointAt,
        âgeDuPointMs: incident.getTime() - Date.parse(snapshot.pointAt),
        repriseVérifiéeMs: retourVérifié.getTime() - priseEnCharge.getTime() }));
    }
    console.log(JSON.stringify({ demandesConservées: 1, suppressionsRéappliquées: 1, comptesDésactivés: 1,
      diminutionsDeDroits: 1, envoisIncertainsRéservés: 0, traitementEtDépôtAprèsReprise: true,
      duréeDuBancMs: Math.round(performance.now() - start) }, null, 2));
  }, snapshot);
}

const bin = process.env.NOVA_RECETTE_PG_BIN;
const stockageScaleway = process.argv.includes("--stockage-scaleway");
if (stockageScaleway && !bin) throw new Error("Renseigner NOVA_RECETTE_PG_BIN pour la recette Scaleway.");
if (bin) {
  await avecRestaurationNative(bin, exercer, { stockageScaleway });
} else {
  await avecBaseJetable((source) => exercer(source, () => source.dumpDataDir("gzip"), avecBaseJetable));
}
