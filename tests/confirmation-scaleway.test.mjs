import assert from "node:assert/strict";
import { test } from "node:test";
import { loadModule } from "./helpers/load-module.mjs";

const worker = loadModule("lib/confirmation/worker", {});
const fields = loadModule("lib/deposit/fields", {});
const bearer = loadModule("lib/operations/bearer", {});
const { createScalewayTransport } = loadModule("lib/confirmation/scaleway", {}, {
  "@/lib/deposit/fields": fields, "./worker": worker,
});
const config = { token: "fictif", project: "a0ab12dc-bbae-4eb6-8abb-f01c350c12ff", sender: "nova@example.com" };
const id = "b612005e-2c2d-49cc-a4ad-d899c64ecabe";
const second = "14e0806d-5494-4a56-ae99-fd3e2ddcb461";
const job = { reference: "NS-FICTIVE", recipient: "test@example.com", startedAt: new Date("2026-12-10T09:00:00Z"), providerId: null, linkedIds: [] };
const subject = worker.confirmationSubject(job.reference);
const email = {
  id, status: "sending", try_count: 7, flags: ["soft_bounce"], updated_at: "2026-12-10T09:01:00Z",
  created_at: "2026-12-10T09:00:30Z", project_id: config.project, mail_from: config.sender, mail_rcpt: job.recipient, subject,
};

test("Scaleway reçoit un seul appel de création, avec le message minimal", async () => {
  let requests = 0;
  const transport = createScalewayTransport(config, async (url, options) => {
    requests++;
    assert.match(url, /regions\/fr-par\/emails$/);
    assert.equal(options.method, "POST");
    const payload = JSON.parse(options.body);
    assert.deepEqual(payload.to, [{ email: job.recipient }]);
    assert.equal(payload.text, "Contenu minimal");
    assert.equal(payload.subject, subject);
    return Response.json({ emails: [email] });
  });
  const outcome = await transport.dispatch({ to: job.recipient, subject, text: "Contenu minimal" }, new Date(Date.now() + 60000));
  assert.equal(outcome.status, "accepted");
  assert.equal(outcome.providerId, id);
  assert.equal(requests, 1);
});

test("Un retour Scaleway temporaire reste en cours malgré plus de trois reprises techniques", async () => {
  let snapshot = email;
  const transport = createScalewayTransport(config, async (url) => {
    assert.match(url, new RegExp("/" + id + "$"));
    return Response.json(snapshot);
  });
  assert.equal((await transport.check({ ...job, providerId: id })).report.state, "deferred");
  assert.equal((await transport.check({ ...job, providerId: id })).report.count, 7);
  snapshot = { ...email, status: "failed" };
  assert.equal((await transport.check({ ...job, providerId: id })).report.state, "retryable");
  snapshot = { ...email, status: "failed", flags: ["hard_bounce", "soft_bounce"] };
  assert.equal((await transport.check({ ...job, providerId: id })).report.state, "failed");
});

test("Le rapprochement n’adopte qu’un résultat unique et écarte les identifiants déjà attribués", async () => {
  let candidates = [email, { ...email, id: second }];
  let total = 2;
  const transport = createScalewayTransport(config, async (url) => {
    const search = new URL(url).searchParams;
    assert.equal(search.get("mail_rcpt"), job.recipient);
    assert.equal(search.get("subject"), subject);
    return Response.json({ emails: candidates, total_count: total });
  });
  assert.equal(await transport.check(job), null);
  assert.equal((await transport.check({ ...job, linkedIds: [id] })).providerId, second);
  candidates = [];
  total = 1;
  assert.equal(await transport.check(job), null);
});

test("La tâche refuse les appels non autorisés et borne la recette à une adresse", async () => {
  const secret = "secret-de-recette-uniquement".repeat(2);
  const env = {
    NOVA_EMAIL_ENABLED: "0", NOVA_EMAIL_MODE: "recette", NOVA_CONFIRMATION_WORKER_SECRET: secret,
  };
  const called = [];
  const refreshed = [];
  let databaseReady = false;
  let databaseCalls = 0;
  let databaseFailures = 0;
  let databaseError = "information privée à filtrer";
  let transportInvalid = false;
  const { POST, HEAD, PATCH } = loadModule("app/api/exploitation/confirmations/route", env, {
    "@/lib/operations/bearer": bearer,
    "@/lib/confirmation/run": {
      confirmationDatabaseReady: async () => {
        databaseCalls++;
        if (databaseFailures > 0) {
          databaseFailures--;
          throw new Error(databaseError);
        }
        return databaseReady;
      },
      runConfirmationWorker: async (_transport, recipient, reference) => { called.push([recipient, reference]); },
      refreshConfirmedDelivery: async (_transport, recipient, reference) => { refreshed.push([recipient, reference]); return 1; },
    },
    "@/lib/confirmation/scaleway": { createScalewayTransport: () => {
      if (transportInvalid) throw new Error("information privée à filtrer");
      return {};
    } },
    "@/lib/deposit/fields": fields,
  });
  const call = (authorization) => POST(new Request("http://localhost/api/exploitation/confirmations", {
    method: "POST", headers: authorization ? { authorization } : {},
  }));
  assert.equal((await call("Bearer " + secret)).status, 404);
  env.NOVA_EMAIL_ENABLED = "1";
  assert.equal((await call()).status, 404);
  assert.equal((await call("Bearer " + secret + "0")).status, 404);
  assert.equal((await call("Bearer " + secret)).status, 503);
  env.NOVA_EMAIL_TEST_RECIPIENT = job.recipient;
  assert.equal((await call("Bearer " + secret)).status, 204);
  assert.deepEqual(called, [[job.recipient, null]]);

  const preflight = new Request("http://localhost/api/exploitation/confirmations", {
    method: "HEAD", headers: { authorization: "Bearer " + secret, "x-nova-recette-destinataire": job.recipient },
  });
  const reason = "X-Nova-Controle-Recette";
  const missingRights = await HEAD(preflight);
  assert.equal(missingRights.status, 503);
  assert.equal(missingRights.headers.get(reason), "droits-sql");
  assert.equal(databaseCalls, 1);
  transportInvalid = true;
  const badConfig = await HEAD(preflight);
  assert.equal(badConfig.headers.get(reason), "configuration-tem");
  assert.equal(await badConfig.text(), "");
  assert.equal(databaseCalls, 1);
  transportInvalid = false;
  databaseReady = true;
  databaseFailures = 1;
  const recovered = await HEAD(preflight);
  assert.equal(recovered.status, 204);
  assert.equal(recovered.headers.get(reason), null);
  assert.equal(databaseCalls, 3);
  databaseFailures = 2;
  const unavailable = await HEAD(preflight);
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.headers.get(reason), "connexion-sql");
  assert.equal(await unavailable.text(), "");
  assert.equal(databaseCalls, 5);
  databaseError = "Connection terminated due to connection timeout";
  databaseFailures = 2;
  const timeout = await HEAD(preflight);
  assert.equal(timeout.headers.get(reason), "delai-connexion-sql");
  assert.equal(databaseCalls, 7);
  assert.deepEqual(called, [[job.recipient, null]]);
  assert.equal((await POST(new Request(preflight, { method: "POST" }))).status, 404);
  const reference = "NS-" + "A".repeat(32);
  const headers = new Headers(preflight.headers);
  headers.set("x-nova-recette-reference", reference);
  assert.equal((await PATCH(new Request(preflight, { method: "PATCH" }))).status, 404);
  assert.equal((await PATCH(new Request(preflight, { method: "PATCH", headers: { "x-nova-recette-reference": reference } }))).status, 404);
  const refresh = () => PATCH(new Request(preflight, { method: "PATCH", headers }));
  const refreshedResponse = await refresh();
  assert.equal(refreshedResponse.status, 200);
  assert.deepEqual(await refreshedResponse.json(), { updated: 1 });
  assert.deepEqual(refreshed, [[job.recipient, reference]]);
  assert.deepEqual(called, [[job.recipient, null]]);
  assert.equal((await POST(new Request(preflight, { method: "POST", headers }))).status, 204);
  env.NOVA_EMAIL_MODE = "production";
  const denied = await HEAD(preflight);
  assert.equal(denied.status, 404);
  assert.equal(denied.headers.get(reason), null);
  assert.equal(databaseCalls, 7);
  const testCall = new Request(preflight, { method: "POST" });
  assert.equal((await POST(testCall)).status, 404);
  assert.equal((await refresh()).status, 404);
  assert.deepEqual(refreshed, [[job.recipient, reference]]);
  assert.deepEqual(called, [[job.recipient, null], [job.recipient, reference]]);
});
