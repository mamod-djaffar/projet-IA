---
title: 'Utiliser par défaut la recette de performance du challenge'
type: 'bugfix'
created: '2026-12-16'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="Réalignement approuvé par Mamod">

## Intent

Lancer par défaut le petit échantillon de remise dans le banc de lectures de la story 4.5. Garder l’ancien scénario de capacité disponible sur demande explicite et conserver les mesures et les contrôles d’accès de chaque scénario.

</frozen-after-approval>

## Implementation Notes

- Le banc navigateur mesure deux sessions par défaut. `--challenge` reste accepté et `--capacite` sélectionne explicitement vingt sessions. Une option inconnue échoue avant la lecture des sessions.
- Le guide de recette documente la petite mesure et l’exercice de capacité distinct. La story 4.5 reste ouverte pour les mesures et la confirmation ciblée sur la version publiée.
- Les tests ciblés couvrent les deux tailles d’échantillon, les refus de session, les décomptes de mesure et les contrôles de recette voisins. Vérifications locales uniquement.
