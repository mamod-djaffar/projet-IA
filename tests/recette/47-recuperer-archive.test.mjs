import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { récupérerArchive } from "../../scripts/exploitation/recuperer-archive.mjs";

const preuve = {
  objectKey: "nova/2026-12-17/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.tar",
  versionId: "version-test",
  sha256: "a".repeat(64),
};

async function banc(t) {
  const dossier = await mkdtemp(join(tmpdir(), "nova-reprise-test-"));
  t.after(() => rm(dossier, { recursive: true, force: true }));
  const options = {
    reçu: join(dossier, "recu.json"), destination: join(dossier, "archive.tar"),
    profil: "nova-backup-reader", bucket: "nova-services-test", identité: join(dossier, "cle-fictive"),
  };
  await writeFile(options.reçu, JSON.stringify(preuve));
  return { dossier, options };
}

test("récupère uniquement la version demandée et publie le fichier après contrôle", async (t) => {
  const { dossier, options } = await banc(t);
  const appels = [];
  await récupérerArchive(options, async (outil, args) => {
    appels.push(outil);
    if (outil === "aws") {
      assert.deepEqual(args.slice(8, -1), ["s3api", "get-object", "--bucket", options.bucket,
        "--key", preuve.objectKey, `--version-id=${preuve.versionId}`, "--output", "json"]);
      assert.equal(args[3], options.profil);
      await writeFile(args.at(-1), "archive fictive");
      return { stdout: JSON.stringify({ VersionId: preuve.versionId }) };
    }
    assert.equal(outil, "bash");
    assert.deepEqual(args.slice(-2), [preuve.sha256, options.identité]);
    await assert.rejects(readFile(options.destination), { code: "ENOENT" });
  });
  assert.deepEqual(appels, ["aws", "bash"]);
  assert.equal(await readFile(options.destination, "utf8"), "archive fictive");
  assert.deepEqual((await readdir(dossier)).sort(), ["archive.tar", "recu.json"]);
});

test("une autre version ou un échec d’intégrité ne laisse aucune archive à restaurer", async (t) => {
  const { dossier, options } = await banc(t);
  for (const VersionId of ["autre-version", preuve.versionId]) {
    await assert.rejects(récupérerArchive(options, async (outil, args) => {
      if (outil === "aws") {
        await writeFile(args.at(-1), "archive fictive");
        return { stdout: JSON.stringify({ VersionId }) };
      }
      assert.equal(VersionId, preuve.versionId);
      throw new Error("empreinte fictive invalide");
    }));
    assert.deepEqual(await readdir(dossier), ["recu.json"]);
  }
});

test("refuse un reçu hors périmètre et protège une destination existante", async (t) => {
  const { options } = await banc(t);
  const interdit = () => assert.fail("Appel externe interdit");
  await writeFile(options.destination, "archive précédente");
  await assert.rejects(récupérerArchive(options, interdit), /Destination déjà présente/);
  await writeFile(options.reçu, JSON.stringify({ ...preuve, objectKey: "autre/archive.tar" }));
  await assert.rejects(récupérerArchive(options, interdit), /Reçu incomplet ou invalide/);
  assert.equal(await readFile(options.destination, "utf8"), "archive précédente");
});

test("une autre restauration peut réserver la destination pendant le contrôle", async (t) => {
  const { options } = await banc(t);
  await assert.rejects(récupérerArchive(options, async (outil, args) => {
    if (outil === "aws") {
      await writeFile(args.at(-1), "première archive fictive");
      return { stdout: JSON.stringify({ VersionId: preuve.versionId }) };
    }
    await writeFile(options.destination, "autre archive");
  }), { code: "EEXIST" });
  assert.equal(await readFile(options.destination, "utf8"), "autre archive");
});
