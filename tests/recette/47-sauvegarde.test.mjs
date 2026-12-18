import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const script = fileURLToPath(new URL("../../scripts/exploitation/sauvegarde.bash", import.meta.url));
const verifier = fileURLToPath(new URL("../../scripts/exploitation/verifier-archive.bash", import.meta.url));
const ageDirectory = process.env.NOVA_RECETTE_AGE_BIN;
const mocks = {
  date: `if [[ "$*" != "-u +%F" ]]; then exec /usr/bin/date "$@"; fi
case "$NOVA_FAKE_SCENARIO" in
  apres-echeance) printf '2027-02-11\\n' ;;
  franchissement)
    if [[ -e "$NOVA_FAKE_SIZE.horloge" ]]; then printf '2027-02-11\\n'
    else touch "$NOVA_FAKE_SIZE.horloge"; printf '2027-02-10\\n'; fi ;;
  *) printf '2027-02-10\\n' ;;
esac`,
  flock: '[[ "$NOVA_FAKE_SCENARIO" != verrou ]]',
  psql: 'if [[ "$NOVA_FAKE_SCENARIO" == couverture ]]; then printf "auth|3|1|0|0\\nnova|12|0|0|0\\n"; else printf "auth|3|0|0|0\\nnova|12|0|0|0\\n"; fi',
  pg_dump: '[[ "$NOVA_FAKE_SCENARIO" != export ]] || exit 1\nprintf "base fictive"',
  pg_dumpall: 'printf "roles fictifs"',
  pg_restore: '[[ "$*" == --list ]] && [[ "$(cat)" == "base fictive" ]]',
  age: 'cat >/dev/null\nprintf "archive-age-fictive" > "$4"',
  aws: 'exec node "$NOVA_FAKE_AWS" "$@"',
};

test(ageDirectory ? "La sauvegarde chiffre réellement les deux exports et exige la bonne clé" :
  "La sauvegarde n’actualise la preuve qu’après un dépôt vérifié et protégé", async () => {
  const tmp = await mkdtemp(join(resolve(tmpdir()), "nova-sauvegarde-"));
  const bin = join(tmp, "bin");
  const fakeAws = join(tmp, "aws.cjs");
  const receiptPath = join(tmp, "recu.json");
  const payload = join(tmp, "archive.len");
  const archive = join(tmp, "capture.tar");
  const bash = process.env.NOVA_RECETTE_BASH || "bash";
  try {
    await mkdir(bin);
    for (const [command, body] of Object.entries(mocks)) {
      if (ageDirectory && command === "age") continue;
      await writeFile(join(bin, command), `#!/usr/bin/env bash\nset -e\n${body}\n`, { mode: 0o700 });
    }
    await writeFile(fakeAws, `
      const fs=require("node:fs");
      const { createHash } = require("node:crypto");
      const args=process.argv.slice(2);
      if (["apres-echeance", "franchissement"].includes(process.env.NOVA_FAKE_SCENARIO)) process.exit(11);
      if (args[args.indexOf("--endpoint-url")+1] !== "https://s3.fr-par.scw.cloud") process.exit(2);
      if (args.includes("put-object")) {
        if (process.env.NOVA_FAKE_SCENARIO === "interruption") {
          process.kill(process.ppid, "SIGTERM");
          process.exit(0);
        }
        if (process.env.NOVA_FAKE_SCENARIO === "stockage") {
          console.error("An error occurred (AccessDenied) when calling the PutObject operation: détail privé fictif");
          process.exit(254);
        }
        const path=args[args.indexOf("--body")+1];
        const bytes = fs.readFileSync(path);
        const md5 = createHash("md5").update(bytes).digest("base64");
        if (process.env.AWS_REQUEST_CHECKSUM_CALCULATION !== "when_required") process.exit(8);
        if (args[args.indexOf("--content-md5")+1] !== md5 || bytes.includes("base fictive")) process.exit(3);
        fs.writeFileSync(process.env.NOVA_FAKE_SIZE, String(bytes.length));
        if (process.env.NOVA_RECETTE_AGE_BIN) fs.copyFileSync(path, process.env.NOVA_FAKE_ARCHIVE);
        console.log(JSON.stringify({ VersionId:"version-fictive" }));
      } else if (args.includes("head-object")) {
        if (process.env.NOVA_FAKE_SCENARIO === "lecture") {
          console.error("An error occurred (403) when calling the HeadObject operation: détail privé fictif");
          process.exit(254);
        }
        if (process.env.AWS_REQUEST_CHECKSUM_CALCULATION !== "when_supported") process.exit(9);
        if (args[args.indexOf("--version-id")+1] !== "version-fictive") process.exit(4);
        const at=new Date();
        fs.writeFileSync(process.env.NOVA_FAKE_SIZE + ".date", at.toISOString());
        console.log(JSON.stringify({ ContentLength:Number(fs.readFileSync(process.env.NOVA_FAKE_SIZE,"utf8")),
          LastModified:at.toISOString(),
          VersionId:process.env.NOVA_FAKE_SCENARIO==="version" ? "autre-version" : "version-fictive" }));
      } else if (args.includes("get-object-retention")) {
        if (args[args.indexOf("--version-id")+1] !== "version-fictive") process.exit(10);
        const at = Date.parse(fs.readFileSync(process.env.NOVA_FAKE_SIZE + ".date","utf8"));
        console.log(JSON.stringify({ Retention: {
          Mode:process.env.NOVA_FAKE_SCENARIO==="protection" ? "GOVERNANCE" : "COMPLIANCE",
          RetainUntilDate:new Date(at+30*86400000).toISOString(),
        } }));
      } else process.exit(3);
    `);
    const executable = (name) => join(ageDirectory, process.platform === "win32" ? `${name}.exe` : name);
    const ageCommand = (name, args) => spawnSync(executable(name), args, { encoding: "utf8", windowsHide: true });
    const key = join(tmp, "recette.agekey");
    const wrongKey = join(tmp, "autre.agekey");
    let recipient = "fictif";
    if (ageDirectory) {
      for (const identity of [key, wrongKey]) {
        assert.equal(ageCommand("age-keygen", ["-o", identity]).status, 0, "Création de la clé de recette");
      }
      const derived = ageCommand("age-keygen", ["-y", key]);
      assert.equal(derived.status, 0);
      recipient = derived.stdout.trim();
      assert.match(recipient, /^age1[0-9a-z]+$/);
    }
    const run = (scenario, command = script, args = []) => spawnSync(bash, [
      "-c", `
        if command -v cygpath >/dev/null; then
          NOVA_FIXTURE_BIN="$(cygpath -u "$NOVA_FIXTURE_BIN")"
          if [[ -n "$NOVA_RECETTE_AGE_BIN" ]]; then NOVA_RECETTE_AGE_BIN="$(cygpath -u "$NOVA_RECETTE_AGE_BIN")"; fi
        fi
        if [[ -n "$NOVA_RECETTE_AGE_BIN" ]]; then PATH="$NOVA_RECETTE_AGE_BIN:$PATH"; fi
        export PATH="$NOVA_FIXTURE_BIN:$PATH"
        bash "$@"`,
      "_", command, ...args,
    ], {
      encoding: "utf8", windowsHide: true, timeout: 20_000,
      env: {
        ...process.env, NOVA_FIXTURE_BIN: bin, NOVA_FAKE_AWS: fakeAws, NOVA_FAKE_SIZE: payload, NOVA_FAKE_ARCHIVE: archive,
        NOVA_FAKE_SCENARIO: scenario, PGSERVICE: "nova-fictif", NOVA_BACKUP_AGE_RECIPIENT: recipient,
        NOVA_BACKUP_BUCKET: "fictif", NOVA_MONITOR_BACKUP_RECEIPT: receiptPath,
        NOVA_BACKUP_LAST_DAY_UTC: "2027-02-10",
        AWS_REQUEST_CHECKSUM_CALCULATION: "when_supported",
      },
    });
    const success = run("ok");
    assert.equal(success.status, 0, success.error?.message ?? success.stderr);
    assert.match(success.stdout, /"event":"sauvegarde.ok"/);
    const priorReceipt = await readFile(receiptPath, "utf8");
    for (const scenario of ["apres-echeance", "franchissement"]) {
      const arrêté = run(scenario);
      assert.equal(arrêté.status, 0, arrêté.stderr);
      assert.match(arrêté.stdout, /"event":"sauvegarde.hors_periode"/);
      assert.equal(await readFile(receiptPath, "utf8"), priorReceipt);
    }
    const evidence = JSON.parse(priorReceipt);
    assert.match(evidence.objectKey, /^nova\/\d{4}-\d{2}-\d{2}\/[a-f0-9-]+\.tar$/);
    assert.equal(evidence.versionId, "version-fictive");
    assert.match(evidence.sha256, /^[a-f0-9]{64}$/);
    assert.ok(Date.parse(evidence.verifiedAt) >= Date.parse(evidence.pointAt));
    if (ageDirectory) {
      assert.equal(createHash("sha256").update(await readFile(archive)).digest("hex"), evidence.sha256);
      const members = [["base.dump.age", "base fictive"], ["roles.sql.age", "roles fictifs"]];
      const extract = spawnSync("tar", ["-xf", archive, "-C", tmp, "--", ...members.map(([name]) => name)]);
      assert.equal(extract.status, 0, extract.error?.message ?? extract.stderr?.toString());
      for (const [name, expected] of members) {
        const path = join(tmp, name);
        assert.ok(!(await readFile(path)).includes(expected));
        const wrong = ageCommand("age", ["-d", "-i", wrongKey, path]);
        assert.equal(wrong.status, 1);
        assert.equal(wrong.stdout, "");
        const recovered = ageCommand("age", ["-d", "-i", key, path]);
        assert.equal(recovered.status, 0);
        assert.equal(recovered.stdout, expected);
      }
      const verified = run("ok", verifier, [archive, evidence.sha256, key]);
      assert.equal(verified.status, 0, verified.stderr);
      assert.match(verified.stdout, /^Archive vérifiée\./);

      const wrongHash = run("ok", verifier, [archive, "0".repeat(64), key]);
      assert.equal(wrongHash.status, 1);
      assert.match(wrongHash.stderr, /empreinte/);
      const wrongIdentity = run("ok", verifier, [archive, evidence.sha256, wrongKey]);
      assert.equal(wrongIdentity.status, 1);
      assert.match(wrongIdentity.stderr, /rôles/);

      const partial = join(tmp, "incomplete.tar");
      assert.equal(spawnSync("tar", ["-cf", partial, "-C", tmp, "--", "base.dump.age"]).status, 0);
      const partialHash = createHash("sha256").update(await readFile(partial)).digest("hex");
      const wrongMembers = run("ok", verifier, [partial, partialHash, key]);
      assert.equal(wrongMembers.status, 1);
      assert.match(wrongMembers.stderr, /inventaire/);
      return;
    }
    const incompleteCoverage = run("couverture");
    assert.notEqual(incompleteCoverage.status, 0);
    assert.match(incompleteCoverage.stderr, /"phase":"precontrole"/);
    assert.equal(await readFile(receiptPath, "utf8"), priorReceipt);
    assert.ok(Date.parse(JSON.parse(await readFile(`${receiptPath}.failure`, "utf8")).failedAt) >= Date.parse(evidence.verifiedAt));
    const failures = ["export", "stockage", "lecture", "protection", "version"];
    if (process.platform !== "win32") failures.push("interruption");
    for (const scenario of failures) {
      const failed = run(scenario);
      assert.ok(Number.isInteger(failed.status) && failed.status !== 0, failed.error?.message ?? failed.stderr);
      assert.match(failed.stderr, /"event":"sauvegarde.echec"/);
      if (scenario === "interruption") assert.equal(failed.status, 143);
      if (scenario === "stockage" || scenario === "lecture") {
        const [operation, reason] = scenario === "stockage" ? ["put-object", "AccessDenied"] : ["head-object", "403"];
        assert.equal(failed.status, 254);
        const entry = JSON.parse(failed.stderr.trim());
        assert.deepEqual([entry.operation, entry.reason], [operation, reason]);
        assert.doesNotMatch(failed.stderr, /détail privé fictif/);
      }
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
