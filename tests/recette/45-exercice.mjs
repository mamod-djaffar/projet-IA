import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { loadModule } from "../helpers/load-module.mjs";
import { avecBaseJetable, avecConnexionJetable } from "./base-jetable.mjs";

const dimensions = { demandes: 10_000, personnes: 20, essaisParPersonne: 5 };
const valeurs = {
  name: "Visiteur fictif", email: "charge@example.test", phone: "0100000000",
  subject: "Recette locale de charge", category: "informations", description: "Données fictives.",
};

async function avecRole(pool, role, sql, params) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(role);
    const resultat = await client.query(sql, params);
    await client.query("COMMIT");
    return resultat;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function mesurer(personnes, action, verifier, objectif) {
  const mesures = (await Promise.all(personnes.map(async ({ auth_user_id: id }, personne) => {
    const valeurs = [];
    for (let essai = 0; essai < dimensions.essaisParPersonne; essai++) {
      const start = performance.now();
      const résultat = await action(id, personne, essai);
      valeurs.push(performance.now() - start);
      verifier(résultat);
    }
    return valeurs;
  }))).flat().sort((a, b) => a - b);
  const p95 = mesures[Math.ceil(mesures.length * 0.95) - 1];
  return { opérations: mesures.length, p95Ms: Math.round(p95), objectifMs: objectif, objectifAtteintSurCeBanc: p95 < objectif };
}

await avecBaseJetable(async (db) => {
  await db.query(`
    INSERT INTO nova.requests(reference, submission_key, category_id, name, email, phone, subject, description, created_at)
    SELECT 'NS-' || lpad(to_hex(n), 32, '0'), gen_random_uuid(), 'informations', 'Fictif', 'charge@example.test',
           '0100000000', 'Charge ' || n, 'Fictive', clock_timestamp() - n * interval '1 minute'
    FROM generate_series(1, $1::integer) n
  `, [dimensions.demandes]);
  await db.query(`
    INSERT INTO auth.users(id, email) SELECT gen_random_uuid(), 'charge-' || n || '@example.test'
    FROM generate_series(1, $1::integer) n
  `, [dimensions.personnes]);
  const { rows: personnes } = await db.query(`
    INSERT INTO nova.profiles(auth_user_id, role, state)
    SELECT id, 'collaborator', 'active' FROM auth.users RETURNING auth_user_id
  `);

  await avecConnexionJetable(db, async (connectionString) => {
    const internes = new pg.Pool({ connectionString, max: 4, connectionTimeoutMillis: 10_000 });
    const publics = new pg.Pool({ connectionString, max: 4, connectionTimeoutMillis: 10_000 });
    try {
      const champs = loadModule("lib/deposit/fields", {});
      const contrats = loadModule("lib/internal/contracts", {});
      const dependances = {
        "server-only": {},
        "@/lib/database/client-address": {},
        "@/lib/diagnostics": { diagnostic() {} },
        "@/lib/database/pool": { databasePool: (usage) => usage === "internal" ? internes
          : { query: (sql, params) => avecRole(publics, "SET LOCAL ROLE nova_deposit", sql, params) } },
      };
      const depot = loadModule("lib/deposit/store", {}, { ...dependances, "./fields": champs });
      const interne = loadModule("lib/internal/store", {}, { ...dependances, "./contracts": contrats });
      const reference = "NS-" + "1".padStart(32, "0");
      const filtres = contrats.listQuery({ q: reference }).filters;
      const { auth_user_id: premierePersonne } = personnes[0];
      const dernierePage = await interne.readRequests(premierePersonne, Number.MAX_SAFE_INTEGER, false);
      assert.equal(dernierePage.page, Math.ceil(dimensions.demandes / 25));
      assert.ok(Number.isFinite(dernierePage.rows[0].receivedAt.getTime()));
      const sansResultat = await interne.readRequests(premierePersonne, 5, false, contrats.listQuery({ q: "aucun-résultat-recette" }).filters);
      assert.equal(sansResultat.page, 1);
      assert.equal(sansResultat.total, 0);
      assert.equal(sansResultat.rows.length, 0);
      assert.ok(sansResultat.categories.length > 0);
      const mesures = {
        liste: await mesurer(personnes, (id) => interne.readRequests(id, 1, false),
          (r) => { assert.equal(r.total, dimensions.demandes); assert.equal(r.rows.length, 25); }, 2000),
        recherche: await mesurer(personnes, (id) => interne.readRequests(id, 1, false, filtres),
          (r) => { assert.equal(r.total, 1); assert.equal(r.rows[0].reference, reference); }, 2000),
        détail: await mesurer(personnes, (id) => interne.readRequestDetail(id, reference),
          (r) => assert.equal(r.request.reference, reference), 2000),
      };
      const references = new Set();
      mesures.dépôt = await mesurer(personnes, (_id, i, j) => depot.saveDeposit(randomUUID(), `fictif-${i}-${j}`, valeurs),
        (r) => { assert.equal(r.status, "ok"); references.add(r.reference); }, 3000);
      assert.equal(references.size, dimensions.personnes * dimensions.essaisParPersonne);

      const actives = [...references].slice(0, 20);
      const personne = personnes[0].auth_user_id;
      const collègue = personnes[1].auth_user_id;
      for (const ref of actives) {
        const dossier = await interne.readRequestDetail(personne, ref);
        assert.equal(dossier.request.reference, ref);
        assert.equal(dossier.request.status, "Nouvelle");
        assert.equal(dossier.events.length, 1);
      }
      const key = randomUUID();
      const [original, reprise] = await Promise.all([
        depot.saveDeposit(key, "reprise-a", valeurs), depot.saveDeposit(key, "reprise-b", valeurs),
      ]);
      assert.equal(original.status, "ok");
      assert.equal(original.reference, reprise.reference);
      assert.equal((await interne.readRequestDetail(personne, original.reference)).events.length, 1);

      for (const ref of actives.slice(0, 10)) {
        const { request } = await interne.readRequestDetail(personne, ref);
        assert.equal(await interne.writeTreatment(personne, ref, request.version, "En cours", "Prise en charge"), "saved");
        const started = (await interne.readRequestDetail(personne, ref)).request.version;
        const writes = await Promise.all([
          interne.writeTreatment(personne, ref, started, "Traitée", "Traitement A"),
          interne.writeTreatment(collègue, ref, started, "Traitée", "Traitement B"),
        ]);
        assert.deepEqual(writes.sort(), ["conflict", "saved"]);
        const treated = (await interne.readRequestDetail(personne, ref)).request.version;
        assert.equal(await interne.writeTreatment(personne, ref, treated, "En cours", "Réouverture"), "saved");
        const reopened = await interne.readRequestDetail(personne, ref);
        assert.equal(reopened.request.status, "En cours");
        assert.equal(reopened.events.length, 4);
        assert.equal(reopened.events.filter((event) => event.status === "Traitée").length, 1);
      }
      const { rows: [preuve] } = await db.query(`
        SELECT (SELECT count(*)::int FROM nova.confirmation_attempts) AS essais,
          (SELECT count(*)::int FROM nova.confirmation_queue WHERE state = 'pending') AS en_attente
      `);
      assert.deepEqual(preuve, { essais: 0, en_attente: references.size + 1 });
      console.log(JSON.stringify({ dimensions, mesures, dépôtsRetrouvés: actives.length, reprisesSansDoublon: 1,
        traitementsAvecConflitEtRéouverture: 10, envoisDéclenchés: preuve.essais }, null, 2));
    } finally {
      await Promise.all([internes.end(), publics.end()]);
    }
  });
});
