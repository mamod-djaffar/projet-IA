import "server-only";
import { readFile } from "node:fs/promises";
import { isEmail } from "./fields";

const publicFields = ["controller", "controllerContact", "rightsEmail", "legalBasis", "recipients", "transfers", "retention", "rights"] as const;
export type PrivacyNotice = Record<typeof publicFields[number], string>;

export function approvedPrivacyNotice(value: unknown): PrivacyNotice | null {
  if (!value || typeof value !== "object" || !("approved" in value) || value.approved !== true) return null;
  const record = value as Record<string, unknown>;
  const entries = publicFields.map((key) => [key, typeof record[key] === "string" ? record[key].trim() : ""] as const);
  if (entries.some(([, content]) => !content || content.length > 2500 || content.includes("\0"))) return null;
  const notice = Object.fromEntries(entries) as PrivacyNotice;
  if (notice.rightsEmail.length > 254 || !isEmail(notice.rightsEmail)) return null;
  return notice;
}

export async function readPrivacyNotice(): Promise<PrivacyNotice | "challenge" | null> {
  const path = process.env.NOVA_PRIVACY_NOTICE_FILE;
  if (!path) return process.env.NOVA_PRIVACY_NOTICE_MODE === "challenge" ? "challenge" : null;
  const contents = await readFile(path, "utf8");
  if (contents.length > 20_000) throw new Error("Notice de confidentialité trop volumineuse.");
  const notice = approvedPrivacyNotice(JSON.parse(contents.replace(/^\uFEFF/, "")));
  if (!notice) throw new Error("Notice de confidentialité incomplète ou sans approbation.");
  return notice;
}
