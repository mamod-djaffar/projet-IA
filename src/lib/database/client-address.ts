import "server-only";
import { isIP } from "node:net";

export function clientAddress(headers: Headers, trustedProxy: boolean, secret?: string) {
  if (process.env.NODE_ENV === "production" && (!trustedProxy || !secret)) {
    throw new Error("Configuration du réseau client absente.");
  }
  // En production, Nginx remplace cet en-tête et le port Next.js reste privé.
  const address = trustedProxy ? headers.get("x-real-ip") ?? "" : "127.0.0.1";
  if (!isIP(address)) throw new Error("Adresse réseau du client indisponible.");
  return address;
}
