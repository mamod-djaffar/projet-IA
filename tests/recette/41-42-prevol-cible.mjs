import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const délaiMs = 12_000;
const redirections = [301, 302, 307, 308];

export function origineRecette(entrée, local = false) {
  let url;
  try { url = new URL(entrée); }
  catch { throw new Error("Origine de recette invalide."); }
  const boucleLocale = url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if ((local ? !boucleLocale : url.protocol !== "https:") || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Indiquer uniquement l’origine HTTPS de recette, ou une adresse de boucle locale avec --local.");
  }
  if (!local && process.env.NODE_TLS_REJECT_UNAUTHORIZED === "0") {
    throw new Error("Réactiver la vérification des certificats avant de contrôler la cible.");
  }
  return url;
}

export async function contexteLecture(navigateur, url, options = {}) {
  const contexte = await navigateur.newContext({ ...options, serviceWorkers: "block" });
  await contexte.route("**/*", (requête) => {
    const demande = requête.request();
    return new URL(demande.url()).origin === url.origin && ["GET", "HEAD"].includes(demande.method())
      ? requête.continue() : requête.abort();
  });
  return contexte;
}

function sansCache(response) {
  return response.headers.get("cache-control")?.split(",").some((valeur) => valeur.trim().toLowerCase() === "no-store") ?? false;
}

async function accèsSansSession(url) {
  const navigateur = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const contexte = await contexteLecture(navigateur, url);
    const page = await contexte.newPage();
    await page.goto(new URL("/interne/demandes", url).href, { waitUntil: "domcontentloaded", timeout: délaiMs });
    await page.waitForURL((destination) => destination.origin === url.origin && destination.pathname === "/connexion",
      { timeout: délaiMs });
    await page.getByRole("heading", { name: "Connexion à l’espace interne", exact: true }).waitFor({ timeout: délaiMs });
    return true;
  } finally { await navigateur.close(); }
}

export async function vérifierCible(entrée, { local = false, http = fetch, vérifierAccès = accèsSansSession } = {}) {
  const url = origineRecette(entrée, local);
  const résultats = [];

  async function relever(contrôle, test) {
    try { résultats.push({ contrôle, résultat: await test() ? "conforme" : "écart" }); }
    catch { résultats.push({ contrôle, résultat: "indisponible" }); }
  }

  async function lire(adresse, méthode, test) {
    const réponse = await http(adresse, { method: méthode, redirect: "manual", signal: AbortSignal.timeout(délaiMs) });
    try { return await test(réponse); }
    finally { if (!réponse.bodyUsed) await réponse.body?.cancel(); }
  }
  const route = (chemin, méthode, test) => lire(new URL(chemin, url), méthode, test);

  if (!local) await relever("redirection_http_vers_https", () => {
    const httpPublic = new URL(`http://${url.hostname}/`);
    return lire(httpPublic, "GET", (réponse) => redirections.includes(réponse.status) &&
      new URL(réponse.headers.get("location") || "/", httpPublic).href === url.href);
  });
  await relever("accueil", () => route("/", "GET", (réponse) => réponse.status === 200));
  await relever("catégories_actives", () => route("/api/demandes/categories", "GET", async (réponse) => {
    if (!réponse.ok || !sansCache(réponse)) return false;
    const { categories } = await réponse.json();
    return Array.isArray(categories) && categories.length > 0 && categories.every((catégorie) =>
      typeof catégorie?.id === "string" && typeof catégorie.name === "string");
  }));
  await relever("liste_sans_session", () => vérifierAccès(url));
  await relever("page_mot_de_passe_protégée", () => route("/connexion/mot-de-passe", "GET", (réponse) =>
    réponse.status === 200 && sansCache(réponse) && réponse.headers.get("referrer-policy") === "no-referrer"));
  await relever("sonde_sans_secret", () => route("/api/exploitation/sante", "GET", (réponse) => réponse.status === 404 && sansCache(réponse)));
  await relever("tâche_email_sans_secret", () => route("/api/exploitation/confirmations", "HEAD", (réponse) => réponse.status === 404 && sansCache(réponse)));
  return { mode: local ? "local" : "cible", versionContrôle: 1, résultats };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [, , adresse, option] = process.argv;
  try {
    if (!adresse || (option && option !== "--local") || process.argv.length > 4) {
      throw new Error("Usage : node tests/recette/41-42-prevol-cible.mjs ORIGINE [--local]");
    }
    const preuve = await vérifierCible(adresse, { local: option === "--local" });
    console.log(JSON.stringify({ dateUTC: new Date().toISOString(), ...preuve }, null, 2));
    if (preuve.résultats.some(({ résultat }) => résultat !== "conforme")) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
