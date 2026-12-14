import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { loadModule } from "./helpers/load-module.mjs";

const bearer = loadModule("lib/operations/bearer", {});
const secret = "secret-de-surveillance-fictif-uniquement";
const date = new Date();
const receipt = {
  pointAt: new Date(date.getTime() - 3_600_000).toISOString(),
  verifiedAt: new Date(date.getTime() - 1_000).toISOString(),
};

test("La sonde refuse une sauvegarde absente, incohérente, future ou trop ancienne", () => {
  const { backupStatus } = loadModule("lib/operations/status", {}, {
    "server-only": {}, "@/lib/database/pool": {},
  });
  assert.equal(backupStatus(receipt, date.getTime()).état, "ok");
  assert.equal(backupStatus(receipt, date.getTime() + 86_400_000).état, "retard");
  assert.equal(backupStatus(receipt, date.getTime() - 2_000).état, "indisponible");
  assert.equal(backupStatus({ pointAt: receipt.verifiedAt, verifiedAt: receipt.pointAt }, date.getTime()).état, "indisponible");
  assert.equal(backupStatus(null, date.getTime()).état, "indisponible");
});

test("La sonde consulte uniquement l’état agrégé et ne divulgue pas d’erreur technique", async () => {
  const directory = await mkdtemp(join(resolve(tmpdir()), "nova-sonde-"));
  const path = join(directory, "recu.json");
  try {
    await writeFile(path, JSON.stringify(receipt));
    let queries = 0;
    let failure = false;
    let queueState = "ok";
    const status = loadModule("lib/operations/status", { NOVA_MONITOR_BACKUP_RECEIPT: path }, {
      "server-only": {},
      "@/lib/database/pool": { databasePool: (usage) => {
        assert.equal(usage, "operations");
        return { query: async (sql) => {
          assert.equal(sql, "SELECT nova.operational_queue_status() AS file");
          queries++;
          if (failure) throw new Error("credential-test à ne pas exposer");
          return { rows: [{ file: queueState }] };
        } };
      } },
    });
    const config = { NOVA_MONITOR_SECRET: secret };
    const { GET } = loadModule("app/api/exploitation/sante/route", config, {
      "next/server": { connection: async () => undefined },
      "@/lib/operations/bearer": bearer, "@/lib/operations/status": status,
    });
    const request = (authorization) => new Request("http://localhost/api/exploitation/sante", {
      headers: authorization ? { authorization: `Bearer ${authorization}` } : {},
    });
    assert.equal((await GET(request())).status, 404);
    assert.equal((await GET(request(secret + "x"))).status, 404);
    config.NOVA_CONFIRMATION_WORKER_SECRET = secret;
    assert.equal((await GET(request(secret))).status, 404);
    delete config.NOVA_CONFIRMATION_WORKER_SECRET;
    assert.equal(queries, 0);
    const ok = await GET(request(secret));
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get("Cache-Control"), "no-store");
    assert.deepEqual(await ok.json(), { file: "ok", sauvegarde: { état: "ok", point: receipt.pointAt } });
    queueState = "echec";
    const confirmationFailed = await GET(request(secret));
    assert.equal(confirmationFailed.status, 503);
    assert.deepEqual(await confirmationFailed.json(), { file: "echec", sauvegarde: { état: "ok", point: receipt.pointAt } });
    queueState = "ok";
    const failed = new Date(Date.parse(receipt.verifiedAt) + 1).toISOString();
    await writeFile(`${path}.failure`, JSON.stringify({ failedAt: failed }));
    const backupFailed = await GET(request(secret));
    assert.equal(backupFailed.status, 503);
    assert.deepEqual(await backupFailed.json(), { file: "ok", sauvegarde: { état: "echec", point: receipt.pointAt } });
    await writeFile(path, JSON.stringify({ ...receipt, verifiedAt: new Date(Date.parse(failed) + 1).toISOString() }));
    assert.equal((await GET(request(secret))).status, 200);
    failure = true;
    const down = await GET(request(secret));
    assert.equal(down.status, 503);
    assert.doesNotMatch(await down.text(), /credential-test/);
    assert.equal(queries, 5);
  } finally {
    if (dirname(directory) === resolve(tmpdir())) await rm(directory, { recursive: true, force: true });
  }
});
