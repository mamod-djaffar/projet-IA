import assert from "node:assert/strict";
import { test } from "node:test";
import { loadModule } from "./helpers/load-module.mjs";

const configuration = {
  NOVA_AUTH_EMAIL_ENABLED: "1",
  NOVA_AUTH_SITE_URL: "https://recette.example.com",
  NOVA_AUTH_LINK_SECRET: "ab".repeat(32),
  NOVA_AUTH_ADMIN_SECRET_KEY: "cle-admin-fictive",
};

function accountService(auth = {}, query = async () => ({ rows: [] }), env = configuration) {
  return loadModule("lib/internal/account-links", env, {
    "server-only": {},
    "@supabase/supabase-js": { createClient: () => ({ auth }) },
    "@/lib/supabase/config": { getSupabaseServerConfig: () => ({ url: "http://auth.local", key: "publique" }) },
    "./store": { asInternalUser: (_id, _mode, operation) => operation({ query }) },
  });
}

test("La session de lien expire et son cookie ne révèle pas les jetons ni le parcours", () => {
  const service = accountService();
  const open = { access: "access-test", refresh: "refresh-test", flow: "invite", expires: Date.now() + 10_000 };
  const cookie = service.protectLinkSession(open);
  assert.notEqual(cookie, service.protectLinkSession(open));
  assert.doesNotMatch(Buffer.from(cookie, "base64url").toString("utf8"), /access-test|refresh-test|invite/);
  assert.deepEqual({ ...service.readLinkSession(cookie) }, open);
  assert.equal(service.readLinkSession((cookie[0] === "a" ? "b" : "a") + cookie.slice(1)), null);
  assert.equal(service.readLinkSession(service.protectLinkSession({ ...open, expires: 0 })), null);
  const anotherSite = accountService({}, undefined, { ...configuration, NOVA_AUTH_LINK_SECRET: "cd".repeat(32) });
  assert.equal(anotherSite.readLinkSession(cookie), null);
});

test("Une invitation refusée ne contacte pas Auth et une réponse perdue conserve la tentative", async () => {
  let reservation = { result: "duplicate" };
  let sent = 0;
  let finished = 0;
  const service = accountService({
    admin: { inviteUserByEmail: async (email, { data, redirectTo }) => {
      sent++;
      assert.equal(email, "invitation@example.com");
      assert.equal(data.nova_invitation, "marque-locale");
      assert.equal(redirectTo, "https://recette.example.com/connexion/mot-de-passe");
      return { error: new Error("pas de réponse") };
    } },
  }, async (sql, args) => {
    if (sql.includes("reserve_team_invite")) return { rows: [reservation] };
    assert.equal(args[1], "commande");
    finished++;
    return { rows: [{ stored: true }] };
  });
  assert.equal(await service.inviteTeamMember("admin", "invitation@example.com", "collaborator", false), "duplicate");
  assert.equal(sent, 0);
  reservation = { result: "reserved", marker: "marque-locale", command: "commande", confirmed: false };
  assert.equal(await service.inviteTeamMember("admin", "invitation@example.com", "collaborator", true), "email-unavailable");
  assert.equal(sent, 1);
  assert.equal(finished, 1);
});

test("Le formulaire de récupération répond de la même façon aux adresses reçues", async () => {
  const after = [];
  const deliveries = [];
  const actions = loadModule("app/connexion/account-actions", {}, {
    "next/headers": { headers: async () => new Headers() },
    "next/navigation": {},
    "next/server": { after: (task) => after.push(task) },
    "@/lib/deposit/fields": { isEmail: () => true },
    "@/lib/internal/account-links": {
      areAccountEmailsEnabled: () => true,
      sendPasswordRecovery: async (_user, email) => {
        deliveries.push(email);
        return email === "connu@example.com";
      },
    },
    "@/lib/internal/store": { reserveLogin: async () => ({ id: "local" }), finishLogin: async () => undefined },
  });
  for (const address of ["connu@example.com", "absent@example.com"]) {
    const form = new FormData();
    form.set("email", address);
    assert.equal(await actions.requestPasswordLink("", form), "requested");
  }
  assert.equal(deliveries.length, 0);
  for (const task of after) await task();
  assert.deepEqual(deliveries, ["connu@example.com", "absent@example.com"]);
});
