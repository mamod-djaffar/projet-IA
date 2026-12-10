---
title: '4.4 – Parcourir Nova Services au clavier et sur téléphone'
type: 'bugfix'
created: '2026-12-10'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="Intention validée dans la story 4.4">

## Intent

**Problème** — Plusieurs actions de navigation et de lecture sont plus petites que les 44 px prévus. La vérification de la lisibilité et des actions au clavier doit couvrir les accès et les liens de compte.

**Approche** — Corriger les écarts de présentation et vérifier de nouveau dépôt, détail, liste, administration et accès. Les essais de liens utilisent une session fictive. La séance est locale, sans appel au service d’envoi ni modification de la base de recette.

</frozen-after-approval>

## Implementation Notes

- Les styles partagés donnent une cible de 44 px aux liens des actions concernées. Les actions et la pagination peuvent revenir à la ligne sur une petite largeur.
- Le lanceur de recette comprend une option dédiée. Edge a passé les trois configurations sur une base fictive, y compris le zoom de page à 200 %. Le dispositif simule le service de compte lorsqu’un essai exige un lien.
- La suite existante donne 42 succès et trois cas non exécutés faute de leur environnement dédié. Mamod a validé à l’écran le zoom 200 %, le clavier, la visibilité du focus, la lisibilité et la taille des actions, ainsi que le retour du focus après Annuler.
