---
title: 'Qualifier Scaleway Instances comme cible alternative'
type: 'chore'
created: '2026-12-16'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="Périmètre du travail local demandé par Mamod">

## Intent

L’offre OVHcloud Madrid reste sans confirmation pour Docker. Vérifier une offre sans engagement de Scaleway qui permet de conserver la configuration de publication préparée, et documenter ses paramètres et son coût complet.

La consultation du catalogue et la préparation locale sont autorisées. Le choix final de la cible, l’achat et la publication relèvent d’accords distincts. Supabase continue de fournir PostgreSQL et l’authentification.

</frozen-after-approval>

## Implementation Notes

- L’API publique indique DEV1-M disponible dans les deux premières zones de Paris. Elle confirme le processeur x64, la mémoire et le plafond du volume local dans la première zone. Le catalogue d’images confirme Ubuntu 24.04 x64 sur DEV1-M avec volume local et Block Storage.
- Le guide de préparation contient le chiffrage sur 730 heures, avec l’augmentation du 1er janvier, les choix console et les réglages réseau à appliquer après accord. Les modèles existants conviennent. Le contrôle final consiste à comparer les composants, les tarifs officiels, les paramètres documentés et les fichiers de publication.
- Le dossier de recette et le suivi BMAD présentent Scaleway comme proposition. La story 4.1 reste en cours jusqu’à la preuve de publication et de retour sur la cible autorisée.
