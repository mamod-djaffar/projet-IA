import assert from "node:assert/strict";
import { test } from "node:test";
import { loadModule } from "./helpers/load-module.mjs";

const contracts = loadModule("lib/internal/contracts", {});

function submission(target, comment, version = "2") {
  const form = new FormData();
  form.set("target", target);
  form.set("comment", comment);
  form.set("version", version);
  return form;
}

test("le formulaire propose exactement les quatre transitions prévues", () => {
  assert.equal(contracts.treatmentChoices("Nouvelle").join(","), "En cours,Traitée");
  assert.equal(contracts.treatmentChoices("En cours").join(","), "Traitée");
  assert.equal(contracts.treatmentChoices("Traitée").join(","), "En cours");
});

test("la validation commune conserve le texte, et refuse le blanc et le dépassement", () => {
  assert.equal(contracts.treatmentInput(submission("En cours", "")).status, "valid");
  assert.equal(contracts.treatmentInput(submission("Traitée", "\t\u00a0\n")).status, "required");
  assert.equal(contracts.treatmentInput(submission("Traitée", "😀".repeat(1001))).status, "too-long");
  assert.equal(contracts.treatmentInput(submission("Traitée", "😀".repeat(1000))).comment.length, 2000);
  assert.equal(contracts.treatmentInput(submission("Traitée", " <b>x</b>\n ")).comment, " <b>x</b>\n ");
  assert.equal(contracts.treatmentInput(submission("Nouvelle", "x")).status, "invalid-transition");
  assert.equal(contracts.treatmentInput(submission("Traitée", "x", "0")).status, "invalid-transition");
});

test("le serveur vérifie la session, refuse l’entrée invalide et distingue succès, conflit et erreur", async () => {
  const calls = [];
  let outcome = "saved";
  const { saveTreatment } = loadModule("app/interne/demandes/[reference]/treatment-action", {}, {
    "next/navigation": { redirect: () => assert.fail("Redirection inattendue") },
    "@/lib/internal/contracts": contracts,
    "@/lib/internal/session": { requireInternalIdentity: async () => { calls.push("session"); return "acteur-vérifié"; } },
    "@/lib/internal/store": { writeTreatment: async (...args) => {
      calls.push(args);
      if (outcome === "error") throw new Error("Échec simulé de la transaction");
      return outcome;
    } },
  });
  const save = (comment) => saveTreatment("NS-FICTIF", { status: "idle" }, submission("Traitée", comment));
  assert.equal((await save(" ")).status, "required");
  assert.deepEqual(calls, ["session"]);
  const committed = await save("Intervention");
  assert.equal(committed.status, "saved");
  assert.equal(committed.version, 3);
  assert.deepEqual(calls[2], ["acteur-vérifié", "NS-FICTIF", 2, "Traitée", "Intervention"]);
  outcome = "conflict";
  const conflict = await save("Brouillon");
  assert.equal(conflict.status, "conflict");
  assert.equal(conflict.version, 2);
  outcome = "error";
  assert.equal((await save("Brouillon")).status, "unavailable");
});
