---
title: 'Préparer la couverture de sauvegarde et la surveillance Nova'
type: 'feature'
created: '2026-12-16'
status: 'done'
route: 'oneshot'
---

<frozen-after-approval reason="Périmètre du challenge déjà validé">

## Intent

Vérifier le périmètre Nova et Auth avant l’export quotidien. Empêcher la publication d’un reçu lorsque des tables obligatoires sont absentes ou que leur lecture est refusée ou filtrée. Préparer l’appel périodique de la sonde Nova en réutilisant Healthchecks comme unique chaîne externe d’alerte.

</frozen-after-approval>

## Implementation Notes

- Le précontrôle vérifie les tables Nova et Auth après migrations. Le script de sauvegarde s’arrête avant tout dépôt si la couverture est incomplète. Le banc WSL vérifie que le reçu précédent reste disponible et que l’échec est signalé.
- Le minuteur Nova est prévu toutes les cinq minutes. Le service exige la sonde et le relais configurés. Healthchecks reste externe au VPS et détecte aussi les signaux manquants.
- Vérifications ciblées : douze tests Node, banc simulé de sauvegarde WSL, validation du minuteur et précontrôle avec le vrai client psql suivi d’une restauration entre deux instances PostgreSQL 18 jetables. Une suppression, un compte désactivé et une réduction de droits ont été réappliqués. Aucun envoi incertain n’a été réservé. Aucune intervention sur Supabase, Scaleway ou Healthchecks. Les stories restent en cours.
- Le banc des alertes utilise désormais le parcours guidé pour les trois phases même en simulation. Rejeu réussi avec la vraie route HTTP Nova sur base fictive : état sain, échec définitif, rétablissement. Les trois signaux sont interceptés par le relais simulé, sans signal externe ni email.
- Le guide compare les méthodes officielles Supabase et contient le ticket sur les droits du schéma Auth. La méthode et le profil d’export restent à confirmer par le support.
