# Nova Services — Préparation du VPS

Mamod a retenu **OuiHeberg VPS Linux 04G à Marseille**, Ubuntu 24.04 LTS x64, KVM, 2 vCores, 4 Go de RAM et 45 Go NVMe, à 7 € TTC par mois sans engagement, IPv4 incluse. Le serveur exécute Next.js derrière Nginx et les tâches de Nova. PostgreSQL et Auth restent dans Supabase. Les commandes de préparation initiale, d’accès SSH, de pare-feu, de Docker et de HTTPS figurent dans le [guide OuiHeberg](4-ouiheberg-configuration.md).

## Étude antérieure · VPS-1 Local Zone Madrid

L’offre relevée par Mamod est un VPS-1 LZ 2027, Ubuntu 26.04, 2 vCore, 4 Go de RAM, 40 Go NVMe et 500 Mbit/s, à 5,49 € HT par mois sans engagement. Le dimensionnement correspond à celui retenu pour Next.js seul. La capacité effective, la localisation contractuelle et le prix au panier restent à vérifier. Madrid est dans l’Union européenne. La décision d’architecture désigne actuellement un VPS en France.

Docker documente la prise en charge d’Ubuntu 26.04 et Ubuntu fournit Nginx 1.28. L’image Next.js utilise son propre environnement Debian et Node.js. Le proxy, les minuteurs et les connexions Supabase restent applicables en principe. Le précontrôle cible reste nécessaire. [Systèmes pris en charge par Docker](https://docs.docker.com/engine/install/ubuntu/#os-requirements) · [Paquet Nginx Ubuntu 26.04](https://packages.ubuntu.com/resolute/nginx)

OVHcloud documente une restriction Docker sur les VPS Local Zone. Le guide consacré aux images préinstallées indique que l’image Docker n’est pas disponible, et le guide général d’installation Docker ne qualifie pas précisément le modèle Local Zone. Avant toute commande de cette variante, demander à OVHcloud une confirmation écrite de la prise en charge de Docker Engine et Compose installés manuellement sur **VPS-1 LZ 2027 Madrid avec Ubuntu 26.04**. Si la réponse est négative ou ambiguë, privilégier un VPS standard qui permet de conserver Docker Compose. [FAQ Local Zone OVHcloud](https://www.ovhcloud.com/es-es/vps/) · [Images préinstallées](https://docs.ovhcloud.com/en/guides/bare-metal-cloud/virtual-private-servers/apps-first-steps) · [Installation Docker sur VPS](https://docs.ovhcloud.com/en/guides/bare-metal-cloud/virtual-private-servers/install-docker-on-vps)

Si Madrid est retenu après accord, relever l’IPv4 publique et ajouter un enregistrement IPv6 uniquement si l’adresse correspondante est fournie et testée. Vérifier depuis l’extérieur les ports 80 et 443 de Nginx, ainsi que l’absence d’accès au port d’application. Depuis le VPS, vérifier TLS vers Supabase, HTTPS vers TEM et Healthchecks, ainsi que le stockage externe une fois qualifié. La sauvegarde standard du VPS peut servir à la reprise de l’hôte. La sauvegarde externe protégée de Supabase relève toujours de 4.7.

Le 16 décembre, le test local du paquet Nginx 1.28.3 d’Ubuntu 26.04 a validé la syntaxe du modèle VPS et ses fichiers de proxy et de journalisation, avec un certificat fictif. Le nouvel inventaire a été exécuté sur WSL et a correctement signalé l’absence de Docker, Compose et Nginx installés. Un banc simulé a ensuite passé les versions compatibles, refusé un Compose trop ancien et vérifié que le contrôle ne consulte pas un moteur Docker distant. Aucun service n’a été installé ou démarré.

## Étude antérieure · Scaleway DEV1-M à Paris 1

L’API publique Scaleway a répondu `available` pour le DEV1-M à Paris 1 et Paris 2 les 16 et 17 décembre 2026. Pour Paris 1, le catalogue confirme 3 vCPU x64 partagés, 4 Gio de mémoire et une capacité de 40 Go pour le SSD local. Le catalogue des images confirme Ubuntu 24.04 x64 (`ubuntu_noble`) pour le DEV1-M avec démarrage sur SSD local ou Block Storage. Cette vérification porte sur le catalogue public. Le stock, les quotas du projet et le récapitulatif restent à vérifier à l’ouverture du formulaire dans la console. [Fiche technique](https://www.scaleway.com/en/docs/instances/reference-content/instances-datasheet/#dev1-m) · [Disponibilité par zone](https://www.scaleway.com/fr/product-availability-by-region/) · [Catalogue d’images](https://www.scaleway.com/en/developers/api/marketplace)

**Coût de l’hébergement Next.js pour 730 heures**, prix publics HT, à l’usage, sans Savings Plan.

| Poste | Tarif jusqu’au 31 décembre 2026 | Équivalent mensuel | Tarif à compter du 1er janvier 2027 | Équivalent mensuel |
|---|---:|---:|---:|---:|
| DEV1-M | 0,020196 €/h | 14,74 € | 0,022519 €/h | 16,44 € |
| SSD local, 40 Go | 0,000049 €/Go/h | 1,43 € | 0,000054 €/Go/h | 1,58 € |
| Une IPv4 flexible | 0,005 €/h | 3,65 € | 0,005 €/h | 3,65 € |
| **Total** | **0,027156 €/h** | **19,82 €** | **0,029679 €/h** | **21,67 €** |

Le total est arrondi après addition. Avec un mois de 31 jours, le total au nouveau tarif est **22,08 € HT**. Le trafic sortant standard est inclus. Le chiffrage concerne l’Instance, son volume et son IPv4. Les services existants Supabase, TEM et Object Storage restent facturés séparément selon leur usage. Le volume et l’IPv4 peuvent continuer à être facturés à l’arrêt de la machine. À la fin de la recette, vérifier les ressources restantes dans la console avant de décider de leur conservation ou de leur suppression. [Tarifs Instances](https://www.scaleway.com/fr/tarifs/virtual-instances/) · [Tarifs réseau](https://www.scaleway.com/fr/tarifs/network/) · [Hausse annoncée](https://www.scaleway.com/en/blog/navigating-the-hardware-supercycle-and-impact-on-scaleway-pricing/) · [Facturation des Instances](https://www.scaleway.com/en/docs/instances/reference-content/understanding-instance-pricing/)

**Paramètres dans la console.** Dans le projet `nova-services`, ouvrir **Compute → CPU & GPU Instances → Create Instance → Create CPU Instance**. Sélectionner **PAR-1 → Development → DEV1-M**, l’image **Ubuntu 24.04 LTS x64**, puis un volume de démarrage **Local SSD, 40 Go** et **une IPv4 flexible**. Choisir la facturation à l’usage sans engagement, une clé SSH publique déjà approuvée et le nom proposé `nova-services-recette`. La configuration proposée se limite à une Instance et à ces trois ressources facturées. Si le SSD local est indisponible dans la console, le même DEV1-M avec **Block Storage 5K, 40 Go** coûte **22,19 € HT** pour 730 h au tarif actuel et **24,26 € HT** à compter du 1er janvier. Vérifier le total affiché et s’arrêter au récapitulatif tant que l’achat reste en attente d’accord. [Création d’une Instance](https://www.scaleway.com/en/docs/instances/quickstart/) · [Tarifs du stockage](https://www.scaleway.com/fr/tarifs/storage/)

**Paramètres réseau après accord.** Associer un groupe de sécurité dédié à cette Instance avec suivi des connexions, trafic entrant bloqué par défaut, TCP 22 limité à l’adresse ou au réseau d’administration approuvé, TCP 80/443 ouverts une fois la publication autorisée. Garder les sorties nécessaires aux mises à jour et aux services existants. Publier le port 3000 exclusivement via le lien local prévu dans Compose. Conserver Nginx comme entrée publique. Une IPv6 dans le DNS peut être ajoutée si elle est configurée et testée séparément. [Groupes de sécurité Scaleway](https://www.scaleway.com/en/docs/instances/how-to/use-security-groups/) · [Docker sur Ubuntu](https://docs.docker.com/engine/install/ubuntu/)

**Réutilisation des fichiers de publication.** Exécuter le précontrôle Linux déjà prévu (`bash scripts/exploitation/precontrole-vps.bash`) après installation autorisée. Les fichiers Dockerfile, Compose, Nginx et les minuteurs existants s’appliquent à Ubuntu 24.04 x64. La vérification réelle du certificat, du port local, des connexions sortantes, des délais et du retour de version a lieu sur la cible. La sauvegarde des données Supabase reste la story 4.7. Le disque local abrite le système et le service web et se reconstruit avec les fichiers de publication, les images de version et la configuration privée.

## Ordre de mise en service et responsabilités

| Ordre | Travail technique | Intervention de Mamod |
|---|---|---|
| 1 · Version | Vérifier les fichiers retenus, puis identifier le commit de référence une fois autorisé. La recette utilisera cette version. | Autoriser séparément le commit et l’envoi à GitHub selon le mode de transfert retenu. |
| 2 · Serveur | Contrôler dans la console OuiHeberg le VPS Linux 04G choisi, Marseille, Ubuntu 24.04 et les caractéristiques livrées. | Confirmer l’accès au VPS Nova et à sa console de secours. |
| 3 · Accès et configuration | Préparer Ubuntu, Docker, Nginx, les accès d’administration, le nom web, les connexions Supabase et le profil d’export. Vérifier les migrations déjà appliquées sur le projet existant. | Donner l’accès technique nécessaire et saisir les secrets hors dépôt si les comptes sont sous ton contrôle. Valider le nom web. |
| 4 · Publication d’essai | Après accord, préparer le DNS et HTTPS, construire l’image identifiée et vérifier le cloisonnement. Préparer deux images compatibles pour démontrer le retour de version. Garder les tâches d’envoi désactivées avant la recette ciblée. | Autoriser explicitement la publication d’essai sur données fictives. |
| 5 · Recette groupée | Tester les accès, l’adresse observée par Nginx, les journaux, les temps de réponse et le retour de version. Exercer l’alerte et restaurer l’archive protégée en environnement isolé. | Vérifier le dépôt fictif, le suivi, l’email ciblé et les notifications d’alerte dans une seule séance, selon l’état des services. |
| 6 · Remise | Verser au dossier la version, l’URL, les preuves et les écarts. Le contrôle Scaleway et l’export Supabase peuvent avancer en parallèle dès que les accès dédiés sont disponibles. | Décider de la remise sur données fictives. |

## Préparer la cible après autorisation d’achat

- Ubuntu 24.04 x64 sur OuiHeberg, Nginx, Docker Engine 28 ou ultérieur et Compose 2.30 ou ultérieur. Réserver SSH aux personnes habilitées. Ouvrir 80 et 443 lors de l’étape de publication prévue dans le guide OuiHeberg. Contrôler depuis l’extérieur que le port Next.js 3000 est fermé. Le service Compose publie ce port uniquement sur `127.0.0.1`. [Ports Docker](https://docs.docker.com/engine/network/port-publishing/) · [Fichier d’environnement Compose](https://docs.docker.com/reference/compose-file/services/#env_file)
- Réserver le nom web de démonstration. Après autorisation de publication, obtenir le certificat HTTPS avant d’activer l’hôte TLS définitif. Pour le premier certificat, servir uniquement la section HTTP et son répertoire de validation `/var/www/nova-acme`, sans activer les blocs TLS. Après émission, activer le modèle Nginx complet avec le nom approuvé à la place de `nova-recette.example.invalid`. Conserver cette route HTTP pour le renouvellement. Copier `nginx-nova-proxy.conf` vers `/etc/nginx/nova/proxy.conf` et charger `nginx-nova-journal.conf` depuis la section `http` avant le site Nova. Vérifier `sudo nginx -t` et le renouvellement du certificat avant la remise.
- Séparer les fichiers. `/etc/nova/deploiement.env` contient la version complète de Git, l’URL et la clé publiable Supabase ainsi que `NOVA_BACKUP_RECEIPT_GID` (groupe du service de sauvegarde sur l’hôte). `/etc/nova/web.env` est privé et suit `.env.example`. Saisir les valeurs au format `NOM=valeur` sans guillemets d’enrobage, avec un accès limité aux personnes habilitées. Les secrets ne sont pas utilisés pendant la compilation. Laisser `NOVA_EMAIL_ENABLED=0` et `NOVA_AUTH_EMAIL_ENABLED=0` jusqu’à l’autorisation du contrôle ciblé. Utiliser uniquement des comptes et des données fictifs.
- Déposer le certificat d’autorité Supabase officiel dans `/etc/nova/supabase-ca.pem`, lisible dans le conteneur. Dans les quatre URL de connexion, garder `sslmode=verify-full` et remplacer la valeur de `sslrootcert` par `/run/nova-certs/supabase-ca.pem`. Le précontrôle local a confirmé qu’un certificat d’autorité explicite est configuré pour les quatre usages actuels. Utiliser une URL Auth HTTPS côté serveur et vérifier que les liens Auth pointent vers le nom web autorisé.
- Préparer `/var/lib/nova-backup/receipts` comme répertoire dédié, propriétaire et groupe du service `nova-backup`, mode 0750. La sauvegarde utilisera `NOVA_MONITOR_BACKUP_RECEIPT=/var/lib/nova-backup/receipts/receipt.json` sur l’hôte. Le conteneur reçoit uniquement ce répertoire en lecture seule et son groupe dédié. Conserver les clés de stockage, de déchiffrement et l’accès d’export hors du conteneur web. Activer le minuteur existant après qualification du stockage et de l’export Supabase. Healthchecks reste externe au VPS.

### Profil d’export Supabase sous WSL

Le certificat d’autorité public déjà utilisé par Nova est disponible dans `~/.config/nova-export/supabase-root.crt`. Le dossier appartient à `arago` en mode 0700, et le fichier est en mode 0600. La connexion existante utilise le pooler de session TCP 5432 avec `verify-full`. Aucun compte de connexion dédié à l’export n’a été trouvé. Le rôle `postgres` peut déléguer des droits sur Nova et sur les trois tables Auth requises, mais ne peut pas déléguer `USAGE` sur le schéma Auth. Sur les 27 tables Auth relevées, 16 ont un droit de lecture délégable par ce rôle. [Procédure d’export Supabase](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)

**Demande à transmettre au support Supabase**

> Nous cherchons une méthode prise en charge pour exporter chaque jour les données du schéma Nova et les données Auth nécessaires à une restauration isolée, avec un compte dédié à l’export et des connexions sous TLS vérifié. PostgreSQL est géré par Supabase. Notre rôle postgres peut déléguer SELECT sur auth.users, auth.identities et auth.sessions et 16 des 27 tables Auth, mais ne détient pas USAGE WITH GRANT OPTION sur auth et ne peut pas prendre le rôle propriétaire de ce schéma. L’accès USAGE n’est pas public. Quelle procédure permet un export complet du périmètre et une restauration compatible avec le service Auth géré, sans donner de privilèges globaux au compte de sauvegarde ? Si un compte dédié n’est pas prévu, indiquez la méthode prise en charge pour automatiser une copie externe protégée et rétablir les comptes, rôles et réglages nécessaires. Les secrets et les données seront conservés hors du ticket.

Sélectionner le projet Nova de recette dans le formulaire de support. Le support doit confirmer le périmètre autorisé ou une méthode d’export adaptée avant la création du profil. [Support Supabase](https://supabase.com/support)

**Méthodes documentées par Supabase et décision pour Nova**

| Méthode | Apport | Suite pour le challenge |
|---|---|---|
| Export logique avec la CLI Supabase ou les clients PostgreSQL | Produit un fichier transférable vers le stockage externe. La commande CLI par défaut exclut les schémas gérés et ne suffit pas à elle seule. Le guide de migration distingue données, structure et rôles, et Supabase documente la possibilité de transférer les comptes Auth et les empreintes des mots de passe. | Option à qualifier avec le support pour l’identité d’export et le périmètre Auth. Chiffrer avant transfert, vérifier l’inventaire et exercer la restauration isolée. Configurer séparément les paramètres Auth, les clés du projet et les mots de passe des rôles SQL personnalisés. [CLI](https://supabase.com/docs/reference/cli/supabase-db-dump) · [Migration Auth](https://supabase.com/kb/troubleshooting/migrating-auth-users-between-projects) · [Guide de restauration](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) |
| Sauvegardes quotidiennes gérées | Supabase fournit des points de restauration sur les offres payantes. La conservation documentée est de 7 jours pour Pro, 14 pour Team et jusqu’à 30 pour Enterprise. Les sauvegardes physiques ne sont pas directement téléchargeables. | Complément de reprise éventuel. Le challenge demande une archive autonome dans un stockage externe protégé pendant 30 jours. [Sauvegardes de base](https://supabase.com/docs/guides/platform/backups) |
| Restaurer vers un nouveau projet Supabase | Procédure bêta avec sauvegardes physiques et offre payante. Elle crée une copie isolée avec données, rôles, permissions et comptes Auth. Les réglages Auth et clés API restent à configurer. | Option de restauration à considérer si elle est déjà disponible et autorisée. Elle ne produit pas la copie externe à elle seule. Une restauration dans le projet source modifierait ses données. [Restauration vers un nouveau projet](https://supabase.com/docs/guides/platform/clone-project) |

Conserver Supabase géré et privilégier l’export logique avec les droits minimaux confirmés. Le rétablissement isolé doit réappliquer les suppressions et retraits de droits, garder les envois coupés et vérifier que les anciennes sessions ne rouvrent pas les comptes retirés. L’éligibilité du projet aux sauvegardes gérées reste à confirmer dans le tableau de bord. Aucun changement de forfait n’est requis pour poursuivre les travaux locaux.

**Une fois le compte et ses droits confirmés**

1. Dans Supabase, ouvrir **Connect → Session pooler**. Relever le nom d’hôte, le port 5432 et la référence du projet. Utiliser le nom du compte dédié et la référence selon le format du pooler. L’identité de connexion de l’espace interne ou de la sonde ne sert pas à la sauvegarde.
2. Dans WSL, ouvrir `nano ~/.config/nova-export/pg_service.conf` et créer la section ci-dessous. Remplacer les valeurs entre chevrons. Le fichier ne contient aucun mot de passe.

   ```ini
   [nova_export]
   host=<hôte du pooler de session>
   port=5432
   dbname=postgres
   user=<rôle dédié>.<référence du projet>
   sslmode=verify-full
   sslrootcert=/home/arago/.config/nova-export/supabase-root.crt
   connect_timeout=6
   ```

3. Depuis la racine du dépôt dans WSL, lancer le précontrôle interactif avec le nouveau compte. `psql -W` masque la saisie.

   ```bash
   chmod 600 ~/.config/nova-export/pg_service.conf
   PGSERVICEFILE="$HOME/.config/nova-export/pg_service.conf" \
     PGSERVICE=nova_export psql -W --no-psqlrc --file=scripts/exploitation/precontrole-export-supabase.sql
   ```

4. Après un relevé conforme, placer le mot de passe dans le fichier privé du compte de sauvegarde en mode 0600. Indiquer ses chemins avec `PGSERVICEFILE` et `PGPASSFILE` dans la configuration privée de la tâche. Le lancement automatique utilisera alors la commande ci-dessous. [Fichier de mots de passe PostgreSQL](https://www.postgresql.org/docs/17/libpq-pgpass.html)

```bash
PGSERVICE=nova_export psql --no-password --no-psqlrc --file=scripts/exploitation/precontrole-export-supabase.sql
```

Le rapport couvre les schémas Nova et Auth. Attendre zéro table obligatoire absente, zéro lecture refusée et zéro lecture filtrée. Le script de sauvegarde refait le contrôle avec le même profil avant chaque export. Un écart arrête la tâche avant le dépôt et préserve le dernier reçu vérifié. Le contrôle ne lit aucune ligne métier. Confirmer également la reprise des rôles et des réglages Auth, inspecter l’inventaire et restaurer l’archive réelle en environnement isolé.

## Installer les dépendances après autorisation

Sur l’Ubuntu 24.04 x64 réservé à Nova, garder les entrées web fermées le temps de préparer Nginx et le certificat. Installer les paquets de base depuis les dépôts du système, puis ajouter le dépôt signé de Docker selon la procédure officielle. Après ajout du dépôt, installer Docker Engine et le module Compose. Conserver le moteur accessible sur la prise Unix locale. Le compte technique utilise une élévation explicite. L’accès au groupe `docker` donnerait des droits équivalents à root. [Installation Docker](https://docs.docker.com/engine/install/ubuntu/#install-using-the-apt-repository) · [Risque du groupe Docker](https://docs.docker.com/engine/install/linux-postinstall/#manage-docker-as-a-non-root-user)

```bash
sudo apt-get update
sudo apt-get install ca-certificates curl git nginx certbot age openssl
# Après ajout du dépôt Docker signé décrit dans le guide ci-dessus.
sudo apt-get install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo install -d -o root -g root -m 0700 /etc/nova
```

Le moteur Web utilise Node dans son image. Installer séparément Node.js 22 ou plus récent pour les tâches de l’hôte et vérifier le chemin `/usr/bin/node` attendu par les unités. Utiliser une distribution officielle vérifiée. Installer le client PostgreSQL compatible et l’AWS CLI pour la sauvegarde une fois le mode d’export et l’accès au stockage qualifiés. [Distributions Node.js](https://nodejs.org/en/download) · [Installation AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) · [Clients PostgreSQL sur Ubuntu](https://www.postgresql.org/download/linux/ubuntu/)

## Construire et vérifier après autorisation de publication

Depuis la racine du dépôt, relever les outils et les ressources de la machine avant la construction de l’image.

```bash
bash scripts/exploitation/precontrole-vps.bash
```

L’option `--initial` relève les ressources avant l’installation des dépendances. Le contrôle complet relève les versions de Docker Engine local, Compose, Nginx et Node.js et examine les écoutes du port 3000. Un code 1 signale un contrôle requis en écart. Les outils de sauvegarde sont inventoriés séparément. Le contrôle ne démarre aucun service et ne contacte pas les prestataires.

Depuis la racine du dépôt d’exploitation approuvé sur le VPS, avec les fichiers privés préparés. Mettre `/etc/nova/deploiement.env` en mode 0600, propriétaire root. Sur la première installation, y inscrire le commit complet qui sera activé. Préparer également l’image précédente, lorsqu’elle existe et que sa compatibilité avec le schéma et les réglages a été vérifiée.

```bash
read -r -p 'Commit complet approuvé : ' version_nova
sudo bash scripts/exploitation/version-nova.bash preparer "$version_nova"
sudo bash scripts/exploitation/version-nova.bash activer "$version_nova"
nova() { sudo docker compose --env-file /etc/nova/deploiement.env -f scripts/exploitation/compose.nova.yaml "$@"; }
nova ps
nova exec -T next node scripts/exploitation/verifier-connexions.mjs
sudo ss -lnt
```

La préparation construit l’image depuis une archive du commit choisi. L’activation utilise cette image locale, vérifie la version dans le conteneur et lit les catégories via le port local avant d’enregistrer le commit actif. Le contrôle distinct des quatre rôles Supabase reste requis. Depuis le PC de recette, vérifier le certificat, les refus d’accès, les en-têtes remplacés par Nginx et le petit échantillon de parcours. Ajouter seulement le contrôle email autorisé. [Recette groupée](4-cible-recette-groupee.md)

Pour l’exécution des tâches sur l’hôte, installer Node.js avec l’exécutable à `/usr/bin/node` et placer le dépôt d’exploitation à `/opt/nova-services`. La tâche de confirmation réutilise le lanceur HTTPS. Son fichier privé `/etc/nova/confirmation.env` contient uniquement l’origine web autorisée et le secret du lanceur. La tâche de sauvegarde utilise son fichier privé séparé. Après publication autorisée, et une fois ces fichiers privés configurés, installer les unités sans les activer.

```bash
sudo install -m 0644 scripts/exploitation/nova-{confirmation,backup,surveillance}.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
systemctl list-unit-files 'nova-*'
```

Le relevé doit indiquer les trois minuteurs installés. Activer au plus un minuteur de confirmation et seulement après accord sur les envois. Lancer l’exercice ciblé en mode recette, avec le destinataire autorisé. [Précontrôle de la tâche de confirmation](4-cible-recette-groupee.md)

Pour la surveillance, préparer `/etc/nova/surveillance.env` en mode 0600, propriétaire root. Renseigner l’origine HTTPS de la cible et le secret de sonde de la cible dans `NOVA_MONITOR_ORIGIN` et `NOVA_MONITOR_SECRET`. La version exacte vient de `/etc/nova/deploiement.env`. Dans Healthchecks, créer un contrôle dédié à la cible, distinct de **Nova Services - Recette technique (copy)**, avec période et tolérance de cinq minutes. Associer uniquement les destinataires autorisés. Garder le contrôle de recette en pause. L’URL UUID du nouveau contrôle reste limitée au fichier privé de la cible. [Configuration Healthchecks](https://healthchecks.io/docs/configuring_checks/)

Sur le VPS, après autorisation, saisir l’URL Ping du nouveau contrôle avec le script suivant. Il préserve les autres paramètres, refuse un fichier mal protégé et n’émet aucun signal.

```bash
sudo bash scripts/exploitation/configurer-url-healthchecks.bash
```

Avant activation, vérifier l’état sain de la sonde et la disponibilité du contact d’alerte. Un seul planificateur envoie les signaux pour ce contrôle. Healthchecks détecte aussi l’absence de signal si le VPS s’arrête. [Détection de l’absence de signal](https://healthchecks.io/docs/monitoring_cron_jobs/)

Après activation autorisée du minuteur, `systemctl list-timers nova-surveillance.timer` donne le prochain passage et `journalctl -u nova-surveillance.service -n 10 --no-pager` montre le dernier résultat et sa version. Réutiliser la recette du 16 décembre pour la story 2.2. Sur la cible, exercer l’alerte et le rétablissement avec la chaîne périodique de la version publiée pour satisfaire 4.6. [Recette Healthchecks du 16 décembre](4-6-4-7-sonde-et-sauvegarde.md#recette-réelle-healthchecks-du-16-décembre-2026)

Pour le retour arrière, conserver les deux images identifiées et faire vérifier leur compatibilité avec le même schéma et les mêmes réglages d’exécution. Le responsable technique informe le référent Nova Services, puis utilise le même lanceur avec le commit précédent. En cas d’échec de la vérification d’une activation, le lanceur essaie de rétablir l’image active jusque-là. Si le premier démarrage échoue, il tente d’arrêter le conteneur. En cas de retour automatique non vérifié, traiter la panne avec le guide d’exploitation et vérifier l’état avant toute autre tentative.

```bash
read -r -p 'Commit complet compatible à rétablir : ' version_precedente_nova
sudo bash scripts/exploitation/version-nova.bash activer "$version_precedente_nova"
```

Retracer ensuite la même demande fictive sur la même base. Relever le résultat avant de remettre la version de démonstration. Le changement de version vise uniquement le conteneur web.

L’essai local du paquet autonome a couvert la compilation de production, le démarrage, le formulaire, sa feuille de style, la page de connexion, le refus de la sonde sans secret et le chargement du contrôle PostgreSQL. Il a utilisé une configuration fictive sans base connectée et sans envoi.

La prise en main du VPS OuiHeberg, le build Docker, le certificat, les connexions depuis le VPS, l’alerte, la capacité et le retour arrière hébergé restent à vérifier.
