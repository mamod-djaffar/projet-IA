import { requestDate } from "@/lib/internal/contracts";
import { readConfirmationHistory } from "@/lib/internal/store";

const states = {
  pending: "À envoyer",
  sending: "Envoi en cours",
  accepted: "Accepté par le service d’envoi",
  failed: "Échec de l’envoi",
  uncertain: "Résultat incertain, vérification nécessaire",
} as const;
const delivery = {
  deferred: "Acheminement différé par le serveur destinataire",
  delivered: "Accepté par le serveur destinataire. Réception en boîte non vérifiée.",
  failed: "Échec d’acheminement signalé par le service d’envoi",
} as const;

function DateLabel({ value }: { value: Date }) {
  return <time dateTime={value.toISOString()}>{requestDate.format(value)}</time>;
}

export default async function ConfirmationHistory({ userId, reference }: { userId: string; reference: string }) {
  const history = await readConfirmationHistory(userId, reference).catch(() => null);
  if (history && history.access !== "allowed") return null;

  return (
    <section className="panel" aria-labelledby="confirmation-email">
      <h2 id="confirmation-email">Email de confirmation</h2>
      {!history ? <p role="status">Le suivi de l’email est momentanément indisponible.</p>
        : !history.job ? <p>Aucun envoi de confirmation associé à ce dépôt.</p>
          : <>
            <p>État de l’envoi : {Object.hasOwn(states, history.job.state) ? states[history.job.state as keyof typeof states] : "À vérifier"}</p>
            {history.attempts.length === 0 ? <p>Aucune tentative enregistrée.</p>
              : <ol className="detail-history">
                {history.attempts.map((attempt) => <li key={attempt.id}>
                  <p><DateLabel value={attempt.startedAt} /> · {states[attempt.state]}</p>
                  {attempt.acceptedAt && <p>Acceptation par le service d’envoi : <DateLabel value={attempt.acceptedAt} /></p>}
                  {attempt.providerAttemptCount !== null && <p>Tentatives déclarées par le service d’envoi : {attempt.providerAttemptCount}</p>}
                  {attempt.deliveryState && attempt.observedAt && <p><DateLabel value={attempt.observedAt} /> · {delivery[attempt.deliveryState]}</p>}
                </li>)}
              </ol>}
          </>}
    </section>
  );
}
