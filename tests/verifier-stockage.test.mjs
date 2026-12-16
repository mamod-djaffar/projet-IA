import assert from "node:assert/strict";
import { test } from "node:test";
import { vérifierStockage } from "../scripts/exploitation/verifier-stockage.mjs";

const réponses = {
  "get-bucket-versioning": { Status: "Enabled" },
  "get-object-lock-configuration": { ObjectLockConfiguration: { ObjectLockEnabled: "Enabled", Rule: { DefaultRetention: { Mode: "COMPLIANCE", Days: 30 } } } },
  "get-bucket-acl": { Grants: [{ Grantee: { Type: "CanonicalUser" } }] },
  "get-bucket-policy-status": { PolicyStatus: { IsPublic: false } },
};

function simuler(remplacements = {}) {
  return async (programme, args) => {
    assert.equal(programme, "aws");
    assert.ok(args.includes("https://s3.fr-par.scw.cloud"));
    const action = args[args.indexOf("s3api") + 1];
    assert.ok(Object.hasOwn(réponses, action));
    const payload = remplacements[action] ?? réponses[action];
    if (payload instanceof Error) throw payload;
    return { stdout: JSON.stringify(payload) };
  };
}

test("Le prévol confirme les propriétés retenues via quatre opérations de lecture", async () => {
  const résultat = await vérifierStockage("bucket-fictif", "profil-fictif", simuler());
  assert.deepEqual(résultat, { versionnement: "conforme", verrouillage30Jours: "conforme", accèsDuBucket: "conforme",
    politiqueDuBucket: "conforme", conforme: true });
});

test("Un accès public ou une durée de verrouillage différente empêchent de déclarer le prévol conforme", async () => {
  const défauts = structuredClone(réponses);
  défauts["get-object-lock-configuration"].ObjectLockConfiguration.Rule.DefaultRetention.Days = 29;
  défauts["get-bucket-acl"].Grants.push({ Grantee: { Type: "Group" } });
  const résultat = await vérifierStockage("bucket-fictif", "profil-fictif", simuler(défauts));
  assert.equal(résultat.verrouillage30Jours, "écart");
  assert.equal(résultat.accèsDuBucket, "écart");
  assert.equal(résultat.conforme, false);
});

test("Une politique absente et un refus d’accès sont distingués sans afficher l’erreur AWS", async () => {
  const secretFictif = "valeur-fictive-confidentielle";
  for (const [code, attendu] of [["NoSuchBucketPolicy", "absente"], ["AccessDenied", "non_vérifié"]]) {
    const erreur = Object.assign(new Error(secretFictif), { stderr: `An error occurred (${code}) ${secretFictif}` });
    const motifs = [];
    const résultat = await vérifierStockage("bucket-fictif", "profil-fictif",
      simuler({ "get-bucket-policy-status": erreur }), (...motif) => motifs.push(motif));
    assert.equal(résultat.politiqueDuBucket, attendu);
    assert.equal(résultat.conforme, attendu === "absente");
    assert.ok(!JSON.stringify(résultat).includes(secretFictif));
    assert.deepEqual(motifs, code === "AccessDenied" ? [["get-bucket-policy-status", "AccessDenied"]] : []);
  }
});
