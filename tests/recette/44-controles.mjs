import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { chromium } from "playwright-core";

export async function verifierAffichage(page, nom) {
  const resultat = await page.evaluate(() => ({
    largeur: innerWidth,
    document: document.documentElement.scrollWidth,
    cibles: [...document.querySelectorAll("a[href], button:not(:disabled), input:not([type=hidden]):not([type=checkbox]), select, textarea, summary")]
      .filter((element) => {
        const { height } = element.getBoundingClientRect();
        return height > 0 && height < 43.95;
      })
      .map((element) => element.textContent.trim() || element.getAttribute("name") || element.tagName),
    filtres: [...document.querySelectorAll(".filter-statuses label")].map((element) => element.getBoundingClientRect().height),
  }));
  assert.equal(resultat.document, resultat.largeur, `${nom} déborde à ${resultat.largeur} px.`);
  assert.deepEqual(resultat.cibles, [], `${nom} contient des actions de moins de 44 px.`);
  assert.ok(resultat.filtres.every((hauteur) => hauteur >= 44), "Les libellés de statut doivent constituer des cibles de 44 px.");
}

export async function verifierContrastes(page) {
  const ratios = await page.evaluate(() => {
    const palette = getComputedStyle(document.documentElement);
    const luminance = (rgb) => rgb.map((value) => value / 255)
      .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
      .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
    const color = (name) => {
      const source = palette.getPropertyValue(`--${name}`).trim().slice(1);
      const hex = source.length === 3 ? [...source].map((value) => value.repeat(2)).join("") : source;
      return hex.match(/../g).map((value) => Number.parseInt(value, 16));
    };
    const ratio = (a, b) => {
      const [dark, light] = [luminance(a), luminance(b)].sort((first, second) => first - second);
      return (light + 0.05) / (dark + 0.05);
    };
    const couples = [
      ["texte", "ink", "surface", 4.5], ["texte secondaire", "muted", "background", 4.5],
      ["erreur", "error", "error-bg", 4.5], ["bouton", "surface", "primary", 4.5],
      ["contour", "input-border", "surface", 3], ["focus sur panneau", "focus", "surface", 3],
      ["focus sur fond", "focus", "background", 3], ["focus du menu", "surface", "primary", 3],
    ].map(([label, foreground, background, minimum]) => [label, ratio(color(foreground), color(background)), minimum]);
    const rgb = (value) => value.match(/\d+/g).slice(0, 3).map(Number);
    for (const badge of document.querySelectorAll(".request-status")) {
      const appearance = getComputedStyle(badge);
      couples.push([badge.textContent.trim(), ratio(rgb(appearance.color), rgb(appearance.backgroundColor)), 4.5]);
    }
    return couples;
  });
  for (const [label, actual, minimum] of ratios) assert.ok(actual >= minimum, `Contraste insuffisant pour ${label} (${actual}).`);
}

export async function avecZoom200(verifier) {
  const sousDossier = await mkdtemp(join(resolve(tmpdir()), "nova-recette-zoom-"));
  const profile = join(sousDossier, "Default");
  let context;
  try {
    await mkdir(profile);
    await writeFile(join(profile, "Preferences"), JSON.stringify({
      partition: { default_zoom_level: { x: Math.log(2) / Math.log(1.2) } },
    }));
    context = await chromium.launchPersistentContext(sousDossier, {
      channel: "msedge", headless: true, viewport: null,
      args: ["--window-size=1280,900", "--force-device-scale-factor=1"],
    });
    const page = context.pages()[0];
    await page.goto("data:text/html,<p>Contrôle du zoom</p>");
    const actual = await page.evaluate(() => ({ facteur: devicePixelRatio, pincement: visualViewport.scale }));
    assert.deepEqual(actual, { facteur: 2, pincement: 1 }, "Edge doit appliquer un zoom de page à 200 %.");
    await verifier(page);
  } finally {
    await context?.close();
    if (dirname(sousDossier) === resolve(tmpdir())) await rm(sousDossier, { recursive: true, force: true });
  }
}
