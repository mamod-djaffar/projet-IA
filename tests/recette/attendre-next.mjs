import { setTimeout as pause } from "node:timers/promises";

export async function attendreApplication(url, estPrete, server, {
  budgetMs = 90_000, requestMs = 2_500, retryMs = 500, http = fetch,
} = {}) {
  const deadline = performance.now() + budgetMs;
  while (performance.now() < deadline) {
    if (server.exitCode !== null || server.signalCode) {
      throw new Error("Le serveur de recette s’est arrêté avant d’être prêt.");
    }
    const remaining = Math.ceil(deadline - performance.now());
    const signal = AbortSignal.timeout(Math.max(1, Math.min(requestMs, remaining)));
    try {
      const response = await http(url, { signal });
      const body = await response.text();
      if (estPrete(response, body)) return;
    } catch (error) {
      // Next.js peut envoyer les en-têtes avant que le formulaire soit disponible.
      // Le délai couvre la lecture du corps aussi bien que la connexion.
      if (!signal.aborted && !(error instanceof TypeError)) throw error;
    }
    const delay = Math.min(retryMs, Math.ceil(deadline - performance.now()));
    if (delay > 0) await pause(delay);
  }
  throw new Error(`La route de recette ${new URL(url).pathname} n’a pas donné la réponse attendue dans les ${Math.ceil(budgetMs / 1000)} secondes de démarrage.`);
}
