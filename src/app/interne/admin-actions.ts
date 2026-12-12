"use server";

import { redirect } from "next/navigation";
import { isEmail } from "@/lib/deposit/fields";
import { changeCategory, changeSupport, changeTeamAccess, readTeam, requestManualConfirmation, type AdminResult } from "@/lib/internal/admin";
import { areAccountEmailsEnabled, inviteTeamMember, sendPasswordRecovery } from "@/lib/internal/account-links";
import { finishLogin, reserveLogin } from "@/lib/internal/store";
import { headers } from "next/headers";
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

export async function saveTeamAccess(_previous: AdminResult, form: FormData): Promise<AdminResult> {
  const target = text(form, "target");
  const role = text(form, "role");
  const state = text(form, "state");
  const operation = text(form, "operation");
  if (!uuid.test(target) ||
      (state !== "active" && state !== "disabled") || (role !== "admin" && role !== "collaborator") ||
      (operation !== "admin" && operation !== "collaborator" && operation !== "disable" && operation !== "enable")) return "invalid";
  return mutate((userId) => changeTeamAccess(userId, target, role, state, operation), "compte.modifie");
}

export async function saveManualConfirmation(reference: string, _previous: AdminResult, form: FormData): Promise<AdminResult> {
  const command = text(form, "command");
  const previous = text(form, "previous");
  if (!uuid.test(command) || (previous !== "" && !uuid.test(previous))) return "invalid";
  return mutate((userId) => requestManualConfirmation(userId, command, reference, previous || null));
}

export async function saveTeamInvitation(_previous: AdminResult, form: FormData): Promise<AdminResult> {
  const email = text(form, "value").trim().toLowerCase();
  const role = text(form, "role");
  if (!isEmail(email) || email.length > 254 || (role !== "admin" && role !== "collaborator")) return "invalid";
  if (!areAccountEmailsEnabled()) return "email-unavailable";
  return mutate((userId) => inviteTeamMember(userId, email, role, text(form, "operation") === "retry"), "compte.modifie");
}

export async function saveTeamRecovery(_previous: AdminResult, form: FormData): Promise<AdminResult> {
  const target = text(form, "target");
  if (!uuid.test(target)) return "invalid";
  if (!areAccountEmailsEnabled()) return "email-unavailable";
  return mutate(async (userId) => {
    const team = await readTeam(userId);
    if (!team) return "forbidden";
    const member = team.find((item) => item.id === target && item.state === "active");
    if (!member) return "missing";
    const reservation = await reserveLogin(await headers(), member.email.toLowerCase(), true);
    if (reservation.retryAfter) return "wait";
    try {
      return await sendPasswordRecovery(userId, null, target) ? "saved" : "email-unavailable";
    } finally {
      await finishLogin(reservation.id, true);
    }
  });
}

export async function saveCategory(_previous: AdminResult, form: FormData): Promise<AdminResult> {
  const id = text(form, "target");
  const previous = text(form, "previous");
  const state = text(form, "state");
  const operation = text(form, "operation");
  if (operation !== "add" && operation !== "rename" && operation !== "enable" && operation !== "disable") return "invalid";
  const name = text(form, "value").trim().replace(/\s+/gu, " ");
  if (operation !== "disable" && (!name || Array.from(name).length > 120 || name.includes("\0"))) return "invalid";
  if (operation !== "add" && (!id || !previous || (state !== "active" && state !== "disabled"))) return "invalid";
  const category = operation === "add" ? null : { id, name: previous, active: state === "active" };
  return mutate((userId) => changeCategory(userId, category, operation, name), "categorie.modifiee");
}

export async function saveSupport(_previous: AdminResult, form: FormData): Promise<AdminResult> {
  const email = text(form, "value").trim();
  if (Array.from(email).length > 254 || !isEmail(email)) return "invalid";
  return mutate((userId) => changeSupport(userId, email, text(form, "previous")));
}
