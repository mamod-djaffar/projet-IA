import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const script = fileURLToPath(new URL("../../scripts/exploitation/sauvegarde.bash", import.meta.url));
const mocks = {
  flock: '[[ "$NOVA_FAKE_SCENARIO" != verrou ]]',
  pg_dump: '[[ "$NOVA_FAKE_SCENARIO" != export ]] || exit 1\nprintf "base fictive"',
  pg_dumpall: 'printf "roles fictifs"',
  age: 'cat >/dev/null\nprintf "archive-age-fictive" > "$4"',
  aws: 'exec node "$NOVA_FAKE_AWS" "$@"',
};

test("La sauvegarde n’actualise la preuve qu’après un dépôt vérifié et protégé", async () => {
  const tmp = await mkdtemp(join(resolve(tmpdir()), "nova-sauvegarde-"));
  const bin = join(tmp, "bin");
  const fakeAws = join(tmp, "aws.cjs");
  const receiptPath = join(tmp, "recu.json");
  const payload = join(tmp, "archive.len");
  const bash = process.env.NOVA_RECETTE_BASH || "bash";
  try {
    await mkdir(bin);
    for (const [command, body] of Object.entries(mocks)) {
      await writeFile(join(bin, command), `#!/usr/bin/env bash\nset -e\n${body}\n`, { mode: 0o700 });
    }
    await writeFile(fakeAws, `
      const fs=require("node:fs");
      const args=process.argv.slice(2);
      if (args[args.indexOf("--endpoint-url")+1] !== "https://s3.fr-par.scw.cloud") process.exit(2);
      if (args.includes("put-object")) {
        if (process.env.NOVA_FAKE_SCENARIO === "stockage") process.exit(7);
        const path=args[args.indexOf("--body")+1];
        if (fs.readFileSync(path).includes("base fictive")) process.exit(3);
        fs.writeFileSync(process.env.NOVA_FAKE_SIZE, String(fs.statSync(path).size));
        console.log(JSON.stringify({ VersionId:"version-fictive" }));
      } else if (args.includes("head-object")) {
        if (args[args.indexOf("--version-id")+1] !== "version-fictive") process.exit(4);
        const at=new Date();
        console.log(JSON.stringify({ ContentLength:Number(fs.readFileSync(process.env.NOVA_FAKE_SIZE,"utf8")),
          LastModified:at.toISOString(), ObjectLockMode:process.env.NOVA_FAKE_SCENARIO==="protection" ? "GOVERNANCE" : "COMPLIANCE",
          VersionId:process.env.NOVA_FAKE_SCENARIO==="version" ? "autre-version" : "version-fictive",
          ObjectLockRetainUntilDate:new Date(at.getTime()+30*86400000).toISOString() }));
      } else process.exit(3);
    `);
    const run = (scenario) => spawnSync(bash, [
      "-c", 'if command -v cygpath >/dev/null; then NOVA_FIXTURE_BIN="$(cygpath -u "$NOVA_FIXTURE_BIN")"; fi; export PATH="$NOVA_FIXTURE_BIN:$PATH"; bash "$1"',
      "_", script,
    ], {
      encoding: "utf8", windowsHide: true, timeout: 20_000,
      env: {
        ...process.env, NOVA_FIXTURE_BIN: bin, NOVA_FAKE_AWS: fakeAws, NOVA_FAKE_SIZE: payload,
        NOVA_FAKE_SCENARIO: scenario, PGSERVICE: "nova-fictif", NOVA_BACKUP_AGE_RECIPIENT: "fictif",
        NOVA_BACKUP_BUCKET: "fictif", NOVA_MONITOR_BACKUP_RECEIPT: receiptPath,
      },
    });
    const success = run("ok");
    assert.equal(success.status, 0, success.error?.message ?? success.stderr);
    assert.match(success.stdout, /"event":"sauvegarde.ok"/);
    const priorReceipt = await readFile(receiptPath, "utf8");
    const evidence = JSON.parse(priorReceipt);
    assert.match(evidence.objectKey, /^nova\/\d{4}-\d{2}-\d{2}\/[a-f0-9-]+\.tar$/);
    assert.equal(evidence.versionId, "version-fictive");
    assert.match(evidence.sha256, /^[a-f0-9]{64}$/);
    assert.ok(Date.parse(evidence.verifiedAt) >= Date.parse(evidence.pointAt));
    for (const scenario of ["export", "stockage", "protection", "version"]) {
      const failed = run(scenario);
      assert.ok(Number.isInteger(failed.status) && failed.status !== 0, failed.error?.message ?? failed.stderr);
      assert.match(failed.stderr, /"event":"sauvegarde.echec"/);
      assert.equal(await readFile(receiptPath, "utf8"), priorReceipt);
      const marker = JSON.parse(await readFile(`${receiptPath}.failure`, "utf8"));
      assert.ok(Date.parse(marker.failedAt) >= Date.parse(evidence.verifiedAt));
    }
    const lastFailure = await readFile(`${receiptPath}.failure`, "utf8");
    assert.notEqual(run("verrou").status, 0);
    assert.equal(await readFile(`${receiptPath}.failure`, "utf8"), lastFailure);
    const recovery = run("ok");
    assert.equal(recovery.status, 0, recovery.error?.message ?? recovery.stderr);
    const latest = JSON.parse(await readFile(receiptPath, "utf8"));
    assert.ok(Date.parse(latest.verifiedAt) > Date.parse(JSON.parse(lastFailure).failedAt));
  } finally {
    if (dirname(tmp) === resolve(tmpdir())) await rm(tmp, { recursive: true, force: true });
  }
});
