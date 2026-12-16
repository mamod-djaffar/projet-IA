import { Suspense } from "react";
import { redirect } from "next/navigation";
import { emailLink } from "@/lib/deposit/fields";
import { listHref, listQuery, requestDate, requestHref, statusClass, type ListSearchParams } from "@/lib/internal/contracts";
import { requireInternalIdentity } from "@/lib/internal/session";
import { readRequestDetail } from "@/lib/internal/store";
import { diagnostic } from "@/lib/diagnostics";
import InternalFrame from "../../internal-frame";
import ConfirmationHistory from "./confirmation-history";
import TreatmentForm from "./treatment-form";

type Props = {
  params: Promise<{ reference: string }>;
  searchParams: Promise<ListSearchParams>;
};

function DateLabel({ value }: { value: Date }) {
  return <time dateTime={value.toISOString()}>{requestDate.format(value)}</time>;
}

async function RequestDetail({ params, searchParams }: Props) {
  const userId = await requireInternalIdentity();
  const [{ reference }, search] = await Promise.all([params, searchParams]);
  const { page, todo, filters } = listQuery(search);
  const result = await readRequestDetail(userId, reference).catch(() => {
    diagnostic("lecture.detail.echec", "error");
    return null;
  });
  if (result && result.access !== "allowed") redirect("/interne/acces");

  const detail = result?.request;
  const events = result?.events ?? [];
  return (
    <InternalFrame admin={result?.access === "allowed" && result.role === "admin"}>
      <a className="secondary-action detail-back" href={listHref(todo, page, filters)}>Retour aux demandes</a>
      {!result ? (
        <section className="panel" role="alert">
          <h1>Impossible de charger la demande</h1>
          <a className="secondary-action" href={requestHref(reference, todo, page, filters)}>Réessayer</a>
        </section>
      ) : !detail ? (
        <section className="panel"><h1>Demande introuvable</h1></section>
      ) : (
        <div className="detail-content">
          <section className="panel" aria-labelledby="demande">
            <h1 id="demande">{detail.subject}</h1>
            <dl className="detail-fields">
              <div><dt>Référence</dt><dd>{detail.reference}</dd></div>
              <div><dt>Statut</dt><dd><span className={`request-status ${statusClass[detail.status]}`}>{detail.status}</span></dd></div>
              <div><dt>Reçue le</dt><dd><DateLabel value={detail.receivedAt} /></dd></div>
              <div><dt>Dernière activité</dt><dd><DateLabel value={events.at(-1)?.createdAt ?? detail.receivedAt} /></dd></div>
            </dl>
          </section>
          <section className="panel" aria-labelledby="depot-original">
            <h2 id="depot-original">Dépôt original</h2>
            <dl className="detail-fields">
              <div><dt>Nom</dt><dd>{detail.name}</dd></div>
              <div><dt>Email</dt><dd><a href={emailLink(detail.email)}>{detail.email}</a></dd></div>
              <div><dt>Téléphone</dt><dd>{detail.phone}</dd></div>
              <div><dt>Catégorie</dt><dd>{detail.category}</dd></div>
              <div><dt>Objet</dt><dd>{detail.subject}</dd></div>
              <div className="detail-description"><dt>Description</dt><dd>{detail.description}</dd></div>
            </dl>
            <p className="access-info">Pour demander une rectification, contactez le support indiqué en bas de page.</p>
          </section>
          <TreatmentForm key={detail.reference} reference={detail.reference} status={detail.status} version={detail.version} />
          {result.role === "admin" && <ConfirmationHistory userId={userId} reference={detail.reference} recipient={detail.email} />}
          <section className="panel" aria-labelledby="historique">
            <h2 id="historique">Historique</h2>
            {events.length ? (
              <ol className="detail-history">
                {events.map((event) => <li key={event.id}>
                  <DateLabel value={event.createdAt} />
                  {event.kind === "creation" ? (
                    <p>{event.source === "public" ? "Création par le dépôt public" : "Création de la demande"} · {event.status}</p>
                  ) : (
                    <>
                      <p>{event.actor ?? "Auteur non renseigné"} · {event.previousStatus ? `${event.previousStatus} → ` : ""}{event.status}</p>
                      {event.comment && <p className="history-comment">{event.comment}</p>}
                    </>
                  )}
                </li>)}
              </ol>
            ) : <p>Aucun événement enregistré pour cette demande.</p>}
          </section>
        </div>
      )}
    </InternalFrame>
  );
}

export default function DetailPage(props: Props) {
  return <Suspense fallback={<main className="requests-page" role="status">Chargement de la demande…</main>}><RequestDetail {...props} /></Suspense>;
}
