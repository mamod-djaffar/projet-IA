import assert from "node:assert/strict";
import { test } from "node:test";
import { loadModule } from "./helpers/load-module.mjs";

test("La production exige une seule valeur verify-full avant de créer le pool PostgreSQL", () => {
  let created = 0;
  const dependencies = {
    "server-only": {},
    pg: { Pool: class {
      constructor() { created++; }
      on() {}
    } },
  };
  const env = { NODE_ENV: "production" };
  const { databasePool } = loadModule("lib/database/pool", env, dependencies);
  const address = "postgresql://test@db.example.test/postgres";
  for (const invalid of ["sslmode=require", "sslmode=verify-full&sslmode=require", ""]) {
    env.NOVA_DEPOSIT_DATABASE_URL = `${address}?${invalid}`;
    assert.throws(() => databasePool("deposit"), /vérification TLS/);
  }
  assert.equal(created, 0);
  env.NOVA_DEPOSIT_DATABASE_URL = address + "?sslmode=verify-full";
  assert.equal(databasePool("deposit"), databasePool("deposit"));
  assert.equal(created, 1);
});
