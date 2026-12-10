"use server";

import { redirect } from "next/navigation";
import { treatmentInput, type TreatmentResult } from "@/lib/internal/contracts";
import { requireInternalIdentity } from "@/lib/internal/session";
import { writeTreatment } from "@/lib/internal/store";

export async function saveTreatment(reference: string, _previous: TreatmentResult, form: FormData): Promise<TreatmentResult> {
  const userId = await requireInternalIdentity();
  const input = treatmentInput(form);
  if (input.status !== "valid") return input;
  const { version, target, comment } = input;

  const status = await writeTreatment(userId, reference, version, target, comment).catch(() => {
    console.error("Le traitement de la demande n’a pas pu être enregistré.");
    return "unavailable" as const;
  });
  if (status === "forbidden") redirect("/interne/acces");
  if (status === "missing") redirect(`/interne/demandes/${encodeURIComponent(reference)}`);
  if (status === "saved") return { status, version: version + 1 };
  if (status === "conflict") return { status, version };
  return { status };
}
