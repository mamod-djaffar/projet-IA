import "server-only";
import type { PoolClient } from "pg";
import { profileAccess, type InternalRole, type Profile } from "./contracts";
import { asInternalUser, readProfile } from "./store";

export type AdminResult = "idle" | "saved" | "invalid" | "duplicate" | "last-active" | "last-admin" |
  "missing" | "conflict" | "forbidden" | "unavailable" | "wait" | "email-unavailable";
export type TeamMember = Profile & { id: string; email: string };
export type ManagedCategory = { id: string; name: string; active: boolean };
export type TeamOperation = InternalRole | "enable" | "disable";
export type CategoryOperation = "add" | "rename" | "enable" | "disable";

function readAdmin<T>(userId: string, operation: (client: PoolClient) => Promise<T>) {
  return asInternalUser(userId, "read", async (client) =>
    profileAccess(await readProfile(client, userId), ["admin"]) === "allowed" ? await operation(client) : null);
}

export function readTeam(userId: string) {
  return readAdmin(userId, async (client) => (await client.query<TeamMember>("SELECT * FROM nova.list_team()")).rows);
}

export function readSettings(userId: string) {
  return readAdmin(userId, async (client) => {
    const { rows: categories } = await client.query<ManagedCategory>("SELECT id, name, active FROM nova.categories ORDER BY name, id");
    const { rows: contacts } = await client.query<{ email: string }>("SELECT email FROM nova.support_settings");
    return { categories, support: contacts[0]?.email ?? "" };
  });
}

function mutate(userId: string, sql: string, params: (string | boolean | null)[]) {
  return asInternalUser(userId, "write", async (client) => {
    const { rows: [row] } = await client.query<{ result: AdminResult }>(sql, params);
    return row.result;
  });
}

export function requestManualConfirmation(userId: string, command: string, reference: string, previous: string | null) {
  return mutate(userId, "SELECT nova.request_manual_confirmation($1, $2, $3) AS result", [command, reference, previous]);
}

export function changeTeamAccess(userId: string, target: string, role: InternalRole, state: "active" | "disabled", operation: TeamOperation) {
  return mutate(userId, "SELECT nova.change_team_access($1, $2, $3, $4) AS result", [target, role, state, operation]);
}

export function changeCategory(userId: string, category: ManagedCategory | null, operation: CategoryOperation, name: string) {
  return mutate(userId, "SELECT nova.change_category($1, $2, $3, $4, $5) AS result", [
    category?.id ?? null, operation, name, category?.name ?? null, category?.active ?? null,
  ]);
}

export function changeSupport(userId: string, email: string, previous: string) {
  return mutate(userId, "SELECT nova.change_support($1, $2) AS result", [email, previous || null]);
}
