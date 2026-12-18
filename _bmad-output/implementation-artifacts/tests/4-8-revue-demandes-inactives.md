# Revue mensuelle des demandes ouvertes

Le référent Nova Services examine les demandes encore ouvertes et sans changement depuis au moins 90 jours. Un responsable habilité peut exécuter ce relevé depuis la console privée et transmettre uniquement les références nécessaires à la revue. Les noms, coordonnées, descriptions et commentaires ne figurent pas dans le résultat.

```sql
BEGIN READ ONLY;

SELECT r.reference, r.status, activity.last_changed_at
FROM nova.requests AS r
CROSS JOIN LATERAL (
  SELECT greatest(r.created_at, max(e.created_at)) AS last_changed_at
  FROM nova.request_events AS e
  WHERE e.request_reference = r.reference
) AS activity
WHERE r.status IN ('Nouvelle', 'En cours')
  AND activity.last_changed_at <= current_timestamp - interval '90 days'
ORDER BY activity.last_changed_at, r.reference;

ROLLBACK;
```

Le référent consigne pour chaque référence l’action retenue et sa date. Il poursuit la demande, actualise son statut si le travail le justifie ou saisit le responsable du traitement pour une intervention sur les données. Le relevé n’applique aucune décision aux demandes.

La notice définitive, les durées, leurs exceptions et les personnes habilitées restent à approuver avant toute intervention sur de vraies données. Une demande d’accès, de rectification ou de suppression suit la vérification d’identité et l’autorisation prévues par le PRD.

La requête a été vérifiée sur six demandes fictives dans une base jetable. Le seuil inclusif de 90 jours, le retrait des demandes traitées et l’utilisation de la dernière intervention ont donné les trois références attendues. Les six demandes sont restées présentes.

## Exercice fictif des droits

L’exercice utilise la même base en mémoire que les recettes de charge et de restauration. Il vérifie qu’une référence seule ne permet pas de lire le dépôt et qu’un rôle métier ne peut pas modifier directement ses coordonnées. Le contrôle d’identité et l’accord du responsable sont représentés par une autorisation fictive propre au cas testé.

Après autorisation simulée, l’exercice masque un contenu fictif sensible, corrige un téléphone, vérifie la copie et supprime un autre dossier arrivé à l’échéance fictive. Pour cet essai seulement, l’échéance reprend le scénario provisoire du PRD de douze mois après le dernier passage à Traitée. La trace conserve l’opération, la référence, l’heure et le résultat. Elle ne contient pas le contenu masqué, les coordonnées, le jeton du dépôt ni la preuve d’identité fictive.

Le 11 décembre, deux dossiers fictifs supplémentaires ont vérifié le calcul. Un dossier rouvert reste hors de la liste à purger même lorsque son ancien traitement date de plus de douze mois. Un dossier traité à nouveau repart de sa date de clôture récente. Ces deux dossiers ont été conservés à la fin de l’exercice.

```powershell
$env:NOVA_RECETTE_PGLITE_MODULES = Join-Path $env:TEMP 'nova-recette-1314-sql/node_modules'
node tests/recette/48-exercice-droits.mjs
```

Le 10 décembre 2026, les refus et les interventions fictives ont réussi. Les confirmations sont restées sans tentative d’envoi. Dans Edge, la consigne est visible sur le formulaire public et associée au champ de commentaire d’intervention. La [restauration fictive](4-exploitation-et-ouverture.md) couvre la réapplication d’une suppression après restauration. La procédure réelle devra être exercée avec le responsable désigné et avec les modalités validées, y compris celles du prestataire.

Mamod a validé la préparation de la notice sous forme courte et détaillée. Le [brouillon complet](../notice-donnees-brouillon.md) attend les renseignements, justificatifs et la validation du responsable du traitement.

Le 17 décembre, Edge a vérifié la notice pédagogique, les consignes de saisie fictive et l’avertissement, l’ouverture du volet détaillé et la correspondance avec le contact validé sur `https://185.248.33.194`. Avec l’exercice fictif des droits et la preuve de réapplication d’une suppression sur le banc restauré, les critères du challenge sont couverts. Le brouillon de notice réelle reste réservé à une exploitation autorisée. [Relevé de la cible](4-cible-recette-groupee.md)
