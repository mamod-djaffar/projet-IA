import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { loadModule } from "./helpers/load-module.mjs";

const fields = loadModule("lib/deposit/fields", {});
const dependencies = { "server-only": {}, "./fields": fields };
const approved = {
  approved: true, controller: "Organisme fictif", controllerContact: "1 rue de la Recette", rightsEmail: "droits@example.test",
  legalBasis: "Base fictive validée pour le test.", recipients: "Équipe fictive.",
  transfers: "Périmètre fictif.", retention: "Durée fictive.", rights: "Droits fictifs.",
};

test("La notice n’expose que les champs publics d’une version complète et approuvée", () => {
  const { approvedPrivacyNotice } = loadModule("lib/deposit/privacy-notice", {}, dependencies);
  const expected = { ...approved };
  delete expected.approved;
  assert.equal(approvedPrivacyNotice({ ...approved, approved: false }), null);
  assert.equal(approvedPrivacyNotice({ ...approved, retention: "  " }), null);
  assert.equal(approvedPrivacyNotice({ ...approved, rightsEmail: "droits@example.test?subject=secret" }), null);
  assert.deepEqual({ ...approvedPrivacyNotice({ ...approved, internalSecret: "privé" }) }, expected);
});

test("Le serveur lit la notice prévue seulement quand un fichier est configuré", async () => {
  const directory = await mkdtemp(join(resolve(tmpdir()), "nova-notice-"));
  const path = join(directory, "notice.json");
  try {
    const config = {};
    const { readPrivacyNotice } = loadModule("lib/deposit/privacy-notice", config, dependencies);
    assert.equal(await readPrivacyNotice(), null);
    config.NOVA_PRIVACY_NOTICE_MODE = "challenge";
    assert.equal(await readPrivacyNotice(), "challenge");
    config.NOVA_PRIVACY_NOTICE_FILE = path;
    await writeFile(path, "\uFEFF" + JSON.stringify(approved));
    assert.equal((await readPrivacyNotice()).controller, "Organisme fictif");
    await writeFile(path, JSON.stringify({ ...approved, approved: false }));
    await assert.rejects(readPrivacyNotice, /sans approbation/);
  } finally {
    if (dirname(directory) === resolve(tmpdir())) await rm(directory, { recursive: true, force: true });
  }
});
