import "server-only";
import { databasePool } from "@/lib/database/pool";
import { diagnostic } from "@/lib/diagnostics";
import { processConfirmationQueue, reconcileConfirmations, type ConfirmationQueue, type ReservedConfirmation, type ConfirmationTransport, type TrackedConfirmation } from "./worker";

export async function confirmationDatabaseReady() {
  const { rows } = await databasePool("confirmation").query<{ ready: boolean }>(`
    SELECT bool_and(coalesce(has_function_privilege(to_regprocedure(signature)::oid, 'EXECUTE'), false)) AS ready
    FROM unnest(ARRAY[
      'nova.sweep_confirmation_queue(text,text)', 'nova.reserve_confirmation(text,text)',
      'nova.finish_confirmation(uuid,text,text)', 'nova.claim_confirmation_checks(text,text)',
      'nova.observe_confirmation(uuid,text,text,integer,timestamptz)'
    ]) AS functions(signature)
  `);
  return rows[0]?.ready === true;
}

function confirmationQueue(recipient: string | null, reference: string | null): ConfirmationQueue {
  const pool = databasePool("confirmation");
  const scope = [recipient, reference];
  return {
    async sweep() {
      await pool.query("SELECT nova.sweep_confirmation_queue($1, $2)", scope);
    },
    async reserve() {
      const { rows } = await pool.query<ReservedConfirmation>(`
        SELECT attempt_id AS id, reference, recipient, support_email AS "supportEmail", deadline
        FROM nova.reserve_confirmation($1, $2)
      `, scope);
      return rows[0] ?? null;
    },
    async finish(id, outcome) {
      const { rows } = await pool.query<{ changed: boolean }>("SELECT nova.finish_confirmation($1, $2, $3) AS changed", [
        id, outcome.status, outcome.status === "accepted" ? outcome.providerId : null,
      ]);
      if (rows[0]?.changed && outcome.status !== "accepted") {
        diagnostic(outcome.status === "uncertain" ? "confirmation.envoi.incertain" : "confirmation.envoi.echec", "warn", id);
      }
    },
    async claimChecks() {
      const { rows } = await pool.query<TrackedConfirmation>(`
        SELECT attempt_id AS id, reference, recipient, started_at AS "startedAt",
               provider_id AS "providerId", linked_ids AS "linkedIds"
        FROM nova.claim_confirmation_checks($1, $2)
      `, scope);
      return rows;
    },
    async observe(id, providerId, report) {
      const { rows } = await pool.query<{ changed: boolean }>("SELECT nova.observe_confirmation($1, $2, $3, $4, $5) AS changed", [
        id, providerId, report.state, report.count, report.reportedAt,
      ]);
      if (rows[0]?.changed && (report.state === "failed" || report.state === "retryable")) {
        diagnostic("confirmation.envoi.echec", "warn", id);
      }
      return rows[0]?.changed === true;
    },
  };
}

export function runConfirmationWorker(
  transport: ConfirmationTransport, recipient: string | null = null, reference: string | null = null,
) {
  return processConfirmationQueue(confirmationQueue(recipient, reference), transport);
}

export function refreshConfirmedDelivery(transport: Pick<ConfirmationTransport, "check">, recipient: string, reference: string) {
  return reconcileConfirmations(confirmationQueue(recipient, reference), transport, "delivery-only");
}
