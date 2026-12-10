# Epic 1 Context: Déposer, retrouver et traiter une demande

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Permettre à un visiteur de déposer une demande sans compte et de conserver une référence stable, même si la confirmation se perd pendant l’envoi. L’équipe autorisée retrouve ensuite le dépôt et suit son traitement dans un historique commun.

## Stories

- Story 1.1: Déposer une demande sans compte
- Story 1.2: Retrouver le résultat d’un envoi interrompu
- Story 1.3: Entrer dans l’espace interne et en sortir
- Story 1.4: Parcourir les demandes à traiter
- Story 1.5: Rechercher et filtrer les demandes
- Story 1.6: Lire le dépôt original et revenir à la liste
- Story 1.7: Changer le statut et voir son historique
- Story 1.8: Garder ma saisie si quelqu’un a déjà modifié la demande

## Requirements & Constraints

- Demander le nom, l’email, le téléphone, l’objet, la catégorie et la description. Contrôler présence, format applicable, longueur et catégorie côté serveur. Les erreurs de validation préservent les valeurs intégrales pour correction.
- Confirmer après l’enregistrement durable d’une demande au statut Nouvelle. Le même envoi, y compris deux appels simultanés ou une répétition après perte de la réponse, retrouve la référence d’origine. Un autre dépôt volontaire reçoit une nouvelle référence, même avec un contenu identique. Un échec confirmé ne produit aucune référence de succès.
- Réserver le détail et le traitement aux comptes internes actifs et autorisés. La référence sert au suivi par le support et à la recherche interne. Toute consultation privée exige une session autorisée.
- Présenter les demandes récentes en premier, par pages de 25. La vue de travail réunit Nouvelle et En cours. Permettre de combiner recherche et filtres et de revenir du détail à la liste avec le même contexte. Conserver le dépôt original en lecture seule et rendre visible l’historique des décisions.

## Technical Decisions

- Faire passer les opérations métier par le serveur Next.js, avec PostgreSQL privé et des droits SQL minimaux. Le dépôt anonyme peut créer ou retrouver son propre envoi. Les opérations internes vérifient la session Supabase Auth et le profil actif pour chaque requête protégée. La base applique les droits aux lignes et les réponses privées ou de session ne sont pas mises en cache.
- Enregistrer atomiquement la demande, son événement de création et l’email à envoyer. Pour une nouvelle création, vérifier que la catégorie est active dans la transaction. La catégorie conserve un identifiant stable pour les dépôts existants.
- Garder dans le formulaire courant une clé secrète propre à l’envoi et imposer son unicité en base. Vérifier si une répétition du même contenu a déjà abouti avant le quota de nouveaux dépôts et le contrôle de catégorie. Refuser une clé réutilisée avec un contenu différent. Appliquer le quota de nouveaux dépôts de façon partagée entre instances. Exclure les jetons, les coordonnées complètes et le contenu du dépôt des journaux.
- Comparer la version de la demande à celle lue par le collaborateur avant toute transition. Enregistrer ensemble le statut, sa version et l’événement. Les transitions autorisées mènent de Nouvelle à En cours ou Traitée, d’En cours à Traitée et de Traitée à En cours. Le commentaire est obligatoire vers Traitée. L’historique s’enrichit des actions effectivement enregistrées.

## UX & Interaction Patterns

- Distinguer visuellement l’enregistrement en cours, l’échec confirmé et le résultat incertain. En cas d’incertitude, conserver la saisie et proposer « Réessayer le même envoi » dans le formulaire courant. Afficher la référence, sélectionnable, après confirmation et présenter ensuite l’action « Déposer une autre demande ».
- Après une erreur, indiquer l’action possible dans le récapitulatif et près des champs concernés. Actualiser les choix si la catégorie est devenue inactive et conserver les autres champs. Prévenir avant une sortie volontaire qui risque de perdre la saisie. La reprise repose sur le formulaire courant et peut être perdue après fermeture ou rechargement complet.
- Annoncer les erreurs et les changements d’état, préserver un focus visible et permettre le parcours au clavier et sur téléphone. Utiliser les mêmes informations dans le tableau et les fiches mobiles. En cas de conflit de traitement, indiquer de recharger la version courante et conserver le commentaire jusqu’à une nouvelle action explicite.

## Cross-Story Dependencies

- La reprise prolonge le dépôt public de la story 1.1 et réutilise sa confirmation, sa référence et sa transaction durable. Les écrans internes dépendent de la session de la story 1.3 et reprennent le dépôt et l’événement initial enregistrés par le parcours public.
- L’epic 2 traite l’envoi de confirmation inscrit lors du dépôt. Son état évolue indépendamment du statut métier et la demande conserve sa référence en cas d’échec email.
- La gestion des catégories de l’epic 3 doit préserver l’accès aux dépôts déjà enregistrés, y compris à leur résultat de confirmation après désactivation.
