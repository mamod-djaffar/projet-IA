# Nova Services — Préparation du VPS-1

Mamod a validé le VPS-1 OVHcloud en France, au mois sans engagement. Le serveur exécute Next.js derrière Nginx et les tâches de Nova. PostgreSQL et Auth restent dans Supabase. L’achat et la publication demandent deux accords distincts. Le montant indicatif de 4,49 € HT par mois, l’absence de frais d’installation, la France et l’absence d’engagement seront contrôlés au panier avant achat. [Catalogue OVHcloud France](https://www.ovhcloud.com/fr/vps/vps-france/)

## Ordre de mise en service et responsabilités

| Ordre | Travail technique | Intervention de Mamod |
|---|---|---|
| 1 · Version | Vérifier les fichiers retenus, puis identifier le commit de référence une fois autorisé. La recette utilisera cette version. | Autoriser séparément le commit et l’envoi à GitHub selon le mode de transfert retenu. |
| 2 · Commande | Contrôler le panier VPS-1, la localisation en France, le montant final, les frais et l’absence d’engagement. | Autoriser l’achat ou commander depuis le compte OVHcloud. |
| 3 · Accès et configuration | Préparer Ubuntu, Docker, Nginx, les accès d’administration, le nom web, les connexions Supabase et le profil d’export. Vérifier les migrations déjà appliquées sur le projet existant. | Donner l’accès technique nécessaire et saisir les secrets hors dépôt si les comptes sont sous ton contrôle. Valider le nom web. |
| 4 · Publication d’essai | Après accord, préparer le DNS et HTTPS, construire l’image identifiée et vérifier le cloisonnement. Préparer deux images compatibles pour démontrer le retour de version. Garder les tâches d’envoi désactivées avant la recette ciblée. | Autoriser explicitement la publication d’essai sur données fictives. |
| 5 · Recette groupée | Tester les accès, l’adresse observée par Nginx, les journaux, les temps de réponse et le retour de version. Exercer l’alerte et restaurer l’archive protégée en environnement isolé. | Vérifier le dépôt fictif, le suivi, l’email ciblé et les notifications d’alerte dans une seule séance, selon l’état des services. |
| 6 · Remise | Verser au dossier la version, l’URL, les preuves et les écarts. Le contrôle Scaleway et l’export Supabase peuvent avancer en parallèle dès que les accès dédiés sont disponibles. | Décider de la remise sur données fictives. |

## Préparer la cible après autorisation d’achat

- Ubuntu 24.04, Nginx et Docker Engine 28 ou ultérieur avec Compose 2.30 ou ultérieur. Réserver SSH aux personnes habilitées. Ouvrir 80 et 443 pour Nginx. Contrôler depuis l’extérieur que le port Next.js 3000 est fermé. Le service Compose publie ce port uniquement sur `127.0.0.1`. [Ports Docker](https://docs.docker.com/engine/network/port-publishing/) · [Fichier d’environnement Compose](https://docs.docker.com/reference/compose-file/services/#env_file)
- Réserver le nom web de démonstration. Après autorisation de publication, obtenir le certificat HTTPS avant d’activer l’hôte TLS définitif. Pour le premier certificat, servir uniquement la section HTTP et son répertoire de validation `/var/www/nova-acme`, sans activer les blocs TLS. Après émission, activer le modèle Nginx complet avec le nom approuvé à la place de `nova-recette.example.invalid`. Conserver cette route HTTP pour le renouvellement. Copier `nginx-nova-proxy.conf` vers `/etc/nginx/nova/proxy.conf` et charger `nginx-nova-journal.conf` depuis la section `http` avant le site Nova. Vérifier `sudo nginx -t` et le renouvellement du certificat avant la remise.
- Séparer les fichiers. `/etc/nova/deploiement.env` contient la version complète de Git, l’URL et la clé publiable Supabase ainsi que `NOVA_BACKUP_RECEIPT_GID` (groupe du service de sauvegarde sur l’hôte). `/etc/nova/web.env` est privé et suit `.env.example`. Saisir les valeurs au format `NOM=valeur` sans guillemets d’enrobage, avec un accès limité aux personnes habilitées. Les secrets ne sont pas utilisés pendant la compilation. Laisser `NOVA_EMAIL_ENABLED=0` et `NOVA_AUTH_EMAIL_ENABLED=0` jusqu’à l’autorisation du contrôle ciblé. Utiliser uniquement des comptes et des données fictifs.
- Déposer le certificat d’autorité Supabase officiel dans `/etc/nova/supabase-ca.pem`, lisible dans le conteneur. Dans les quatre URL de connexion, garder `sslmode=verify-full` et remplacer la valeur de `sslrootcert` par `/run/nova-certs/supabase-ca.pem`. Le précontrôle local a confirmé qu’un certificat d’autorité explicite est configuré pour les quatre usages actuels. Utiliser une URL Auth HTTPS côté serveur et vérifier que les liens Auth pointent vers le nom web autorisé.
- Préparer `/var/lib/nova-backup/receipts` comme répertoire dédié, propriétaire et groupe du service `nova-backup`, mode 0750. La sauvegarde utilisera `NOVA_MONITOR_BACKUP_RECEIPT=/var/lib/nova-backup/receipts/receipt.json` sur l’hôte. Le conteneur reçoit uniquement ce répertoire en lecture seule et son groupe dédié. Conserver les clés de stockage, de déchiffrement et l’accès d’export hors du conteneur web. Activer le minuteur existant après qualification du stockage et de l’export Supabase. Healthchecks reste externe au VPS.

Depuis WSL ou le VPS autorisé, avec le profil de sauvegarde dédié nommé `nova_export` configuré sous TLS vérifié, lancer le précontrôle de couverture depuis la racine du dépôt.

```bash
PGSERVICE=nova_export psql --no-password --no-psqlrc --file=scripts/exploitation/precontrole-export-supabase.sql
```

Le rapport couvre les schémas Nova et Auth. Attendre zéro table obligatoire absente, zéro lecture refusée et zéro lecture filtrée. Un écart laisse l’export en attente de qualification. Le contrôle ne lit aucune ligne métier et ne remplace ni l’inventaire d’une archive réelle, ni sa restauration isolée. Confirmer séparément la procédure de reprise des rôles et des réglages Auth.

## Construire et vérifier après autorisation de publication

Depuis la racine de la version approuvée sur le VPS, sous le compte technique habilité.

```bash
nova() { docker compose --env-file /etc/nova/deploiement.env -f scripts/exploitation/compose.nova.yaml "$@"; }
nova config --quiet
nova build next
nova up -d --no-build --pull never next
nova ps
nova exec -T next node scripts/exploitation/verifier-connexions.mjs
sudo ss -lnt
```

Le relevé montre la version sélectionnée, Next.js accessible sur `127.0.0.1:3000` et les quatre rôles Supabase conformes. Depuis le PC de recette, vérifier le certificat, les refus d’accès, les en-têtes remplacés par Nginx et le petit échantillon de parcours. Ajouter seulement le contrôle email autorisé. [Recette groupée](4-cible-recette-groupee.md)

Pour l’exécution des tâches sur l’hôte, installer Node.js avec l’exécutable à `/usr/bin/node` et placer le dépôt d’exploitation à `/opt/nova-services`. La tâche de confirmation réutilise le lanceur HTTPS. Son fichier privé `/etc/nova/confirmation.env` contient uniquement l’origine web autorisée et le secret du lanceur. La tâche de sauvegarde utilise son fichier privé séparé. Après publication autorisée, et une fois ces fichiers privés configurés, installer les unités sans les activer.

```bash
sudo install -m 0644 scripts/exploitation/nova-{confirmation,backup}.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
systemctl list-unit-files 'nova-*'
```

Le relevé doit indiquer les deux minuteurs installés. Activer au plus un minuteur de confirmation et seulement après accord sur les envois. Lancer l’exercice ciblé en mode recette, avec le destinataire autorisé. [Précontrôle de la tâche de confirmation](4-cible-recette-groupee.md)

Pour le retour arrière, conserver les deux images identifiées. Avant de modifier la version dans `/etc/nova/deploiement.env`, vérifier que l’image précédente existe et que son schéma et ses réglages d’exécution sont compatibles. Exécuter `nova up -d --no-build --pull never next`, puis retrouver la même demande fictive sur la même base. Relever le résultat avant de remettre la version de démonstration. Cette procédure ne réapplique aucune migration.

L’essai local du paquet autonome a couvert la compilation de production, le démarrage, le formulaire, sa feuille de style, la page de connexion, le refus de la sonde sans secret et le chargement du contrôle PostgreSQL. Il a utilisé une configuration fictive sans base connectée et sans envoi.

Le VPS reste à commander. Le panier, le build Docker, le certificat, les connexions depuis le VPS, l’alerte, la capacité et le retour arrière hébergé restent à vérifier.
