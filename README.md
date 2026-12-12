# Projet IA

Projet Next.js avec React, TypeScript, Tailwind CSS, ESLint et App Router.

## BMAD Method

BMAD Method 6.12.4 est installé pour Codex, avec les modules Core et BMad Method et 29 compétences dans `.agents/skills/`.

- Configuration et workflows : `_bmad/`.
- Documents générés : `_bmad-output/`.
- Langue des échanges et des documents : français.
- Prérequis des scripts BMAD : `uv` (qui gère également Python).

Pour commencer, demandez à Codex d’utiliser `bmad-help`. Pour une fonctionnalité ou un correctif, demandez d’utiliser `bmad-build` en décrivant le changement.

Installation ou mise à jour depuis ce dossier :

```powershell
npx.cmd bmad-method@latest install
```

## Démarrer en local

### Préparer le dépôt public (story 1.1)

Avec Node.js 24 LTS et PostgreSQL 17, utilisez une base locale dédiée. Appliquez `db/001-depot-public.sql` en tant qu’administrateur PostgreSQL. Dans cette même base, accordez `nova_deposit` au compte PostgreSQL du serveur et ajoutez un contact fictif :

```sql
GRANT nova_deposit TO nova_preview;
INSERT INTO nova.support_settings (email) VALUES ('assistance@nova-services.example');
```

Créez au préalable le compte `nova_preview` avec un mot de passe et reportez sa chaîne de connexion dans `NOVA_DEPOSIT_DATABASE_URL` dans `.env.local` (voir `.env.example`). Le dépôt local fonctionne avec les deux variables publiques Supabase vides. L’enregistrement place la confirmation en attente dans la base.

### Configurer Supabase

Les SDK `@supabase/supabase-js` et `@supabase/ssr` sont installés. Pour connecter votre projet Supabase, récupérez son URL et sa clé publique **publishable** dans le panneau **Connect** du dashboard Supabase, puis créez votre configuration locale :

```powershell
Copy-Item .env.example .env.local
```

Complétez les deux variables dans `.env.local` :

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://votre-projet.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

`.env.local` est ignoré par Git. Utilisez uniquement la clé publique ici, jamais une clé secrète ou `service_role`. Redémarrez le serveur après modification ; en production, reconstruisez l’application car les variables `NEXT_PUBLIC_*` sont intégrées au bundle.

Depuis un Client Component, utilisez `createClient` de `@/lib/supabase/client`. Depuis une Server Action, un Route Handler ou un Server Component, utilisez la factory asynchrone `createClient` de `@/lib/supabase/server` :

```ts
import { createClient } from "@/lib/supabase/server";

// Dans une fonction serveur asynchrone :
const supabase = await createClient();
const { data, error } = await supabase.auth.getClaims();
```

Le proxy `src/proxy.ts` rafraîchit les sessions par cookies sans imposer d’authentification sur l’accueil. Les factories Supabase expliquent quelles variables renseigner. La vérification de droits reste obligatoire dans chaque future action ou route privée. Les accès aux tables avec la clé publique doivent être autorisés par vos politiques Row Level Security (RLS).

Les futurs Route Handlers qui modifient une session doivent renvoyer une réponse privée non mise en cache (`Cache-Control: private, no-store`) et ne doivent pas être configurés en rendu statique. Le proxy applique les en-têtes anti-cache du SDK lors de son propre rafraîchissement.

Avec Cache Components, placez les Server Components utilisant ce client sous une limite `<Suspense>` et gardez les lectures de session hors des blocs `use cache`. Aucune table ni interface de connexion n’est créée par cette installation. La connexion distante ne peut être vérifiée qu’après saisie des paramètres réels.

Référence : [guide Supabase pour Next.js](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs).

### Préparer l’espace interne (stories 1.3 et 1.4)

Dans l’environnement Supabase de recette, appliquez la migration `supabase/migrations/20261204123000_internal_access_and_request_list.sql` après la migration du dépôt. Les deux utilisent la même base. Utilisez un compte PostgreSQL de connexion dédié à Next.js, non propriétaire des tables, sans privilège de contournement des règles de ligne et membre uniquement de `nova_internal`. Renseignez son URL dans `NOVA_INTERNAL_DATABASE_URL`. En production, ajoutez `sslmode=verify-full` à l’URL. Le rôle du formulaire public reste séparé.

Dans Supabase Auth, désactivez la création de comptes par inscription publique et les sessions anonymes (`DISABLE_SIGNUP=true` et `ENABLE_ANONYMOUS_USERS=false` avec la distribution Docker retenue). Le serveur Next.js utilise `NOVA_AUTH_URL`, l’adresse privée de la passerelle Supabase, et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. En production, gardez la passerelle, Auth et PostgreSQL hors d’accès direct depuis Internet. Nginx transmet le nom d’hôte public et remplace `X-Real-IP` par l’adresse du client. Configurez `NOVA_INTERNAL_TRUST_PROXY=1` derrière ce proxy et `NOVA_LOGIN_HASH_SECRET` avec un secret propre à l’environnement, partagé par les instances Next.js.

Créez le premier compte nominatif confirmé depuis l’administration privée de Supabase Auth. Choisissez son mot de passe dans cet outil et récupérez son identifiant UUID. Depuis la console SQL privée avec le rôle ayant appliqué la migration, remplacez l’identifiant d’exemple et lancez la procédure une fois :

```sql
SELECT nova.bootstrap_first_admin('00000000-0000-0000-0000-000000000000'::uuid);
```

Vérifiez la connexion sur `/connexion`. La liste `/interne/demandes` reprend les demandes de la même base. Pour vérifier les états, utilisez des comptes et des demandes fictifs en recette.

Pour activer la lecture du dépôt original, appliquez `supabase/migrations/20261209123000_internal_request_detail.sql` après la migration de l’espace interne. Avec le lot fictif déjà préparé, `tests/recette/1314-lancer.ps1 -Detail` vérifie le détail, le retour à la liste et l’accès sans session.

Pour activer le traitement et l’historique de statut, appliquez ensuite `supabase/migrations/20261209223000_internal_request_treatment.sql` avant de tester cette version. `tests/recette/1314-lancer.ps1 -Traitement` inclut les contrôles du détail et vérifie le conflit entre deux sessions. Le test crée une nouvelle demande fictive par le formulaire et intervient uniquement sur cette demande. Le dépôt crée son entrée normale dans la file de confirmation. Utilisez l’environnement fictif sans envoi de courriel.

Après une correction de ce parcours, utilisez `tests/recette/1314-lancer.ps1 -TraitementSeul` pour rejouer uniquement les stories 1.7 et 1.8. Seuls les mots de passe fictifs de l’administrateur et du collaborateur actif sont demandés.
Le lanceur utilise `http://localhost:3000`. L’adresse `127.0.0.1` est également autorisée pour les ressources Next.js de développement.

Le lot des 26 demandes fictives permet aussi de vérifier la recherche et les filtres avec `tests/recette/1314-lancer.ps1 -RechercheSeule`. L’option `-TraitementEtRecherche` exécute les deux scénarios avec une seule saisie des mots de passe fictifs.

Sur le proxy de production, utilisez un format de journal d’accès sans paramètres d’URL pour les routes internes et `/connexion/mot-de-passe`. Journalisez le chemin avec `$uri`. Gardez les paramètres de recherche et les jetons de lien hors des journaux, y compris les journaux d’erreur et ceux d’un éventuel intermédiaire.

Pour la première partie du suivi des confirmations, appliquez dans l’ordre `supabase/migrations/20261210010000_public_confirmation_status.sql` et `supabase/migrations/20261210011000_admin_confirmation_history.sql`. Le formulaire affiche l’état de son dépôt et le détail présente le relevé à l’administrateur. Ajoutez `-SuiviEmail` à `-TraitementEtRecherche` pour vérifier automatiquement ces accès pendant le même passage. L’envoi et les reprises seront activés après qualification du prestataire.

Pour Utilisateurs et Paramètres, appliquez `supabase/migrations/20261210011200_internal_administration.sql`. Le lanceur `tests/recette/1314-lancer.ps1 -Administration` vérifie les droits des deux comptes fictifs en lecture seule. La gestion des comptes existants, des catégories et du support fonctionne indépendamment du service d’envoi. Le compte technique retrouve les actions administratives dans `nova.admin_events`.

### Confirmation email en recette

Le [dossier Scaleway TEM](_bmad-output/implementation-artifacts/recette-scaleway-tem.md) rassemble la vérification RGPD, le prix, les DNS, le compte dédié et la commande de recette.

L’envoi est désactivé par défaut. Après qualification du prestataire et du domaine, appliquez `supabase/migrations/20261210011500_confirmation_worker.sql`. Préparez un compte de connexion PostgreSQL dédié membre de `nova_confirmation_worker`. Ce compte ne reçoit pas d’accès direct aux tables métier. Renseignez ses paramètres et ceux de Scaleway TEM dans les secrets du serveur, selon `.env.example`.

Configurez `NOVA_EMAIL_MODE=recette` et `NOVA_EMAIL_TEST_RECIPIENT` avec une boîte fictive maîtrisée avant de régler `NOVA_EMAIL_ENABLED=1`. Dans ce mode, la tâche ne traite que les confirmations destinées à cette adresse. Le mode `production` traite l’ensemble de la file après autorisation de mise en service.

Les invitations et réinitialisations utilisent les modèles et le relais SMTP de Supabase Auth. La [recette groupée](_bmad-output/implementation-artifacts/recette-scaleway-tem.md) indique la migration, les modèles et les essais à effectuer ensemble sur le projet fictif. L’accès interne existant fonctionne avec `NOVA_AUTH_EMAIL_ENABLED=0`.

La tâche planifiée appelle chaque minute la route privée `POST /api/exploitation/confirmations` en boucle locale. Le serveur exige un en-tête `Authorization: Bearer …` correspondant à `NOVA_CONFIRMATION_WORKER_SECRET` (32 caractères minimum). Stockez le secret dans la configuration privée de la tâche et bloquez cette route sur le proxy public. Le code HTTP 204 confirme l’exécution de la tâche. Le relevé administrateur distingue l’acceptation, l’acheminement et les alertes.

Référence : [réglages Supabase Auth](https://supabase.com/docs/guides/auth/general-configuration).

### Lancer Next.js

Installez Node.js **24 LTS** et npm. Après une première installation de Node.js, ouvrez un nouveau terminal pour actualiser le PATH.

Depuis ce dossier :

```powershell
npm.cmd run dev
```

Ouvrez http://localhost:3000. La page principale se trouve dans `src/app/page.tsx` ; les modifications sont rechargées automatiquement.

Les dépendances sont déjà installées. Pour les réinstaller à partir du fichier de verrouillage :

```powershell
npm.cmd ci
```

## Vérifier et compiler

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd start
```

`start` lance la version de production après une compilation réussie.

`test` vérifie la configuration et la gestion des cookies/en-têtes de session Supabase avec un SDK simulé ; il ne teste pas la connexion à un projet distant.

Le test de reprise du dépôt s’exécute aussi quand `NOVA_DEPOSIT_TEST_URL` désigne le serveur sur `127.0.0.1` et `NOVA_DEPOSIT_TEST_DATABASE_URL` contient la connexion d’administration à la base locale isolée `nova_story12_test`. Le serveur doit utiliser cette même base préparée avec la migration et un contact fictif. Le test ajoute puis retire ses données fictives.

Après la migration de l’espace interne, le test PostgreSQL en lecture seule utilise `NOVA_RLS_TEST_DATABASE_URL` pour le compte serveur de recette et les trois UUID fictifs `NOVA_RLS_TEST_COLLABORATOR`, `NOVA_RLS_TEST_ADMIN` et `NOVA_RLS_TEST_DISABLED`. Il nécessite au moins une demande fictive et vérifie aussi le cas du visiteur sans identité.

Sous PowerShell, `npm.cmd` évite les restrictions éventuelles sur les scripts `npm.ps1`. Les commandes `npm` habituelles fonctionnent également lorsque la politique d’exécution les autorise.
