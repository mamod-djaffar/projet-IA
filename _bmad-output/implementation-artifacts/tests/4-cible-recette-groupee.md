# Nova Services — Préparation de la recette sur la cible

État au 14 décembre 2026. La recette peut utiliser des données fictives. L’accord sur la cible et l’autorisation de publication d’essai précèdent son installation et son usage. L’audit global et l’ouverture du pilote ont leurs propres autorisations.

## Inventaire et prérequis

| Bloc | Ressources disponibles | À préparer sur la cible approuvée |
|---|---|---|
| Serveur, version et adresse web | Dépôt GitHub, build Next.js local, retour de version prouvé sur une base de recette locale, PC Windows et Edge. Accès DNS démontré pour le domaine d’envoi. | Confirmer une machine existante conforme ou un VPS-3 OVHcloud en France. Ubuntu 24.04, Docker Compose, Nginx et nom DNS de recette distinct. Préparer certificat, renouvellement, pare-feu, accès SSH réservés et deux versions repérables, compatibles avec la même base. Le serveur et le DNS web de recette restent à confirmer. |
| Base et comptes | Projet Supabase hébergé utilisé pour la recette, migrations déjà vérifiées sur ce projet, rôles séparés, accès de recette administrateur et collaborateurs. | Pour exercer l’architecture cible, préparer un environnement isolé avec PostgreSQL et Supabase Auth sur réseau privé. Utiliser uniquement des comptes et des données fictives, des secrets séparés et des connexions PostgreSQL avec TLS vérifié. Le projet hébergé actuel apporte ses preuves de recette. Il ne valide pas à lui seul l’installation cible. |
| Emails | Scaleway TEM Essential à Paris, domaine `mail.nova.pharmaciearago.com` validé, envois API et SMTP Auth déjà exercés, confirmations Yahoo et réinitialisations Orange reçues. | Sur la cible de recette, lier l’expéditeur approuvé, la boîte de test, la configuration Auth et les tâches prévues. Réserver les envois à la boîte autorisée. Couper les deux fonctions email et bloquer le SMTP pour la charge et la restauration. Les dix confirmations déjà reçues servent au relevé des délais. |
| Surveillance | Healthchecks.io Hobbyist, deux destinataires d’essai, alerte de sonde fictive reçue en 7 min 30 s. Les phases de la vraie route Nova ont été exercées avec un relais simulé. | Nommer responsable et suppléant, retenir le canal indépendant de TEM, vérifier les garanties applicables à cet usage et réserver un contrôle à la recette. Préparer la tâche externe à Amsterdam, toutes les cinq minutes, ainsi que l’identifiant privé de la sonde en stockage de secrets. L’alerte réelle Nova et la tâche hébergée restent à valider. |
| Sauvegardes | Scripts de sauvegarde et de contrôle, export chiffré vérifié, restauration PostgreSQL native et parcours Edge réussis sur le PC. | Créer un espace privé distinct, versionné et protégé à Paris après accord, avec conservation de 30 jours et protection Object Lock prévue. Séparer les identités de dépôt, lecture et restauration, la clé de déchiffrement et les secrets de reconstruction. Prévoir deux points par jour et une base de restauration isolée, sans accès ni envois publics. |
| Charge et préparation du pilote | Banc local de 10 000 demandes et 20 sessions, 400 réponses du dernier relevé HTTP, parcours fictifs vérifiés. Notice pédagogique et calculateur de bilan prêts. | Préparer 10 000 demandes fictives, 20 profils de recette pour la charge, un poste de génération aux ressources suffisantes, une méthode de dépôt compatible avec le quota par IP et le relevé jusqu’à l’affichage. La mesure doit conserver la configuration temps réel du proxy et la limite validée. Les 3 comptes nominatifs proposés pour le pilote constituent un groupe distinct. |

Ne publier que Nginx en HTTP pour la redirection et en HTTPS pour l’application. Next.js, PostgreSQL, Supabase Auth et les outils d’administration restent privés, avec accès d’exploitation réservé. Nginx doit remplacer l’adresse client transmise à l’application par celle qu’il a observée et exclure les jetons et les paramètres sensibles de ses journaux. Fixer la version exacte du paquet dans `NOVA_RELEASE_VERSION`. Les secrets restent dans l’environnement de chaque service, et les vérifications de rôle et SMTP restent limitées à la recette.

## Coûts à prévoir

Tarifs publics consultés le 14 décembre 2026. L’enveloppe de travail approuvée reste de **15 à 25 € HT par mois**. Confirmer le site, la durée d’engagement et le total au panier avant tout achat. Le [comparatif OVHcloud](4-dimensionnement-cible.md) détaille les trois modes de paiement et la possibilité de reprendre une machine existante.

| Poste | Budget et déclenchement |
|---|---|
| Hébergement | Aucun coût incrémental si une machine conforme existe et peut être mise à disposition. VPS-3 France à **12,24 € HT au mois sans engagement**, ou **10,40 € HT/mois** avec douze mois payés d’avance. Un serveur facturé séparément ajoute son propre prix. Préférer une instance de restauration isolée sur la cible existante si l’isolation et la capacité suffisent hors test de charge. [Catalogue OVHcloud France](https://eu.api.ovh.com/1.0/order/catalog/public/vps?ovhSubsidiary=FR) |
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

4. **Sur la même cible isolée, sous contrôle technique.** Après le prévol, faire la recette connectée 4.1/4.2/P-1. Déposer une demande fictive, relever sa référence et vérifier un email de test, la connexion et le détail. Garder la base en place, revenir au paquet compatible et retrouver la même référence. Tester l’adresse réellement vue par le proxy. Pour 4.5, mesurer au navigateur les quatre parcours séparément, au moins 100 opérations par type, avec 20 sessions et 10 000 demandes. Le banc de lectures sur cible décrit ci-dessous couvre liste, recherche et détail. La mesure du dépôt sur la cible reste à préparer avec des sources autorisées et les fenêtres d’anti-abus. Un refus par quota doit rester visible dans le relevé. [Relevé d’exploitation](4-exploitation-et-ouverture.md)
5. **Alertes et restauration sur la même cible, hors charge.** Pour 2.2 et 4.6, provoquer une seule fois un échec fictif contrôlé et confirmer la réception et le rétablissement par le canal retenu. Relever les heures à la réception, avec une cible de moins de 15 minutes. Pour 4.7, restaurer une sauvegarde réellement déposée dans une instance isolée et comparer l’âge du point et le temps de reprise à 24 heures et un jour ouvré. Les commandes de restauration et les résultats attendus détaillés figurent dans le relevé dédié. [Sonde et sauvegardes](4-6-4-7-sonde-et-sauvegarde.md)
6. **Observations en boîte, puis dossier de pilote.** Pour 4.5, saisir les heures des dix emails existants dans le CSV prévu et lancer `node tests/recette/45-delais-reception.mjs "$env:TEMP\nova-receptions-yahoo.csv"`. Attendu : dix heures associées aux références et la comparaison avec cinq minutes. Aucun nouvel envoi. Réunir ensuite les preuves 4.1 à 4.8, les responsables et la mesure de départ dans la fiche 4.9. Les stories 5.1 et 5.2 suivent l’ouverture autorisée puis les deux semaines de pilote. [Relevé Yahoo](3-5-4-5-confirmations-2026-12-11.md) · [Fiches pilote](5-fiches-pilote.md)

## Preuves déjà obtenues pour le prévol

- Application locale et Edge : six contrôles conformes. Navigation sans compte et sans données privées dans le rapport. Aucun dépôt, aucun envoi.
- Tests automatisés avec réponses simulées : sept contrôles conformes dans le cas nominal. Une redirection vers un autre site, une sonde accessible sans secret, un catalogue absent et le navigateur indisponible sont distingués. Une URL avec des identifiants est refusée avant la première requête.
- Cible hébergée : aucun contrôle lancé. Restent notamment le certificat HTTPS de la cible, la redirection HTTP réelle, les ports, le proxy et les parcours après publication. Aucun statut de story ne change sur ces seules preuves.

## Banc de lectures de la cible 4.5

Lancer depuis le PC de recette, seulement après autorisation de la charge sur l’adresse HTTPS de recette. Préparer les 10 000 demandes fictives, une référence retrouvable et 20 comptes fictifs actifs. Le fichier privé `nova-sessions.json` contient un tableau de 20 états Playwright `storageState` issus de ces comptes sur le même hôte. Ces états donnent accès aux sessions. Les garder hors du dépôt, sur le poste de recette, les retirer et révoquer les sessions à la fin de la séance. Ne jamais transmettre ce fichier ni les cookies dans un relevé. Un compte dupliqué ou une session expirée est refusé avant le lancement d’Edge.

```powershell
$novaRecette = Read-Host 'Origine HTTPS de recette autorisée'
$novaReference = Read-Host 'Référence fictive à retrouver'
node tests/recette/45-lectures-cible.mjs $novaRecette $novaReference "$env:TEMP\nova-sessions.json" |
    Tee-Object -FilePath "$env:TEMP\nova-lectures-cible.json"
$LASTEXITCODE
```

Le rapport sort 100 mesures pour chacune des trois lectures. Attendu : au moins 95 sous 2 secondes pour chaque lecture et code `0`. Les expirations restent dans le total, les valeurs brutes sont conservées et aucun cookie ne figure dans le rapport. Playwright désactive le cache du navigateur quand il intercepte les requêtes. Le rapport indique cette condition de mesure. Le scénario n’effectue ni dépôt, ni modification métier, ni envoi. Les tests utilisent des sessions et des réponses fictives. Un essai avec Edge et un serveur HTTP fictif local a produit 300 lectures réussies, plus les trois lectures de préparation, uniquement en GET. Aucun test de charge hébergé n’a été lancé. Les temps de dépôt et les réceptions restent des mesures séparées.
