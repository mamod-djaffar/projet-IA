# Nova Services — Décisions et recette du relais d’alerte et de la notice

## 4.6 — Canal d’alerte à retenir

**Recette pédagogique gratuite sur le poste existant** · Healthchecks.io Hobbyist avec le Planificateur de tâches Windows. Ce montage couvre la séance locale et les notifications indépendantes de TEM. Hébergement réel et sonde Amsterdam suivent la validation distincte de l’architecture.

1. Dans Healthchecks.io, créer un contrôle de type **Simple**. Choisir cinq minutes de période et cinq minutes de grâce. Dans **Integrations**, ajouter et confirmer la boîte du titulaire et celle du suppléant. Activer les deux intégrations pour ce contrôle et vérifier les notifications de rétablissement. Employer un nom générique et conserver l’URL unique dans la configuration privée.
2. À la racine du dépôt, garder le secret privé existant de la sonde dans `.env.local`. Ajouter ou mettre à jour `NOVA_MONITOR_ORIGIN=http://localhost:3000` et `NOVA_MONITOR_HEARTBEAT_URL` avec l’URL du contrôle, sans chemin `/fail`. Saisir l’URL directement dans le fichier ignoré par Git. Vérifier le format avec la commande ci-dessous. Elle renvoie `{"sonde":true,"relais":true}`.
3. Pendant la séance autorisée, vérifier d’abord que la sonde est saine et lancer la tâche limitée à trente minutes. Sur le tableau Healthchecks, attendre le premier signal normal. Désactiver temporairement la tâche pendant que le contrôle reste actif. Mesurer la réception de l’alerte dans les deux boîtes, puis réactiver la tâche pendant la séance et vérifier le retour normal. Cette coupure teste une absence de signal sans modifier l’application ni ses demandes. Une mise en veille du poste est aussi interprétée comme une absence de signal.

```powershell
node --env-file=.env.local scripts/exploitation/sonder.mjs --verifier-configuration
$novaNom = 'Nova-Recette-Alerte'
$novaAction = New-ScheduledTaskAction -Execute (Get-Command node.exe).Source -Argument '--env-file=.env.local scripts/exploitation/sonder.mjs' -WorkingDirectory (Get-Location).Path
$novaTrigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5) -RepetitionDuration (New-TimeSpan -Minutes 30)
Register-ScheduledTask -TaskName $novaNom -Action $novaAction -Trigger $novaTrigger
```

Pour la coupure de recette, exécuter `Disable-ScheduledTask -TaskName $novaNom` après un premier signal normal. Pour le rétablissement, exécuter `Enable-ScheduledTask -TaskName $novaNom`, puis `Start-ScheduledTask -TaskName $novaNom`. Attendre le signal de rétablissement à l’écran et les deux notifications. À la fin de la séance, mettre le contrôle Healthchecks en pause et retirer la tâche locale de recette. Si la sonde locale n’est pas saine avant le premier signal, utiliser l’environnement fictif d’exploitation plutôt que de modifier des données métier pour forcer un succès.

Le service d’envoi d’alertes est gratuit pour cette recette. La planification Amsterdam reste à chiffrer avant activation, car les références à des secrets Scaleway peuvent être facturées même si le calcul reste dans son enveloppe gratuite. Le tarif publié par version est de 0,04 € HT par mois, et les lectures sont facturées séparément. [Offre gratuite Healthchecks.io](https://healthchecks.io/pricing/) · [Deux destinataires](https://healthchecks.io/docs/faq/#can-i-send-notifications-to-more-than-one-person) · [Tarifs Secret Manager](https://www.scaleway.com/en/pricing/security-and-account/)

### Montage hébergé prévu par l’architecture

**Recommandation du 11 décembre 2026 pour le challenge** · Healthchecks.io Hobbyist, à 0 €/mois pour 20 vérifications, combiné à la tâche Scaleway Serverless Jobs déjà prévue dans l’architecture. La tâche contacte la sonde Nova toutes les cinq minutes. Healthchecks.io reçoit uniquement un signal de succès ou d’échec et prévient le titulaire et le suppléant avec son propre canal email. Un signal manquant déclenche aussi une alerte si la tâche s’arrête. Aucune machine à maintenir et aucun relais SMTP à fournir. [Tarifs Healthchecks.io](https://healthchecks.io/pricing/) · [Plusieurs destinataires](https://healthchecks.io/docs/faq/#can-i-send-notifications-to-more-than-one-person)

Le quota de calcul publié couvre jusqu’à 400 000 secondes par mois à 0,5 vCPU et 1 Go de RAM. Avec une exécution toutes les cinq minutes, plafonnée à 30 secondes et sans relance automatique, le maximum théorique sur 31 jours est de 267 840 secondes pour ce seul travail. Vérifier le quota partagé et les éventuels frais du registre d’images avant activation. Choisir seulement un montage dont les ressources restent dans les enveloppes gratuites. [Quota et conditions Scaleway Jobs](https://www.scaleway.com/en/docs/serverless-jobs/faq/)

Enregistrer un nom technique générique. Éviter les références, le contenu des demandes, les journaux Nova, les adresses des demandeurs et le secret de la sonde dans les signaux. Utiliser deux boîtes de fonction autorisées. Healthchecks.io déclare un stockage principal en Allemagne, des prestataires susceptibles de traiter des informations hors EEE et l’absence d’accord de sous-traitance avec ses clients. La proposition convient au test pédagogique sous réserve d’une revue des coordonnées techniques et de leurs garanties. Avant le pilote avec des données réelles, faire valider les rôles RGPD et les éventuels transferts, puis vérifier la réception réelle par les deux personnes. Le service ne garantit pas contractuellement le délai de réception. [FAQ sécurité et DPA](https://healthchecks.io/docs/faq/#can-you-share-your-data-processing-agreement-dpa) · [Politique de confidentialité et prestataires](https://healthchecks.io/privacy/)

Pour la recette autorisée, vérifier deux intégrations email et activer les alertes et rétablissements. Déclarer une période de cinq minutes et cinq minutes de grâce. Stocker l’URL privée du signal dans `NOVA_MONITOR_HEARTBEAT_URL` et le secret Nova uniquement dans `NOVA_MONITOR_SECRET` de la tâche. Dans son environnement, la commande est `node scripts/exploitation/sonder.mjs`. Déclencher un échec fictif, vérifier l’arrivée aux deux boîtes en moins de quinze minutes, puis restaurer la sonde et vérifier les deux messages de retour. Exercer aussi l’absence de signal et reporter les horodatages. [Procédure d’exploitation Nova](4-exploitation-et-ouverture.md)

### Options chiffrées si l’offre gratuite ne convient pas à l’exploitation

Option gratuite à privilégier pour le pilote si l’équipe dispose déjà d’une machine toujours allumée en UE, distincte du serveur Nova, et d’un relais SMTP professionnel indépendant de TEM : **Uptime Kuma auto-hébergé**. Configurer une requête HTTPS toutes les cinq minutes vers `/api/exploitation/sante`, avec le secret dans l’en-tête `Authorization`, vérification TLS et seul le code `200` admis. Adresser les alertes et rétablissements aux deux boîtes professionnelles déjà utilisées. Conserver un appel de secours et les horaires du titulaire et du suppléant. L’outil est libre et le surcoût d’abonnement est nul si ces ressources existent déjà. Son installation, ses mises à jour et une éventuelle nouvelle machine restent à prévoir. Vérifier les garanties du relais, la réception par les deux personnes et le délai réel avec une coupure fictive, puis avec un échec de sauvegarde. Ce contrôle direct reste externe au serveur et ne requiert aucun changement de l’API Nova. [Uptime Kuma, documentation officielle](https://github.com/louislam/uptime-kuma)

Si ces ressources gratuites manquent, la solution chiffrée conserve la tâche Scaleway à Amsterdam toutes les cinq minutes et raccorde ses alertes à **Cockpit**. Prévoir une règle d’échec et une d’absence d’exécution depuis dix minutes. Le tarif publié à Paris est de 0,015 € HT par jour et par règle active, soit environ 0,90 € HT pour deux règles sur 30 jours, hors éventuels dépassements du quota Jobs. Confirmer le tarif à Amsterdam. [Alertes Serverless Jobs](https://www.scaleway.com/en/docs/serverless-jobs/how-to/configure-alerts-jobs/) · [Contacts Cockpit](https://www.scaleway.com/en/docs/cockpit/quickstart/) · [Tarifs Cockpit](https://www.scaleway.com/en/pricing/managed-services/#cockpit) · [Quota Jobs](https://www.scaleway.com/en/docs/serverless-jobs/faq/)

Cockpit exige une confirmation de l’indépendance de ses notifications vis-à-vis de TEM. Pour le canal retenu, consigner la région, les modalités de traitement des adresses, les éventuels sous-traitants et les garanties selon AD-7. Limiter le message à l’état technique du service. Un changement du dispositif de surveillance prévu par l’architecture est à consigner après décision. [Accord de sous-traitance Scaleway](https://www-uploads.scaleway.com/DPA_2024_FR_0230ccdb42.pdf)

Le forfait Business de Healthchecks.io affiche 20 USD par mois. Il conserve les mêmes conditions d’accord de sous-traitance. La recette pédagogique proposée ci-dessus utilise le forfait Hobbyist gratuit. [Tarifs Healthchecks.io](https://healthchecks.io/pricing/) · [FAQ](https://healthchecks.io/docs/faq/)

La tâche `node scripts/exploitation/sonder.mjs` lit `NOVA_MONITOR_HEARTBEAT_URL` en plus de l’origine et du secret existants. L’URL provient du contrôle par UUID. Un résultat normal transmet le signal au point de contrôle. En cas d’échec ou d’API de santé inaccessible, la tâche transmet le signal au chemin `/fail`. La tâche ne transmet ni contenu de demande ni autorisation de la sonde au relais. Sans URL configurée, elle reste un contrôle local. [API des signaux Healthchecks.io](https://healthchecks.io/docs/http_api/)

Une fois les variables renseignées dans l’environnement de la tâche, contrôler leur format avec `node scripts/exploitation/sonder.mjs --verifier-configuration`. Le résultat attendu est `{"sonde":true,"relais":true}` et le code de sortie est zéro. Ce contrôle n’affiche ni secret ni URL et ne fait aucun appel au réseau. Il a été testé avec une configuration fictive valide et une URL de relais rejetée. Tester l’incident et le rétablissement après décision sur le canal et ses destinataires.

## Préparation de la migration de la sonde

**État du projet de recette au 10 décembre 2026.** Mamod a appliqué la migration et vérifié les droits `t | f` du compte dédié et sa connexion. L’appel au Next.js redémarré a donné `404` sans secret et `503` avec le secret, avec `file: retard` et `sauvegarde: indisponible`. La lecture Supabase en service est confirmée. L’installation décrite ci-dessous sert pour un autre environnement. Le retard indique qu’un envoi en attente a dépassé son échéance de cinq minutes. Il ne donne ni sa référence ni son état chez TEM. Consulter séparément l’issue du message déjà accepté sur sa référence initiale.

Le fichier du lot d’exploitation est `supabase/migrations/20261210012000_operational_health.sql`. Dans le `psql` administrateur avec SSL du projet de recette, vérifier d’abord que le travailleur est présent et que la migration de la sonde reste à appliquer.

```sql
SELECT
  to_regprocedure('nova.reserve_confirmation(text,text)') IS NOT NULL AS travailleur_prêt,
  to_regprocedure('nova.operational_queue_status()') IS NOT NULL AS sonde_déjà_appliquée;
```

Le résultat attendu avant application est `true, false`. Si le travailleur est absent, appliquer d’abord `20261210011500_confirmation_worker.sql` avec ses prérequis. Une sonde déjà présente doit être vérifiée sans rejouer son DDL. Les liens d’activation et de récupération utilisent séparément `20261210011800_team_account_links.sql`, selon son état dans le projet.

```text
\set ON_ERROR_STOP on
\i 'C:/Users/arago/Desktop/projet-IA/supabase/migrations/20261210012000_operational_health.sql'
```

Attendre `COMMIT`. Si le compte de connexion dédié n’a pas déjà été créé, exécuter une seule fois les deux commandes suivantes.

```sql
CREATE ROLE nova_operational_web LOGIN NOBYPASSRLS;
GRANT nova_operational_reader TO nova_operational_web;
```

Définir son mot de passe dans le même terminal avec `\password nova_operational_web`. Renseigner `NOVA_MONITOR_DATABASE_URL` en reprenant l’hôte, le certificat, `sslmode=verify-full` et, si nécessaire, le suffixe de projet de l’URL de connexion. Configurer un `NOVA_MONITOR_SECRET` distinct du secret du travailleur email. [Configuration de la sonde](4-6-4-7-sonde-et-sauvegarde.md)

## 4.8 — Texte et règles à valider

Pour la séance pédagogique, approuver le texte court et le texte détaillé proposés pour le challenge, puis confirmer le contact réellement joignable par les testeurs. Les mentions d’une exploitation réelle font l’objet de la validation distincte ci-dessous. [Texte du challenge soumis à validation](../notice-donnees-brouillon.md)

Recommandation. Utiliser la notice courte dans le formulaire et le détail dépliant, avec une adresse professionnelle dédiée à l’exercice des droits. Limiter la finalité au dépôt, à la confirmation et au traitement des demandes tels qu’ils figurent dans le PRD. Faire approuver par le responsable du traitement son identité et ses coordonnées, la base juridique liée à cette finalité, le contact, les destinataires et prestataires, les éventuels transferts et garanties, les durées, exceptions et droits applicables. Indiquer comment exercer ces droits et la possibilité d’introduire une réclamation auprès de la CNIL. [Brouillon de texte et décisions restantes](../notice-donnees-brouillon.md) · [Mentions d’information CNIL](https://www.cnil.fr/fr/exemples-de-formulaire-de-collecte-de-donnees-a-caractere-personnel)

Conserver pour instruction les repères déjà acceptés dans le dossier. Douze mois après le dernier passage à Traitée, trente jours pour les journaux de diagnostic et les sauvegardes, six mois pour les traces de sécurité. Documenter en plus la durée maximale des demandes ouvertes et celle de l’identification des anciens collaborateurs, les exceptions motivées, la procédure d’exercice des droits et l’effacement chez les prestataires. La revue des quatre-vingt-dix jours sert à décider quoi faire d’une demande ouverte.

Après validation du contenu par le responsable, déposer le fichier hors Git sur l’environnement autorisé. L’application n’affiche que les champs du format suivant. Les valeurs vides ci-dessous montrent les rubriques encore ouvertes et ne constituent pas une notice publiable.

```json
{
  "approved": false,
  "controller": "",
  "controllerContact": "",
  "rightsEmail": "",
  "legalBasis": "",
  "recipients": "",
  "transfers": "",
  "retention": "",
  "rights": ""
}
```

Basculer `approved` sur `true` uniquement après validation complète et renseigner le chemin dans `NOVA_PRIVACY_NOTICE_FILE`. Vérifier la présence de la notice complète avant toute utilisation réelle. En recette fictive, l’absence de fichier ou un fichier non approuvé conserve le bloc d’information de démonstration.

## Vérifications groupées après accord

1. Sur l’environnement isolé autorisé, vérifier `200` lorsque les dépendances sont prêtes. Simuler une seule tentative de sauvegarde en échec alors qu’un reçu récent existe. Vérifier `503` avec `sauvegarde: echec`, puis `200` après une sauvegarde réussie si la file est saine. Consigner le même incident dans le canal, la réception auprès des deux destinataires, le délai visé de moins de quinze minutes et le retour à l’état normal. Cette recette ne déclenche aucun email TEM.
2. À l’écran, vérifier le texte court et le texte détaillé validés, puis le contact affiché. Le fonctionnement du volet au clavier et les opérations sur données fictives ont déjà été exercés. Faire valider la procédure et son relevé par la personne habilitée. [Exercice 4.8](4-8-revue-demandes-inactives.md)
3. Enregistrer ces deux validations séparément du choix d’ouvrir le pilote. Conserver la première confirmation Yahoo comme preuve et utiliser de nouvelles références fictives lors des essais suivants. [Preuve de réception et recette groupée](../recette-scaleway-tem.md)
