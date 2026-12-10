# Recette des stories 1.3 et 1.4

Le script de préparation et le test navigateur sont prêts à relire. Le test utilise uniquement l’application locale `http://127.0.0.1:3000`. Avant son lancement, vérifier que ce serveur pointe vers la recette Supabase. Les stories restent en revue jusqu’à la vérification des critères.

## Scripts à examiner avant accord

- `tests/recette/1314-donnees-fictives.sql` ajoute trois profils et exactement 26 demandes fictives identifiées par le préfixe `NS-1314`. Les trois statuts comportent 9 demandes Nouvelle, 9 En cours et 8 Traitée. Le script s’arrête si un identifiant est déjà associé à des données différentes. Une seconde exécution avec les mêmes données conserve le lot. Il ne contient aucune suppression, aucune mise à jour et aucune mise en file d’email.
- `tests/recette/1314-lancer.ps1` demande les trois mots de passe dans des invites masquées. Il transmet les valeurs au processus de test uniquement. Aucun fichier de secrets, rapport contenant les mots de passe ou état de session n’est créé.
- `tests/recette/1314-navigateur.test.mjs` pilote Edge. Il vérifie la connexion des deux profils actifs, les identifiants refusés, le compte désactivé, la fermeture de l’accès, les six champs, le tri, la pagination, le filtre et les fiches à 360 px. Les essais de connexion passent par Supabase Auth et par les compteurs ordinaires de tentatives, avec leur purge automatique des entrées expirées.
- `tests/internal-ui.test.mjs` vérifie localement le rendu de la liste à partir de résultats simulés, dont le chargement, l’absence de données et le lien Réessayer. Ce test n’appelle aucun service distant.

## Interventions manuelles après accord

1. Dans l’administration privée de Supabase Auth, créer les trois utilisateurs ci-dessous avec trois mots de passe propres à ces essais. Confirmer chaque compte dans l’interface de création. Le compte désactivé doit aussi être confirmé dans Auth, car Nova Services applique ensuite sa désactivation dans le profil.

   | Adresse fictive | Profil donné par le script |
   |---|---|
   | `nova-recette-1314-admin@example.com` | Administrateur actif |
   | `nova-recette-1314-collaborateur@example.com` | Collaborateur actif |
   | `nova-recette-1314-desactive@example.com` | Collaborateur désactivé |

2. Exécuter le SQL complet dans le projet de recette avec le compte SQL administrateur. Le résultat doit afficher 9, 9 et 8 demandes selon le statut. Garder les données existantes. Lancer ensuite le script de navigateur depuis PowerShell.

   ```powershell
   & .\tests\recette\1314-lancer.ps1
   ```

3. Après un premier passage réussi, redémarrer Next.js et relancer ce même script. La vérification automatique doit retrouver les mêmes 26 références. L’ancienne vérification du premier administrateur par la procédure privée reste celle de Mamod.

## Couverture et validation

| Critère | Preuve préparée | Reste à confirmer |
|---|---|---|
| 1.3.1 Comptes actifs, aucune inscription publique | Script navigateur avec les profils administrateur et collaborateur. Premier administrateur déjà vérifié par Mamod. | Exécuter la recette. |
| 1.3.2 Erreur générique et accès fermé | Deux tentatives invalides et accès direct refusé dans le navigateur. | Exécuter la recette. |
| 1.3.3 Déconnexion, retour, actualisation et accès direct | Script navigateur avec une session par scénario. | Exécuter la recette. |
| 1.3.4 Session expirée, désactivation et refus de rôle | Le navigateur vérifie la perte de session, le profil désactivé et le retour depuis l’écran d’accès. Les tests locaux vérifient la réponse d’expiration et le refus par rôle. | Une perte de cookies ne reproduit pas une expiration Auth réelle. Aucune page réservée à l’administrateur ne permet encore de vérifier un refus de rôle de bout en bout. Le retour est testé depuis l’écran d’accès. |
| 1.4.1 Six champs, demande conservée après redémarrage | Le navigateur vérifie les champs et la présence des 26 références. Le dépôt de Jean Dupont a déjà été retrouvé par Mamod. | Redémarrer Next.js entre les deux passages. |
| 1.4.2 Ordre décroissant, 25 par page et compteur | Navigateur, sur toutes les pages. | Exécuter la recette. |
| 1.4.3 Nouvelle et En cours, exclusion de Traitée | Navigateur, avec les trois statuts en base. | Exécuter la recette. |
| 1.4.4 Tableau, fiches et états | Navigateur pour les champs à 1 280 et 360 px. Test local du rendu pour les trois états. | Exécuter le navigateur. Les états vides et d’erreur sont vérifiés en simulation afin de préserver les données de recette. |

La lecture en base avec les profils peut également être vérifiée par `tests/internal-rls.test.mjs`, en renseignant les trois UUID fictifs en variables de test. L’expiration réelle et le refus de rôle de bout en bout doivent être documentés avant la validation BMAD.

## Vérifications faites avant l’accord

- 18 tests locaux réussis. Les deux tests d’intégration configurables et la recette navigateur connectée ont été laissés en attente. Edge a été démarré par Playwright sur une page locale de test.
- Le SQL et le lanceur PowerShell passent l’analyse de syntaxe. Dans une base PostgreSQL jetable, le lot ajoute exactement 26 demandes, conserve le dépôt préexistant et sa file, puis se rejoue sans doublon. L’absence de comptes et la collision de données provoquent l’annulation de la transaction.
- Aucun script de ce lot n’a contacté Supabase. Les statuts BMAD restent en revue.

## Résultats du 9 décembre 2026

- Mamod a effectué deux passages en recette avec cinq scénarios réussis à chaque passage, dont un après redémarrage de Next.js. Les contrôles locaux couvrent le chargement, la liste vide et l’erreur. La story 1.4 est terminée.
- Le test d’expiration utilise le SDK Supabase avec un cookie de session expiré et une réponse `session_expired` contrôlée. Il vérifie la redirection vers la connexion. La frontière de prérendu évite désormais de démarrer la vérification de session avant la requête.
- La story 1.3 reste en revue. Le retour depuis l’écran d’accès est testé. Le refus de rôle de bout en bout sera vérifié lorsqu’une page réservée à l’administrateur sera disponible.
- Après application de la migration de la story 1.6, `tests/recette/1314-lancer.ps1 -Detail` ajoute l’ouverture du dépôt original, le retour à la liste, la référence introuvable et la fermeture du détail hors session.
