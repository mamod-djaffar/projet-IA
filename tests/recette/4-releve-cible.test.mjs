import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { préparerRelevé } from "./4-releve-cible.mjs";
import { vérifierNotice } from "./48-notice-cible.mjs";

const origine = "https://recette.example.test";
const version = "a".repeat(40);
const support = "support@example.test";
const contrôles = [{ contrôle: "accueil", résultat: "conforme" }];
const prévol = async (adresse) => {
  assert.equal(adresse, origine + "/");
  return { résultats: contrôles };
};

test("Le relevé assemble les contrôles avec une version déclarée et sans adresse de contact", async () => {
  const relevé = await préparerRelevé(origine, version, support, {
    prévol,
    notice: async (url, adresse) => {
      assert.equal(url.origin, origine);
      assert.equal(adresse, support);
      return { noticePédagogique: true, détailOuvert: true, contactConforme: true, adresse };
    },
  });
  assert.equal(relevé.conforme, true);
  assert.equal(relevé.versionDéclarée, version);
  assert.deepEqual(relevé.contrôles, contrôles);
  assert.ok(!JSON.stringify(relevé).includes(support));
});

test("Une notice indisponible conserve les résultats du prévol et sa cause brute reste privée", async () => {
  const relevé = await préparerRelevé(origine, version, support, {
    prévol,
    notice: async () => { throw new Error(support); },
  });
  assert.deepEqual(relevé.confidentialité, { état: "indisponible" });
  assert.deepEqual(relevé.contrôles, contrôles);
  assert.equal(relevé.conforme, false);
  assert.ok(!JSON.stringify(relevé).includes(support));
});

test("Une valeur invalide est refusée avant la première requête", async () => {
  const interdit = () => assert.fail("Appel réseau interdit");
  await assert.rejects(préparerRelevé(origine, "main", support, { prévol: interdit }), /commit complet/);
  await assert.rejects(préparerRelevé("http://recette.example.test", version, support, { prévol: interdit }), /origine HTTPS/);
});

test("Edge ouvre la notice fictive et vérifie l’avertissement et les liens", async (t) => {
  const serveur = createServer((requête, réponse) => {
    assert.equal(requête.method, "GET");
    réponse.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(`<!doctype html>
      <section aria-labelledby="titre">
        <h2 id="titre">Démo Nova Services · Vos données</h2>
        <p>Saisissez un nom, un numéro de téléphone et une demande inventés.
          <a href="mailto:${support}">contact de support affiché</a>
        </p>
        <details><summary>En savoir plus sur vos données</summary>
          <p>Utilisez le <a href="mailto:${support}">contact de support affiché</a>
             pour demander l’accès à une information qui vous concerne.</p>
        </details>
      </section>
      <p>Ne communiquez aucun mot de passe, secret ou donnée sensible.</p>
      <footer class="support"><a href="mailto:${support}">${support}</a></footer>`);
  });
  await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
  t.after(() => new Promise((ok) => serveur.close(ok)));
  const navigateur = await chromium.launch({ channel: "msedge" });
  try {
    const url = new URL(`http://127.0.0.1:${serveur.address().port}/`);
    const preuve = await vérifierNotice(navigateur, url, support);
    assert.deepEqual(preuve, { noticePédagogique: true, détailOuvert: true, contactConforme: true });
  } finally {
    await navigateur.close();
  }
});
