import "server-only";
import { createHmac } from "node:crypto";
import { DatabaseError } from "pg";
import { clientAddress } from "@/lib/database/client-address";
import { databasePool } from "@/lib/database/pool";
import { isConfirmationState, type Category, type SubmissionResult, type Values } from "./fields";

export async function readActiveCategories() {
  const { rows } = await databasePool("deposit").query<Category>("SELECT id, name FROM nova.active_categories ORDER BY name");
  return rows;
}

export async function readSupportEmail() {
  const { rows } = await databasePool("deposit").query<{ email: string }>("SELECT email FROM nova.support_settings");
  const email = rows[0]?.email;
  if (!email) throw new Error("Contact de support absent.");
  return email;
}

export async function readPublicSettings() {
  const [categories, supportEmail] = await Promise.all([readActiveCategories(), readSupportEmail()]);
  return { categories, supportEmail };
}

export async function readConfirmationState(reference: string, key: string) {
  const { rows: [{ state }] } = await databasePool("deposit").query<{ state: unknown }>(
    "SELECT nova.read_confirmation_state($1, $2) AS state", [reference, key],
  );
  return isConfirmationState(state) ? state : null;
}

export function depositNetworkKey(headers: Headers) {
  const secret = process.env.NOVA_DEPOSIT_IP_SECRET;
  const ip = clientAddress(headers, process.env.NOVA_DEPOSIT_TRUST_PROXY === "1", secret);
  return createHmac("sha256", secret ?? "nova-depot-local").update(ip).digest("hex");
}

export async function saveDeposit(key: string, networkKey: string, values: Values) {
  try {
    const result = await databasePool("deposit").query<{ result: SubmissionResult | { status: "category" } }>(
      "SELECT nova.submit_request($1, $2, $3, $4, $5, $6, $7, $8) AS result",
      [key, networkKey, values.category, values.name, values.email.trim(),
        values.phone, values.subject, values.description],
    );
    return result.rows[0].result;
  } catch (error) {
    // Un rejet SQL de cette instruction unique annule ses écritures. En cas de perte
    // de connexion ou de résultat inconnu, la tentative doit rester récupérable.
    if (error instanceof DatabaseError && error.severity === "ERROR" &&
      error.code && !error.code.startsWith("08") && error.code !== "40003") {
      return { status: "failed" } as const;
    }
    throw error;
  }
}
