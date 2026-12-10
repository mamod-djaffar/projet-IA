# Préparation du lot 2.1 et 2.2

Construire ensemble la confirmation et son suivi administrateur permet de vérifier que la référence, l’état d’envoi et le relevé des tentatives correspondent au même dépôt. La relance manuelle de la story 2.3 viendra après la vérification des reprises automatiques.

## Construit le 10 décembre

- **2.1, en cours.** La page de confirmation actualise l’état avec la référence et la clé aléatoire du dépôt courant. La clé reste en mémoire et transite dans le corps d’une demande de lecture. Les essais locaux dans Edge ont vérifié l’état à envoyer, l’acceptation, l’échec et la conservation de la référence. Une référence seule ou accompagnée d’une mauvaise clé ne donne aucun résultat.
- **2.2, en cours.** Le détail administrateur affiche l’état et le relevé séparément du traitement. Le serveur et PostgreSQL contrôlent le rôle actif. Le relevé distingue l’acceptation, le résultat d’acheminement et la réception non vérifiée. Une tentative fictive incertaine a été affichée pour l’administrateur dans Edge. Le collaborateur ne pouvait pas voir le relevé, et PostgreSQL refusait sa lecture au collaborateur, au compte désactivé et au visiteur.
- Les deux migrations ont été appliquées sur Supabase. Mamod a confirmé le succès de `-TraitementEtRecherche -SuiviEmail`. Les contrôles email étaient inclus dans le scénario de traitement. Ils ont vérifié l’état « À envoyer », le relevé vide de l’administrateur, son absence chez le collaborateur, l’accès public au seul dépôt courant et le refus d’une mauvaise clé. Le journal reste vide sur un dépôt neuf jusqu’à l’exécution du service d’envoi. La file, l’alerte et les reprises restent à raccorder et à vérifier avec le prestataire.

## Contrainte du prestataire

FR-3 et AD-5 exigent au plus trois tentatives automatiques sur 24 heures, reprises du prestataire comprises. Scaleway documente des reprises après un échec temporaire jusqu’à 72 heures. L’API permet de lire leur nombre et l’heure des dernières tentatives. La documentation d’envoi ne présente pas de réglage qui limite leur nombre à trois. Confirmer l’existence d’un réglage compatible ou qualifier une autre solution en UE avant d’activer l’envoi. [Reprises Scaleway](https://www.scaleway.com/en/docs/transactional-email/concepts/#soft-bounce) · [API d’envoi et de suivi](https://www.scaleway.com/en/developers/api/transactional-email/emails)

## Vérifications prévues

- Utiliser une boîte fictive pour comparer la référence à l’écran et dans le message. Vérifier que le message contient le support et reste limité aux informations nécessaires.
- Provoquer des refus temporaires et définitifs. Comparer les tentatives enregistrées par Nova Services à celles réalisées par le service d’envoi et vérifier l’alerte à l’échéance.
- Simuler une réponse d’envoi perdue. Vérifier que l’application attend un résultat confirmé avant tout nouvel envoi et que le traitement de la demande reste possible.
- Vérifier que l’administration affiche le suivi sans contenu du message ni secret et que le collaborateur ne peut pas le lire, y compris par accès direct. Réutiliser cet écran pour terminer la story 1.3.

## Ordre de reprise

1. Construire ensemble le suivi public du dépôt courant et le relevé administrateur, avec une boîte de recette et des résultats d’envoi contrôlés. Le droit de lire le résultat public se limite à la session de dépôt et la référence seule ne donne aucun accès.
2. Qualifier le réglage de reprise dans un projet de recette en UE. Le contrôle doit provoquer un refus temporaire et compter les tentatives réellement effectuées. Une absence de réglage compatible impose de qualifier un autre prestataire avant activation.
3. Vérifier la relance manuelle après les reprises automatiques. Tant que le contrôle prestataire est en attente, préparer en parallèle le relevé d’accès de la story 4.2. Les preuves locales seront complétées lorsque l’écran réservé à l’administrateur et l’environnement de mise en service seront disponibles.
