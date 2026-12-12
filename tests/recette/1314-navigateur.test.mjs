import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { avecZoom200, verifierAffichage, verifierContrastes } from "./44-controles.mjs";

const origin = new URL(process.env.NOVA_RECETTE_ORIGIN ?? "http://localhost:3000").origin;
assert.match(origin, /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/, "La recette doit utiliser un serveur local.");
const accounts = {
  admin: "nova-recette-1314-admin@example.com",
  collaborateur: "nova-recette-1314-collaborateur@example.com",
  desactive: "nova-recette-1314-desactive@example.com",
};
const refs = new Set(Array.from({ length: 26 }, (_, i) => `NS-1314${String(i + 1).padStart(28, "0")}`));
const expectedMessage = "Adresse email ou mot de passe incorrect.";
const requests = "/interne/demandes";
const table = (page) => page.getByRole("table");
const treatmentOnly = process.env.NOVA_RECETTE_TRAITEMENT_SEUL === "1";
const searchOnly = process.env.NOVA_RECETTE_RECHERCHE_SEULE === "1";
const administrationOnly = process.env.NOVA_RECETTE_ADMINISTRATION === "1";
const accessibiliteOnly = process.env.NOVA_RECETTE_ACCESSIBILITE === "1";

async function blockClientScripts(route) {
  if (route.request().resourceType() === "script") await route.abort("blockedbyclient");
  else await route.continue();
}

async function login(page, email, password, { withoutClientScripts = false } = {}) {
  if (withoutClientScripts) await page.route("**/_next/static/**", blockClientScripts);
  try { await page.goto(`${origin}/connexion`, { waitUntil: withoutClientScripts ? "load" : "commit" }); }
  finally {
    if (withoutClientScripts) await page.unroute("**/_next/static/**", blockClientScripts);
  }
  await page.getByRole("textbox", { name: "Adresse email", exact: true }).fill(email);
  try {
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  } catch {
    throw new Error("Impossible de remplir le champ mot de passe.");
  }
  const submit = page.getByRole("button", { name: "Se connecter", exact: true });
  if (!withoutClientScripts) {
    await submit.click();
    return;
  }
  const [request] = await Promise.all([
    page.waitForRequest((request) => request.isNavigationRequest() &&
      request.method() === "POST" && new URL(request.url()).pathname === "/connexion"),
    submit.click(),
  ]);
  assert.equal(await request.headerValue("origin"), origin,
    "Le serveur doit pouvoir reconnaître l’origine du formulaire de connexion avant le chargement du JavaScript.");
}

async function waitForInternalRequests(page) {
  const ready = table(page);
  const loginError = page.locator("form.login-form").getByRole("alert");
  const accessError = page.getByRole("heading", { name: /^(Espace interne indisponible|Accès à l’espace interne)$/ });
  const listError = page.getByText("Impossible de charger les demandes.", { exact: true });
  const emptyList = page.getByText("Aucune demande reçue.", { exact: true });
  try {
    await ready.or(loginError).or(accessError).or(listError).or(emptyList).first().waitFor();
  } catch (error) {
    if (error?.name !== "TimeoutError") throw error;
    assert.fail(new URL(page.url()).pathname === "/connexion"
      ? "La connexion n’a pas ouvert l’espace interne. Vérifiez la réponse à la connexion dans le journal du serveur."
      : "L’espace interne n’a affiché ni liste ni message d’accès.");
  }
  if (await ready.isVisible()) return;
  for (const symptom of [loginError, accessError, listError, emptyList]) {
    if (await symptom.isVisible()) assert.fail(await symptom.innerText());
  }
  assert.fail("La liste des demandes n’est pas disponible.");
}

async function mustBeSignedOut(page) {
  await page.waitForURL(/\/connexion(?:\?|$)/);
  await page.getByRole("heading", { name: "Connexion à l’espace interne" }).waitFor();
  assert.equal(await table(page).count(), 0);
}

async function visibleRows(page) {
  await table(page).waitFor();
  return table(page).locator("tbody tr").evaluateAll((rows) => rows.map((row) => {
    const cells = [...row.querySelectorAll("td")];
    const values = cells.map((cell) => Array.from(cell.childNodes)
      .filter((node) => !node.classList?.contains("mobile-cell-label"))
      .map((node) => node.textContent).join("").trim());
    return { values, date: row.querySelector("time")?.dateTime };
  }));
}

async function allPages(page) {
  const rows = [];
  const footer = page.getByRole("navigation", { name: "Pagination des demandes" });
  for (let index = 1; index <= 100; index++) {
    const currentRows = await visibleRows(page);
    assert.ok(currentRows.length > 0 && currentRows.length <= 25);
    const label = (await footer.innerText()).match(/(\d+)–(\d+) sur (\d+)\s*·\s*Page (\d+) sur (\d+)/u);
    assert.ok(label, "Compteur de pagination introuvable");
    const [, first, last, total, current, pageCount] = label.map(Number);
    assert.equal(current, index);
    assert.equal(first, 25 * (index - 1) + 1);
    assert.equal(last, Math.min(25 * index, total));
    assert.equal(currentRows.length, last - first + 1);
    rows.push(...currentRows);
    const next = footer.getByRole("link", { name: "Suivante" });
    if (index === pageCount) {
      assert.equal(await next.count(), 0);
      assert.equal(rows.length, total);
      return rows;
    }
    await next.click();
    await page.waitForURL((url) => url.searchParams.get("page") === String(index + 1));
  }
  assert.fail("Plus de 100 pages dans cette recette.");
}

test(accessibiliteOnly ? "Recette clavier, mobile et zoom de la story 4.4" :
  administrationOnly ? "Recette des accès à l’administration" :
  treatmentOnly && searchOnly ? "Recette navigateur des stories 1.5, 1.7 et 1.8" :
  searchOnly ? "Recette navigateur de la story 1.5" : treatmentOnly ? "Recette navigateur des stories 1.7 et 1.8" : "Recette navigateur Nova Services", {
  skip: process.env.NOVA_RECETTE_RUN !== "1" ? "Exécuter le SQL de recette après accord, puis utiliser le lanceur PowerShell." : false,
}, async (t) => {
  const secrets = {
    admin: process.env.NOVA_RECETTE_ADMIN,
    collaborateur: process.env.NOVA_RECETTE_COLLABORATEUR,
    desactive: process.env.NOVA_RECETTE_DESACTIVE,
  };
  const requiredRoles = treatmentOnly || administrationOnly ? ["admin", "collaborateur"] :
    searchOnly || accessibiliteOnly ? ["admin"] : Object.keys(secrets);
  assert.ok(requiredRoles.every((role) => secrets[role]), "Les mots de passe des comptes fictifs utilisés sont requis.");
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  t.after(() => browser.close());

  async function scenario(label, run, group = "standard") {
    if (administrationOnly && group !== "administration") return;
    if ((treatmentOnly || searchOnly) && !(treatmentOnly && group === "treatment") && !(searchOnly && group === "search")) return;
    await t.test(label, async () => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      try { await run(await context.newPage(), context); }
      finally { await context.close(); }
    });
  }

  if (accessibiliteOnly) {
    let rowsDesktop;
    async function verifierParcours(page, label) {
      const routes = [["/", "form"], ["/connexion", ".login-form"]];
      for (const [route, ready] of routes) {
        await page.goto(origin + route);
        await page.locator(ready).first().waitFor();
        await verifierAffichage(page, route + " " + label);
        await page.keyboard.press("Tab");
        assert.equal(await page.locator(":focus").textContent(), "Aller au contenu");
        assert.equal(await page.locator(":focus").evaluate((element) => getComputedStyle(element).outlineStyle), "solid");
        if (route === "/connexion" && await page.getByRole("link", { name: "Mot de passe oublié ?", exact: true }).count()) {
          routes.push(["/connexion/recuperation", "h1"], ["/connexion/mot-de-passe", "h1"]);
        }
      }
      await login(page, accounts.admin, secrets.admin);
      await waitForInternalRequests(page);
      await verifierAffichage(page, "Demandes " + label);
      await verifierContrastes(page);
      const rows = await visibleRows(page);
      if (rowsDesktop) assert.deepEqual(rows, rowsDesktop, "La liste mobile doit conserver les mêmes données.");
      else rowsDesktop = rows;
      await table(page).locator("tbody tr").first().getByRole("link").first().click();
      await page.getByRole("heading", { name: "Traitement", level: 2, exact: true }).waitFor();
      await verifierAffichage(page, "Détail " + label);
      if (!await page.getByRole("navigation", { name: "Espace interne" }).getByRole("link", { name: "Paramètres", exact: true }).count()) return;
      for (const [route, title] of [["/interne/utilisateurs", "Utilisateurs"], ["/interne/parametres", "Paramètres"]]) {
        await page.goto(origin + route);
        await page.getByRole("heading", { name: title, exact: true }).waitFor();
        await verifierAffichage(page, title + " " + label);
      }
      const edit = page.getByRole("button", { name: "Modifier le contact", exact: true });
      await edit.focus();
      await page.keyboard.press("Enter");
      await page.getByRole("heading", { name: "Adresse de support", exact: true }).waitFor();
      await page.waitForFunction(() => document.activeElement?.textContent === "Adresse de support");
      await page.getByRole("button", { name: "Annuler", exact: true }).click();
      await page.waitForFunction(() => document.activeElement?.textContent === "Modifier le contact");
    }
    for (const largeur of [1280, 360]) {
      await t.test(`Parcours à ${largeur} px`, async () => {
        const page = await browser.newPage({ viewport: { width: largeur, height: 900 } });
        try { await verifierParcours(page, `${largeur} px`); }
        finally { await page.close(); }
      });
    }
    await t.test("Parcours avec le zoom de page Edge à 200 %", async () => {
      await avecZoom200((page) => verifierParcours(page, "à 200 %"));
    });
    return;
  }

  if (administrationOnly) {
    await scenario("Accès direct à Utilisateurs et Paramètres, puis retour aux demandes", async (page) => {
      await login(page, accounts.collaborateur, secrets.collaborateur);
      await waitForInternalRequests(page);
      for (const [path, title] of [["utilisateurs", "Utilisateurs"], ["parametres", "Paramètres"]]) {
        assert.equal(await page.getByRole("link", { name: title, exact: true }).count(), 0);
        await page.goto(`${origin}/interne/${path}`);
        await page.waitForURL(`${origin}/interne/acces?motif=interdit`);
        await page.getByText("Cette page est réservée aux administrateurs.", { exact: true }).waitFor();
        assert.equal(await page.getByRole("heading", { name: title, exact: true }).count(), 0);
        await page.getByRole("link", { name: "Revenir aux demandes", exact: true }).click();
        await waitForInternalRequests(page);
      }
      await page.getByRole("button", { name: "Se déconnecter", exact: true }).click();
      await mustBeSignedOut(page);
      await login(page, accounts.admin, secrets.admin);
      await waitForInternalRequests(page);
      await page.getByRole("link", { name: "Utilisateurs", exact: true }).click();
      await page.getByRole("heading", { name: accounts.collaborateur, exact: true }).waitFor();
      await page.getByRole("link", { name: "Paramètres", exact: true }).click();
      await page.getByRole("heading", { name: "Catégories", exact: true }).waitFor();
      await page.getByRole("heading", { name: "Contact de support", exact: true }).waitFor();
    }, "administration");
  }

  await scenario("1.3 · accès actif, déconnexion, retour, actualisation et accès direct", async (page) => {
    for (const role of ["admin", "collaborateur"]) {
      await login(page, accounts[role], secrets[role]);
      await waitForInternalRequests(page);
      await page.getByRole("button", { name: "Se déconnecter" }).click();
      await mustBeSignedOut(page);
      await page.goBack();
      await mustBeSignedOut(page);
      await page.reload();
      await mustBeSignedOut(page);
    }
    await page.goto(`${origin}${requests}`);
    await mustBeSignedOut(page);
    for (const route of ["/", "/connexion"]) {
      await page.goto(`${origin}${route}`);
      await page.getByRole("heading", { name: /Déposer une demande|Connexion à l’espace interne/i }).waitFor();
      assert.equal(await page.getByRole("link", { name: /inscription|créer un compte/i }).count(), 0);
      assert.equal(await page.getByRole("button", { name: /inscription|créer un compte/i }).count(), 0);
    }
  });

  await scenario("1.3 · identifiants refusés et compte désactivé", async (page) => {
    for (const email of ["nova-recette-1314-inconnu@example.com", accounts.collaborateur]) {
      await login(page, email, "Invalide-recette-1314!");
      const failure = page.getByRole("alert").filter({ hasText: expectedMessage });
      await failure.waitFor();
      assert.equal(await failure.innerText(), expectedMessage);
      await page.goto(`${origin}${requests}`);
      await mustBeSignedOut(page);
    }
    await login(page, accounts.desactive, secrets.desactive);
    await page.getByText("Votre compte est désactivé. Contactez le support.").waitFor();
    const support = page.getByRole("main").locator("footer.support").getByRole("link")
      .and(page.locator("a[href^='mailto:']"));
    await support.waitFor();
    assert.equal(await table(page).count(), 0);
    await page.goto(`${origin}${requests}`);
    await mustBeSignedOut(page);
  });

  await scenario("1.3 · session absente et écran de retour autorisé", async (page, context) => {
    await login(page, accounts.collaborateur, secrets.collaborateur);
    await table(page).waitFor();
    await page.goto(`${origin}/interne/acces`);
    await page.getByRole("link", { name: "Revenir aux demandes" }).click();
    await table(page).waitFor();
    await context.clearCookies();
    await page.reload();
    await mustBeSignedOut(page);
    await page.getByText(/reconnectez-vous/).waitFor();
  });

  await scenario("1.4 · tri, pagination, vue À traiter et fiche mobile", async (page) => {
    await login(page, accounts.admin, secrets.admin);
    await page.waitForURL(/\/interne\/demandes$/);
    const desktop = await visibleRows(page);
    assert.equal(await table(page).evaluate((element) => getComputedStyle(element).display), "table");
    await page.setViewportSize({ width: 360, height: 800 });
    assert.equal(await table(page).evaluate((element) => getComputedStyle(element).display), "block");
    await page.locator(".mobile-cell-label").first().waitFor();
    assert.ok(JSON.stringify(await visibleRows(page)) === JSON.stringify(desktop), "Les fiches reprennent les mêmes champs que le tableau.");
    await page.setViewportSize({ width: 1280, height: 900 });

    const all = await allPages(page);
    assert.equal(all.filter(({ values }) => refs.has(values[0])).length, 26);
    assert.equal(new Set(all.map(({ values }) => values[0])).size, all.length, "Aucun doublon d’une page à l’autre.");
    for (let i = 0; i < all.length; i++) {
      const row = all[i];
      assert.ok(row.values.length === 6 && row.values.every(Boolean) && Number.isFinite(Date.parse(row.date)));
      if (i > 0) {
        const previous = all[i - 1];
        assert.ok(previous.date > row.date || (previous.date === row.date && previous.values[0] > row.values[0]));
      }
    }
    await page.getByRole("link", { name: "À traiter", exact: true }).click();
    await page.waitForURL((url) => url.searchParams.get("vue") === "a-traiter");
    const pending = await allPages(page);
    const fixtureStatuses = pending.filter(({ values }) => refs.has(values[0])).map(({ values }) => values[4]);
    assert.equal(fixtureStatuses.filter((status) => status === "Nouvelle").length, 9);
    assert.equal(fixtureStatuses.filter((status) => status === "En cours").length, 9);
    assert.ok(pending.every(({ values }) => ["Nouvelle", "En cours"].includes(values[4])));
  });

  if (process.env.NOVA_RECETTE_DETAIL === "1") {
    await scenario("1.6 · ouvrir le dépôt, retrouver le contexte et fermer le détail hors session", async (page) => {
      await login(page, accounts.collaborateur, secrets.collaborateur);
      await table(page).waitFor();
      await page.getByRole("link", { name: "À traiter", exact: true }).click();
      await page.waitForURL((url) => url.searchParams.get("vue") === "a-traiter");
      const fixture = () => table(page).getByRole("link", { name: /^NS-1314\d{28}$/ }).first();
      await table(page).waitFor();
      for (let index = 1; await fixture().count() === 0 && index < 100; index++) {
        await page.getByRole("link", { name: "Suivante", exact: true }).click();
        await page.waitForURL((url) => url.searchParams.get("page") === String(index + 1));
        await table(page).waitFor();
      }
      const listUrl = page.url();
      await fixture().click();
      await page.getByRole("heading", { name: "Dépôt original" }).waitFor();
      const detailUrl = page.url();
      await page.getByText("Donnée fictive de recette Nova Services.", { exact: true }).waitFor();
      await page.getByText(/Création par le dépôt public/).waitFor();
      assert.equal(await page.getByRole("region", { name: "Dépôt original" }).locator("textarea, input").count(), 0);
      await page.getByRole("link", { name: "Retour aux demandes" }).click();
      await page.waitForURL(listUrl);
      await table(page).waitFor();
      await page.goto(`${origin}${requests}/NS-REFERENCENEEXISTANTPAS`);
      await page.getByRole("heading", { name: "Demande introuvable" }).waitFor();
      await page.getByRole("button", { name: "Se déconnecter" }).click();
      await mustBeSignedOut(page);
      await page.goto(detailUrl);
      await mustBeSignedOut(page);
      assert.equal(await page.getByRole("heading", { name: "Dépôt original" }).count(), 0);
    });
  }

  if (treatmentOnly || process.env.NOVA_RECETTE_TRAITEMENT === "1") {
    await scenario("1.7–1.8 · traitement, conflit de deux sessions et conservation du brouillon", async (page, context) => {
      const marker = randomUUID();
      const response = await context.request.post(`${origin}/api/demandes`, { data: {
        key: marker,
        values: {
          name: "Visiteur fictif", email: "nova-recette-1718@example.com", phone: "0100000000",
          subject: `Recette traitement ${marker}`, category: "informations", description: "Dépôt fictif créé pour cet essai.",
        },
      } });
      assert.equal(response.status(), 200, "Le formulaire doit pouvoir créer le nouveau dépôt fictif.");
      const { reference } = await response.json();
      assert.match(reference, /^NS-[A-F0-9]{32}$/);
      const detailUrl = `${origin}${requests}/${reference}`;
      const peerContext = await browser.newContext();
      try {
        const peer = await peerContext.newPage();
        await login(page, accounts.collaborateur, secrets.collaborateur);
        await waitForInternalRequests(page);
        await login(peer, accounts.admin, secrets.admin);
        await waitForInternalRequests(peer);
        const treatment = (app) => app.getByRole("region", { name: "Traitement", exact: true });
        const target = (app) => treatment(app).getByLabel("Nouveau statut", { exact: true });
        const comment = (app) => treatment(app).getByLabel("Commentaire d’intervention", { exact: true });
        const submit = (app) => treatment(app).getByRole("button", { name: "Enregistrer le traitement", exact: true }).click();
        const history = (app) => app.getByRole("region", { name: "Historique", exact: true }).getByRole("listitem");
        const transition = (app, label) => history(app).filter({ hasText: label });
        async function expectTransition(app, label) {
          try {
            await transition(app, label).waitFor({ timeout: 15_000 });
          } catch (error) {
            if (error?.name !== "TimeoutError") throw error;
            const alert = treatment(app).getByRole("alert");
            if (await alert.count() === 1 && await alert.isVisible()) {
              assert.fail(`Changement « ${label} » refusé par le formulaire. ${await alert.innerText()}`);
            }
            const refreshed = await treatment(app).getByRole("button", { name: "Recharger l’état actuel", exact: true }).count();
            assert.fail(`Historique sans « ${label} ». ${refreshed ? "Le formulaire attend un rechargement." : "Aucune erreur de formulaire détectée."}`);
          }
        }
        const draft = "  <strong>Intervention</strong>\nTexte conservé.";

        const heading = (app) => app.getByRole("heading", { name: "Traitement", exact: true, level: 2 });
        const delayedContext = await browser.newContext({ storageState: await context.storageState() });
        try {
          const delayed = await delayedContext.newPage();
          await delayed.route("**/_next/static/**", blockClientScripts);
          await delayed.goto(detailUrl);
          await heading(delayed).waitFor();
          assert.equal(await target(delayed).isDisabled(), true, "Le formulaire doit attendre le chargement de son code avant toute saisie.");
        } finally {
          await delayedContext.close();
        }
        for (const [app, role] of [[page, "collaborateur"], [peer, "administrateur"]]) {
          const resources = new Set();
          const capture = (response) => {
            const path = new URL(response.url()).pathname;
            if (response.status() >= 400 && path.startsWith("/_next/")) resources.add(`${response.status()} ${path}`);
          };
          const watchDevelopment = (socket) => {
            if (new URL(socket.url()).pathname === "/_next/hmr") {
              socket.on("socketerror", () => resources.add("connexion de développement /_next/hmr refusée ou interrompue"));
            }
          };
          app.on("response", capture);
          app.on("websocket", watchDevelopment);
          try {
            await app.goto(detailUrl);
            await heading(app).waitFor();
            await treatment(app).locator("form[aria-busy='false']").waitFor();
          } catch (error) {
            if (error?.name !== "TimeoutError") throw error;
            assert.fail(`Le formulaire de traitement n’est pas devenu utilisable pour le profil ${role}. Ressources Next.js en échec : ${[...resources].join(", ") || "aucun échec réseau observé"}.`);
          } finally {
            app.off("response", capture);
            app.off("websocket", watchDevelopment);
          }
        }

        if (process.env.NOVA_RECETTE_SUIVI_EMAIL === "1") {
          const label = { name: "Email de confirmation", exact: true };
          const email = peer.getByRole("region", label);
          await email.getByText("État de l’envoi : À envoyer", { exact: true }).waitFor();
          await email.getByText("Aucune tentative enregistrée.", { exact: true }).waitFor();
          assert.equal(await page.getByRole("region", label).count(), 0);
          const endpoint = `${origin}/api/demandes/confirmation`;
          const own = await context.request.post(endpoint, { data: { reference, key: marker } });
          assert.equal(own.status(), 200);
          assert.deepEqual(await own.json(), { state: "pending" });
          const other = await context.request.post(endpoint, { data: { reference, key: randomUUID() } });
          assert.equal(other.status(), 404);
          t.diagnostic("Suivi email vérifié : état à envoyer pour le dépôt courant, relevé réservé à l’administrateur et mauvaise clé refusée.");
        }

        await target(peer).selectOption("Traitée");
        await comment(peer).fill(draft);
        await target(page).selectOption("En cours");
        await submit(page);
        await expectTransition(page, "Nouvelle → En cours");

        await submit(peer);
        await treatment(peer).getByRole("alert").filter({ hasText: /modifiée entre-temps/ }).waitFor();
        assert.equal(await comment(peer).inputValue(), draft);
        await treatment(peer).getByRole("button", { name: "Recharger l’état actuel", exact: true }).click();
        await treatment(peer).getByRole("status").filter({ hasText: /La version actuelle est affichée/ }).waitFor();
        assert.equal(await comment(peer).inputValue(), draft);
        assert.equal(await history(peer).count(), 2);
        assert.deepEqual(await target(peer).locator("option").allTextContents(), ["Choisissez un statut", "Traitée"]);

        await comment(peer).fill(" \t ");
        await submit(peer);
        await treatment(peer).getByRole("alert").filter({ hasText: /Décrivez l’intervention/ }).waitFor();
        await comment(peer).fill("😀".repeat(1001));
        await submit(peer);
        await treatment(peer).getByRole("alert").filter({ hasText: /dépasse 1 000/ }).waitFor();
        assert.equal(Array.from(await comment(peer).inputValue()).length, 1001);
        assert.equal(await history(peer).count(), 2);

        await comment(peer).fill(draft);
        await peerContext.setOffline(true);
        try {
          await submit(peer);
          await treatment(peer).getByRole("alert").filter({ hasText: /enregistrement.*n’a pas pu être confirmé/ }).waitFor();
          assert.equal(await comment(peer).inputValue(), draft);
          assert.equal(await history(peer).count(), 2);
        } finally { await peerContext.setOffline(false); }

        await peer.waitForFunction(() => navigator.onLine);
        assert.equal(await target(peer).inputValue(), "Traitée", "La cible autorisée reste sélectionnée après l’échec réseau.");
        await submit(peer);
        await expectTransition(peer, "En cours → Traitée");
        await transition(peer, "En cours → Traitée").getByText("<strong>Intervention</strong> Texte conservé.", { exact: true }).waitFor();
        assert.equal(await history(peer).count(), 3);
        await page.reload();
        await transition(page, "En cours → Traitée").waitFor();
        await target(page).selectOption("En cours");
        await submit(page);
        await expectTransition(page, "Traitée → En cours");
        assert.equal(await history(page).count(), 4);
      } finally { await peerContext.close(); }
    }, "treatment");
  }

  if (searchOnly) {
    await scenario("1.5 · recherche, filtres combinés, navigation et période invalide", async (page) => {
      await login(page, accounts.admin, secrets.admin, { withoutClientScripts: true });
      await waitForInternalRequests(page);
      const filter = page.getByRole("form", { name: "Recherche et filtres", exact: true });
      const text = filter.getByLabel("Référence, objet ou nom", { exact: true });
      const search = () => filter.getByRole("button", { name: "Rechercher", exact: true }).click();
      const term = "rEcETTe 1.3–1.4";
      await text.fill(term);
      await search();
      await page.waitForURL((url) => url.searchParams.get("q") === term);
      assert.equal((await allPages(page)).filter(({ values }) => refs.has(values[0])).length, 26);
      const secondPageRef = (await visibleRows(page))[0].values[0];
      await table(page).getByRole("link", { name: secondPageRef, exact: true }).click();
      await page.getByRole("link", { name: "Retour aux demandes", exact: true }).click();
      await page.waitForURL((url) => url.searchParams.get("q") === term && url.searchParams.get("page") === "2");
      assert.equal(await text.inputValue(), term);

      await filter.getByRole("checkbox", { name: "Nouvelle", exact: true }).check();
      await filter.getByRole("checkbox", { name: "En cours", exact: true }).check();
      await filter.getByLabel("Catégorie", { exact: true }).selectOption("informations");
      await filter.getByLabel("Date de début", { exact: true }).fill("2026-12-09");
      await filter.getByLabel("Date de fin", { exact: true }).fill("2026-12-09");
      await search();
      await page.waitForURL((url) => url.searchParams.getAll("statut").length === 2);
      assert.equal(new URL(page.url()).searchParams.has("page"), false);
      assert.equal((await visibleRows(page)).length, 18);

      await filter.getByLabel("Date de début", { exact: true }).fill("2026-12-10");
      await search();
      await filter.getByRole("alert").filter({ hasText: /La date de début/ }).waitFor();
      assert.equal(await table(page).count(), 0);
      await filter.getByRole("link", { name: "Réinitialiser", exact: true }).click();
      await page.waitForURL(`${origin}${requests}`);
      assert.equal(await text.inputValue(), "");

      await text.fill(secondPageRef.toLowerCase());
      await search();
      await page.waitForURL((url) => url.searchParams.get("q") === secondPageRef.toLowerCase());
      assert.equal((await visibleRows(page)).length, 1);
      assert.equal((await visibleRows(page))[0].values[0], secondPageRef);
      const name = "vIsItEuR fIcTiF 26";
      await text.fill(name);
      await search();
      await page.waitForURL((url) => url.searchParams.get("q") === name);
      assert.deepEqual((await visibleRows(page)).map(({ values }) => values[0]), [
        "NS-1314" + "26".padStart(28, "0"),
      ]);
      await text.fill("aucune-demande-fictive-" + randomUUID());
      await search();
      await page.getByText("Aucune demande ne correspond aux critères.", { exact: true }).waitFor();
    }, "search");
  }
});
