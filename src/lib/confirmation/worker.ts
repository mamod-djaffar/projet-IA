export type ReservedConfirmation = {
  id: string;
  reference: string;
  recipient: string;
  supportEmail: string;
  deadline: Date;
};

export type DispatchOutcome =
  | { status: "accepted"; providerId: string }
  | { status: "retryable" | "failed" | "uncertain" };

export type ConfirmationQueue = {
  sweep(): Promise<void>;
  reserve(): Promise<ReservedConfirmation | null>;
  finish(id: string, outcome: DispatchOutcome): Promise<void>;
  claimChecks(): Promise<TrackedConfirmation[]>;
  observe(id: string, providerId: string, report: DeliveryReport): Promise<boolean | void>;
};

export type ConfirmationMessage = {
  to: string;
  subject: string;
  text: string;
};

export type TrackedConfirmation = {
  id: string;
  reference: string;
  recipient: string;
  startedAt: Date;
  providerId: string | null;
  linkedIds: string[];
};
export type DeliveryReport = { state: "deferred" | "delivered" | "failed" | "retryable"; count: number; reportedAt: Date };

// Un appel déclenche au plus une demande chez le prestataire, qui gère ses propres reprises.
export type ConfirmationTransport = {
  dispatch(message: ConfirmationMessage, deadline: Date): Promise<DispatchOutcome>;
  check(job: TrackedConfirmation): Promise<{ providerId: string; report: DeliveryReport | null } | null>;
};

export const confirmationSubject = (reference: string) => `Nova Services — Demande ${reference}`;

function messageFor({ reference, recipient, supportEmail }: ReservedConfirmation): ConfirmationMessage {
  return {
    to: recipient,
    subject: confirmationSubject(reference),
    text: `Nova Services a enregistré votre demande.\n\nRéférence : ${reference}\n\nPour nous contacter : ${supportEmail}`,
  };
}

export async function reconcileConfirmations(
  queue: Pick<ConfirmationQueue, "claimChecks" | "finish" | "observe">,
  transport: Pick<ConfirmationTransport, "check">,
  mode: "normal" | "delivery-only" = "normal",
) {
  const updated = await Promise.all((await queue.claimChecks()).map(async (job) => {
    if (mode === "delivery-only" && !job.providerId) return false;
    const observed = await transport.check(job).catch(() => null);
    if (!observed || (job.providerId && job.providerId !== observed.providerId)) return false;
    if (mode === "delivery-only" && observed.report?.state !== "delivered") return false;
    if (!job.providerId) await queue.finish(job.id, { status: "accepted", providerId: observed.providerId });
    return observed.report ? await queue.observe(job.id, observed.providerId, observed.report) : false;
  }));
  return updated.filter((saved) => saved === true).length;
}

export async function processConfirmationQueue(queue: ConfirmationQueue, transport: ConfirmationTransport) {
  await queue.sweep();
  await reconcileConfirmations(queue, transport);
  for (let processed = 0; processed < 25; processed++) {
    const job = await queue.reserve();
    if (!job) return;
    const outcome: DispatchOutcome = job.deadline.getTime() <= Date.now()
      ? { status: "failed" }
      : await transport.dispatch(messageFor(job), job.deadline).catch(() => ({ status: "uncertain" }) as const);
    await queue.finish(job.id, outcome);
  }
}
