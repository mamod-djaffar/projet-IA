import { Suspense } from "react";
import { redirect } from "next/navigation";
import { hasListFilters, listHref, listQuery, pageSize, requestDate, requestHref, requestStatuses, statusClass, type ListFilters, type ListSearchParams } from "@/lib/internal/contracts";
import { readAsVerifiedIdentity } from "@/lib/internal/session";
import { readRequestsForProfile, type RequestSummary } from "@/lib/internal/store";
import { diagnostic } from "@/lib/diagnostics";
import InternalFrame from "../internal-frame";

type Props = { searchParams: Promise<ListSearchParams> };
const columns = ["Référence", "Objet", "Demandeur", "Catégorie", "Statut", "Reçue le"];
function RequestTable({ rows, page, todo, filters }: { rows: readonly RequestSummary[]; page: number; todo: boolean; filters: ListFilters }) {
  return (
    <table className="request-table" role="table">
      <thead role="rowgroup"><tr role="row">{columns.map((column) => <th key={column} scope="col" role="columnheader">{column}</th>)}</tr></thead>
      <tbody role="rowgroup">
        {rows.map((row) => {
          const href = requestHref(row.reference, todo, page, filters);
          const cells = [<a key="reference" href={href}>{row.reference}</a>, <a key="subject" href={href}>{row.subject}</a>, row.name, row.category,
            <span key="status" className={`request-status ${statusClass[row.status]}`}>{row.status}</span>,
            <time key="received" dateTime={row.receivedAt.toISOString()}>{requestDate.format(row.receivedAt)}</time>];
          return (
            <tr key={row.reference} role="row">
              {cells.map((cell, index) => <td key={columns[index]} role="cell"><span className="mobile-cell-label" aria-hidden="true">{columns[index]}</span>{cell}</td>)}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function SearchForm({ filters, todo, categories }: { filters: ListFilters; todo: boolean; categories: { id: string; name: string }[] }) {
  const dateError = filters.dateError === "reversed" ? "La date de début doit précéder ou être égale à la date de fin." : "Vérifiez les dates saisies.";
  return (
    <form className="panel request-filters" action={listHref(false)} method="get" aria-label="Recherche et filtres">
      {todo && <input type="hidden" name="vue" value="a-traiter" />}
      <div className="field filter-text">
        <label htmlFor="requests-search">Référence, objet ou nom</label>
        <input id="requests-search" name="q" type="search" defaultValue={filters.text} />
      </div>
      <fieldset className="filter-statuses">
        <legend>Statuts</legend>
        <div>{requestStatuses.map((status) => (
          <label key={status}><input type="checkbox" name="statut" value={status} defaultChecked={filters.statuses.includes(status)} /> {status}</label>
        ))}</div>
      </fieldset>
      <div className="field">
        <label htmlFor="requests-category">Catégorie</label>
        <select id="requests-category" name="categorie" defaultValue={filters.category}>
          <option value="">Toutes les catégories</option>
          {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="requests-from">Date de début</label>
        <input id="requests-from" name="du" type="date" defaultValue={filters.from}
          aria-invalid={Boolean(filters.dateError) || undefined} aria-describedby={filters.dateError ? "period-error" : undefined} />
      </div>
      <div className="field">
        <label htmlFor="requests-to">Date de fin</label>
        <input id="requests-to" name="au" type="date" defaultValue={filters.to}
          aria-invalid={Boolean(filters.dateError) || undefined} aria-describedby={filters.dateError ? "period-error" : undefined} />
      </div>
      {filters.dateError && <p className="field-error filter-error" id="period-error" role="alert">{dateError}</p>}
      <div className="form-actions filter-actions">
        {(todo || hasListFilters(filters)) && <a className="secondary-action" href={listHref(false)}>Réinitialiser</a>}
        <button type="submit">Rechercher</button>
      </div>
    </form>
  );
}

async function RequestList({ searchParams }: Props) {
  const query = listQuery(await searchParams);
  const { filters } = query;
  const result = await readAsVerifiedIdentity((client, profile) => readRequestsForProfile(client, profile, query.page, query.todo, filters).catch(() => {
    diagnostic("lecture.liste.echec", "error");
    return null;
  }));
  if (result && result.access !== "allowed") redirect("/interne/acces");

  return (
    <InternalFrame admin={result?.access === "allowed" && result.role === "admin"}>
        <h1>Demandes reçues</h1>
        <nav className="request-views" aria-label="Vue des demandes">
          <a className="secondary-action" href={listHref(false, 1, { ...filters, statuses: [] })} aria-current={!query.todo ? "page" : undefined}>Toutes les demandes</a>
          <a className="secondary-action" href={listHref(true, 1, { ...filters, statuses: [] })} aria-current={query.todo ? "page" : undefined}>À traiter</a>
        </nav>
        <SearchForm filters={filters} todo={query.todo} categories={result?.categories ?? []} />
        {result && !filters.dateError ? (
          <section aria-label="Résultats">
            {result.total ? <RequestTable rows={result.rows} page={result.page} todo={query.todo} filters={filters} /> : (
              <div className="panel" role="status"><p>{hasListFilters(filters) ? "Aucune demande ne correspond aux critères." : query.todo ? "Aucune demande à traiter." : "Aucune demande reçue."}</p></div>
            )}
            <nav className="request-pagination" aria-label="Pagination des demandes">
              <span>{result.total ? `${(result.page - 1) * pageSize + 1}–${Math.min(result.page * pageSize, result.total)} sur ${result.total}` : "0 demande"} · Page {result.page} sur {result.pageCount}</span>
              <div>
                {result.page > 1 ? <a className="secondary-action" href={listHref(query.todo, result.page - 1, filters)}>Précédente</a> : <span className="secondary-action" aria-disabled="true">Précédente</span>}
                {result.page < result.pageCount ? <a className="secondary-action" href={listHref(query.todo, result.page + 1, filters)}>Suivante</a> : <span className="secondary-action" aria-disabled="true">Suivante</span>}
              </div>
            </nav>
          </section>
        ) : !result ? (
          <div className="panel" role="alert"><p>Impossible de charger les demandes.</p><a className="secondary-action" href={listHref(query.todo, query.page, filters)}>Réessayer</a></div>
        ) : null}
    </InternalFrame>
  );
}

export default function RequestsPage(props: Props) {
  return (
    <Suspense fallback={(
      <main className="requests-page">
        <h1>Demandes reçues</h1>
        <p role="status">Chargement des demandes…</p>
        <div className="panel request-skeleton" aria-hidden="true"><div /><div /><div /></div>
      </main>
    )}>
      <RequestList {...props} />
    </Suspense>
  );
}
