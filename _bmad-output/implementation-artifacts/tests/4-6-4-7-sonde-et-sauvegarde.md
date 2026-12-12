# Nova Services — Préparation de la sonde, des sauvegardes et de la restauration

## Sonde 4.6

La migration `supabase/migrations/20261210012000_operational_health.sql` accorde au rôle `nova_operational_reader` une fonction agrégée. Ce rôle ne peut pas lire les demandes ni réserver un envoi. Sur l’environnement autorisé, créer un compte de connexion séparé membre de ce rôle. Renseigner `NOVA_MONITOR_DATABASE_URL` avec TLS vérifié, `NOVA_MONITOR_SECRET` avec un secret dédié et `NOVA_MONITOR_BACKUP_RECEIPT` avec le chemin du reçu de sauvegarde.

Après application des migrations précédentes et de celle de la sonde, préparer une seule fois le compte suivant. Dans `psql`, utiliser `\password nova_operational_web` pour la saisie masquée.

```sql
CREATE ROLE nova_operational_web LOGIN NOBYPASSRLS;
GRANT nova_operational_reader TO nova_operational_web;
```

La tâche de surveillance prévue dans l’architecture exécute `node scripts/exploitation/sonder.mjs` toutes les cinq minutes avec `NOVA_MONITOR_ORIGIN` et le secret de la sonde. Elle appelle la route HTTPS `/api/exploitation/sante` en lecture. Un résultat normal donne `sonde.ok`. Une file en retard ou incertaine, un échec récent de sauvegarde, un reçu absent ou vieux de vingt-quatre heures ou davantage, une erreur de base ou une réponse indisponible donnent un code de sortie non nul et un événement sans données métier.

Le responsable technique et son suppléant relient ce résultat au canal privé retenu après accord. Ils vérifient que le premier résultat d’erreur ouvre une alerte, que les répétitions d’un même incident rejoignent cette alerte et que le retour à l’état normal la clôt. Ils consignent l’heure de début de l’incident et celle de réception par l’un d’eux. Le numéro, l’identifiant du canal et les secrets restent dans l’exploitation privée. [Planification des tâches Scaleway](https://www.scaleway.com/en/docs/serverless-jobs/how-to/manage-job-triggers/)

## Sauvegarde 4.7

Après autorisation, prévoir deux exécutions quotidiennes sur Ubuntu avec les clients PostgreSQL de la version de la base, `age`, OpenSSL, les outils système, Node.js et AWS CLI. Configurer un service PostgreSQL privé via `PGSERVICE` et son fichier de mot de passe réservé au compte de sauvegarde. Séparer la clé privée `age` du compte qui effectue le dépôt. Renseigner la clé publique `NOVA_BACKUP_AGE_RECIPIENT`, l’espace privé `NOVA_BACKUP_BUCKET` dans Scaleway Paris et `AWS_REGION=fr-par`. L’identité de dépôt a uniquement les droits du périmètre de sauvegarde et de vérification des versions.

La procédure prévoit un espace versionné, une protection Object Lock de 30 jours en mode **Compliance**, et une règle d’expiration cohérente avec cette protection. Confirmer ce mode avant configuration. Préparer un dossier de reçus non public, accessible en lecture par le compte de l’application via un groupe dédié. Le processus de sauvegarde doit hériter de ce groupe sur les nouveaux fichiers.

```bash
bash scripts/exploitation/sauvegarde.bash
```

Le script exporte la base complète et les rôles PostgreSQL dans deux flux chiffrés. L’export des rôles n’inclut pas les mots de passe des comptes de connexion PostgreSQL. La base complète comprend les tables Auth et les empreintes des mots de passe internes. Les archives locales contiennent les flux chiffrés. Le reçu est remplacé seulement après lecture de la version déposée et confirmation de sa taille et de sa protection. Il contient le point de données, l’heure de vérification, la clé de l’objet, son identifiant de version et l’empreinte SHA-256 de l’archive. Un échec après acquisition du verrou laisse le dernier reçu disponible et écrit un fichier voisin portant le suffixe `.failure`. Il contient uniquement l’heure d’échec. La sonde le signale dès le prochain contrôle, même avec un reçu récent. Un reçu vérifié postérieur rétablit l’état normal si le point est encore assez frais. [Export PostgreSQL](https://www.postgresql.org/docs/current/app-pgdump.html) · [Rôles PostgreSQL](https://www.postgresql.org/docs/current/app-pg-dumpall.html) · [Object Lock Scaleway](https://www.scaleway.com/en/docs/object-storage/data-protection/object-lock/)

## Restauration isolée

1. Consigner le début d’incident et l’heure de prise en charge. Préparer une base distincte et un serveur de recette avec l’accès interne fermé. Couper les deux fonctions email et le SMTP sortant pour l’exercice. Vérifier la destination avant toute commande d’écriture.
2. Prendre le reçu correspondant au point choisi. Télécharger l’objet et la version exacts, comparer l’empreinte SHA-256 et vérifier les deux membres chiffrés `base.dump.age` et `roles.sql.age`. Déchiffrer et examiner les rôles en privé. Réconcilier les rôles déjà présents dans le socle Supabase, puis créer les rôles manquants et restaurer leurs rattachements. Reconstituer les secrets de connexion via l’inventaire séparé.
3. Restaurer l’export dans la base vide de recette, en arrêtant l’exercice à la première erreur. Vérifier les catégories et le contact, une demande et son historique, les profils et les sessions, puis un dépôt et un traitement. Vérifier que les envois restent coupés.
4. Réappliquer depuis le registre indépendant les suppressions, désactivations et diminutions de droits postérieures au point choisi. Rapprocher les envois restaurés avec leur résultat chez le prestataire. Garder les accès fermés si les traces sont incomplètes ou si un contrôle échoue. Une confirmation incertaine reste en attente.
5. Consigner le dernier point cohérent récupéré et l’heure de retour vérifié. Comparer aux objectifs de 24 h de perte maximale et d’un jour ouvré après prise en charge. Communiquer le résultat au référent et conserver les preuves dans l’espace privé.

Après avoir préparé les valeurs du reçu, récupérer la version attendue et exécuter le contrôle préalable avant toute écriture. Utiliser un nouveau dossier isolé et un compte de lecture du stockage distinct du compte applicatif.

```bash
aws --endpoint-url https://s3.fr-par.scw.cloud s3api get-object \
  --bucket "$ARCHIVE_BUCKET" --key "$OBJECT_KEY" --version-id "$OBJECT_VERSION" archives.tar &&
bash scripts/exploitation/verifier-archive.bash archives.tar "$ARCHIVE_SHA256" "$CLE_PRIVEE_RESTAURATION"
```

Le contrôle compare l’empreinte au reçu, exige exactement les deux membres attendus et vérifie leur déchiffrement complet. Il demande à `pg_restore` de lire la liste de l’export en flux. Il ne se connecte à aucune base et ne crée aucun fichier déchiffré. Une erreur laisse la restauration en attente.

Après la réussite du contrôle, extraire les deux membres chiffrés dans le dossier isolé et examiner les rôles en privé. Après revue, restaurer sur le service isolé vérifié. Activer `pipefail` pour propager aussi un échec du déchiffrement.

```bash
set -o pipefail
tar -xf archives.tar -- base.dump.age roles.sql.age
age --decrypt -i "$CLE_PRIVEE_RESTAURATION" base.dump.age |
  PGSERVICE=nova_restauration pg_restore --no-password --exit-on-error --single-transaction --dbname='service=nova_restauration'
```

## Essais réalisés localement

- La sonde a refusé un secret manquant, erroné ou partagé avec le travailleur email. Elle distingue une file saine, un retard, un envoi bloqué et l’acheminement incertain après vingt-quatre heures. Les tests de droits confirment les refus directs. Aucun appel n’a changé la file ni déclenché un email.
- Avec des outils simulés, le script de sauvegarde a écrit un reçu après un stockage vérifié. Les échecs de l’export, de l’envoi à l’espace de stockage, de la protection et de la version ont conservé le reçu précédent.
- Le banc de restauration a réappliqué une suppression, une désactivation et une réduction de rôle. Il a vérifié le dépôt et le traitement après reprise. Les preuves d’un espace Scaleway réel, du chiffrement avec les clés retenues et de la restauration hébergée restent à recueillir.
- Le 12 décembre 2026, le script de sauvegarde a utilisé le véritable exécutable `age` 1.4.0, contrôlé par l’empreinte officielle GitHub. Les exports et le stockage étaient simulés. L’empreinte de l’archive concorde avec le reçu. Les deux fichiers chiffrés ont rendu exactement leurs contenus fictifs avec la bonne clé et ont refusé une autre clé. Les clés ont été créées pour le test et retirées avec le dossier temporaire. [Distribution age](https://github.com/FiloSottile/age/releases/tag/v1.4.0)
- Le contrôle préalable a accepté l’archive fictive valide et refusé une empreinte différente, une autre clé et une archive à laquelle il manque un membre. Le chiffrement utilisait le véritable exécutable `age`. La lecture de l’inventaire par `pg_restore` était simulée pour le banc. La preuve avec un export PostgreSQL réel reste à recueillir sur l’environnement isolé.

Pour rejouer uniquement la preuve du chiffrement avec une copie portable de `age`, renseigner le dossier des deux exécutables, puis préciser Git Bash sous Windows.

```powershell
$env:NOVA_RECETTE_AGE_BIN = 'C:/chemin/vers/age'
$env:NOVA_RECETTE_BASH = 'C:/Program Files/Git/bin/bash.exe'
node --test tests/recette/47-sauvegarde.test.mjs
```
