# Nova Services — Fiches du pilote et de la décision finale

Fiches prêtes à utiliser après décision d’ouverture. Les relevés renseignés sont réservés au référent et aux personnes habilitées. Dans le dossier de décision, utiliser des nombres et des références fictives pour les exercices.

## Préparation de l’ouverture 4.9

| À renseigner | Valeur ou preuve |
|---|---|
| Version et période | Durée validée de deux semaines après feu vert. À renseigner lors de l’ouverture : version, dates et heures de revue. |
| Équipe | Trois comptes nominatifs au départ, un administrateur et deux collaborateurs. À renseigner : référent, responsable technique et suppléants, responsable du traitement, contacts et horaires. |
| Périmètre | Scénario de charge validé de 20 connexions simultanées et 10 000 demandes conservées. Budget de travail de 15 à 25 € HT/mois. Les seuils restent ceux du PRD. À renseigner : canaux réellement suivis, traitement des appels et des emails, cadence observée. |
| Mesure de départ | Période, sollicitations, oublis, exclusions motivées et données manquantes |
| Preuves | Accès, capacités, réception des emails, retour de version, alerte, restauration, notice et données personnelles |
| Décision | Autorisation d’ouvrir, date, responsable et éventuelles conditions. Les écarts bloquants sont résolus avant ouverture. |

Pour l’essai de reprise d’une sollicitation, le référent répond depuis le canal choisi en orientant vers le formulaire ou retranscrit le cas avec les coordonnées requises. Il vérifie ensuite que la demande apparaît dans la liste avec sa référence. La même méthode de comptage doit s’appliquer aux canaux de la période de comparaison et du pilote.

Le 14 décembre 2026, Edge a vérifié la retranscription de deux sollicitations fictives, l’une par téléphone et l’autre par email. Le formulaire a affiché deux références distinctes. Un collaborateur s’est connecté, les a retrouvées par recherche et a vérifié l’objet, le nom, l’email et le téléphone dans chaque dépôt original. L’essai utilise un banc isolé, sans envoi et sans ouverture de pilote.

```powershell
node tests/recette/35-support-navigateur.mjs --reprise-pilote
```

La direction doit encore retenir la manière d’orienter ou de retranscrire les sollicitations réelles sur chaque canal. Le référent relève ensuite la situation de départ, avec ce même périmètre et les données manquantes indiquées.

## Revue quotidienne 5.1

Au début du pilote, chaque collaborateur exerce sur une demande fictive la connexion, la recherche et le suivi. Consigner la date, le résultat et l’éventuel besoin de formation. Pendant deux semaines, relever chaque jour les demandes Nouvelle et En cours, expliquer les actions décidées et noter les exclusions avec leur raison.

| Date | Canaux inclus | Sollicitations reçues | Demandes suivies | Oublis | Exclusions justifiées | Action et responsable |
|---|---|---:|---:|---:|---|---|
| À renseigner | À renseigner | | | | | |

Un oubli est une sollicitation reçue mais absente du suivi lors de la revue quotidienne, sans exclusion justifiée. Calculer le taux en divisant les oublis par le total des sollicitations reçues sur le périmètre. Si le total vaut zéro, laisser le taux indisponible. Lorsque la période de départ manque de données comparables, présenter le pilote comme première mesure.

Le calcul local prend un fichier JSON privé avec `avant` et `pilote`. Chaque période contient `début`, `fin` (dates incluses au format `AAAA-MM-JJ`), `canaux` et `revues`. Chaque revue contient `date`, `sollicitations`, `oublis` et `exclusions`. Les comptes couvrent l’ensemble des canaux déclarés. Enregistrer une revue à zéro quand elle a eu lieu et qu’il n’y a eu aucune sollicitation. Laisser une journée absente quand la mesure manque. Indiquer `"avant": null` si aucune mesure de départ n’est disponible. Garder les références et les motifs d’exclusion dans le relevé privé de revue, séparément des totaux.

```powershell
node scripts/exploitation/bilan-pilote.mjs "$env:TEMP\nova-pilote.json"
```

Le résultat fournit les totaux, le taux par période et l’écart en points si les deux périodes sont complètes et couvrent les mêmes canaux. Un pilote incomplet ou une période sans sollicitation ne produit pas d’écart. Copier les chiffres dans le bilan 5.2 avec leurs sources. Les tests utilisent uniquement des nombres fictifs.

## Bilan et décision 5.2

Consigner les résultats avec le même périmètre, la version suivie et la qualité des données. Relever les incidents, demandes retrouvées, réouvertures, abandons signalés, limites déclenchées et emails acceptés puis reçus. Pour chaque anomalie bloquante, joindre la correction et sa vérification. Pour chaque écart reporté, préciser l’impact, le responsable, la suite et l’accord explicite.

| Bilan | Avant pilote | Pendant le pilote | Interprétation et preuve |
|---|---:|---:|---|
| Sollicitations, oublis et taux d’oubli | | | |
| Dépôts retrouvés, réouvertures, abandons et limites | | | |
| Emails acceptés et reçus | | | |
| Incidents, rétablissement et écarts | | | |

La direction date sa décision de généraliser, de prolonger ou de corriger avant de poursuivre. Elle indique la raison, les suites, les responsables et les échéances.
