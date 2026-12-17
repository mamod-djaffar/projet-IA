import { requestDate } from "@/lib/internal/contracts";
import { readConfirmationHistory } from "@/lib/internal/store";
import { saveManualConfirmation } from "../../admin-actions";
import AdminForm from "../../admin-form";

const states = {
  pending: "À envoyer",
  queued: "Relance en attente d’envoi",
  sending: "Envoi en cours",
  accepted: "Accepté par le service d’envoi",
  failed: "Échec de l’envoi",
  cancelled: "Envoi annulé avant toute tentative",
  uncertain: "Résultat incertain, vérification nécessaire",
} as const;
const delivery = {
  deferred: "Acheminement en cours ou différé chez le prestataire",
  delivered: "Accepté par le serveur destinataire. Réception en boîte non vérifiée.",
  failed: "Échec d’acheminement signalé par le service d’envoi",
} as const;

function DateLabel({ value }: { value: Date }) {
  return <time dateTime={value.toISOString()}>{requestDate.format(value)}</time>;
}

const alertLabels = {
  uncertain: "Résultat toujours à vérifier",
  failed: "Aucune reprise automatique prévue",
  expired: "Fenêtre automatique des 24 heures écoulée",
  cancelled: "Annulation de la confirmation fictive",
};

export default async function ConfirmationHistory({ userId, reference, recipient }: {
  userId: string; reference: string; recipient: string;
}) {
  const history = await readConfirmationHistory(userId, reference).catch(() => null);
  if (history && history.access !== "allowed") return null;
  const state = history?.job?.state;
  const latestAttempt = history?.job ? history.attempts.at(-1) : undefined;
  const deliveryState = state === "accepted" && latestAttempt?.state === "accepted"
    ? latestAttempt.deliveryState : null;
  const summary = deliveryState ? delivery[deliveryState]
    : state && Object.hasOwn(states, state) ? states[state as keyof typeof states] : "À vérifier";

  return (
    <section className="panel" aria-labelledby="confirmation-email">
      <h2 id="confirmation-email">Email de confirmation</h2>
      {!history ? <p role="status">Le suivi de l’email est momentanément indisponible.</p>
        : !history.job ? <p>Aucun envoi de confirmation associé à ce dépôt.</p>
          : <>
            <p>Adresse initiale&nbsp;: {recipient}</p>
            <p>État de l’envoi : {summary}</p>
            <p>Déclenchements automatiques de Nova Services : {history.attempts.filter((attempt) => !attempt.manualActor).length} sur 3.</p>
            {history.available && history.job.state === "failed" && <AdminForm
              label="Relancer la confirmation"
              title="Confirmer la relance de l’email"
              effect={`La confirmation sera renvoyée à l’adresse initiale : ${recipient}.`}
              fields={{ previous: history.attempts.at(-1)?.id ?? "" }}
              commandKey
              successMessage="Relance enregistrée."
              action={saveManualConfirmation.bind(null, reference)}
            />}
            {history.alerts.length > 0 && <ul>
              {history.alerts.map((alert) => <li key={alert.reason}>
                {alert.reason === "cancelled" ? "Journal d’exploitation" : "Alerte interne"} · <DateLabel value={alert.createdAt} /> · {alertLabels[alert.reason]}
              </li>)}
            </ul>}
            {history.attempts.length === 0 ? <p>Aucune tentative enregistrée.</p>
              : <ol className="detail-history">
                {history.attempts.map((attempt) => <li key={attempt.id}>
                  <p><DateLabel value={attempt.requestedAt ?? attempt.startedAt} /> · {states[attempt.state]}</p>
                  {attempt.manualActor && <p>Relance manuelle par {attempt.manualActor}</p>}
                  {attempt.acceptedAt && <p>Acceptation par le service d’envoi : <DateLabel value={attempt.acceptedAt} /></p>}
                  {attempt.providerAttemptCount !== null && <p>Essais techniques déclarés par le prestataire : {attempt.providerAttemptCount}</p>}
                  {attempt.deliveryState && attempt.observedAt && <p><DateLabel value={attempt.observedAt} /> · {delivery[attempt.deliveryState]}</p>}
                </li>)}
              </ol>}
          </>}
    </section>
  );
}
