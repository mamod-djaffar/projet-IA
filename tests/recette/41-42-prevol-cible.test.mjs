import assert from "node:assert/strict";
import { test } from "node:test";
import { vérifierCible } from "./41-42-prevol-cible.mjs";

const cible = "https://recette.example.test";
const sansCache = { "Cache-Control": "no-store" };

function réponses({ redirection = cible, catégories = [{ id: "infos", name: "Informations" }], exposé = false } = {}) {
  return async (url, options) => {
    assert.ok(["GET", "HEAD"].includes(options.method));
    assert.equal(options.redirect, "manual");
    assert.equal(options.headers, undefined);
    if (url.protocol === "http:") return new Response(null, { status: 308, headers: { Location: redirection } });
    switch (url.pathname) {
      case "/": return new Response("Accueil");
      case "/api/demandes/categories": return Response.json({ categories: catégories }, { headers: sansCache });
      case "/connexion/mot-de-passe": return new Response("Mot de passe", { headers: { ...sansCache, "Referrer-Policy": "no-referrer" } });
      case "/api/exploitation/sante": return new Response(null, { status: exposé ? 200 : 404, headers: sansCache });
      case "/api/exploitation/confirmations":
        assert.equal(options.method, "HEAD");
        return new Response(null, { status: 404, headers: sansCache });
      default: assert.fail("Route non prévue");
    }
  };
}

test("Le prévol contrôle toutes les routes prévues sans identifiant ni écriture", async () => {
  const résultat = await vérifierCible(cible, { http: réponses(), vérifierAccès: (url) => url.origin === cible });
  assert.equal(résultat.résultats.length, 7);
  assert.ok(résultat.résultats.every((ligne) => ligne.résultat === "conforme"));
});

test("Le prévol consigne séparément redirection étrangère, catalogue vide, refus absent et navigateur indisponible", async () => {
  const secretFictif = "valeur-fictive-confidentielle";
  const résultat = await vérifierCible(cible, {
    http: réponses({ redirection: `https://autre.example.test/?cle=${secretFictif}`, catégories: [], exposé: true }),
    vérifierAccès: () => { throw new Error(secretFictif); },
  });
  assert.deepEqual(résultat.résultats.filter(({ résultat }) => résultat !== "conforme"), [
    { contrôle: "redirection_http_vers_https", résultat: "écart" },
    { contrôle: "catégories_actives", résultat: "écart" },
    { contrôle: "liste_sans_session", résultat: "indisponible" },
    { contrôle: "sonde_sans_secret", résultat: "écart" },
  ]);
  assert.doesNotMatch(JSON.stringify(résultat), new RegExp(secretFictif));
});

test("Une entrée avec secret, un hôte HTTP distant ou une URL avec chemin est refusée avant la première requête", async () => {
  const http = () => assert.fail("La configuration était invalide");
  for (const [adresse, local] of [["https://user:secret@recette.example.test/", false], ["http://recette.example.test", true],
    ["https://recette.example.test/connexion", false], ["http://localhost:3000", false]]) {
    await assert.rejects(vérifierCible(adresse, { local, http }), /uniquement l’origine/);
  }
});
