import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { comparerRéceptions, préparerRelevé } from "./45-delais-reception.mjs";

const document = await readFile(new URL("../../_bmad-output/implementation-artifacts/tests/3-5-4-5-confirmations-2026-12-11.md", import.meta.url), "utf8");
const référence = "NS-08EA3A3295B44A9CB794A92CE5000F35";
const csv = (...lignes) => ["reference;reception", ...lignes].join("\n");

test("Le relevé laisse neuf heures manquantes et joint les trois horodatages du premier message", () => {
  const résultat = comparerRéceptions(document, csv(`${référence};2026-12-11T18:29:00+01:00`));
  assert.equal(résultat.heuresRenseignées, 1);
  assert.deepEqual(résultat.messages[0], {
    référence, enregistrementUTC: "2026-12-11T17:28:28.301Z", acceptationUTC: "2026-12-11T17:28:32.353Z",
    réceptionUTC: "2026-12-11T17:29:00.000Z", délaiMinMs: 31_699, délaiMaxMs: 32_698, résultat: "sous_la_cible",
  });
  assert.equal(résultat.messages.filter((message) => message.résultat === "heure_manquante").length, 9);
});

test("Cinq minutes exactement dépassent l’objectif strict, et une seconde arrondie peut être indécidable", () => {
  for (const [heure, verdict] of [["18:33:28.301", "hors_cible"], ["18:33:28", "à_préciser"], ["18:33:28.300", "sous_la_cible"]]) {
    assert.equal(comparerRéceptions(document, csv(`${référence};2026-12-11T${heure}+01:00`)).messages[0].résultat, verdict);
  }
});

test("Le calcul refuse les doublons, les heures sans fuseau et les références étrangères", () => {
  const ligne = `${référence};2026-12-11T18:29:00+01:00`;
  assert.throws(() => comparerRéceptions(document, csv(ligne, ligne)), /répétée/);
  assert.throws(() => comparerRéceptions(document, csv(`${référence};2026-12-11T18:29`)), /fuseau/);
  assert.throws(() => comparerRéceptions(document, csv(`${référence};2026-12-11T18:28:10+01:00`)), /antérieure/);
  assert.throws(() => comparerRéceptions(document, csv(`NS-${"0".repeat(32)};2026-12-11T18:29:00+01:00`)), /inconnue/);
});

test("Les heures Yahoo à la minute suffisent lorsque tout l’intervalle est du même côté de cinq minutes", () => {
  for (const [minute, attendu] of [["18:32", "sous_la_cible"], ["18:33", "à_préciser"], ["18:34", "à_préciser"], ["18:35", "hors_cible"]]) {
    const [résultat] = comparerRéceptions(document, csv(`${référence};2026-12-11T${minute}+01:00`)).messages;
    assert.equal(résultat.résultat, attendu);
    assert.equal(résultat.précision, "minute");
    assert.equal(résultat.délaiMaxMs - résultat.délaiMinMs, 119_998);
  }
});

test("Le modèle contient les dix références et leurs heures connues. Seule la réception est à remplir", () => {
  const modèle = préparerRelevé(document);
  const [enTête, première, ...autres] = modèle.trimEnd().split(/\r?\n/);
  assert.equal(enTête, "reference;depot_enregistre;creation_tem;acceptation_destinataire;reception_yahoo");
  assert.equal(première, `${référence};18:28:28.301;18:28:31.431;18:28:32.353;`);
  assert.equal(autres.length, 9);
  assert.equal(comparerRéceptions(document, modèle).heuresRenseignées, 0);
  const rempli = [enTête, `${première}18:29`, ...autres].join("\n");
  assert.equal(comparerRéceptions(document, rempli).messages[0].réceptionUTC, "2026-12-11T17:29:00.000Z");
  assert.throws(() => comparerRéceptions(document, rempli.replace("18:28:31.431", "18:28:30.431")), /préremplies/);
});

test("Un message reçu un autre jour conserve sa date de réception", () => {
  const résultat = comparerRéceptions(document, csv(`${référence};2026-12-12T08:29:00+01:00`)).messages[0];
  assert.equal(résultat.réceptionUTC, "2026-12-12T07:29:00.000Z");
  assert.equal(résultat.résultat, "hors_cible");
});
