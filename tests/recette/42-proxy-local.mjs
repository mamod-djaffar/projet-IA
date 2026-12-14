import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { get } from "node:https";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as pause } from "node:timers/promises";
import { promisify } from "node:util";

const exécuter = promisify(execFile);
const dossier = await mkdtemp(join(tmpdir(), "nova-nginx-recette-"));
const nginx = process.env.NOVA_RECETTE_NGINX_BIN;
const openssl = process.env.NOVA_RECETTE_OPENSSL_BIN || "openssl";
const projet = resolve(fileURLToPath(new URL("../..", import.meta.url))).replaceAll("\\", "/");
const marqueur = "jeton-fictif-nova-a-exclure-des-journaux";
let proxy;

function écouterLocal(serveur) {
  serveur.listen(0, "127.0.0.1");
  return once(serveur, "listening");
}

async function fermer(serveur) {
  if (serveur.listening) await new Promise((done, fail) => serveur.close((error) => error ? fail(error) : done()));
}

function lireHTTPS(adresse, certificat, headers) {
  return new Promise((done, fail) => {
    const requête = get(adresse, { ca: certificat, headers, signal: AbortSignal.timeout(3000) }, async (réponse) => {
      try {
        const morceaux = [];
        for await (const morceau of réponse) morceaux.push(morceau);
        done({ statut: réponse.statusCode, corps: JSON.parse(Buffer.concat(morceaux)) });
      } catch (error) { fail(error); }
    });
    requête.on("error", fail);
  });
}

const témoin = createServer((req, res) => {
  assert.equal(req.method, "GET");
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ adresse: req.headers["x-real-ip"], transfert: req.headers["x-forwarded-for"],
    protocole: req.headers["x-forwarded-proto"], host: req.headers.host, hôteTransmis: req.headers["x-forwarded-host"],
    portTransmis: req.headers["x-forwarded-port"], forwarded: req.headers.forwarded ?? null }));
});

try {
  if (!nginx) throw new Error("NOVA_RECETTE_NGINX_BIN doit désigner un exécutable Nginx vérifié.");
  await Promise.all([mkdir(join(dossier, "logs")), mkdir(join(dossier, "temp"))]);
  await exécuter(openssl, ["req", "-x509", "-nodes", "-newkey", "rsa:2048", "-days", "1", "-subj", "/CN=127.0.0.1",
    "-addext", "subjectAltName=IP:127.0.0.1", "-keyout", "local.key", "-out", "local.crt"], { cwd: dossier });
  await écouterLocal(témoin);
  const réservationHTTP = createServer();
  const réservationHTTPS = createServer();
  await Promise.all([écouterLocal(réservationHTTP), écouterLocal(réservationHTTPS)]);
  const http = réservationHTTP.address().port;
  const https = réservationHTTPS.address().port;
  await Promise.all([fermer(réservationHTTP), fermer(réservationHTTPS)]);
  const origine = `https://127.0.0.1:${https}`;
  await writeFile(join(dossier, "nginx.conf"), `
daemon off;
master_process off;
pid logs/nginx.pid;
error_log logs/error.log crit;
events {}
http {
  client_body_temp_path temp/client_body;
  proxy_temp_path temp/proxy;
  fastcgi_temp_path temp/fastcgi;
  uwsgi_temp_path temp/uwsgi;
  scgi_temp_path temp/scgi;
  include "${projet}/scripts/exploitation/nginx-nova-journal.conf";
  access_log logs/access.log nova_sans_parametres;
  server {
    listen 127.0.0.1:${http};
    return 308 ${origine}$request_uri;
  }
  server {
    listen 127.0.0.1:${https} ssl;
    server_name 127.0.0.1;
    ssl_certificate local.crt;
    ssl_certificate_key local.key;
    location / {
      include "${projet}/scripts/exploitation/nginx-nova-proxy.conf";
      proxy_pass http://127.0.0.1:${témoin.address().port};
    }
  }
}`);
  const paramètres = ["-p", `${dossier.replaceAll("\\", "/")}/`, "-c", "nginx.conf"];
  await exécuter(nginx, [...paramètres, "-t"], { windowsHide: true });
  proxy = spawn(nginx, paramètres, { stdio: "ignore", windowsHide: true });
  await once(proxy, "spawn");
  const adresseHTTP = `http://127.0.0.1:${http}/`;
  let redirection;
  for (let tentative = 0; tentative < 25 && !redirection; tentative++) {
    redirection = await fetch(adresseHTTP, { redirect: "manual", signal: AbortSignal.timeout(1000) }).catch(() => undefined);
    if (!redirection) await pause(120);
  }
  assert.equal(redirection?.status, 308);
  assert.equal(redirection.headers.get("location"), `${origine}/`);
  await redirection.body?.cancel();
  const certificat = await readFile(join(dossier, "local.crt"));
  const adresse = `${origine}/connexion/mot-de-passe?token_hash=${marqueur}`;
  await assert.rejects(lireHTTPS(adresse, undefined), { code: "DEPTH_ZERO_SELF_SIGNED_CERT" });
  const reçu = await lireHTTPS(adresse, certificat, {
    "X-Real-IP": "192.0.2.10", "X-Forwarded-For": "192.0.2.11", "X-Forwarded-Proto": "http",
    "X-Forwarded-Host": "exemple.test", Forwarded: "for=192.0.2.12",
  });
  assert.deepEqual(reçu, { statut: 200, corps: { adresse: "127.0.0.1", transfert: "127.0.0.1", protocole: "https",
    host: "127.0.0.1", hôteTransmis: "127.0.0.1", portTransmis: String(https), forwarded: null } });
  const journal = await readFile(join(dossier, "logs/access.log"), "utf8");
  assert.match(journal, /\bGET 308\b/);
  assert.match(journal, /\bGET 200\b/);
  assert.doesNotMatch(journal, /token_hash|jeton-fictif|connexion\/mot-de-passe/);
  const { stderr: version } = await exécuter(nginx, ["-v"], { windowsHide: true });
  console.log(JSON.stringify({ Nginx: version.trim(), portée: "boucle locale et serveur témoin", redirectionHTTPS: true,
    certificatVérifié: true, adresseClientRemplacée: true, jetonHorsJournalAccès: true }));
} finally {
  if (proxy?.pid && proxy.exitCode === null && proxy.signalCode === null) {
    const terminé = once(proxy, "exit");
    proxy.kill();
    await terminé;
  }
  témoin.closeAllConnections();
  await fermer(témoin);
  await rm(dossier, { recursive: true, force: true, maxRetries: 3 });
}
