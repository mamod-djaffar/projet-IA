# Story 4.2 — Vérifier les accès autorisés et interdits

Première partie de la recette, menée sur des demandes fictives. Les vérifications de mise en service restent à compléter.

Le 10 décembre, les six scénarios de connexion, liste, détail et traitement ont réussi dans Edge sur une base jetable, avec un service d’authentification simulé. Le contrôle distinct de PostgreSQL a réussi pour les quatre profils.

| Accès | Vérification automatisée |
|---|---|
| Visiteur | Le navigateur renvoie à la connexion et PostgreSQL ne fournit aucune demande. |
| Collaborateur et administrateur actifs | Les deux profils lisent la même liste. La recette de traitement vérifie les mises à jour et l’historique sur une demande fictive. |
| Compte désactivé | Le navigateur affiche le refus sans liste. PostgreSQL ne fournit aucune demande. |
| Compte de l’application | La recette PostgreSQL en lecture seule vérifie que le rôle interne n’a aucun droit d’écriture directe sur les demandes et les événements. La modification prévue passe par l’opération de traitement. |

Un essai local distinct a désactivé le collaborateur fictif alors que sa session et le détail étaient ouverts. L’écran de refus est apparu à l’enregistrement puis à la réouverture directe du détail. Le statut, la version et le nombre d’événements en base sont restés identiques.

Le lot d’administration a ajouté la recette en lecture seule `-Administration`. Elle passe dans Edge sur base jetable pour l’accès direct aux deux pages réservées, le refus du collaborateur, le retour aux demandes et les accès de l’administrateur. Une recette locale distincte a vérifié qu’un retrait du rôle ferme les paramètres lors de l’actualisation d’une session existante. Une réactivation exige une nouvelle connexion.

Mamod a confirmé la réussite des deux tests du lanceur `-Administration` contre Supabase. Il reste à vérifier l’absence d’accès public aux services privés sur l’hébergement retenu selon AD-7.
