---
title: 'Rejouer les protections locales avant le pilote'
type: 'chore'
created: '2026-12-10'
status: 'in-review'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="Poursuite autonome de la recette selon le PRD">

## Intent

**Problème** — La vraie référence TEM reste à suivre et le test des quotas exigeait un serveur PostgreSQL de recette séparé.

**Approche** — Exercer le suivi d’une confirmation déjà acceptée pendant un incident et après l’échéance automatique, sur une base en mémoire et avec des réponses prestataire fictives. Rejouer les assertions des quotas sur la même base de recette jetable. Les mesures réelles et les décisions de pilote restent ouvertes.

</frozen-after-approval>

## Implementation Notes

- La recette 2.2 vérifie trois lectures du même identifiant fictif, zéro appel d’envoi et une seule alerte d’échéance après la simulation de vingt-quatre heures. La référence reste dans l’état accepté et l’acheminement reste en cours.
- Le test existant des quotas conserve son mode PostgreSQL local et propose un mode jetable. La suite lancée avec ce mode donne 43 succès, aucun échec et deux essais toujours conditionnés à leur environnement.
- Les deux stories conservent leurs statuts. Les nouveaux scripts attendent la validation du lot.
