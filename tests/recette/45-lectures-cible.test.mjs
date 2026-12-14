import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { lireSessions, mesurerLectures } from "./45-lectures-cible.mjs";
import { résumerMesures } from "./45-mesures.mjs";

const url = new URL("https://recette.example.test");
const référence = "NS-" + "0".repeat(32);
const enc = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
const maintenant = Math.floor(Date.now() / 1000);

function état(index, exp = maintenant + 3600, domain = url.hostname) {
  const jeton = `e30.${enc({ sub: `compte-fictif-${index}`, exp })}.fictif`;
  const valeur = `base64-${enc({ access_token: jeton })}`;
  return { cookies: [
    { domain, secure: true, httpOnly: true, path: "/", name: "nova-session.0", value: valeur.slice(0, 40) },
    { domain, secure: true, httpOnly: true, path: "/", name: "nova-session.1", value: valeur.slice(40) },
    { domain, name: "autre-cookie", value: "valeur-fictive" },
  ], origins: [{ origin: "https://autre.example.test", localStorage: [] }] };
}

test("Le banc refuse les sessions réutilisées, expirées ou attachées à un autre hôte", async () => {
  const états = Array.from({ length: 20 }, (_, i) => état(i));
  const sessions = await lireSessions(états, url);
  assert.equal(sessions.length, 20);
  assert.ok(sessions.every(({ cookies, origins }) => cookies.length === 2 && origins.length === 0));
  for (const dernière of [état(0), état(19, maintenant - 60), état(19, maintenant + 3600, "autre.example.test")]) {
    await assert.rejects(lireSessions([...états.slice(0, 19), dernière], url), /^Error: Session 20 absente/);
  }
});

test("Les trois lectures produisent chacune 100 mesures dans 20 sessions concurrentes", async () => {
  let simultanées = 0;
  let maximum = 0;
  function page() {
    let adresse;
    let opérations = 0;
    const visible = { locator: () => visible, first: () => visible, getByRole: () => visible, waitFor: async () => {} };
    return { async goto(href) {
      adresse = href;
      opérations++;
      simultanées++;
      maximum = Math.max(maximum, simultanées);
      await setImmediate();
      simultanées--;
      return { status: () => opérations === 3 ? 503 : 200 };
    }, url: () => adresse, getByRole: () => visible };
  }
  const résultats = await mesurerLectures(Array.from({ length: 20 }, page), url, référence);
  assert.equal(maximum, 20);
  assert.deepEqual(Object.keys(résultats), ["liste", "recherche", "détail"]);
  assert.ok(Object.values(résultats).every(({ opérations, mesures }) => opérations === 100 && mesures.length === 100));
  assert.equal(résultats.liste.réussies, 80);
  assert.equal(résultats.liste.p95Ms, null);
});

test("Le 95e centile compte toutes les opérations et la cible de deux secondes est stricte", () => {
  const mesures = résumerMesures([...Array(94).fill(100), 2000, ...Array(5).fill("délai dépassé")], 2000);
  assert.equal(mesures.p95Ms, 2000);
  assert.equal(mesures.sousLaCible, 94);
  assert.equal(mesures.échecs["délai dépassé"], 5);
});
