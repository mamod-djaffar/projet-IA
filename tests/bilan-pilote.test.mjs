import assert from "node:assert/strict";
import { test } from "node:test";
import { calculerBilan, rédigerBilan } from "../scripts/exploitation/bilan-pilote.mjs";

const revue = (date, sollicitations = 10, oublis = 1, exclusions = 2) => ({ date, sollicitations, oublis, exclusions });
const avant = { début: "2026-11-30", fin: "2026-11-30", canaux: ["email", "téléphone"], revues: [revue("2026-11-30", 10, 3)] };
const pilote = { début: "2026-12-01", fin: "2026-12-14", canaux: ["téléphone", "email"],
  revues: Array.from({ length: 14 }, (_, i) => revue(`2026-12-${String(i + 1).padStart(2, "0")}`)) };

test("Le bilan compare les taux par période à périmètre égal et garde les exclusions dans le dénominateur", () => {
  const bilan = calculerBilan({ avant, pilote });
  assert.equal(bilan.comparaison, "comparable");
  assert.equal(bilan.pilote.tauxOubliPourcent, 10);
  assert.equal(bilan.pilote.sollicitations, 140);
  assert.equal(bilan.pilote.oublis, 14);
  assert.equal(bilan.pilote.exclusions, 28);
  assert.equal(bilan.écartPoints, -20);
});

test("Les données manquantes, les canaux différents et le zéro ne produisent pas une baisse", () => {
  const incomplet = calculerBilan({ avant, pilote: { ...pilote, revues: pilote.revues.slice(1) } });
  assert.equal(incomplet.comparaison, "pilote_incomplet");
  assert.equal(incomplet.écartPoints, null);
  for (const cas of [null, { ...avant, canaux: ["téléphone"] }, { ...avant, revues: [] },
    { ...avant, revues: [revue("2026-11-30", 0, 0, 0)] }]) {
    const bilan = calculerBilan({ avant: cas, pilote });
    assert.equal(bilan.comparaison, "première_mesure");
    assert.equal(bilan.écartPoints, null);
  }
});

test("Le bilan refuse les doublons, les dates invalides et les totaux incohérents", () => {
  for (const revues of [[...pilote.revues, pilote.revues[0]], [revue("2026-11-31")], [revue("2026-12-01", 2, 1, 2)]]) {
    assert.throws(() => calculerBilan({ avant, pilote: { ...pilote, revues } }));
  }
  assert.throws(() => calculerBilan({ avant: { ...avant, fin: pilote.début }, pilote }), /précéder/);
});

test("Le rapport sépare les preuves manquantes, les deux états des emails et la décision humaine", () => {
  const rapport = rédigerBilan(calculerBilan({ avant, pilote }));
  assert.match(rapport, /\| Pilote \| 14\/14 \| 140 \| 14 \| 28 \| 10 % \|/);
  assert.match(rapport, /-20 point/);
  assert.match(rapport, /Emails acceptés[\s\S]*Emails reçus/);
  assert.match(rapport, /À dater et à compléter par la direction/);
  assert.match(rédigerBilan(calculerBilan({ avant: null, pilote })), /première mesure/);
  assert.match(rédigerBilan(calculerBilan({ avant, pilote: { ...pilote, revues: [] } })), /Aucun écart calculable/);
});
