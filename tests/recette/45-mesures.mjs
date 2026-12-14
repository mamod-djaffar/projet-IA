export const passages = 5;

export async function chronométrer(action) {
  const début = performance.now();
  const échec = await action().catch((error) => error.name === "TimeoutError" ? "délai dépassé" : "parcours interrompu");
  return échec ?? performance.now() - début;
}

export async function releverMesures(clients, action, préparer = async () => {}) {
  const groupes = await Promise.all(clients.map(async (client, index) => {
    const relevé = [];
    for (let passage = 0; passage < passages; passage++) {
      try { await préparer(client); }
      catch { relevé.push("préparation incomplète"); continue; }
      relevé.push(await chronométrer(() => action(client, index)));
    }
    return relevé;
  }));
  return groupes.flat();
}

export function résumerMesures(essais, cibleMs) {
  const valeurs = essais.filter((ms) => typeof ms === "number").sort((a, b) => a - b);
  const échecs = Object.create(null);
  for (const essai of essais) {
    if (typeof essai === "string") échecs[essai] = (échecs[essai] ?? 0) + 1;
  }
  const p95 = valeurs[Math.ceil(essais.length * 0.95) - 1];
  return { opérations: essais.length, réussies: valeurs.length, p95Ms: p95 === undefined ? null : Math.round(p95), cibleMs,
    sousLaCible: valeurs.filter((ms) => ms < cibleMs).length, échecs };
}

export async function mesurer(clients, action, cibleMs, préparer) {
  return résumerMesures(await releverMesures(clients, action, préparer), cibleMs);
}
