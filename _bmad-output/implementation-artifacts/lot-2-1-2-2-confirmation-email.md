# Préparation du lot 2.1 et 2.2

Construire ensemble la confirmation et son suivi administrateur permet de vérifier que la référence, l’état d’envoi et le relevé des tentatives correspondent au même dépôt. La relance manuelle de la story 2.3 viendra après la vérification des reprises automatiques.

## Construit le 10 décembre

- **2.1, en cours.** La page de confirmation actualise l’état avec la référence et la clé aléatoire du dépôt courant. La clé reste en mémoire et transite dans le corps d’une demande de lecture. Les essais locaux dans Edge ont vérifié l’état à envoyer, l’acceptation, l’échec et la conservation de la référence. Une référence seule ou accompagnée d’une mauvaise clé ne donne aucun résultat.
- **2.2, en cours.** Le détail administrateur affiche l’état et le relevé séparément du traitement. Le serveur et PostgreSQL contrôlent le rôle actif. Le relevé distingue l’acceptation, le résultat d’acheminement et la réception non vérifiée. Une tentative fictive incertaine a été affichée pour l’administrateur dans Edge. Le collaborateur ne pouvait pas voir le relevé, et PostgreSQL refusait sa lecture au collaborateur, au compte désactivé et au visiteur.
- Les deux migrations ont été appliquées sur Supabase. Mamod a confirmé le succès de `-TraitementEtRecherche -SuiviEmail`. Les contrôles email étaient inclus dans le scénario de traitement. Ils ont vérifié l’état « À envoyer », le relevé vide de l’administrateur, son absence chez le collaborateur, l’accès public au seul dépôt courant et le refus d’une mauvaise clé. Le journal reste vide sur un dépôt neuf jusqu’à l’exécution du service d’envoi. La file, l’alerte et les reprises restent à raccorder et à vérifier avec le prestataire.

## Déclenchements et reprises après la révision du 10 décembre

FR-3 et AD-5 plafonnent à trois les déclenchements automatiques de Nova Services dans les 24 heures. Les reprises du prestataire sont suivies séparément. Scaleway TEM Paris reste le choix proposé. L’activation exige la vérification RGPD et les essais avec un domaine et une boîte fictive. [Reprises Scaleway](https://www.scaleway.com/en/docs/transactional-email/concepts/#soft-bounce) · [API d’envoi et de suivi](https://www.scaleway.com/en/developers/api/transactional-email/emails)

## Suite de construction après la recette connectée

- La migration `20261210011500_confirmation_worker.sql` crée un rôle dédié, les réservations, les délais de reprise et les alertes persistantes. La file réserve une seule tentative ouverte par dépôt. Une tentative interrompue passe à « Résultat incertain » après cinq minutes. Elle ne repart qu’après confirmation de son échec.
- La file peut attendre cinq minutes après le premier échec temporaire confirmé, puis une heure après le deuxième. Ces délais laissent une marge avant la fin des 24 heures. Si la prochaine reprise dépasserait l’échéance, le traitement automatique s’arrête et enregistre une alerte.
- Le message de confirmation utilise la référence, le nom Nova Services et le contact de support. Le test automatisé simule l’acceptation, la perte de réponse et l’expiration, avec le même service qui sera appelé par la tâche planifiée.
- Sur une base PostgreSQL jetable, la migration a été appliquée avec les migrations précédentes. Les contrôles ont vérifié le plafond, les délais, la répétition d’un résultat sans nouvelle tentative, la panne après réservation, la résolution d’un état incertain par une confirmation tardive, l’alerte unique et l’accès limité aux opérations du rôle.
- L’adaptateur appelle Scaleway une seule fois par réservation et vérifie ensuite le résultat déclaré avec l’identifiant prestataire. Après une réponse perdue, il rapproche les résultats avec le destinataire, la référence et une fenêtre horaire. Une liste incomplète ou plusieurs résultats plausibles laissent l’envoi en attente. L’identifiant d’un envoi déjà associé est écarté.
- Le relevé affiche les deux compteurs et les alertes internes. Le point d’appel de la tâche est protégé par secret et désactivé par défaut. Le mode recette limite la file à une adresse choisie. La configuration de la tâche planifiée et le raccordement des alertes au canal du responsable technique restent nécessaires avant mise en service.
- La [procédure Scaleway TEM](recette-scaleway-tem.md) rassemble la revue documentaire et les opérations à réaliser ensemble. Le lanceur confirme les droits du compte dédié et limite la tâche à la référence de son dépôt fictif. La séquence a réussi sur des réponses simulées et la restriction à une référence a été vérifiée sur base jetable.

## Vérifications prévues

Mamod a confirmé la réussite du premier dépôt de recette et l’acceptation d’un email par Scaleway TEM. Dans son relevé, le prestataire l’affiche encore en `Processing` avec zéro tentative d’acheminement. La réception en boîte reste à confirmer pour cette même référence.

À la suite de l’incident API et SMTP signalé par Mamod, une recette locale a rejoué le cas sur une autre référence, fictive. Le service a reçu un état d’acheminement en cours avec zéro tentative, une réponse HTTP 503 puis le même état après expiration de la fenêtre des 24 heures. Le contrôle a compté trois lectures, zéro déclenchement d’envoi et une alerte interne unique. La référence fictive a conservé son état accepté. Le message réel reste à rapprocher dans le relevé du prestataire.

```powershell
$env:NOVA_RECETTE_PGLITE_MODULES = Join-Path $env:TEMP 'nova-recette-1314-sql/node_modules'
node tests/recette/22-incident-tem.mjs
```

- Utiliser une boîte fictive pour comparer la référence à l’écran et dans le message. Vérifier que le message contient le support et reste limité aux informations nécessaires.
- Provoquer des refus temporaires et définitifs. Comparer les tentatives enregistrées par Nova Services à celles réalisées par le service d’envoi et vérifier l’alerte à l’échéance.
- Simuler une réponse d’envoi perdue. Vérifier que l’application attend un résultat confirmé avant tout nouvel envoi et que le traitement de la demande reste possible.
- Vérifier que l’administration affiche le suivi sans contenu du message ni secret et que le collaborateur ne peut pas le lire, y compris par accès direct. Réutiliser cet écran pour terminer la story 1.3.

## Ordre de reprise

1. Construire ensemble le suivi public du dépôt courant et le relevé administrateur, avec une boîte de recette et des résultats d’envoi contrôlés. Le droit de lire le résultat public se limite à la session de dépôt et la référence seule ne donne aucun accès.
2. Qualifier le prestataire et la configuration DNS sur le projet de recette. Vérifier la réception, comparer les déclenchements de Nova Services aux reprises déclarées et contrôler l’alerte et le blocage pendant une reprise.
3. Vérifier la relance manuelle après les reprises automatiques. Tant que le contrôle prestataire est en attente, préparer en parallèle le relevé d’accès de la story 4.2. Les preuves locales seront complétées lorsque l’écran réservé à l’administrateur et l’environnement de mise en service seront disponibles.
