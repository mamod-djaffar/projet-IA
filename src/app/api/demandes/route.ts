import { readValues, validate, type SubmissionResult } from "@/lib/deposit/fields";
import { depositNetworkKey, saveDeposit } from "@/lib/deposit/store";

function respond(result: SubmissionResult, status: number) {
  return Response.json(result, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return respond({ status: "unavailable" }, 415);
  }
  let data: unknown;
  try {
    data = await request.json();
  } catch {
    return respond({ status: "unavailable" }, 400);
  }
  if (typeof data !== "object" || data === null || !("key" in data) || !("values" in data)) {
    return respond({ status: "unavailable" }, 400);
  }
  const { key } = data;
  const values = readValues(data.values);
  if (typeof key !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(key) || !values) {
    return respond({ status: "unavailable" }, 400);
  }
  const errors = validate(values);
  if (Object.keys(errors).length) return respond({ status: "invalid", errors }, 422);

  try {
    const result = await saveDeposit(key, depositNetworkKey(request.headers), values);
    switch (result.status) {
      case "ok": return respond(result, 200);
      case "category":
        return respond({
          status: "invalid", categoryUnavailable: true,
          errors: { category: "Cette catégorie n’est plus disponible. Choisissez une catégorie active." },
        }, 422);
      case "limited": return respond(result, 429);
      case "conflict": return respond(result, 409);
      case "failed":
        console.error("La base a refusé le dépôt.");
        return respond(result, 503);
      default: return respond({ status: "unavailable" }, 503);
    }
  } catch {
    console.error("Le serveur n’a pas pu terminer le dépôt.");
    return respond({ status: "unavailable" }, 503);
  }
}
