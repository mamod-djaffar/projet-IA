---
title: '4.6 et 4.7 – Préparer la surveillance et la sauvegarde'
type: 'feature'
created: '2026-12-10'
status: 'in-review'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="Cadre d’exploitation validé par Mamod">

## Intent

**Problème** — Les exercices locaux d’incident et de restauration existent. L’exploitation a besoin d’une consultation de l’état de la file et d’une preuve contrôlable de sauvegarde.

**Approche** — Préparer une sonde protégée en lecture agrégée, puis un export chiffré qui atteste la sauvegarde après vérification du stockage. Exercer les refus, les retards, l’incertitude et les échecs de sauvegarde sur une base et un stockage simulés. Préparer les commandes de restauration isolée. Les accès réels, la remise d’alerte et l’installation restent soumis aux décisions d’exploitation et à l’accord avant déploiement.

</frozen-after-approval>

## Implementation Notes

- Finition 4.6–4.7. Un échec de la tentative la plus récente doit remonter immédiatement à la sonde, même si le dernier point récupérable date de moins de 24 h. Le script écrit un signal local séparé et préserve le reçu. Un nouvel export vérifié rétablit l’état normal. Les essais couvrent cet enchaînement. Aucun changement SQL ni action sur une file réelle.
- La migration donne à un rôle de lecture séparé une seule fonction d’état de la file. Elle ne modifie aucune demande et ne confère pas d’accès à la file brute.
- La route de sonde exige un secret dédié et n’appelle aucun service email. Elle indique l’état de la file et l’âge du point sauvegardé.
- Le script chiffre à la sortie des exports, dépose l’archive, vérifie la taille et la protection avant de remplacer le reçu local. Un échec conserve la preuve précédente.
- Les exercices locaux ne prouvent ni l’acheminement d’alertes aux responsables ni la capacité de restaurer un point réellement hébergé.
