import { randomUUID } from "node:crypto";

type Event =
  | "depot.echec" | "lecture.liste.echec" | "lecture.detail.echec"
  | "sql.connexion.file.expiree" | "sql.connexion.ouverture.expiree" | "sql.connexion.echec"
  | "acces.refuse" | "acces.indisponible.auth" | "acces.indisponible.sql"
  | "support.lecture.echec" | "support.contact.absent"
  | "confidentialite.notice.indisponible"
  | "confirmation.tache.echec" | "confirmation.envoi.echec" | "confirmation.envoi.incertain"
  | "compte.modifie" | "compte.email.echec" | "categorie.modifiee" | "administration.echec";

export function diagnostic(event: Event, level: "info" | "warn" | "error", correlation: string = randomUUID()) {
  const entry = {
    date: new Date().toISOString(),
    environment: process.env.NOVA_LOG_ENVIRONMENT || process.env.NODE_ENV || "local",
    version: process.env.NOVA_RELEASE_VERSION || "locale",
    correlation,
    event,
  };
  console[level](JSON.stringify(entry));
}
