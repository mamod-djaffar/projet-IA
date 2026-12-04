import { connection } from "next/server";
import { readActiveCategories } from "@/lib/deposit/store";

export async function GET() {
  await connection();
  const headers = { "Cache-Control": "no-store" };
  try {
    return Response.json({ categories: await readActiveCategories() }, { headers });
  } catch {
    console.error("Impossible d’actualiser les catégories du dépôt.");
    return Response.json({ error: "unavailable" }, { status: 503, headers });
  }
}
