import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { lireSessions, mesurerLectures, scénarioLectures } from "./45-lectures-cible.mjs";
import { résumerMesures } from "./45-mesures.mjs";

const url = new URL("https://recette.example.test");
const référence = "NS-" + "0".repeat(32);
const enc = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
const maintenant = Math.floor(Date.now() / 1000);

test("La remise utilise le petit échantillon et la capacité s’active explicitement", () => {
  assert.deepEqual(scénarioLectures(), { nom: "challenge", sessions: 2 });
  assert.deepEqual(scénarioLectures("--challenge"), scénarioLectures());
  assert.deepEqual(scénarioLectures("--capacite"), { nom: "capacité", sessions: 20 });
  assert.throws(() => scénarioLectures("--inconnue"), /Option inconnue/);
});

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
  const { sessions: nombre } = scénarioLectures("--capacite");
  const sessions = await lireSessions(états, url, nombre);
  assert.equal(sessions.length, 20);
  assert.ok(sessions.every(({ cookies, origins }) => cookies.length === 2 && origins.length === 0));
  for (const dernière of [état(0), état(19, maintenant - 60), état(19, maintenant + 3600, "autre.example.test")]) {
    await assert.rejects(lireSessions([...états.slice(0, 19), dernière], url, nombre), /^Error: Session 20 absente/);
  }
});

test("Le challenge accepte deux sessions fictives distinctes avec les mêmes contrôles", async () => {
  assert.equal((await lireSessions([état(0), état(1)], url, 2)).length, 2);
  await assert.rejects(lireSessions([état(0), état(0)], url, 2), /Session 2 absente/);
  await assert.rejects(lireSessions([état(0)], url, 2), /exactement 2/);
});

test("Chaque mode mesure séparément les trois lectures avec le nombre de sessions retenu", async () => {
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
  for (const [option, attendues] of [[undefined, 10], ["--capacite", 100]]) {
    maximum = 0;
    const { sessions } = scénarioLectures(option);
    const résultats = await mesurerLectures(Array.from({ length: sessions }, page), url, référence);
    assert.equal(maximum, sessions);
    assert.deepEqual(Object.keys(résultats), ["liste", "recherche", "détail"]);
    assert.ok(Object.values(résultats).every(({ opérations, mesures }) =>
      opérations === attendues && mesures.length === attendues));
    assert.equal(résultats.liste.réussies, attendues - sessions);
    assert.equal(résultats.liste.p95Ms, null);
  }
});

test("Le 95e centile compte toutes les opérations et la cible de deux secondes est stricte", () => {
  const mesures = résumerMesures([...Array(94).fill(100), 2000, ...Array(5).fill("délai dépassé")], 2000);
  assert.equal(mesures.p95Ms, 2000);
  assert.equal(mesures.sousLaCible, 94);
  assert.equal(mesures.échecs["délai dépassé"], 5);
});
