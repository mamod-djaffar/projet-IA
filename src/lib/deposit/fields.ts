export const fields = {
  name: { label: "Nom", limit: 120 },
  email: { label: "Adresse email", limit: 254 },
  phone: { label: "Téléphone", limit: 30 },
  subject: { label: "Objet", limit: 150 },
  category: { label: "Catégorie", limit: null },
  description: { label: "Description", limit: 5000 },
} as const;

export type Field = keyof typeof fields;
export type Values = Record<Field, string>;
export type Errors = Partial<Record<Field, string>>;
export type Category = { id: string; name: string };
export const submissionKeyPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export const confirmationMessages = {
  pending: "L’email de confirmation est à envoyer.",
  accepted: "Le service d’envoi a accepté l’email de confirmation. Sa réception n’est pas encore vérifiée.",
  failed: "L’email de confirmation n’a pas pu être envoyé. Conservez votre référence. Vous n’avez pas à déposer une nouvelle demande.",
  cancelled: "L’envoi de l’email de confirmation a été annulé. Votre demande reste enregistrée. Conservez votre référence.",
} as const;
export type ConfirmationState = keyof typeof confirmationMessages;
export function isConfirmationState(value: unknown): value is ConfirmationState {
  return typeof value === "string" && Object.hasOwn(confirmationMessages, value);
}
export type SubmissionResult =
  | { status: "ok"; reference: string; supportEmail?: string }
  | { status: "invalid"; errors: Errors; categoryUnavailable?: true }
  | { status: "limited"; retryAfter: number }
  | { status: "conflict" | "failed" | "unavailable" };

export const emptyValues: Values = {
  name: "", email: "", phone: "", subject: "", category: "", description: "",
};

export const fieldOrder = Object.keys(fields) as Field[];
export const sensitiveDataHelp = "Ne communiquez aucun mot de passe, secret ou donnée sensible.";

export function isEmail(value: string) {
  const [local, domain, extra] = value.trim().split("@");
  if (!local || !domain || extra !== undefined || Array.from(local).length > 64) return false;
  const localParts = local.split(".");
  const domainParts = domain.split(".");
  return localParts.every((part) => /^[\p{L}\p{M}\p{N}!#$%&'*+/=?^_`{|}~-]+$/u.test(part))
    && domainParts.length > 1
    && domainParts.every((part) => /^[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]{0,61}[\p{L}\p{N}])?$/u.test(part));
}

export function emailLink(address: string) {
  return `mailto:${encodeURIComponent(address).replace(/%40/g, "@")}`;
}

export function validate(values: Values): Errors {
  const errors: Errors = {};
  for (const field of fieldOrder) {
    const value = values[field];
    const { limit } = fields[field];
    if (!value.trim()) {
      errors[field] = field === "category" ? "Choisissez une catégorie." : "Renseignez ce champ.";
    } else if (limit !== null && Array.from(value).length > limit) {
      errors[field] = `Ce champ est limité à ${limit.toLocaleString("fr-FR")} caractères.`;
    } else if (field === "email" && !isEmail(value)) {
      errors.email = "Saisissez une adresse email valide.";
    } else if (value.includes("\0")) {
      errors[field] = "Retirez les caractères non valides de ce champ.";
    }
  }
  return errors;
}

export function readValues(input: unknown): Values | null {
  if (input === null || typeof input !== "object") return null;
  const candidate = input as Partial<Record<Field, unknown>>;
  const values = { ...emptyValues };
  for (const field of fieldOrder) {
    if (typeof candidate[field] !== "string") return null;
    values[field] = candidate[field];
  }
  return values;
}
