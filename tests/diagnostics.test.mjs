import assert from "node:assert/strict";
import { test } from "node:test";
import { loadModule } from "./helpers/load-module.mjs";

test("Une erreur laisse uniquement les champs du journal technique", () => {
  const entries = [];
  const { diagnostic } = loadModule("lib/diagnostics", {
    NOVA_LOG_ENVIRONMENT: "recette",
    NOVA_RELEASE_VERSION: "version-test",
    NOVA_TEM_SECRET_KEY: "secret-fictif",
  }, { console: { error: (entry) => entries.push(entry) } });
  diagnostic("depot.echec", "error");
  assert.equal(entries.length, 1);
  const record = JSON.parse(entries[0]);
  assert.deepEqual(Object.keys(record).sort(), ["correlation", "date", "environment", "event", "version"]);
  assert.equal(record.environment, "recette");
  assert.equal(record.version, "version-test");
  assert.equal(record.event, "depot.echec");
  assert.match(record.correlation, /^[a-f0-9-]{36}$/);
  assert.equal(new Date(record.date).toISOString(), record.date);
});
