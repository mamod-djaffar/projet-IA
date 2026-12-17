import { execFile } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { connect, createServer } from "node:net";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { createSecureContext, TLSSocket } from "node:tls";
import { promisify } from "node:util";

const require = createRequire(import.meta.url);
const migrations = new URL("../../supabase/migrations/", import.meta.url);
const execute = promisify(execFile);

function packageRecette(name) {
  const directory = process.env.NOVA_RECETTE_PGLITE_MODULES;
  return require(directory ? resolve(directory, name) : name);
}

export async function initialiser(db) {
  await db.exec(`
    CREATE SCHEMA auth;
    CREATE TABLE auth.users (
      id uuid PRIMARY KEY, email text, email_confirmed_at timestamptz,
      encrypted_password text, raw_user_meta_data jsonb
    );
    CREATE TABLE auth.identities (id uuid PRIMARY KEY);
    CREATE TABLE auth.sessions (id uuid PRIMARY KEY, user_id uuid NOT NULL, created_at timestamptz NOT NULL);
  `);
  await db.exec(await readFile(new URL("../../db/001-depot-public.sql", import.meta.url), "utf8"));
  for (const file of (await readdir(migrations)).filter((name) => name.endsWith(".sql")).sort()) {
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  }
  await db.exec("INSERT INTO nova.support_settings(email) VALUES ('support@example.test')");
}

export async function avecBaseJetable(exercice, snapshot) {
  const { PGlite } = packageRecette("@electric-sql/pglite");
  const db = new PGlite(snapshot ? { loadDataDir: snapshot } : undefined);
  try {
    if (!snapshot) await initialiser(db);
    return await exercice(db);
  } finally {
    await db.close();
  }
}

export async function avecTlsJetable(db, exercice) {
  const openssl = process.env.NOVA_RECETTE_OPENSSL_BIN || "openssl";
  const directory = await mkdtemp(resolve(tmpdir(), "nova-recette-tls-"));
  try {
    await execute(openssl, ["req", "-new", "-x509", "-nodes", "-newkey", "rsa:2048", "-days", "1",
      "-keyout", "server.key", "-out", "server.crt", "-subj", "/CN=localhost",
      "-addext", "subjectAltName=DNS:localhost"], { cwd: directory, windowsHide: true });
    const certificate = resolve(directory, "server.crt");
    const secureContext = createSecureContext({
      key: await readFile(resolve(directory, "server.key")), cert: await readFile(certificate),
    });
    return await avecConnexionJetable(db, async (dbUrl) => {
      const { port } = new URL(dbUrl);
      const sockets = new Set();
      const server = createServer((socket) => {
        sockets.add(socket);
        socket.on("close", () => sockets.delete(socket));
        socket.on("error", () => socket.destroy());
        function negotiate() {
          const request = socket.read(8);
          if (!request) return;
          socket.off("readable", negotiate);
          // La requête SSL de PostgreSQL précède l’ouverture de la connexion TLS.
          if (request.readUInt32BE(0) !== 8 || request.readUInt32BE(4) !== 80877103) return socket.destroy();
          socket.write("S");
          const secure = new TLSSocket(socket, { isServer: true, secureContext });
          const upstream = connect(Number(port), "127.0.0.1");
          secure.on("error", () => upstream.destroy());
          secure.on("close", () => upstream.destroy());
          upstream.on("error", () => secure.destroy());
          upstream.on("close", () => secure.destroy());
          secure.pipe(upstream).pipe(secure);
        }
        socket.on("readable", negotiate);
      });
      server.listen(0, "127.0.0.1");
      await once(server, "listening");
      try {
        const url = new URL(`postgresql://postgres@localhost:${server.address().port}/postgres`);
        url.searchParams.set("sslmode", "verify-full");
        url.searchParams.set("sslrootcert", certificate);
        return await exercice(url.href);
      } finally {
        for (const socket of sockets) socket.destroy();
        await new Promise((done) => server.close(done));
      }
    });
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 3 });
  }
}

export async function avecConnexionJetable(db, exercice) {
  const { PGLiteSocketServer } = packageRecette("@electric-sql/pglite-socket");
  const server = new PGLiteSocketServer({ db, port: 0, host: "127.0.0.1", maxConnections: 8 });
  try {
    await server.start();
    const address = server.getServerConn();
    if (!/^127\.0\.0\.1:[1-9]\d+$/.test(address)) throw new Error("La recette exige une base jetable sur le PC.");
    return await exercice(`postgresql://postgres@${address}/postgres`);
  } finally {
    await server.stop();
  }
}
