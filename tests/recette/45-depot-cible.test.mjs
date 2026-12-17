import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { mesurerDépôt, recetteDépôt } from "./45-depot-cible.mjs";

const référence = "NS-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const destinataire = "recette@example.test";

test("le banc refuse une exécution sans accord ou sans précontrôle serveur réussi", async () => {
  let contrôles = 0;
  const options = {
    vérifier: async (mode, env) => {
      contrôles++;
      assert.equal(mode, "--verifier");
      assert.equal(env.NOVA_CONFIRMATION_ORIGIN, "https://recette.example.test");
      assert.equal(env.NOVA_EMAIL_TEST_RECIPIENT, destinataire);
      throw new Error("refus fictif");
    },
    lancer: async () => assert.fail("Edge doit rester fermé"),
  };
  const env = { NOVA_EMAIL_TEST_RECIPIENT: destinataire };
  await assert.rejects(recetteDépôt("https://recette.example.test", "", env, options), /autorisation/);
  assert.equal(contrôles, 0);
  await assert.rejects(recetteDépôt("https://recette.example.test", "--depot-fictif", env, options), /Aucun dépôt tenté/);
  assert.equal(contrôles, 1);
});

function pageFictive() {
  return `<!doctype html><meta charset="utf-8">
  <form>
    ${["Nom", "Adresse email", "Téléphone", "Objet", "Description"].map((label) =>
      `<label>${label}<input></label>`).join("")}
    <label for="category">Catégorie</label>
    <select id="category"><option value="">Choisir</option><option value="informations">Informations</option></select>
    <button>Envoyer ma demande</button>
  </form>
  <script>
    const form = document.querySelector("form");
    form.onsubmit = async (événement) => {
      événement.preventDefault();
      const email = form.querySelectorAll("input")[1].value;
      const poster = (adresse) => fetch("/api/demandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values: { email: adresse } }),
      });
      await poster("erreur@example.test").catch(() => {});
      const réponse = await poster(email);
      await poster(email).catch(() => {});
      if (réponse.ok) {
        const { référence } = await réponse.json();
        form.remove();
        document.body.innerHTML = '<h1>Votre demande est enregistrée</h1><p role="status">' + référence + '</p>';
      }
    };
  </script>`;
}

test("dans Edge, un seul dépôt atteint le banc, la référence est visible et le quota reste explicite", async (t) => {
  const navigateur = await chromium.launch({ channel: "msedge" });
  t.after(() => navigateur.close());
  for (const statut of [201, 429]) await t.test(`HTTP ${statut}`, async (sousTest) => {
    const dépôts = [];
    const serveur = createServer(async (req, res) => {
      if (req.method === "GET") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(pageFictive());
        return;
      }
      const corps = [];
      for await (const partie of req) corps.push(partie);
      dépôts.push(JSON.parse(Buffer.concat(corps)));
      res.writeHead(statut, { "Content-Type": "application/json" }).end(JSON.stringify({ référence }));
    });
    await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
    sousTest.after(() => new Promise((ok) => serveur.close(ok)));

    const origine = new URL(`http://127.0.0.1:${serveur.address().port}/`);
    const résultat = await mesurerDépôt(navigateur, origine, destinataire);
    assert.deepEqual(dépôts, [{ values: { email: destinataire } }]);
    assert.equal(résultat.dépôtTransmis, true);
    assert.equal(résultat.référence, statut === 201 ? référence : null);
    assert.equal(résultat.mesures.réussies, statut === 201 ? 1 : 0);
    if (statut === 429) assert.equal(résultat.mesures.échecs["quota atteint (HTTP 429)"], 1);
  });
});
