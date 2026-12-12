---
name: Nova Services
type: architecture-spine
purpose: discussion
altitude: feature
paradigm: Monolithe modulaire en couches
scope: MVP Nova Services
status: final
created: 2026-11-19
updated: 2026-11-19
binds: [FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-11, NFR-1, NFR-2, NFR-3, NFR-4, NFR-5, NFR-6, NFR-7]
sources:
  - ../../prds/prd-projet-ia-2026-11-18/prd.md
  - ../../ux-designs/ux-projet-ia-2026-11-18/EXPERIENCE.md
  - ../../ux-designs/ux-projet-ia-2026-11-18/DESIGN.md
  - ../../../../package-lock.json
---

# Architecture de Nova Services

**Architecture documentaire finalisée le 19 novembre 2026.** Elle intègre les corrections de la [revue BMAD validées par Mamod](validation-2026-11-19/validation-report.md#corrections-proposées). Une seule application web reçoit les demandes et permet à l’équipe de les traiter. Elle s’appuie sur une base de données commune et sur des services spécialisés pour les emails et les sauvegardes. Les décisions AD-5 et AD-7 ont été révisées le 10 décembre 2026. Le choix définitif des prestataires dépend de la vérification des lieux de traitement et des garanties applicables.

## Design Paradigm · Une application, des briques distinctes

Un **monolithe modulaire** est une application déployée en une fois, dont les briques ont chacune une responsabilité. Ce choix garde l’installation et les mises à jour simples tout en évitant que la logique d’un écran se retrouve copiée dans plusieurs endroits.

Les écrans appellent les opérations du serveur. Chaque opération applique les règles métier, puis utilise les accès à la base ou aux prestataires dont elle a besoin. Les opérations complexes restent dans la brique qui possède les données concernées.

| Brique | Ce qu’elle fait |
|---|---|
| Dépôt public | Présente les catégories actives, valide le formulaire, enregistre la demande et affiche sa référence. |
| Comptes et accès | Gère les invitations, mots de passe, sessions et droits internes, avec un compte nominatif par personne. |
| Demandes et traitement | Possède la liste, la recherche, le détail, les transitions de statut et l’historique. |
| Paramètres métier | Gère les catégories et le contact de support commun au formulaire, à la confirmation, à la connexion, à l’espace interne et aux emails. |
| Notifications | Envoie les confirmations de dépôt, suit les essais et permet les relances autorisées. Les emails d’accès aux comptes suivent leur propre flux Supabase Auth. |
| Exploitation | Surveille le service, garde les traces techniques, sauvegarde les données et organise leur récupération. |

```mermaid
flowchart LR
  Browser["Navigateur public ou interne"] --> TLS["Nginx · HTTPS"]
  TLS --> UI["Écrans Next.js"]
  UI --> Server["Opérations serveur par brique"]
  Server --> Auth["Supabase Auth"]
  Server --> Data["PostgreSQL privé"]
  Timer["Tâche locale chaque minute"] --> Queue["Traitement des envois en attente"]
  Queue --> Data
  Queue --> Mail["Scaleway Transactional Email · Paris"]
  Auth --> Mail
  Health["Sonde Scaleway · Amsterdam"] --> Server
  Backup["Tâche de sauvegarde sur le VPS"] --> Data
  Backup --> Store["Archives chiffrées Scaleway"]
```

## Stack · Outils retenus

Les versions de départ du socle existant viennent du [verrouillage du dépôt](../../../../package-lock.json). Les services gérés sont identifiés par leur offre.

| Outil | Version ou offre | Pourquoi ce choix |
|---|---|---|
| Next.js et React | 16.4.6 et 19.3.0, App Router | Ils sont déjà installés et permettent de construire les écrans et les opérations serveur dans le même projet. |
| TypeScript et Tailwind CSS | 5.9.3 et 4.3.3 | TypeScript repère des incohérences entre les écrans et les données, tandis que Tailwind applique la charte UX sans changer d’outil. |
| Node.js | 24.x LTS | Cette version à support long exécute Next.js sur le serveur choisi. [Support Node.js](https://nodejs.org/en/about/previous-releases) · [Hébergement Next.js](https://nextjs.org/docs/app/guides/self-hosting) |
| Supabase Auth autohébergé et ses bibliothèques | Distribution Supabase `self-hosted/v0.8.4`, SDK JS 2.119.0 et SSR 0.12.7 | La brique gère les sessions, mots de passe et liens d’accès sur notre serveur en France, en réutilisant l’intégration existante. [Installation officielle](https://supabase.com/docs/guides/self-hosting/docker) |
| PostgreSQL et client `pg` | PostgreSQL 17.6.1.136 dans la distribution retenue, `pg` 8.23.1 | La base relie demandes, catégories et historique, et le client permet au serveur de faire des écritures fiables en une seule opération. [Distribution Supabase](https://raw.githubusercontent.com/supabase/supabase/self-hosted/v0.8.4/docker/docker-compose.yml) · [Client pg](https://www.npmjs.com/package/pg?activeTab=versions) |
| OVHcloud et Ubuntu | VPS-3 2027 en France, Ubuntu 24.04 LTS | Ce serveur virtuel fournit 12 Go de mémoire pour héberger l’application, Auth et PostgreSQL au même endroit avec une marge de départ. [Offre VPS](https://www.ovhcloud.com/fr/vps/) · [Support Ubuntu](https://canonical.com/blog/whats-new-in-security-for-ubuntu-24-04-lts) |
| Docker et Nginx | Docker Compose compatible avec la distribution Supabase retenue, Nginx 1.24.x d’Ubuntu 24.04 | Docker regroupe les services pour les redéployer ensemble, et Nginx expose l’application uniquement en HTTPS et garde la base et Auth sur le réseau privé. [Docker Compose](https://docs.docker.com/compose/intro/compose-application-model/) · [Paquet Nginx](https://packages.ubuntu.com/noble/nginx) |
| Scaleway Transactional Email | Essential, Paris | Le même service envoie les confirmations via son interface d’envoi et les liens Auth via SMTP, le protocole standard des serveurs de messagerie. [Offre TEM](https://www.scaleway.com/en/transactional-email-tem/) · [API et région](https://www.scaleway.com/en/developers/api/transactional-email) |
| Scaleway | Object Storage Standard Multi-AZ à Paris et Serverless Jobs à Amsterdam | Les archives restent chez un autre fournisseur que le serveur principal, et une sonde peut alerter même si ce serveur tombe. [Tâches](https://www.scaleway.com/en/serverless-jobs/) · [Stockage](https://www.scaleway.com/en/pricing/storage/) |
| Git | Dépôt existant | Git permet de retrouver la version en service et de préparer un retour à une version précédente. Les vérifications et la publication s’exécutent depuis un environnement approuvé selon AD-7. |

## Structural Seed · Données principales

| Donnée | Contenu et liens |
|---|---|
| Compte Auth et profil interne | Auth conserve l’identité et le mot de passe protégé. Un profil relié à l’identité porte le rôle, l’état d’activation et l’état actif ou désactivé. |
| Demande | Une référence stable, les six champs du dépôt, le statut, la date et un numéro de version. Chaque demande appartient à une catégorie. |
| Catégorie | Un identifiant stable, un nom et un état actif ou inactif. Le lien reste valable après renommage ou désactivation. |
| Événement de traitement | Une demande, une date, un auteur interne ou le dépôt public, la transition et son commentaire le cas échéant. Une demande a un événement de création puis un événement par changement enregistré. |
| Envoi et tentative email | Un envoi de confirmation par demande, avec plusieurs tentatives automatiques ou manuelles et leurs résultats. Une relance manuelle garde son identifiant, sa date et son auteur. |
| Paramètre de support | Une adresse commune aux cinq emplacements définis par le PRD. |
| Traces d’exploitation et registre de reprise | Métadonnées techniques séparées des demandes. Le registre conserve les suppressions et retraits de droits nécessaires à la restauration, avec les seules informations utiles à leur réapplication. |

## Invariants & Rules · Règles communes

### AD-1 — Écrans, opérations et accès aux données

- **Binds** — FR-1 à FR-11, NFR-1. **Prevents** — Des chemins différents qui appliquent des contrôles différents.
- **Rule** — Toutes les opérations métier passent par le serveur Next.js. Le navigateur appelle les écrans ou opérations applicatives. PostgreSQL reste dans des schémas privés avec accès direct par le serveur, connexions sur le réseau privé des services, protégées par TLS, et nombre de connexions borné au démarrage. La distribution Supabase publie certains ports par défaut. Retirer ces publications de la configuration de production et vérifier depuis l’extérieur que la Data API, Auth, le tableau technique et PostgreSQL restent privés. Rôles SQL dédiés et droits minimaux pour dépôt, opérations internes, envois, sauvegarde et maintenance. Le dépôt anonyme ne peut appeler que les opérations prévues pour créer ou retrouver son propre envoi. Sur les données internes, les opérations et les politiques de sécurité par ligne (**RLS**) s’appuient sur l’identité vérifiée et le profil actif en base dans la même transaction. Le serveur transmet uniquement l’identité vérifiée dans le contexte de la transaction en cours, ensuite effacé. Le rôle web ne possède pas les tables et reste soumis aux politiques. Les rôles de dépôt, d’envoi et d’exploitation ne peuvent exécuter que leurs opérations respectives. Tester les accès directs, les privilèges des rôles et les politiques avec les quatre profils du PRD. [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

### AD-2 — Identité, droits et comptes

- **Binds** — FR-4, FR-10, FR-11, NFR-1. **Prevents** — Un ancien droit qui survit dans une session ou un cache.
- **Rule** — Supabase Auth identifie la personne par session et le profil en base décide de ses droits à chaque lecture ou écriture privée. Les réponses privées et de session ne sont pas mises en cache. Une déconnexion met fin à la session de ce navigateur, retire ses cookies de session ainsi que le contenu privé affiché et renvoie vers E03. Une connexion refusée et une demande de récupération renvoient des messages génériques qui ne permettent pas de savoir si le compte existe. Le collaborateur actif traite les demandes. L’administrateur actif peut aussi gérer comptes, paramètres et relances. Le serveur rejette la désactivation ou la rétrogradation du dernier administrateur actif, y compris quand deux modifications arrivent ensemble. L’inscription publique est fermée chez Supabase Auth. Le serveur appelle Auth sur le réseau privé. Les modèles d’email font pointer l’activation et la récupération vers une page HTTPS Next.js. Cette page demande une confirmation explicite avant de vérifier et de consommer le jeton côté serveur. Une prélecture automatique du lien ne consomme pas le jeton. Un profil invité reste en attente tant que la personne n’a pas terminé l’activation avec succès, y compris la définition du mot de passe. Une session provisoire issue du lien sert uniquement à terminer ce parcours. Si Auth aboutit mais que la mise à jour du profil échoue, reprendre l’activation sans ouvrir l’accès métier. Exclure les jetons des journaux HTTP, y compris ceux de Nginx. Tester les liens de bout en bout. [Modèles de liens Auth](https://supabase.com/docs/guides/auth/auth-email-templates#redirecting-the-user-to-a-server-side-endpoint) Création et invitation sont réservées à l’administration, et l’activation et la réinitialisation utilisent des liens temporaires à usage unique. Si l’invitation échoue après création partielle, reprendre le compte à la même adresse sans le dupliquer ni l’activer par erreur. Le premier administrateur est initialisé via une procédure technique privée. [Supabase autohébergé](https://supabase.com/docs/guides/self-hosting/docker)

### AD-3 — Dépôt durable et reprise

- **Binds** — FR-1 à FR-3, H1, H3, H8. **Prevents** — Une référence affichée trop tôt ou deux demandes créées pour le même clic.
- **Rule** — L’interface et le serveur partagent les règles des six champs. Le serveur vérifie la catégorie active au moment de la transaction. La base enregistre dans une même opération la demande Nouvelle, son premier événement et l’email à envoyer. Le formulaire conserve une clé secrète propre à cet envoi. La base impose l’unicité de cette clé. Une répétition au contenu identique retrouve la référence existante avant la vérification du quota des nouveaux dépôts ou de l’état de la catégorie. Une même clé associée à un contenu différent est refusée. Un dépôt volontaire distinct reçoit sa propre clé. Une référence seule ne permet aucune lecture privée. Les limites anti-abus sont communes à toutes les instances du serveur et tiennent compte des réseaux partagés. Valeurs de départ H8. Cinq nouveaux dépôts par IP sur dix minutes et restriction temporaire après dix échecs de connexion sur quinze minutes, y compris si plusieurs IP visent le même compte. Vérifier que le port Auth et ses chemins directs sont inaccessibles depuis l’extérieur. Les protections s’appliquent également aux appels directs aux opérations de connexion exposées par Next.js.

### AD-4 — Traitement, historique et catégories

- **Binds** — FR-5 à FR-9, FR-11, UX A-7. **Prevents** — Un statut modifié sans trace ou la réponse d’une personne écrasée par une autre.
- **Rule** — Dépôt original en lecture seule. Les quatre transitions du PRD sont les seules admises. Le serveur compare le numéro de version affiché avec celui en base. Si la version a changé, il demande un rechargement et garde la saisie dans le formulaire courant. En cas de réussite, statut, version et événement avec commentaire sont enregistrés ensemble. Le commentaire peut être absent vers En cours et doit contenir du texte vers Traitée. La limite provisoire est de 1 000 caractères, sans troncature. L’historique est chronologique et reçoit uniquement de nouveaux événements en usage normal. La base fournit un ordre stable du plus récent au plus ancien et des pages de 25. La recherche couvre la référence exacte, le fragment d’objet et le nom sans distinction de majuscules. Les filtres combinent statut, catégorie et dates de réception inclusives en heure de Paris. La liste propose une vue Nouvelle et En cours, refuse une période inversée et affiche un état sans résultat. Les critères et la page restent appliqués au retour du détail conformément à l’UX. Le contenu du dépôt et des commentaires s’affiche comme du texte. Dans les catégories, un seul nom actif est autorisé après normalisation, et une opération concurrente ne peut désactiver la dernière catégorie active.

### AD-5 — Email indépendant de la demande

- **Binds** — FR-3, H4, H10. **Prevents** — Une demande perdue pendant une panne email ou plusieurs relances pour une seule commande.
- **Rule** — Une file persistante en base conserve le travail à faire même entre deux exécutions. Une tâche planifiée sur le VPS réveille la brique chaque minute et inclut une alerte si la file prend du retard. La base réserve atomiquement un seul envoi actif par demande, que l’opération soit automatique ou manuelle. Le compteur automatique augmente une seule fois par tentative logique. La prochaine exécution reprend les tâches manquées ou interrompues selon leur état en base. Nova Services déclenche au plus trois tentatives automatiques dans les 24 heures du dépôt, premier appel inclus. Les reprises techniques du prestataire sont suivies séparément. Tout nouvel envoi attend la fin confirmée de l’envoi précédent. Une reprise automatique exige un échec confirmé. Le dernier échec ou l’échéance sans résultat final déclenche l’alerte interne. Si le prestataire poursuit l’acheminement à l’échéance, conserver le suivi et le blocage des nouveaux déclenchements. La relance manuelle vérifie l’adresse initiale et l’état courant, et exige une nouvelle action explicite de l’administrateur. Elle garde le même numéro de demande et ne remet pas le compteur automatique à zéro. Chaque commande manuelle a sa propre clé. En cas de répétition, elle retrouve le résultat de la même opération. Une nouvelle tentative lit le contact de support courant. Le même identifiant interne et le résultat déjà enregistré sont réutilisés pour chaque répétition. Une tentative au résultat incertain bloque les envois concurrents jusqu’à sa réconciliation. L’API TEM n’offre pas de garantie d’idempotence documentée. Conserver l’identifiant renvoyé par TEM. Si la réponse est perdue, rapprocher les résultats du prestataire par adresse initiale, référence dans l’objet et fenêtre horaire, en excluant les identifiants déjà attribués. Garder l’envoi en attente si ce rapprochement est ambigu. Une absence de preuve n’autorise pas un renvoi automatique. En cas d’incertitude persistante, alerter et transmettre la décision sur l’envoi au responsable technique. Pour le dépôt concerné, E02 expose la référence, le contact de support et l’état d’envoi prévu par l’UX. Il n’existe aucun accès public par la seule référence. Dans E06, seuls les administrateurs consultent les tentatives et résultats. Le corps du message et les secrets restent hors de cet écran. Le statut et la référence sont conservés et le traitement peut suivre son cours même si l’envoi est en échec ou en attente. Distinguer la demande enregistrée, l’acceptation de l’email par le prestataire, le résultat d’acheminement annoncé par ce dernier et la réception vérifiée dans la boîte de test. [API TEM et suivi des emails](https://www.scaleway.com/en/developers/api/transactional-email/emails)

### AD-6 — Erreurs, données personnelles et exploitation

- **Binds** — NFR-1 à NFR-7, H9 à H11. **Prevents** — Des données privées dans les messages d’erreur ou une restauration qui revient sur une suppression.
- **Rule** — Côté écran, un message en français explique la prochaine action et conserve les saisies quand prévu par l’UX. Côté serveur, les erreurs ont un code stable et un identifiant de diagnostic. E09 distingue une session expirée, un compte désactivé et un accès interdit. Chaque état reprend l’action prévue par l’UX sans divulguer de données privées. Une demande introuvable relève d’E06 et n’est signalée qu’après avoir vérifié l’accès à l’espace des demandes. Les journaux applicatifs PostgreSQL réservés à la technique distinguent diagnostic et sécurité, avec la version déployée et les métadonnées utiles. Un journal local de taille limitée conserve les erreurs techniques quand la base est indisponible. Les durées provisoires H11 sont de 30 jours pour le diagnostic, six mois pour la sécurité et douze mois après le dernier passage à Traitée pour les demandes traitées. Les descriptions, commentaires, mots de passe, jetons et adresses complètes restent hors des journaux. Le support oriente les demandes relatives aux données personnelles vers le responsable du traitement. Ce responsable vérifie l’identité et autorise l’intervention. L’exploitation effectue et trace l’intervention avec un minimum d’information, puis en communique le résultat au responsable. Le registre des suppressions et des retraits ou diminutions de droits est conservé sur une infrastructure approuvée selon AD-7, indépendamment de la sauvegarde restaurée. Une intervention interrompue est reprise à partir de ce registre.

  Pendant une restauration, l’accès des utilisateurs et les envois restent fermés. Avant réouverture, réappliquer les suppressions, désactivations et réductions de droits qui ont suivi le point restauré. Si les traces sont incomplètes, maintenir l’accès fermé jusqu’à revalidation explicite des comptes et droits concernés. Rapprocher les envois restaurés avec les résultats du prestataire avant de rouvrir l’envoi. Appliquer AD-5 aux envois dont le résultat reste incertain. Tenir la revue mensuelle des demandes ouvertes sans changement depuis 90 jours, distincte des rétentions provisoires à confirmer. Le support de premier niveau aide à l’usage et transmet au responsable technique les blocages, pannes et suspicions de fuite. L’équipe technique traite la sécurité, les accès, les alertes, les sauvegardes et les mises en service. Le responsable et son remplaçant reçoivent les alertes et mesurent le délai réel. Avant le pilote, tenir à jour les guides d’assistance, d’incident, de sauvegarde, de restauration et de mise en service, puis effectuer un exercice d’incident. Une personne comprend, relit et vérifie par des tests toute production de l’IA avant intégration.

### AD-7 — Préférence UE et garanties de traitement et de transfert [ADOPTED]

- **Binds** — Hébergement, base de données, sauvegardes, traitements, prestataires techniques et envoi d’emails, dont FR-3 et NFR-1 à NFR-7. **Prevents** — Un traitement ou un transfert confié à un prestataire sans garanties documentées.
- **Rule** — Nova Services privilégie l’hébergement dans l’Union européenne pour l’application, la base et les sauvegardes. Avant tout usage réel, documenter la conformité RGPD des prestataires, leurs lieux de traitement et de support, leurs sous-traitants et leurs garanties. Pour les transferts hors UE, vérifier le mécanisme applicable, les garanties contractuelles et les mesures complémentaires si nécessaires. La vérification couvre l’envoi des emails, les sauvegardes et les outils d’exploitation. [CNIL et transferts hors UE](https://www.cnil.fr/fr/cnil-direct/question/transferer-des-donnees-personnelles-hors-de-lunion-europeenne-cest-possible) La boîte personnelle que le demandeur choisit relève de son propre choix et reste hors de ce périmètre. Sa localisation ne sert pas de critère pour refuser un dépôt ou l’envoi de sa confirmation.

## Hébergement, sauvegardes et coût

**Production.** Un VPS OVHcloud en France héberge l’application et la base. Les archives chiffrées et l’envoi d’emails utilisent Scaleway Paris. La sonde externe tourne à Amsterdam. Le déploiement garde les composants Supabase nécessaires à Auth et PostgreSQL. Les services non utilisés, par exemple la diffusion en temps réel et le stockage de fichiers Supabase, sont désactivés. Sur un seul VPS, une panne arrête temporairement le service. Un responsable technique doit installer les correctifs, suivre les alertes, tester les sauvegardes et savoir redémarrer sur une autre machine approuvée selon AD-7. [VPS en France et en UE](https://docs.ovhcloud.com/fr/guides/bare-metal-cloud/virtual-private-servers/vps-faq) · [Régions des sondes](https://www.scaleway.com/en/developers/api/serverless-jobs)

**Vérification RGPD avant choix définitif.** Les régions proposées sont dans l’UE et la politique TEM indique que contenus, métadonnées, journaux et sauvegardes TEM sont traités en France. Avant souscription ou usage réel, obtenir et consigner les engagements de localisation de chaque prestataire technique selon AD-7. Inclure les sauvegardes intégrées, les accès de support et les sous-traitants, ainsi que le canal d’alerte, la gestion du domaine et du certificat HTTPS. Garder les services de données sur le réseau privé et désactiver la télémétrie applicative externe. TEM conserve des métadonnées d’envoi, dont des adresses, tant que le domaine reste actif. Avant le pilote, établir et tester la procédure de suppression auprès de Scaleway selon Q-4. Si les durées ou délais obtenus ne conviennent pas, revoir le prestataire. [OVHcloud et localisation](https://www.ovhcloud.com/fr/personal-data-protection/faq/) · [Politique de localisation TEM](https://www.scaleway.com/en/docs/transactional-email/reference-content/data-privacy/) · [Sous-traitants Scaleway](https://www.scaleway.com/en/subprocessorlist/)

**Développement, recette et publication.** Utiliser des données fictives en local et un environnement de recette séparé lorsque nécessaire. Les tests, courriels capturés et installations de recette utilisent leurs propres secrets. Exécuter les vérifications depuis une machine approuvée selon AD-7. Tout service hébergé ajouté à cette chaîne devra satisfaire AD-7. La publication associe le logiciel à un commit et s’exécute depuis une machine d’administration approuvée selon AD-7. Après chaque publication, vérifier le dépôt, l’email, la connexion et la lecture d’une demande avec un scénario et des destinataires de test maîtrisés. Un retour à la version précédente conserve la base récente. Les modifications de structure restent compatibles avec les deux versions pendant la transition. Les configurations et secrets de production résident sur l’infrastructure approuvée selon AD-7.

**Sauvegarde et reprise.** Une tâche du VPS exporte un point cohérent de PostgreSQL deux fois par jour, chiffre le fichier puis le dépose dans un espace privé Scaleway distinct. Retenir 30 jours avec protection contre l’effacement et expiration. L’export inclut les données métier, les comptes Auth et leurs mots de passe hachés, les rôles et les changements de structure. La procédure de reprise documente séparément les réglages et secrets nécessaires à la reconstruction. La clé de déchiffrement reste séparée du compte qui écrit les archives. Tester une restauration isolée sur une infrastructure approuvée selon AD-7, avec tous les emails coupés. Vérifier en particulier la connexion, les droits, les purges et l’historique, puis mesurer l’âge du point restaurable. Le PRD vise au plus 24 heures de perte de données et un jour ouvré pour rétablir les fonctions essentielles à partir de la prise en charge technique. [Sauvegarde et restauration Supabase autohébergé](https://supabase.com/docs/guides/self-hosting/docker) · [Protection de l’archive](https://www.scaleway.com/en/docs/object-storage/how-to/use-object-lock/)

**Surveillance.** Une tâche Scaleway à Amsterdam vérifie toutes les cinq minutes la santé de l’application, le retard de la file d’envoi et le dernier point sauvegardé, à partir de réponses sans données métier. Chaque échec d’email définitif crée une alerte interne enregistrée. Le canal d’alerte privé reste indépendant du service d’envoi des confirmations, et le titulaire et son remplaçant doivent pouvoir recevoir l’alerte. Le PRD demande de mesurer moins de 15 minutes entre la survenue de l’incident injecté et la réception de l’alerte. L’exercice doit inclure la détection, l’acheminement et la réception. [Planification des tâches](https://www.scaleway.com/en/docs/serverless-jobs/how-to/manage-job-triggers/)

| Poste | Démarrage HT, tarifs consultés le 19 novembre 2026 |
|---|---|
| OVHcloud VPS-3 2027, 6 cœurs virtuels, 12 Go et 100 Go SSD | À partir de **10,40 €/mois**. Vérifier le prix exact en France, les conditions d’engagement et les éventuels frais au panier. [Tarif VPS](https://www.ovhcloud.com/fr/vps/configurator/) |
| Scaleway TEM Essential | **300 emails inclus par mois**, puis **0,25 € par 1 000 emails supplémentaires**. Prévoir par exemple jusqu’à 1 €/mois au tarif affiché pour 3 000 envois. Le débit autorisé est à vérifier au pilote. [Tarif TEM](https://www.scaleway.com/en/transactional-email-tem/) · [Conditions d’envoi](https://www.scaleway.com/en/docs/transactional-email/concepts/) |
| Stockage des archives et sonde Scaleway | Provision de **1 à 5 €/mois**. À titre indicatif, 10 Go coûtent environ 0,16 €/mois de stockage seul. Les sondes courtes peuvent tenir dans le quota de calcul inclus. [Stockage](https://www.scaleway.com/en/pricing/storage/) · [Calcul](https://www.scaleway.com/en/pricing/serverless/) |
| Vérifications locales | **0 €** de service supplémentaire si elles s’exécutent sur une machine d’administration existante approuvée selon AD-7. |

**Budget de travail : 15 à 25 € HT par mois pour l’infrastructure de départ.** Les postes chiffrés représentent environ 11,40 à 16,40 € par mois au tarif de départ. La fourchette de travail ajoute une marge pour le prix réel au panier et les premiers écarts de consommation. Domaine, service d’alerte supplémentaire éventuel, temps de maintenance et taxes sont en sus. Une machine de recette ou de restauration qui tourne tout le mois ajoute le prix d’un deuxième VPS. Un passage au VPS-4 débute à 19,96 € HT/mois pour le serveur seul. Réexaminer le chiffrage si le quota ou le débit email, le stockage des archives ou les mesures de charge dépassent le scénario, ou si la disponibilité demandée impose un deuxième serveur. [Tarifs VPS et options](https://www.ovhcloud.com/fr/vps/)

## Capability Map · Couverture du PRD

| Besoin | Brique et décision |
|---|---|
| FR-1 à FR-3 · Dépôt, confirmation et relances | Dépôt et notifications · AD-1, AD-3, AD-5, AD-7 |
| FR-4 et FR-10 · Accès et comptes | Comptes et accès · AD-1, AD-2, AD-6 |
| FR-5 à FR-9 · Liste, recherche et traitement | Demandes et traitement · AD-1, AD-4 |
| FR-11 · Paramètres | Paramètres métier · AD-2, AD-4 |
| NFR-1 à NFR-7 · Sécurité, performance, déploiement, incidents, restauration, données et support | Règles communes et exploitation · AD-1 à AD-7 |

## Correspondance des écrans UX avec les briques

| Écran UX | Brique responsable | Autres briques et règles |
|---|---|---|
| E01 · Déposer une demande | Dépôt public | Paramètres métier fournit les catégories actives et le contact. AD-3, AD-4. |
| E02 · Confirmation | Dépôt public | Notifications fournit l’état du seul envoi concerné. Paramètres métier fournit le contact. AD-3, AD-5, AD-7. |
| E03 · Connexion | Comptes et accès | Paramètres métier fournit le contact. AD-2, AD-3. |
| E04 · Activation et récupération | Comptes et accès | Le prestataire d’envoi expédie les liens à usage unique. AD-2, AD-7. |
| E05 · Demandes | Demandes et traitement | Comptes et accès vérifie la session et fournit la déconnexion. AD-1, AD-2, AD-4. |
| E06 · Détail et traitement | Demandes et traitement | Notifications fournit le suivi et la relance aux administrateurs. AD-1, AD-4, AD-5. |
| E07 · Utilisateurs | Comptes et accès | Les invitations et demandes de réinitialisation passent par le service email des comptes. AD-2, AD-7. |
| E08 · Paramètres | Paramètres métier | Comptes et accès réserve les opérations aux administrateurs actifs. AD-2, AD-4. |
| E09 · Accès indisponible | Comptes et accès | Toutes les briques appliquent les mêmes refus sans afficher de contenu privé. AD-1, AD-2, AD-6. |

## Réponses retenues

- **Budget.** Encore ouvert. La fourchette est une estimation, et le coût d’ouverture sera recalculé au prix du panier et selon les choix de domaine, de support et de surveillance.
- **Taille.** Scénario provisoire H10 confirmé comme base de vérification, avec **20 personnes internes simultanées et 10 000 demandes conservées**. Les 10 000 demandes représentent un stock. Les dépôts publics sont sans compte et leur cadence reste à mesurer.
- **Localisation.** AD-7 confirme la préférence UE et la vérification des garanties RGPD et des transferts, y compris pour l’expédition des emails. La boîte personnelle du demandeur reste libre. Les prestataires proposés restent à approuver après vérification des garanties.

## Hypothèses de démarrage

- **Usage email.** Calcul sur un exemple de 3 000 envois mensuels au maximum, incluant confirmations, reprises et emails de compte. Cette valeur budgétaire reste distincte des quotas du prestataire et du stock de demandes.
- **Disponibilité.** Un seul VPS de production et une recette locale ou temporaire. Le délai de reprise reste à démontrer avec un responsable technique et son remplaçant.
- **Conditions d’exploitation.** Domaine d’envoi disponible et équipe d’administration avec des accès approuvés selon AD-7. Le canal d’alerte privé et son coût restent à confirmer.

## Deferred · Points à vérifier avant usage réel

- Confirmer le budget engagé, l’effectif réel, la cadence des dépôts, le domaine d’envoi et le dossier de localisation des prestataires. Définir le canal de secours, le traitement des données et les durées définitives selon Q-1 à Q-5 du PRD.
- Tester les accès des quatre profils, y compris les requêtes directes et les comptes désactivés. Vérifier les limites H8, l’invitation, la réinitialisation, l’idempotence, les relances concurrentes et les différences entre acceptation et réception des emails.
- Mesurer séparément liste, recherche et détail avec la cible de 95 % sous deux secondes, et le dépôt avec 95 % sous trois secondes. Exécuter les tests du PRD avec au moins 100 mesures par type d’opération et les trois parcours au clavier à 360 et 1 280 px, avant le pilote de deux semaines.
- Exercer la sauvegarde, la restauration, les notifications d’incident et le retour de version. En recette, vérifier que 1 000 caractères suffisent aux commentaires attendus. Le schéma détaillé, les index définitifs et les modalités de déploiement seront fixés lors de la réalisation.
