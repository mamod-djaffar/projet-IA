import assert from "node:assert/strict";
import { execFile, spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { appendFileSync } from "node:fs";
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createConnection } from "node:net";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { setTimeout as pause } from "node:timers/promises";
import { test } from "node:test";
import { promisify } from "node:util";
import { stringToBase64URL } from "@supabase/ssr";
import { chromium } from "playwright-core";
import { verifierConfigurationAlerte } from "../../scripts/exploitation/etat-sonde.mjs";
import { avecBaseJetable, avecConnexionJetable, avecTlsJetable } from "./base-jetable.mjs";
import { attendreApplication } from "./attendre-next.mjs";
import { exercerRelaisGuide } from "./46-relais-guide.mjs";
import { avecRestaurationNative } from "./47-postgres-natif.mjs";
import { passages as samples, chronométrer as time, mesurer as measure, résumerMesures as summarize } from "./45-mesures.mjs";
import { fillDeposit } from "./formulaire-depot.mjs";

const root = resolve(import.meta.dirname, "../..");
const previous = "support@example.test";
const updated = "nouveau-support@example.test";
const password = "Mot-de-passe-fictif-uniquement";
const monitorSecret = "secret-de-surveillance-fictif-uniquement";
const healthPath = "/api/exploitation/sante";
const challengeLoad = process.argv[2] === "--performance-challenge";
const qaDeposit = process.argv[2] === "--qa-depot";
const loadTest = process.argv[2] === "--charge" || challengeLoad;
const challengeNotice = process.argv[2] === "--notice-challenge";
const pilotIntake = process.argv[2] === "--reprise-pilote";
const pilotTraining = process.argv[2] === "--formation-pilote";
const restoreScreen = process.argv[2] === "--restauration-ecran";
const confirmationFailure = process.argv[2] === "--sonde-echec-email";
const interactiveProbe = confirmationFailure && process.argv.includes("--interactif");
const guidedProbe = confirmationFailure && process.argv.includes("--guide-healthchecks");
const traceFile = guidedProbe && process.env.NOVA_RECETTE_ALERTES_TRACE;
function trace(phase) {
  if (traceFile) appendFileSync(traceFile, JSON.stringify({ utc: new Date().toISOString(), phase }) + "\n");
}
if (process.argv.includes("--interactif") && !confirmationFailure) {
  throw new Error("L’option --interactif s’utilise avec --sonde-echec-email.");
}
if (process.argv.includes("--guide-healthchecks") && (!confirmationFailure || interactiveProbe)) {
  throw new Error("L’option --guide-healthchecks s’utilise avec --sonde-echec-email seul.");
}
const production = loadTest && process.argv.includes("--production");
const screenLoad = challengeLoad || (loadTest && process.argv.includes("--ecran"));
const screenWitness = loadTest && process.argv.includes("--ecran-temoin");
const witnessListOnly = screenWitness && process.argv.includes("--liste");
const warmHttpTransport = process.argv.includes("--connexions-http-pretes");
if (process.argv.includes("--liste") && !screenWitness) {
  throw new Error("L’option --liste s’utilise avec --charge --ecran-temoin.");
}
if (warmHttpTransport && !witnessListOnly) {
  throw new Error("L’option --connexions-http-pretes exige le diagnostic ciblé --liste.");
}
const people = challengeLoad ? 2 : 20;
const requests = challengeLoad ? 25 : 10_000;
const users = loadTest ? Array.from({ length: people }, (_, i) => ({
  id: randomUUID(), email: `agent-${i}@example.test`, role: "collaborator", state: "active",
})) : [
  { id: randomUUID(), email: "admin@example.test", role: "admin", state: "active" },
  { id: randomUUID(), email: "agent@example.test", role: "collaborator", state: "active" },
  { id: randomUUID(), email: "inactif@example.test", role: "collaborator", state: "disabled" },
];
if (pilotTraining) users.push({ id: randomUUID(), email: "agent-2@example.test", role: "collaborator", state: "active" });

async function signIn(page, origin, user) {
  await page.goto(origin + "/connexion");
  await page.getByLabel("Adresse email", { exact: true }).fill(user.email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
}

function fakeAuth() {
  const tokens = new Map(users.map((user) => {
    const claims = { sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600, role: "authenticated" };
    const pack = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
    return [`${pack({ alg: "HS256" })}.${pack(claims)}.ZmljdGlm`, { id: user.id, email: user.email, role: "authenticated" }];
  }));
  const session = (token, user) => ({ access_token: token, refresh_token: "fictif",
    expires_at: Math.floor(Date.now() / 1000) + 3600, expires_in: 3600, token_type: "bearer", user });
  const server = createServer(async (req, res) => {
    let result;
    if (req.url === "/auth/v1/token?grant_type=password") {
      let payload = "";
      for await (const chunk of req) payload += chunk;
      const { email, password: supplied } = JSON.parse(payload);
      const found = [...tokens].find(([, user]) => supplied === password && user.email === email);
      if (found) result = session(...found);
    } else if (req.url === "/auth/v1/user") {
      result = tokens.get(req.headers.authorization?.replace(/^Bearer /, ""));
    }
    res.writeHead(result ? 200 : 401, { "Content-Type": "application/json" });
    res.end(JSON.stringify(result ?? { message: "Accès fictif refusé" }));
  });
  const cookies = [...tokens].map(([token, user]) => `nova-session=base64-${stringToBase64URL(JSON.stringify(session(token, user)))}`);
  return { server, cookies };
}

async function listen(server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server.address().port;
}

async function attendrePortFermé(port) {
  const échéance = Date.now() + 5000;
  while (Date.now() < échéance) {
    const fermé = await new Promise((resolve) => {
      const socket = createConnection({ port, host: "127.0.0.1" });
      socket.once("error", (error) => resolve(error.code === "ECONNREFUSED"));
      socket.once("connect", () => { socket.destroy(); resolve(false); });
      socket.setTimeout(500, () => { socket.destroy(); resolve(false); });
    });
    if (fermé) return;
    await pause(100);
  }
  throw new Error("Le port du serveur de recette reste ouvert après son arrêt.");
}

async function application(dbUrl, authPort, run) {
  const parent = join(root, ".next");
  await mkdir(parent, { recursive: true });
  const copy = await mkdtemp(join(parent, "nova-support-"));
  for (const name of ["src", "package.json", "package-lock.json", "tsconfig.json"]) {
    await cp(join(root, name), join(copy, name), { recursive: true });
  }
  await symlink(join(root, "node_modules"), join(copy, "node_modules"), "junction");
  const config = await readFile(join(root, "next.config.ts"), "utf8");
  await writeFile(join(copy, "next.config.ts"), config.replace("turbopack: {", `turbopack: { root: ${JSON.stringify(root)},`));
  const noticePath = join(copy, "notice-fictive.json");
  const receiptPath = join(copy, "recu-fictif.json");
  await writeFile(noticePath, "\uFEFF" + JSON.stringify({
    approved: true, controller: "Organisme fictif", controllerContact: "Coordonnées de recette",
    rightsEmail: "droits@example.test", legalBasis: "Base fictive pour l’essai", recipients: "Équipe fictive",
    transfers: "Circuit de test local", retention: "Durée fictive", rights: "Exercice fictif des droits",
    privateValue: "valeur confidentielle de recette",
  }));
  const probe = createServer();
  const port = await listen(probe);
  await new Promise((done) => probe.close(done));
  const origin = `http://127.0.0.1:${port}`;
  function connection(user) {
    const url = new URL(dbUrl);
    url.username = user;
    return url.href;
  }
  const env = Object.fromEntries(Object.entries(process.env)
    .filter(([name]) => !/^(?:NOVA_|NEXT_|NODE_ENV$|NODE_OPTIONS$|PG)/i.test(name)));
  const nextCli = "node_modules/next/dist/bin/next";
  const options = { cwd: copy, windowsHide: true, env: { ...env, NEXT_TELEMETRY_DISABLED: "1",
      NOVA_DEPOSIT_DATABASE_URL: connection("recette_deposit"),
      NOVA_INTERNAL_DATABASE_URL: connection("recette_internal"),
      NOVA_AUTH_URL: `http://127.0.0.1:${authPort}`,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "cle-fictive",
      NOVA_PRIVACY_NOTICE_FILE: challengeNotice ? "" : noticePath,
      NOVA_PRIVACY_NOTICE_MODE: challengeNotice ? "challenge" : "",
      NOVA_DEPOSIT_TRUST_PROXY: loadTest ? "1" : "0",
      NOVA_DEPOSIT_IP_SECRET: "secret-de-depot-fictif-uniquement",
      NOVA_MONITOR_DATABASE_URL: connection("recette_monitor"),
      NOVA_MONITOR_SECRET: monitorSecret, NOVA_MONITOR_BACKUP_RECEIPT: receiptPath,
      NOVA_EMAIL_ENABLED: "0", NOVA_AUTH_EMAIL_ENABLED: "0" },
  };
  if (production) {
    const build = spawnSync(process.execPath, [nextCli, "build"], { ...options, stdio: "inherit", timeout: 180_000 });
    if (build.status !== 0) throw build.error ?? new Error("Compilation Next.js de recette en échec.");
  }
  const server = spawn(process.execPath, [nextCli, production ? "start" : "dev", "--hostname", "127.0.0.1", "--port", String(port)], options);
  server.stdout.pipe(process.stdout);
  server.stderr.pipe(process.stderr);
  try {
    trace("banc.demarrage");
    try {
      if (confirmationFailure) {
        // Le refus sans secret identifie la route de la sonde sans ouvrir le formulaire public.
        await attendreApplication(origin + healthPath,
          (response, body) => response.status === 404 && response.headers.get("cache-control") === "no-store" && body === "", server);
      } else {
        await attendreApplication(origin, (response, body) => response.ok && body.includes(previous), server);
      }
    } catch (error) {
      trace("banc.demarrage.echec");
      throw error;
    }
    trace("banc.pret");
    await run(origin, receiptPath);
  } finally {
    if (server.pid && server.exitCode === null && server.signalCode === null) {
      const exited = once(server, "exit", { signal: AbortSignal.timeout(10_000) });
      if (process.platform === "win32") {
        const stopped = spawnSync("taskkill.exe", ["/PID", String(server.pid), "/T", "/F"], { windowsHide: true });
        if (stopped.status !== 0) server.kill();
      } else {
        server.kill();
      }
      await exited;
    }
    if (server.pid) await attendrePortFermé(port);
  }
}

async function exerciseProbe(origin, receiptPath) {
  const endpoint = origin + healthPath;
  const headers = { Authorization: `Bearer ${monitorSecret}` };
  const read = () => fetch(endpoint, { headers, signal: AbortSignal.timeout(15000) });
  const pointAt = new Date(Date.now() - 3_600_000).toISOString();
  const successfulBackup = () => writeFile(receiptPath, JSON.stringify({ pointAt, verifiedAt: new Date().toISOString() }));
  await successfulBackup();
  assert.equal((await fetch(endpoint, { signal: AbortSignal.timeout(15000) })).status, 404);
  const normal = await read();
  assert.equal(normal.status, 200);
  assert.equal(normal.headers.get("cache-control"), "no-store");
  await writeFile(receiptPath + ".failure", JSON.stringify({ failedAt: new Date().toISOString() }));
  const failure = await read();
  assert.equal(failure.status, 503);
  assert.deepEqual(await failure.json(), { file: "ok", sauvegarde: { état: "echec", point: pointAt } });
  await successfulBackup();
  assert.equal((await read()).status, 200);
  await rm(receiptPath + ".failure");
  console.log("4.6 : la sonde HTTP refuse sans secret et suit un échec puis un rétablissement de sauvegarde sur base fictive.");
}

async function recordFixtureConfirmationFailure(db) {
  const recipient = "sonde@example.test";
  const { rows: [{ result }] } = await db.query(`
    SELECT nova.submit_request($1, 'sonde-echec', 'informations', 'Visiteur fictif', $2,
      '0100000000', 'Sonde fictive', 'Données fictives') AS result
  `, [randomUUID(), recipient]);
  const { rows: [{ attempt_id: id }] } = await db.query(
    "SELECT attempt_id FROM nova.reserve_confirmation($1, $2)", [recipient, result.reference],
  );
  await db.query("SELECT nova.finish_confirmation($1, 'failed', NULL)", [id]);
  return result.reference;
}

function endFixtureAlert(db, reference) {
  return db.query(`UPDATE nova.confirmation_alerts SET created_at = now() - interval '16 minutes'
    WHERE request_reference = $1 AND reason = 'failed'`, [reference]);
}

async function exerciseGuidedConfirmationFailure(origin, db) {
  trace("sonde.demarrage");
  const env = {
    NOVA_MONITOR_ORIGIN: origin, NOVA_MONITOR_SECRET: monitorSecret,
    NOVA_MONITOR_HEARTBEAT_URL: process.env.NOVA_RECETTE_HEALTHCHECKS_URL,
  };
  if (!verifierConfigurationAlerte(env).relais) throw new Error("URL privée Healthchecks de recette invalide.");
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const interruption = new AbortController();
  const arrêter = () => interruption.abort();
  process.once("SIGINT", arrêter);
  terminal.on("SIGINT", arrêter);
  async function confirmer(phase) {
    trace(phase === "alerte" ? "confirmation.alerte" : "confirmation.retablissement");
    const délai = AbortSignal.timeout((phase === "alerte" ? 15 : 8) * 60_000);
    const signal = AbortSignal.any([interruption.signal, délai]);
    while (true) {
      const réponse = await terminal.question(
        `Signal ${phase} accepté. Lorsque la réception est vérifiée, saisir 2 (Proton et Yahoo), P, Y ou 0 (aucune) : `, { signal },
      ).catch((error) => {
        if (délai.aborted && !interruption.signal.aborted) return "0";
        throw error;
      });
      switch (réponse.trim().toUpperCase()) {
        case "2": return ["Proton", "Yahoo"];
        case "P": return ["Proton"];
        case "Y": return ["Yahoo"];
        case "0": return [];
        default: console.log("Réponse attendue : 2, P, Y ou 0.");
      }
    }
  }
  try {
    const result = await exercerRelaisGuide({
      env, confirmer, provoquer: () => recordFixtureConfirmationFailure(db),
      retablir: (reference) => endFixtureAlert(db, reference), trace,
    });
    console.log(JSON.stringify(result, null, 2));
    if (result.alerte.length !== 2 || result.rétablissement.length !== 2 || result.délaiConfirmationMs >= 900_000) {
      console.error("La recette n’a pas confirmé les deux réceptions et le délai d’alerte sous 15 minutes.");
      process.exitCode = 1;
    }
    trace(process.exitCode ? "recette.non_confirmee" : "recette.confirmee");
  } catch (error) {
    trace("recette.echec");
    throw error;
  } finally {
    process.off("SIGINT", arrêter);
    terminal.close();
    console.log("Mettre le contrôle Healthchecks en pause dans le tableau de bord.");
  }
}

async function exerciseConfirmationFailure(origin, receiptPath, db) {
  const pointAt = new Date(Date.now() - 3_600_000).toISOString();
  await writeFile(receiptPath, JSON.stringify({ pointAt, verifiedAt: new Date().toISOString() }));
  if (guidedProbe) return exerciseGuidedConfirmationFailure(origin, db);
  if (interactiveProbe) {
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    try {
      console.log(`Nova de recette : ${origin}`);
      console.log(`Secret de sonde fictif : ${monitorSecret}`);
      await terminal.question("Phase saine. Signalez Up, puis Entrée pour simuler un échec définitif. ");
      const reference = await recordFixtureConfirmationFailure(db);
      await terminal.question("Phase échec. Signalez Down et relevez les alertes, puis Entrée pour terminer la fenêtre fictive. ");
      await endFixtureAlert(db, reference);
      await terminal.question("Phase rétablie. Signalez Up et relevez les deux notifications, puis Entrée pour fermer la recette. ");
      return;
    } finally { terminal.close(); }
  }
  const heartbeat = "https://hc-ping.com/00000000-0000-0000-0000-000000000000";
  const signals = [];
  const confirmations = [];
  const result = await exercerRelaisGuide({
    env: { NOVA_MONITOR_ORIGIN: origin, NOVA_MONITOR_SECRET: monitorSecret, NOVA_MONITOR_HEARTBEAT_URL: heartbeat },
    provoquer: () => recordFixtureConfirmationFailure(db),
    retablir: (reference) => endFixtureAlert(db, reference),
    confirmer: async (phase) => {
      confirmations.push(phase);
      return [];
    },
    http: async (url, request) => {
      if (url.origin === origin) return fetch(url, request);
      assert.ok([heartbeat, heartbeat + "/fail"].includes(url.href));
      assert.equal(request.method, "POST");
      assert.equal(request.headers, undefined);
      assert.equal(request.body, undefined);
      signals.push(url.href);
      return new Response("OK", { status: 200 });
    },
  });
  assert.deepEqual(signals, [heartbeat, heartbeat + "/fail", heartbeat]);
  assert.deepEqual(confirmations, ["alerte", "rétablissement"]);
  assert.deepEqual(result.alerte, []);
  assert.deepEqual(result.rétablissement, []);
  const { rows: [proof] } = await db.query(
    "SELECT count(*)::int AS tentatives, count(provider_id)::int AS envois FROM nova.confirmation_attempts",
  );
  assert.deepEqual(proof, { tentatives: 1, envois: 0 });
  console.log("2.2 et 4.6 : état sain, échec définitif et rétablissement vérifiés. Relais simulé, aucun email.");
}

const reference = "NS-" + "1".padStart(32, "0");
const detail = `/interne/demandes/${reference}`;
const reads = [
  ["liste", "/interne/demandes", 'href="/interne/demandes/NS-'],
  ["recherche", `/interne/demandes?q=${reference}`, `href="${detail}?`],
  ["détail", detail, "Requête fictive 1"],
];

async function readHttp(origin, path, marker, cookie) {
  const response = await fetch(origin + path, { headers: { cookie }, redirect: "manual", signal: AbortSignal.timeout(12000) });
  const content = await response.text();
  if (response.status !== 200) return `HTTP ${response.status}`;
  if (!content.includes(marker)) return content.includes("NEXT_REDIRECT") ? "redirection dans la page" : "contenu attendu absent";
}

async function measureWitness(readScreen, otherCookies, origin, path, marker) {
  const screen = [];
  const background = [];
  const rounds = [];
  if (warmHttpTransport) {
    // Ouvrir les connexions HTTP sans authentification ni lecture de demandes.
    await Promise.all(otherCookies.map(async () => {
      const response = await fetch(origin + "/favicon.ico", { signal: AbortSignal.timeout(12000) });
      assert.equal(response.status, 200);
      await response.arrayBuffer();
    }));
  }
  for (let i = 0; i < samples; i++) {
    const [main, ...others] = await Promise.all([
      time(readScreen),
      ...otherCookies.map((cookie) => time(() => readHttp(origin, path, marker, cookie))),
    ]);
    screen.push(main);
    background.push(...others);
    rounds.push({ écranMs: typeof main === "number" ? Math.round(main) : null,
      HTTP: summarize(others, 2000) });
  }
  return { écran: summarize(screen, 2000), HTTP: summarize(background, 2000),
    connexionsHTTPPréparées: warmHttpTransport, passages: rounds };
}

async function reportLoad(db, measures, measurement) {
  const { rows: [proof] } = await db.query("SELECT count(*)::int AS envois FROM nova.confirmation_attempts");
  assert.equal(proof.envois, 0);
  console.log(JSON.stringify({ environnement: {
    next: production ? "production locale" : "développement local", auth: "fictif",
    base: production ? "PGlite jetable derrière un relais TLS local" : "PGlite TCP jetable", mesure: measurement,
  }, périmètre: challengeLoad ? "échantillon pédagogique local" : "banc de capacité local",
    demandesInitiales: requests, sessions: people, mesures: measures, envoisDéclenchés: 0 }, null, 2));
}

async function measureScreen(origin, cookies, db) {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const renderedCookies = screenWitness ? cookies.slice(0, 1) : cookies;
    const pages = await Promise.all(renderedCookies.map(async (cookie, index) => {
      const context = await browser.newContext({ extraHTTPHeaders: { "X-Real-IP": `192.0.2.${index + 1}` } });
      await context.addCookies([{ name: "nova-session", value: cookie.slice("nova-session=".length), url: origin }]);
      const page = await context.newPage();
      page.setDefaultTimeout(12000);
      page.setDefaultNavigationTimeout(12000);
      return page;
    }));
    const list = (page) => page.getByRole("table").getByRole("link", { name: reference, exact: true });
    const requestTitle = (page) => page.getByRole("heading", { name: "Requête fictive 1", exact: true });
    async function read(page, path, visible) {
      const response = await page.goto(origin + path, { waitUntil: "commit" });
      if (response?.status() !== 200 || new URL(page.url()).pathname !== new URL(origin + path).pathname) {
        return "navigation inattendue";
      }
      await visible(page).waitFor();
    }
    const measures = {};
    const selected = witnessListOnly ? reads.slice(0, 1) : reads;
    for (const [label, path, marker] of selected) {
      const visible = label === "détail" ? requestTitle : list;
      assert.equal(await read(pages[0], path, visible), undefined);
      measures[label] = screenWitness
        ? await measureWitness(() => read(pages[0], path, visible), cookies.slice(1), origin, path, marker)
        : await measure(pages, (page) => read(page, path, visible), 2000);
    }
    if (screenWitness) return await reportLoad(db, measures, "un écran Edge et dix-neuf lectures HTTP sans rendu");
    const kept = new Set();
    measures.dépôt = await measure(pages, async (page) => {
      await page.getByRole("button", { name: "Envoyer ma demande", exact: true }).click();
      await page.getByRole("heading", { name: "Votre demande est enregistrée", exact: true }).waitFor();
      const reference = await page.getByText(/^NS-[A-F0-9]{32}$/, { exact: true }).textContent();
      assert.ok(reference);
      kept.add(reference);
    }, 3000, async (page) => {
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      await fillDeposit(page, "Dépôt de charge écran", "Données fictives");
    });
    assert.equal(kept.size, measures.dépôt.réussies);
    await reportLoad(db, measures, "contenu visible dans Edge");
  } finally {
    await browser.close();
  }
}

async function measureLoad(origin, cookies, db) {
  const kept = new Set();
  // Le démarrage et la compilation à froid restent hors du relevé de charge.
  for (const [, path, marker] of reads) assert.equal(await readHttp(origin, path, marker, cookies[0]), undefined, `Parcours de démarrage incomplet : ${path}`);
  const measures = {};
  for (const [label, path, marker] of reads) {
    measures[label] = await measure(cookies, (cookie) => readHttp(origin, path, marker, cookie), 2000);
  }
  measures.dépôt = await measure(cookies, async (_, index) => {
    const r = await fetch(origin + "/api/demandes", {
      method: "POST", headers: { "Content-Type": "application/json", "X-Real-IP": `192.0.2.${index + 1}` },
      body: JSON.stringify({ key: randomUUID(), values: {
        name: "Visiteur fictif", email: "charge@example.test", phone: "0100000000", category: "informations",
        subject: "Dépôt de charge", description: "Données fictives",
      } }),
      signal: AbortSignal.timeout(12000),
    });
    if (r.status !== 200) {
      await r.arrayBuffer();
      return `HTTP ${r.status}`;
    }
    const result = await r.json();
    if (result.status !== "ok" || !/^NS-[A-F0-9]{32}$/.test(result.reference)) return "confirmation absente";
    kept.add(result.reference);
  }, 3000);
  assert.equal(kept.size, measures.dépôt.réussies);
  await reportLoad(db, measures, "réponses HTTP complètes");
}

async function exerciseChallengeNotice(origin) {
  const document = await readFile(join(root, "_bmad-output/implementation-artifacts/notice-donnees-brouillon.md"), "utf8");
  const approvedCopy = document.split(/\r?\n/).filter((line) => line.startsWith("> ")).map((line) => line.slice(2));
  assert.equal(approvedCopy.length, 6);
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
    await page.goto(origin);
    const notice = page.getByRole("region", { name: approvedCopy[0].replaceAll("**", ""), exact: true });
    await notice.waitFor();
    const details = notice.getByText("En savoir plus sur vos données", { exact: true });
    assert.equal(await notice.locator("details").getAttribute("open"), null);
    await details.press("Enter");
    const paragraph = notice.locator("p");
    assert.deepEqual(await paragraph.allTextContents(), approvedCopy.slice(1));
    const supportLinks = await notice.getByRole("link", { name: "contact de support affiché", exact: true }).evaluateAll(
      (links) => links.map((link) => link.getAttribute("href")),
    );
    assert.deepEqual(supportLinks, [`mailto:${previous}`, `mailto:${previous}`]);
    console.log("4.8 : texte approuvé intégral, ouverture au clavier et contact commun vérifiés dans Edge.");
  } finally { await browser.close(); }
}

async function exercisePilotIntake(origin) {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const form = await browser.newPage();
    const agent = await browser.newPage();
    await signIn(agent, origin, users[1]);
    await agent.waitForURL("**/interne/demandes");
    const references = new Set();
    for (const [canal, contact] of [
      ["appel", { name: "Contact fictif Appel", email: "appel@example.test", phone: "0100000001" }],
      ["email", { name: "Contact fictif Email", email: "email@example.test", phone: "0100000002" }],
    ]) {
      const subject = `Retranscription fictive par ${canal}`;
      await form.goto(origin);
      await fillDeposit(form, subject, "Contenu fictif pour l’exercice de reprise", contact);
      const reference = await submitFixtureDeposit(form);
      references.add(reference);

      const detail = await findFixtureDeposit(agent, origin, reference);
      for (const value of [...Object.values(contact), subject]) await detail.getByText(value, { exact: true }).waitFor();
    }
    assert.equal(references.size, 2);
    console.log("4.9 : appel et email fictifs retranscrits, références distinctes retrouvées avec les coordonnées obligatoires.");
  } finally { await browser.close(); }
}

async function submitFixtureDeposit(page) {
  const result = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/demandes" && response.request().method() === "POST");
  await page.getByRole("button", { name: "Envoyer ma demande", exact: true }).click();
  const response = await result;
  assert.equal(response.status(), 200);
  const { reference } = await response.json();
  assert.match(reference, /^NS-[A-F0-9]{32}$/);
  await page.getByRole("heading", { name: "Votre demande est enregistrée", exact: true }).waitFor();
  await page.getByText(reference, { exact: true }).waitFor();
  return reference;
}

async function findFixtureDeposit(page, origin, reference) {
  await page.goto(origin + "/interne/demandes");
  await page.getByRole("searchbox", { name: "Référence, objet ou nom", exact: true }).fill(reference);
  await page.getByRole("button", { name: "Rechercher", exact: true }).click();
  await page.getByRole("link", { name: reference, exact: true }).click();
  return page.getByRole("region", { name: "Dépôt original", exact: true });
}

async function exercisePilotTraining(origin, db) {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const form = await browser.newPage();
    const agents = users.filter(({ role, state }) => role === "collaborator" && state === "active");
    const preuves = [];
    for (const [index, user] of agents.entries()) {
      const objet = `Demande fictive de formation ${index + 1}`;
      await form.goto(origin);
      await fillDeposit(form, objet, "Contenu fictif pour l’exercice de formation");
      const reference = await submitFixtureDeposit(form);
      const agent = await browser.newPage();
      await signIn(agent, origin, user);
      await agent.waitForURL("**/interne/demandes");
      const détail = await findFixtureDeposit(agent, origin, reference);
      await détail.getByText(objet, { exact: true }).waitFor();
      const traitement = agent.getByRole("region", { name: "Traitement", exact: true });
      await traitement.getByLabel("Nouveau statut", { exact: true }).selectOption("En cours");
      await traitement.getByRole("button", { name: "Enregistrer le traitement", exact: true }).click();
      await agent.getByRole("region", { name: "Historique", exact: true }).getByRole("listitem")
        .filter({ hasText: "Nouvelle → En cours" }).waitFor();
      await agent.goto(origin + "/interne/demandes");
      await agent.getByRole("link", { name: "À traiter", exact: true }).click();
      const ligne = agent.getByRole("row").filter({ has: agent.getByRole("link", { name: reference, exact: true }) });
      await ligne.getByText("En cours", { exact: true }).waitFor();
      preuves.push({ exercice: index + 1, résultat: "réussi" });
      await agent.close();
    }
    const { rows: [{ envois }] } = await db.query("SELECT count(*)::int AS envois FROM nova.confirmation_attempts");
    assert.equal(envois, 0);
    console.log(JSON.stringify({ date: new Date().toISOString(), environnement: "fictif local", preuves, envois }));
  } finally { await browser.close(); }
}

async function exerciseRestoredScreens(bin) {
  const subject = "Demande fictive présente avant restauration";
  await avecRestaurationNative(bin, async (source, sauvegarder, restaurer) => {
    await registerFixtureUsers(source);
    const { rows: [{ result }] } = await source.query(`SELECT nova.submit_request($1, $2, 'informations', 'Visiteur fictif',
      'restauration@example.test', '0100000000', $3, 'Contenu fictif') AS result`, [randomUUID(), "restauration-écran", subject]);
    await sauvegarder();
    await restaurer(async (db, url) => {
      for (const [login, role] of [["recette_deposit", "nova_deposit"], ["recette_internal", "nova_internal"],
        ["recette_monitor", "nova_operational_reader"]]) {
        const { rows: [{ sql }] } = await db.query("SELECT format('CREATE ROLE %I LOGIN PASSWORD %L IN ROLE %I', $1::text, $2::text, $3::text) AS sql",
          [login, url.password, role]);
        await db.exec(sql);
      }
      const { server: auth } = fakeAuth();
      const authPort = await listen(auth);
      try {
        await application(url.href, authPort, async (origin) => {
          const browser = await chromium.launch({ channel: "msedge", headless: true });
          try {
            const agent = await browser.newPage();
            await signIn(agent, origin, users[1]);
            await agent.waitForURL("**/interne/demandes");
            const detail = await findFixtureDeposit(agent, origin, result.reference);
            await detail.getByText(subject, { exact: true }).waitFor();
            const traitement = agent.getByRole("region", { name: "Traitement", exact: true });
            await traitement.getByLabel("Nouveau statut", { exact: true }).selectOption("En cours");
            await traitement.getByRole("button", { name: "Enregistrer le traitement", exact: true }).click();
            await agent.getByRole("region", { name: "Historique", exact: true }).getByRole("listitem")
              .filter({ hasText: "Nouvelle → En cours" }).waitFor();
            const form = await browser.newPage();
            await form.goto(origin);
            await fillDeposit(form, "Dépôt fictif après restauration", "Contenu fictif");
            assert.notEqual(await submitFixtureDeposit(form), result.reference);
          } finally { await browser.close(); }
        });
        const { rows: [preuve] } = await db.query(`SELECT
          (SELECT count(*)::int FROM nova.requests) AS demandes,
          (SELECT count(*)::int FROM nova.confirmation_attempts) AS envois`);
        assert.deepEqual(preuve, { demandes: 2, envois: 0 });
        console.log("4.7 : connexion, demande restaurée, traitement et nouveau dépôt vérifiés dans Edge. Aucun envoi réservé.");
      } finally { auth.close(); }
    });
  });
}

async function registerFixtureUsers(db) {
  for (const user of users) {
    await db.query("INSERT INTO auth.users(id, email) VALUES ($1, $2)", [user.id, user.email]);
    await db.query("INSERT INTO nova.profiles(auth_user_id, role, state) VALUES ($1, $2, $3)", [user.id, user.role, user.state]);
  }
}

async function exerciseDepositAcceptance(origin, dbUrl) {
  const database = new URL(dbUrl);
  database.pathname = "/nova_story12_test";
  const run = promisify(execFile);
  const { stdout } = await run(process.execPath, ["--test", "tests/deposit.test.mjs"], {
    cwd: root,
    env: { ...process.env, NOVA_DEPOSIT_TEST_URL: origin, NOVA_DEPOSIT_TEST_DATABASE_URL: database.href,
      NOVA_DEPOSIT_IP_SECRET: "secret-de-depot-fictif-uniquement" },
  });
  process.stdout.write(stdout);

  await test("1.1 C4 · Le formulaire avertit avant de quitter une demande en cours de saisie", async () => {
    const browser = await chromium.launch({ channel: "msedge", headless: true });
    try {
      const page = await browser.newPage();
      await page.goto(origin);
      const name = page.getByLabel("Nom", { exact: true });
      await name.waitFor();
      const leaveIsPrevented = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
      assert.equal(await page.evaluate(leaveIsPrevented), false);
      await name.fill("Visiteur fictif");
      await page.waitForFunction(leaveIsPrevented);
      await name.clear();
      await page.waitForFunction(() => window.dispatchEvent(new Event("beforeunload", { cancelable: true })));
    } finally { await browser.close(); }
  });

  await test("1.2 C2 · Après une erreur, la demande reste à l’écran et peut être renvoyée", async () => {
    const browser = await chromium.launch({ channel: "msedge", headless: true });
    try {
      const page = await browser.newPage();
      await page.goto(origin);
      await fillDeposit(page, "Demande fictive à reprendre", "Saisie à conserver");
      const result = page.getByRole("heading", { name: "Votre demande est enregistrée", exact: true });
      await page.route("**/api/demandes", (route) => route.fulfill({ status: 503, json: { status: "failed" } }), { times: 1 });
      await page.getByRole("button", { name: "Envoyer ma demande", exact: true }).click();
      await page.getByText(/Votre demande n’a pas pu être enregistrée/).waitFor();
      assert.equal(await result.count(), 0);
      assert.equal(await page.getByLabel("Description", { exact: true }).inputValue(), "Saisie à conserver");

      await page.route("**/api/demandes", (route) => route.abort("internetdisconnected"), { times: 1 });
      await page.getByRole("button", { name: "Réessayer", exact: true }).click();
      const retry = page.getByRole("button", { name: "Réessayer le même envoi", exact: true });
      await retry.waitFor();
      assert.equal(await result.count(), 0);
      assert.equal(await page.getByLabel("Description", { exact: true }).inputValue(), "Saisie à conserver");
      await retry.click();
      await result.waitFor();
    } finally { await browser.close(); }
  });
}

if (restoreScreen) {
  const bin = process.env.NOVA_RECETTE_PG_BIN;
  if (!bin) throw new Error("NOVA_RECETTE_PG_BIN doit désigner les exécutables PostgreSQL natifs du banc.");
  await exerciseRestoredScreens(bin);
} else await avecBaseJetable(async (db) => {
  await registerFixtureUsers(db);
  if (loadTest) await db.query(`
    INSERT INTO nova.requests(reference, submission_key, category_id, name, email, phone, subject, description, created_at)
    SELECT 'NS-' || lpad(to_hex(n), 32, '0'), gen_random_uuid(), 'informations', 'Visiteur fictif', 'charge@example.test',
      '0100000000', 'Requête fictive ' || n, 'Contenu fictif', now() - n * interval '1 minute'
    FROM generate_series(1, $1::integer) n
  `, [requests]);
  await db.exec(`
    CREATE ROLE recette_deposit LOGIN IN ROLE nova_deposit;
    CREATE ROLE recette_internal LOGIN IN ROLE nova_internal;
    CREATE ROLE recette_monitor LOGIN IN ROLE nova_operational_reader;
  `);
  const { server: auth, cookies } = fakeAuth();
  const authPort = await listen(auth);
  try {
    const connect = production ? avecTlsJetable : avecConnexionJetable;
    await connect(db, (dbUrl) => application(dbUrl, authPort, async (origin, receiptPath) => {
      if (qaDeposit) return exerciseDepositAcceptance(origin, dbUrl);
      if (loadTest) return (screenLoad || screenWitness ? measureScreen : measureLoad)(origin, cookies, db);
      if (challengeNotice) return exerciseChallengeNotice(origin);
      if (pilotIntake) return exercisePilotIntake(origin);
      if (pilotTraining) return exercisePilotTraining(origin, db);
      if (confirmationFailure) return exerciseConfirmationFailure(origin, receiptPath, db);
      await exerciseProbe(origin, receiptPath);
      const browser = await chromium.launch({ channel: "msedge", headless: true });
      try {
        const adminContext = await browser.newContext();
        const admin = await adminContext.newPage();
        const agent = await browser.newPage();
        const publicPage = await browser.newPage();
        await publicPage.goto(origin);
        const support = (page, email) => page.getByRole("link", { name: email, exact: true }).first().waitFor();
        const connect = (page, user) => signIn(page, origin, user);
        const visitor = await browser.newPage({ viewport: { width: 360, height: 800 } });
        await visitor.goto(origin + "/interne/parametres");
        await visitor.waitForURL("**/connexion?session=requise");
        await connect(visitor, users[2]);
        await visitor.getByRole("alert").filter({ hasText: "Votre compte est désactivé" }).waitFor();
        await visitor.goto(origin);
        await visitor.waitForFunction(() => {
          const button = document.querySelector("form button[type=submit]");
          return button && !button.disabled;
        });
        const details = visitor.locator("summary").filter({ hasText: "En savoir plus sur vos données" });
        await details.press("Enter");
        await visitor.getByText("Base juridique", { exact: true }).waitFor();
        assert.equal(await visitor.getByRole("link", { name: "droits@example.test", exact: true }).getAttribute("href"), "mailto:droits@example.test");
        assert.doesNotMatch(await visitor.content(), /valeur confidentielle de recette/);
        await Promise.all([connect(admin, users[0]), connect(agent, users[1])]);
        await Promise.all([admin.waitForURL("**/interne/demandes"), agent.waitForURL("**/interne/demandes")]);
        await admin.getByRole("link", { name: "Paramètres", exact: true }).click();
        const stale = await adminContext.newPage();
        await stale.goto(origin + "/interne/parametres");
        await stale.getByRole("button", { name: "Modifier le contact", exact: true }).click();
        const staleInput = stale.getByLabel("Adresse email de support", { exact: true });
        await staleInput.fill("ancien-onglet@example.test");
        const edit = admin.getByRole("button", { name: "Modifier le contact", exact: true });
        const input = admin.getByLabel("Adresse email de support", { exact: true });
        await edit.click();
        await input.fill(updated);
        await admin.getByRole("button", { name: "Annuler", exact: true }).click();
        await support(admin, previous);
        await edit.click();
        await input.fill("a@b");
        await admin.getByRole("button", { name: "Enregistrer", exact: true }).click();
        await admin.getByRole("alert").filter({ hasText: "Vérifiez la saisie ou choisissez une action autorisée." }).waitFor();
        assert.equal(await input.inputValue(), "a@b");
        await input.fill(updated);
        await admin.getByRole("button", { name: "Enregistrer", exact: true }).click();
        await support(admin, updated);
        await stale.getByRole("button", { name: "Enregistrer", exact: true }).click();
        await stale.getByRole("alert").filter({ hasText: "Cet élément a changé entre-temps." }).waitFor();
        assert.equal(await staleInput.inputValue(), "ancien-onglet@example.test");
        await stale.close();
        await agent.reload();
        await support(agent, updated);
        await agent.goto(origin + "/interne/parametres");
        await agent.getByText("Cette page est réservée aux administrateurs.", { exact: true }).waitFor();
        assert.equal(await agent.getByRole("button", { name: "Modifier le contact" }).count(), 0);

        await fillDeposit(publicPage, "Recette du changement de support", "Demande fictive");
        await publicPage.getByRole("button", { name: "Envoyer ma demande", exact: true }).click();
        await publicPage.getByRole("heading", { name: "Votre demande est enregistrée", exact: true }).waitFor();
        await support(publicPage, updated);
        for (const path of ["/", "/connexion"]) {
          await publicPage.goto(origin + path);
          await support(publicPage, updated);
        }
        await publicPage.goto(origin);
        const quota = await publicPage.evaluate(async () => {
          const values = {
            name: "Visiteur fictif", email: "quota?suivi@example.test", phone: "0100000000",
            category: "informations", subject: "Recette seuil", description: "Données fictives",
          };
          const send = async (key) => {
            const response = await fetch("/api/demandes", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ key, values }),
            });
            return { code: response.status, ...(await response.json()) };
          };
          const key = crypto.randomUUID();
          const first = await send(key);
          const others = [];
          for (let i = 0; i < 3; i++) others.push(await send(crypto.randomUUID()));
          return { first, others, refused: await send(crypto.randomUUID()), repeated: await send(key) };
        });
        assert.equal(quota.first.code, 200);
        assert.ok(quota.others.every(({ code }) => code === 200));
        assert.equal(quota.refused.code, 429);
        assert.ok(quota.refused.retryAfter > 0 && quota.refused.retryAfter <= 600);
        assert.equal(quota.repeated.reference, quota.first.reference);
        await fillDeposit(publicPage, "Dépôt bloqué par le quota", "Saisie conservée");
        await publicPage.getByRole("button", { name: "Envoyer ma demande", exact: true }).click();
        await publicPage.getByText(/Trop de tentatives rapprochées\. Réessayez dans \d+ secondes\./).waitFor();
        assert.equal(await publicPage.getByLabel("Description", { exact: true }).inputValue(), "Saisie conservée");

        await agent.goto(origin + "/interne/demandes");
        const search = agent.getByRole("searchbox", { name: "Référence, objet ou nom", exact: true });
        const submitSearch = agent.getByRole("button", { name: "Rechercher", exact: true });
        await search.fill(quota.first.reference.toLowerCase());
        await submitSearch.click();
        await agent.getByRole("table").getByRole("link", { name: quota.first.reference, exact: true }).click();
        await agent.waitForURL((url) => url.pathname === `/interne/demandes/${quota.first.reference}`);
        await agent.getByText("Données fictives", { exact: true }).waitFor();
        const contact = agent.getByRole("link", { name: "quota?suivi@example.test", exact: true });
        assert.equal(await contact.getAttribute("href"), "mailto:quota%3Fsuivi@example.test");
        await agent.goto(origin + "/interne/demandes");
        await search.fill("Aucune correspondance de recette");
        await submitSearch.click();
        await agent.getByText("Aucune demande ne correspond aux critères.", { exact: true }).waitFor();
        const categories = agent.getByRole("combobox", { name: "Catégorie", exact: true });
        assert.ok(await categories.isEnabled());
        assert.equal(await categories.locator('option[value="informations"]').count(), 1);
        console.log("4.5 : recherche par référence en minuscules, détail exact et état sans résultat avec catégories disponibles.");

        await db.query("UPDATE nova.profiles SET state = 'disabled' WHERE auth_user_id = $1", [users[1].id]);
        await agent.goto(origin + "/interne/demandes");
        await agent.getByText("Votre compte est désactivé. Contactez le support.", { exact: true }).waitFor();
        assert.equal(await agent.getByRole("table").count(), 0);
        const { rows: [proof] } = await db.query("SELECT count(*)::int AS envois FROM nova.confirmation_attempts");
        assert.equal(proof.envois, 0);
        console.log("3.5 : propagation du contact. 4.2 : quatre profils et retrait d’accès. 4.3 : sixième dépôt bloqué et référence conservée. 4.8 : notice au clavier. Edge, base fictive, aucun email.");
      } finally { await browser.close(); }
    }));
  } finally { auth.close(); }
});
