import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { appendFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { Client } from "pg";
import { initialiser } from "./base-jetable.mjs";
import { préparerStockageScaleway } from "./47-stockage-scaleway.mjs";

const exécuter = promisify(execFile);
const suffixe = process.platform === "win32" ? ".exe" : "";

async function portLocal() {
  const réservation = createServer();
  réservation.listen(0, "127.0.0.1");
  await once(réservation, "listening");
  const { port } = réservation.address();
  await new Promise((done, fail) => réservation.close((error) => error ? fail(error) : done()));
  return port;
}

export async function avecRestaurationNative(bin, exercice, { stockageScaleway = false } = {}) {
  const clients = process.env.NOVA_RECETTE_PG_CLIENT_BIN || bin;
  const dossier = await mkdtemp(join(tmpdir(), "nova-restauration-47-"));
  const env = Object.fromEntries(Object.entries(process.env).filter(([nom]) => !/^PG/i.test(nom)));
  const secrets = [];

  async function lancer(outil, paramètres, connexion = {}) {
    try {
      const outilsServeur = outil === "initdb" || outil === "pg_ctl";
      return await exécuter(join(outilsServeur ? bin : clients, outil + suffixe), paramètres, {
        env: { ...env, ...connexion }, windowsHide: true, timeout: 35_000,
      });
    } catch (error) {
      let détail = error.stderr ?? "";
      for (const secret of secrets) détail = détail.replaceAll(secret, "[masqué]");
      throw new Error(`Le programme PostgreSQL ${outil} a échoué (${error.code ?? "arrêt"}). ${détail.trim()}`);
    }
  }

  async function avecInstance(nom, action) {
    const port = await portLocal();
    const data = join(dossier, nom);
    const motDePasse = randomBytes(32).toString("hex");
    secrets.push(motDePasse);
    const fichierMotDePasse = join(dossier, `${nom}.pwd`);
    await writeFile(fichierMotDePasse, motDePasse + "\n", { mode: 0o600 });
    try {
      await lancer("initdb", ["-D", data, "-U", nom, "--pwfile", fichierMotDePasse,
        "--auth=scram-sha-256", "--encoding=UTF8", "--no-locale"]);
    } finally { await rm(fichierMotDePasse, { force: true }); }
    await appendFile(join(data, "postgresql.conf"), `\nlisten_addresses = '127.0.0.1'\nport = ${port}\nunix_socket_directories = ''\n`);
    const connexion = { PGHOST: "127.0.0.1", PGPORT: String(port), PGUSER: nom, PGDATABASE: "postgres",
      PGPASSWORD: motDePasse, PGSSLMODE: "disable", PGCONNECT_TIMEOUT: "3" };
    const client = new Client({ host: connexion.PGHOST, port, user: nom, database: "postgres", password: motDePasse,
      ssl: false, connectionTimeoutMillis: 3000, query_timeout: 8000 });
    let démarré = false;
    try {
      await lancer("pg_ctl", ["-D", data, "-l", join(dossier, `${nom}.log`), "-w", "-t", "15", "start"]);
      démarré = true;
      await client.connect();
      const base = { query: client.query.bind(client), exec: (sql) => client.query(sql) };
      return await action(base, connexion);
    } finally {
      try { await client.end(); }
      finally {
        // pg_ctl peut perdre son délai d’attente après la création du processus serveur.
        const pid = await readFile(join(data, "postmaster.pid"), "utf8").catch((error) => {
          if (error.code === "ENOENT") return "";
          throw error;
        });
        if (démarré || pid) await lancer("pg_ctl", ["-D", data, "-m", "fast", "-w", "-t", "15", "stop"]);
      }
    }
  }

  const archive = join(dossier, "base.dump");
  const rôles = join(dossier, "roles.sql");
  try {
    const stockage = stockageScaleway ? await préparerStockageScaleway(dossier, clients, env) : null;
    let preuve;
    await avecInstance("recette_source", async (source, connexion) => {
      await initialiser(source);
      await exercice(source, async () => {
        if (stockage) {
          preuve = await stockage.déposer(connexion);
          return preuve;
        }
        const precontrole = fileURLToPath(new URL("../../scripts/exploitation/precontrole-export-supabase.sql", import.meta.url));
        const { stdout } = await lancer("psql", ["--no-password", "--no-psqlrc", "--quiet",
          "--tuples-only", "--no-align", "--file", precontrole], connexion);
        if (!/^auth\|[1-9]\d*\|0\|0\|0\r?\nnova\|[1-9]\d*\|0\|0\|0$/.test(stdout.trim())) {
          throw new Error("Le précontrôle PostgreSQL natif de l’export n’a pas confirmé le périmètre attendu.");
        }
        await lancer("pg_dump", ["--no-password", "--format=custom", "--file", archive], connexion);
        await lancer("pg_dumpall", ["--no-password", "--roles-only", "--no-role-passwords", "--file", rôles], connexion);
      }, (vérifier) => avecInstance("recette_reprise", async (restaurée, destination) => {
        if (stockage) await stockage.récupérer(preuve, archive, rôles);
        await lancer("psql", ["--no-password", "--no-psqlrc", "--set", "ON_ERROR_STOP=1", "--file", rôles], destination);
        await lancer("pg_restore", ["--no-password", "--exit-on-error", "--single-transaction", "--dbname", "postgres", archive], destination);
        const url = new URL(`postgresql://127.0.0.1:${destination.PGPORT}/postgres?sslmode=disable`);
        url.username = destination.PGUSER;
        url.password = destination.PGPASSWORD;
        await vérifier(restaurée, url);
      }));
    });
  } finally { await rm(dossier, { recursive: true, force: true, maxRetries: 3 }); }
}
