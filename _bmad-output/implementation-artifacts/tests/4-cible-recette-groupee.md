# Nova Services — Préparation de la recette sur la cible

Pour la remise du challenge, utiliser une cible isolée avec des données fictives. Relever séparément dépôt, liste, recherche et détail sur un petit échantillon et joindre les preuves email déjà acquises, complétées d’un contrôle ciblé. Vérifier une seule chaîne d’alerte et une sauvegarde quotidienne externe protégée avec restauration. Les scénarios de charge étendue et le pilote réel décrits dans les fiches historiques restent disponibles pour une ouverture ultérieure autorisée. [Critères de remise](../../planning-artifacts/epics.md#epic-4)

La cible validée est le VPS Linux 04G OuiHeberg à Marseille, au mois sans engagement, pour Next.js avec Supabase géré. Vérifier le pare-feu de l’hôte, les connexions IPv4 et IPv6 prévues et l’adresse observée par Nginx avant le contrôle des limites de dépôt et de connexion. [Configuration OuiHeberg](4-ouiheberg-configuration.md) · [Publication et retour](4-preparation-vps-1.md)

La tâche email peut être appelée depuis n’importe quel planificateur autorisé. Renseigner `NOVA_CONFIRMATION_ORIGIN`, `NOVA_CONFIRMATION_WORKER_SECRET` et, pour le précontrôle, `NOVA_EMAIL_TEST_RECIPIENT` dans les secrets du poste ou du service, hors dépôt. Après publication autorisée, `node scripts/exploitation/confirmation-planifiee.mjs --verifier` vérifie la route en lecture seule. La tâche périodique prévue utilise `--executer` seulement après autorisation des envois. Le mode recette configuré sur le serveur continue de limiter les envois à la boîte autorisée. Aucun appel réel n’a été déclenché par les tests de ce lanceur.

Les quatre connexions Supabase ont passé le contrôle en lecture seule depuis le PC. Depuis la racine du dépôt, `node --env-file=.env.local scripts/exploitation/verifier-connexions.mjs` indique l’état des quatre rôles sans afficher leurs coordonnées. Sur la cible autorisée, exécuter `node scripts/exploitation/verifier-connexions.mjs` dans l’environnement qui injecte déjà les quatre connexions. Attendu : quatre états `conforme` et code 0.

État au 14 décembre 2026. La recette peut utiliser des données fictives. L’accord sur la cible et l’autorisation de publication d’essai précèdent son installation et son usage. L’audit global et l’ouverture du pilote ont leurs propres autorisations.

## Critères et ressources avec le choix de Mamod

Le 14 décembre, Mamod a demandé de conserver le PC, Supabase, Scaleway TEM et Healthchecks. Aucun achat ni publication approuvée. Le choix ne change ni les critères d’acceptation ni l’architecture prévue pour l’usage réel.

| Story | À terminer avec les ressources existantes | Preuve qui demande une ressource hébergée distincte ou la cible réelle |
|---|---|---|
| 2.2 | Alerte et rétablissement réels vérifiés sur la vraie sonde Nova avec base fictive, le 16 décembre. | Joindre le relevé acquis. La preuve de la surveillance périodique de la cible relève de 4.6. |
| 4.1 | Retour sur la même base déjà démontré en local, ainsi que le prévol du PC. Les versions et références peuvent être préparées sur le PC. | C1–C3 sur la cible approuvée : version réellement publiée, contrôles après mise en service et retour de version sur cette cible. Le Supabase déjà hébergé ne fournit pas à lui seul un hébergement de l’application. |
| 4.2 | Les profils et restrictions en base sont éprouvés. Le banc Nginx du PC a prouvé localement HTTPS, le remplacement des en-têtes et l’exclusion du jeton du journal d’accès. | C3 : certificat de la cible, isolement réel des ports de Next.js, PostgreSQL, Auth et des outils privés, configuration et journaux réels du proxy. Le contrôle associé à P-1 passe sur la cible autorisée avant ouverture. |
| 4.5 | C3 démontré localement. C4 validé pour Yahoo : dix confirmations sous cinq minutes, borne maximale 56 388 ms. | C1–C2 : preuve des délais jusqu’à l’affichage dans une configuration représentative, avec les conditions de mesure et les quatre types d’opération. |
| 4.6 | Quatre notifications réelles reçues en recette. Le contrôle distinct et la saisie masquée pour la cible sont préparés. | Vérifier la chaîne périodique externe au service d’envoi, son délai, la reprise et le compte rendu sur la cible. |
| 4.7 | Restaurer localement a déjà prouvé C2 et les cas fictifs de C3. C’est la base du scénario de reprise sur la cible, sans reprise automatique des envois incertains. | C1 : espace d’archives privé distinct, réellement versionné, protégé 30 jours avec une sauvegarde quotidienne. TEM seul ne fournit pas cet espace. C4 et la reprise réelle demandent des points et délais de la configuration retenue. L’instance de restauration doit être isolée, sans exiger par principe l’achat d’un deuxième VPS. |
| 4.8 | Approbation de la notice réelle, durées et exceptions, procédure humaine et vérification auprès des prestataires déjà utilisés. Les preuves pédagogiques restent acquises. | Aucune exigence d’un nouveau serveur propre à la story. Les règles définitives doivent être approuvées avant toute exploitation réelle. |
| 4.9 | Compléter le dossier, le responsable de démonstration et le contact de support. Le test de retranscription est acquis. | Joindre l’URL, la version et les preuves applicables à la remise, puis dater la décision de remise. |
| 5.1 | Deux exercices fictifs réussis dans Edge et guide court disponible. Contrôle manuel de lecture confirmé. | Joindre les preuves déjà acquises au dossier de remise. |
| 5.2 | Préparer le bilan avec les preuves locales, simulées et les écarts. | Ajouter les résultats de la cible et relier les corrections à leur vérification. |

## Inventaire et prérequis

| Bloc | Ressources disponibles | À préparer sur la cible approuvée |
|---|---|---|
| Serveur, version et adresse web | Dépôt GitHub, build Next.js local, retour de version prouvé sur une base de recette locale, PC Windows et Edge. Accès DNS démontré pour le domaine d’envoi. | Cible OuiHeberg validée. Après les autorisations, préparer le DNS de recette, HTTPS et deux images repérables. Vérifier les accès depuis l’extérieur. |
| Base et comptes | Projet Supabase hébergé utilisé pour la recette, migrations déjà vérifiées sur ce projet, rôles séparés, accès de recette administrateur et collaborateurs. | Confirmer la région, le forfait, l’isolement des données et comptes fictifs publiés, les secrets et la connexibilité en TLS vérifié depuis la cible. |
| Emails | Scaleway TEM Essential à Paris, domaine `mail.nova.pharmaciearago.com` validé, envois API et SMTP Auth déjà exercés, confirmations Yahoo et réinitialisations Orange reçues. | Sur la cible de recette, lier l’expéditeur approuvé, la boîte de test, la configuration Auth et les tâches prévues. Réserver les envois à la boîte autorisée. Couper les deux fonctions email et bloquer le SMTP pour la charge et la restauration. Les dix confirmations déjà reçues servent au relevé des délais. |
| Surveillance | Healthchecks.io Hobbyist, deux destinataires d’essai, alerte de sonde fictive reçue en 7 min 30 s. Minuteur Nova préparé et phases exercées avec un relais simulé. | Réutiliser le canal indépendant de TEM dont les garanties conviennent à la recette. Réserver le contrôle, stocker son URL en privé, activer la tâche sur la cible après accord et relever l’alerte et le rétablissement. |
| Sauvegardes | Scripts de sauvegarde et de contrôle, export chiffré vérifié, restauration PostgreSQL native et parcours Edge réussis sur le PC. | Vérifier le bucket Scaleway déjà configuré, la couverture de l’export quotidien et la protection de 30 jours. Séparer les identités, la clé de déchiffrement et les secrets de reconstruction. Prévoir une restauration isolée avec envois coupés. |
| Mesure et démonstration | Banc local étendu, parcours fictifs vérifiés, notice pédagogique et calculateur de bilan prêts. | Préparer un petit jeu fictif et relever séparément les quatre parcours en gardant actives les limites anti-abus. |

Ne publier que Nginx en HTTP pour la redirection et en HTTPS pour l’application. Next.js, PostgreSQL, Supabase Auth et les outils d’administration restent privés, avec accès d’exploitation réservé. Nginx doit remplacer l’adresse client transmise à l’application par celle qu’il a observée et exclure les jetons et les paramètres sensibles de ses journaux. Fixer la version exacte du paquet dans `NOVA_RELEASE_VERSION`. Les secrets restent dans l’environnement de chaque service, et les vérifications de rôle et SMTP restent limitées à la recette.

## Coûts à prévoir

L’enveloppe de travail approuvée reste de **15 à 25 € HT par mois** pour les services réunis. Le tableau distingue le VPS retenu et les autres postes selon leur usage.

| Poste | Budget et déclenchement |
|---|---|
| Hébergement | OuiHeberg VPS Linux 04G à **7 € TTC par mois sans engagement**, disque et une IPv4 inclus. Supabase reste géré séparément. [Offre OuiHeberg](https://www.ouiheberg.com/fr/vps-linux) |
| DNS et certificat web | Utiliser un sous-domaine du domaine contrôlé si Mamod confirme le droit de le créer. L’émission et le renouvellement du certificat peuvent utiliser Let's Encrypt à **0 €**. Le domaine et son renouvellement suivent le contrat existant. [Let's Encrypt](https://letsencrypt.org/about/) |
| Emails | Essential inclut **300 emails**, puis **0,25 € par 1 000 emails** selon l’offre publique. Vérifier le compteur du compte, les autres envois du projet et le quota demandé avant l’exercice. [Scaleway TEM Essential](https://www.scaleway.com/en/transactional-email-tem/) |
| Archives | Multi-AZ Standard Paris à **0,01606 € HT/Go/mois**, soit environ **0,16 €** pour 10 Go effectivement stockés. Compter la somme des versions conservées. Vérifier les sorties de données et leur éventuelle facturation. [Tarifs Scaleway Object Storage](https://www.scaleway.com/en/pricing/storage/) |
| Sonde et notifications | Réutiliser Hobbyist pour la recette pédagogique déjà approuvée. Le minuteur fonctionne sur le VPS existant et Healthchecks vérifie la présence des signaux. [Tarifs Healthchecks.io](https://healthchecks.io/pricing/) |

## Séance commune et relevés attendus

### Point de départ sur OuiHeberg

Le 17 décembre, le VPS administré par clé est prêt et Nginx est arrêté. Les modèles Nginx et Compose ont été vérifiés avec les versions installées sur le VPS, un certificat fictif et des paramètres de démonstration. Compose a confirmé le port 3000 lié à la boucle locale, les deux envois coupés et les montages en lecture seule. La durée réelle, le certificat public et les parcours restent à relever sur la version publiée.

Le certificat d’autorité public Supabase a été placé sur le VPS dans `/etc/nova/supabase-ca.pem`. Le compte de service sans connexion et le répertoire des reçus sont prêts. Depuis le VPS, la négociation TLS vérifiée vers le serveur PostgreSQL et la réponse HTTPS de Supabase Auth ont abouti. Le contrôle Auth sans clé a renvoyé HTTP 401. Ces deux résultats démontrent la connectivité et la confiance TLS, indépendamment des droits applicatifs. Après le choix du projet fictif Nova et de l’IPv4, `/etc/nova/web.env` a été créé en mode 0600 avec l’URL Auth explicite, des secrets distincts du développement et `NOVA_EMAIL_ENABLED=0` et `NOVA_AUTH_EMAIL_ENABLED=0`. L’exécution de l’application avec cette configuration reste à autoriser.

Les preuves des trois scénarios initialement ignorés et le bilan de sécurité restent utilisables. Le diff du code applicatif, des dépendances et des migrations est vide depuis le commit consolidé `0f29b72fa93dcf357545135f7b0bfa441487d81d`. La compilation en mode production de ce commit a réussi dans Docker sur le VPS, avec des arguments Supabase fictifs et une sortie limitée au cache de construction. Aucun conteneur n’a été lancé. Le commit possède le Dockerfile, le fichier Compose et le contrôle de connexion pour servir d’image de retour après validation sur la même base. Les preuves locales des dix emails Yahoo, du contrôle Healthchecks et de la restauration isolée restent au dossier.

Pour la première publication, confirmer que le projet Supabase choisi est fictif et séparé du développement, et que les éventuelles redirections de compte se limitent à l’origine et à la route approuvées. Le stockage externe et son export restent en attente de qualification. Tant qu’ils ne sont pas prouvés, la première publication reste une recette et la décision finale 4.9 reste ouverte. [Configuration Auth](https://supabase.com/docs/guides/auth/redirect-urls)

1. **Avant installation, avec Mamod et le responsable technique.** Confirmer la cible et la maîtrise du sous-domaine web. Désigner les responsables et suppléants, retenir le contact de secours et approuver la publication d’essai séparément. Valider les garanties du canal et du stockage avant usage. Pour 4.8, compléter la notice réelle et les décisions de conservation avec le responsable désigné. Les données de la recette restent fictives.
2. **Sur la cible approuvée, avec le responsable technique.** Depuis le dossier Compose, relever la configuration déployée et la version du processus. Les commandes ci-dessous sont en lecture seule. La version doit correspondre au commit choisi. Les ports privés ne doivent pas écouter sur une adresse publique. Vérifier aussi les règles du pare-feu et du fournisseur. Ces commandes n’exportent ni le fichier d’environnement ni les modèles de configuration contenant des secrets.

   ```bash
   docker compose ps
   docker compose images
   docker compose config --services
   read -r -p 'Nom du service Next.js de recette : ' service_nova
   docker compose exec -T "$service_nova" node -p 'process.env.NOVA_RELEASE_VERSION ?? "version absente"'
   sudo ss -lnt
   ```

3. **Depuis PowerShell sur le PC de recette, après publication autorisée.** Rassembler les vérifications publiques en une commande depuis la racine du dépôt. Utiliser l’origine HTTPS, le commit complet relevé sur l’hôte et le contact de support validé. Attendre sept contrôles publics conformes, les trois résultats de la notice à `true` et un code 0. `écart` désigne une réponse contraire à l’attendu et `indisponible` un contrôle qui n’a pas abouti. La version déclarée dans ce relevé doit être jointe à la preuve de version relevée sur l’hôte. Les ports privés, droits SQL, proxy et parcours connectés ont leurs preuves propres.

   ```powershell
   $novaRecette = Read-Host 'Origine HTTPS de recette autorisée'
   $novaVersion = Read-Host 'Commit complet relevé sur le serveur'
   $novaSupport = Read-Host 'Adresse publique de support validée'
   node tests/recette/4-releve-cible.mjs $novaRecette $novaVersion $novaSupport |
       Tee-Object -FilePath "$env:TEMP\nova-releve-cible.json"
   $LASTEXITCODE
   ```

4. **Sur la même cible isolée, sous contrôle technique.** Après le prévol, faire la recette connectée 4.1/4.2/P-1. Utiliser le banc de dépôt ci-dessous pour chronométrer une demande fictive et relever sa référence. Utiliser la même demande pour le contrôle email ciblé, la connexion et le détail. Garder la base en place, revenir au paquet compatible et retrouver la même référence. Tester l’adresse réellement vue par le proxy. Pour 4.5, mesurer les quatre parcours séparément. Le banc de lectures couvre liste, recherche et détail. Le quota reste actif et un refus HTTP 429 est consigné. [Relevé d’exploitation](4-exploitation-et-ouverture.md)
5. **Alertes et restauration sur la même cible, hors charge.** Pour 2.2 et 4.6, provoquer une seule fois un échec fictif contrôlé et confirmer la réception et le rétablissement par le canal retenu. Relever les heures à la réception, avec une cible de moins de 15 minutes. Pour 4.7, restaurer une sauvegarde réellement déposée dans une instance isolée et comparer l’âge du point et le temps de reprise à 24 heures et un jour ouvré. Les commandes de restauration et les résultats attendus détaillés figurent dans le relevé dédié. [Sonde et sauvegardes](4-6-4-7-sonde-et-sauvegarde.md)
6. **Dossier de remise.** Joindre la preuve Yahoo déjà validée et le résultat ciblé de la version publiée. Réunir les preuves 4.1 à 4.8, le relevé de l’exercice fictif 5.1 et le bilan 5.2 dans le dossier 4.9. [Relevé Yahoo](3-5-4-5-confirmations-2026-12-11.md) · [Fiches de recette](5-fiches-pilote.md)

## Preuves déjà obtenues pour le prévol

- Application locale et Edge : six contrôles conformes. Navigation sans compte et sans données privées dans le rapport. Aucun dépôt, aucun envoi.
- Tests automatisés avec réponses simulées : sept contrôles conformes dans le cas nominal. Une redirection vers un autre site, une sonde accessible sans secret, un catalogue absent et le navigateur indisponible sont distingués. Une URL avec des identifiants est refusée avant la première requête.
- Contrôle manuel de Mamod le 16 décembre : formulaire, notice détaillée et support, connexion administrateur, liste paginée, recherche dans À traiter avec un seul résultat, dépôt original, statut En cours et historique attribué. Contrôle local en lecture seule. [Relevé de recette](5-fiches-pilote.md#bilan-de-recette-pour-la-remise)
- Cible hébergée : aucun contrôle lancé. Restent notamment le certificat HTTPS de la cible, la redirection HTTP réelle, les ports, le proxy et les parcours après publication. Aucun statut de story ne change sur ces seules preuves.

## Banc de lectures de la cible 4.5

Pour la remise, préparer un petit jeu fictif et deux comptes actifs sur la cible autorisée. Avec deux états de session distincts, lancer la commande ci-dessous. Elle mesure dix affichages par parcours et signale les erreurs et dépassements observés. Le dépôt se mesure séparément avec le banc dédié.

Le prototype du relevé a été exécuté dans Edge sur une compilation de production **locale**, avec 25 demandes fictives, deux sessions, dix opérations par parcours et aucun email. Le maximum de l’échantillon était de **2 282 ms** pour la liste (9 sur 10 sous 2 s), **1 203 ms** pour la recherche, **767 ms** pour le détail et **466 ms** pour le dépôt. Les 40 opérations ont réussi. L’écart d’un affichage de liste est à comparer au relevé de la cible.

Le fichier privé `nova-sessions.json` contient les états Playwright `storageState` des comptes sur le même hôte. Ces états donnent accès aux sessions. Les garder hors du dépôt, les retirer et révoquer les sessions à la fin de la séance. Un compte dupliqué ou une session expirée est refusé avant le lancement d’Edge.

```powershell
$novaRecette = Read-Host 'Origine HTTPS de recette autorisée'
$novaReference = Read-Host 'Référence fictive à retrouver'
node tests/recette/45-lectures-cible.mjs $novaRecette $novaReference "$env:TEMP\nova-sessions.json" |
    Tee-Object -FilePath "$env:TEMP\nova-lectures-cible.json"
$LASTEXITCODE
```

Le rapport de remise donne dix mesures par type de lecture et les écarts observés par rapport à deux secondes. Les expirations restent dans le total et aucun cookie ne figure dans le rapport. Le scénario effectue uniquement des lectures. Pour une qualification de capacité facultative, après autorisation de la charge, ajouter `--capacite` avant le tube PowerShell et fournir 20 sessions sur un jeu de 10 000 demandes fictives. Ce mode mesure 100 opérations par type et attend au moins 95 lectures sous deux secondes.

## Banc de dépôt de la cible 4.5

Depuis PowerShell à la racine du dépôt, après autorisation de la publication d’essai, du dépôt et du contrôle email ciblé. Réutiliser les variables du précontrôle email déjà chargées dans la session pour cette cible (`NOVA_CONFIRMATION_WORKER_SECRET` et `NOVA_EMAIL_TEST_RECIPIENT`). Le précontrôle vérifie en lecture seule le mode recette du serveur et la correspondance avec la boîte maîtrisée.

```powershell
$novaRecette = Read-Host 'Origine HTTPS de recette autorisée'
node tests/recette/45-depot-cible.mjs $novaRecette --depot-fictif |
    Tee-Object -FilePath "$env:TEMP\nova-depot-cible.json"
$LASTEXITCODE
```

Le relevé couvre un navigateur Edge sans compte, un formulaire fictif et une mesure du clic jusqu’à l’affichage de la référence. Le code 0 confirme que la référence a été affichée. Examiner aussi `sousLaCible` pour relever un dépassement du repère de trois secondes. Si une requête a été transmise sans référence visible, vérifier d’abord dans la liste et les traces avant toute répétition. Le scénario autorise une seule requête de dépôt, sans nouvelle tentative ni redirection de cette requête. La tâche email de la cible peut prendre en charge cette confirmation. Relever son acceptation et sa réception séparément, avec la même référence.

Preuve locale du banc Edge sur serveur fictif. La confirmation et la référence ont été relevées pour un HTTP 201. Le refus HTTP 429 a été consigné. Dans les deux cas, les tentatives vers une autre adresse et la répétition du dépôt ont été bloquées avant d’atteindre le serveur. Le précontrôle refusé a empêché le lancement d’Edge. Aucun email envoyé.

## Notice pédagogique sur la cible 4.8

Le relevé groupé ci-dessus inclut la 4.8. Pour un diagnostic ciblé, cette commande vérifie la notice, l’invitation à saisir des données fictives, l’avertissement du champ de description, l’ouverture du détail et la concordance des liens avec le contact visible. Les trois résultats attendus sont `true` et le code est 0. Le relevé ne contient pas l’adresse.

```powershell
$novaSupport = Read-Host 'Adresse publique de support validée'
node tests/recette/48-notice-cible.mjs $novaRecette $novaSupport |
    Tee-Object -FilePath "$env:TEMP\nova-notice-cible.json"
$LASTEXITCODE
```

Le scénario Edge a confirmé ces trois points sur l’application locale en cours d’exécution. Avec un contact attendu différent, le contrôle a signalé l’écart. La vérification sur la version publiée reste à effectuer.

Le 17 décembre, les quatre tests du relevé groupé ont réussi, dont un scénario Edge sur serveur fictif. Le contrôle complémentaire de l’invitation aux données fictives et de l’avertissement de saisie a aussi réussi sur l’application locale après vérification des connexions Supabase. La phase de recette hébergée reste à effectuer.
