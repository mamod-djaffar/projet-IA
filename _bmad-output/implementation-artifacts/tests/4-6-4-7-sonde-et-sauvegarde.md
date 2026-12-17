# Nova Services — Préparation de la sonde, des sauvegardes et de la restauration

| Story | Preuves acquises | Validation restante |
|---|---|---|
| 2.2 | Suivi fournisseur et rapprochement validés à l’écran. Migration de l’échec définitif appliquée et contrôlée. La route Nova a produit les états attendus sur base jetable avec un relais simulé. | Réception réelle de l’alerte et du rétablissement liés à l’échec définitif. |
| 4.6 | Healthchecks a envoyé l’alerte aux deux boîtes sur la sonde fictive, en 7 min 30 s. La notification de rétablissement a aussi été reçue dans les deux boîtes. Le parcours de la route Nova est vérifié séparément avec un relais simulé. | Réception et délai via Nova, exercice d’incident et surveillance de l’hébergement, avec canal, responsable et suppléant désignés. |
| 4.7 | Véritable export et chiffrement sur données fictives, inventaire lu par `pg_restore`. Le banc de reprise a éprouvé les retraits d’accès et la suppression. | Stockage protégé, deux points par jour, clés d’exploitation, restauration complète isolée et délais réels. |

Le 14 décembre 2026, la restauration complète a aussi réussi entre deux instances natives PostgreSQL 18.7 isolées. Les clients `pg_dump`, `pg_dumpall`, `psql` et `pg_restore` ont réellement transféré la base et les rôles sans mots de passe. Le banc a vérifié une demande conservée, une suppression réappliquée, un compte désactivé, un rôle réduit, zéro réservation d’envoi incertain et la reprise du dépôt et du traitement. Le banc SQL a pris environ 48 secondes. Le stockage, le chiffrement avec les clés retenues et les délais sur la cible restent à mesurer.

Un second essai a vérifié C2 dans Edge, sur une copie Next.js pointant vers la base restaurée. Un collaborateur s’est connecté, a retrouvé le dépôt original, a passé la demande à En cours et a retrouvé la transition dans l’historique. Un nouveau dépôt a généré une référence distincte. Les envois étaient désactivés et la base n’a enregistré aucune tentative. Auth était simulé localement. Les deux essais couvrent la restauration locale, y compris les écrans. Ils ne mesurent pas les délais sur la cible ni la protection de son stockage.

Pour ce seul banc, `NOVA_RECETTE_PG_BIN` désigne le dossier de `initdb` et `pg_ctl`. Si les clients PostgreSQL de même version sont dans un autre dossier, l’indiquer par `NOVA_RECETTE_PG_CLIENT_BIN`. Les instances écoutent uniquement sur `127.0.0.1` et sont arrêtées à la fin de l’essai.

```powershell
node tests/recette/47-restauration.mjs
node tests/recette/35-support-navigateur.mjs --restauration-ecran
```

## Sonde 4.6

La migration `supabase/migrations/20261210012000_operational_health.sql` accorde au rôle `nova_operational_reader` une fonction agrégée. Ce rôle ne peut pas lire les demandes ni réserver un envoi. Sur l’environnement autorisé, créer un compte de connexion séparé membre de ce rôle. Renseigner `NOVA_MONITOR_DATABASE_URL` avec TLS vérifié, `NOVA_MONITOR_SECRET` avec un secret dédié et `NOVA_MONITOR_BACKUP_RECEIPT` avec le chemin du reçu de sauvegarde.

Après application des migrations précédentes et de celle de la sonde, préparer une seule fois le compte suivant. Dans `psql`, utiliser `\password nova_operational_web` pour la saisie masquée.

```sql
CREATE ROLE nova_operational_web LOGIN NOBYPASSRLS;
GRANT nova_operational_reader TO nova_operational_web;
```

La tâche de surveillance prévue dans l’architecture exécute `node scripts/exploitation/sonder.mjs` toutes les cinq minutes avec `NOVA_MONITOR_ORIGIN` et le secret de la sonde. Elle appelle la route HTTPS `/api/exploitation/sante` en lecture. Un résultat normal donne `sonde.ok`. Une file en retard ou incertaine, un échec récent de sauvegarde, un reçu absent ou vieux de vingt-quatre heures ou davantage, une erreur de base ou une réponse indisponible donnent un code de sortie non nul et un événement sans données métier.

Le responsable technique et son suppléant relient ce résultat au canal privé retenu après accord. Ils vérifient que le premier résultat d’erreur ouvre une alerte, que les répétitions d’un même incident rejoignent cette alerte et que le retour à l’état normal la clôt. Ils consignent l’heure de début de l’incident et celle de réception par l’un d’eux. Le numéro, l’identifiant du canal et les secrets restent dans l’exploitation privée. [Planification des tâches Scaleway](https://www.scaleway.com/en/docs/serverless-jobs/how-to/manage-job-triggers/)

### Échec définitif d’un email ou expiration de la confirmation (2.2 et 4.6)

Mamod a déjà appliqué et contrôlé `supabase/migrations/20261212090000_operational_confirmation_failures.sql` sur Supabase en recette. Le banc isolé installe lui-même les migrations dans sa base jetable. Les commandes ci-dessous conservent la procédure de mise en place pour un autre environnement.

Dans le `psql` administrateur déjà connecté en TLS au projet de recette, vérifier les objets et le rôle. Les cinq colonnes suivantes doivent être vraies.

```sql
SELECT
  to_regclass('nova.confirmation_alerts') IS NOT NULL AS alertes,
  to_regclass('nova.confirmation_queue') IS NOT NULL
    AND to_regclass('nova.confirmation_attempts') IS NOT NULL AS file,
  to_regprocedure('nova.operational_queue_status()') IS NOT NULL AS fonction,
  coalesce(has_function_privilege(
    to_regrole('nova_operational_web')::oid,
    to_regprocedure('nova.operational_queue_status()')::oid, 'EXECUTE'
  ), false) AS acces_sonde,
  to_regclass('nova.confirmation_alerts_by_terminal_date') IS NULL AS index_absent;
```

Si l’index existe, passer directement au contrôle après application. Les autres prérequis doivent être vrais avant l’exécution.

```text
\set ON_ERROR_STOP on
\i 'C:/Users/arago/Desktop/projet-IA/supabase/migrations/20261212090000_operational_confirmation_failures.sql'
```

Dans le SQL Editor Supabase, lancer le même SELECT puis ouvrir le fichier SQL entier dans un nouvel onglet du projet de recette. Après l’exécution, attendre le `COMMIT` et vérifier en lecture seule.

```sql
SELECT
  coalesce((
    SELECT indisvalid FROM pg_catalog.pg_index
    WHERE indexrelid = to_regclass('nova.confirmation_alerts_by_terminal_date')
  ), false) AS index_pret,
  coalesce(position(
    'THEN ''echec''' IN pg_get_functiondef(to_regprocedure('nova.operational_queue_status()'))
  ) > 0, false) AS fonction_mise_a_jour,
  has_function_privilege(
    'nova_operational_web', 'nova.operational_queue_status()', 'EXECUTE'
  ) AS sonde_autorisee;
```

Attendu sur le projet de recette doté de `nova_operational_web` : `t | t | t`. Une alerte d’échec définitif ou d’expiration enregistrée depuis moins de quinze minutes produit l’état agrégé `echec` et une réponse HTTP `503`, sauf si un état incertain est déjà prioritaire. Cette fenêtre couvre les passages de la sonde prévue toutes les cinq minutes. L’alerte interne reste dans l’historique après la fin de la fenêtre. La sonde ne transmet ni référence ni adresse au canal. La fin du signal renseigne l’état agrégé et ne prouve pas qu’un email en échec a été livré.

Mamod confirme l’application de cette migration sur Supabase en recette et la conformité des contrôles. Cette preuve est acquise. La recette guidée ci-dessous utilise sa propre base jetable.

Sur l’environnement isolé, provoquer un résultat définitif fictif avec le transport d’envoi coupé, puis vérifier `503` et `file: echec`, l’arrivée de l’alerte privée et l’historique administrateur. Choisir un moment où la sonde et le canal sont normaux avant l’exercice pour distinguer cette alerte des alertes précédentes. La recette pédagogique Healthchecks sur sonde fictive couvre la réception du signal générique. Il reste à observer l’alerte déclenchée depuis la véritable route Nova sur l’environnement retenu.

Preuve locale sur base fictive, application Next.js et relais simulé le 12 décembre 2026. La route a renvoyé `503` avec `file: echec`, puis le relais a reçu un signal sans corps ni en-tête d’autorisation. La tentative fictive n’avait aucun identifiant de prestataire. Le banc SQL confirme aussi une alerte en cas d’expiration, la conservation de la trace après quinze minutes et le cloisonnement des droits du rôle opérationnel.

```powershell
node tests/recette/35-support-navigateur.mjs --sonde-echec-email
```

#### Contrôle de la vraie sonde et recette guidée

`node --env-file=.env.local scripts/exploitation/sonder.mjs --verifier-sonde` lit la route Nova sans signaler au relais. Attendu avant de raccorder la surveillance continue : `sonde.ok`, file et sauvegarde à `ok`. Sur le projet local connecté à Supabase, la sonde a renvoyé `retard` et `indisponible` lors du contrôle du 12 décembre. Garder le contrôle de surveillance continue en pause jusqu’au retour à un état sain. Le reçu de sauvegarde doit provenir d’une sauvegarde vérifiée.

Le 14 décembre, un nouveau relevé en lecture seule sur le Next.js local connecté à Supabase a indiqué `file: incertain`, `sauvegarde: indisponible`, code `1`. Aucun chemin de reçu de sauvegarde n’est configuré dans `.env.local`. L’état de la file est agrégé. Il peut correspondre à un résultat incertain, un envoi bloqué depuis cinq minutes ou une acceptation de plus de vingt-quatre heures sans résultat final. Ce relevé ne désigne aucune demande. Garder la surveillance continue en pause, rapprocher les résultats de confirmations sans renvoi et attendre un reçu de sauvegarde vérifié avant de raccorder la surveillance continue. Le contrôle pédagogique reste distinct. Aucun signal ni email n’a été envoyé pour ce relevé.

Depuis la racine du dépôt, lancer la recette dans un seul PowerShell. Le script utilise le contrôle **Hobbyist dédié à la recette**. Il ouvre la vraie route Nova sur une copie locale et une base jetable. Les emails de confirmation et de compte sont désactivés.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\tests\recette\46-recette-alertes.ps1
```

Saisir l’URL UUID privée en mode masqué. Le script prépare l’origine et le secret fictifs, transmet les signaux `ok → echec → ok` et ferme son serveur de recette. À chacune des deux demandes, saisir `2` pour Proton et Yahoo, `P` pour Proton seul, `Y` pour Yahoo seul ou `0` si aucun message n’est arrivé. Le relevé indique l’heure de départ UTC et le délai jusqu’à la confirmation, qui donne une borne haute du délai de réception si les deux boîtes sont confirmées. La cible est de quinze minutes. L’URL reste en mémoire pendant la séance et le fichier `.env.local` reste intact.

Le premier signal sain reprend un contrôle en pause si le réglage de reprise automatique est actif. Après la séance, remettre le contrôle en pause depuis le tableau de bord. L’URL de signal ne donne pas le droit de mettre le contrôle en pause avec l’API de gestion. [Reprise après un signal](https://healthchecks.io/docs/configuring_checks/#filtering-rules) · [API de gestion](https://healthchecks.io/docs/api/#pause-monitoring-of-a-check)

Le 12 décembre 2026 à 19 h 47, Next.js a démarré. Le journal des phases s’est arrêté 90 secondes plus tard à `banc.demarrage.echec`, avant la création du reçu fictif et avant le premier signal Healthchecks. Le journal Next.js du même banc répète `support.lecture.echec`. Le démarrage attendait le formulaire public et son contact de support. L’historique PowerShell montre un réglage `PGSSLMODE` imposant TLS avant les deux lancements de la recette. Ce réglage était transmis au banc. La reproduction sur la base jetable, avec TLS exigé, confirme le refus PostgreSQL `The server does not support SSL connections`. Les journaux du lancement initial masquent l’erreur PostgreSQL détaillée.

Le serveur jetable écarte les variables PostgreSQL héritées et utilise les connexions configurées par le banc. Pour cet exercice, le démarrage vérifie directement la route de la sonde par son refus HTTP 404 sans secret, puis la phase saine vérifie la connexion réelle à la base jetable avant le premier signal. Le délai de démarrage reste borné à 90 secondes. Le journal `nova-recette-alertes-*.log` commence avant la saisie masquée et conserve uniquement des heures et des noms de phases. En cas d’échec, PowerShell affiche son chemin dans le dossier temporaire Windows.

La recette guidée transmet l’état qu’elle vient de vérifier. Elle ne relit plus la sonde entre la vérification et le signal. Les tests simulent les trois phases et un code HTTP contredisant l’état annoncé. La réception réelle reste à vérifier.

Le dernier journal disponible reste celui du 12 décembre à 19 h 47, dont l’échec de démarrage local a été reproduit et corrigé. Aucun journal du nouvel échec signalé ensuite n’a pu être récupéré. Une autre anomalie a été reproduite en simulation : si le terminal se ferme après acceptation de l’alerte, sa remise à l’état normal était abandonnée. Le banc tente maintenant le rétablissement une seule fois après acceptation de l’échec, même lorsque la confirmation est interrompue. Le test simulé vérifie l’ordre normal, échec, rétablissement. Aucun appel n’a été adressé au contrôle Healthchecks privé. La simulation ne permet pas d’attribuer cette anomalie au dernier essai. Ne pas redemander le lancement intégral pour obtenir une trace qu’on ne possède plus. Si une sortie de l’essai reste visible, relever uniquement les phases et l’erreur, sans URL ni jeton.

Après correction, le parcours PowerShell complet a réussi avec Node.js 26.13.1 et un réglage PostgreSQL exigeant TLS dans le terminal parent. La vérification a observé une seule saisie masquée, les signaux normal → échec → rétablissement dans cet ordre, deux confirmations simulées et l’absence du secret dans la sortie et le journal. Le relais Healthchecks était simulé. Les réceptions réelles restent à relever. La migration Supabase déjà contrôlée reste acquise.

Le 14 décembre 2026, Mamod a signalé un nouvel échec. Les journaux du terminal VS Code et son stockage local n’exposaient pas la sortie de cet essai. Le dernier journal de recette identifiable restait celui du 12 décembre à 19 h 47. La cause du nouvel échec reste indéterminée. Les traces distinguent désormais la préparation PowerShell, la réponse de la sonde, la transmission au relais et l’attente des confirmations. Les deux dépendances de la base jetable sont installées avec les dépendances de développement du projet. Si elles manquent, le script l’indique avant de demander l’URL. Le parcours a été rejoué dans un terminal Windows ConPTY, comme celui de VS Code, avec la vraie saisie masquée et les deux réponses interactives. Le relais était simulé. Le point public de Healthchecks répond depuis le PC, sans appel au contrôle privé ni notification envoyée.

Le 15 décembre 2026, le relais a distingué en tests les réponses Healthchecks indiquant un contrôle introuvable, une limite de signaux ou une réponse inattendue, ainsi que le délai dépassé, la coupure de connexion et le code HTTP d’un refus. Le motif affiché suffit à identifier l’étape à corriger et le corps de la réponse reste privé. Un relais qui refuse le premier signal arrête le banc avant l’échec fictif. La cause du dernier lancement sans journal demeure inconnue. Avant de reprendre, vérifier uniquement dans le tableau de bord que le contrôle dédié existe et qu’il est actif. S’il est en pause, préparer sa reprise dans ce tableau de bord avant la séance. [API des signaux Healthchecks](https://healthchecks.io/docs/http_api/)

Une fois l’application de recette connectée à Supabase saine, reprendre la tâche Windows documentée avec l’origine et le secret **de cette application**, à la place des valeurs fictives, et l’URL Hobbyist. Tester une première exécution manuelle, puis vérifier que le Planificateur la relance toutes les cinq minutes. Le choix du montage permanent reste distinct. [Configuration Windows et confidentialité](4-6-4-8-recette-avant-ouverture.md)

#### Recette réelle Healthchecks du 16 décembre 2026

La vraie route HTTP Nova a été exercée sur une base fictive isolée avec emails métier coupés. Le contrôle `Nova Services - Recette technique (copy)` a reçu les signaux. Mamod a vérifié visuellement les notifications DOWN et UP dans Proton et Yahoo, puis a remis le contrôle en pause.

| Événement | Heure de Paris | Preuve |
|---|---|---|
| État sain, échec définitif simulé, retour sain | 22 h 21 à 22 h 25 | HTTP **200 → 503 → 200**, vérifié pendant l’exercice. |
| Passage à DOWN | **22:21:45** | Tableau de bord et deux notifications DOWN. Le journal ouvre la confirmation de réception à **21:21:45.741 UTC**. |
| Passage à UP | **22:25:03** | Tableau de bord et deux notifications UP. Le journal ouvre la confirmation de rétablissement à **21:25:03.879 UTC**. |
| Fin de recette | **22:31:11** | `recette.confirmee` à **21:31:11.172 UTC**, puis `lanceur.termine` avec code **0**. |

L’incident simulé a duré **3 min 18 s**. Les deux alertes avaient été confirmées à l’ouverture du rétablissement, ce qui borne le délai de confirmation à moins de 15 minutes. Les heures de réception individuelles n’ont pas été relevées à la seconde. La preuve valide l’alerte et le rétablissement de 2.2 en recette. Pour 4.6, elle complète l’exercice du canal externe. L’activation de la chaîne périodique, le destinataire et le contact de secours, les journaux liés à la version et le compte rendu de panne et de reprise restent à vérifier sur la cible.

## Sauvegarde 4.7

### Solutions compatibles et ressources existantes

| Solution | Couverture et décision |
|---|---|
| Scaleway Object Storage Standard Multi-AZ à Paris | Recommandation conforme à l’architecture. Réutilise le compte Scaleway, sous réserve d’un nouveau bucket et d’une identité dédiés. Versionnement, protection Compliance de 30 jours et cycle de vie doivent être contrôlés avant usage. Stockage public affiché à environ 0,01606 € HT/Go/mois, environ 0,16 € HT pour 10 Go de versions stockées, hors sorties éventuelles. La présence de TEM n’implique ni bucket ni quota Object Storage. [Object Lock Scaleway](https://www.scaleway.com/en/docs/object-storage/api-cli/object-lock/) · [Tarifs](https://www.scaleway.com/en/pricing/storage/) |
| OVHcloud Object Storage en France | Alternative à qualifier. Le verrouillage Compliance est documenté. Le stockage doit rester externe au serveur et utiliser des identités séparées. Toute nouvelle cible de stockage demande une validation. [Object Lock OVHcloud](https://docs.ovhcloud.com/en/guides/storage-and-backup/object-storage/s3-managing-object-lock) |
| Backblaze B2 en région européenne | Solution de repli soumise à accord. Les API documentent la rétention Compliance par défaut et par objet ainsi que la lecture d’une version. Avant de choisir B2, valider la confidentialité du bucket, les clés limitées en lecture et en écriture, les garanties AD-7 et la compatibilité des contrôles S3. Un dépôt fictif puis une restauration restent nécessaires. [API B2](https://www.backblaze.com/docs/cloud-storage-api-operations) · [Verrouillage B2](https://www.backblaze.com/docs/cloud-storage-enable-object-lock-with-the-s3-compatible-api) |
| PC et Supabase Storage existants | Le PC reste utilisable pour la recette fictive des exports chiffrés et de la restauration. Le versionnement Supabase en alpha ne fournit pas la preuve du verrou Compliance S3 requis et ses opérations S3 par version sont limitées. Ces ressources ne démontrent pas la protection externe de trente jours. [Versionnement Supabase](https://supabase.com/docs/guides/storage/buckets/object-versioning) |

### Configuration Scaleway après accord sur les frais

1. Dans la console Scaleway, ouvrir le projet `nova-services`, puis **Object Storage → Create bucket**. Choisir **Paris (fr-par)**, **Standard Multi-AZ**, un nom unique et une visibilité **Private**. Activer le versionnement et **Object Lock**. Le verrouillage du bucket ne peut plus être désactivé une fois activé. [Création du bucket](https://www.scaleway.com/en/docs/object-storage/how-to/create-a-bucket/) · [Object Lock](https://www.scaleway.com/en/docs/object-storage/data-protection/object-lock/)
2. Créer une application IAM de dépôt et une de restauration, avec leurs propres clés API. Restreindre les droits au projet et limiter l’accès à ce bucket avec la politique de l’espace si le projet est partagé. Autoriser la lecture de la configuration et des objets à la restauration. Le dépôt a besoin d’écrire les objets et de relire la version déposée, sans permission de suppression. Réserver la configuration du bucket au profil d’administration. Les clés des profils restent dans le stockage privé de l’utilisateur, en dehors du dépôt. La clé de déchiffrement `age` reste distincte de l’identité de dépôt. [Droits IAM](https://www.scaleway.com/en/docs/iam/policies-permissions/permission-sets/) · [Limiter l’accès au bucket](https://www.scaleway.com/en/docs/object-storage/api-cli/combining-iam-and-object-storage/)
3. Avec AWS CLI installé, ouvrir PowerShell. Désigner le profil d’administration déjà configuré pour ce bucket. La commande fixe trente jours de protection **Compliance** pour les nouveaux objets. Elle termine sans sortie en cas de réussite.

```powershell
$novaBucket = Read-Host 'Nom du bucket privé Nova'
$novaProfil = Read-Host "Profil AWS d’administration du bucket"
$novaRegle = Join-Path $env:TEMP ('nova-object-lock-' + [Guid]::NewGuid().ToString('N') + '.json')
try {
    @{ ObjectLockEnabled = 'Enabled'; Rule = @{ DefaultRetention = @{ Mode = 'COMPLIANCE'; Days = 30 } } } |
        ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $novaRegle -Encoding ascii
    aws --no-cli-pager --profile $novaProfil --region fr-par --endpoint-url https://s3.fr-par.scw.cloud s3api put-object-lock-configuration --bucket $novaBucket --object-lock-configuration "file://$novaRegle"
    if ($LASTEXITCODE -ne 0) { throw "La configuration du verrou a échoué." }
} finally {
    if (Test-Path -LiteralPath $novaRegle) { Remove-Item -LiteralPath $novaRegle }
}
```

4. Dans le bucket, ouvrir **Lifecycle rules → Create lifecycle rule**. Limiter la règle au préfixe `nova/`, régler l’expiration de la version courante à trente jours et celle d’une ancienne version à un jour après son passage en ancienne version. Une expiration peut créer un marqueur de suppression. Une version verrouillée reste présente pendant la protection et son retrait physique peut prendre plus de trente jours, le traitement étant quotidien. Faire confirmer cette marge par le futur exploitant avant données réelles si la règle fixe un plafond de conservation physique. [Règles de cycle de vie](https://www.scaleway.com/en/docs/object-storage/how-to/manage-lifecycle-rules) · [Délais d’expiration](https://www.scaleway.com/en/docs/object-storage/api-cli/lifecycle-rules-api/)
5. Lancer le précontrôle ci-dessous, puis déposer une première archive fictive depuis le poste autorisé. Comparer dans la console sa version, sa taille et son échéance de verrouillage avec le reçu. Programmer un passage quotidien sur le poste Linux prévu par l’architecture, puis télécharger une version précise pour la restauration isolée documentée ci-dessous. Un second passage pourra être décidé si la mesure le justifie.

Le tarif Paris vérifié le 15 décembre 2026 est de 0,01606 € HT par Go et par mois en Standard Multi-AZ, soit environ 0,16 € HT par mois si toutes les versions occupent 10 Go au total. Il faut compter toutes les versions des archives conservées, à raison d’environ trente dépôts par mois avec un passage quotidien. Les requêtes et entrées sont incluses. Les sorties sont offertes jusqu’à 75 Go par mois, puis sont facturées 0,01 € HT par Go au-delà. Le projet TEM existant ne donne pas droit à un essai Object Storage. Vérifier l’éligibilité de l’organisation dans la console. L’essai, lorsqu’il est proposé, couvre jusqu’à 750 Go cumulés pendant 90 jours, aux conditions du fournisseur. Les volumes, l’éligibilité et la facture réelle sont à vérifier avant ouverture. [Tarifs Scaleway](https://www.scaleway.com/fr/tarifs/storage/) · [FAQ de l’essai](https://www.scaleway.com/en/docs/object-storage/faq/)

Après accord sur un bucket Scaleway et mise à disposition d’un profil AWS dédié en lecture, lancer le précontrôle depuis PowerShell, à la racine du dépôt. Le script effectue quatre lectures à Paris. Il contrôle le versionnement, le verrou Compliance de trente jours, l’absence d’octroi par groupe dans les droits du bucket et la visibilité déclarée par la politique. Il affiche seulement les résultats des contrôles. Contrôler aussi dans la console les identités autorisées, les droits sur les objets, le cycle de vie et le lieu de traitement. La première archive réelle permettra de vérifier la version et la date de rétention sur l’objet lui-même.

```powershell
$env:NOVA_BACKUP_BUCKET = Read-Host 'Nom du bucket privé Nova autorisé'
$env:AWS_PROFILE = Read-Host 'Nom du profil AWS de lecture dédié'
node scripts/exploitation/verifier-stockage.mjs
$LASTEXITCODE
```

Attendu : `conforme: true` et code `0`. Une politique explicitement absente est admise si les droits du bucket sont conformes. Un manque de permission donne `non_vérifié` et le code `1`. Les tests unitaires ont utilisé des réponses simulées. Le dépôt quotidien, l’intégrité d’une archive réelle et le délai de restauration ont leurs propres preuves. [API S3 supportée](https://www.scaleway.com/en/docs/object-storage/api-clients/s3-api-support/)

Sur WSL le 16 décembre, le profil reader a effectivement renvoyé quatre `AccessDenied` alors que les profils reader et writer peuvent lister le bucket. Le précontrôle affiche désormais les motifs par opération sans reprendre l’erreur brute. Il accepte un profil d’inspection existant si le responsable a autorisé son utilisation. Ce profil effectue les quatre lectures de configuration. Le compte writer dépose et vérifie l’archive, et le reader la télécharge. Le banc vérifie que les deux profils opérationnels peuvent lister le préfixe avant l’écriture. Toute vérification de configuration manquante bloque le dépôt.

**Précision à joindre au ticket Scaleway.** Le catalogue confirme la prise en charge de `GetBucketPolicyStatus`, mais la table d’équivalence IAM ne précise pas son permission set de lecture. `ObjectStorageBucketsRead` couvre `GetBucketAcl` et `GetBucketVersioning`. La lecture `GetObjectLockConfiguration` apparaît sous `ObjectStorageReadOnly`. Demander à Scaleway le permission set exact pour le statut de politique et le moyen de le limiter à l’inspection de ce bucket. La console ou la commande `GetBucketPolicy` peuvent aider le support à diagnostiquer la politique. Le précontrôle continue à exiger un état vérifié. Réutiliser les deux profils opérationnels existants avec leurs droits actuels. [Opérations S3 prises en charge](https://www.scaleway.com/en/docs/object-storage/api-cli/using-api-call-list/) · [Équivalence IAM](https://www.scaleway.com/en/docs/object-storage/access-control/s3-iam-permissions-equivalence/)

**Précision à joindre au ticket Supabase.** Le guide officiel de migration Auth confirme la reprise des comptes et des empreintes des mots de passe, avec invalidation habituelle des anciens jetons si la clé de signature change. Il ne fournit pas de procédure universelle pour Auth seul. Un clonage physique dans un nouveau projet peut emporter des tâches ou extensions qui contactent des services externes. Garder la préférence pour une restauration logique isolée avec envois coupés et contrôle des accès après restauration. Demander la procédure d’export Auth prise en charge pour une identité dédiée, sans élargir le rôle PostgreSQL. [Migration Auth](https://supabase.com/kb/troubleshooting/migrating-auth-users-between-projects) · [Restauration dans un nouveau projet](https://supabase.com/docs/guides/platform/clone-project)

```bash
export PATH="$HOME/.local/bin:$PATH"
export NOVA_BACKUP_BUCKET=nova-services-backups
read -r -p "Nom du profil AWS autorisé à inspecter le bucket : " NOVA_BACKUP_INSPECTION_PROFILE
export NOVA_BACKUP_INSPECTION_PROFILE
node scripts/exploitation/verifier-stockage.mjs
```

Le résultat attendu est `conforme: true`. Si le profil autorisé reçoit encore un refus, conserver le motif et faire confirmer le périmètre des actions par l’administrateur Scaleway. Le contrôle n’écrit rien. Tant que les quatre lectures ne sont pas conformes, la commande de dépôt reste en attente.

Après autorisation, prévoir une exécution quotidienne pour la remise sur Ubuntu avec les clients PostgreSQL de la version de la base, `age`, OpenSSL, les outils système, Node.js et AWS CLI. Configurer un service PostgreSQL privé via `PGSERVICE` et son fichier de mot de passe réservé au compte de sauvegarde. Séparer la clé privée `age` du compte qui effectue le dépôt. Renseigner la clé publique `NOVA_BACKUP_AGE_RECIPIENT`, l’espace privé `NOVA_BACKUP_BUCKET` dans Scaleway Paris et `AWS_REGION=fr-par`. L’identité de dépôt a uniquement les droits du périmètre de sauvegarde et de vérification des versions.

La procédure prévoit un espace versionné, une protection Object Lock de 30 jours en mode **Compliance**, et une règle d’expiration cohérente avec cette protection. Confirmer ce mode avant configuration. Préparer un dossier de reçus non public, accessible en lecture par le compte de l’application via un groupe dédié. Le processus de sauvegarde doit hériter de ce groupe sur les nouveaux fichiers.

```bash
bash scripts/exploitation/sauvegarde.bash
```

Le script exporte la base complète et les rôles PostgreSQL dans deux flux chiffrés. L’export des rôles n’inclut pas les mots de passe des comptes de connexion PostgreSQL. La base complète comprend les tables Auth et les empreintes des mots de passe internes. Les archives locales contiennent les flux chiffrés. Le reçu est remplacé seulement après lecture de la version déposée et confirmation de sa taille et de sa protection. Il contient le point de données, l’heure de vérification, la clé de l’objet, son identifiant de version et l’empreinte SHA-256 de l’archive. Un échec après acquisition du verrou laisse le dernier reçu disponible et écrit un fichier voisin portant le suffixe `.failure`. Il contient uniquement l’heure d’échec. La sonde le signale dès le prochain contrôle, même avec un reçu récent. Un reçu vérifié postérieur rétablit l’état normal si le point est encore assez frais. [Export PostgreSQL](https://www.postgresql.org/docs/current/app-pgdump.html) · [Rôles PostgreSQL](https://www.postgresql.org/docs/current/app-pg-dumpall.html) · [Object Lock Scaleway](https://www.scaleway.com/en/docs/object-storage/data-protection/object-lock/)

## Recette 4.7 sur le bucket configuré

Mamod confirme le bucket `nova-services-backups` à Paris, privé, versionné, verrouillé trente jours en mode Compliance, chiffré par SSE-ONE et doté de règles de cycle de vie. Il a créé deux applications IAM et leurs clés. Ce sont les réglages déclarés dans la console. L’essai ci-dessous utilise une archive fictive durablement verrouillée. Il ne consulte pas Supabase. Si le transfert a réussi mais que la suite échoue, garder les identifiants de version affichés et diagnostiquer l’étape avant de recommencer.

### Poste et clés locales

Ubuntu sous WSL est installé sur le PC de recette. Les contrôles précédents ont confirmé Node.js 22, AWS CLI officiel 2.44.1, les outils PostgreSQL 18 et age. Le banc local crée deux instances temporaires. Vérifier les chemins des binaires sur toute nouvelle machine avant de relancer la restauration. [Ubuntu dans WSL](https://learn.microsoft.com/fr-fr/windows/wsl/install) · [Paquets PostgreSQL](https://www.postgresql.org/download/linux/ubuntu/)

Depuis Ubuntu, vérifier dans **IAM → Policies** que les deux règles sont circonscrites au projet ou au bucket approuvé. Le writer a `ObjectStorageObjectsWrite` et `ObjectStorageObjectsRead` pour contrôler sa propre écriture. Le reader a `ObjectStorageBucketsRead` et `ObjectStorageObjectsRead`. Vérifier l’absence de droit de suppression pour les deux, et d’écriture ou d’administration pour le reader. Si une permission de lecture du précontrôle est refusée, examiner l’action et la politique associée avant toute augmentation de droits. [Permissions Scaleway](https://www.scaleway.com/en/docs/iam/policies-permissions/permission-sets/)

Configurer des profils AWS dans le dossier utilisateur Linux, en dehors de Git. Coller ce bloc dans Ubuntu. Il masque les deux valeurs de chaque profil et conserve les entrées AWS existantes. Si un profil de ce nom existe déjà, le bloc le conserve.

```bash
(
  set +x
  set -e
  umask 077
  install -d -m 700 "$HOME/.aws"
  fichier="$HOME/.aws/credentials"
  touch "$fichier"
  chmod 600 "$fichier"
  for profil in nova-backup-reader nova-backup-writer; do
    if grep -Fqx "[$profil]" "$fichier"; then
      printf 'Profil déjà présent : %s\n' "$profil"
      continue
    fi
    read -r -s -p "Identifiant API ($profil) : " identifiant; printf '\n'
    read -r -s -p "Clé secrète API ($profil) : " secret; printf '\n'
    [[ "$identifiant" =~ ^[[:alnum:]-]+$ && "$secret" =~ ^[[:alnum:]-]+$ ]] ||
      { printf 'Valeur vide ou format inattendu.\n' >&2; exit 1; }
    printf '\n[%s]\naws_access_key_id = %s\naws_secret_access_key = %s\n' \
      "$profil" "$identifiant" "$secret" >> "$fichier"
    unset identifiant secret
  done
)
```

Le compte Linux de cette recette détient les deux profils et une clé de déchiffrement réservée aux données fictives. Pour l’exploitation, stocker le profil writer sous le compte de service et garder le profil reader et la clé privée `age` sous la garde séparée de la restauration. Le writer ne reçoit que la clé publique `age`.

### Une archive et sa restauration

Depuis **Ubuntu**, copier seulement les fichiers nécessaires dans un nouveau dossier utilisateur Linux. Ce bloc inclut le nouveau script et les modifications locales. Il laisse `.env.local` et les dépendances Windows dans le dépôt d’origine.

```bash
set -o pipefail
source_nova=/mnt/c/Users/arago/Desktop/projet-IA
recette_nova=$(mktemp -d "$HOME/nova-recette-47.XXXXXXXX")
(
  git -C "$source_nova" ls-files -z -- db supabase/migrations tests scripts package.json package-lock.json
  if ! git -C "$source_nova" ls-files --error-unmatch tests/recette/47-stockage-scaleway.mjs >/dev/null 2>&1; then
    printf '%s\0' tests/recette/47-stockage-scaleway.mjs
  fi
) | tar -C "$source_nova" --null -T - -cf - | tar -C "$recette_nova" -xf - &&
  cd "$recette_nova" && npm ci
```

```bash
umask 077
install -d -m 700 "$HOME/.config/nova-recette"
export NOVA_RECETTE_AGE_IDENTITY="$HOME/.config/nova-recette/archive.agekey"
test -s "$NOVA_RECETTE_AGE_IDENTITY" || age-keygen -o "$NOVA_RECETTE_AGE_IDENTITY"
export NOVA_RECETTE_PG_BIN=/usr/lib/postgresql/18/bin
node tests/recette/47-restauration.mjs --stockage-scaleway
```

Dans le terminal, attendre `conforme: true`, `archiveDéposée: true`, `lectureVersionExacte: true` et `intégritéVérifiée: true`. La recette vérifie l’empreinte SHA‑256 et le déchiffrement. Quand les métadonnées annoncent AES256, elle confirme SSE-ONE. Si elle affiche `sseOne: à vérifier`, constater le réglage de chiffrement dans la console. Ouvrir l’objet indiqué et vérifier sa version, sa protection Compliance et sa date de rétention. La dernière sortie doit montrer une suppression, un compte désactivé et une réduction de droits réappliqués, zéro réservation d’envoi incertain et la reprise du dépôt et du traitement. Les mesures de perte et de reprise sont calculées entre l’incident fictif, le point de sauvegarde et le retour vérifié après téléchargement. Le banc n’ouvre aucun serveur HTTP ni prestataire email. Les preuves Edge déjà acquises restent au dossier. Les délais de cet exercice sont ceux de la recette locale reliée à Scaleway. [Chiffrement SSE-ONE](https://www.scaleway.com/en/docs/object-storage/how-to/enable-sse-one/)

### Planification quotidienne prête à installer sur l’Ubuntu retenu

Les fichiers `scripts/exploitation/nova-backup.service` et `nova-backup.timer` exécutent le script chaque jour à 06 h UTC, soit 07 h en hiver et 08 h en été à Paris. Le minuteur rattrape un passage manqué au redémarrage. Ajouter un second passage si la mesure de fraîcheur l’exige. Le PC de recette dépend de la disponibilité de Windows et de WSL. Les commandes ci-dessous sont réservées au poste autorisé après réussite de l’exercice. L’unité attend le script sous `/opt/nova-services/scripts/exploitation/`.

Faire lire au compte Linux `nova-backup` son seul profil writer et son accès PostgreSQL dédié, en mode 0600. Préparer `/etc/nova/backup.env` en mode 0600, avec des chemins explicites vers `PGSERVICEFILE`, `PGPASSFILE` et `AWS_SHARED_CREDENTIALS_FILE`, le nom de service `PGSERVICE` vérifié, `AWS_PROFILE=nova-backup-writer`, `AWS_REGION=fr-par`, `NOVA_BACKUP_BUCKET=nova-services-backups`, la clé **publique** `NOVA_BACKUP_AGE_RECIPIENT` et `NOVA_MONITOR_BACKUP_RECEIPT=/var/lib/nova-backup/receipts/receipt.json`. Compose monte ce répertoire en lecture seule et la sonde lit `/run/nova-backup/receipt.json`. Le service PostgreSQL doit couvrir les données Auth et Nova et les rôles nécessaires sous TLS vérifié. Le mot de passe PostgreSQL reste dans le fichier privé `PGPASSFILE`.

```bash
sudo install -m 0644 scripts/exploitation/nova-backup.{service,timer} /etc/systemd/system/
sudo systemd-analyze verify /etc/systemd/system/nova-backup.{service,timer}
systemd-analyze calendar '*-*-* 06:00:00 UTC'
sudo systemctl daemon-reload
# Uniquement après autorisation d’écrire depuis la base cible.
sudo systemctl start nova-backup.service
sudo journalctl -u nova-backup.service -n 10 --no-pager
sudo systemctl enable --now nova-backup.timer
systemctl list-timers nova-backup.timer
```

Vérifier `sauvegarde.ok`, le passage quotidien et le signalement d’un échec. Conserver les horaires, l’âge du point effectivement récupéré et le délai jusqu’à reprise. Comparer à 24 heures de données perdues au maximum et à un jour ouvré après prise en charge. [Planificateur systemd](https://freedesktop.org/software/systemd/man/latest/systemd.timer.html)

## Restauration isolée

1. Consigner le début d’incident et l’heure de prise en charge. Préparer une base distincte et un serveur de recette avec l’accès interne fermé. Couper les deux fonctions email et le SMTP sortant pour l’exercice. Vérifier la destination avant toute commande d’écriture.
2. Prendre le reçu correspondant au point choisi. Télécharger l’objet et la version exacts, comparer l’empreinte SHA-256 et vérifier les deux membres chiffrés `base.dump.age` et `roles.sql.age`. Déchiffrer et examiner les rôles en privé. Réconcilier les rôles déjà présents dans le socle Supabase, puis créer les rôles manquants et restaurer leurs rattachements. Reconstituer les secrets de connexion via l’inventaire séparé.
3. Restaurer l’export dans la base vide de recette, en arrêtant l’exercice à la première erreur. Vérifier les catégories et le contact, une demande et son historique, les profils et les sessions, puis un dépôt et un traitement. Vérifier que les envois restent coupés.
4. Réappliquer depuis le registre indépendant les suppressions, désactivations et diminutions de droits postérieures au point choisi. Rapprocher les envois restaurés avec leur résultat chez le prestataire. Garder les accès fermés si les traces sont incomplètes ou si un contrôle échoue. Une confirmation incertaine reste en attente.
5. Consigner le dernier point cohérent récupéré et l’heure de retour vérifié. Comparer aux objectifs de 24 h de perte maximale et d’un jour ouvré après prise en charge. Communiquer le résultat au référent et conserver les preuves dans l’espace privé.

Depuis WSL, préparer le reçu privé du point choisi et un dossier de restauration neuf sur le système de fichiers Linux. Le profil de lecture est distinct du compte qui dépose. Le script lit dans le reçu la référence de l’objet, sa version et son empreinte. Il enregistre l’archive chiffrée seulement après validation et conserve tout fichier déjà présent à la destination.

```bash
umask 077
dossier_reprise_nova="$(mktemp -d "$HOME/nova-reprise.XXXXXXXX")"
node scripts/exploitation/recuperer-archive.mjs "$RECU_PRIVE_NOVA" "$ARCHIVE_BUCKET" \
  nova-backup-reader "$dossier_reprise_nova/archives.tar" "$CLE_PRIVEE_RESTAURATION"
```

Mettre un chemin local privé dans `RECU_PRIVE_NOVA` et dans `CLE_PRIVEE_RESTAURATION`. Le profil utilise les identifiants AWS déjà configurés, hors dépôt. Le contrôle compare l’empreinte au reçu, exige exactement les deux membres attendus et vérifie leur déchiffrement complet. Il demande à `pg_restore` de lire la liste de l’export en flux. Une erreur laisse la restauration en attente. Consigner le symptôme et vérifier le reçu ou les droits avant toute nouvelle tentative.

Après la réussite du contrôle, extraire les deux membres chiffrés dans le dossier isolé et examiner les rôles en privé. Après revue, restaurer sur le service isolé vérifié. Activer `pipefail` pour propager aussi un échec du déchiffrement.

```bash
set -o pipefail
cd "$dossier_reprise_nova"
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
- Le 12 décembre 2026, `pg_dump` 18.7 a atteint la base jetable, qui annonce PostgreSQL 19.0, puis a refusé la différence de version. Cet essai n’a produit aucune archive. Reprendre le contrôle d’un export réel avec un client de la même version majeure que la base de l’environnement isolé.
- Le 14 décembre 2026, un banc jetable PostgreSQL 17.5 a permis de produire un véritable export avec `pg_dump` 18.7 et un export des rôles sans mots de passe avec `pg_dumpall`. L’inventaire contient les demandes et les comptes. Le script de vérification a accepté l’archive réellement chiffrée avec `age` et l’a lue avec le véritable `pg_restore`. La tentative de restauration complète dans une seconde base jetable a été interrompue par une erreur interne du moteur local. Le stockage, la restauration complète et les délais restent à vérifier sur l’environnement isolé retenu.

Pour rejouer uniquement la preuve du chiffrement avec une copie portable de `age`, renseigner le dossier des deux exécutables, puis préciser Git Bash sous Windows.

```powershell
$env:NOVA_RECETTE_AGE_BIN = 'C:/chemin/vers/age'
$env:NOVA_RECETTE_BASH = 'C:/Program Files/Git/bin/bash.exe'
node --test tests/recette/47-sauvegarde.test.mjs
```
