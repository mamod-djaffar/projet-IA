import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const relevé = new URL("../../_bmad-output/implementation-artifacts/tests/3-5-4-5-confirmations-2026-12-11.md", import.meta.url);
const référenceValide = /^NS-[A-F0-9]{32}$/;
const cibleMs = 5 * 60_000;
const enTêtePrérempli = "reference;depot_enregistre;creation_tem;acceptation_destinataire;reception_yahoo";
const dateRecette = "2026-12-11";
const fuseauRecette = "+01:00";

function convertirHeure(heure) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/.test(heure)) return NaN;
  const date = heure.slice(0, 10);
  const minuit = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(+minuit) || !minuit.toISOString().startsWith(date)) return NaN;
  return Date.parse(heure);
}

function fenêtreRéception(heure) {
  if (/^\d{2}:\d{2}(?::\d{2}(?:\.\d{3})?)?$/.test(heure)) heure = `${dateRecette}T${heure}${fuseauRecette}`;
  const minute = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(Z|[+-]\d{2}:\d{2})$/.exec(heure);
  if (minute) return { reçuMs: convertirHeure(`${minute[1]}:00${minute[2]}`), avantMs: 59_999, aprèsMs: 59_999 };
  return { reçuMs: convertirHeure(heure), avantMs: 0, aprèsMs: heure.includes(".") ? 0 : 999 };
}

function lireDépôts(document) {
  const dépôts = new Map();
  for (const [, référence, dépôt, création, acceptation] of document.matchAll(
    /^\| (NS-[A-F0-9]{32}) \| ([\d:.]+) \| ([\d:.]+) \| ([\d:.]+) \|/gm,
  )) {
    if (dépôts.has(référence)) throw new Error("Une référence est répétée dans le relevé BMAD.");
    const [enregistréMs, crééMs, acceptéMs] = [dépôt, création, acceptation].map((heure) => convertirHeure(`${dateRecette}T${heure}${fuseauRecette}`));
    if (![enregistréMs, crééMs, acceptéMs].every(Number.isFinite) || crééMs < enregistréMs || acceptéMs < crééMs) {
      throw new Error("Horaires de dépôt ou d’acceptation incohérents dans le relevé BMAD.");
    }
    dépôts.set(référence, { enregistréMs, acceptéMs, heuresConnues: [dépôt, création, acceptation] });
  }
  if (dépôts.size !== 10) throw new Error("Le relevé BMAD doit contenir exactement les dix dépôts de la recette.");
  return dépôts;
}

export function préparerRelevé(document) {
  const lignes = [...lireDépôts(document)].map(([référence, { heuresConnues }]) => [référence, ...heuresConnues, ""].join(";"));
  return [enTêtePrérempli, ...lignes, ""].join("\r\n");
}

export function comparerRéceptions(document, relevéBoîte) {
  const dépôts = lireDépôts(document);
  const réceptions = new Map();
  const référencesLues = new Set();
  const [enTête, ...lignes] = relevéBoîte.trim().split(/\r?\n/);
  const prérempli = enTête === enTêtePrérempli;
  if (!prérempli && enTête !== "reference;reception") throw new Error("Utiliser le modèle prérempli ou l’en-tête reference;reception.");
  for (const [index, ligne] of lignes.entries()) {
    const colonnes = ligne.split(";").map((cellule) => cellule.trim());
    const [référence] = colonnes;
    const heure = colonnes.at(-1);
    const numéro = index + 2;
    if (colonnes.length !== (prérempli ? 5 : 2) || !référenceValide.test(référence) || !dépôts.has(référence)) {
      throw new Error(`Ligne ${numéro} : référence inconnue ou nombre de colonnes incorrect.`);
    }
    if (référencesLues.has(référence)) throw new Error(`Ligne ${numéro} : référence répétée.`);
    référencesLues.add(référence);
    const { enregistréMs, acceptéMs, heuresConnues } = dépôts.get(référence);
    if (prérempli && heuresConnues.some((valeur, i) => colonnes[i + 1] !== valeur)) {
      throw new Error(`Ligne ${numéro} : conserver les trois heures préremplies et renseigner uniquement la dernière colonne.`);
    }
    if (!heure) continue;
    const { reçuMs, avantMs, aprèsMs } = fenêtreRéception(heure);
    if (!Number.isFinite(reçuMs)) throw new Error(`Ligne ${numéro} : date, heure et fuseau attendus.`);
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
    if (process.argv.length !== 3 && !(process.argv.length === 4 && process.argv[2] === "--preparer")) {
      throw new Error("Usage : node tests/recette/45-delais-reception.mjs [--preparer] FICHIER.csv");
    }
    const document = await readFile(relevé, "utf8");
    if (process.argv.length === 4) {
      try { await writeFile(process.argv[3], préparerRelevé(document), { flag: "wx", encoding: "utf8" }); }
      catch (error) {
        if (error.code === "EEXIST") throw new Error("Le fichier existe déjà. Les saisies ont été conservées.");
        throw error;
      }
      console.log("Les dix lignes sont prêtes. Renseigner seulement reception_yahoo.");
    } else {
      let entrées;
      try { entrées = await readFile(process.argv[2], "utf8"); }
      catch { throw new Error("Le fichier des heures de réception est illisible."); }
      const résultat = comparerRéceptions(document, entrées);
      console.log(JSON.stringify(résultat, null, 2));
      if (résultat.heuresRenseignées !== 10 || résultat.messages.some(({ résultat }) => résultat === "à_préciser")) process.exitCode = 1;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
