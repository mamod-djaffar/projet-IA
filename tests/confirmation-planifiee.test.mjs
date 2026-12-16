import assert from "node:assert/strict";
import { test } from "node:test";
import { appelerConfirmations } from "../scripts/exploitation/confirmation-planifiee.mjs";

const env = {
  NOVA_CONFIRMATION_ORIGIN: "https://nova.example.test",
  NOVA_CONFIRMATION_WORKER_SECRET: "secret-fictif-pour-la-tache-nova-uniquement",
  NOVA_EMAIL_TEST_RECIPIENT: "recette@example.test",
};

test("Le contrôle HEAD utilise la boîte de recette et refuse les redirections", async () => {
  const résultat = await appelerConfirmations("--verifier", env, async (url, options) => {
    assert.equal(url.href, "https://nova.example.test/api/exploitation/confirmations");
    assert.equal(options.method, "HEAD");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers["x-nova-recette-destinataire"], env.NOVA_EMAIL_TEST_RECIPIENT);
    return new Response(null, { status: 204 });
  });
  assert.equal(résultat, "précontrôle réussi");
});

test("L’exécution est explicite et ne réessaie pas sur un refus", async () => {
  let appels = 0;
  const http = async (_, options) => {
    appels++;
    assert.equal(options.method, "POST");
    assert.equal(options.headers.Authorization, `Bearer ${env.NOVA_CONFIRMATION_WORKER_SECRET}`);
    assert.equal(options.headers["x-nova-recette-destinataire"], undefined);
    return new Response(null, { status: 503 });
  };
  await assert.rejects(appelerConfirmations(undefined, env, http), /Choisir/);
  await assert.rejects(appelerConfirmations("--executer", env, http), /HTTP 503/);
  assert.equal(appels, 1);
});

test("Une origine non sûre ou un diagnostic inconnu ne divulgue aucune valeur privée", async () => {
  await assert.rejects(appelerConfirmations("--executer", { ...env, NOVA_CONFIRMATION_ORIGIN: "http://nova.example.test" },
    async () => assert.fail("Appel réseau inattendu")), /invalide/);
  for (const [motif, attendu] of [[env.NOVA_CONFIRMATION_WORKER_SECRET, "Réponse HTTP 503."], ["droits-sql", "Réponse HTTP 503 (droits-sql)."]]) {
    await assert.rejects(appelerConfirmations("--verifier", env,
      async () => new Response(null, { status: 503, headers: { "x-nova-controle-recette": motif } })),
    { message: attendu });
  }
});
