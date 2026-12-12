import { createServer } from "node:http";

const secret = process.env.NOVA_MONITOR_SECRET;
if (!secret || secret.length < 32) throw new Error("Configurer le secret de sonde dans .env.local.");

// Ce serveur de recette n’accède ni aux demandes, ni à Supabase, ni à TEM.
createServer((request, response) => {
  const allowed = request.method === "GET" && request.url === "/api/exploitation/sante" &&
    request.headers.authorization === `Bearer ${secret}`;
  if (!allowed) {
    response.writeHead(404, { "Cache-Control": "no-store" }).end();
    return;
  }
  response.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  response.end(JSON.stringify({ file: "ok", sauvegarde: { état: "ok" } }));
}).listen(0, "127.0.0.1", function () {
  console.log(`Sonde fictive : http://127.0.0.1:${this.address().port}`);
});
