import "server-only";
import { asInternalUser } from "./store";

export type AdminResult = "idle" | "saved" | "invalid" | "duplicate" | "last-active" | "last-admin" |
  "missing" | "conflict" | "forbidden" | "unavailable" | "wait" | "email-unavailable";

function mutate(userId: string, sql: string, params: (string | boolean | null)[]) {
  return asInternalUser(userId, "write", async (client) => {
    const { rows: [row] } = await client.query<{ result: AdminResult }>(sql, params);
    return row.result;
  });
}

export function requestManualConfirmation(userId: string, command: string, reference: string, previous: string | null) {
  return mutate(userId, "SELECT nova.request_manual_confirmation($1, $2, $3) AS result", [command, reference, previous]);
}
