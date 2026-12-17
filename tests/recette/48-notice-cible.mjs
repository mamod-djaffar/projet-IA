import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { contexteLecture, origineRecette } from "./41-42-prevol-cible.mjs";

export async function vérifierNotice(navigateur, origine, support) {
  const contexte = await contexteLecture(navigateur, origine);
  try {
    const page = await contexte.newPage();
    page.setDefaultTimeout(12_000);
    const accueil = await page.goto(origine.href, { waitUntil: "commit" });
    if (!accueil?.ok() || new URL(page.url()).href !== origine.href) throw new Error("Formulaire indisponible.");
    const notice = page.getByRole("region", { name: "Démo Nova Services · Vos données", exact: true });
    await notice.waitFor({ state: "visible" });
    await notice.getByText(/Saisissez un nom, un numéro de téléphone et une demande inventés/).waitFor({ state: "visible" });
    await page.getByText("Ne communiquez aucun mot de passe, secret ou donnée sensible.", { exact: true })
      .waitFor({ state: "visible" });
    const résumé = notice.getByText("En savoir plus sur vos données", { exact: true });
    await résumé.click();
    const contenu = notice.getByText(/pour demander l’accès à une information qui vous concerne/);
    await contenu.waitFor({ state: "visible" });
    const liens = await notice.getByRole("link", { name: "contact de support affiché", exact: true }).all();
    const lienSupport = page.locator("footer.support").getByRole("link");
    await lienSupport.waitFor({ state: "visible" });
    const destination = `mailto:${encodeURIComponent(support).replace(/%40/g, "@")}`;
    const correspond = liens.length === 2 &&
      (await Promise.all(liens.map((lien) => lien.getAttribute("href")))).every((lien) => lien === destination) &&
      await lienSupport.innerText() === support &&
      await lienSupport.getAttribute("href") === destination;
    return { noticePédagogique: true, détailOuvert: true, contactConforme: correspond };
  } finally {
    await contexte.close();
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const [adresse, support, ...reste] = process.argv.slice(2);
    if (reste.length || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(support ?? "")) throw new Error("Paramètres invalides.");
    const origine = origineRecette(adresse);
    const navigateur = await chromium.launch({ channel: "msedge" });
    try {
      const preuve = await vérifierNotice(navigateur, origine, support);
      console.log(JSON.stringify({ dateUTC: new Date().toISOString(), ...preuve }));
      if (!preuve.contactConforme) process.exitCode = 1;
    } finally { await navigateur.close(); }
  } catch {
    console.error("Contrôle interrompu. Vérifier l’origine HTTPS, Edge, la notice pédagogique et le contact attendu.");
    process.exitCode = 1;
  }
}
