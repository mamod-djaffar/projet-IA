import { randomUUID } from "node:crypto";
import pg from "pg";

const origin = "http://localhost:3000";
const worker = "/api/exploitation/confirmations";
const recipient = process.env.NOVA_EMAIL_TEST_RECIPIENT?.trim();
const secret = process.env.NOVA_CONFIRMATION_WORKER_SECRET;
const referencePattern = /^NS-[A-F0-9]{32}$/;

async function request(path, options = {}) {
  return fetch(origin + path, { ...options, redirect: "error", signal: AbortSignal.timeout(60000) });
}

function json(body, headers = {}) {
  return { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) };
}

// Une demande créée par ce passage est mise en échec avant tout appel à TEM.
async function prepareFailure(reference) {
  const connectionString = process.env.NOVA_CONFIRMATION_DATABASE_URL;
  if (!connectionString) throw new Error("Indiquez la connexion PostgreSQL dédiée à l’envoi.");
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 5000, statement_timeout: 5000 });
  let started = false;
  try {
    await client.connect();
    await client.query("BEGIN");
    started = true;
    const { rows: [attempt] } = await client.query(
      "SELECT attempt_id FROM nova.reserve_confirmation($1, $2)", [recipient, reference],
    );
    if (!attempt) throw new Error("La demande fictive est déjà prise en charge. Consultez son relevé.");
    const { rows: [{ finished }] } = await client.query(
      "SELECT nova.finish_confirmation($1, 'failed', NULL) AS finished", [attempt.attempt_id],
    );
    if (!finished) throw new Error("L’échec simulé n’a pas pu être enregistré.");
    await client.query("COMMIT");
  } catch {
    if (started) await client.query("ROLLBACK").catch(() => undefined);
    throw new Error("L’échec simulé n’a pas pu être confirmé. Consultez la demande fictive avant toute nouvelle action.");
  } finally {
    await client.end().catch(() => undefined);
  }
}

async function executeReference(reference, headers) {
  const execution = await request(worker, {
    method: "POST", headers: { ...headers, "X-Nova-Recette-Reference": reference },
  });
  if (execution.status !== 204) throw new Error(`La tâche d’envoi n’a pas abouti (HTTP ${execution.status}). Vérifiez le relevé de cette référence avant un autre dépôt.`);
}

async function checkAccountLinks() {
  if (process.env.NOVA_AUTH_EMAIL_ENABLED !== "1" || process.env.NOVA_AUTH_SITE_URL !== origin ||
      !process.env.NOVA_AUTH_ADMIN_SECRET_KEY || !/^[a-f0-9]{64}$/i.test(process.env.NOVA_AUTH_LINK_SECRET ?? "") ||
      !process.env.NOVA_INTERNAL_DATABASE_URL) throw new Error("Configuration locale des invitations et de la récupération incomplète.");

  const functions = [
    "nova.reserve_team_invite(text,text,boolean)", "nova.finish_team_invite(text,uuid)",
    "nova.password_recovery_address(text,uuid)", "nova.prepare_team_password(text,uuid)",
    "nova.complete_team_password(text,uuid)",
  ];
  const client = new pg.Client({ connectionString: process.env.NOVA_INTERNAL_DATABASE_URL, connectionTimeoutMillis: 5000, statement_timeout: 5000 });
  let ready;
  try {
    await client.connect();
    const { rows } = await client.query(`SELECT bool_and(coalesce(has_function_privilege(
      current_user, to_regprocedure(signature)::oid, 'EXECUTE'), false)) AS ready
      FROM unnest($1::text[]) AS signatures(signature)`, [functions]);
    ready = rows[0]?.ready;
  } catch {
    throw new Error("Connexion interne indisponible pour le contrôle en lecture seule.");
  } finally {
    await client.end().catch(() => undefined);
  }
  if (!ready) throw new Error("La migration 20261210011800_team_account_links.sql ou ses droits sont absents.");
}

async function run() {
  const [mode, target, ...extra] = process.argv.slice(2);
  if (extra.length || (mode === "--executer-relance" ? !target || !referencePattern.test(target)
    : !!target || (mode !== undefined && mode !== "--verifier" && mode !== "--preparer-relance"))) {
    throw new Error("Utilisez la commande sans option, avec --verifier, --preparer-relance ou --executer-relance suivi de la référence.");
  }
  if (process.env.NOVA_EMAIL_ENABLED !== "1" || process.env.NOVA_EMAIL_MODE !== "recette" ||
      !recipient || !secret || secret.length < 32) {
    throw new Error("Configurez le mode recette, sa boîte contrôlée et le secret du travailleur dans .env.local.");
  }
  const headers = { Authorization: `Bearer ${secret}`, "X-Nova-Recette-Destinataire": recipient };
  const preflight = await request(worker, { method: "HEAD", headers });
  if (preflight.status === 503) throw new Error("Vérifiez la configuration TEM et les droits du compte PostgreSQL de l’envoi après la migration. Aucun dépôt de recette n’a été créé.");
  if (preflight.status !== 204) throw new Error("Le serveur local ne reconnaît pas cette configuration de recette. Vérifiez sa configuration et son redémarrage.");

  if (mode === "--verifier") {
    await checkAccountLinks();
    console.log("Configuration locale et droits SQL des confirmations et des liens de compte vérifiés. Aucun dépôt, compte ou email créé.");
    return;
  }

  if (mode === "--executer-relance") {
    await executeReference(target, headers);
    console.log("File de la référence contrôlée. Vérifiez le résultat dans le détail et dans le relevé TEM.");
    return;
  }

  const settings = await request("/api/demandes/categories");
  if (!settings.ok) throw new Error("Les catégories du dépôt ne sont pas accessibles.");
  const { categories } = await settings.json();
  const category = categories?.[0]?.id;
  if (!category) throw new Error("Une catégorie active est nécessaire pour le dépôt fictif.");

  const key = randomUUID();
  const deposit = await request("/api/demandes", json({
    key,
    values: {
      name: "Visiteur fictif", email: recipient, phone: "0100000000", category,
      subject: "Recette de la confirmation email", description: "Demande fictive Nova Services. Aucun contenu client.",
    },
  }));
  if (!deposit.ok) throw new Error(`Dépôt de recette refusé (HTTP ${deposit.status}).`);
  const { reference } = await deposit.json();
  if (!referencePattern.test(reference)) throw new Error("La référence du dépôt n’a pas pu être confirmée.");
  console.log(`Demande fictive enregistrée : ${reference}`);

  const readState = () => request("/api/demandes/confirmation", json({ reference, key }));
  const before = await readState();
  if (!before.ok) throw new Error(`Le suivi du dépôt est indisponible (HTTP ${before.status}).`);
  if (mode === "--preparer-relance") {
    await prepareFailure(reference);
    const response = await readState();
    if (!response.ok || (await response.json()).state !== "failed") throw new Error("L’écran ne peut pas confirmer l’échec simulé.");
    console.log("Échec simulé sans appel à TEM. Ouvrez cette référence dans le détail administrateur.");
    return;
  }
  await executeReference(reference, headers);
  const confirm = await readState();
  if (!confirm.ok) throw new Error(`Le relevé après exécution est indisponible (HTTP ${confirm.status}).`);
  const { state } = await confirm.json();
  if (state !== "accepted") throw new Error("L’acceptation n’est pas confirmée. Ouvrez le détail de cette référence avant de créer un autre essai.");
  console.log("Acceptation par le prestataire confirmée. Vérifiez la référence et le contact de support dans la boîte de recette.");
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : "La recette email a échoué.");
  process.exitCode = 1;
});
