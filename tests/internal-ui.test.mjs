import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { loadModule } from "./helpers/load-module.mjs";

const require = createRequire(import.meta.url);
function renderPage(path, screen, store) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(`${source}\nexport { ${screen} };`, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  });
  const contracts = loadModule("lib/internal/contracts", {});
  const wrapper = { default: ({ children }) => React.createElement("div", null, children) };
  const modules = {
    "@/lib/deposit/fields": loadModule("lib/deposit/fields", {}),
    "@/lib/internal/contracts": contracts,
    "@/lib/internal/session": {
      requireInternalIdentity: async () => "test-fixture",
      readAsVerifiedIdentity: async (read) => read({}, { role: "collaborator", state: "active" }),
    },
    "@/lib/internal/store": store,
    "@/lib/diagnostics": { diagnostic() {} },
    "../internal-frame": wrapper,
    "../../internal-frame": wrapper,
    "./treatment-form": { default: () => null },
    "./confirmation-history": { default: () => React.createElement("h2", null, "Email de confirmation") },
    "../../admin-actions": { saveManualConfirmation: () => undefined },
    "../../admin-form": { default: ({ label }) => React.createElement("button", null, label) },
  };
  const page = {};
  runInNewContext(outputText, {
    exports: page,
    URLSearchParams,
    require: (id) => Object.hasOwn(modules, id) ? modules[id] : require(id),
  });
  return {
    render: async (params = {}, reference = "NS-FIXTURE-1", props = {}) => renderToStaticMarkup(await page[screen]({
      params: Promise.resolve({ reference }), searchParams: Promise.resolve(params), ...props,
    })),
    loading: () => renderToStaticMarkup(page.default({ searchParams: Promise.resolve({}) }).props.fallback),
  };
}

const renderList = (readRequestsForProfile) => renderPage("../src/app/interne/demandes/page.tsx", "RequestList", { readRequestsForProfile });
const renderDetail = (readRequestDetail) => renderPage("../src/app/interne/demandes/[reference]/page.tsx", "RequestDetail", { readRequestDetail });

function row(index, status = "Nouvelle") {
  return {
    reference: `NS-FIXTURE-${index}`, subject: `Objet ${index}`, name: "Visiteur fictif",
    category: "Informations", status, receivedAt: new Date("2026-12-09T10:00:00Z"),
  };
}

test("La liste affiche ses six champs, le compteur et la navigation de la première page", async () => {
  const view = renderList(async () => ({
    access: "allowed", rows: Array.from({ length: 25 }, (_, i) => row(26 - i)), page: 1, pageCount: 2, total: 26,
  }));
  const markup = await view.render();
  assert.equal((markup.match(/role="cell"/g) || []).length, 150);
  for (const label of ["Objet", "Demandeur", "Catégorie", "Statut", "Référence", "Reçue le"]) {
    assert.ok(markup.includes(label));
  }
  assert.match(markup, /1–25 sur 26/);
  assert.match(markup, /Page 1 sur 2/);
  assert.match(markup, /page=2/);
  assert.match(markup, /2026-12-09T10:00:00.000Z/);
  assert.ok(markup.indexOf(">NS-FIXTURE-26<") < markup.indexOf(">NS-FIXTURE-2<"));
});

test("La vue À traiter reste sélectionnée en pagination", async () => {
  const view = renderList(async (_, profile, page, todo) => {
    assert.equal(profile.state, "active");
    assert.equal(page, 2);
    assert.equal(todo, true);
    return { access: "allowed", rows: [row(2, "En cours")], page: 2, pageCount: 2, total: 26 };
  });
  const markup = await view.render({ vue: "a-traiter", page: "2" });
  assert.match(markup, /Page 2 sur 2/);
  assert.match(markup, /26–26 sur 26/);
  assert.match(markup, /vue=a-traiter"[^>]*>Précédente/);
  assert.match(markup, /\/interne\/demandes\/NS-FIXTURE-2\?vue=a-traiter&amp;page=2/);
  assert.match(markup, />En cours</);
});

test("La vue distingue une liste vide, un échec et le chargement", async () => {
  const empty = renderList(async () => ({ access: "allowed", rows: [], page: 1, pageCount: 1, total: 0 }));
  assert.match(await empty.render(), /Aucune demande reçue/);
  assert.match(await empty.render({ vue: "a-traiter" }), /Aucune demande à traiter/);
  const filtered = await empty.render({ q: "Introuvable", statut: ["Nouvelle", "En cours"], categorie: "informations" });
  assert.match(filtered, /Aucune demande ne correspond aux critères/);
  assert.match(filtered, /value="Introuvable"/);
  assert.match(filtered, /Réinitialiser/);
  const reversed = await empty.render({ du: "2026-10-25", au: "2026-10-24" });
  assert.match(reversed, /La date de début doit précéder ou être égale/);
  assert.equal((reversed.match(/aria-describedby="period-error"/g) || []).length, 2);
  assert.doesNotMatch(reversed, /Aucune demande reçue/);
  const failure = renderList(async () => { throw new Error("Échec simulé"); });
  const markup = await failure.render();
  assert.match(markup, /Impossible de charger les demandes/);
  assert.match(markup, /Réessayer/);
  assert.match(empty.loading(), /Chargement des demandes/);
});

test("Le détail affiche un dépôt en lecture seule et conserve le retour et le texte littéral", async () => {
  const view = renderDetail(async (actor, reference) => {
    assert.equal(actor, "test-fixture");
    assert.equal(reference, "NS-FIXTURE-1");
    const request = { ...row(1), email: "test?suivi@example.com", phone: "0100000000", description: "Première ligne\n<strong>Texte</strong>", version: 2 };
    return { access: "allowed", request, events: [
      { id: "1", kind: "creation", source: "public", status: "Nouvelle", createdAt: request.receivedAt },
      { id: "2", kind: "status_change", source: "internal", previousStatus: "Nouvelle", status: "En cours",
        actor: "agent@example.com", comment: "<strong>Commentaire littéral</strong>", createdAt: request.receivedAt },
    ] };
  });
  const markup = await view.render({ vue: "a-traiter", page: "2" });
  assert.match(markup, /\/interne\/demandes\?vue=a-traiter&amp;page=2/);
  assert.match(markup, /href="mailto:test%3Fsuivi@example\.com"/);
  assert.match(markup, /Première ligne\n&lt;strong&gt;Texte&lt;\/strong&gt;/);
  assert.match(markup, /Création par le dépôt public/);
  assert.match(markup, /agent@example.com · Nouvelle → En cours/);
  assert.match(markup, /&lt;strong&gt;Commentaire littéral&lt;\/strong&gt;/);
  assert.doesNotMatch(markup, /<input|<textarea|<strong>Texte/);
});

test("Le détail distingue la référence absente d’un échec de lecture", async () => {
  assert.match(await renderDetail(async () => ({ access: "allowed", request: null })).render(), /Demande introuvable/);
  assert.match(await renderDetail(async () => { throw new Error("Échec simulé"); }).render(), /Impossible de charger la demande/);
});

test("Le détail affiche le suivi email aux seuls administrateurs", async () => {
  for (const role of ["collaborator", "admin"]) {
    const view = renderDetail(async () => ({
      access: "allowed", role, request: { ...row(1), email: "test@example.com", phone: "", description: "", version: 1 }, events: [],
    }));
    assert.equal((await view.render()).includes("Email de confirmation"), role === "admin");
  }
});

test("Le résumé administrateur suit le dernier relevé sans masquer une nouvelle relance", async () => {
  const acceptedAt = new Date("2026-12-10T10:55:00Z");
  const observedAt = new Date("2026-12-10T13:33:00Z");
  const initial = { id: "1", startedAt: acceptedAt, acceptedAt, state: "accepted", manualActor: null };
  const delivered = { ...initial, observedAt, deliveryState: "delivered", providerAttemptCount: 1 };
  let history;
  const view = renderPage("../src/app/interne/demandes/[reference]/confirmation-history.tsx", "ConfirmationHistory", {
    readConfirmationHistory: async () => history,
  });
  const render = (state, attempts) => {
    history = { access: "allowed", available: true, job: { state }, attempts, alerts: [] };
    return view.render({}, undefined, { userId: "test-fixture", reference: "NS-FIXTURE-1", recipient: "test@example.test" });
  };
  const markup = await render("accepted", [delivered]);
  assert.match(markup, /État de l’envoi : Accepté par le serveur destinataire/);
  assert.match(markup, /Acceptation par le service d’envoi : <time datetime="2026-12-10T10:55:00.000Z"/i);
  assert.match(markup, /Essais techniques déclarés par le prestataire : 1/);
  assert.match(markup, /2026-12-10T13:33:00.000Z/);
  assert.match(markup, /Déclenchements automatiques de Nova Services : 1 sur 3/);
  assert.doesNotMatch(markup, /Relancer la confirmation/);
  assert.match(await render("accepted", [{ ...delivered, deliveryState: "deferred" }]),
    /État de l’envoi : Acheminement en cours/);
  assert.match(await render("accepted", [initial]), /État de l’envoi : Accepté par le service d’envoi/);
  assert.match(await render("queued", [delivered, { ...initial, id: "2", state: "queued", manualActor: "admin" }]),
    /État de l’envoi : Relance en attente d’envoi/);
  assert.match(await render("failed", [{ ...initial, state: "failed" }]), /Relancer la confirmation/);
});
