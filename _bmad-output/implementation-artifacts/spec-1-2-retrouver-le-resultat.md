---
title: 'Retrouver le résultat d’un envoi interrompu'
type: 'feature'
created: '2026-12-04'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: ['_bmad-output/planning-artifacts/epics.md']
---

<frozen-after-approval reason="périmètre de la story 1.2">

## Intent

Un résultat incertain doit permettre de récupérer la confirmation du même envoi depuis le formulaire courant. Si le serveur confirme l’échec, la saisie reste modifiable et aucune référence n’est affichée. Une catégorie devenue inactive conduit à choisir parmi les catégories actives actualisées en conservant les autres champs. Après confirmation, un autre dépôt volontaire démarre avec un formulaire vierge et obtient sa propre référence, même si les informations sont identiques.

Les quatre critères de la story 1.2, FR-1, FR-2, E01, E02 et AD-3 servent de référence. L’avertissement de départ et tous les critères de la story 1.1 continuent de s’appliquer. La clé de reprise reste en mémoire du formulaire courant. La validation de Mamod précède le commit et l’envoi à GitHub.

</frozen-after-approval>

## Implementation Notes

- Le formulaire réutilise la clé et la saisie envoyée après une réponse perdue. Un échec SQL confirmé garde le formulaire modifiable. Si une tentative antérieure reste incertaine, un nouvel échec ne permet pas de conclure sur cette première tentative.
- La liste de catégories actives se recharge dans le formulaire et les autres champs restent en place. Une action permet de relancer l’actualisation si elle échoue. Le bouton de confirmation ouvre un formulaire vierge pour un autre dépôt volontaire.
- La transaction et la structure PostgreSQL de la story 1.1 servent aux deux parcours. Le test de reprise automatisé utilise une base locale isolée.

## Review Triage Log

- Actualisation impossible. Défaut corrigé. Message visible et nouvelle actualisation vérifiés dans Edge.
- Quota de test non nettoyé. Défaut corrigé. Le test retire ses compteurs dans la base dédiée.
- Première réponse perdue après l’écriture. Vérifié dans Edge avec un seul dépôt en base et réaffichage de la référence d’origine au réessai.
- Rejet SQL confirmé. Vérifié dans Edge avec une erreur simulée dans la file de confirmation, aucune demande écrite, saisie modifiable et dépôt corrigé accepté.
- Nouveau dépôt depuis la confirmation. Vérifié dans Edge avec formulaire vierge, saisie identique et nouvelle référence.

## Verification

- Sept tests automatisés réussis avec PostgreSQL local isolé. Double envoi simultané, même référence après désactivation, refus de modification sous la même clé, rejet des données obligatoires invalides et écritures liées vérifiés.
- Régression 1.1 vérifiée dans Edge à 360 et 1 280 px. Six champs, notice et support, erreurs complètes sans troncature, avertissement de départ, confirmation sélectionnable et email en attente.
- Le 4 décembre 2026, Mamod a validé la story après avoir vérifié à l’écran le dépôt, la remise à zéro du formulaire, la nouvelle référence et le réessai après une coupure de connexion et le rétablissement du réseau. Pour les autres critères, la validation s’appuie sur les essais automatisés, dont la reprise sans doublon après une réponse perdue après l’enregistrement dans Edge.
