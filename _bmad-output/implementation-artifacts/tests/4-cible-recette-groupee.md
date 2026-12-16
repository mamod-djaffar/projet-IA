# Nova Services — Préparation de la recette sur la cible

Pour la remise du challenge, utiliser une cible isolée avec des données fictives. Relever séparément dépôt, liste, recherche et détail sur un petit échantillon et joindre les preuves email déjà acquises, complétées d’un contrôle ciblé. Vérifier une seule chaîne d’alerte et une sauvegarde quotidienne externe protégée avec restauration. Les scénarios de charge étendue et le pilote réel décrits dans les fiches historiques restent disponibles pour une ouverture ultérieure autorisée. [Critères de remise](../../planning-artifacts/epics.md#epic-4)

La cible validée est le VPS-1 OVHcloud en France, au mois sans engagement, pour Next.js avec Supabase géré. Le guide de préparation donne les fichiers, la vérification des rôles et les commandes de démarrage et de retour arrière à réserver à la publication autorisée. [Préparation du VPS](4-preparation-vps-1.md)

La tâche email peut être appelée depuis n’importe quel planificateur autorisé. Renseigner `NOVA_CONFIRMATION_ORIGIN`, `NOVA_CONFIRMATION_WORKER_SECRET` et, pour le précontrôle, `NOVA_EMAIL_TEST_RECIPIENT` dans les secrets du poste ou du service, hors dépôt. Après publication autorisée, `node scripts/exploitation/confirmation-planifiee.mjs --verifier` vérifie la route en lecture seule. La tâche périodique prévue utilise `--executer` seulement après autorisation des envois. Le mode recette configuré sur le serveur continue de limiter les envois à la boîte autorisée. Aucun appel réel n’a été déclenché par les tests de ce lanceur.

Les quatre connexions Supabase ont passé le contrôle en lecture seule depuis le PC. Depuis la racine du dépôt, `node --env-file=.env.local scripts/exploitation/verifier-connexions.mjs` indique l’état des quatre rôles sans afficher leurs coordonnées. Sur la cible autorisée, exécuter `node scripts/exploitation/verifier-connexions.mjs` dans l’environnement qui injecte déjà les quatre connexions. Attendu : quatre états `conforme` et code 0.

État au 14 décembre 2026. La recette peut utiliser des données fictives. L’accord sur la cible et l’autorisation de publication d’essai précèdent son installation et son usage. L’audit global et l’ouverture du pilote ont leurs propres autorisations.

## Critères et ressources avec le choix de Mamod

Le 14 décembre, Mamod a demandé de conserver le PC, Supabase, Scaleway TEM et Healthchecks. Aucun achat ni publication approuvée. Le choix ne change ni les critères d’acceptation ni l’architecture prévue pour l’usage réel.

| Story | À terminer avec les ressources existantes | Preuve qui demande une ressource hébergée distincte ou la cible réelle |
|---|---|---|
| 2.2 | Réception réelle de l’alerte et du rétablissement liés à l’échec définitif. Le banc local peut envoyer le signal vide au contrôle Healthchecks autorisé. Aucun nouvel email de confirmation nécessaire. | Aucune pour cet exercice d’alerte. La surveillance permanente relève de 4.6. |
| 4.1 | Retour sur la même base déjà démontré en local, ainsi que le prévol du PC. Les versions et références peuvent être préparées sur le PC. | C1–C3 sur la cible approuvée : version réellement publiée, contrôles après mise en service et retour de version sur cette cible. Le Supabase déjà hébergé ne fournit pas à lui seul un hébergement de l’application. |
| 4.2 | Les profils et restrictions en base sont éprouvés. Le banc Nginx du PC a prouvé localement HTTPS, le remplacement des en-têtes et l’exclusion du jeton du journal d’accès. | C3 : certificat de la cible, isolement réel des ports de Next.js, PostgreSQL, Auth et des outils privés, configuration et journaux réels du proxy. Le contrôle associé à P-1 passe sur la cible autorisée avant ouverture. |
| 4.5 | C3 démontré localement. C4 validé pour Yahoo : dix confirmations sous cinq minutes, borne maximale 56 388 ms. | C1–C2 : preuve des délais jusqu’à l’affichage dans une configuration représentative, avec les conditions de mesure et les quatre types d’opération. |
| 4.6 | Exercice commun à 2.2 avec Healthchecks. Désigner les responsables et le contact de secours et noter les heures de réception. La preuve pédagogique de 7 min 30 s est acquise. | Pour l’exploitation, la tâche de surveillance doit tourner hors de l’hôte surveillé et continuer à fonctionner si celui-ci est arrêté. Une tâche externe conforme suffit selon l’architecture. Un deuxième VPS n’est pas requis par ce critère. |
| 4.7 | Restaurer localement a déjà prouvé C2 et les cas fictifs de C3. C’est la base du scénario de reprise sur la cible, sans reprise automatique des envois incertains. | C1 : espace d’archives privé distinct, réellement versionné, protégé 30 jours avec une sauvegarde quotidienne. TEM seul ne fournit pas cet espace. C4 et la reprise réelle demandent des points et délais de la configuration retenue. L’instance de restauration doit être isolée, sans exiger par principe l’achat d’un deuxième VPS. |
| 4.8 | Approbation de la notice réelle, durées et exceptions, procédure humaine et vérification auprès des prestataires déjà utilisés. Les preuves pédagogiques restent acquises. | Aucune exigence d’un nouveau serveur propre à la story. Les règles définitives doivent être approuvées avant toute exploitation réelle. |
| 4.9 | Compléter le dossier, le responsable de démonstration et le contact de support. Le test de retranscription est acquis. | Joindre l’URL, la version et les preuves applicables à la remise, puis dater la décision de remise. |
| 5.1 | Deux exercices fictifs réussis dans Edge et guide court disponible. Contrôle manuel de lecture confirmé. | Joindre les preuves déjà acquises au dossier de remise. |
| 5.2 | Préparer le bilan avec les preuves locales, simulées et les écarts. | Ajouter les résultats de la cible et relier les corrections à leur vérification. |

## Inventaire et prérequis

| Bloc | Ressources disponibles | À préparer sur la cible approuvée |
|---|---|---|
| Serveur, version et adresse web | Dépôt GitHub, build Next.js local, retour de version prouvé sur une base de recette locale, PC Windows et Edge. Accès DNS démontré pour le domaine d’envoi. | Cible VPS-1 validée. Après les autorisations, préparer le DNS de recette, HTTPS et deux images repérables. Vérifier les accès depuis l’extérieur. |
| Base et comptes | Projet Supabase hébergé utilisé pour la recette, migrations déjà vérifiées sur ce projet, rôles séparés, accès de recette administrateur et collaborateurs. | Confirmer la région, le forfait, l’isolement des données et comptes fictifs publiés, les secrets et la connexibilité en TLS vérifié depuis la cible. |
| Emails | Scaleway TEM Essential à Paris, domaine `mail.nova.pharmaciearago.com` validé, envois API et SMTP Auth déjà exercés, confirmations Yahoo et réinitialisations Orange reçues. | Sur la cible de recette, lier l’expéditeur approuvé, la boîte de test, la configuration Auth et les tâches prévues. Réserver les envois à la boîte autorisée. Couper les deux fonctions email et bloquer le SMTP pour la charge et la restauration. Les dix confirmations déjà reçues servent au relevé des délais. |
| Surveillance | Healthchecks.io Hobbyist, deux destinataires d’essai, alerte de sonde fictive reçue en 7 min 30 s. Les phases de la vraie route Nova ont été exercées avec un relais simulé. | Nommer responsable et suppléant, retenir le canal indépendant de TEM, vérifier les garanties applicables à cet usage et réserver un contrôle à la recette. Préparer la tâche externe à Amsterdam, toutes les cinq minutes, ainsi que l’identifiant privé de la sonde en stockage de secrets. L’alerte réelle Nova et la tâche hébergée restent à valider. |
| Sauvegardes | Scripts de sauvegarde et de contrôle, export chiffré vérifié, restauration PostgreSQL native et parcours Edge réussis sur le PC. | Vérifier le bucket Scaleway déjà configuré, la couverture de l’export quotidien et la protection de 30 jours. Séparer les identités, la clé de déchiffrement et les secrets de reconstruction. Prévoir une restauration isolée avec envois coupés. |
| Mesure et démonstration | Banc local étendu, parcours fictifs vérifiés, notice pédagogique et calculateur de bilan prêts. | Préparer un petit jeu fictif et relever séparément les quatre parcours en gardant actives les limites anti-abus. |

Ne publier que Nginx en HTTP pour la redirection et en HTTPS pour l’application. Next.js, PostgreSQL, Supabase Auth et les outils d’administration restent privés, avec accès d’exploitation réservé. Nginx doit remplacer l’adresse client transmise à l’application par celle qu’il a observée et exclure les jetons et les paramètres sensibles de ses journaux. Fixer la version exacte du paquet dans `NOVA_RELEASE_VERSION`. Les secrets restent dans l’environnement de chaque service, et les vérifications de rôle et SMTP restent limitées à la recette.

## Coûts à prévoir

Tarifs publics consultés le 14 décembre 2026. L’enveloppe de travail approuvée reste de **15 à 25 € HT par mois**. Confirmer le site, la durée d’engagement et le total au panier avant tout achat. Le [comparatif OVHcloud](4-dimensionnement-cible.md) détaille les trois modes de paiement et la possibilité de reprendre une machine existante.

| Poste | Budget et déclenchement |
|---|---|
| Hébergement | Render à partir de **9 $ par mois avant taxes** avec deux tâches, ou VPS-1 France à **4,49 € HT au mois sans engagement** selon le relevé. Supabase reste géré dans les deux cas. [Comparaison](4-dimensionnement-cible.md) |
| DNS et certificat web | Utiliser un sous-domaine du domaine contrôlé si Mamod confirme le droit de le créer. L’émission et le renouvellement du certificat peuvent utiliser Let's Encrypt à **0 €**. Le domaine et son renouvellement suivent le contrat existant. [Let's Encrypt](https://letsencrypt.org/about/) |
| Emails | Essential inclut **300 emails**, puis **0,25 € par 1 000 emails** selon l’offre publique. Vérifier le compteur du compte, les autres envois du projet et le quota demandé avant l’exercice. [Scaleway TEM Essential](https://www.scaleway.com/en/transactional-email-tem/) |
| Archives | Multi-AZ Standard Paris à **0,01606 € HT/Go/mois**, soit environ **0,16 €** pour 10 Go effectivement stockés. Compter la somme des versions conservées. Vérifier les sorties de données et leur éventuelle facturation. [Tarifs Scaleway Object Storage](https://www.scaleway.com/en/pricing/storage/) |
| Sonde et notifications | Hobbyist est gratuit pour la recette pédagogique déjà approuvée, jusqu’à 20 contrôles. La tâche courte Scaleway peut entrer dans le quota gratuit mensuel du compte, **200 000 secondes de vCPU et 400 000 Go-secondes**. Vérifier la marge disponible et les coûts éventuels du registre d’images ou du canal retenu avant activation. [Tarifs Healthchecks.io](https://healthchecks.io/pricing/) · [Tarifs Scaleway Serverless Jobs](https://www.scaleway.com/en/pricing/serverless/) |

## Séance commune et relevés attendus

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

3. **Depuis PowerShell sur le PC de recette, après publication autorisée.** Exécuter le nouveau contrôle préalable depuis la racine du dépôt. Saisir l’adresse web publique de recette avec `https://`, sans chemin. Le fichier du relevé est dans le dossier temporaire Windows. Attendu sur la cible : sept lignes `conforme` et code 0. `écart` désigne une réponse contraire à l’attendu et `indisponible` un contrôle qui n’a pas pu aboutir. Ce contrôle vérifie les routes d’entrée sans compte. Les ports privés, droits SQL, proxy et parcours connectés ont leurs preuves propres.

   ```powershell
   $novaRecette = Read-Host 'Origine HTTPS de recette autorisée'
   node tests/recette/41-42-prevol-cible.mjs $novaRecette | Tee-Object -FilePath "$env:TEMP\nova-prevol-cible.json"
   $LASTEXITCODE
   ```

4. **Sur la même cible isolée, sous contrôle technique.** Après le prévol, faire la recette connectée 4.1/4.2/P-1. Déposer une demande fictive, relever sa référence et vérifier un email de test, la connexion et le détail. Garder la base en place, revenir au paquet compatible et retrouver la même référence. Tester l’adresse réellement vue par le proxy. Pour 4.5, mesurer les quatre parcours séparément sur le petit échantillon de remise. Le banc de lectures sur cible décrit ci-dessous couvre liste, recherche et détail. La mesure du dépôt sur la cible reste à préparer avec des sources autorisées et les fenêtres d’anti-abus. Un refus par quota doit rester visible dans le relevé. [Relevé d’exploitation](4-exploitation-et-ouverture.md)
5. **Alertes et restauration sur la même cible, hors charge.** Pour 2.2 et 4.6, provoquer une seule fois un échec fictif contrôlé et confirmer la réception et le rétablissement par le canal retenu. Relever les heures à la réception, avec une cible de moins de 15 minutes. Pour 4.7, restaurer une sauvegarde réellement déposée dans une instance isolée et comparer l’âge du point et le temps de reprise à 24 heures et un jour ouvré. Les commandes de restauration et les résultats attendus détaillés figurent dans le relevé dédié. [Sonde et sauvegardes](4-6-4-7-sonde-et-sauvegarde.md)
6. **Dossier de remise.** Joindre la preuve Yahoo déjà validée et le résultat ciblé de la version publiée. Réunir les preuves 4.1 à 4.8, le relevé de l’exercice fictif 5.1 et le bilan 5.2 dans le dossier 4.9. [Relevé Yahoo](3-5-4-5-confirmations-2026-12-11.md) · [Fiches de recette](5-fiches-pilote.md)

## Preuves déjà obtenues pour le prévol

- Application locale et Edge : six contrôles conformes. Navigation sans compte et sans données privées dans le rapport. Aucun dépôt, aucun envoi.
- Tests automatisés avec réponses simulées : sept contrôles conformes dans le cas nominal. Une redirection vers un autre site, une sonde accessible sans secret, un catalogue absent et le navigateur indisponible sont distingués. Une URL avec des identifiants est refusée avant la première requête.
- Contrôle manuel de Mamod le 16 décembre : formulaire, notice détaillée et support, connexion administrateur, liste paginée, recherche dans À traiter avec un seul résultat, dépôt original, statut En cours et historique attribué. Contrôle local en lecture seule. [Relevé de recette](5-fiches-pilote.md#bilan-de-recette-pour-la-remise)
- Cible hébergée : aucun contrôle lancé. Restent notamment le certificat HTTPS de la cible, la redirection HTTP réelle, les ports, le proxy et les parcours après publication. Aucun statut de story ne change sur ces seules preuves.

## Banc de lectures de la cible 4.5

Pour la remise, préparer un petit jeu fictif et deux comptes actifs sur la cible autorisée. Avec deux états de session distincts, lancer la commande ci-dessous. Elle mesure dix affichages par parcours et signale les erreurs et dépassements observés. Chronométrer séparément le dépôt jusqu’à sa confirmation à l’écran avec un formulaire fictif, en respectant le quota actif. Le contrôle email de la version publiée utilise uniquement la boîte de test autorisée.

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
