import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const relevé = new URL("../../_bmad-output/implementation-artifacts/tests/3-5-4-5-confirmations-2026-12-11.md", import.meta.url);
const référenceValide = /^NS-[A-F0-9]{32}$/;
const cibleMs = 5 * 60_000;

function convertirHeure(heure) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/.test(heure)) return NaN;
  const date = heure.slice(0, 10);
  const minuit = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(+minuit) || !minuit.toISOString().startsWith(date)) return NaN;
  return Date.parse(heure);
}

function fenêtreRéception(heure) {
  const minute = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(Z|[+-]\d{2}:\d{2})$/.exec(heure);
  if (minute) return { reçuMs: convertirHeure(`${minute[1]}:00${minute[2]}`), avantMs: 59_999, aprèsMs: 59_999 };
  return { reçuMs: convertirHeure(heure), avantMs: 0, aprèsMs: heure.includes(".") ? 0 : 999 };
}

export function comparerRéceptions(document, relevéBoîte) {
  const dépôts = new Map();
  for (const [, référence, dépôt, acceptation] of document.matchAll(
    /^\| (NS-[A-F0-9]{32}) \| ([\d:.]+) \| [\d:.]+ \| ([\d:.]+) \|/gm,
  )) {
    if (dépôts.has(référence)) throw new Error("Une référence est répétée dans le relevé BMAD.");
    const enregistréMs = convertirHeure(`2026-12-11T${dépôt}+01:00`);
    const acceptéMs = convertirHeure(`2026-12-11T${acceptation}+01:00`);
    if (!Number.isFinite(enregistréMs) || !Number.isFinite(acceptéMs) || acceptéMs < enregistréMs) {
      throw new Error("Horaires de dépôt ou d’acceptation incohérents dans le relevé BMAD.");
    }
    dépôts.set(référence, { enregistréMs, acceptéMs });
  }
  if (dépôts.size !== 10) throw new Error("Le relevé BMAD doit contenir exactement les dix dépôts de la recette.");

  const réceptions = new Map();
  const [enTête, ...lignes] = relevéBoîte.trim().split(/\r?\n/);
  if (enTête !== "reference;reception") throw new Error("En-tête attendu : reference;reception.");
  for (const [index, ligne] of lignes.entries()) {
    const [référence, heure, ...reste] = ligne.trim().split(";");
    const numéro = index + 2;
    if (reste.length || !référenceValide.test(référence) || !dépôts.has(référence)) {
      throw new Error(`Ligne ${numéro} : référence inconnue ou colonne en trop.`);
    }
    if (réceptions.has(référence)) throw new Error(`Ligne ${numéro} : référence répétée.`);
    const { reçuMs, avantMs, aprèsMs } = fenêtreRéception(heure ?? "");
    if (!Number.isFinite(reçuMs)) throw new Error(`Ligne ${numéro} : date, heure et fuseau attendus.`);
    const { enregistréMs, acceptéMs } = dépôts.get(référence);
    // Garder une minute de marge de chaque côté si la boîte n’indique pas comment elle arrondit.
    const borneHaute = reçuMs + aprèsMs;
    if (borneHaute < acceptéMs) throw new Error(`Ligne ${numéro} : réception antérieure à l’acceptation.`);
    const délaiMinMs = Math.max(reçuMs - avantMs, acceptéMs) - enregistréMs;
    const délaiMaxMs = borneHaute - enregistréMs;
    const résultat = délaiMaxMs < cibleMs ? "sous_la_cible" : délaiMinMs >= cibleMs ? "hors_cible" : "à_préciser";
    réceptions.set(référence, { réceptionUTC: new Date(reçuMs).toISOString(), délaiMinMs, délaiMaxMs, résultat,
      ...(avantMs ? { précision: "minute" } : {}) });
  }
  const messages = [...dépôts].map(([référence, { enregistréMs, acceptéMs }]) => ({
    référence, enregistrementUTC: new Date(enregistréMs).toISOString(), acceptationUTC: new Date(acceptéMs).toISOString(),
    ...(réceptions.get(référence) ?? { résultat: "heure_manquante" }),
  }));
  return { heuresRenseignées: réceptions.size, messages };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    if (process.argv.length !== 3) throw new Error("Usage : node tests/recette/45-delais-reception.mjs FICHIER.csv");
    let entrées;
    try { entrées = await readFile(process.argv[2], "utf8"); }
    catch { throw new Error("Le fichier des heures de réception est illisible."); }
    const résultat = comparerRéceptions(await readFile(relevé, "utf8"), entrées);
    console.log(JSON.stringify(résultat, null, 2));
    if (résultat.heuresRenseignées !== 10 || résultat.messages.some(({ résultat }) => résultat === "à_préciser")) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
