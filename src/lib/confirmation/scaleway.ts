import { isEmail } from "@/lib/deposit/fields";
import { confirmationSubject, type ConfirmationTransport, type DeliveryReport } from "./worker";

const endpoint = "https://api.scaleway.com/transactional-email/v1alpha1/regions/fr-par/emails";
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
type Config = { token: string; project: string; sender: string };
type ProviderEmail = {
  id: string; project_id?: unknown; mail_from?: unknown; mail_rcpt?: unknown; rcpt_to?: unknown;
  subject?: unknown; created_at?: unknown; updated_at?: unknown; status?: unknown; try_count?: unknown; flags?: unknown;
};

function providerEmail(value: unknown): value is ProviderEmail {
  return value !== null && typeof value === "object" && "id" in value && typeof value.id === "string" && uuid.test(value.id);
}

function report(email: ProviderEmail): DeliveryReport | null {
  const { status, try_count: count, updated_at: updated } = email;
  const at = typeof updated === "string" ? new Date(updated) : new Date(NaN);
  if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0 ||
      count > 2147483647 || !Number.isFinite(at.getTime())) return null;
  if (status === "new" || status === "sending") return { state: "deferred", count, reportedAt: at };
  if (status === "sent") return { state: "delivered", count, reportedAt: at };
  if (status === "failed" || status === "canceled") {
    const flags: unknown[] = Array.isArray(email.flags) ? email.flags : [];
    const transient = status === "failed" && flags.some((flag) => flag === "soft_bounce" || flag === "greylisted") &&
      !flags.some((flag) => flag === "hard_bounce" || flag === "mailbox_not_found" || flag === "spam" || flag === "blocklisted");
    return { state: transient ? "retryable" : "failed", count, reportedAt: at };
  }
  return null;
}

export function createScalewayTransport(config: Config, http: typeof fetch = fetch): ConfirmationTransport {
  if (!uuid.test(config.project) || !isEmail(config.sender) || !config.token.trim()) {
    throw new Error("Configuration Scaleway TEM invalide.");
  }
  function request(url: string, options: RequestInit = {}) {
    return http(url, {
      ...options, redirect: "error", cache: "no-store",
      headers: { "X-Auth-Token": config.token, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
    });
  }

  return {
    async dispatch(message, deadline) {
      if (Date.now() >= deadline.getTime()) return { status: "failed" };
      const response = await request(endpoint, {
        method: "POST",
        body: JSON.stringify({
          project_id: config.project, from: { email: config.sender, name: "Nova Services" },
          to: [{ email: message.to }], subject: message.subject, text: message.text,
        }),
      });
      if ([400, 401, 403, 404, 422].includes(response.status)) return { status: "failed" };
      if (!response.ok) return { status: "uncertain" };
      const result = await response.json() as { emails?: unknown[] };
      const email = Array.isArray(result.emails) && result.emails.length === 1 ? result.emails[0] : null;
      return providerEmail(email) ? { status: "accepted", providerId: email.id } : { status: "uncertain" };
    },
    async check(job) {
      if (job.providerId) {
        if (!uuid.test(job.providerId)) return null;
        const response = await request(`${endpoint}/${job.providerId}`);
        if (!response.ok) return null;
        const data: unknown = await response.json();
        return providerEmail(data) && data.id === job.providerId ? { providerId: data.id, report: report(data) } : null;
      }

      const since = new Date(job.startedAt.getTime() - 30_000).toISOString();
      const until = new Date(job.startedAt.getTime() + 120_000).toISOString();
      const subject = confirmationSubject(job.reference);
      const params = new URLSearchParams({
        project_id: config.project, mail_from: config.sender, mail_rcpt: job.recipient,
        subject, since, until, page_size: "50",
      });
      const response = await request(`${endpoint}?${params}`);
      if (!response.ok) return null;
      const result = await response.json() as { emails?: unknown[]; total_count?: unknown };
      if (!Array.isArray(result.emails) || result.total_count !== result.emails.length) return null;
      const matches = result.emails.filter((email): email is ProviderEmail =>
        providerEmail(email) && !job.linkedIds.includes(email.id) && email.project_id === config.project &&
        email.mail_from === config.sender && (email.mail_rcpt ?? email.rcpt_to) === job.recipient && email.subject === subject &&
        typeof email.created_at === "string" && Date.parse(email.created_at) >= Date.parse(since) && Date.parse(email.created_at) <= Date.parse(until));
      return matches.length === 1 ? { providerId: matches[0].id, report: report(matches[0]) } : null;
    },
  };
}
