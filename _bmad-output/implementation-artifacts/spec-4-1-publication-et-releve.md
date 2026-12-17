---
title: 'Préparer la publication et le relevé de remise Nova Services'
type: 'chore'
created: '2026-12-17'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="Périmètre du travail local demandé par Mamod">

## Intent

Préparer la mise en service de Next.js avec les modèles Docker Compose et Nginx existants. Séparer la construction de l’image, son activation et le retour à l’image compatible précédente. Regrouper les preuves publiques de sécurité et de confidentialité pour la version publiée, avec les preuves locales déjà acquises.

Les étapes externes restent soumises à accord. Les essais locaux utilisent des données fictives ou des lectures. Les critères de mise en service et les huit statuts des stories restent ouverts jusqu’aux preuves requises.

</frozen-after-approval>

## Implementation Notes

- `scripts/exploitation/version-nova.bash` construit depuis un commit complet et prépare la version localement. L’activation vérifie le conteneur et les catégories, conserve l’état précédent si la validation échoue et préserve le reste de la configuration. Les données restent sur la même base.
- Le déroulement a été vérifié sur WSL par les six groupes de `tests/recette/41-version-nova.test.bash`, avec Docker et l’état du service simulés. Le code de lecture embarqué est également vérifié par Node sur WSL. La construction de l’image et le retour sur un vrai hôte restent à exercer.
- `tests/recette/4-releve-cible.mjs` réutilise le prévol public et le contrôle de notice. Les quatre tests du relevé ont réussi, dont le contrôle Edge sur un serveur fictif. Le commit dans le relevé est déclaré. Sa preuve est relevée séparément sur l’hôte.
- Le premier lancement local dans le bac à sable ne joignait pas Supabase. Les quatre connexions ont répondu conformes en lecture seule après autorisation réseau, puis Edge a validé sur l’application locale la notice, le contact et les deux avertissements. Le guide de mise en service détaille les prérequis et les fiches de recette listent les pièces du dossier de remise.
