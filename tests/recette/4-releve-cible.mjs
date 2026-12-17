import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { origineRecette, vérifierCible } from "./41-42-prevol-cible.mjs";
import { vérifierNotice } from "./48-notice-cible.mjs";

async function contrôlerNotice(origine, support) {
  const navigateur = await chromium.launch({ channel: "msedge" });
  try {
    return await vérifierNotice(navigateur, origine, support);
  } finally {
    await navigateur.close();
  }
}

export async function préparerRelevé(adresse, version, support, {
  prévol = vérifierCible,
  notice = contrôlerNotice,
} = {}) {
  if (!/^[0-9a-f]{40}$/.test(version ?? "") || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(support ?? "")) {
    throw new Error("Indiquer le commit complet de la version et le contact de support attendu.");
  }
  const origine = origineRecette(adresse);
  const dateUTC = new Date().toISOString();
  const contrôles = await prévol(origine.href);
  let confidentialité;
  try {
    const preuve = await notice(origine, support);
    confidentialité = {
      noticePédagogique: preuve.noticePédagogique === true,
      détailOuvert: preuve.détailOuvert === true,
      contactConforme: preuve.contactConforme === true,
    };
  } catch {
    confidentialité = { état: "indisponible" };
  }
  return {
    dateUTC, origine: origine.origin, versionDéclarée: version,
    contrôles: contrôles.résultats, confidentialité,
    conforme: contrôles.résultats.every(({ résultat }) => résultat === "conforme") &&
      confidentialité.noticePédagogique === true && confidentialité.détailOuvert === true &&
      confidentialité.contactConforme === true,
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const [adresse, version, support, ...reste] = process.argv.slice(2);
    if (reste.length) throw new Error("Trop d’arguments.");
    const relevé = await préparerRelevé(adresse, version, support);
    console.log(JSON.stringify(relevé, null, 2));
    if (!relevé.conforme) process.exitCode = 1;
  } catch {
    console.error("Indiquer l’origine HTTPS, le commit complet et le contact de support attendu.");
    process.exitCode = 1;
  }
}
