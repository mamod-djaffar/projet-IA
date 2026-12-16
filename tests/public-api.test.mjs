import assert from "node:assert/strict";
import { test } from "node:test";
import { loadModule } from "./helpers/load-module.mjs";

test("Un lien email conserve l’adresse et ne crée aucun paramètre d’URL", () => {
  const { emailLink, isEmail } = loadModule("lib/deposit/fields", {});
  const address = "recette+suivi?test#1@example.test";
  assert.equal(isEmail(address), true);
  const link = new URL(emailLink(address));
  assert.equal(link.protocol, "mailto:");
  assert.equal(link.search, "");
  assert.equal(link.hash, "");
  assert.equal(decodeURIComponent(link.pathname), address);
});

test("Le catalogue public ne met en cache ni sa réponse ni son indisponibilité", async () => {
  const categories = [{ id: "informations", name: "Informations" }];
  for (const available of [true, false]) {
    const { GET } = loadModule("app/api/demandes/categories/route", {}, {
      "next/server": { connection: async () => {} },
      "@/lib/deposit/store": { readActiveCategories: async () => {
        if (!available) throw new Error("Échec du banc fictif");
        return categories;
      } },
      console: { error() {} },
    });
    const response = await GET();
    assert.equal(response.status, available ? 200 : 503);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), available ? { categories } : { error: "unavailable" });
  }
});

test("Le dépôt refuse les formulaires hors contrat sans accéder au stockage", async () => {
  const fields = loadModule("lib/deposit/fields", {});
  const { POST } = loadModule("app/api/demandes/route", {}, {
    "@/lib/deposit/fields": fields,
    "@/lib/deposit/store": { depositNetworkKey: () => assert.fail("Accès au stockage inattendu") },
  });
  for (const [type, body, status] of [
    ["text/plain", "demande", 415],
    ["application/json", "{", 400],
    ["application/json", "{}", 400],
  ]) {
    const request = new Request("https://nova.example.test/api/demandes", {
      method: "POST", headers: { "content-type": type }, body,
    });
    const result = await POST(request);
    assert.equal(result.status, status);
    assert.equal(result.headers.get("cache-control"), "no-store");
    assert.deepEqual(await result.json(), { status: "unavailable" });
  }
});
