import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { Client } from "pg";
import { avecBaseJetable } from "./recette/base-jetable.mjs";

const database = process.env.NOVA_DEPOSIT_TEST_DATABASE_URL;
const baseJetable = process.env.NOVA_RECETTE_LIMITES === "1";

async function verifierLimites(db) {
  const network = randomUUID();
  const firstKey = randomUUID();
  const send = async (key, address) => {
    const { rows } = await db.query(
      "SELECT nova.submit_request($1,$2,'informations','Visiteur fictif','test@example.com','0100000000','Recette des limites','Test local.') AS result",
      [key, address],
    );
    return rows[0].result;
  };
  const reserve = async (id, address, account) => {
    const { rows } = await db.query("SELECT nova.reserve_login($1,$2,$3) AS retry", [id, address, account]);
    return rows[0].retry;
  };
  try {
    await db.query("BEGIN");
    const first = await send(firstKey, network);
    assert.equal(first.status, "ok");
    for (let i = 0; i < 4; i++) assert.equal((await send(randomUUID(), network)).status, "ok");

    const rejected = randomUUID();
    const limited = await send(rejected, network);
    assert.equal(limited.status, "limited");
    assert.ok(limited.retryAfter > 0 && limited.retryAfter <= 600);
    assert.deepEqual((await db.query("SELECT reference FROM nova.requests WHERE submission_key=$1", [rejected])).rows, []);
    assert.deepEqual(await send(firstKey, network), first);
    assert.equal((await send(randomUUID(), randomUUID())).status, "ok");
    await db.query("UPDATE nova.deposit_counts SET created_at=clock_timestamp()-interval '10 minutes 1 second' WHERE network_key=$1", [network]);
    assert.equal((await send(rejected, network)).status, "ok");

    for (const scope of ["shared-network", "same-account"]) {
      const fixed = randomUUID();
      const keys = () => scope === "shared-network" ? [fixed, randomUUID()] : [randomUUID(), fixed];
      for (let i = 0; i < 10; i++) {
        const id = randomUUID();
        assert.equal(await reserve(id, ...keys()), 0);
        await db.query("SELECT nova.finish_login($1,true)", [id]);
      }
      const retry = await reserve(randomUUID(), ...keys());
      assert.ok(retry > 0 && retry <= 900);
      assert.equal(await reserve(randomUUID(), randomUUID(), randomUUID()), 0);
      await db.query(
        "UPDATE nova.login_attempts SET expires_at=clock_timestamp()-interval '1 second' WHERE address_key=$1 OR account_key=$1",
        [fixed],
      );
      assert.equal(await reserve(randomUUID(), ...keys()), 0);
    }
  } finally {
    await db.query("ROLLBACK");
  }
}

test("Les quotas du dépôt et de la connexion se lèvent après le délai, sans perdre une référence", {
  skip: !database && !baseJetable ? "Activer NOVA_RECETTE_LIMITES ou utiliser la base locale nova_story12_test." : false,
}, async () => {
  if (baseJetable) return avecBaseJetable(verifierLimites);

  const url = new URL(database);
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.pathname, "/nova_story12_test");
  const db = new Client({ connectionString: database });
  await db.connect();
  try {
    assert.equal((await db.query("SELECT current_database() AS name")).rows[0].name, "nova_story12_test");
    await verifierLimites(db);
  } finally {
    await db.end();
  }
});
