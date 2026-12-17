import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { mesurerEtSignaler } from "../scripts/exploitation/etat-sonde.mjs";
import { exercerRelaisGuide } from "./recette/46-relais-guide.mjs";
import { attendreApplication } from "./recette/attendre-next.mjs";

const config = {
  NOVA_MONITOR_ORIGIN: "https://nova.example.test",
  NOVA_MONITOR_SECRET: "secret-fictif-de-la-sonde".repeat(2),
  NOVA_MONITOR_HEARTBEAT_URL: "https://hc-ping.com/00000000-0000-0000-0000-000000000000",
};

test("Le démarrage tolère une réponse dont les en-têtes arrivent avant le corps", async () => {
  let retries = 0;
  const server = createServer((request, response) => {
    response.writeHead(200).flushHeaders();
    if (request.url === "/reprise" && ++retries > 1) response.end("support@example.test");
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    const controller = new AbortController();
    const first = await fetch(origin, { signal: controller.signal }).catch(() => null);
    assert.ok(first?.ok, "L’ancienne lecture recevait les en-têtes");
    controller.abort();
    await assert.rejects(first.text(), { name: "AbortError" });
    await attendreApplication(origin + "/reprise", (response, body) => response.ok && body.includes("support@example.test"), { exitCode: null }, {
      requestMs: 200, retryMs: 5, budgetMs: 5000,
    });
    assert.equal(retries, 2);
  } finally { server.closeAllConnections(); await new Promise((done) => server.close(done)); }
});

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

test("La sonde périodique rapporte la version et une corrélation sans exposer de secret", async () => {
  const command = fileURLToPath(new URL("../scripts/exploitation/sonder.mjs", import.meta.url));
  const server = createServer((request, response) => {
    if (request.headers.authorization !== `Bearer ${config.NOVA_MONITOR_SECRET}`) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ file: "ok", sauvegarde: { état: "ok" } }));
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const { stdout } = await promisify(execFile)(process.execPath, [command], {
      timeout: 5000,
      env: {
        ...process.env, ...config, NOVA_MONITOR_ORIGIN: `http://127.0.0.1:${server.address().port}`,
        NOVA_MONITOR_HEARTBEAT_URL: "", NOVA_LOG_ENVIRONMENT: "challenge", NOVA_RELEASE_VERSION: "version-fictive",
      },
    });
    const entry = JSON.parse(stdout);
    assert.equal(entry.environment, "challenge");
    assert.equal(entry.version, "version-fictive");
    assert.match(entry.correlation, /^[0-9a-f-]{36}$/);
    assert.ok(Number.isFinite(Date.parse(entry.date)));
    assert.equal(entry.événement, "sonde.ok");
    assert.ok(!stdout.includes(config.NOVA_MONITOR_SECRET));
  } finally { await new Promise((done) => server.close(done)); }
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
    return new Response("OK", { status: 200 });
  };
  for (let i = 0; i < 2; i++) {
    assert.equal((await mesurerEtSignaler(config, mock)).healthy, false);
  }
  state = "echec";
  const confirmationFailed = await mesurerEtSignaler(config, mock);
  assert.equal(confirmationFailed.healthy, false);
  assert.equal(confirmationFailed.journal.file, "echec");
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
    config.NOVA_MONITOR_HEARTBEAT_URL + "/fail",
    config.NOVA_MONITOR_HEARTBEAT_URL,
  ]);
});

test("La recette guidée émet une seule panne et distingue les confirmations humaines", async () => {
  const signals = [];
  const phases = [];
  let state = "ok";
  const http = async (url, request) => {
    if (url.hostname === "nova.example.test") {
      return Response.json({ file: state, sauvegarde: { état: "ok" } }, { status: state === "ok" ? 200 : 503 });
    }
    signals.push(url.pathname.endsWith("/fail") ? "echec" : "ok");
    assert.equal(request.body, undefined);
    assert.equal(request.headers, undefined);
    return new Response("OK", { status: 200 });
  };
  const result = await exercerRelaisGuide({
    env: config, http, trace: (phase) => phases.push(phase),
    provoquer: async () => { state = "echec"; return "id-fictif"; },
    retablir: async (id) => { assert.equal(id, "id-fictif"); state = "ok"; },
    confirmer: async (phase) => phase === "alerte" ? ["Proton", "Yahoo"] : ["Proton"],
  });
  assert.deepEqual(signals, ["ok", "echec", "ok"]);
  assert.deepEqual(phases, ["initial.sonde", "initial.relais", "incident.sonde", "incident.relais",
    "retablissement.sonde", "retablissement.relais"]);
  assert.deepEqual(result.alerte, ["Proton", "Yahoo"]);
  assert.deepEqual(result.rétablissement, ["Proton"]);

  const ignored = await mesurerEtSignaler(config, async (url) => url.hostname === "nova.example.test"
    ? Response.json({ file: "ok", sauvegarde: { état: "ok" } })
    : new Response("rate limited", { status: 200 }));
  assert.equal(ignored.healthy, false);
  assert.equal(ignored.journal.signal, "indisponible");
});

test("Le journal distingue une sonde indisponible d’un relais qui ignore le signal", async () => {
  for (const sondeDisponible of [false, true]) {
    const phases = [];
    const http = async (url) => url.hostname === "nova.example.test"
      ? Response.json({ file: "ok", sauvegarde: { état: "ok" } }, { status: sondeDisponible ? 200 : 502 })
      : new Response("not found");
    await assert.rejects(exercerRelaisGuide({ env: config, http, trace: (phase) => phases.push(phase) }),
      sondeDisponible ? /signal ok.*accepté/ : /sonde.*état attendu/);
    assert.deepEqual(phases, sondeDisponible
      ? ["initial.sonde", "initial.relais", "initial.relais.controle_introuvable"] : ["initial.sonde"]);
  }
});

test("Le motif du refus est exploitable sans trace du secret ni seconde tentative", async () => {
  for (const [répondre, motif] of [
    [() => new Response("rate limited"), "limite_de_signaux"],
    [() => new Response(config.NOVA_MONITOR_HEARTBEAT_URL, { status: 503 }), "http_503"],
    [() => { throw new Error(config.NOVA_MONITOR_HEARTBEAT_URL); }, "connexion_interrompue"],
  ]) {
    const phases = [];
    let signaux = 0;
    await assert.rejects(exercerRelaisGuide({ env: config, trace: (phase) => phases.push(phase), http: async (url) => {
      if (url.hostname === "nova.example.test") return Response.json({ file: "ok", sauvegarde: { état: "ok" } });
      signaux++;
      return répondre();
    } }), (error) => error.message.includes(motif) && !error.message.includes(config.NOVA_MONITOR_HEARTBEAT_URL));
    assert.equal(phases.at(-1), `initial.relais.${motif}`);
    assert.equal(signaux, 1);
  }
});

test("Le relais envoie l’état effectivement vérifié pour chaque phase", async () => {
  let consultations = 0;
  let file = "ok";
  const signaux = [];
  await exercerRelaisGuide({
    env: config,
    http: async (url) => {
      if (url.hostname === "nova.example.test") {
        consultations++;
        return Response.json({ file, sauvegarde: { état: "ok" } }, { status: file === "ok" ? 200 : 503 });
      }
      signaux.push(url.pathname.endsWith("/fail") ? "echec" : "ok");
      return new Response("OK");
    },
    provoquer: async () => { file = "echec"; },
    retablir: async () => { file = "ok"; },
    confirmer: async () => [],
  });
  assert.equal(consultations, 3);
  assert.deepEqual(signaux, ["ok", "echec", "ok"]);
});

test("Le relais refuse un état sain contredit par le code HTTP de la sonde", async () => {
  await assert.rejects(exercerRelaisGuide({ env: config, http: async (url) => {
    assert.equal(url.hostname, "nova.example.test");
    return Response.json({ file: "ok", sauvegarde: { état: "ok" } }, { status: 503 });
  } }), /sonde.*état attendu/);
});

test("Le banc rétablit le contrôle une seule fois si la confirmation de réception est interrompue", async () => {
  const signaux = [];
  let file = "ok";
  await assert.rejects(exercerRelaisGuide({
    env: config,
    http: async (url) => {
      if (url.hostname === "nova.example.test") {
        return Response.json({ file, sauvegarde: { état: "ok" } }, { status: file === "ok" ? 200 : 503 });
      }
      signaux.push(url.pathname.endsWith("/fail") ? "echec" : "ok");
      return new Response("OK");
    },
    provoquer: async () => { file = "echec"; },
    retablir: async () => { file = "ok"; },
    confirmer: async (phase) => {
      assert.equal(phase, "alerte");
      throw new Error("Confirmation interrompue");
    },
  }), /Confirmation interrompue/);
  assert.deepEqual(signaux, ["ok", "echec", "ok"]);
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
