# Nova Services — Assurance qualité et revue de sécurité du challenge

Le [rapport de validation fonctionnelle du 18 décembre](validation-globale-2026-12-18.md) actualise la recette des 27 stories, distingue les rejeux des preuves antérieures et présente le lot Git. Les résultats ci-dessous restent ceux de la campagne du 16 décembre.

Le [rapport d’audit de sécurité du 18 décembre](audit-securite-2026-12-18.md) présente les contrôles récents sur la cible, les constats classés et les conditions du passage à des données réelles.

Le [rejeu après mise à jour locale vers Next.js 16.5.3](audit-securite-2026-12-18.md#suivi-de-la-correction-01--nextjs) confirme 128 contrôles réussis, zéro échec non résolu et le scénario navigateur 1314 toujours ignoré. La compilation de production locale a réussi. Le registre de la version publiée et les autres constats de sécurité restent inchangés.

Le [bilan après mise à jour Supabase vers PostgreSQL 17.12](audit-securite-2026-12-18.md#résultats-après-la-mise-à-jour--26-décembre-2026) confirme 128 réussites dans la campagne de référence, deux exercices ciblés supplémentaires et aucun échec non résolu. Sur la cible, la version, les volumes, les permissions SQL, les deux canaux email désactivés et les deux premiers points quotidiens sont vérifiés. Les huit contrôles de la recette connectée en Edge ont réussi sur le site publié le 26 décembre. Le point 03 est clos. Le scénario 1314 du banc isolé reste ignoré.

Le [point 02 de l’audit est clos](audit-securite-2026-12-18.md#suivi-de-la-correction-02--inscription-libre-supabase-auth). Le 24 décembre, Supabase a confirmé `disable_signup: true` et rejeté l’inscription avec `422 signup_disabled`. Le contrôle d’administration en lecture a réussi et les 24 tests ciblés Auth, sessions et accès sont passés.

Le [suivi du point 02, inscription libre Supabase Auth](audit-securite-2026-12-18.md#suivi-de-la-correction-02--inscription-libre-supabase-auth) consigne le réglage côté serveur, la campagne du 24 décembre et le test ciblé d’invitation administrative sur banc isolé.

Périmètre du 16 décembre 2026 : les 27 stories du challenge sur données fictives, FR-1 à FR-11 et NFR-1 à NFR-7. Les exercices du pilote réel restent disponibles pour une phase facultative. [Critères](../../planning-artifacts/epics.md) · [Détail des 27 stories](../suivi-27-stories.md)

**État BMAD : 24 terminées, 3 en cours.** Les stories ouvertes sont 4.6, 4.7 et 4.9. Le suivi détaille les critères acquis et les interventions pour chacune. [Suivi BMAD](../sprint-status.yaml) · [Tableau exhaustif](../suivi-27-stories.md)

## Plan de test et preuves

| Stories et critères | Contrôle local ou preuve acquise | Contrôle restant |
|---|---|---|
| 1.1–1.2 · FR-1 à FR-3 | Formulaire, champs invalides, dépôt atomique, référence et reprise. Preuves manuelles et vérification en base acquises. Tests des réponses HTTP hors contrat. | Un dépôt fictif sur la version publiée sert de preuve commune. |
| 1.3–1.6 · FR-4 à FR-7 | Preuves connectées de connexion, expiration, retrait d’accès, pagination, recherche, filtres et détail. Banc isolé pour rôles, recherche et lecture. | Connexion et recherche de la référence de remise sur la cible. |
| 1.7–1.8 · FR-8 et FR-9 | Recette connectée des transitions, de l’historique, du conflit et de la conservation du brouillon. Tests du traitement et exercice fictif de suivi. | Vérifier le traitement sur le dossier fictif de démonstration. |
| 2.1–2.3 · FR-3 | Réceptions, rapprochements TEM et relance unique acquis. Alerte et rétablissement de 2.2 validés en recette réelle le 16 décembre. | Contrôle email ciblé de la version publiée et alerte périodique de la cible au titre de 4.6. |
| 3.1–3.5 · FR-10 et FR-11 | Invitations, activation, renvoi explicite et récupération vérifiés en recette réelle. Contrôles de rôle, catégories et support par tests SQL ou navigateur et preuves consignées dans le suivi. | Confirmer sur la cible les permissions et le contact avec les comptes fictifs existants. |
| 4.1–4.2 · NFR-1 et NFR-3 | Prévol et retour de version local acquis. Paquet Next.js autonome vérifié. Contrôles des rôles et de la configuration de la boucle locale disponibles. | Image Docker sur le VPS, HTTPS, isolation effective, droits Supabase et retour à une version compatible sur la même base. |
| 4.3–4.5 · NFR-1 et NFR-2 | Quotas et parcours clavier, mobile et zoom validés. Petit banc navigateur et preuve Yahoo 10/10 acquis. | Petit échantillon de dépôt, liste, recherche et détail sur le VPS avec délais et erreurs relevés. Un seul email ciblé sur la version publiée. |
| 4.6–4.7 · NFR-4 et NFR-5 | Sonde, relais simulé, réception Healthchecks sur sonde fictive et restauration native isolée avec envois coupés. Chemin du reçu harmonisé. | Chaîne d’alerte réelle sur la cible. Qualification du profil d’export Supabase, première archive protégée, restauration et délais. |
| 4.8 · NFR-6 | Notice relue par Mamod, contact joignable, procédure fictive et réapplication des suppressions après restauration locale. | Vérifier la notice et le lien sur la version publiée. Les décisions propres aux données réelles relèvent d’une ouverture ultérieure. |
| 4.9, 5.1 et 5.2 · NFR-7 | Exercice 5.1 clôturé, guide disponible et bilan relu. | Ajouter URL, version, preuves, écarts et décision dans le dossier. |

## Revue de sécurité

Relecture directe, sans sous-agents, des droits, des cas limites et des preuves de recette avec les critères de bmad-code-review.

| Domaine | Points contrôlés | Reste sur la cible |
|---|---|---|
| Authentification et rôles | Identité vérifiée côté serveur, profil actif, invalidation de session, rôles SQL séparés et filtrage des lignes. Les actions d’administration recontrôlent le droit côté base. | Refaire le contrôle des rôles et des refus derrière le proxy. |
| Données et secrets | Cookies HttpOnly et Secure en production, TLS PostgreSQL, secrets exclus du contexte de construction, reçu et CA montés en lecture seule. | Vérifier permissions, secrets injectés et accès réseau sur le VPS. |
| Entrées, SQL, XSS et CSRF | Relecture des validations et des requêtes paramétrées. Textes affichés via React, adresses encodées pour les liens mail. Actions utilisant le contrôle d’origine Next.js, routes JSON et contrôles de session ou secrets selon l’endpoint. | Vérifier l’origine et les en-têtes effectivement transmis par le proxy. |
| Anti-abus | Quotas côté base, protection des reprises et adresse observée par Nginx. | Vérifier le chemin réseau sur la cible. |
| Dépendances et infrastructure | Avis npm, comptes du conteneur, port Next.js lié à la boucle locale, journal Nginx sans paramètres, cadence des unités et TLS Supabase. | Examiner l’image Linux construite, les paquets système installés, le certificat et la configuration active de Nginx. |
| Journalisation et reprise | Traces structurées, rapports sans secrets, refus de publier un reçu non vérifié, reprise isolée et coffre distinct. | Contrôler les journaux de la cible et conserver les preuves de chiffrement, d’intégrité et de restauration du point réel. |

## Anomalies confirmées

| Criticité | Constat | Correction ou suite |
|---|---|---|
| Critique à modérée · dépendances de développement | L’audit initial signale cross-spawn et la chaîne TypeScript ESLint liée à minimatch. | Le verrou passe à cross-spawn 7.1.2 et TypeScript ESLint 8.76.0 avec minimatch 11.0.13, dans les plages déjà acceptées. [Avis cross-spawn](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) · [Avis minimatch](https://github.com/advisories/GHSA-c859-jr93-m5j4) |
| Moyenne · configuration de sécurité | Le contrôle TLS de l’application acceptait une valeur verify-full accompagnée d’une deuxième valeur ambiguë. | Le pool refuse désormais cette configuration avant connexion. Le test a échoué avant correction et réussit après correction. |
| Moyenne · intégrité du lien | Certains signes autorisés dans une adresse email pouvaient être interprétés comme des séparateurs d’URL dans un lien mailto. | Encodage identique sur le formulaire, la notice, le support et le détail. Le test vérifie l’adresse restituée et l’absence de paramètres. |
| Moyenne · fiabilité de la recette | Les assertions Edge avaient abouti mais l’arrêt du serveur temporaire avait échoué sous Windows. | Le banc vérifie désormais la sortie du processus et la fermeture de son port dans un délai borné. |
| Faible · configuration d’exploitation | Deux guides indiquaient des chemins différents pour le reçu. | Alignement sur le répertoire monté par Compose. |

## Résultats de l’exécution

- Suite Node du dépôt : **74 réussites, 0 échec et 3 scénarios connectés ignorés**. Les trois scénarios demandent des profils de recette configurés. Les preuves existantes de dépôt interrompu, de droits PostgreSQL et de quotas restent au dossier.
- Huit tests de prévol et de mesure des lectures réussis. Le scénario Edge isolé a réussi après correction de l’arrêt du serveur. Il couvre la sonde, les profils, la propagation du support, les quotas, la recherche et la notice. Aucune tentative d’envoi.
- Banc WSL de sauvegarde réussi avec opérations PostgreSQL et objet simulées. La preuve réelle de restauration native acquise précédemment conserve son périmètre d’instance isolée.
- Vérification complémentaire de l’export réussie sur base locale jetable. Le précontrôle signale les droits insuffisants et donne zéro écart lorsque le jeu Nova/Auth est entièrement lisible. Ce résultat porte sur le précontrôle et le jeu fictif.
- ESLint et TypeScript passent. Après correction, les audits npm complet et de production renvoient chacun zéro vulnérabilité connue applicable. Le diff du verrou concerne 16 entrées de développement et aucune dépendance de production.

### Scénarios ignorés dans la suite sans configuration

| Test | Condition de lancement | Preuve utilisable pour la remise |
|---|---|---|
| Dépôt interrompu et répétitions · 1.2 | Serveur sur la boucle locale et base dédiée `nova_story12_test`, fournis par `NOVA_DEPOSIT_TEST_URL` et `NOVA_DEPOSIT_TEST_DATABASE_URL`. | Sept tests et contrôle Edge antérieurs, puis coupure et reprise manuelles validées par Mamod. Le test exact reste ignoré dans la suite standard. Le parcours et la transaction SQL concernés sont inchangés. [Preuve 1.2](../spec-1-2-retrouver-le-resultat.md#verification) |
| Droits directs PostgreSQL · 4.2 | Base migrée, connexion de recette `NOVA_RLS_TEST_DATABASE_URL` et trois identités fictives actives ou désactivées. | Test exact rejoué sur une base migrée jetable : le visiteur et le compte désactivé ne voient aucune ligne, les deux profils actifs voient les mêmes lignes, les écritures directes et la lecture de la clé restent interdites. La preuve sur la cible reste attendue. |
| Expiration des quotas · 4.3 | Mode jetable `NOVA_RECETTE_LIMITES=1` ou base dédiée locale. | Test exact rejoué en mode jetable : expiration, reprise avec la même référence et compteurs de connexion vérifiés. [Preuves des quotas](4-3-preuves-limites.md) |

Ce rejeu ciblé donne **2 réussites et aucun scénario ignoré**. Le résultat de la suite standard reste **74 réussites et 3 scénarios ignorés**. Aucun envoi réel.

## Export et surveillance

- **Supabase.** Une lecture de métadonnée a confirmé PostgreSQL 17.11, compatible avec le client d’export 18 installé dans WSL. Le précontrôle SQL indique les tables requises manquantes, les lectures refusées et celles soumises au filtrage des lignes. Le test PostgreSQL embarqué couvre ces trois cas. Les fichiers de service privés de sauvegarde sont absents sur WSL. Le contrôle n’a donc pas été exécuté avec un compte dédié sur Supabase. Après configuration du profil dédié, vérifier l’export sous TLS vérifié, inspecter l’inventaire sans afficher de données, puis restaurer en espace isolé. Le précontrôle ne couvre pas à lui seul les rôles gérés, les secrets de reprise ni les paramètres Auth. [Procédure d’export et de restauration Supabase](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)
- **Healthchecks.** Recette réelle du 16 décembre sur base fictive et route Nova, code 0 et quatre notifications vérifiées. La preuve de surveillance périodique et de journalisation sur la version hébergée reste attendue. [Relevé de recette](4-6-4-7-sonde-et-sauvegarde.md#recette-réelle-healthchecks-du-16-décembre-2026)
- **Stockage.** Les quatre refus de lecture Scaleway restent ouverts auprès du support. Aucun objet ni droit distant n’a été modifié.

## Séance manuelle regroupée

Sur la cible autorisée, ouvrir le formulaire avec une fenêtre privée, vérifier la notice et le contact, puis déposer une demande fictive et noter sa référence. Utiliser uniquement la boîte de recette autorisée pour le contrôle email ciblé et relever réception et état administrateur. Dans une session collaborateur, retrouver la référence dans **À traiter**, afficher le dépôt original, la traiter et lire l’historique. Vérifier qu’un collaborateur ne peut ouvrir les réglages administratifs. Réutiliser la référence après retour à la version précédente. Confirmer l’heure de réception de l’alerte puis du rétablissement sur le contrôle dédié de recette. L’équipe technique exécutera les précontrôles réseau, TLS, performances et sauvegarde. [Recette groupée](4-cible-recette-groupee.md)

La remise reste ouverte jusqu’à la production des preuves de la cible et à la restauration d’une archive externe protégée.
