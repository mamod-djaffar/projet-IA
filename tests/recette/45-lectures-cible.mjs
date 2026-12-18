import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { combineChunks, stringFromBase64URL } from "@supabase/ssr";
import { chromium } from "playwright-core";
import { contexteLecture, origineRecette } from "./41-42-prevol-cible.mjs";
import { releverMesures, résumerMesures } from "./45-mesures.mjs";

const sessionsCapacité = 20;
class ErreurRecette extends Error {}

export function scénarioLectures(option) {
  if (option === undefined || option === "--challenge") return { nom: "challenge", sessions: 2 };
  if (option === "--capacite") return { nom: "capacité", sessions: sessionsCapacité };
  throw new ErreurRecette("Option inconnue. Utiliser --challenge ou --capacite.");
}

export async function lireSessions(états, url, nombre) {
  if (!Array.isArray(états) || états.length !== nombre) throw new ErreurRecette(`Indiquer exactement ${nombre} états Playwright de comptes fictifs.`);
  const identités = new Set();
  const sessions = [];
  for (const [index, état] of états.entries()) {
    const cookies = état?.cookies?.filter((cookie) => /^(?:nova-session)(?:\.\d+)?$/.test(cookie.name) &&
      cookie.domain === url.hostname && cookie.path === "/" && cookie.secure && cookie.httpOnly);
    const cookie = (nom) => cookies?.find(({ name }) => name === nom)?.value ?? null;
    let identité;
    try {
      const session = await combineChunks("nova-session", cookie);
      const { access_token } = JSON.parse(session.startsWith("base64-") ? stringFromBase64URL(session.slice(7)) : session);
      const { sub, exp } = JSON.parse(stringFromBase64URL(access_token.split(".")[1]));
      if (typeof sub === "string" && sub.length && Number.isFinite(exp) && exp * 1000 > Date.now()) identité = sub;
    } catch { /* Les valeurs de session restent privées, même si leur format est invalide. */ }
    if (!identité || identités.has(identité)) throw new ErreurRecette(`Session ${index + 1} absente, expirée ou associée à un compte déjà fourni.`);
    identités.add(identité);
    sessions.push({ cookies, origins: [] });
  }
  return sessions;
}

export async function mesurerLectures(pages, url, référence) {
  const liste = "/interne/demandes";
  const cheminDétail = `${liste}/${référence}`;
  const parcours = [
    ["liste", liste, (page) => page.getByRole("table").locator("tbody tr").first()],
    ["recherche", `${liste}?q=${référence}`, (page) => page.getByRole("table").getByRole("link", { name: référence, exact: true })],
    ["détail", cheminDétail, (page) => page.getByRole("region", { name: "Dépôt original", exact: true })],
  ];
  const résultats = {};
  for (const [nom, chemin, visible] of parcours) {
    const lire = async (page) => {
      const adresse = new URL(chemin, url);
      const réponse = await page.goto(adresse.href, { waitUntil: "commit" });
      if (réponse?.status() !== 200 || page.url() !== adresse.href) return "navigation inattendue";
      await visible(page).waitFor();
    };
    try {
      if (await lire(pages[0])) throw new Error();
    } catch { throw new ErreurRecette(`Lecture de préparation impossible pour le parcours « ${nom} ». Vérifier la référence fictive et les accès.`); }
    const mesures = await releverMesures(pages, lire);
    résultats[nom] = { ...résumerMesures(mesures, 2000), mesures };
  }
  return résultats;
}

async function ouvrirSessions(navigateur, url, nombre) {
  const états = [];
  for (let index = 0; index < nombre; index++) {
    const contexte = await navigateur.newContext({ serviceWorkers: "block" });
    try {
      await contexte.route("**/*", (requête) =>
        new URL(requête.request().url()).origin === url.origin ? requête.continue() : requête.abort());
      const page = await contexte.newPage();
      console.error(`Connecte le compte fictif ${index + 1} sur ${url.origin}.`);
      await page.goto(new URL("/connexion", url).href, { waitUntil: "domcontentloaded", timeout: 12_000 });
      await page.waitForURL((destination) => destination.origin === url.origin &&
        destination.pathname === "/interne/demandes", { timeout: 300_000 }).catch((erreur) => {
        if (erreur.name !== "TimeoutError") throw erreur;
        throw new ErreurRecette(`Connexion du compte fictif ${index + 1} non confirmée dans Edge au bout de cinq minutes.`);
      });
      états.push(await contexte.storageState());
    } finally {
      await contexte.close();
    }
  }
  return états;
}

async function exécuter(adresse, référence, fichier, scénario) {
  if (process.env.PWDEBUG || /\bpw\b|\*/.test(process.env.DEBUG ?? "")) {
    throw new ErreurRecette("Désactiver le débogage Playwright avant de charger des sessions privées.");
  }
  let url;
  try { url = origineRecette(adresse); }
  catch { throw new ErreurRecette("Indiquer l’origine HTTPS de recette avec les certificats vérifiés."); }
  if (!/^NS-[A-F0-9]{32}$/.test(référence ?? "") || !fichier) throw new ErreurRecette("Une référence fictive et un relevé de sessions sont requis.");
  const interactif = fichier === "--connexion";
  if (interactif && scénario.nom !== "challenge") throw new ErreurRecette("La connexion dans Edge est réservée au scénario challenge.");
  let sessions;
  if (!interactif) {
    let états;
    try { états = JSON.parse(await readFile(fichier, "utf8")); }
    catch { throw new ErreurRecette("Le fichier privé de sessions Playwright est illisible."); }
    sessions = await lireSessions(états, url, scénario.sessions);
  }
  const navigateur = await chromium.launch({ channel: "msedge", headless: !interactif });
  try {
    if (interactif) {
      const états = await ouvrirSessions(navigateur, url, scénario.sessions);
      sessions = await lireSessions(états, url, scénario.sessions);
    }
    const pages = await Promise.all(sessions.map(async (storageState) => {
      const contexte = await contexteLecture(navigateur, url, { storageState });
      contexte.setDefaultTimeout(12_000);
      contexte.setDefaultNavigationTimeout(12_000);
      return contexte.newPage();
    }));
    const mesures = await mesurerLectures(pages, url, référence);
    return { dateUTC: new Date().toISOString(), périmètre: scénario.nom,
      sessions: pages.length, cacheNavigateur: "désactivé par l’interception", mesures };
  } finally { await navigateur.close(); }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const [, , adresse, référence, fichier, option] = process.argv;
    if (!adresse || !référence || !fichier || process.argv.length > 6) {
      throw new ErreurRecette("Usage : node tests/recette/45-lectures-cible.mjs ORIGINE RÉFÉRENCE FICHIER_SESSIONS.json|--connexion [--challenge|--capacite]");
    }
    const scénario = scénarioLectures(option);
    const résultat = await exécuter(adresse, référence, fichier, scénario);
    console.log(JSON.stringify(résultat, null, 2));
    if (Object.values(résultat.mesures).some(({ opérations, réussies, sousLaCible }) =>
      scénario.nom === "challenge" ? réussies < opérations : sousLaCible < Math.ceil(opérations * 0.95))) process.exitCode = 1;
  } catch (error) {
    console.error(error instanceof ErreurRecette ? error.message : "La mesure navigateur a été interrompue.");
    process.exitCode = 1;
  }
}
