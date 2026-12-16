import { transmettreÉtatSonde, verifierSonde } from "../../scripts/exploitation/etat-sonde.mjs";

export async function exercerRelaisGuide({ env, provoquer, retablir, confirmer, http = fetch, trace = () => {} }) {
  async function signalerPhase(file, phase) {
    trace(`${phase}.sonde`);
    const état = await verifierSonde(env, http);
    const événement = file === "ok" ? "sonde.ok" : "sonde.alerte";
    if (état.événement !== événement || état.file !== file || état.sauvegarde !== "ok") {
      throw new Error(`La sonde de recette ne présente pas l’état attendu (${file}). Aucun signal émis pour cette phase.`);
    }
    trace(`${phase}.relais`);
    let motif;
    const { journal } = await transmettreÉtatSonde(env, état, http, (cause) => {
      motif = cause;
      trace(`${phase}.relais.${cause}`);
    });
    if (journal.signal !== "transmis") {
      throw new Error(`Le signal ${file} n’a pas été accepté (${motif ?? journal.signal}). Vérifiez le contrôle Healthchecks de recette.`);
    }
  }

  await signalerPhase("ok", "initial");
  const début = Date.now();
  const incident = await provoquer();
  await signalerPhase("echec", "incident");
  let alerte;
  let délaiConfirmationMs;
  try {
    alerte = await confirmer("alerte");
    délaiConfirmationMs = Date.now() - début;
  } finally {
    // L’alerte a été acceptée. Même si la confirmation humaine est interrompue,
    // tenter le rétablissement prévu une seule fois.
    await retablir(incident);
    await signalerPhase("ok", "retablissement");
  }
  const rétablissement = await confirmer("rétablissement");
  return { débutUTC: new Date(début).toISOString(), alerte, délaiConfirmationMs, rétablissement };
}
