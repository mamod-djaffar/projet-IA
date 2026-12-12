import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { mesurerEtSignaler } from "../scripts/exploitation/etat-sonde.mjs";

const config = {
  NOVA_MONITOR_ORIGIN: "https://nova.example.test",
  NOVA_MONITOR_SECRET: "secret-fictif-de-la-sonde".repeat(2),
  NOVA_MONITOR_HEARTBEAT_URL: "https://hc-ping.com/a6d7735a-8e04-4db4-b0af-2d12ace41e13",
};

test("Le contrôle de configuration affiche seulement les résultats et accepte uniquement le relais prévu", () => {
  const command = fileURLToPath(new URL("../scripts/exploitation/sonder.mjs", import.meta.url));
  const run = (heartbeat) => spawnSync(process.execPath, [command, "--verifier-configuration"], {
    encoding: "utf8", env: { ...process.env, ...config, NOVA_MONITOR_HEARTBEAT_URL: heartbeat },
  });
  const valid = run(config.NOVA_MONITOR_HEARTBEAT_URL);
  assert.equal(valid.status, 0);
  assert.deepEqual(JSON.parse(valid.stdout), { sonde: true, relais: true });
  assert.equal(valid.stderr, "");
  const invalid = run(config.NOVA_MONITOR_HEARTBEAT_URL + "/fail");
  assert.equal(invalid.status, 1);
  assert.deepEqual(JSON.parse(invalid.stdout), { sonde: true, relais: false });
  assert.equal(invalid.stderr, "");
});

test("Échec, échec répété et retour à la normale émettent uniquement le signal attendu", async () => {
  const calls = [];
  let state = "incertain";
  let backup = "ok";
  const mock = async (url, request) => {
    if (url.hostname === "nova.example.test") {
      assert.equal(url.pathname, "/api/exploitation/sante");
      assert.equal(request.headers.Authorization, `Bearer ${config.NOVA_MONITOR_SECRET}`);
      return Response.json({ file: state, sauvegarde: { état: backup } }, { status: state === "ok" && backup === "ok" ? 200 : 503 });
    }
    calls.push(url.href);
    assert.equal(request.redirect, "error");
    assert.equal(request.method, "POST");
    assert.equal(request.body, undefined);
    assert.equal(request.headers, undefined);
    return new Response(null, { status: 200 });
  };
  for (let i = 0; i < 2; i++) {
    assert.equal((await mesurerEtSignaler(config, mock)).healthy, false);
  }
  state = "ok";
  backup = "echec";
  const failed = await mesurerEtSignaler(config, mock);
  assert.equal(failed.healthy, false);
  assert.equal(failed.journal.sauvegarde, "echec");
  backup = "ok";
  const healthy = await mesurerEtSignaler(config, mock);
  assert.equal(healthy.healthy, true);
  assert.equal(healthy.journal.signal, "transmis");
  assert.deepEqual(calls, [
    config.NOVA_MONITOR_HEARTBEAT_URL + "/fail",
    config.NOVA_MONITOR_HEARTBEAT_URL + "/fail",
    config.NOVA_MONITOR_HEARTBEAT_URL + "/fail",
    config.NOVA_MONITOR_HEARTBEAT_URL,
  ]);
});

test("Une panne de sonde signale un échec et un refus du canal reste visible sans secret", async () => {
  const calls = [];
  const result = await mesurerEtSignaler(config, async (url) => {
    calls.push(url.href);
    if (calls.length === 1) throw new Error(config.NOVA_MONITOR_SECRET);
    return new Response(null, { status: 503 });
  });
  assert.equal(calls[1], config.NOVA_MONITOR_HEARTBEAT_URL + "/fail");
  assert.deepEqual(result, { healthy: false, journal: { événement: "sonde.indisponible", signal: "indisponible" } });
  const offline = await mesurerEtSignaler({ ...config, NOVA_MONITOR_HEARTBEAT_URL: undefined }, async (url) => {
    assert.equal(url.hostname, "nova.example.test");
    return Response.json({ file: "ok", sauvegarde: { état: "ok" } });
  });
  assert.equal(offline.journal.signal, "non_configuré");
  assert.equal(offline.healthy, true);
});
