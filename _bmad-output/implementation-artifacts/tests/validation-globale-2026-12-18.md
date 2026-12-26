# Nova Services — Validation fonctionnelle du 18 décembre 2026

Version publiée de référence `d11b085f9e2bf07dcbfe95ec014d4b7fb4c8ee3e`. La recette actuelle porte sur l’arbre de travail local et des données fictives. Les preuves datées de la cible ont été réutilisées. Les canaux email applicatifs n’ont pas été activés.

La [contre-vérification du point 01 de l’audit](audit-securite-2026-12-18.md#suivi-de-la-correction-01--nextjs) consigne les résultats de la mise à jour locale de Next.js à part de cette campagne de référence.

## Périmètre et méthode

Le cahier des charges pédagogique, le PRD, EXPERIENCE, DESIGN, l’architecture et les critères des cinq epics définissent le périmètre. Les tests de parcours métier ont commencé par le dépôt, la validation de la demande puis les accès et le traitement. Les suites de règles et de rendu complètent ce parcours. Les tests unitaires isolent un comportement. Les tests d’intégration exercent notamment des routes, services ou migrations. Les scénarios Edge d’un bout à l’autre passent par l’application locale et sa base fictive. Pour certains scénarios, le navigateur reste réel et les réponses Auth ou les erreurs réseau sont simulées.

Les preuves opérationnelles existantes restent associées à la version et à la date du relevé. L’activation des timers, l’exercice d’alerte, le dépôt et la restauration n’ont subi aucune modification distante lors de cette campagne. [Critères](../../planning-artifacts/epics.md) · [Dossier de remise](5-fiches-pilote.md) · [QA du 16 décembre](test-summary.md)

## Matrice des 27 stories

Les nombres dans R/É/I désignent les réussites, échecs et scénarios ignorés des contrôles directement associés à chaque story. Une réussite après rejeu apparaît avec l’ignoré ou l’échec initial. Les preuves partagées sont signalées dans la colonne de couverture. Les nombres du tableau ne s’additionnent pas au bilan du lanceur. « Dossier » signifie que le critère est vérifié sur pièce plutôt que par une assertion logicielle. La couverture est exprimée sur l’ensemble des clauses du critère, avec preuves automatiques et complémentaires.

| Story | Critères et couverture | R/É/I | Tests et preuves complémentaires | Validation |
|---|---|---:|---|---|
| 1.1 — Déposer une demande sans compte | 4/4. C1 formulaire et catégories, C2 champs, C3 écriture conjointe, C4 avertissement. | 5/0/0 | `public-api` (3), intégration dépôt partagée avec 1.2 et Edge C4. Dépôt fictif et contrôle en base déjà consignés. | Conforme |
| 1.2 — Retrouver le résultat d’un envoi interrompu | 4/4. C1 répétition, C2 erreur et reprise, C3 catégorie retirée, C4 nouvelle référence. | 2/0/1 | `deposit` ignoré sans base puis réussi sur l’application et la base jetables. Edge C2 et coupure manuelle antérieure. | Conforme |
| 1.3 — Entrer dans l’espace interne et en sortir | 4/4. C1 accès actif sans inscription, C2 erreur générique, C3 déconnexion, C4 expiration et refus. | 16/0/1 | `internal` (10) et `supabase` (6). Edge isolé, preuve du premier compte et recette connectée antérieure. Le banc connecté 1314 reste ignoré cette fois. | Conforme sur preuves combinées |
| 1.4 — Parcourir les demandes à traiter | 4/4. C1 affichage et persistance, C2 pages, C3 vue active, C4 états et présentation mobile. | 4/0/1 | `internal-ui` (3), lecture paginée `internal` (1). Recette 26 demandes, redémarrage antérieur et preuve mobile 4.4. | Conforme sur preuves combinées |
| 1.5 — Rechercher et filtrer les demandes | 4/4. C1 recherche, C2 critères et dates, C3 retour et pagination, C4 vide et remise à zéro. | 2/0/1 | Recherche et période dans `internal` (2). Rendu partagé avec 1.4. Edge isolé et filtres combinés déjà exercés en navigateur connecté. | Conforme sur preuves combinées |
| 1.6 — Lire le dépôt original et revenir à la liste | 3/3. C1 contenu et retour, C2 lecture seule et création, C3 absent ou interdit. | 3/0/1 | Détail `internal-ui` (2) et autorisation avant lecture `internal` (1). Détail vérifié manuellement sur la cible. | Conforme sur preuves combinées |
| 1.7 — Changer le statut et voir son historique | 4/4. C1 transitions, C2 commentaire, C3 atomicité et historique, C4 réouverture et refus. | 3/0/1 | `treatment` (3). Parcours Edge 5.1 et preuves SQL et navigateur de traitement et réouverture antérieures. | Conforme sur preuves combinées |
| 1.8 — Garder ma saisie si quelqu’un a déjà modifié la demande | 3/3. C1 conflit, C2 brouillon, C3 erreur sans changement partiel. | 1/0/1 | Test d’action `treatment` partagé. Recette de concurrence et échec simulé dans le [dossier 1.7–1.8](../spec-1-7-1-8-traitement-et-conflit.md). | Conforme sur preuves combinées |
| 2.1 — Connaître l’état de mon email de confirmation | 4/4. C1 écran, C2 contenu réel, C3 échec sans perte, C4 acceptation et accès privé. | 2/0/0 | `confirmation` (2), contrôle de contenu et réception Yahoo. Travailleur et panne partagés avec 2.2. | Conforme |
| 2.2 — Suivre les tentatives automatiques | 4/4. C1 droits, C2 plafond et alerte, C3 incertitude, C4 horodatages. | 12/0/0 | UI (2), travailleur (2), Scaleway simulé (4), tâche planifiée (3) et annulation (1). Preuves réelles de rapprochement et alerte Proton/Yahoo. | Conforme |
| 2.3 — Relancer la confirmation à l’adresse initiale | 4/4. C1 confirmation, C2 résultat, C3 unicité, C4 droits. | 1/0/1 | Rendu de relance et des états partagé avec 2.2. Recette réelle avec annulation, deux onglets, un envoi reçu et compteur inchangé. | Conforme sur preuves combinées |
| 3.1 — Inviter une personne et voir son activation | 4/4. C1 rôle et attente, C2 adresse existante, C3 activation, C4 lien refusé et mot de passe privé. | 1/0/1 | Invitation refusée dans `account-links`. Recettes de réception, activation, renvoi et refus du doublon sans nouvel email. | Conforme sur preuves combinées |
| 3.2 — Retrouver l’accès à mon compte | 3/3. C1 neutralité, C2 lien et nouveau mot de passe, C3 lien expiré ou réutilisé. | 2/0/0 | Session de lien et réponse publique dans `account-links`. Récupération réelle, invalidation de session et trois réceptions Orange consignées. | Conforme |
| 3.3 — Retirer ou rendre les accès d’un collègue | 4/4. C1 confirmation, C2 refus et reprise d’accès, C3 ancien historique, C4 dernier administrateur. | 2/0/1 | Contrôles de compte et de transaction partagés avec 1.3. Edge isolé pour le retrait, recette d’administration et preuve SQL antérieures. | Conforme sur preuves combinées |
| 3.4 — Tenir les catégories à jour | 4/4. C1 catalogue, C2 retrait, C3 conflits, C4 journal et réglages permis. | 2/0/1 | Catalogue `public-api` et dépôt rejoué partagés. Recette d’administration pour renommage, réactivation, doublon et dernière catégorie. | Conforme sur preuves combinées |
| 3.5 — Mettre à jour le contact de support | 3/3. C1 édition, C2 propagation, C3 droits et séparation. | 2/0/0 | Banc SQL et navigateur. Contact du message réel reçu confirmé dans Yahoo. | Conforme |
| 4.1 — Vérifier une publication et savoir revenir en arrière | 3/3. C1 relevé, C2 parcours, C3 retour conservant la demande. | 13/2/0 | Trois bancs Bash (4, 3 et 6 vérifications). Deux échecs d’environnement Windows, rejoués avec succès sous WSL. Version, publication et retour réels au dossier. | Conforme |
| 4.2 — Vérifier les accès autorisés et interdits | 3/3. C1 profils, C2 accès directs ou retirés, C3 HTTPS et isolation. | 7/0/1 | Prévol (3), vérification des connexions (2), TLS du pool (1), droits PostgreSQL (1). Preuves HTTPS, proxy et rôles sur cible. | Conforme |
| 4.3 — Tester les limites de dépôt et de connexion | 3/3. C1 seuil et délai, C2 réseau et compte, C3 validation et unicité. | 2/0/1 | `limits-db` rejoué et compteur de connexion du test `internal`. Refus à l’écran et référence conservée dans Edge isolé. | Conforme |
| 4.4 — Parcourir le site au clavier et sur téléphone | 4/4. C1 largeurs et zoom, C2 clavier, C3 erreurs, C4 contrastes et ordre. | 0/0/1 | Contrôles Edge et vérifications à 200 % déjà validés par Mamod. Le mode connecté d’accessibilité dépend des prérequis 1314. | Conforme sur preuves antérieures |
| 4.5 — Vérifier les délais et le parcours complet sur des demandes fictives | 4/4. C1 mesures, C2 écarts, C3 échantillon et traitements, C4 email. | 13/0/0 | Tests des mesures (5), du dépôt (2) et des délais email (6). Échantillon, 30 lectures et onze réceptions déjà documentés. | Conforme |
| 4.6 — Recevoir une alerte et orienter une personne en cas de panne | 4/4. C1 traces, C2 alerte et reprise, C3 support, C4 compte rendu. | 15/0/0 | Relais (11), diagnostic (1), opérations (2), sonde SQL (1). Exercice réel et dernier état nominal au dossier. | Conforme |
| 4.7 — Restaurer une sauvegarde sans rouvrir d’anciens accès | C1–C4 couverts. C1 sauvegarde et cadence, C2 écrans isolés, C3 droits et suppressions, C4 délais. | 11/1/0 | Stockage (3), export (1), version exacte (4), sauvegarde simulée et chiffrement réel (2), restauration PostgreSQL native (1). L’échec Windows a été rejoué sous WSL. Six sauvegardes permanentes du 19 au 24 décembre et rapprochement du reçu du 24 avec la version Scaleway. | Conforme au périmètre pédagogique. Réserve de cadence levée le 24 décembre. |
| 4.8 — Informer les demandeurs et exercer leurs droits | 4/4. C1 notice, C2 identité, C3 échéances, C4 masquage et restauration. | 7/0/0 | Notice (2), bilan de cible (4), exercice des droits (1). Contrôles Edge, notice publiée et liens avec la restauration. | Conforme |
| 4.9 — Décider si le challenge peut être livré | 2/2. C1 preuves, C2 responsable, périmètre, contact et décision datée. | 0/0/0 | Dossier et décision de Mamod Djaffar du 18 décembre 2026 contrôlés sur pièce. | Conforme |
| 5.1 — Exercer le suivi avec des comptes fictifs | 2/2. C1 exercice, C2 guide. | 1/0/0 | Exercice Edge et guide utilisateur. | Conforme |
| 5.2 — Préparer le bilan de recette | 2/2. C1 bilan et sources, C2 écarts et corrections. | 4/0/0 | `bilan-pilote` (4) et vérification sur pièce du dossier. | Conforme |

## Résultats de la campagne

| Exécution | Réussis | Échoués | Ignorés |
|---|---:|---:|---:|
| Suite standard `npm test` | 76 | 0 | 3 |
| Tests Node dans `tests/recette`, passage Windows | 26 | 1 | 1 |
| Rejeu exact des trois scénarios initialement ignorés, sur base jetable | 3 | 0 | 0 |
| Trois bancs Bash sous WSL | 13 | 0 | 0 |
| Sauvegarde sous WSL, variante simulée initiale et variante avec chiffrement réel | 2 | 0 | 0 |
| Recettes SQL isolées, support, sonde, droits | 3 | 0 | 0 |
| Recette Edge isolée générale et exercice Edge de suivi | 2 | 0 | 0 |
| Restauration PostgreSQL native isolée | 1 | 0 | 0 |
| Nouveaux tests Edge, 1.1 C4 et 1.2 C2 | 2 | 0 | 0 |

Les **95 critères disposent de preuves** pour le périmètre pédagogique. La preuve d’exploitation validée le 24 décembre complète le critère 4.7 C1. Elle couvre les six premiers passages quotidiens et le rapprochement du point du 24 décembre avec son reçu et sa version Scaleway. Le compte de tests automatiques conserve ses résultats historiques, dont le scénario navigateur 1314 ignoré.

Inventaire consolidé par scénario, après rejeu dans l’environnement approprié : **127 contrôles existants et 2 nouveaux**, dont **128 exécutés avec succès**, **0 échec non résolu** et **1 ignoré**. Le banc de suivi Edge est compté comme une recette, comprenant deux exercices réussis. Les trois scénarios initialement ignorés dans la suite standard restent comptés comme ignorés dans cette exécution précise et ont chacun un résultat réussi sur le rejeu isolé. Le comptage par tentative, y compris les premiers passages et les répétitions ciblées, donne **158 exécutions effectives**, dont **155 réussites et 3 échecs d’environnement**, plus **5 observations d’un scénario ignoré**. Les trois échecs concernent le lancement ou les outils Windows et ont un rejeu réussi sous WSL. ESLint, TypeScript et la vérification Git des espaces ont également réussi. Ces trois contrôles transversaux restent hors total des scénarios.

Les nouveaux tests utilisent `node tests/recette/35-support-navigateur.mjs --qa-depot`. Ils complètent les assertions existantes avec l’avertissement de sortie dans Edge et le comportement de l’écran après un échec puis une coupure réseau simulée. La base et le serveur ne durent que le temps de l’exercice. La même commande active le test d’intégration de dépôt auparavant ignoré faute de base jetable. Les vérifications manuelles déjà acquises incluent la réception des emails, les quatre notifications d’alerte et de reprise, et le clavier, le zoom et la lisibilité. Leur répétition sur la cible demanderait un changement de périmètre ou une modification qui invalide la preuve.

## Préparation Git

- Branche active `main`, HEAD `d11b085`. La lecture directe de `refs/heads/main` sur GitHub a renvoyé `92375ba54d68363fb5fb82cf8ad7f039d74d4dda`. Trois commits locaux et zéro commit distant à intégrer : `0f29b72` (QA et préparation de la remise), `4317888` (préparation OuiHeberg) et `d11b085` (traçabilité des huit annulations fictives). L’index est vide.
- Depuis `d11b085`, les changements concernent la sauvegarde et son calendrier, le précontrôle de l’export, la protection de l’activation ou du retour de version, les bancs de recette et les preuves BMAD. Les sources applicatives et les critères d’acceptation sont inchangés.
- Lot proposé, **20 fichiers**. Neuf documents d’implémentation : `sprint-status.yaml`, `suivi-27-stories.md`, `tests/4-2-preuves-acces.md`, `tests/4-6-4-7-sonde-et-sauvegarde.md`, `tests/4-8-revue-demandes-inactives.md`, `tests/4-cible-recette-groupee.md`, `tests/4-ouiheberg-configuration.md`, `tests/5-fiches-pilote.md`, `tests/test-summary.md`. Ajouter le présent rapport comme dixième document.
- Cinq fichiers dans `scripts/exploitation` : `nova-backup.service`, `nova-backup.timer`, `precontrole-export-supabase.sql`, `sauvegarde.bash`, `version-nova.bash`.
- Cinq fichiers dans `tests` : `export-supabase.test.mjs`, `recette/35-support-navigateur.mjs`, `recette/41-version-nova.test.bash`, `recette/45-lectures-cible.mjs`, `recette/47-sauvegarde.test.mjs`. Laisser les deux fichiers non suivis de l’architecture hors lot, `.memlog.md` et `validation-report.html`.
- Contrôle des motifs de clés privées, jetons, URLs privées et URL PostgreSQL avec mot de passe, sur le lot et les trois commits locaux en attente. Les correspondances identifiées sont des valeurs fictives de test. Parmi les fichiers suivis aux noms sensibles recherchés, seul `.env.example` est présent. `.env.local`, `.env.production`, les fichiers PEM et la configuration personnelle BMAD sont ignorés. Les journaux d’exécution sont restés dans le répertoire temporaire Windows.
- Message proposé : **Consolider la remise de Nova Services et sa validation fonctionnelle**

Au moment de la préparation de ce lot, les 27 statuts BMAD étaient terminés pour le challenge et la synchronisation Git restait à effectuer. Le contrôle opérationnel sur le premier passage du calendrier de sauvegarde a depuis été validé le 24 décembre.

## Écarts et suites

- **Sauvegarde sous Windows.** L’attendu était un reçu créé uniquement après un dépôt simulé protégé. Le processus enfant a échoué avant ce contrôle avec `spawnSync bash EACCES`. Le même scénario sous WSL isole l’impact au choix de l’environnement d’exécution. Utiliser WSL pour la recette de sauvegarde.
- **Prise en main et versionnement sous Git Bash.** Les bancs attendaient des permissions POSIX et le verrou `flock`. Git Bash a refusé la modification des permissions du répertoire d’essai, et `flock` était absent pour le test de version. Les bancs n’ont pas achevé leurs assertions sous Windows. Sous WSL, les trois bancs Bash réussissent. Utiliser WSL pour ces commandes.
- **Recette navigateur 1314.** Le test connecté reste ignoré sans ses trois comptes et sa base de recette dédiée. Les preuves antérieures et les parcours isolés restent valides pour les comportements mentionnés dans la matrice. Si un rejeu connecté est requis, préparer une cible isolée avec la configuration Auth et les comptes fictifs attendus. La cible de remise reste intacte.
- **Première échéance permanente.** Le journal confirme le passage du 19 décembre à 06 h UTC et les cinq suivants. Le reçu du 24 décembre correspond à la version protégée dans Scaleway. La preuve est consignée dans le [dossier de sauvegarde](4-6-4-7-sonde-et-sauvegarde.md). Le risque lié au rôle dédié et la fin de l’essai Scaleway restent traités dans le [dossier de remise](5-fiches-pilote.md#risques-résiduels-et-contrôles-complémentaires).
