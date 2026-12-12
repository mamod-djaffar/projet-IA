---
title: '4.5 – Rejouer la charge et les parcours sur une base fictive'
type: 'chore'
created: '2026-12-10'
status: 'in-review'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="Intention validée dans la story 4.5">

## Intent

**Problème** — Les mesures SQL locales existent mais le banc de recette et les preuves de vingt dépôts et dix traitements restent à rendre reproductibles.

**Approche** — Rejouer les fonctions de dépôt et de traitement sur une base créée de zéro en mémoire. Mesurer séparément les quatre opérations, retrouver vingt dépôts, vérifier le renvoi de la même commande, traiter dix demandes avec réouverture et conflit, puis contrôler la persistance du dépôt avec l’envoi indisponible. Garder les mesures jusqu’à l’écran et la réception des emails comme vérifications distinctes sur l’environnement hébergé.

</frozen-after-approval>

## Implementation Notes

- Le banc réutilise les fonctions de dépôt et de traitement de l’application et passe par les rôles PostgreSQL de recette. Il crée sa propre base isolée en mémoire.
- Cent appels de chaque type ont réussi. Vingt dépôts ont été relus, une reprise a rendu la même référence et dix traitements ont vérifié conflit et réouverture. Les confirmations sont restées dans la file sans appel au prestataire.
- Le relevé du banc distingue ces preuves locales des mesures d’écran et de réception encore attendues sur l’environnement cible.
- L’option `--ecran` du banc 3.5/4.5 ajoute les mesures jusqu’au contenu visible. Son premier relevé sur un poste unique a mis en évidence des expirations de connexion à la base et des écarts aux objectifs d’affichage. La réception des dix confirmations a été validée séparément sur Yahoo. [Relevé de charge et conditions de mesure](tests/4-exploitation-et-ouverture.md)
- L’option `--ecran-temoin --liste` isole la liste et ventile les cinq passages concurrents. Le 12 décembre, 20 dépassements au premier passage et aucun au cours des quatre suivants. [Diagnostic ciblé](tests/4-exploitation-et-ouverture.md)
