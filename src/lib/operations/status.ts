import "server-only";
import { open } from "node:fs/promises";
import { databasePool } from "@/lib/database/pool";

type Queue = "ok" | "retard" | "incertain" | "echec";
const absent = { état: "indisponible", point: null } as const;

function instant(value: unknown) {
  if (typeof value !== "string") return NaN;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value ? date.getTime() : NaN;
}

export function backupStatus(receipt: unknown, now: number, failure: unknown = null) {
  const failed = failure && typeof failure === "object" && "failedAt" in failure ? instant(failure.failedAt) : NaN;
  if (failure !== null && (!Number.isFinite(failed) || failed > now)) return absent;
  const record = receipt && typeof receipt === "object" ? receipt as Record<string, unknown> : {};
  const from = instant(record.pointAt);
  const verified = instant(record.verifiedAt);
  const hasProof = Number.isFinite(from) && Number.isFinite(verified) && from <= verified && verified <= now;
  const point = hasProof ? new Date(from).toISOString() : null;
  if (Number.isFinite(failed) && (!hasProof || failed >= verified)) return { état: "echec", point } as const;
  if (!hasProof) return absent;
  return { état: now - from < 86_400_000 ? "ok" : "retard", point } as const;
}

async function readEvidence(path: string) {
  const file = await open(path, "r").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (!file) return null;
  try {
    const info = await file.stat();
    if (!info.isFile() || info.size === 0 || info.size > 4096) throw new Error("Preuve de sauvegarde illisible.");
    const buffer = Buffer.alloc(info.size + 1);
    const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
    if (bytesRead !== info.size) throw new Error("Lecture incomplète de la preuve de sauvegarde.");
    return JSON.parse(buffer.subarray(0, bytesRead).toString("utf8")) as unknown;
  } finally {
    await file.close();
  }
}

async function readBackup() {
  const path = process.env.NOVA_MONITOR_BACKUP_RECEIPT;
  if (!path) return absent;
  const [receipt, failure] = await Promise.all([readEvidence(path), readEvidence(`${path}.failure`)]);
  return backupStatus(receipt, Date.now(), failure);
}

async function readQueue() {
  const { rows: [row] } = await databasePool("operations").query<{ file: Queue }>(
    "SELECT nova.operational_queue_status() AS file",
  );
  const état = row?.file;
  if (état !== "ok" && état !== "retard" && état !== "incertain" && état !== "echec") return "indisponible";
  return état;
}

export async function operationalStatus() {
  const [file, sauvegarde] = await Promise.all([
    readQueue().catch(() => "indisponible" as const),
    readBackup().catch(() => absent),
  ]);
  return { file, sauvegarde };
}
