# Validation de l’architecture de Nova Services

19 novembre 2026 · Contrôle documentaire BMAD · Corrections proposées pour validation par Mamod.

Les 11 fonctionnalités du PRD et les 9 écrans ou états de l’UX ont chacun une brique. Les 7 exigences de qualité et d’exploitation ont aussi un responsable identifiable. Plusieurs règles doivent être précisées pour que deux personnes les appliquent de la même façon.

Documents examinés. [Architecture](../architecture.md) · [PRD](../../../prds/prd-projet-ia-2026-11-18/prd.md) · [UX](../../../ux-designs/ux-projet-ia-2026-11-18/EXPERIENCE.md).

## Couverture des 11 fonctionnalités

| Fonctionnalité du PRD | Brique | Observation |
| --- | --- | --- |
| FR‑1 · Remplir la demande | Dépôt public | Les six champs et les catégories actives sont contrôlés. AD‑3. |
| FR‑2 · Enregistrer et donner une référence | Dépôt public | La demande et sa référence sont conservées dès l’enregistrement. Une répétition du dépôt reprend la même demande. AD‑3. |
| FR‑3 · Confirmer et envoyer l’email | Dépôt public et Notifications | L’envoi suit son propre état. Préciser ce que l’écran public affiche et comment compter les tentatives. AD‑3, AD‑5, AD‑7. |
| FR‑4 · Connexion et déconnexion | Comptes et accès | L’accès privé est vérifié à chaque opération. Expliciter la fin de la session locale et les messages génériques. AD‑1, AD‑2. |
| FR‑5 · Liste des demandes | Demandes et traitement | Tri stable du plus récent au plus ancien et 25 demandes par page. Rendre visible la vue Nouvelle et En cours dans le tableau de correspondance. AD‑4. |
| FR‑6 · Détail d’une demande | Demandes et traitement | Dépôt original en lecture seule. Distinguer une demande absente d’un refus d’accès et afficher le texte saisi comme du texte. AD‑1, AD‑4, AD‑6. |
| FR‑7 · Recherche et filtres | Demandes et traitement | Critères combinables et conservés entre les pages. Rappeler les champs, les dates inclusives et l’état sans résultat. AD‑4. |
| FR‑8 · Modifier le statut | Demandes et traitement | Le changement, le commentaire et sa trace sont enregistrés ensemble. Le conflit laisse la saisie disponible. AD‑4. |
| FR‑9 · Historique | Demandes et traitement | Historique chronologique et ajout d’événements. Préciser que les commentaires s’affichent comme du texte. AD‑4. |
| FR‑10 · Gérer les comptes | Comptes et accès | Le dernier administrateur actif est protégé. Fixer quand une invitation donne réellement accès. AD‑2. |
| FR‑11 · Catégories et support | Paramètres métier | La dernière catégorie active est protégée. Le contact commun s’affiche aux cinq endroits du PRD. AD‑4 et description de la brique. |

## Couverture des 9 écrans ou états

| Écran UX | Brique responsable | Rôle des autres briques |
| --- | --- | --- |
| E01 · Déposer | Dépôt public | Paramètres métier fournit les catégories actives et le contact. |
| E02 · Confirmation | Dépôt public | Notifications fournit l’état d’envoi prévu. Paramètres métier fournit le contact. |
| E03 · Connexion | Comptes et accès | Paramètres métier fournit le contact. |
| E04 · Activation et récupération | Comptes et accès | Les liens de compte sont expédiés via le service email. Le profil reste inactif jusqu’à la fin de l’activation. |
| E05 · Demandes | Demandes et traitement | Comptes et accès vérifie qui peut lire la liste et se déconnecter. |
| E06 · Détail et traitement | Demandes et traitement | Notifications fournit le suivi et la relance aux seuls administrateurs. |
| E07 · Utilisateurs | Comptes et accès | Les invitations et demandes de réinitialisation utilisent le service email. |
| E08 · Paramètres | Paramètres métier | Comptes et accès limite cet écran aux administrateurs actifs. |
| E09 · Accès indisponible | Comptes et accès | Toutes les briques appliquent le même refus, sans montrer de contenu privé. Une demande introuvable relève d’E06. |

## Exigences de qualité et d’exploitation

| Exigence | Brique | Point à vérifier ou à préciser |
| --- | --- | --- |
| NFR‑1 · Accès et secrets | Comptes et accès, toutes les briques | Tester les quatre profils et les accès directs. |
| NFR‑2 · Accessibilité et vitesse | Écrans, Dépôt public, Demandes et traitement | Vérifier les trois parcours et mesurer séparément dépôt, liste, recherche et détail. |
| NFR‑3 · Publication et retour arrière | Exploitation | Ajouter un contrôle de dépôt, email, connexion et lecture juste après publication. |
| NFR‑4 · Journaux et alertes | Exploitation | Mesurer le délai complet entre panne et réception de l’alerte. |
| NFR‑5 · Sauvegardes et restauration | Exploitation, Comptes et accès, Notifications | Fixer les conditions avant de rouvrir les accès et l’envoi. |
| NFR‑6 · Données personnelles | Exploitation avec le responsable du traitement | Attribuer la vérification d’identité et les interventions autorisées, puis démontrer les purges. |
| NFR‑7 · Support et productions IA | Exploitation | Nommer les niveaux d’assistance et l’escalade. Prévoir des guides, des exercices et une revue humaine. |

## Corrections proposées

- Restauration. Garder l’accès et les emails fermés pendant l’exercice. Après la restauration, retrouver les suppressions et les retraits de droits qui datent d’après la sauvegarde à partir de traces indépendantes. Si une trace manque, vérifier explicitement les comptes avant de rouvrir. Rapprocher les envois existants avec les résultats du service d’email avant de relancer.
- Accès. Une invitation donne accès seulement après la fin de l’activation. Une connexion ratée ou une demande de récupération ne révèle pas si le compte existe. Définir la déconnexion et les messages distincts pour session expirée, accès refusé et demande introuvable. Vérifier le droit d’accès avant de signaler qu’une demande est absente.
- Emails. E02 reçoit la référence et le seul état d’envoi prévu par l’UX, pour le dépôt concerné. E06 montre aux administrateurs les tentatives et résultats sans le corps du message ni les secrets. Un échec n’empêche jamais de traiter la demande. Distinguer l’acceptation par le service, son résultat d’acheminement et la réception effective. Vérifier que les reprises du prestataire et celles de l’application respectent le maximum du PRD dans les 24 heures.
- Couverture. Ajouter les correspondances écran par écran et détailler les contrôles de recherche, l’affichage du texte saisi, la vérification après publication et les responsabilités de support. Préciser qui intervient sur les données personnelles et comment la demande est vérifiée et suivie.

## Ce que ces choix imposent pour la suite

Un seul serveur héberge l’application, les comptes et la base au départ. Une panne de ce serveur coupe donc ces trois fonctions. Il faut désigner la personne qui installe les mises à jour, reçoit les alertes et sait restaurer une sauvegarde, ainsi qu’un remplaçant. Les prestataires de Nova Services, y compris celui qui envoie les emails, doivent satisfaire la règle UE avant souscription. La boîte du demandeur reste libre.

Avant un pilote avec de vraies données, il faut démontrer que les utilisateurs ne voient que ce qui leur est permis, qu’une demande est conservée même si l’email échoue et qu’une sauvegarde peut être restaurée sans réactiver d’anciens droits. Les objectifs du PRD restent à mesurer, notamment la vitesse, l’alerte en moins de 15 minutes et la reprise après panne.

## Coûts et déclencheurs

| Poste | Quand une dépense commence | Repère |
| --- | --- | --- |
| Vérifications locales | Aucun service supplémentaire si le travail tourne sur une machine déjà disponible en UE. | Le temps de travail reste à prévoir. |
| Serveur de production ou de test | À la souscription, avant même les premières demandes si le serveur est ouvert pour les essais. | VPS‑3 à partir de 10,40 € HT/mois. Vérifier le prix, l’engagement et les frais au panier. [OVHcloud](https://www.ovhcloud.com/fr/vps/configurator/) |
| Emails | Une fois les 300 envois mensuels inclus dépassés, y compris les envois de test et de compte sur l’offre utilisée. | 0,25 € par 1 000 envois supplémentaires au tarif affiché. [Scaleway Email](https://www.scaleway.com/fr/transactional-email-tem/) |
| Sauvegardes | Dès que des archives sont stockées. Une restauration peut aussi occasionner des frais de transfert au-delà du volume inclus. | Environ 0,16 € HT/mois pour 10 Go stockés un mois au tarif annoncé, avant arrondis et transferts. [Scaleway Stockage](https://www.scaleway.com/en/pricing/storage/) |
| Sonde de surveillance | Si les contrôles dépassent le calcul inclus sur le compte Scaleway. Un canal d’alerte payant commencerait à sa souscription. | La durée et la taille des contrôles restent à mesurer. [Scaleway Serveur à la demande](https://www.scaleway.com/en/pricing/serverless/) |
| Domaine, second serveur et maintenance | Domaine à l’achat ou au renouvellement. Second serveur à son ouverture. Maintenance dès qu’une personne prend en charge le service. | Le budget de 15 à 25 € HT/mois vise l’infrastructure de départ. Ces postes peuvent augmenter la facture. |

## Ce qui serait difficile à changer

- Le système de comptes. Changer la façon de se connecter touche les invitations, les droits, les sessions et le lien entre une personne et ses actions passées. Une migration peut imposer une nouvelle connexion, voire une réinitialisation selon le service choisi.
- La structure des données et de l’historique. Une fois les demandes réelles enregistrées, déplacer la base ou modifier les règles de statut exige de préserver les références, les liens et les traces de traitement pendant la bascule.
- Le passage d’un serveur à plusieurs. Une deuxième machine ne suffit pas à elle seule. Il faut coordonner la base, les traitements d’emails et la reprise pour éviter les pertes et les doublons.
- Le prestataire email. Le changement est plus circonscrit que celui des comptes ou de la base, mais il faut préparer le domaine, requalifier la localisation et reprendre proprement le suivi des envois en cours.

## Hypothèses et vérifications restantes

- Budget ouvert. Les 15 à 25 € HT/mois sont une estimation. Le prix contractuel, le domaine, le coût du canal d’alerte et la maintenance restent à chiffrer.
- Les 20 personnes simultanées et 10 000 demandes conservées sont le scénario d’essai convenu. L’effectif réel, la cadence des dépôts et la tenue d’un seul serveur restent à mesurer. Les 3 000 emails mensuels sont un exemple de chiffrage.
- Le domaine d’envoi, les responsables et remplaçants, le canal d’alerte, la localisation contractuelle des fournisseurs et les procédures de suppression restent à confirmer. La règle UE elle-même est confirmée.
- Les durées de conservation définitives et la procédure de reprise des demandes par téléphone ou email restent à décider avant usage réel. Les 1 000 caractères du commentaire restent provisoires.
- Les objectifs de disponibilité, de délai de restauration, de notification et de vitesse sont des objectifs à vérifier en essai.

Le contrôle mécanique BMAD a passé. Les relectures indépendantes ont porté sur la couverture, la cohérence et les offres. Cette validation est documentaire. Le document d’architecture reste en l’état jusqu’à l’accord de Mamod sur les corrections.
