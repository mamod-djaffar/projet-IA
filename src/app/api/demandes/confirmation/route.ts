import { submissionKeyPattern } from "@/lib/deposit/fields";
import { readConfirmationState } from "@/lib/deposit/store";

const noCache = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return new Response(null, { status: 415, headers: noCache });
  }
  const data: unknown = await request.json().catch(() => null);
  if (!data || typeof data !== "object" || !("reference" in data) || !("key" in data) ||
      typeof data.reference !== "string" || !/^NS-[A-F0-9]{32}$/.test(data.reference) ||
      typeof data.key !== "string" || !submissionKeyPattern.test(data.key)) {
    return new Response(null, { status: 400, headers: noCache });
  }
  try {
    const state = await readConfirmationState(data.reference, data.key);
    return state === null
      ? new Response(null, { status: 404, headers: noCache })
      : Response.json({ state }, { headers: noCache });
  } catch {
    console.error("La vérification de l’état de l’email est indisponible.");
    return new Response(null, { status: 503, headers: noCache });
  }
}
