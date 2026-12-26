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

Ajouter au ticket un contrôle distinct pour la récupération de la version exacte. Scaleway documente `s3:GetObjectVersion` pour `GetObject` avec `versionId`. Un droit `s3:GetObject` seul ne prouve donc pas que le compte de restauration pourra télécharger la version enregistrée dans le reçu. Demander de confirmer `s3:GetObjectVersion` pour le lecteur sur le préfixe `nova/*` uniquement, ainsi que l’action effective pour `HeadObject` avec `versionId` pour le déposant. Garder les autorisations de suppression et de changement de rétention hors de ces comptes. Aucun droit n’a été modifié. [Équivalence IAM](https://www.scaleway.com/en/docs/object-storage/access-control/s3-iam-permissions-equivalence/)

**Précision à joindre au ticket Supabase.** Le guide officiel de migration Auth confirme la reprise des comptes et des empreintes des mots de passe, avec invalidation habituelle des anciens jetons si la clé de signature change. Il ne fournit pas de procédure universelle pour Auth seul. Un clonage physique dans un nouveau projet peut emporter des tâches ou extensions qui contactent des services externes. Garder la préférence pour une restauration logique isolée avec envois coupés et contrôle des accès après restauration. Demander la procédure d’export Auth prise en charge pour une identité dédiée, sans élargir le rôle PostgreSQL. [Migration Auth](https://supabase.com/kb/troubleshooting/migrating-auth-users-between-projects) · [Restauration dans un nouveau projet](https://supabase.com/docs/guides/platform/clone-project)

**Qualification locale du précontrôle.** Sur la base jetable, un rôle avec `SELECT` sur les trois tables Auth mais sans `USAGE` sur leur schéma obtenait zéro lecture refusée. Le contrôle corrigé déclare les trois lectures inaccessibles. Les scénarios de schéma incomplet, de droits restreints et de lignes filtrées restent couverts. Les deux tests ciblés d’export et de sauvegarde ont réussi dans Ubuntu WSL. Le guide de restauration Supabase confirme qu’un export de données peut inclure les comptes et des secrets d’authentification, et décrit un chemin utilisant le compte du projet vers une instance auto-hébergée. Il ne qualifie pas l’identité restreinte attendue ici. WSL ne liste que les profils Scaleway de lecture et d’écriture, dont les droits n’ont pas été modifiés. [Guide officiel Supabase](https://supabase.com/docs/guides/self-hosting/restore-from-platform)

**Préparation sur OuiHeberg.** Une lecture TLS de la version indique PostgreSQL 17 côté Supabase. Les clients `pg_dump`, `pg_dumpall`, `pg_restore` et `psql` 17.12 ont été installés depuis le dépôt signé PostgreSQL et exécutés sous `nova-backup`. AWS CLI 2.44.1, signature vérifiée, réussit le test hors ligne sous le même compte après correction des droits de lecture du programme. `age`, OpenSSL, `flock`, le répertoire privé des reçus et la validation systemd sont disponibles. Le test hors ligne n’atteste aucun accès au bucket. Aucun fichier d’identifiants de sauvegarde ni minuteur actif, aucun nouvel export ni dépôt d’objet. Utiliser le précontrôle `USAGE` corrigé et validé pour le premier essai réel. [Paquets PostgreSQL](https://www.postgresql.org/download/linux/ubuntu/) · [Installation AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)

Le service et le minuteur de sauvegarde ont été installés sur le VPS. `systemd-analyze verify` les accepte. Le minuteur est désactivé et inactif, et `/etc/nova/backup.env` est encore absent. Le prochain essai se fera en deux temps. Avec le profil d’inspection et un couple lecteur/déposant qualifié, restaurer d’abord une archive fictive du banc isolé via Scaleway. Avec le profil d’export Supabase validé, qualifier ensuite l’export réel avant le premier passage planifié. Les sauvegardes physiques gérées restent une option de reprise du fournisseur et n’apportent pas la preuve du dépôt externe verrouillé demandé. [Sauvegardes Supabase](https://supabase.com/docs/guides/platform/backups)

**Relevé de qualification le 17 décembre.** Depuis le conteneur publié, une requête de catalogue en lecture seule confirme que le compte applicatif ne peut pas accéder au schéma Auth, et que `postgres` ne peut pas déléguer `USAGE`. `SELECT` est délégable sur 16 tables Auth sur 27. Depuis WSL, les quatre opérations du profil de lecture `nova-backup-reader` répondent `AccessDenied` : `GetBucketVersioning`, `GetObjectLockConfiguration`, `GetBucketAcl` et `GetBucketPolicyStatus`. La connexion TLS du VPS au service Object Storage de Paris est conforme. Le fichier privé de sauvegarde et le reçu vérifié sont absents. Aucune permission n’a été changée et aucun objet n’a été écrit.

Les suites Supabase et Scaleway peuvent avancer en parallèle. Le support Supabase doit fournir un chemin d’export Auth pris en charge avec les droits minimaux déjà définis. Le support Scaleway doit confirmer l’identité d’inspection limitée à ce bucket et l’accès du lecteur à la version exacte sur `nova/*`. Une fois le profil d’inspection disponible dans WSL, le banc fictif `47-restauration.mjs --stockage-scaleway` peut qualifier le dépôt protégé, le téléchargement, le déchiffrement et la restauration sans dépendre de l’export du projet Supabase. L’activation de la sauvegarde quotidienne attend les deux preuves et un premier reçu réel vérifié.

### Qualification de la voie officielle Supabase avec le compte existant

L’exigence de 4.7 est une copie quotidienne externe, privée, chiffrée, protégée 30 jours et réellement restaurable. La copie couvre Nova, les comptes et droits nécessaires, ainsi que les réglages de reprise. Le compte dédié à droits limités est l’implémentation adoptée dans AD-2 et AD-7. Son remplacement par un compte de projet pour un essai ponctuel ou une tâche récurrente demande une décision explicite et des protections propres à sa portée.

| Voie | Couverture, permissions et restauration | Automatisation, coût et complexité |
|---|---|---|
| Export logique officiel via connexion directe ou pooler de session, avec `postgres` existant | La lecture du catalogue montre `USAGE` et `SELECT` sur les 27 tables Auth et les 12 tables Nova pour `postgres`, y compris `auth.users` et `auth.identities`. Les guides Supabase prévoient un export des rôles, de la structure applicative et des données, y compris les comptes Auth dans l’export de données. Le compte a des droits larges. Garder son mot de passe dans le magasin privé du poste autorisé ou un `PGPASSFILE` protégé pour les clients natifs, avec TLS `verify-full`. Chiffrer avant transfert. Les réglages Auth, clés de signature et secrets de connexion se rétablissent séparément, sans remettre d’anciennes sessions en circulation. Vérifier l’inventaire et la restauration dans un environnement isolé avec les emails coupés. La lecture des permissions ne vaut pas export ni restauration. [Export et restauration](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) · [Contenu Auth et rôles](https://supabase.com/docs/guides/self-hosting/restore-from-platform) | Export logique documenté pour Free et les offres payantes, sans changement de forfait. Le poste isolé permet un premier exercice ponctuel. Une exécution quotidienne exige un hôte disponible et une gestion explicite du secret à droits larges. Supabase documente l’automatisation via GitHub Actions, mais elle ajouterait ici un endroit où détenir ce secret. Aucun transfert vers GitHub proposé. [Plan Free](https://supabase.com/kb/faqs/platform/free-plan-backups) · [Automatisation Supabase](https://supabase.com/docs/guides/deployment/ci/backups) |
| Sauvegarde physique et restauration vers un autre projet Supabase | Reprend les comptes Auth et les droits en copie isolée si l’offre permet la duplication. Les réglages et clés de la nouvelle cible restent à reconfigurer. Les sauvegardes physiques ne sont pas directement téléchargeables et ne donnent pas l’archive externe protégée attendue. | Sauvegarde quotidienne gérée à partir de Pro, duplication réservée aux offres payantes avec sauvegardes physiques. Une cible supplémentaire peut avoir un coût. Solution complémentaire si déjà disponible et autorisée. [Sauvegardes](https://supabase.com/docs/guides/platform/backups) · [Duplication](https://supabase.com/docs/guides/platform/clone-project) |

Le forfait du projet n’a pu être confirmé depuis les accès disponibles. Le poste Windows et WSL ne disposent pas d’une session CLI de gestion. Consulter le libellé sous **Organization → Billing → Subscription Plan**. Ce libellé suffit, sans facture ni secret. Recommandation : premier export logique ponctuel sur un poste isolé avec le compte existant, après autorisation. Ne pas installer son secret dans Next.js ou dans une tâche permanente avant décision. [Forfait de l’organisation](https://supabase.com/docs/guides/platform/manage-your-subscription)

### Équivalence des preuves de console Scaleway pour le banc fictif

L’appel anonyme de liste du bucket a répondu **403**. Cette preuve couvre le refus de listage anonyme. Elle ne certifie pas la confidentialité de tous les objets ou des politiques. Les quatre lectures authentifiées restent refusées au profil opérationnel. Une revue de console par un compte déjà habilité peut prouver les réglages de configuration au moment de la capture. L’identité de dépôt et l’identité de restauration conservent leurs droits limités. Aucun contournement du vérificateur de production n’est prévu.

| Preuve nécessaire | Contrôle à effectuer |
|---|---|
| Visibilité et politique | Dans le projet `nova-services`, ouvrir `nova-services-backups` en `PAR`. Relever la visibilité **Private** et vérifier la politique effective et les accès objets. Aucun principal public ni autorisation anonyme de lecture. Les politiques peuvent primer sur les réglages de visibilité. [Visibilité des objets](https://www.scaleway.com/en/docs/object-storage/how-to/manage-object-visibility/) · [Politique de bucket](https://www.scaleway.com/en/docs/object-storage/api-cli/create-bucket-policy/) |
| Versionnement et rétention | Relever **Versioning enabled**, verrouillage **Compliance** par défaut de **30 jours**, et le chiffrement SSE-ONE. Lors du banc, vérifier l’identifiant exact, le mode et la date de rétention de la version déposée. Le mode Compliance protège la version jusqu’à cette date. Aucun test de suppression nécessaire. [Versionnement](https://www.scaleway.com/en/docs/object-storage/how-to/use-bucket-versioning/) · [Verrouillage](https://www.scaleway.com/en/docs/object-storage/how-to/use-object-lock/) |
| Droits techniques et intégrité | Relever, pour les deux applications, les droits IAM et la politique sur `nova/*`. Le déposant doit pouvoir écrire et relire les métadonnées de la version. Le lecteur doit pouvoir télécharger la version exacte avec `GetObjectVersion`. Les deux profils restent sans droit de suppression. Le banc doit ensuite produire le reçu, vérifier l’empreinte SHA‑256 et le déchiffrement et restaurer l’archive. La seule confirmation visuelle ne démontre ni les droits effectifs sur cet objet ni la restauration. [Équivalence IAM](https://www.scaleway.com/en/docs/object-storage/access-control/s3-iam-permissions-equivalence/) |

Après réception de ces preuves, utiliser un profil d’inspection existant si possible. Si la console est le seul moyen de constater les réglages, faire approuver cette preuve pour le prévol du banc fictif et conserver les contrôles d’objet avant de lancer un dépôt. Vérifier la capacité déjà incluse ou le quota disponible avant d’écrire un objet sous rétention. Sans ces éléments, le banc reste prêt et aucun objet n’est déposé. Une restauration réussie de ce banc reste distincte d’une sauvegarde effective et quotidienne de Nova.

**Parcours de collecte validé par Mamod.** Dans le projet `nova-services`, ouvrir **Object Storage → `nova-services-backups` → Bucket settings**, et relever la région `PAR`, la visibilité **Private**, le versionnement, **Object Lock** et **SSE-ONE** sans modifier les réglages. Relever **Compliance · 30 jours** si la durée est affichée. Si elle n’est pas affichée, rechercher le relevé existant de configuration ou interroger le bucket avec une identité déjà autorisée à `GetObjectLockConfiguration`. Vérifier ensuite **Bucket policies**, puis **IAM & API keys → Policies** pour les deux applications. Joindre seulement les actions, le préfixe `nova/*`, le périmètre, les conditions d’accès et l’absence de suppression. Les clés API et les valeurs de secrets restent hors du relevé. [Verrouillage Scaleway](https://www.scaleway.com/en/docs/object-storage/how-to/use-object-lock/) · [Politiques du bucket](https://www.scaleway.com/en/docs/object-storage/how-to/create-bucket-policy/)

**Export ponctuel autorisé.** Mamod indique que le forfait identifié est Free et le vérifie dans la console. L’accord porte sur un seul export avec `postgres` depuis WSL. La saisie est masquée, la connexion utilise le pooler de session et le certificat Supabase avec `verify-full`. Les données sont chiffrées en flux avec `age`. Le fichier de mot de passe temporaire est créé en mémoire et retiré à la fin de la tentative. Le secret n’est transféré ni au VPS ni au dépôt. La restauration de contrôle utilise une instance locale isolée, sans connexion au projet source.

**Export ponctuel et restauration SQL réussis le 17 décembre 2026.** Le premier précontrôle s’est arrêté avant l’export. La reprise a seulement produit un export, entre 22 h 17 min 47 s et 22 h 17 min 54 s UTC. Le précontrôle en lecture seule indique `auth|27|0|0|0` et `nova|12|0|0|0`. L’archive Nova/Auth et celle des rôles ont été chiffrées en flux. Leurs empreintes SHA-256 et leur déchiffrement ont été vérifiés. L’inventaire contient les six tables attendues et huit rôles Nova. Les archives restent dans un dossier privé WSL, hors dépôt.

La restauration PostgreSQL 18 sur une instance jetable à socket Unix privée a réussi après création des noms de rôles sauvegardés comme rôles sans connexion. Elle a retrouvé 47 demandes, 50 événements, six profils, six comptes Auth, six identités, cinq comptes avec une empreinte de mot de passe et les deux références de la recette de remise. Le banc restauré a été arrêté et détruit après le relevé. Cela prouve une restauration SQL des données exportées. La connexion via le service Supabase Auth restauré, la sauvegarde externe protégée et l’exécution quotidienne restent des preuves distinctes. Aucun dépôt Scaleway, test email ou automatisation du compte `postgres` n’a été déclenché.

**Qualification complémentaire des droits après restauration.** Le même dump a été restauré sur une nouvelle instance jetable à socket privée, cette fois en conservant les ACL. Les six profils correspondent à des comptes Auth, et aucun profil n’est orphelin. Les contextes SQL de l’administrateur et du collaborateur restaurés lisent chacun les 47 demandes. Le compte désactivé et le contexte sans session obtiennent zéro ligne. Ce résultat couvre les identités et les droits en base. Il reste à tester la connexion par mot de passe via un service Auth isolé, avec de nouvelles clés de signature et les envois coupés. La préparation quotidienne attend toujours l’autorisation d’un accès d’export adapté. L’autorisation ponctuelle avec `postgres` ne couvre pas son usage planifié. [Restauration Auth et réglages](https://supabase.com/docs/guides/self-hosting/restore-from-platform)

### Preuves Scaleway confirmées et archive prête au dépôt

Mamod a vérifié dans la console le projet `nova-services`, le bucket `nova-services-backups`, **Private**, SSE-ONE, versionnement et Object Lock actifs, **Compliance 30 jours** par défaut et site web désactivé. La politique de bucket ne contient aucun principal public. Les deux applications ont `ListBucket`, `GetObject` et `GetObjectVersion` sur leur périmètre, dont `nova/*` pour les objets. Le lecteur a les trois actions de métadonnées déclarées. Le rédacteur a `PutObject` et `GetObjectRetention` sur `nova/*`. Aucune action de suppression d’objet ou de version n’est accordée dans le relevé. Les deux politiques IAM sont associées aux applications dans le projet `nova-services` sans condition. Aucun réglage n’a changé.

Les deux profils ont réussi une requête signée de liste sur `https://s3.fr-par.scw.cloud`, confirmant l’accès au bucket de Paris. `GetBucketLocation` reste refusé au profil de lecture, dont la politique relevée ne l’accorde pas. Un test avec AWS CLI officiel 2.44.1 a confirmé, pour les deux profils, l’absence d’une clé de contrôle aléatoire et le refus `AccessDenied` de `DeleteObject` avec un identifiant de version inexistant explicite. Aucun objet ni marqueur n’a été créé ou supprimé. La correspondance officielle distingue `s3:DeleteObject` de `s3:DeleteObjectVersion`. Le refus effectif concerne la suppression d’une version. L’absence de `s3:DeleteObject` et de droits de suppression du bucket est établie par le relevé des règles et la table d’équivalence, sans tenter un appel sans version, qui pourrait écrire un marqueur. L’interdiction du listage anonyme HTTP 403 reste acquise. [Régions](https://www.scaleway.com/en/docs/object-storage/concepts/) · [Droits S3](https://www.scaleway.com/en/docs/object-storage/reference-content/s3-iam-permissions-equivalence/) · [Suppression par version](https://www.scaleway.com/en/docs/object-storage/api-cli/object-operations/)

L’archive de **235 520 octets** assemble les deux fichiers déjà chiffrés du véritable export fictif de Nova. `verifier-archive.bash` a confirmé son SHA-256 `3c2e0a82b15cd2d53e0a49d1890fc92f1a193734dd1a0ecdd5b4dca7bfff49e9`, l’inventaire et le déchiffrement. Le fichier reste dans un dossier privé WSL. Aucun nouvel export n’a été exécuté. La tarification Standard à Paris est au stockage consommé avec arrondi par unité entamée hors essai. Les requêtes et l’entrée sont incluses. L’essai de stockage annoncé est conditionnel. Avant dépôt, confirmer la couverture sans frais pendant la rétention ou obtenir un accord de facturation. [Tarifs Paris](https://www.scaleway.com/fr/tarifs/storage/) · [Conditions de l’essai](https://www.scaleway.com/en/docs/object-storage/faq/)

Une fois ce point résolu, déposer le paquet une seule fois sous une nouvelle clé `nova/AAAA-MM-JJ/<uuid>.tar` avec le rédacteur et enregistrer aussitôt la version retournée. Vérifier par `HeadObject` sur cette version sa taille et l’échéance `COMPLIANCE` d’au moins 30 jours. Employer `GetObjectRetention` du rédacteur au besoin. Contrôler le refus de lecture anonyme sur cette version et récupérer la même version avec le lecteur et le reçu. `recuperer-archive.mjs` vérifie la version exacte, l’empreinte et le déchiffrement avant de livrer l’archive à la restauration locale isolée. Aucun reçu quotidien de production ne doit être fabriqué à partir de ce banc WSL. Le premier point quotidien attend une identité d’export approuvée et sa preuve d’exécution sur la cible.

**Tentative de dépôt externe.** Mamod a vérifié dans la console l’essai gratuit actif de **750 Go**, partagé entre Standard Multi-AZ et Standard One Zone, jusqu’au **15 mars 2027**. Il a autorisé un essai dans cette enveloppe. Le 17 décembre à 22 h 54 UTC, le profil `nova-backup-writer` a tenté un unique `PutObject` avec AWS CLI officiel 2.44.1, en Standard à Paris, pour le paquet chiffré de 235 520 octets. Scaleway a répondu `AccessDenied`. Aucun identifiant de version ni reçu n’a été retourné. Les deux profils ont confirmé en lecture l’absence de la clé exacte. La clé de tentative et le diagnostic restent dans le dossier privé WSL. Aucun rejeu, transfert réussi ni changement de permission. L’essai, le verrouillage de la version, son téléchargement et la restauration depuis Scaleway restent ouverts.

**Diagnostic du refus en lecture seule.** La tentative utilisait `s3api put-object` sur l’endpoint de Paris avec `--profile nova-backup-writer`, `--content-md5`, `--storage-class STANDARD` et une seule tentative de la CLI. La clé d’objet correspond à `nova/*`. Les profils WSL résolvent deux clés distinctes, sans variable d’environnement concurrente. La consultation de l’association des clés dans IAM et la lecture de la politique du bucket sont refusées à ces profils. Le relevé de console reste la preuve disponible pour le projet, les applications et leurs droits déclarés. Le journal de la tentative contient `AccessDenied`, sans identifiant de requête. [Dépannage Scaleway](https://www.scaleway.com/en/docs/object-storage/troubleshooting/access-and-authentication/) · [Politiques Scaleway](https://www.scaleway.com/en/docs/object-storage/access-control/bucket-policies/)

**Correction locale du format de dépôt.** Sur un serveur HTTPS local avec des identifiants fictifs, AWS CLI 2.44.1 ajoutait `aws-chunked` et une somme de contrôle en fin de flux, malgré le MD5 explicite. Le réglage `AWS_REQUEST_CHECKSUM_CALCULATION=when_required` sur le seul `PutObject` a produit un corps direct de 235 520 octets avec le même MD5. Le test du script confirme le MD5 de l’archive, l’absence de propagation du réglage à la lecture et les contrôles de version et de protection. La rétention par défaut du bucket s’applique à la nouvelle version sans paramètre explicite de rétention. L’essai réel corrigé reste à autoriser. La cause du refus côté Scaleway reste à confirmer. Si le refus persiste, vérifier l’association de la clé à l’application writer et la règle effective `s3:PutObject` sur `nova-services-backups/nova/*`, y compris ses conditions. [Sommes de contrôle AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html#cli-configure-files-settings) · [Équivalence des permissions](https://www.scaleway.com/en/docs/object-storage/access-control/s3-iam-permissions-equivalence/) · [Object Lock](https://www.scaleway.com/en/docs/object-storage/data-protection/object-lock/)

**Connexion Auth sur une copie locale.** Le binaire officiel Supabase Auth 2.199.0, contrôlé par son SHA-256 publié, a été essayé sur le banc. La reprise directe du schéma Auth hébergé a révélé une incompatibilité de migration sur `client_id`. Le banc fonctionnel a donc initialisé le schéma standard avec le service Auth, puis restauré les six comptes et six identités depuis le dump, avec zéro ancienne session. Auth écoutait uniquement sur `127.0.0.1`, avec une clé de signature de test et sans serveur SMTP utilisable. Le mot de passe erroné a été refusé (`400 invalid_credentials`). Un mot de passe temporaire, défini uniquement sur le compte de la copie, a permis une connexion qui a émis un jeton pour l’identifiant Auth restauré. L’essai ne teste pas l’ancien mot de passe. Le service et la base jetables ont été arrêtés et supprimés. Aucun email envoyé. Le cloisonnement des profils Nova a été vérifié séparément lors de la restauration avec ACL. [Binaire officiel](https://github.com/supabase/auth/releases/tag/v2.199.0) · [Restauration Auth](https://supabase.com/docs/guides/self-hosting/restore-from-platform)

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

## Résultat de l’unique essai avec le format corrigé

Le 17 décembre 2026 à 23:12:54 UTC, AWS CLI 2.44.1 a repris la même archive chiffrée, la même clé d’objet et le même profil writer, avec `AWS_REQUEST_CHECKSUM_CALCULATION=when_required` et une seule tentative. Scaleway a de nouveau répondu `AccessDenied` (code CLI 254), sans identifiant de requête ni version. Le reader a ensuite obtenu HTTP 404 sur la clé exacte et une liste vide pour cette clé. Le writer voit le bucket dans `ListBuckets` sans indication de projet dans la commande, ce qui conforte la sélection du projet préféré. Le reader reçoit un refus pour cette opération. Le format direct écarte l’encodage en blocs comme explication suffisante du refus.

**Les deux profils ont les permissions distinctives inversées.** Contrôle signé sur le même bucket et la même clé absente. La fin de l’identifiant public et son empreinte tronquée permettent de rapprocher les résultats de la console sans utiliser de clé secrète.

| Profil AWS local | Identifiant public | ACL du bucket, versionnement et verrouillage par défaut | Rétention de la clé absente |
|---|---|---|---|
| `nova-backup-reader` | `…Q3S2` · `d7a84dbf8ed8` | Trois refus `AccessDenied` | `NoSuchKey` |
| `nova-backup-writer` | `…Z42W` · `98c1508e08f5` | Trois lectures réussies. ACL sans principal public, versionnement actif et Compliance de 30 jours. | `AccessDenied` |

Le relevé de console attribue les trois premières lectures à l’application lectrice et `GetObjectRetention` à l’application rédactrice. Les réponses concordent avec des alias WSL inversés. Les deux profils réussissent `ListObjectsV2` à la racine, sous `nova/` et hors de ce préfixe, avec zéro objet demandé. Ce droit de liste ne distingue pas les rôles et ne prouve aucun droit d’écriture hors préfixe. Les deux profils reçoivent `NotImplemented` pour `GetBucketLogging`. [Règles de bucket](https://www.scaleway.com/en/docs/object-storage/access-control/bucket-policies/) · [Permissions S3 et IAM](https://www.scaleway.com/en/docs/object-storage/access-control/s3-iam-permissions-equivalence/)

**Correction à valider.** Dans IAM, ouvrir les deux applications et lire la fin de leur identifiant de clé API. Si `Q3S2` correspond au rédacteur et `Z42W` au lecteur, remettre localement les deux paires de clés sous les alias prévus, conserver le fichier privé à 0600, puis refaire les seules lectures discriminantes. Si les associations sont déjà correctes, comparer les principaux des politiques IAM et de la règle de bucket avec les identifiants des applications. Le dépôt unique avec le profil corrigé exige un accord. Si le refus persiste après ces contrôles, transmettre au support la tentative du 17 décembre 2026 à 23:12:54 UTC, la clé d’objet de `tentative-cle.txt` dans le dossier privé et le motif 403. [Gestion des applications IAM](https://www.scaleway.com/en/docs/iam/how-to/create-application/) · [Contacter Scaleway](https://console.scaleway.com/support/tickets)

Le script local conserve désormais l’opération S3 et une catégorie d’erreur autorisée dans le journal d’échec. Le test simulé distingue `PutObject / AccessDenied` de `HeadObject / 403`, conserve le code de sortie et le reçu précédent, et vérifie que le détail brut n’apparaît pas.

### Dépôt et reprise réussis après correction des profils

Mamod a confirmé que la clé se terminant par `Q3S2` appartient à l’application writer et celle se terminant par `Z42W` à reader. Les deux alias WSL ont été corrigés dans le fichier privé à 0600. Les paires Access Key et Secret Access Key sont intactes. Le lecteur confirme l’ACL sans principal public, le versionnement et le verrouillage par défaut. Le rédacteur atteint le contrôle de rétention de la clé absente. Aucun réglage Scaleway ni droit d’accès n’a changé.

Le 17 décembre 2026 à 23:32:49 UTC, le rédacteur corrigé a effectué l’unique `PutObject` autorisé, avec l’archive chiffrée existante de 235 520 octets, le MD5 explicite et une condition de non-écrasement. Une version a été retournée. `HeadObject` sur cette version a confirmé sa taille et le chiffrement serveur AES256. `GetObjectRetention` a confirmé le mode **Compliance**, jusqu’au **16 janvier 2027 à 23:32:51 UTC**. L’accès anonyme à cette version est refusé avec HTTP 403. La version exacte a été téléchargée avec le compte lecteur. Son SHA-256 est identique à l’original, ses deux membres correspondent à l’inventaire et leur déchiffrement a réussi. Le reçu privé `recu-externe.json` conserve l’identifiant exact, l’empreinte et la date de rétention. [Verrouillage Scaleway](https://www.scaleway.com/en/docs/object-storage/data-protection/object-lock/) · [Dépôt conditionnel](https://www.scaleway.com/en/docs/object-storage/api-cli/using-conditional-writes/)

À 23:34:09 UTC, PostgreSQL 18 a restauré la version téléchargée, avec ses droits, sur une instance jetable accessible uniquement par socket Unix privée. Le relevé confirme **47 demandes, 50 événements, six profils reliés à six comptes Auth, six identités, cinq catégories, un contact et deux demandes témoins**. L’administrateur et le collaborateur ont chacun lu les 47 demandes. Le compte désactivé et le contexte sans session obtiennent zéro. L’instance a été arrêtée et supprimée. La preuve Auth locale déjà acquise reste applicable au même export vérifié par empreinte. L’exercice ne lance aucun service d’envoi et n’a ouvert aucune connexion à Supabase. L’export ponctuel date d’environ 22:18 UTC, soit 1 h 16 avant la fin de ce contrôle. Le relevé atteste ce point récupérable et cette restauration, avec une mesure de reprise complète sur incident et une cadence quotidienne encore à prouver.

Le reçu de cet essai ponctuel est réservé au dossier privé WSL. Garder le minuteur à l’arrêt jusqu’à validation d’un accès d’export quotidien approprié et d’un premier reçu produit sur la cible. L’autorisation d’utiliser `postgres` couvre uniquement l’export ponctuel déjà effectué.

Les copies locales du service et du minuteur passent `systemd-analyze verify` sous WSL avec les permissions d’installation prévues. L’horaire quotidien de 06 h UTC est reconnu. Le 18 décembre, après rétablissement de SSH par clé, le contrôle du VPS confirme le service installé et inactif, le minuteur désactivé et inactif, et l’absence de `/etc/nova/backup.env` et du reçu de la cible. Le compte Linux `nova-backup` ne résout aucun profil AWS dans son environnement de service isolé. L’inversion était locale à WSL et aucun profil cible n’est encore raccordé. Les essais locaux précédents couvrent les codes d’échec, la conservation du dernier reçu et le marqueur d’échec. Il reste à qualifier et autoriser un accès d’export quotidien, relier le profil rédacteur dédié et vérifier le premier reçu sur le VPS. [Rétablissement de l’accès](4-ouiheberg-configuration.md)

**Reprise après interruption.** Le profil Scaleway rédacteur du VPS appartient à `nova-backup`, mode 0600, et a permis une lecture signée en région Paris. Aucun profil lecteur n’a été transféré. Le premier passage a laissé un marqueur d’échec à **00:04:47 UTC le 18 décembre**, sans reçu. La liste Scaleway du préfixe de ce jour ne retourne aucun objet. La reprise n’a retrouvé ni `pg_dump` actif, ni répertoire temporaire d’export dans `/run`, ni fichier permanent `/etc/nova/backup.env`. Le compte de service pouvait écrire dans le dossier du reçu, mais le répertoire `/etc/nova` en mode 0700 lui interdisait de lire le certificat TLS. Le certificat public a été copié à l’identique dans `/etc/nova-backup/supabase-ca.pem`, sous un répertoire `root:nova-backup` en 0750 avec un fichier en 0640. Identité du contenu et lecture par le compte de service vérifiées. La connexion TLS et le premier reçu restent à prouver après cette correction. Les cinq tests ciblés de sauvegarde et de récupération passent localement.

Après confirmation explicite, **le premier passage depuis le VPS a réussi le 18 décembre à 06:14:01 UTC**, journal `sauvegarde.ok`, corrélation `1399aa9a-158f-48fe-a91c-338d75aeb0a0`. La connexion TLS vérifiée et le précontrôle montrent 27 tables Auth et 12 Nova, aucune lecture refusée ou filtrée et aucune table requise absente. Le service a produit un reçu réel à 0640, propriétaire `nova-backup:nova-backup`. La version exacte a été téléchargée avec le lecteur, qui reste sur WSL. Rétention **Compliance jusqu’au 17 janvier 2027 à 06:13:57 UTC**, SHA-256 et déchiffrement vérifiés. À 06:15:20 UTC, la restauration PostgreSQL isolée a retrouvé 47 demandes, 50 événements, six comptes, six profils et six identités. Les deux rôles actifs lisent chacun 47 demandes. Le profil désactivé et le contexte sans session obtiennent zéro. Le point source date de 06:13:50 UTC. La preuve Auth antérieure et l’exercice de réapplication des droits restent au dossier. La base jetable et les fichiers de connexion temporaires ont été supprimés.

Le minuteur quotidien reste désactivé. L’accès dédié doit couvrir Nova et Auth. Le compte applicatif testé ne lit pas Auth. La CLI standard de Supabase exclut Auth de son export par défaut et le forfait Free ne fournit pas de sauvegardes automatiques. Une exploitation quotidienne de `postgres` nécessiterait un accord distinct et augmente l’impact d’un accès au secret. [Sauvegardes Supabase Free](https://supabase.com/kb/faqs/platform/free-plan-backups) · [Droits et sauvegarde logique](https://supabase.com/kb/troubleshooting/pg_dump-fails-with-query-would-be-affected-by-row-level-security-policy-1d5783)

## Restauration isolée

### Accès quotidien recommandé sur Supabase Free

Le catalogue du projet montre **27 tables Auth**, dont **16 protégées par des règles de lecture des lignes**. Pour `postgres`, 16 droits de lecture sont directement délégables, mais `USAGE` sur `auth` ne l’est pas. Le compte d’application ne dispose pas de cet accès. Le même catalogue confirme que l’administrateur a `CREATEROLE`, `BYPASSRLS` et l’option d’administration de `pg_read_all_data`, sans être superutilisateur. Aucun rôle de sauvegarde dédié avec ouverture de session n’a été trouvé sous les noms de recette. Aucun gros objet PostgreSQL n’est présent. Aucun droit n’a été modifié.

Sur PostgreSQL jetable, la lecture globale seule a échoué sur les protections de lignes. Un administrateur sans superprivilège ayant les mêmes attributs a pu créer un rôle de sauvegarde distinct, lui déléguer `pg_read_all_data` et régler la lecture seule par défaut. Un véritable `pg_dump` des schémas `nova` et `auth`, ainsi qu’un export des rôles sans mots de passe, ont réussi avec cette identité. C’est la solution recommandée pour le premier essai quotidien sur la cible. La création du rôle et son essai sur Supabase restent à autoriser. [Configuration du rôle d’export Supabase](https://supabase.com/kb/troubleshooting/pg_dump-fails-with-query-would-be-affected-by-row-level-security-policy-1d5783)

Le rôle cumule la lecture globale et le contournement des règles ligne par ligne. `pg_dump --schema=auth --schema=nova` limite les données de l’archive. Ces filtres ne limitent pas les droits du compte. La lecture seule par défaut est modifiable par la session. Le catalogue ne montre pas de droit `PUBLIC` d’insertion dans `net.http_request_queue`, mais montre un droit `PUBLIC` d’exécuter `lo_create`. Conserver cette identité exclusivement dans le service de sauvegarde, sans partage avec l’application. Une compromission pourrait exposer plus que les schémas sauvegardés. `postgres` reste plus privilégié. L’export ponctuel est la solution de secours validée si l’identité dédiée échoue sur la cible. Il ne prouve pas une cadence quotidienne.

**Contrôle préalable à la création du rôle.** La lecture directe du catalogue de la cible confirme que `lo_creat`, `lo_create`, `lo_from_bytea`, `lo_put` et `lo_unlink` sont exécutables par `PUBLIC` et appartiennent à `supabase_admin`. Le compte `postgres` n’a pas l’option de délégation sur ces fonctions. Sur PostgreSQL jetable, le rôle candidat sans droit d’écriture dans une table Nova a pu ouvrir une transaction en écriture et créer un gros objet après un retrait de droit nominatif. La transaction a été annulée et aucun gros objet n’a subsisté. PostgreSQL additionne les droits individuels, hérités et publics. Le retrait individuel ne neutralise pas `PUBLIC`. L’exigence d’absence de droits d’écriture inutiles bloque donc la création du rôle sur la source. Une atténuation par fichier privé, lecture seule par défaut ou limitation du périmètre de `pg_dump` n’établit pas cette absence. Demander à Supabase une voie prise en charge pour retirer ces capacités du rôle dédié sans changement pour Auth et Nova, ou faire approuver explicitement le risque résiduel pour le seul projet fictif. [Rôle de sauvegarde Supabase](https://supabase.com/kb/troubleshooting/pg_dump-fails-with-query-would-be-affected-by-row-level-security-policy-1d5783) · [Privilèges PostgreSQL](https://www.postgresql.org/docs/17/sql-revoke.html)

**Qualification sur le projet fictif.** Mamod a accepté explicitement `BYPASSRLS` et les capacités résiduelles de `PUBLIC`. Le rôle `nova_backup_reader` a été créé et reçoit uniquement l’appartenance à `pg_read_all_data`, sans option de délégation. Le catalogue confirme l’absence de droits de superutilisateur, de création de bases et de rôles, de réplication et d’écriture ou de délégation sur les tables Nova et Auth. La lecture seule par défaut est active. La vérification TLS sous cette identité a trouvé 27 tables Auth et 12 Nova, sans lecture refusée ou filtrée et sans table requise absente. La lecture globale couvre plus de schémas que les deux inclus dans l’archive. Les capacités héritées de `PUBLIC` subsistent dans la limite de l’accord pédagogique.

Le fichier du mot de passe du service est à 0600 sous `nova-backup`. La configuration PostgreSQL est à 0640, propriétaire root et groupe `nova-backup`. Le fichier d’environnement de l’unité est à 0600 sous root. L’identifiant administrateur a servi au seul provisionnement et le fichier de saisie temporaire a été retiré. Le premier passage de `nova-backup.service` avec le compte dédié a terminé avec `Result=success` et le code 0 le **18 décembre 2026 à 07:00:56 UTC** (corrélation `b39bb9a3-2b29-40eb-99ae-3cb916167242`). Le reçu a été renouvelé et la sonde a accepté le nouveau point.

La version exacte déposée avec le compte dédié est verrouillée en mode **Compliance jusqu’au 17 janvier 2027 à 07:00:51 UTC**. Le lecteur WSL a téléchargé cette version, dont l’empreinte et le déchiffrement ont été vérifiés. La restauration PostgreSQL isolée a retrouvé 47 demandes, 50 événements, six comptes, six identités, six profils et les huit annulations. Les deux rôles actifs ont lu 47 demandes chacun. Le rôle désactivé et le contexte sans session obtiennent zéro. Dans la copie isolée, **38 anciennes sessions et 43 jetons de renouvellement** ont été retirés. Les six comptes et leurs identités sont présents. Le point restauré date de 07:00:43 UTC et était disponible à 07:01:45 UTC, soit environ 62 secondes après son horodatage. Le contrôle SQL a pris environ deux secondes à partir du démarrage du banc de restauration, hors préparation et téléchargement. Les preuves Auth du banc précédent couvrent la connexion sur une copie avec des clés de signature distinctes. La base jetable et la copie téléchargée ont été retirées. Les preuves et le reçu restent en espace privé.

Un minuteur transitoire systemd a ensuite déclenché `nova-backup.service` après 12 secondes, sans modifier la cadence de l’unité permanente. Le passage planifié a terminé le **18 décembre à 07:02:49 UTC**, code 0, corrélation `bb2be48c-0883-46ef-b259-53638dc7ce68`. La sonde a validé le reçu actualisé. Le minuteur transitoire a été arrêté après cet unique déclenchement. La restauration du premier passage reste la preuve de reprise, et le second passage établit le déclenchement automatique.

Après qualification, les deux minuteurs permanents ont été activés et enregistrés pour le démarrage du VPS. La première échéance du calendrier quotidien est le **19 décembre à 06:00 UTC** et la dernière le **10 février 2027 à 06:00 UTC**. Le déclenchement automatique de sauvegarde déjà observé est celui du minuteur de qualification à **07:02 UTC**.

**Relevé et validation du 24 décembre.** Le journal systemd confirme six sauvegardes réussies à 06 h UTC du 19 au 24 décembre. Le 24, le minuteur a déclenché à 06 h 00 min 04 s UTC et le service a terminé avec le code 0. Le reçu, vérifié à 06 h 00 min 17 s UTC, correspond à la version exacte protégée jusqu’au 23 janvier 2027 sur Scaleway. Le marqueur d’échec conservé date du 18 décembre et précède le point réussi. Mamod a validé ces preuves et levé la réserve sur la première échéance permanente. Ce relevé est en lecture seule et ne constitue pas un nouvel exercice de restauration.

Le minuteur permanent de surveillance s’est déclenché à **07:05 UTC** puis toutes les cinq minutes. Le contrôle cible est passé à UP. Au relevé du **18 décembre à 11:16 UTC**, la dernière transmission réussie datait de **11:15:05 UTC**. Sonde, file et reçu étaient au nominal. Les deux services ponctuels avaient terminé avec le code 0. Docker et Nginx étaient actifs et activés au démarrage, le conteneur applicatif tournait avec la politique `unless-stopped` et la route publique des catégories répondait en HTTPS 200. Les deux canaux email applicatifs étaient désactivés et aucun fichier temporaire d’administration n’a été trouvé. Aucun redémarrage intégral ni nouvel exercice d’alerte n’a été effectué pour ce relevé.

**Instructions préparées, à exécuter après accord.** Dans `psql` sur le projet fictif Nova, créer le rôle avec la connexion désactivée. Le mot de passe est saisi deux fois avec l’invite masquée de `psql`. En cas d’échec avant l’ouverture de session, laisser le rôle sans connexion jusqu’à correction.

```sql
BEGIN;
CREATE ROLE nova_backup_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION INHERIT BYPASSRLS;
GRANT pg_read_all_data TO nova_backup_reader;
ALTER ROLE nova_backup_reader SET default_transaction_read_only TO on;
COMMIT;
\password nova_backup_reader
ALTER ROLE nova_backup_reader LOGIN;
```

Le service de connexion choisit le pooler **de session sur 5432**, le projet Nova fictif, la base `postgres`, l’utilisateur `nova_backup_reader.<référence-du-projet>`, `sslmode=verify-full` et `sslrootcert=/etc/nova-backup/supabase-ca.pem`. Le fichier `PGSERVICEFILE` est lisible par `nova-backup` et protégé en écriture. Libpq attend le mot de passe dans le `PGPASSFILE` à 0600, appartenant au compte Linux de sauvegarde et hors Git. Le fichier `/etc/nova/backup.env` à 0600 référence ces chemins, le profil Scaleway rédacteur existant et la clé publique `age`. La clé privée `age` reste sur le poste de restauration. Le précontrôle sous l’identité dédiée doit confirmer la couverture des deux schémas avant tout premier passage. Relier ensuite le script de travail et les unités vérifiés, contrôler le reçu avec la sonde, puis activer le minuteur seulement après l’accord distinct et la réussite du passage réel.

### Surveillance, rétention et arrêt planifié

Audit du VPS en lecture seule le 18 décembre. Profil rédacteur associé à la clé confirmée, répertoire AWS à 0700, fichier à 0600, certificat du service à 0640 et reçu à 0640. Les copies installées passent `systemd-analyze verify`. La sauvegarde est prévue à **06 h UTC**, avec rattrapage d’un passage manqué après redémarrage grâce à `Persistent=yes`. La sonde est prévue toutes les cinq minutes, sans rattrapage. Elle signale un reçu absent ou une preuve âgée d’au moins **24 heures**. Sur le VPS, la sonde reconnaît aujourd’hui le reçu et la configuration de relais. Aucune exécution concurrente ni dépôt en cours n’a été observé. Les deux minuteurs étaient désactivés et aucun redémarrage n’a été provoqué.

Healthchecks affiche cinq minutes de période et cinq minutes de grâce avec les intégrations Proton et Yahoo. Le dernier événement du contrôle cible est la pause après l’exercice. La sonde applicative vérifie la fraîcheur toutes les cinq minutes lorsqu’elle est planifiée. Un échec explicite est transmis au relais dès le contrôle suivant. La grâce de Healthchecks concerne les signaux manquants si le minuteur ou le VPS cesse de fonctionner. Après accord, qualifier d’abord la sauvegarde et le nouveau reçu. Quand la lecture sans relais affiche `file: ok` et `sauvegarde: ok`, reprendre le contrôle Healthchecks et activer son minuteur. Vérifier la réception des signaux habituels sans créer un autre incident de recette. [Paramètres Healthchecks](https://healthchecks.io/docs/configuring_checks/)

Le script installé est antérieur à la copie de travail qui a produit le reçu de la recette. Préparer l’installation des deux fichiers vérifiés `sauvegarde.bash` et `precontrole-export-supabase.sql` avec le réglage de service, avant d’activer le minuteur. Les journaux des deux unités ne contiennent aucune entrée depuis le 17 décembre. Le passage contrôlé a été exécuté directement sous le compte de service et le relevé `sauvegarde.ok` vient du lanceur ponctuel. La copie de travail garde un verrou exclusif et ne remplace le reçu qu’après lecture de la version et de sa rétention. Le nouveau test WSL envoie un `SIGTERM` au script et vérifie le code 143, le maintien du reçu précédent et le marqueur d’échec. Après un arrêt brutal, aucun processus ne peut garantir l’écriture du marqueur. La sonde s’appuie alors sur le reçu existant et détecte son dépassement d’âge. Les comportements après redémarrage sont déduits de la configuration systemd et restent à confirmer lors d’un redémarrage autorisé.

La règle Scaleway active `nova-backups-expiration` vise `nova/`. Dans la console, la version courante expire après **30 jours**, les versions non courantes après **1 jour** et les transferts multiparties incomplets après **7 jours**. Il n’y a pas de changement de classe. Le verrouillage Compliance de 30 jours protège la version archivée jusqu’à sa date d’échéance. Le cycle de vie peut ensuite laisser des marqueurs dans un bucket versionné. Vérifier les versions et marqueurs avant de considérer le bucket vide. Les profils limités ne peuvent pas lire les règles de cycle de vie ni lister les versions, ce qui a été confirmé en lecture. [Cycle de vie Scaleway](https://www.scaleway.com/en/docs/object-storage/storage-classes/lifecycle-rules/) · [Object Lock](https://www.scaleway.com/en/docs/object-storage/data-protection/object-lock/)

Le listing authentifié montre **quatre archives de 235 520 octets**, soit **942 080 octets** au 18 décembre. À taille constante, prévoir environ **7,54 Mo** pour 32 points. Le quota d’essai de **750 Go** est partagé dans l’organisation. Mamod a validé le dernier point automatique le **10 février 2027 à 06 h UTC**. Avec 54 passages futurs jusqu’à cette date, la projection Nova sans suppression est de **13,66 Mo**. L’usage total de l’organisation n’a pas été mesuré. Cette date laisse 30 jours de verrouillage, un jour d’expiration des versions non courantes et une marge pour le traitement asynchrone de la règle. Vérifier la disparition effective des versions et marqueurs avant le 15 mars. Tout stockage restant après la fin de l’essai peut être facturé. [Conditions de l’essai Scaleway](https://www.scaleway.com/en/docs/object-storage/faq/)

Le calendrier systemd s’arrête le 10 février à 06 h UTC. Un contrôle de date vérifie aussi l’échéance avant l’export puis juste avant le dépôt. Il couvre un lancement manuel ou un rattrapage après redémarrage. Le banc WSL confirme le passage le dernier jour, le refus après cette date et l’absence de dépôt si la date change pendant l’export. Le reçu précédent reste intact. `systemd-analyze calendar` ne trouve aucune occurrence après le dernier passage. Les deux scripts, le service et le minuteur corrigés ont été installés sur le VPS. Le contrôle systemd et la comparaison des fichiers ont réussi. Un lancement ciblé sur le VPS avec une échéance passée et un environnement sans identifiants a journalisé `sauvegarde.hors_periode` puis terminé avec le code 0, sans toucher au reçu. Les deux minuteurs restent désactivés.

Pour l’arrêt après autorisation, désactiver le minuteur de sauvegarde, vérifier qu’aucun passage n’est en cours et garder le reçu et la clé de restauration jusqu’à la fin du besoin. Mettre ensuite le contrôle Healthchecks en pause si le service s’arrête. Dans la console, inventorier les versions et leurs protections. Après leur expiration et l’accord de suppression, retirer les versions restantes et les marqueurs du seul périmètre Nova, vérifier que le bucket est vide, puis retirer le rôle dédié, les fichiers de connexion de service et les accès Scaleway devenus inutiles. Le bucket ne doit être supprimé que si son inventaire ne contient aucune donnée à conserver.

### Réouverture d’Auth après restauration

Tenir la cible de restauration isolée et les deux canaux email coupés avant de démarrer Auth. Utiliser de nouvelles clés de signature. Supprimer, dans **la copie restaurée uniquement**, les anciens jetons de renouvellement puis les anciennes sessions, sans retirer les utilisateurs ni leurs identités. Le test PostgreSQL jetable a restauré des comptes, identités, sessions et jetons fictifs, puis vérifié que les deux dernières tables étaient vides tandis que les deux premières conservaient leurs données. Une connexion réelle avait déjà réussi sur une copie isolée de l’export avec une nouvelle clé de signature et le secret temporaire de la copie. Le retrait des jetons est nécessaire en plus de la rotation des clés : un ancien jeton de renouvellement conservé peut être échangé contre une nouvelle session. [Restauration Auth Supabase](https://supabase.com/docs/guides/self-hosting/restore-from-platform)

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
