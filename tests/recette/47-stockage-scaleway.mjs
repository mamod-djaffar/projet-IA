import { execFile } from "node:child_process";
import { constants } from "node:fs";
import { access, readFile, writeFile } from "node:fs/promises";
import { delimiter, join } from "node:path";
import { promisify } from "node:util";
import { vérifierStockage } from "../../scripts/exploitation/verifier-stockage.mjs";

const exécuter = promisify(execFile);
const bucket = "nova-services-backups";
const endpoint = "https://s3.fr-par.scw.cloud";
const lecteur = "nova-backup-reader";
const écrivain = "nova-backup-writer";

export async function préparerStockageScaleway(dossier, clients, env) {
  const identité = process.env.NOVA_RECETTE_AGE_IDENTITY;
  const inspection = process.env.NOVA_BACKUP_INSPECTION_PROFILE ?? lecteur;
  if (process.platform !== "linux" || !identité) {
    throw new Error("La recette Scaleway exige Ubuntu et NOVA_RECETTE_AGE_IDENTITY.");
  }
  await access(identité, constants.R_OK);
  const outils = {
    ...Object.fromEntries(Object.entries(env).filter(([nom]) => !/^AWS_/i.test(nom))),
    PATH: [clients, env.PATH].join(delimiter),
  };
  const reçu = join(dossier, "recu.json");
  const service = join(dossier, "pg_service.conf");
  const archive = join(dossier, "archives.tar");

  async function lancer(étape, commande, paramètres, variables = {}) {
    try {
      return await exécuter(commande, paramètres, { env: { ...outils, ...variables }, timeout: 120_000 });
    } catch (error) {
      const code = typeof error.code === "number" ? error.code : "arrêt";
      const phase = /"event":"sauvegarde\.echec","phase":"(preparation|export|stockage|preuve)"/
        .exec(error.stderr ?? "")?.[1];
      throw new Error(`Échec du contrôle ${étape} (code ${code}${phase ? `, phase ${phase}` : ""}).`);
    }
  }

  const { stdout } = await lancer("clé age", "age-keygen", ["-y", identité]);
  const précontrôle = await vérifierStockage(bucket, inspection, (commande, paramètres) =>
    exécuter(commande, paramètres, { env: outils, timeout: 12_000 }),
  (action, motif) => console.error(`${action} : ${motif}`));
  console.log(JSON.stringify({ précontrôle }));
  if (!précontrôle.conforme) throw new Error("Le précontrôle Scaleway a refusé la configuration. Aucune archive déposée.");
  for (const profil of [lecteur, écrivain]) {
    await lancer(`lecture du bucket par ${profil}`, "aws", [
      "--no-cli-pager", "--profile", profil, "--region", "fr-par", "--endpoint-url", endpoint,
      "s3api", "list-objects-v2", "--bucket", bucket, "--prefix", "nova/",
      "--no-paginate", "--max-keys", "1", "--query", "KeyCount", "--output", "json",
    ]);
  }

  async function déposer(connexion) {
    await writeFile(service, "[recette_source]\nhost=127.0.0.1\nsslmode=disable\n", { mode: 0o600 });
    await lancer("export et écriture Scaleway", "bash", ["scripts/exploitation/sauvegarde.bash"], {
      ...connexion,
      PGSERVICEFILE: service,
      PGSERVICE: "recette_source",
      AWS_PROFILE: écrivain,
      AWS_REGION: "fr-par",
      NOVA_BACKUP_AGE_RECIPIENT: stdout.trim(),
      NOVA_BACKUP_BUCKET: bucket,
      NOVA_MONITOR_BACKUP_RECEIPT: reçu,
    });
    const preuve = JSON.parse(await readFile(reçu, "utf8"));
    const { pointAt, verifiedAt, objectKey, versionId, sha256 } = preuve;
    console.log(JSON.stringify({ archiveDéposée: true, pointAt, verifiedAt, objectKey, versionId, sha256 }));
    return preuve;
  }

  async function récupérer({ objectKey, versionId, sha256 }, base, rôles) {
    const { stdout: métadonnées } = await lancer("lecture de la version Scaleway", "aws", [
      "--no-cli-pager", "--profile", lecteur, "--region", "fr-par", "--endpoint-url", endpoint,
      "s3api", "get-object", "--bucket", bucket, "--key", objectKey, "--version-id", versionId,
      "--output", "json", archive,
    ]);
    const objet = JSON.parse(métadonnées);
    if (objet.VersionId !== versionId) {
      throw new Error("La version téléchargée ne concorde pas avec le reçu.");
    }
    await lancer("empreinte et intégrité", "bash", ["scripts/exploitation/verifier-archive.bash", archive, sha256, identité]);
    console.log(JSON.stringify({
      lectureVersionExacte: true, intégritéVérifiée: true, sseOne: objet.ServerSideEncryption === "AES256" ? "confirmé" : "à vérifier",
    }));
    await lancer("préparation de la restauration isolée", "bash", ["-o", "pipefail", "-c",
      'tar -xOf "$1" -- base.dump.age | age -d -i "$2" > "$3" && tar -xOf "$1" -- roles.sql.age | age -d -i "$2" > "$4"',
      "restauration", archive, identité, base, rôles]);
  }

  return { déposer, récupérer };
}
