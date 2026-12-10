import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { loadModule } from "./helpers/load-module.mjs";

const fields = loadModule("lib/deposit/fields", {});
const reference = "NS-" + "A".repeat(32);
const key = randomUUID();

test("Le suivi public demande la clé privée et ne renvoie que l’état d’envoi", async () => {
  const calls = [];
  const { POST } = loadModule("app/api/demandes/confirmation/route", {}, {
    "@/lib/deposit/fields": fields,
    "@/lib/deposit/store": { readConfirmationState: async (...args) => {
      calls.push(args);
      return args[0] === reference && args[1] === key ? "accepted" : null;
    } },
  });
  const ask = (body) => POST(new Request("http://localhost/api/demandes/confirmation", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }));
  assert.equal((await ask({ reference })).status, 400);
  assert.equal((await ask({ reference, key: "non-valide" })).status, 400);
  assert.equal(calls.length, 0);
  assert.equal((await ask({ reference, key: randomUUID() })).status, 404);
  const result = await ask({ reference, key });
  assert.deepEqual(await result.json(), { state: "accepted" });
  assert.equal(result.headers.get("cache-control"), "no-store");
});

test("Le suivi public distingue l’acceptation, l’échec et la réception non vérifiée", () => {
  assert.equal(fields.isConfirmationState("pending"), true);
  assert.match(fields.confirmationMessages.accepted, /réception n’est pas encore vérifiée/);
  assert.match(fields.confirmationMessages.failed, /Conservez votre référence/);
  assert.equal(fields.isConfirmationState("toString"), false);
});
