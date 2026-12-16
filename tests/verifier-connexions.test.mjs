import assert from "node:assert/strict";
import { test } from "node:test";
import { vérifierConnexions } from "../scripts/exploitation/verifier-connexions.mjs";

const adresse = "postgresql://test:secret-fictif@db.example.test/postgres?sslmode=verify-full";
const env = Object.fromEntries(["DEPOSIT", "INTERNAL", "CONFIRMATION", "MONITOR"].map((usage) =>
  [`NOVA_${usage}_DATABASE_URL`, adresse]));

test("Le précontrôle distingue les rôles limités, croisés et indisponibles sans afficher les erreurs brutes", async () => {
  const preuves = [
    { limité: true, accès: ["nova_deposit"] },
    { limité: true, accès: ["nova_internal", "nova_deposit"] },
    { limité: false, accès: ["nova_confirmation_worker"] },
  ];
  let fermetures = 0;
  const résultats = await vérifierConnexions(env, () => ({
    connect: async () => {},
    query: async () => {
      if (!preuves.length) throw new Error(adresse);
      return { rows: [preuves.shift()] };
    },
    end: async () => { fermetures++; },
  }));
  assert.deepEqual(résultats.map(({ état }) => état), [
    "conforme", "droits inattendus", "droits inattendus", "connexion ou contrôle indisponible",
  ]);
  assert.equal(fermetures, 4);
  assert.ok(!JSON.stringify(résultats).includes("secret-fictif"));
});

test("Un environnement incomplet ou sans vérification TLS déclenche zéro connexion", async () => {
  const résultats = await vérifierConnexions({
    NOVA_DEPOSIT_DATABASE_URL: adresse.replace("verify-full", "require"),
    NOVA_INTERNAL_DATABASE_URL: adresse + "&sslmode=disable",
  }, () => assert.fail("Connexion inattendue"));
  assert.deepEqual(résultats.map(({ état }) => état),
    ["TLS non vérifié", "TLS non vérifié", "configuration absente", "configuration absente"]);
});
