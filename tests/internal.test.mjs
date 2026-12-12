import assert from "node:assert/strict";
import { test } from "node:test";
import { createServerClient, stringToBase64URL } from "@supabase/ssr";
import { loadModule } from "./helpers/load-module.mjs";

const contracts = loadModule("lib/internal/contracts", {});
const id = "13627803-d947-466c-80b5-115334dbe483";
const active = { role: "collaborator", state: "active" };
const disabled = { role: "collaborator", state: "disabled" };

function form() {
  const credentials = new FormData();
  credentials.set("email", "  Equipe@EXAMPLE.NET ");
  credentials.set("password", " mot de passe fictif ");
  return credentials;
}

test("l’identité de connexion est normalisée, le mot de passe reste inchangé", () => {
  const credentials = form();
  const valid = contracts.loginInput(credentials);
  assert.equal(valid.email, "equipe@example.net");
  assert.equal(valid.password, " mot de passe fictif ");
  credentials.delete("password");
  assert.equal(contracts.loginInput(credentials), null);
});

test("le rôle et l’état du profil décident des droits", () => {
  assert.equal(contracts.profileAccess(undefined), "forbidden");
  assert.equal(contracts.profileAccess(disabled), "disabled");
  assert.equal(contracts.profileAccess({ ...active, state: "pending" }), "forbidden");
  assert.equal(contracts.profileAccess(active, ["admin"]), "forbidden");
  assert.equal(contracts.profileAccess(active), "allowed");
  assert.equal(contracts.profileAccess({ ...active, role: "admin" }), "allowed");
});

test("une session absente ou expirée ne fournit aucune identité", async () => {
  let cookies = [];
  let authResponse;
  let authChecks = 0;
  let databaseUnavailable = false;
  const { verifiedIdentity } = loadModule("lib/internal/session", {}, {
    "server-only": {},
    "next/server": { connection: async () => {} },
    "next/headers": { cookies: async () => ({ getAll: () => cookies }) },
    "@/lib/supabase/config": { authCookieName: "nova-session" },
    "./store": { asInternalUser: async (_, __, read) => read({}), readSessionProfile: async () => {
      if (databaseUnavailable) throw new Error("erreur SQL simulée");
      return undefined;
    } },
    "@/lib/supabase/server": {
      createClient: async () => ({ auth: { getUser: async () => { authChecks++; return authResponse; } } }),
    },
  });
  assert.equal((await verifiedIdentity()).status, "signed-out");
  assert.equal(authChecks, 0);
  cookies = [{ name: "nova-session.0", value: "donnée non vérifiée" }];
  authResponse = { data: { user: null }, error: { status: 401 } };
  assert.equal((await verifiedIdentity()).status, "signed-out");
  authResponse = { data: { user: null }, error: { status: 503 } };
  assert.equal((await verifiedIdentity()).source, "auth");
  authResponse = { data: { user: { id } }, error: null };
  databaseUnavailable = true;
  assert.equal((await verifiedIdentity()).source, "sql");
  databaseUnavailable = false;
  const verified = await verifiedIdentity();
  assert.equal(verified.status, "verified");
  assert.equal(verified.userId, id);
});

test("le SDK Supabase refuse le renouvellement d’une session expirée et l’écran renvoie à la connexion", async () => {
  const session = { access_token: "jeton-fictif-expire", refresh_token: "renouvellement-fictif", expires_at: 1 };
  const cookie = { name: "nova-session", value: `base64-${stringToBase64URL(JSON.stringify(session))}` };
  const calls = [];
  const client = createServerClient("https://supabase.example.invalid", "cle-fictive", {
    cookieOptions: { name: cookie.name },
    cookies: { getAll: () => [cookie], setAll: () => {} },
    global: { fetch: async (url) => {
      calls.push(new URL(url));
      return Response.json({ code: "session_expired", message: "Session expired" }, {
        status: 401, headers: { "x-supabase-api-version": "2024-01-01" },
      });
    } },
  });
  const redirect = new Error("Redirection de recette");
  const { requireInternalIdentity } = loadModule("lib/internal/session", {}, {
    "server-only": {},
    "next/server": { connection: async () => {} },
    "next/headers": { cookies: async () => ({ getAll: () => [cookie] }) },
    "next/navigation": { redirect: (href) => { assert.equal(href, "/connexion?session=requise"); throw redirect; } },
    "@/lib/supabase/config": { authCookieName: cookie.name },
    "./store": { asInternalUser: () => assert.fail("La session expirée ne doit pas ouvrir une transaction.") },
    "@/lib/supabase/server": { createClient: async () => client },
  });
  await assert.rejects(requireInternalIdentity(), (error) => error === redirect);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].searchParams.get("grant_type"), "refresh_token");
});

test("la lecture d’identité attend la requête avant tout accès aux cookies", async () => {
  const nextPrerender = new Error("Signal Next.js émis avant la requête");
  const { verifiedIdentity } = loadModule("lib/internal/session", {}, {
    "server-only": {},
    "next/server": { connection: async () => { throw nextPrerender; } },
    "next/headers": { cookies: () => assert.fail("Les cookies ne doivent pas être lus au prérendu.") },
    "@/lib/supabase/config": { authCookieName: "nova-session" },
    "./store": { asInternalUser: () => assert.fail("La base ne doit pas être consultée au prérendu.") },
    "@/lib/supabase/server": { createClient: () => assert.fail("Auth ne doit pas démarrer au prérendu.") },
  });
  await assert.rejects(verifiedIdentity(), (err) => err === nextPrerender);
});

test("une réactivation exige une nouvelle session Auth vérifiée", async () => {
  const sessionId = "09ae4721-b30e-4be2-baa2-6f584917c648";
  let state = "disabled";
  let current = false;
  let tokenSubject = id;
  const connection = {};
  let reads = 0;
  const read = async (client) => { assert.equal(client, connection); reads++; };
  const { verifiedIdentity } = loadModule("lib/internal/session", {}, {
    "server-only": {},
    "next/server": { connection: async () => {} },
    "next/headers": { cookies: async () => ({ getAll: () => [{ name: "nova-session" }] }) },
    "@/lib/supabase/config": { authCookieName: "nova-session" },
    "@/lib/supabase/server": {
      createClient: async () => ({ auth: {
        getUser: async () => ({ data: { user: { id } } }),
        getClaims: async () => ({ data: { claims: { sub: tokenSubject, session_id: sessionId } } }),
      } }),
    },
    "./store": {
      asInternalUser: async (actor, mode, run) => {
        assert.equal(actor, id);
        assert.equal(mode, "read");
        return run(connection);
      },
      readSessionProfile: async () => ({ state, reconnect_after: new Date() }),
      checkReconnectedSession: async (client, session) => {
        assert.equal(client, connection);
        assert.equal(session, sessionId);
        return current;
      },
    },
  });
  assert.equal((await verifiedIdentity(read)).status, "disabled");
  state = "active";
  assert.equal((await verifiedIdentity(read)).status, "signed-out");
  current = true;
  assert.equal((await verifiedIdentity(read)).status, "verified");
  tokenSubject = "identité différente";
  assert.equal((await verifiedIdentity(read)).status, "signed-out");
  assert.equal(reads, 1);
});

function loadStore(pool, env = {}) {
  return loadModule("lib/internal/store", env, {
    "server-only": {},
    "@/lib/database/client-address": loadModule("lib/database/client-address", env, { "server-only": {} }),
    "@/lib/database/pool": { databasePool: (scope) => { assert.equal(scope, "internal"); return pool; } },
    "@/lib/diagnostics": { diagnostic() {} },
    "./contracts": contracts,
  });
}

test("la lecture se ferme si le profil est désactivé dans la transaction courante", async () => {
  const queries = [];
  let released = false;
  const { readRequests } = loadStore({ connect: async () => ({
    query: async (sql, params) => { queries.push({ sql, params }); return { rows: [disabled] }; },
    release: () => { released = true; },
  }) });
  assert.equal((await readRequests(id, 1, false)).access, "disabled");
  assert.deepEqual(queries.map(({ sql }) => sql), [
    "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY",
    "SELECT set_config('role', 'nova_internal', true), set_config('nova.user_id', coalesce($1::uuid::text, ''), true)",
    "SELECT role, state FROM nova.profiles WHERE auth_user_id = $1", "COMMIT",
  ]);
  assert.equal(queries[1].params[0], id);
  assert.equal(queries[2].params[0], id);
  assert.equal(released, true);
});

test("la liste utilise 25 lignes, un ordre stable et le périmètre À traiter", async () => {
  const calls = [];
  const { readRequests } = loadStore({ connect: async () => ({
    query: async (sql, params) => {
      calls.push({ sql, params });
      if (sql.includes("FROM nova.profiles")) return { rows: [active] };
      if (sql.includes("count(")) return { rows: [{ total: 26, page: 2, pageCount: 2, rows: [], categories: [] }] };
      return { rows: [] };
    },
    release() {},
  }) });
  const query = contracts.listQuery({ page: "9007199254740991", vue: "a-traiter" });
  const list = await readRequests(id, query.page, query.todo);
  assert.equal(contracts.listQuery({ page: ["1", "3"] }).page, 1);
  assert.equal(list.access, "allowed");
  assert.equal(list.page, 2);
  assert.equal(list.pageCount, 2);
  assert.equal(list.total, 26);
  const { sql, params } = calls[3];
  assert.match(sql, /status IN \('Nouvelle', 'En cours'\)/);
  assert.match(sql, /ORDER BY r.created_at DESC, r.reference DESC\s+LIMIT \$1::int OFFSET/);
  assert.match(sql, /least\(\$2::bigint, "pageCount"\)/);
  assert.equal(params.join(","), "25,9007199254740991");
  assert.doesNotMatch(sql, /r\.(email|phone|description)/);
});

test("la recherche transmet des valeurs paramétrées, des statuts multiples et une période parisienne", () => {
  const { requestSearch } = loadStore({});
  const query = contracts.listQuery({ q: "  MArTin % _  ", statut: ["Traitée", "Nouvelle", "Nouvelle", "Autre"],
    categorie: "informations", du: "2026-03-29", au: "2026-03-29", page: "2" });
  const search = requestSearch(false, query.filters);
  assert.equal(query.filters.dateError, null);
  assert.match(search.where, /lower\(r.reference\) = lower\(\$1::text\)/);
  assert.match(search.where, /strpos\(lower\(r.subject\)/);
  assert.match(search.where, /strpos\(lower\(r.name\)/);
  assert.match(search.where, /r.status = ANY\(\$2::text\[\]\)/);
  assert.match(search.where, /r.category_id = \$3/);
  assert.match(search.where, /r.created_at >= .*Europe\/Paris.*r.created_at < .*Europe\/Paris/);
  assert.equal(JSON.stringify(search.values), JSON.stringify(["MArTin % _", ["Nouvelle", "Traitée"], "informations", "2026-03-29", "2026-03-29"]));
  assert.ok(!search.where.includes("MArTin"));
  const url = new URL(contracts.requestHref("NS-TEST", true, 2, query.filters), "http://localhost");
  assert.equal(url.searchParams.get("page"), "2");
  assert.equal(url.searchParams.get("vue"), "a-traiter");
  assert.deepEqual(url.searchParams.getAll("statut"), ["Nouvelle", "Traitée"]);
  assert.equal(url.searchParams.get("q"), "MArTin % _");
});

test("une période inversée ou inexistante est refusée avant la lecture des demandes", async () => {
  const queries = [];
  const { readRequests } = loadStore({ connect: async () => ({
    query: async (sql) => { queries.push(sql); return { rows: sql.includes("FROM nova.profiles") ? [active] : [] }; },
    release() {},
  }) });
  const reversed = contracts.listQuery({ du: "2026-10-25", au: "2026-10-24" });
  assert.equal(reversed.filters.dateError, "reversed");
  assert.equal(contracts.listQuery({ du: "2026-02-29" }).filters.dateError, "invalid");
  assert.equal(contracts.listQuery({ du: "2028-02-29" }).filters.dateError, null);
  assert.equal((await readRequests(id, 1, false, reversed.filters)).access, "allowed");
  assert.ok(!queries.some((sql) => sql.includes("FROM nova.requests")));
});

test("le détail ne cherche une référence qu’après avoir contrôlé le profil", async () => {
  const calls = [];
  let allowed = false;
  let present = false;
  const { readRequestDetail } = loadStore({ connect: async () => ({
    query: async (sql, params) => {
      calls.push({ sql, params });
      if (sql.includes("FROM nova.profiles")) return { rows: [allowed ? active : disabled] };
      if (sql.includes("FROM nova.requests")) return { rows: present ? [{ reference: "NS-FICTIF" }] : [] };
      if (sql.includes("FROM nova.request_events")) return { rows: [{ kind: "creation" }] };
      return { rows: [] };
    },
    release() {},
  }) });
  assert.equal((await readRequestDetail(id, "NS-FICTIF")).access, "disabled");
  assert.ok(calls.every(({ sql }) => !sql.includes("FROM nova.requests")));
  allowed = true;
  assert.equal((await readRequestDetail(id, "NS-FICTIF")).request, null);
  assert.ok(calls.every(({ sql }) => !sql.includes("FROM nova.request_events")));
  present = true;
  const result = await readRequestDetail(id, "NS-FICTIF");
  assert.equal(result.request.reference, "NS-FICTIF");
  assert.equal(result.events[0].kind, "creation");
  const historyQuery = calls.find(({sql}) => sql.includes("FROM nova.request_events"));
  assert.match(historyQuery.sql, /ORDER BY created_at, id/);
  assert.equal(historyQuery.params[0], "NS-FICTIF");
});

test("le même compte garde son compteur quel que soit le réseau", async () => {
  const keys = [];
  const { reserveLogin } = loadStore({ query: async (_sql, params) => {
    keys.push(params);
    return { rows: [{ retryAfter: 42 }] };
  } }, { NODE_ENV: "production", NOVA_INTERNAL_TRUST_PROXY: "1", NOVA_LOGIN_HASH_SECRET: "fictif" });
  assert.equal((await reserveLogin(new Headers({ "x-real-ip": "192.0.2.1" }), "test@example.net")).retryAfter, 42);
  await reserveLogin(new Headers({ "x-real-ip": "192.0.2.2" }), "test@example.net");
  assert.notEqual(keys[0][1], keys[1][1]);
  assert.equal(keys[0][2], keys[1][2]);
  assert.match(keys[0][2], /^[0-9a-f]{64}$/);
});

test("la connexion applique le délai avant Auth et garde une erreur générique", async () => {
  let retryAfter = 80;
  let authCalls = 0;
  let failure;
  const outcomes = [];
  const { login } = loadModule("app/connexion/actions", {}, {
    "next/headers": { headers: async () => new Headers() },
    "next/navigation": { redirect: () => assert.fail("Redirection inattendue") },
    "@/lib/internal/contracts": contracts,
    "@/lib/internal/store": {
      reserveLogin: async () => ({ id, retryAfter }),
      finishLogin: async (...args) => { outcomes.push(args); },
    },
    "@/lib/supabase/server": { createClient: async () => ({ auth: { signInWithPassword: async () => {
      authCalls++;
      return { data: { session: null }, error: { status: 400, code: "invalid_credentials", message: failure } };
    } } }) },
  });
  assert.equal((await login({ status: "idle" }, form())).retryAfter, 80);
  assert.equal(authCalls, 0);
  retryAfter = 0;
  for (const reason of ["Mauvais mot de passe", "Compte inconnu"]) {
    failure = reason;
    assert.equal((await login({ status: "idle" }, form())).status, "invalid");
  }
  assert.deepEqual(outcomes, [[id, true], [id, true]]);
});

test("une connexion réussie libère la réservation et ouvre les demandes", async () => {
  const calls = [];
  const redirect = new Error("Redirection Next.js simulée");
  const { login } = loadModule("app/connexion/actions", {}, {
    "next/headers": { headers: async () => new Headers() },
    "next/navigation": { redirect: (route) => { calls.push(route); throw redirect; } },
    "@/lib/internal/contracts": contracts,
    "@/lib/internal/store": {
      reserveLogin: async () => ({ id, retryAfter: 0 }),
      finishLogin: async (...args) => { calls.push(args); },
      readInternalProfile: async () => active,
    },
    "@/lib/supabase/server": { createClient: async () => ({ auth: { signInWithPassword: async () => ({
      data: { session: {}, user: { id } }, error: null,
    }) } }) },
  });
  await assert.rejects(login({ status: "idle" }, form()), (error) => error === redirect);
  assert.deepEqual(calls, [[id, false], "/interne/demandes"]);
});

test("la déconnexion efface les cookies et revient à la connexion même si Auth est indisponible", async () => {
  const calls = [];
  const redirect = new Error("Redirection Next.js simulée");
  const { logout } = loadModule("app/connexion/actions", {}, {
    "next/headers": {},
    "next/navigation": { redirect: (route) => { calls.push(route); throw redirect; } },
    "@/lib/internal/contracts": contracts,
    "@/lib/internal/store": {},
    "@/lib/supabase/server": {
      createClient: async () => ({ auth: { signOut: async ({ scope }) => { calls.push(scope); throw new Error("Panne"); } } }),
      clearSessionCookies: async () => { calls.push("cookies effacés"); },
    },
  });
  await assert.rejects(logout(), (error) => error === redirect);
  assert.deepEqual(calls, ["local", "cookies effacés", "/connexion"]);
});
