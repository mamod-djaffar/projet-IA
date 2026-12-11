export const internalRoles = ["collaborator", "admin"] as const;
export type InternalRole = typeof internalRoles[number];
export type Profile = { role: InternalRole; state: "pending" | "active" | "disabled" };

export function profileAccess(profile: Profile | undefined, allowed: readonly InternalRole[] = internalRoles) {
  if (profile?.state === "disabled") return "disabled";
  if (profile?.state !== "active" || !allowed.includes(profile.role)) return "forbidden";
  return "allowed";
}

export type LoginResult = { status: "idle" | "invalid" | "unavailable" | "disabled" } | { status: "limited"; retryAfter: number };

export function loginInput(form: FormData) {
  const rawEmail = form.get("email");
  const password = form.get("password");
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email) ||
    typeof password !== "string" || !password || password.length > 1024) return null;
  return { email, password };
}

export const pageSize = 25;

export type ListSearchParams = Partial<Record<"page" | "vue" | "q" | "statut" | "categorie" | "du" | "au", string | string[]>>;
export type ListFilters = {
  text: string;
  statuses: RequestStatus[];
  category: string;
  from: string;
  to: string;
  dateError: "invalid" | "reversed" | null;
};

const single = (value: string | string[] | undefined) => typeof value === "string" ? value.trim() : "";

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function listQuery(params: ListSearchParams) {
  const rawPage = typeof params.page === "string" && /^\d+$/.test(params.page) ? Number(params.page) : 1;
  const selected = Array.isArray(params.statut) ? params.statut : [params.statut];
  const from = single(params.du);
  const to = single(params.au);
  const filters: ListFilters = {
    text: single(params.q),
    statuses: requestStatuses.filter((status) => selected.includes(status)),
    category: single(params.categorie), from, to,
    dateError: (from && !validDate(from)) || (to && !validDate(to)) ? "invalid" : from && to && from > to ? "reversed" : null,
  };
  return { page: Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1, todo: params.vue === "a-traiter", filters };
}

export function hasListFilters(filters: ListFilters) {
  return Boolean(filters.text || filters.statuses.length || filters.category || filters.from || filters.to);
}

export function listHref(todo: boolean, page = 1, filters?: ListFilters) {
  const params = new URLSearchParams();
  if (todo) params.set("vue", "a-traiter");
  if (page > 1) params.set("page", String(page));
  if (filters?.text) params.set("q", filters.text);
  for (const status of filters?.statuses ?? []) params.append("statut", status);
  if (filters?.category) params.set("categorie", filters.category);
  if (filters?.from) params.set("du", filters.from);
  if (filters?.to) params.set("au", filters.to);
  return `/interne/demandes${params.size ? `?${params}` : ""}`;
}

export function requestHref(reference: string, todo: boolean, page: number, filters?: ListFilters) {
  const search = listHref(todo, page, filters).split("?")[1];
  return `/interne/demandes/${encodeURIComponent(reference)}${search ? `?${search}` : ""}`;
}

export const statusClass = { Nouvelle: "new", "En cours": "progress", Traitée: "done" } as const;
export const requestDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Paris" });

export type RequestStatus = keyof typeof statusClass;
export const requestStatuses: readonly RequestStatus[] = ["Nouvelle", "En cours", "Traitée"];
export type TreatmentTarget = Exclude<RequestStatus, "Nouvelle">;
export type TreatmentResult =
  | { status: "idle" | "invalid-transition" | "invalid-comment" | "too-long" | "required" | "unavailable" }
  | { status: "saved" | "conflict"; version: number };

const transitions: Record<RequestStatus, readonly TreatmentTarget[]> = {
  Nouvelle: ["En cours", "Traitée"],
  "En cours": ["Traitée"],
  Traitée: ["En cours"],
};
export const treatmentChoices = (status: RequestStatus) => transitions[status];
export const treatmentCommentLimit = 1000;

export function treatmentInput(form: FormData) {
  const rawVersion = form.get("version");
  const target = form.get("target");
  const comment = form.get("comment");
  const version = typeof rawVersion === "string" && /^\d+$/.test(rawVersion) ? Number(rawVersion) : 0;
  if (version < 1 || version > 2147483647 || (target !== "En cours" && target !== "Traitée")) {
    return { status: "invalid-transition" } as const;
  }
  if (typeof comment !== "string" || comment.includes("\0")) return { status: "invalid-comment" } as const;
  if (Array.from(comment).length > treatmentCommentLimit) return { status: "too-long" } as const;
  if (target === "Traitée" && !comment.trim()) return { status: "required" } as const;
  return { status: "valid", version, target, comment } as const;
}
