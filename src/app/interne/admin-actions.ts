"use server";

import { redirect } from "next/navigation";
import { requestManualConfirmation, type AdminResult } from "@/lib/internal/admin";
import { diagnostic } from "@/lib/diagnostics";
import { requireInternalIdentity } from "@/lib/internal/session";

function text(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

async function mutate(operation: (userId: string) => Promise<AdminResult>, success?: "compte.modifie" | "categorie.modifiee") {
  const userId = await requireInternalIdentity();
  const result = await operation(userId).catch(() => {
    diagnostic("administration.echec", "error");
    return "unavailable" as const;
  });
  if (result === "forbidden") {
    diagnostic("acces.refuse", "warn");
    redirect("/interne/acces?motif=interdit");
  }
  if (result === "saved" && success) diagnostic(success, "info");
  if (result === "email-unavailable") diagnostic("compte.email.echec", "warn");
  return result;
}

export async function saveManualConfirmation(reference: string, _previous: AdminResult, form: FormData): Promise<AdminResult> {
  const command = text(form, "command");
  const previous = text(form, "previous");
  if (!uuid.test(command) || (previous !== "" && !uuid.test(previous))) return "invalid";
  return mutate((userId) => requestManualConfirmation(userId, command, reference, previous || null));
}
