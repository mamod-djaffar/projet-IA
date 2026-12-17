import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { appelerConfirmations } from "../../scripts/exploitation/confirmation-planifiee.mjs";
import { origineRecette } from "./41-42-prevol-cible.mjs";
import { chronométrer, résumerMesures } from "./45-mesures.mjs";
import { fillDeposit } from "./formulaire-depot.mjs";

const délai = 15_000;
const dépôt = "/api/demandes";
const référenceValide = /^NS-[A-F0-9]{32}$/;

export async function mesurerDépôt(navigateur, origine, destinataire) {
  const contexte = await navigateur.newContext({ serviceWorkers: "block" });
  let autorisé = false;
  let envoyé = false;
  let référence = null;
  try {
    await contexte.route("**/*", async (route) => {
      const requête = route.request();
      const url = new URL(requête.url());
      if (url.origin !== origine.origin) return route.abort();
      if (["GET", "HEAD"].includes(requête.method())) return route.continue();
      if (!autorisé || envoyé || requête.method() !== "POST" || url.pathname !== dépôt || url.search) return route.abort();

      let saisie;
      try { saisie = requête.postDataJSON(); }
      catch { return route.abort(); }
      if (saisie?.values?.email !== destinataire) return route.abort();
      envoyé = true;
      try {
        const réponse = await route.fetch({ maxRedirects: 0, maxRetries: 0, timeout: délai });
        if (réponse.status() >= 300 && réponse.status() < 400) return await route.abort();
        await route.fulfill({ response: réponse });
      } catch {
        await route.abort();
      }
    });

    const page = await contexte.newPage();
    page.setDefaultTimeout(délai);
    await page.goto(origine.href, { waitUntil: "domcontentloaded" });
    await fillDeposit(page, "Mesure du dépôt de remise",
      "Demande fictive de recette pour mesurer le délai de confirmation.", { email: destinataire });

    autorisé = true;
    const mesure = await chronométrer(async () => {
      const [réponse] = await Promise.all([
        page.waitForResponse((response) =>
          response.url() === new URL(dépôt, origine).href && response.request().method() === "POST"),
        page.getByRole("button", { name: "Envoyer ma demande", exact: true }).click(),
      ]);
      if (!réponse.ok()) {
        return réponse.status() === 429 ? "quota atteint (HTTP 429)" : `dépôt sans confirmation (HTTP ${réponse.status()})`;
      }

      await page.getByRole("heading", { name: "Votre demande est enregistrée", exact: true }).waitFor();
      const repère = page.getByRole("status").filter({ hasText: référenceValide });
      await repère.waitFor({ state: "visible" });
      référence = (await repère.innerText()).trim();
    });

    return { référence, dépôtTransmis: envoyé, mesures: résumerMesures([mesure], 3000) };
  } finally {
    await contexte.close();
  }
}

export async function recetteDépôt(entrée, accord, env = process.env, {
  vérifier = appelerConfirmations,
  lancer = () => chromium.launch({ channel: "msedge" }),
} = {}) {
  if (accord !== "--depot-fictif") throw new Error("Ajouter --depot-fictif après autorisation du dépôt unique.");
  const origine = origineRecette(entrée);
  const destinataire = env.NOVA_EMAIL_TEST_RECIPIENT?.trim();
  if (!destinataire) throw new Error("Renseigner la boîte de recette. Aucun dépôt tenté.");
  try {
    await vérifier("--verifier", { ...env, NOVA_CONFIRMATION_ORIGIN: origine.origin });
  } catch {
    throw new Error("Précontrôle email refusé. Aucun dépôt tenté.");
  }
  const navigateur = await lancer();
  try {
    return await mesurerDépôt(navigateur, origine, destinataire);
  } finally {
    await navigateur.close();
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const [origine, accord, ...reste] = process.argv.slice(2);
    const résultat = await recetteDépôt(origine, reste.length === 0 ? accord : undefined);
    console.log(JSON.stringify({ dateUTC: new Date().toISOString(), ...résultat }));
    if (résultat.mesures.réussies !== 1) process.exitCode = 1;
  } catch {
    console.error("Recette interrompue. Vérifier l’accord, l’origine HTTPS, le précontrôle email et Edge. Ne pas relancer avant de vérifier si un dépôt a été transmis.");
    process.exitCode = 1;
  }
}
