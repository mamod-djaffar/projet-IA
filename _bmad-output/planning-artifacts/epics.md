---
status: final
created: 2026-11-26
updated: 2026-12-10
stepsCompleted: [step-01-validate-prerequisites, step-02-design-epics, step-03-create-stories, step-04-final-validation]
inputDocuments:
  - prds/prd-projet-ia-2026-11-18/prd.md
  - ux-designs/ux-projet-ia-2026-11-18/DESIGN.md
  - ux-designs/ux-projet-ia-2026-11-18/EXPERIENCE.md
  - architecture/architecture-projet-ia-2026-11-19/architecture.md
---

# Nova Services — Epics et stories

## Vue d’ensemble

**Priorité confirmée par Mamod.** Déposer une demande, la retrouver dans la liste interne et pouvoir la traiter.

Les stories reprennent le [PRD validé](prds/prd-projet-ia-2026-11-18/prd.md), les deux documents UX validés, [apparence](ux-designs/ux-projet-ia-2026-11-18/DESIGN.md) et [parcours](ux-designs/ux-projet-ia-2026-11-18/EXPERIENCE.md), ainsi que l’[architecture finalisée](architecture/architecture-projet-ia-2026-11-19/architecture.md). Mamod a validé les corrections et l’ordre de construction le 26 novembre 2026. Les décisions ouvertes avant usage réel restent consignées en fin de document.

Chaque story comporte deux à quatre critères observables dans le navigateur, dans une boîte de test ou, pour les vérifications d’exploitation, dans un relevé consultable à l’écran. Les relevés utilisent les outils existants. Les décisions et échéances du PRD restent applicables.

## Exigences à couvrir

### Fonctionnalités du PRD

- **FR-1** — Formulaire sans compte. Six champs obligatoires, catégories actives, contrôles de présence, format et longueur côté écran et serveur. Les valeurs trop longues restent intégralement saisies.
- **FR-2** — Enregistrement durable avant confirmation, référence unique et stable, statut Nouvelle, reprise du même dépôt sans doublon. Un nouveau dépôt volontaire reste distinct.
- **FR-3** — Confirmation et email portant la même référence. Nova Services déclenche au plus trois tentatives automatiques en 24 h. Les reprises du prestataire sont suivies séparément. Un envoi en cours ou incertain bloque tout nouveau déclenchement. L’alerte et la relance explicite de l’administrateur restent prévues.
- **FR-4** — Connexion, déconnexion, comptes nominatifs et liens d’activation ou de réinitialisation à usage unique. Les droits et le compte actif sont vérifiés à chaque requête protégée.
- **FR-5** — Liste commune avec référence, objet, nom, catégorie, statut et réception. Les plus récentes d’abord, 25 par page et vue Nouvelle + En cours.
- **FR-6** — Détail complet, dépôt en lecture seule, coordonnées utilisables, affichage du texte saisi et message distinct pour une demande introuvable.
- **FR-7** — Recherche par référence, objet ou nom. Filtres combinables par statut, catégorie et période inclusive, conservés en pagination.
- **FR-8** — Quatre changements de statut autorisés, commentaire obligatoire vers Traitée, gestion des modifications simultanées et enregistrement complet ou nul.
- **FR-9** — Historique chronologique conservant création, auteur, date, ancien et nouveau statuts et commentaire. Les actions passées restent visibles après désactivation du compte, selon la politique de conservation.
- **FR-10** — Invitation ou création, rôle, désactivation et réactivation, réinitialisation, protection du dernier administrateur actif et premier administrateur initialisé en privé.
- **FR-11** — Ajout, renommage, désactivation et réactivation des catégories, historique conservé, noms actifs uniques, au moins une catégorie active, contact de support commun aux cinq emplacements.

### Qualité et exploitation

- **NFR-1** — Accès protégés par HTTPS, mot de passe protégé, secrets hors code, contrôle serveur et base, tests des quatre profils et limites temporaires H8.
- **NFR-2** — Français, clavier, téléphone et ordinateur. Essais à 360 et 1 280 px. Objectifs par type d’action sur au moins 100 mesures, scénario provisoire de 10 000 demandes et 20 utilisateurs internes simultanés.
- **NFR-3** — Environnements séparés, version publiée identifiable, contrôles après publication et exercice de retour à une version compatible qui préserve les demandes récentes.
- **NFR-4** — Journaux accessibles à la technique, sans contenu sensible. Alerte mesurée de la survenue à la réception, cible provisoire de moins de 15 minutes.
- **NFR-5** — Sauvegardes protégées et conservées 30 jours, restauration complète en environnement isolé, emails coupés. Objectifs provisoires de 24 h de perte maximale et d’un jour ouvré après prise en charge pour rétablir le service.
- **NFR-6** — Données limitées, information préalable, exercice des droits après vérification, traitement des informations sensibles, contrôle des durées et des suppressions après restauration.
- **NFR-7** — Assistance fonctionnelle et technique, responsables et remplaçants, exercice d’incident, guides d’exploitation et revue humaine des travaux assistés par IA.

### Règles issues de l’architecture

- **AD-1 et AD-2** — Un seul site avec des accès privés vérifiés côté serveur et base. Connexion sans inscription publique. Invitation en attente jusqu’à activation complète, sessions privées et refus distincts.
- **AD-3 et AD-4** — Un même envoi retrouve son résultat. Statut et historique sont enregistrés ensemble. Catégories, historique et droits du dernier administrateur résistent aux actions simultanées.
- **AD-5** — Suivi des emails indépendant des demandes. Reprise incertaine rapprochée avec le service d’envoi avant toute nouvelle tentative. L’interface publique ne montre que l’état de son propre dépôt.
- **AD-6 et AD-7** — Contrôles de mise en service, restauration isolée et réapplication des suppressions et retraits de droits. Hébergement UE privilégié. Vérification des traitements, des prestataires et des garanties RGPD et de transfert. La boîte choisie par le demandeur reste libre.
- **Socle** — Réutiliser le projet Next.js existant. Préparer uniquement les tables et accès nécessaires aux stories concernées. Les preuves techniques utilisent le navigateur, les journaux et les outils d’exploitation existants.

### Exigences UX

| Exigence | Composants ou comportements à reprendre |
|---|---|
| UX-DR1 · Identité et navigation | Signature `brand`, menu `navigation`, panneaux `panel`. Mode clair, couleurs et espacements de DESIGN, police système, onglet actif annoncé. L’identité renvoie au formulaire public ou aux demandes selon l’espace. |
| UX-DR2 · Formulaires et actions | `button-primary`, `button-secondary`, `field`, `notice`. Libellés, erreurs près du champ et récapitulatif, attente explicite, saisie conservée en cas d’erreur. Prévenir avant de quitter une saisie non envoyée. |
| UX-DR3 · Liste et états | `filters`, `request-list`, `pagination`, `badge`, `empty-state`, `skeleton`. Tableau ordinateur, fiches mobile, compteur et 25 résultats. Distinguer liste vide, recherche sans résultat et erreur de chargement. |
| UX-DR4 · Détail et email | `treatment`, `history`, `email-status`. Dépôt en lecture seule, ordre mobile résumé, contenu, traitement, historique. Commentaires en texte, relances distinctes et réservées aux administrateurs. |
| UX-DR5 · Administration et support | `account-list`, `category-list`, `action-menu`, `confirmation-panel`, `dialog`, `support`. Tableau ou fiches, état « Activation attendue », confirmations ciblées et support commun. |
| UX-DR6 · Accessibilité et adaptation | Lien d’évitement, focus visible, cibles d’au moins 44 px, erreurs annoncées, contraste de DESIGN, zoom à 200 %. Vérifier les parcours à 360 et 1 280 px selon l’UX validée. |

## Correspondance entre exigences et stories

| Exigence | Stories principales |
|---|---|
| FR-1 · Formulaire | 1.1, 1.2, 4.3 |
| FR-2 · Référence et reprise | 1.1, 1.2, 1.4 |
| FR-3 · Confirmation et relance | 2.1 à 2.3, 4.5 |
| FR-4 · Connexion et liens | 1.3, 3.1 à 3.3, 4.2, 4.3 |
| FR-5 · Liste et travail à traiter | 1.4, 5.1 |
| FR-6 · Détail | 1.6, 4.8 |
| FR-7 · Recherche et filtres | 1.5 |
| FR-8 · Changement de statut | 1.7, 1.8 |
| FR-9 · Historique | 1.6 à 1.8, 3.3 |
| FR-10 · Comptes et droits | 1.3, 3.1 à 3.3, 4.2 |
| FR-11 · Catégories et support | 3.4, 3.5, 4.2 |
| NFR-1 · Accès et secrets | 1.3, 3.3, 4.1 à 4.3 |
| NFR-2 · Accessibilité et performance | 4.4, 4.5 |
| NFR-3 · Mise en service et retour de version | 4.1, 4.7 |
| NFR-4 · Journaux et alertes | 2.2, 3.4, 4.6 |
| NFR-5 · Sauvegarde et restauration | 4.7 |
| NFR-6 · Données personnelles | 2.1, 4.7 à 4.9 |
| NFR-7 · Assistance et revue humaine | 3.5, 4.6, 4.9, 5.2 |
| UX-DR1 à UX-DR6 · Composants et parcours | 1.1 à 1.8, 2.1 à 2.3, 3.1 à 3.5, 4.4 |

## Ordre de réalisation

| Priorité | Epic | Résultat et dépendances |
|---|---|---|
| 1 · Premier parcours avec données fictives | [1. Déposer, retrouver et traiter une demande](#epic-1) | Une personne dépose sans compte. L’équipe se connecte, retrouve la demande et traite son contenu en gardant la trace de ses décisions. |
| 2 · Après le premier parcours, avant le pilote | [2. Être confirmé par email et reprendre un envoi en échec](#epic-2) | Le demandeur reçoit sa référence et l’équipe sait repérer ou reprendre un échec d’envoi sans perdre la demande. |
| 3 · Après le premier parcours, avant le pilote | [3. Gérer les personnes, les catégories et le support](#epic-3) | L’administrateur peut accueillir l’équipe, retirer les accès et maintenir les choix proposés aux demandeurs. |
| 4 · Préparer en parallèle, terminer avant le pilote | [4. Prouver que le service peut accueillir de vraies demandes](#epic-4) | L’équipe vérifie le service sur des données fictives et voit les preuves nécessaires pour autoriser une ouverture réelle. |
| 5 · Après autorisation d’usage réel, avant généralisation | [5. Suivre le pilote et décider de la généralisation](#epic-5) | Pendant deux semaines, l’équipe suit les demandes. La direction décide ensuite à partir de résultats observés. |

### Ordre des stories validé

| Étape | Stories dans l’ordre de construction |
|---|---|
| Parcours essentiel | 1.1 → 1.2 → 1.3 → 1.4 → 1.6 → 1.7 → 1.8 → 1.5 |
| Emails | 2.1 → 2.2 → 2.3 |
| Administration | 3.1 → 3.3 → 3.2 → 3.4 → 3.5 |
| Vérifications avant usage réel | 4.1 → 4.2 → 4.3 → 4.4 → 4.5 → 4.6 → 4.7 → 4.8 → 4.9 |
| Pilote et généralisation | 5.1 → 5.2 |

Les numéros restent les identifiants des stories. Cet ordre place la lecture et le traitement avant les filtres, et la gestion des droits avant la récupération de compte.

- **Premier parcours.** Les cinq catégories initiales et un contact de test sont préparés pour le formulaire. Le premier administrateur est créé par la procédure privée. Cela permet de démontrer le parcours avec des données fictives avant l’interface complète de gestion des comptes et paramètres. Le détail administratif des emails arrive dans l’epic 2.
- **Peut attendre après cette démonstration.** La livraison et la relance des emails, ainsi que la gestion complète des comptes, catégories et du contact, viennent ensuite. Elles restent dans le périmètre à livrer avant un pilote réel.
- **À prévoir dès le début.** Les droits, la conservation sans doublon, l’historique et les conventions UX sont appliqués dans chaque story concernée. Les exercices et preuves de l’epic 4 se préparent en parallèle et doivent être terminés avant toute donnée réelle.
- **Après les vérifications préalables.** Le pilote et sa décision de généralisation se déroulent dans l’epic 5. Aucun pilote réel ne précède les contrôles obligatoires.
- **Après le périmètre initial.** L’import automatique des appels et emails, la messagerie, les pièces jointes, le suivi public et les statuts personnalisés restent hors du périmètre défini par le PRD.

<a id="epic-1"></a>

## Epic 1 — Déposer, retrouver et traiter une demande

Une personne dépose sans compte. L’équipe se connecte, retrouve la demande et traite son contenu en gardant la trace de ses décisions.

### Story 1.1 — Déposer une demande sans compte

En tant que demandeur, je veux envoyer une demande depuis le formulaire public, pour obtenir une référence que je peux conserver.

**Références** — FR-1, FR-2 · E01, E02 · AD-3 · UX-DR1, UX-DR2

**Critères d’acceptation**

1. À l’ouverture, je peux saisir nom, email, téléphone, objet, catégorie et description sans créer de compte. Seules les catégories actives s’affichent. La notice et le contact de support sont accessibles.
2. Lorsque je laisse un champ vide ou composé d’espaces, indique un email mal formé ou dépasse une limite, le récapitulatif et les messages près des champs me permettent de corriger la saisie intégrale. Les limites acceptées sont 120 caractères pour le nom, 254 pour l’email, 30 pour le téléphone, 150 pour l’objet et 5 000 pour la description.
3. Lorsque tous les champs sont valides, l’écran indique l’enregistrement en cours. Dans le relevé d’essai, la demande au statut Nouvelle, son événement de création et l’email à envoyer sont enregistrés ensemble. La référence apparaît ensuite et reste visible et sélectionnable.
4. Lorsque je quitte volontairement une saisie encore ouverte et non envoyée, l’interface m’avertit du risque de la perdre.

### Story 1.2 — Retrouver le résultat d’un envoi interrompu

En tant que demandeur, je veux pouvoir réessayer après une coupure, pour retrouver ma référence sans créer de doublon.

**Références** — FR-1, FR-2 · E01, E02 · AD-3 · UX-DR2

**Critères d’acceptation**

1. Dans le formulaire courant, après un double-clic ou une coupure survenue après l’enregistrement, « Réessayer » retrouve la même référence. Le relevé de test montre un seul dépôt pour cet envoi.
2. Si l’enregistrement a échoué, je peux corriger ou réessayer sans qu’une référence de succès s’affiche. Si le résultat est incertain, l’écran propose de retrouver le résultat du même envoi dans le formulaire courant. Avant une fermeture volontaire, l’avertissement de perte de saisie s’applique selon l’UX. La récupération après fermeture ou rechargement complet reste sans garantie.
3. Lorsque la catégorie choisie a été désactivée pendant la saisie, l’écran me demande une catégorie encore active et garde les autres champs.
4. Lorsque je choisis de déposer une autre demande, une nouvelle référence s’affiche après enregistrement, même si le contenu est identique.

### Story 1.3 — Entrer dans l’espace interne et en sortir

En tant que collaborateur, je veux me connecter et me déconnecter avec mon compte personnel, pour accéder aux demandes uniquement pendant ma session autorisée.

**Références** — FR-4, FR-10, NFR-1 · E03, E09 · AD-1, AD-2 · UX-DR1, UX-DR2

**Critères d’acceptation**

1. Un compte interne actif, dont le premier administrateur préparé par la procédure privée, accède à l’espace autorisé après connexion. Le formulaire public et la page de connexion ne proposent aucune inscription interne.
2. Une adresse inconnue ou un mauvais mot de passe donne le même message générique et laisse les écrans privés fermés.
3. Après déconnexion, un retour arrière, une actualisation ou une ouverture directe ne montre aucune donnée privée.
4. Une session expirée propose de se reconnecter. Un compte désactivé oriente vers le support. Un refus de rôle propose le retour vers un espace autorisé lorsque la session le permet.

### Story 1.4 — Parcourir les demandes à traiter

En tant que collaborateur, je veux voir les demandes reçues et celles qui restent à traiter, pour prioriser mon travail.

**Références** — FR-2, FR-5 · E05 · AD-4 · UX-DR3

**Critères d’acceptation**

1. Après un dépôt, la liste affiche référence, objet, nom, catégorie, statut Nouvelle et date de réception. La même ligne est retrouvée après un redémarrage de l’environnement de test.
2. Lorsque plus de 25 demandes existent, elles apparaissent du plus récent au plus ancien, par pages de 25. Le compteur et les commandes de pagination indiquent où je me trouve.
3. La vue « À traiter » présente ensemble Nouvelle et En cours et exclut Traitée. Les libellés restent lisibles sans la couleur.
4. Le tableau sur ordinateur et les fiches sur téléphone montrent les mêmes informations. La liste distingue le chargement, l’absence de demandes et une erreur avec possibilité de réessayer.

### Story 1.5 — Rechercher et filtrer les demandes

En tant que collaborateur, je veux combiner une recherche et des filtres, pour retrouver une demande précise sans parcourir toute la liste.

**Références** — FR-7 · E05, E06 · AD-4 · UX-DR3

**Critères d’acceptation**

1. Le bouton « Rechercher » applique une référence exacte, un fragment d’objet ou un nom. Les différences de majuscules n’empêchent pas les résultats de correspondre.
2. Je peux combiner la recherche avec un ou plusieurs statuts, une catégorie et les dates de réception. Les bornes de la période sont inclusives en heure de Paris. Une période inversée affiche une explication près des dates.
3. La recherche, les filtres et la page restent visibles et appliqués lors de la pagination et au retour d’un détail. Un nouveau filtre repart en page 1.
4. Une recherche sans résultat affiche un message dédié. La remise à zéro efface les critères et revient à la liste complète.

### Story 1.6 — Lire le dépôt original et revenir à la liste

En tant que collaborateur, je veux ouvrir les coordonnées et le texte de la demande, pour comprendre la situation et revenir à la liste ensuite.

**Références** — FR-6, FR-9 · E05, E06, E09 · AD-1, AD-4, AD-6 · UX-DR3, UX-DR4

**Critères d’acceptation**

1. Depuis la référence ou l’objet dans la liste, j’ouvre le détail et je peux revenir à la liste. Les six champs, la référence, les dates et le statut correspondent au dépôt. Le texte long et les retours à la ligne sont conservés. Les signes de balisage restent affichés comme du texte.
2. Le dépôt original est en lecture seule. Une rectification passe par le support. La première entrée de l’historique indique la création par le dépôt public.
3. Une demande absente affiche « Demande introuvable » après contrôle d’accès. Une session inadéquate affiche le refus prévu sans contenu de demande. La seule référence ne donne aucun accès public.

### Story 1.7 — Changer le statut et voir son historique

En tant que collaborateur, je veux consigner mon intervention en changeant le statut, pour permettre à l’équipe de comprendre ce qui a été fait.

**Références** — FR-8, FR-9 · E06 · AD-4 · UX-DR4

**Critères d’acceptation**

1. Le détail propose uniquement Nouvelle → En cours, Nouvelle → Traitée, En cours → Traitée et Traitée → En cours selon le statut courant. Le passage à En cours accepte un commentaire ou son absence.
2. Un passage à Traitée avec commentaire absent ou blanc est refusé. Un commentaire de plus de 1 000 caractères, limite provisoire, est signalé et conservé pour correction. Le statut et l’historique restent tels quels après un refus.
3. Après un changement accepté, le nouveau statut et l’événement apparaissent ensemble. L’historique affiche dans l’ordre la date, l’heure, l’auteur, les deux statuts et le commentaire saisi comme texte. Un second collaborateur retrouve le même résultat.
4. La réouverture ajoute une entrée. Répéter le statut courant ou tenter de revenir à Nouvelle ne crée aucun événement. L’interface n’offre ni commentaire autonome ni modification des événements.

### Story 1.8 — Garder ma saisie si quelqu’un a déjà modifié la demande

En tant que collaborateur, je veux être averti quand la demande a changé pendant mon intervention, pour éviter d’effacer le travail de quelqu’un d’autre.

**Références** — FR-8, FR-9 · E06 · AD-4 · UX-DR2, UX-DR4

**Critères d’acceptation**

1. Lorsque deux personnes partent de la même version et que la première enregistre, la seconde voit un message demandant de recharger. La première modification reste visible et l’historique n’ajoute aucune action de la seconde.
2. Après rechargement, le statut actuel et les choix autorisés s’affichent. Le brouillon de commentaire reste disponible dans le formulaire courant et exige une nouvelle action explicite.
3. Après une erreur simulée au moment d’enregistrer, le détail indique l’échec, garde la saisie et ne présente ni changement de statut ni commentaire isolé.

<a id="epic-2"></a>

## Epic 2 — Être confirmé par email et reprendre un envoi en échec

Le demandeur reçoit sa référence et l’équipe sait repérer ou reprendre un échec d’envoi sans perdre la demande.

### Story 2.1 — Connaître l’état de mon email de confirmation

En tant que demandeur, je veux voir ma référence à l’écran et la recevoir par email, pour pouvoir m’en servir si je contacte Nova Services.

**Références** — FR-2, FR-3, NFR-6 · E02 · AD-5, AD-7 · UX-DR2, UX-DR4

**Critères d’acceptation**

1. Après l’enregistrement, mon écran affiche la référence, le support et l’état prévu pour mon envoi. La référence reste visible tant que l’email est à envoyer ou s’il échoue.
2. Dans la boîte de test, le message porte la même référence, indique Nova Services et le contact de support. Il ne recopie ni la description ni les autres coordonnées et ne promet pas de délai de résolution.
3. Lorsque l’envoi échoue, je vois que la demande a été conservée et que je n’ai pas à la déposer de nouveau. Un collaborateur retrouve cette demande avec la même référence.
4. L’acceptation par le service d’envoi est affichée comme telle. La confirmation publique ne donne accès à aucun détail privé ou autre dépôt.

### Story 2.2 — Suivre les tentatives automatiques

En tant qu’administrateur, je veux voir les tentatives et savoir quand elles ont échoué, pour agir lorsqu’une confirmation n’a pas pu partir.

**Références** — FR-3, NFR-4 · E06 · AD-5 · UX-DR4

**Critères d’acceptation**

1. Sur le détail administrateur, l’état d’envoi est séparé du statut de la demande. Chaque tentative et son résultat sont visibles, sans corps du message ni secret. Le collaborateur ne voit pas ce suivi.
2. Le relevé confirme au plus trois déclenchements automatiques de Nova Services dans les 24 h, premier compris. Les reprises techniques signalées par le prestataire figurent à part. Le dernier échec ou l’échéance sans résultat final produit une alerte interne.
3. Le suivi indique si le prestataire traite encore l’envoi ou si le résultat reste incertain. Aucun nouvel envoi ne démarre dans ces états. Le résultat incertain est rapproché du prestataire et, si le doute persiste, le responsable technique est alerté. Le traitement de la demande reste accessible.
4. Le résultat et les horaires de l’essai distinguent enregistrement, acceptation, résultat d’acheminement annoncé et réception vérifiée.

### Story 2.3 — Relancer la confirmation à l’adresse initiale

En tant qu’administrateur, je veux vérifier puis relancer un email de confirmation, pour aider le demandeur en gardant la même référence.

**Références** — FR-3, NFR-1 · E06 · AD-1, AD-5 · UX-DR4, UX-DR5

**Critères d’acceptation**

1. Le détail indique l’adresse initiale en lecture seule et l’état courant. Je peux annuler ou confirmer explicitement la relance pour cette adresse.
2. Après confirmation, je vois l’état en cours puis la date, l’auteur et le résultat. La référence et le statut restent identiques, et le compteur automatique garde sa valeur.
3. Après un double-clic, deux relances simultanées ou la reprise de la même commande, le suivi et le relevé du prestataire montrent un seul déclenchement Nova Services pour l’action. Une nouvelle relance volontaire exige une nouvelle confirmation. L’action reste bloquée tant que le dernier envoi est en cours ou incertain.
4. En tant que collaborateur, je ne vois pas l’action et une ouverture directe de la fonction est refusée.

<a id="epic-3"></a>

## Epic 3 — Gérer les personnes, les catégories et le support

L’administrateur peut accueillir l’équipe, retirer les accès et maintenir les choix proposés aux demandeurs.

### Story 3.1 — Inviter une personne et voir son activation

En tant qu’administrateur, je veux créer un accès nominatif avec le bon rôle, pour accueillir un collègue sans lui transmettre de mot de passe.

**Références** — FR-4, FR-10 · E04, E07 · AD-2, AD-7 · UX-DR5

**Critères d’acceptation**

1. Dans Utilisateurs, je saisis un email et je choisis Collaborateur ou Administrateur. Après l’invitation, la ligne affiche l’identité, le rôle et « Activation attendue ».
2. Un email déjà utilisé est signalé et aucune seconde ligne n’apparaît. Si l’envoi échoue ou si le lien expire, la reprise conserve le compte initial à la même adresse.
3. Le lien personnel mène à la confirmation puis à la définition du mot de passe. Avant la fin de l’activation, l’espace métier reste inaccessible. Après activation et connexion, la personne accède aux seules fonctions de son rôle.
4. Un lien expiré ou déjà utilisé affiche une explication et le moyen de reprendre. Le mot de passe n’est jamais affiché dans Utilisateurs.

### Story 3.2 — Retrouver l’accès à mon compte

En tant que collaborateur, je veux réinitialiser mon mot de passe avec un lien personnel, pour retrouver mon accès sans partager mes identifiants.

**Références** — FR-4, FR-10 · E03, E04, E07 · AD-2, AD-7 · UX-DR2, UX-DR5

**Critères d’acceptation**

1. La demande de lien donne la même réponse publique que mon adresse existe ou non. Un administrateur peut déclencher le parcours depuis Utilisateurs sans voir le mot de passe.
2. Un lien valide me permet de définir un nouveau mot de passe puis de revenir à la connexion. Une première lecture automatique du lien ne le consomme pas.
3. Un lien expiré ou déjà utilisé affiche une explication et propose de recommencer. Aucune demande interne n’est visible pendant la récupération.

### Story 3.3 — Retirer ou rendre les accès d’un collègue

En tant qu’administrateur, je veux changer un rôle et désactiver ou réactiver un compte, pour garder les droits à jour sans perdre les actions passées.

**Références** — FR-4, FR-9, FR-10, NFR-1 · E07, E09 · AD-1, AD-2 · UX-DR5

**Critères d’acceptation**

1. Le panneau de confirmation nomme le compte et l’effet du changement de rôle ou de la désactivation. Annuler laisse le compte tel quel. Confirmer actualise son rôle ou son état.
2. Après retrait du droit ou désactivation, les nouveaux accès concernés sont refusés dès la requête suivante, y compris depuis une session restée ouverte. Après réactivation, le rôle autorisé donne de nouveau accès après connexion.
3. Une personne autorisée voit toujours les interventions passées du compte désactivé dans l’historique, selon la durée de conservation retenue.
4. La désactivation ou rétrogradation du dernier administrateur actif est refusée avec explication, y compris lors de deux actions simultanées.

### Story 3.4 — Tenir les catégories à jour

En tant qu’administrateur, je veux ajouter, renommer, désactiver et réactiver des catégories, pour garder le formulaire pertinent et retrouver l’historique.

**Références** — FR-11, NFR-4 · E01, E08 · AD-4, AD-6 · UX-DR5

**Critères d’acceptation**

1. Le formulaire neuf propose les cinq catégories initiales du PRD. Lorsqu’un ajout ou renommage est accepté, Paramètres et les nouveaux formulaires reflètent le nom enregistré.
2. Après désactivation, le formulaire ne propose plus la catégorie, mais les demandes existantes gardent leur rattachement. Après réactivation, elle est de nouveau proposée sans créer de nouvelle demande.
3. Un nom actif en doublon, même avec d’autres majuscules ou espaces superflus, et la désactivation de la dernière catégorie active sont refusés et expliqués. Un conflit de réactivation permet de corriger le nom.
4. Le journal technique permet de retrouver l’action exécutée sur la catégorie. Les écrans de paramètres ne proposent aucun éditeur de statuts ou de réglages techniques.

### Story 3.5 — Mettre à jour le contact de support

En tant qu’administrateur, je veux modifier l’adresse de support à un seul endroit, pour rendre le même contact accessible à tous les utilisateurs.

**Références** — FR-11, NFR-7 · E01, E02, E03, E05, E08 · AD-4, AD-6 · UX-DR5

**Critères d’acceptation**

1. Dans Paramètres, je saisis une adresse email de support. Une adresse invalide ou un échec d’enregistrement donne un message et garde la saisie pour correction. Annuler garde la valeur précédente.
2. Après enregistrement, le nouveau contact apparaît sur le formulaire, la confirmation, la connexion, l’espace interne et les futurs emails de confirmation.
3. Les coordonnées qui servent aux alertes techniques restent privées. Un collaborateur voit le contact de support mais n’accède pas à son édition.

<a id="epic-4"></a>

## Epic 4 — Prouver que le service peut accueillir de vraies demandes

L’équipe vérifie le service sur des données fictives et voit les preuves nécessaires pour autoriser une ouverture réelle.

### Story 4.1 — Vérifier une publication et savoir revenir en arrière

En tant que responsable technique, je veux retrouver la version publiée et pouvoir rétablir la précédente, pour corriger un problème sans perdre les demandes récentes.

**Références** — NFR-1, NFR-3 · AD-1, AD-6, AD-7 · P-2

**Critères d’acceptation**

1. Dans le relevé de mise en service, je vois l’environnement, la version exacte, la séparation des comptes de test et la vérification des lieux de traitement et des garanties RGPD selon AD-7. Les secrets restent hors du code et des écrans.
2. Après une publication d’essai, le relevé montre les résultats de dépôt, email vers boîte de test, connexion et lecture d’une demande.
3. Lors d’un retour de version hors production, une demande créée après le premier déploiement reste visible et retrouvable. Le guide consultable indique quand revenir, qui intervient, quels contrôles refaire et qui avertir.

### Story 4.2 — Vérifier les accès autorisés et interdits

En tant que responsable technique, je veux voir les résultats des essais de droits, pour éviter qu’une personne puisse lire ou modifier une demande sans autorisation.

**Références** — FR-4, FR-10, FR-11, NFR-1 · E09 · AD-1, AD-2, AD-7 · P-1

**Critères d’acceptation**

1. Le relevé montre quatre profils testés. Un visiteur, un collaborateur, un administrateur et un compte désactivé obtiennent uniquement les accès prévus dans le PRD. Il couvre les lectures et les écritures.
2. Le relevé montre que les refus tiennent avec des accès directs, et après retrait d’un rôle ou désactivation avec une session déjà ouverte. Les écrans de refus ne dévoilent aucune donnée privée.
3. Le relevé confirme HTTPS, la protection des mots de passe et des secrets, et l’absence d’accès public à la base et aux outils privés. Les règles de droits en base ont des résultats de test distincts.

### Story 4.3 — Tester les limites de dépôt et de connexion

En tant que responsable technique, je veux voir quand les limites temporaires s’appliquent, pour freiner les abus tout en gardant une reprise possible pour les utilisateurs.

**Références** — FR-1 à FR-4, NFR-1 · E01, E03 · AD-1, AD-3 · P-1

**Critères d’acceptation**

1. À partir du seuil constaté dans le scénario de départ, l’écran explique le refus temporaire et indique le délai. Le relevé utilise les seuils provisoires du PRD, cinq nouveaux dépôts par IP sur dix minutes et dix échecs de connexion sur quinze minutes.
2. Le relevé montre des essais sur réseau partagé et plusieurs adresses visant le même compte. Le blocage cesse après le délai et aucune donnée de compte inconnu n’est dévoilée.
3. Les contrôles directs consignent aussi le refus des champs blancs, emails mal formés, catégories inactives ou inconnues et dépassements de longueur. Le relevé des essais simultanés montre qu’un dépôt déjà enregistré conserve sa référence, même si le quota de nouveaux dépôts est atteint.

### Story 4.4 — Parcourir le site au clavier et sur téléphone

En tant qu’utilisateur, je veux pouvoir réaliser les parcours sur ordinateur et sur téléphone, pour déposer, traiter ou administrer sans perdre le fil.

**Références** — NFR-2 · E01 à E09 · UX-DR1 à UX-DR6 · P-3

**Critères d’acceptation**

1. Le relevé manuel montre les trois parcours testés à 360 et 1 280 px dans un navigateur actuel. Le formulaire reste lisible à 360 px sans défilement horizontal et les actions restent accessibles avec un zoom à 200 %.
2. Au clavier, le lien d’évitement et les actions sont accessibles. Le focus reste visible. Dans une confirmation qui s’ouvre par-dessus la page, Échap ou Annuler ferme et rend le focus au déclencheur. Dans un panneau dédié, le focus arrive sur son titre puis revient à l’action de départ si elle existe.
3. Les erreurs déplacent le focus vers le récapitulatif après un envoi invalide et permettent d’atteindre les champs concernés. Les textes de chargement, succès, échec et statut sont compréhensibles sans la couleur.
4. Le relevé consigne les contrastes et cibles vérifiés selon DESIGN. Il confirme les mêmes informations dans le tableau et les fiches et l’ordre mobile prévu du détail.

### Story 4.5 — Vérifier les délais et le parcours complet sur des demandes fictives

En tant que référent Nova Services, je veux voir les résultats de charge et des essais de parcours, pour savoir si le service est prêt pour le pilote.

**Références** — FR-1 à FR-9, NFR-2 · AD-3 à AD-5 · SM-1 à SM-3 · P-3

**Critères d’acceptation**

1. Le relevé distingue dépôt, liste, recherche et détail. Il indique les conditions de mesure et au moins 100 opérations par type. Le point de départ provisoire est 10 000 demandes et 20 personnes internes simultanées, sans attendre l’email pour mesurer la confirmation du dépôt.
2. Le relevé compare chaque type à sa cible. Il vise 95 % sous 2 secondes pour liste, recherche et détail, et 95 % sous 3 secondes pour les confirmations de dépôt. Les écarts sont visibles séparément.
3. Les résultats montrent 20 dépôts acceptés et retrouvés avec leur référence, le test de reprise sans doublon et 10 parcours de traitement comprenant une réouverture et un conflit.
4. Pour 10 emails de test, les horaires distinguent enregistrement, acceptation et réception effective. Le relevé compare la réception à l’objectif de moins de 5 minutes en fonctionnement normal et confirme qu’une panne email ne fait pas perdre la demande.

### Story 4.6 — Recevoir une alerte et orienter une personne en cas de panne

En tant que responsable technique, je veux retrouver les erreurs, recevoir les alertes et suivre un guide d’incident, pour détecter un problème et rétablir le service.

**Références** — NFR-4, NFR-7 · AD-5, AD-6, AD-7 · SM-6 · P-2

**Critères d’acceptation**

1. Après une erreur simulée, les traces réservées à la technique montrent date, environnement, version et identifiant de rapprochement. Elles couvrent les événements du PRD sans description, commentaire, mot de passe, jeton ni coordonnées complètes.
2. Le dossier précise qui choisit et vérifie le canal d’alerte et nomme son remplaçant avant le pilote. Lors d’une panne ou d’un échec de sauvegarde simulé, le relevé montre l’heure de départ, l’heure de réception par le responsable ou son remplaçant et l’écart à la cible provisoire de moins de 15 minutes.
3. Dans le guide, le premier niveau recueille référence, heure et symptôme, sans demander de mot de passe. Les blocages et pannes sont transmis à la technique, les suspicions de fuite le sont immédiatement, et le contact de secours est identifié.
4. Le compte rendu d’exercice montre le diagnostic, la limitation de l’impact, la transmission et la reprise. Les guides et preuves de version sont consultables. Les éléments produits avec l’IA montrent une relecture et une vérification humaines.

### Story 4.7 — Restaurer une sauvegarde sans rouvrir d’anciens accès

En tant que responsable technique, je veux essayer une restauration isolée et vérifier les droits et les envois, pour rétablir le service sans réintroduire de données ou de droits retirés.

**Références** — NFR-3, NFR-5, NFR-6 · AD-2, AD-5, AD-6, AD-7 · SM-6 · P-2

**Critères d’acceptation**

1. L’inventaire montre des sauvegardes protégées de 30 jours, avec deux points prévus par jour, le lieu retenu et les garanties vérifiées selon AD-7. Il couvre demandes, références, historique, catégories, paramètres, comptes, droits et réglages de reprise, sans afficher de secret.
2. Dans un environnement isolé, les écrans vérifiés montrent dépôt, connexion, consultation et traitement restaurés. Le relevé confirme que les confirmations, relances et emails de compte sont coupés pendant l’exercice.
3. L’essai fictif inclut un compte désactivé après la sauvegarde. Le relevé montre que ce compte reste bloqué et que les suppressions et retraits de droits intervenus après le point restauré sont réappliqués. Si les traces sont incomplètes, les accès restent fermés jusqu’à vérification. Les envois sont rapprochés avant reprise. Un résultat incertain ne provoque pas de doublon.
4. Le compte rendu montre le début de panne, la prise en charge, le dernier point récupérable et les fonctions vérifiées au retour. Il compare les résultats aux objectifs provisoires de 24 h de perte maximale et d’un jour ouvré après prise en charge.

### Story 4.8 — Informer les demandeurs et exercer leurs droits

En tant que responsable du traitement, je veux vérifier la notice et les interventions sur les données, pour respecter les droits des personnes et garder une trace minimale.

**Références** — FR-1, FR-6, NFR-6 · E01, E06 · AD-6, AD-7 · Q-4, P-4

**Critères d’acceptation**

1. Le formulaire affiche les mentions validées concernant responsable, finalité, base juridique, destinataires, prestataires, durées et contact. Les zones de texte préviennent de ne pas saisir de mot de passe, secret ou donnée sensible.
2. Sur des données fictives, le relevé montre la vérification de l’identité avant un accès, une rectification ou une suppression autorisée. Une référence seule ne suffit pas et l’écran métier reste en lecture seule.
3. Le relevé montre une purge ou une anonymisation à échéance et une demande ouverte sans changement depuis 90 jours dans la revue mensuelle. Le dossier identifie qui doit valider les durées et exceptions, dont celles des anciens comptes. Ces règles sont documentées et approuvées avant usage réel.
4. Un exercice de donnée sensible montre une intervention encadrée et tracée sans rediffuser cette donnée. L’essai de restauration confirme que les suppressions sont réappliquées.

### Story 4.9 — Décider si le pilote peut ouvrir

En tant que décideur de Nova Services, je veux consulter les preuves et les responsabilités avant l’ouverture, pour autoriser un pilote seulement quand l’équipe et le service sont prêts.

**Références** — NFR-1 à NFR-7 · AD-6, AD-7 · Q-1 à Q-5, P-1 à P-4

**Critères d’acceptation**

1. Le dossier présente les preuves de droits, d’exploitation, de protection des données et de recette, ainsi que la version déployée. Les écarts et la décision de lancement sont visibles. Aucun écart bloquant ne reste ouvert au lancement.
2. Le dossier indique effectif réel, budget, responsables, remplaçants, horaires et contacts. Il nomme les personnes qui vérifient les lieux de traitement, la conformité RGPD et les garanties de transfert de chaque prestataire technique, y compris celui de l’envoi des emails. Il consigne ces vérifications et la préférence d’hébergement dans l’UE avant souscription et usage réel.
3. La procédure de redirection ou de retranscription des appels et emails est consultable. Un essai fictif retrouve une demande avec ses coordonnées obligatoires. Avant l’ouverture, le référent relève la situation de départ des oublis sur le périmètre de comparaison et consigne les éventuelles données manquantes.

<a id="epic-5"></a>

## Epic 5 — Suivre le pilote et décider de la généralisation

Pendant deux semaines, l’équipe suit les demandes. La direction décide ensuite à partir de résultats observés.

### Story 5.1 — Faire la revue quotidienne pendant le pilote

En tant que référent Nova Services, je veux retrouver les demandes ouvertes et comparer les oublis, pour repérer les sollicitations qui risquent de rester sans suite.

**Références** — FR-5 à FR-9 · E05, E06 · SM-5, Q-5

**Critères d’acceptation**

1. Après ouverture autorisée, chaque collaborateur formé réussit son exercice de connexion, recherche et suivi sur une demande de test. Le résultat est consigné.
2. Pendant deux semaines, la revue quotidienne utilise Nouvelle et En cours. Le relevé explique l’avancement des demandes et indique toute exclusion décidée et tracée.
3. Le bilan utilise la situation de départ relevée en 4.9 et affiche les nombres et proportions d’oublis avant et pendant le pilote sur le même périmètre. Sans base comparable, il consigne une première mesure sans conclure à une baisse.

### Story 5.2 — Décider de la généralisation

En tant que décideur de Nova Services, je veux lire le bilan du pilote et les écarts qui restent, pour décider de poursuivre avec des résultats vérifiables.

**Références** — NFR-7 · PRD §8 · SM-1 à SM-6

**Critères d’acceptation**

1. Le bilan consultable donne résultats, incidents, demandes retrouvées, réouvertures, abandons signalés et blocages liés aux limites. Il distingue les emails acceptés des emails reçus en boîte de test.
2. Le bilan montre les corrections des anomalies bloquantes et leurs vérifications. Un écart reporté a un responsable, un effet expliqué et un accord explicite.
3. La décision de généraliser, prolonger ou corriger avant de poursuivre est consignée avec sa raison et les suites retenues.

## Points ouverts avant usage réel

Le 10 décembre 2026, Mamod a accepté le cadre du pilote, le cadre d’exploitation avec les noms à compléter et la préparation de la notice. Les preuves d’hébergement, la validation de la notice et les autorisations restent à consigner. [Registre des décisions et des validations restantes](../implementation-artifacts/decisions-pilote-a-valider.md)

- Les 20 utilisateurs internes simultanés et 10 000 demandes conservées servent de scénario de vérification. L’effectif, le volume, la cadence d’envoi, le budget et les dates restent à confirmer.
- Les limites anti-abus H8, les objectifs H9 et H10 et les durées provisoires H11 gardent leur statut. La limite de commentaire de 1 000 caractères reste provisoire.
- Les responsables et remplaçants, le domaine, le contact d’alerte, les horaires, les garanties RGPD des prestataires et des transferts, les mentions de données et la reprise des appels ou emails doivent être établis selon Q-1 à Q-5. La boîte personnelle choisie par le demandeur reste libre.
