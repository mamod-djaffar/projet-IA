---
title: 'Lire le dépôt original et revenir à la liste'
type: 'feature'
created: '2026-12-09'
status: 'done'
route: 'oneshot'
context: ['_bmad-output/planning-artifacts/epics.md']
---

<frozen-after-approval reason="périmètre de la story 1.6">

## Intent

Le collaborateur et l’administrateur actifs ouvrent le dépôt original depuis sa référence ou son objet. La vue affiche les champs en lecture seule et la trace de création. Le retour conserve la vue et la page. La demande introuvable et l’échec de chargement sont distincts. La vérification d’accès précède toute lecture et la référence seule ne donne aucun droit.

</frozen-after-approval>

## Vérifications

- Le rendu vérifie les champs, les sauts de ligne, l’échappement des balises, la trace de création et l’adresse du retour.
- La migration a été appliquée uniquement dans une instance PostgreSQL jetable. Le dépôt public y fonctionne. Administrateur et collaborateur actifs lisent le détail et l’historique, une session absente ou un profil désactivé obtiennent zéro ligne.
- La compilation Next.js a réussi, y compris le prérendu de la liste et du détail. Supabase de recette doit recevoir la migration avant l’essai connecté du détail.
- Mamod a confirmé après migration la réussite de la recette connectée `-Detail`, avec six tests réussis et aucun échec. La story est validée.

## Dépendances

La lecture du détail fournit l’écran sur lequel les stories 1.7 et 1.8 ajouteront ensemble le traitement, l’historique des modifications et la reprise en cas de conflit. Le contrôle de refus de rôle de la story 1.3 utilisera la première page réellement réservée à l’administration.
