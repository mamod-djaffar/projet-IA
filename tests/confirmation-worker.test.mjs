import assert from "node:assert/strict";
import { test } from "node:test";
import { loadModule } from "./helpers/load-module.mjs";

const worker = loadModule("lib/confirmation/worker", {});
const future = new Date(Date.now() + 60_000);
const past = new Date(0);

test("Le travailleur envoie un message minimal et ne répète pas un résultat incertain", async () => {
  const jobs = [
    { id: "accepte", reference: "NS-ACCEPTE", recipient: "test@example.com", supportEmail: "support@example.com", deadline: future, description: "Privée" },
    { id: "incertain", reference: "NS-INCERTAIN", recipient: "test@example.com", supportEmail: "support@example.com", deadline: future },
    { id: "expire", reference: "NS-EXPIRE", recipient: "test@example.com", supportEmail: "support@example.com", deadline: past },
  ];
  const calls = [];
  const { runConfirmationWorker } = loadModule("lib/confirmation/run", {}, {
    "server-only": {},
    "./worker": worker,
    "@/lib/database/pool": { databasePool: (name) => {
      assert.equal(name, "confirmation");
      return { query: async (sql, params) => {
        if (sql.includes("sweep_confirmation_queue")) calls.push(["sweep"]);
        if (sql.includes("reserve_confirmation")) return { rows: jobs.length ? [jobs.shift()] : [] };
        if (sql.includes("finish_confirmation")) calls.push(params);
        return { rows: [] };
      } };
    } },
  });
  let sends = 0;
  await runConfirmationWorker({ dispatch: async (message, deadline) => {
    sends++;
    assert.equal(deadline, future);
    assert.match(message.subject, /Nova Services — Demande NS-/);
    assert.match(message.text, /support@example.com/);
    assert.doesNotMatch(message.text, /Privée/);
    if (sends === 2) throw new Error("Réponse perdue");
    return { status: "accepted", providerId: "fictif-1" };
  }, check: async () => null });
  assert.equal(sends, 2);
  assert.equal(JSON.stringify(calls), JSON.stringify([
    ["sweep"], ["accepte", "accepted", "fictif-1"], ["incertain", "uncertain", null], ["expire", "failed", null],
  ]));
});

test("Un résultat ambigu ne relance rien et un résultat retrouvé est rattaché à sa tentative", async () => {
  const saved = [];
  const observed = [];
  const report = { state: "deferred", reportedAt: new Date(), count: 5 };
  await worker.processConfirmationQueue({
    sweep: async () => {},
    reserve: async () => null,
    claimChecks: async () => [{ id: "incertaine", providerId: null }, { id: "retrouvee", providerId: null }],
    finish: async (...args) => { saved.push(args); },
    observe: async (...args) => { observed.push(args); },
  }, {
    dispatch: async () => assert.fail("Aucun nouvel envoi attendu"),
    check: async ({ id }) => id === "retrouvee" ? { providerId: "prestataire-1", report } : null,
  });
  assert.equal(JSON.stringify(saved), JSON.stringify([["retrouvee", { status: "accepted", providerId: "prestataire-1" }]]));
  assert.deepEqual(observed, [["retrouvee", "prestataire-1", report]]);
});
