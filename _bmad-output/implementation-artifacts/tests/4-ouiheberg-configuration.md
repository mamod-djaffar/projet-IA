# Nova Services — Configuration du VPS OuiHeberg

La cible retenue est **VPS Linux 04G à Marseille**, Ubuntu 24.04 LTS x64 sous KVM, 2 vCores, 4 Go de RAM, 45 Go NVMe et une IPv4 publique. Le tarif retenu est de **7 € TTC/mois sans engagement** pour le serveur. Next.js et les tâches Nova tournent sur ce VPS, derrière Nginx. PostgreSQL et Auth restent chez Supabase, TEM assure les emails et la sauvegarde externe reste distincte. [Offre OuiHeberg](https://www.ouiheberg.com/fr/vps-linux)

Les étapes ci-dessous sont prêtes à exécuter sur le VPS Nova après autorisation. Vérifier la localisation et le récapitulatif dans l’espace client. Réserver les étapes DNS, HTTPS public et activation de Nova à l’autorisation de publication. Les valeurs d’accès sont saisies sur place, hors du dépôt et du relevé. Aucun service de la pharmacie Arago n’entre dans cette procédure.

## 1. Prendre la main et vérifier le serveur livré

Dans la console de secours OuiHeberg, relever l’empreinte publique de la clé SSH du serveur. Dans une fenêtre PowerShell du poste d’administration, saisir l’IPv4 du VPS Nova et comparer l’empreinte affichée au premier accès.

```bash
# Dans la console de secours OuiHeberg, sur le VPS.
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

```powershell
# Sur le PC d’administration.
$novaVps = Read-Host 'IPv4 du VPS Nova'
ssh -o HostKeyAlgorithms=ssh-ed25519 "root@$novaVps"
```

Le mot de passe initial reste dans l’espace client et, si nécessaire, dans la saisie masquée de SSH. Garder la console de secours disponible jusqu’au contrôle du nouvel accès. [Administration du VPS OuiHeberg](https://www.ouiheberg.com/en/documentation/article/manage-vps-client-area)

Pour une prise en main assistée depuis WSL, comparer d’abord l’empreinte obtenue dans la console OuiHeberg avec celle de la clé reçue sur le réseau. Enregistrer la clé dans un fichier `known_hosts` dédié, puis ouvrir le canal SSH temporaire avec vérification stricte. L’administrateur saisit le mot de passe dans le terminal. Ce canal sert à réutiliser cette authentification depuis le même compte WSL. Le fermer après validation du nouvel accès, depuis ce même compte, avec `ssh -S "$HOME/.ssh/nova-ouiheberg-root.sock" -O exit "root@IP_DU_VPS"`. Garder la console de secours accessible pendant le changement d’accès.

Si la console est inaccessible, utiliser l’empreinte ED25519 confirmée par le support dans l’espace client. Depuis le dépôt local dans WSL, le script prend l’IPv4 et cette empreinte publique. OpenSSH compare directement l’empreinte de la clé reçue pendant la connexion et exige la concordance avant de proposer l’authentification. Ce chemin ne dépend pas de `ssh-keyscan`. Si le support fournit aussi la clé publique au format `ssh-ed25519 …`, elle peut être passée comme troisième argument. Le mot de passe se saisit dans l’invite SSH masquée. [Contrôle des clés par OpenSSH](https://man.openbsd.org/ssh_config#KnownHostsCommand)

```bash
read -r -p 'IPv4 du VPS Nova : ' adresse_nova
read -r -p 'Empreinte publique confirmée par OuiHeberg : ' empreinte_nova
bash scripts/exploitation/ouvrir-ssh-ouiheberg.bash "$adresse_nova" "$empreinte_nova"
```

Dans la session root initiale, vérifier Ubuntu 24.04, x86_64, KVM, deux processeurs, la mémoire visible et la capacité brute du disque. Un disque de 45 Go apparaît autour de 42 Gio. La partition système et l’espace disponible peuvent être plus petits après formatage.

```bash
cat /etc/os-release
uname -m
systemd-detect-virt --vm
nproc
free -m
lsblk -b -d -o NAME,TYPE,SIZE
df -h /
```

## 2. Sécuriser l’accès avant l’ouverture web

Dans la session root sur ce VPS neuf, créer un compte nominatif. `nova-admin` est le nom proposé. Le mot de passe saisi par `adduser` sert au sudo local. Coller **la clé publique** du poste, sur une seule ligne.

```bash
adduser nova-admin
usermod -aG sudo nova-admin
install -d -o nova-admin -g nova-admin -m 0700 /home/nova-admin/.ssh
test -e /home/nova-admin/.ssh/authorized_keys ||
  install -o nova-admin -g nova-admin -m 0600 /dev/null /home/nova-admin/.ssh/authorized_keys
read -r -p 'Clé SSH publique du poste Nova : ' cle_nova
if printf '%s\n' "$cle_nova" | ssh-keygen -lf -; then
  printf '%s\n' "$cle_nova" >> /home/nova-admin/.ssh/authorized_keys
fi
unset cle_nova
```

Depuis une deuxième fenêtre PowerShell sur le PC, utiliser la clé correspondante et vérifier `sudo -v` dans cette nouvelle session. Revenir aux étapes suivantes uniquement après réussite. Conserver la première session ouverte.

```powershell
ssh -o PreferredAuthentications=publickey "nova-admin@$novaVps"
```

Dans la nouvelle session `nova-admin`, vérifier les règles existantes. Pour un poste d’administration à adresse stable, limiter SSH à l’adresse source observée par le VPS. Si l’adresse est dynamique, utiliser le canal d’administration autorisé et conserver la console de secours avant de restreindre SSH. OuiHeberg indique que le panneau VPS ne fournit pas de pare-feu réseau. La protection de l’hôte repose ici sur UFW et sur la liaison locale du port Docker. Vérifier que UFW couvre aussi IPv6 lorsqu’elle est active. [Sécurisation d’un VPS OuiHeberg](https://www.ouiheberg.com/en/documentation/article/secure-a-linux-vps-the-complete-checklist)

```bash
sudo apt-get update
sudo apt-get install ufw
sudo ufw status numbered
read -r adresse_admin _ <<< "$SSH_CONNECTION"
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow from "${adresse_admin:?Adresse d’administration requise}" to any port 22 proto tcp
sudo ufw show added
sudo ufw enable
sudo ufw status verbose
```

Ouvrir une nouvelle connexion SSH avec la clé et vérifier à nouveau sudo avant de désactiver l’accès root et les mots de passe SSH. Si une ancienne règle autorise le port 22 à tous, la retirer par son numéro seulement après avoir vérifié l’accès autorisé. Les ports 80 et 443 seront ouverts à la phase suivante.

```bash
sudo tee /etc/ssh/sshd_config.d/00-nova.conf >/dev/null <<'SSH'
PubkeyAuthentication yes
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
SSH
sudo sshd -t &&
  sudo sshd -T | grep -E '^(pubkeyauthentication yes|passwordauthentication no|kbdinteractiveauthentication no|permitrootlogin no)$'
```

Attendre les quatre valeurs ci-dessus. Lancer `sudo systemctl reload ssh` puis vérifier encore un accès par clé dans une nouvelle fenêtre, avec `sudo -v`, avant de fermer les sessions de secours. [OpenSSH sur Ubuntu](https://ubuntu.com/server/docs/openssh-server/)

### Accès d’administration depuis un réseau à adresse variable

Pour la remise, conserver la restriction SSH à l’adresse du poste et rétablir l’accès par la console OuiHeberg si cette adresse change. Depuis une console authentifiée, ajouter uniquement la nouvelle adresse sur `22/tcp`, tester la connexion par clé de `nova-admin` avec l’empreinte d’hôte confirmée, puis retirer l’ancienne règle. Garder l’accès à la console pendant l’essai. [Console OuiHeberg](https://www.ouiheberg.com/en/documentation/article/manage-vps-client-area) · [Pare-feu Ubuntu](https://ubuntu.com/server/docs/security-firewall/)

**Diagnostic du 18 décembre 2026.** Windows et WSL présentent la même IPv4 publique, confirmée par deux mesures indépendantes. Mamod est passé du réseau de la pharmacie à celui du domicile. Depuis Windows, la cible répond en HTTPS 200 et le contrôle du certificat réussit. La connexion TCP au seul port SSH dépasse le délai depuis Windows et WSL, avant la négociation de la clé du serveur. Les traces locales retrouvées confirment la restriction à une adresse source, sans indiquer l’adresse de la règle active. La valeur de cette règle et les journaux côté hôte attendent l’accès à la console. L’hypothèse à vérifier en premier est que la règle SSH autorise encore l’IPv4 de l’ancien réseau. L’agent WSL ne présente pas actuellement de clé utilisable : le chargement de la clé existante sera à contrôler une fois le port joignable. La nouvelle adresse du poste est à mesurer au moment de la remise en accès, sans la figer dans le dépôt.

Dans **Mes services → nova-services → Console**, ouvrir une session locale authentifiée et relever uniquement l’état de SSH et la règle UFW qui vise `22/tcp`.

```bash
sudo ufw status numbered
sudo ss -lnt 'sport = :22'
sudo systemctl is-active ssh.socket ssh.service
```

Si une écoute est présente et que la règle vise une autre adresse, ajouter uniquement l’IPv4 mesurée du poste en `/32` avec `sudo ufw allow from ADRESSE_IPV4/32 to any port 22 proto tcp`. Laisser l’ancienne règle en place pendant la vérification d’une nouvelle session par clé et avec empreinte stricte. Si l’adresse est déjà admise ou si aucune écoute n’apparaît, relever `sudo journalctl -u ssh -u ssh.socket -n 25 --no-pager` depuis la console avant tout changement. Le nom de compte, la clé et les réglages d’authentification existants restent la référence.

**Accès rétabli le 18 décembre 2026.** La console OuiHeberg déjà authentifiée a permis de comparer UFW avant et après intervention. L’IPv4 du domicile manquait. La seule règle ajoutée autorise cette adresse en `/32` sur `22/tcp`. Les deux règles SSH antérieures, dont la règle historique de la pharmacie, et les ports web sont restés en place. UFW est actif. `sshd -T` confirme l’accès par clé, l’interdiction de root et la désactivation du mot de passe et de l’authentification interactive. Une connexion indépendante depuis WSL a vérifié l’empreinte officielle, utilisé la clé existante et retourné `nova-admin` sur `nova-services`.

Si les changements d’adresse deviennent fréquents et qu’un accès direct depuis plusieurs réseaux est nécessaire, l’option sans nouveau service consiste à limiter la fréquence des connexions à `22/tcp` dans UFW tout en gardant les autres entrées bloquées par défaut. Le service SSH devient joignable publiquement et sera davantage sollicité par les robots. L’accès reste réservé à `nova-admin` par clé, avec connexion root, mot de passe et authentification interactive interdits. Avant d’adopter cette option, vérifier les réglages effectifs avec `sshd -T`, le comportement de la règle sur IPv4 et IPv6, puis tester une deuxième connexion depuis un autre réseau et garder la console comme secours. Cette option reste soumise à accord après rétablissement de l’accès. WireGuard est différé et aucun port supplémentaire n’est requis pour la remise. [OpenSSH Ubuntu](https://ubuntu.com/server/docs/service-openssh/) · [Limitation avec UFW](https://help.ubuntu.com/community/SSH/OpenSSH/Advanced)

## 3. Installer les dépendances

Dans la session d’administration, sur le VPS réservé à Nova, faire passer d’abord le contrôle du pare-feu et des paquets existants. Une fois la session d’administration par clé vérifiée, lancer la mise à jour Ubuntu puis l’installation automatisée. Le script vérifie la clé de signature Docker avant de configurer son dépôt pour Ubuntu Noble. Le premier mode ne modifie aucun fichier ni paquet. Le second laisse Nginx arrêté et vérifie que les ports web restent sans écoute. En cas de conflit, examiner les paquets existants avant toute suppression.

```bash
sudo bash scripts/exploitation/installer-dependances-vps.bash --verifier
sudo apt-get update && sudo apt-get upgrade
sudo bash scripts/exploitation/installer-dependances-vps.bash --installer
sudo install -d -o root -g root -m 0700 /etc/nova
```

Utiliser Docker avec sudo. Le conteneur conserve la liaison préparée `127.0.0.1:3000`. Garder le port 3000 privé, même avec UFW actif, car Docker gère ses propres règles pour les ports publiés. [Dépôt Docker pour Ubuntu](https://docs.docker.com/engine/install/ubuntu/#install-using-the-apt-repository) · [Docker et pare-feu](https://docs.docker.com/engine/network/packet-filtering-firewalls/)

Installer Node.js 24 LTS pour les tâches de l’hôte. Choisir la version corrective LTS actuelle dans le catalogue Node.js, au format `24.x.y`. Le bloc vérifie la signature de la liste des sommes puis l’archive avant installation. Il est à exécuter dans une session d’administration sur une machine neuve. Si `/usr/bin/node` existe déjà, contrôler sa version et choisir le mode de mise à jour avant de le remplacer.

```bash
(
  set -euo pipefail
  [[ ! -e /usr/bin/node && ! -L /usr/bin/node ]]
  read -r -p 'Version Node.js 24 LTS (24.x.y) : ' version_nova
  [[ "$version_nova" =~ ^24\.[0-9]+\.[0-9]+$ ]]
  dossier_nova="$(mktemp -d)"
  trap 'rm -rf -- "$dossier_nova"' EXIT
  cd "$dossier_nova"
  archive_nova="node-v$version_nova-linux-x64.tar.xz"
  origine_nova="https://nodejs.org/dist/v$version_nova"
  curl -fsSLO "$origine_nova/$archive_nova"
  curl -fsSLO "$origine_nova/SHASUMS256.txt.asc"
  curl -fsSLo node-keys.kbx 'https://github.com/nodejs/release-keys/raw/refs/heads/main/gpg-only-active-keys/pubring.kbx'
  gpgv --keyring "$PWD/node-keys.kbx" --output SHASUMS256.txt < SHASUMS256.txt.asc
  awk -v nom="$archive_nova" '$2 == nom { print }' SHASUMS256.txt | sha256sum --check --strict -
  tar -xJf "$archive_nova"
  sudo install -m 0755 "node-v$version_nova-linux-x64/bin/node" /usr/local/bin/nova-node
  sudo ln -s /usr/local/bin/nova-node /usr/bin/node
  /usr/bin/node --version
)
```

Vérifier l’absence du fichier `/usr/bin/node` avant d’utiliser ce bloc. Le lien donne aux unités systemd existantes le chemin prévu. La base et les clients de sauvegarde sont configurés séparément suivant le [guide des sauvegardes](4-6-4-7-sonde-et-sauvegarde.md). [Registre des versions Node.js](https://nodejs.org/en/download) · [Vérification des binaires Node.js](https://github.com/nodejs/node#verifying-binaries)

## 4. Contrôler avant la publication

Après transfert autorisé de la version prévue du dépôt, depuis sa racine sur le VPS, lancer le précontrôle. `--initial` permet aussi de vérifier la capacité dès le transfert du seul script d’inventaire. La mémoire et les disques sont affichés pour comparaison avec la console. L’exécution complète vérifie les versions, interroge Docker par sa prise locale et signale une écoute IPv4 ou IPv6 non locale sur 3000. Attendre le code 0 et, avant activation, l’absence d’écoute sur 3000.

```bash
bash scripts/exploitation/precontrole-vps.bash --initial
sudo bash scripts/exploitation/precontrole-vps.bash
sudo ufw status verbose
sudo ss -lnt
```

Le port 3000 doit aussi être contrôlé depuis l’extérieur après activation de Next.js. Les variables publiques de compilation et les secrets d’exécution restent dans les fichiers séparés préparés pour Nova. Garder les tâches email désactivées et les URL privées hors du dépôt. [Fichiers privés et activation](4-preparation-vps-1.md#préparer-la-cible-après-autorisation-dachat)

## 5. Préparer HTTPS lors de la publication autorisée

### Adresse IPv4 de démonstration choisie

Le 17 décembre, Mamod a retenu `https://185.248.33.194` pour la remise et réservé le projet Supabase Nova existant, exclusivement fictif, à cet environnement. Le développement se poursuit sur une base distincte. La procédure IP ci-dessous évite tout changement DNS et prépare les liens de compte avec la même origine. Le test email reste soumis à autorisation et à la boîte fictive maîtrisée.

Certbot 5.12.0 est installé sur le VPS, l’option `--ip-address` a été vérifiée et le minuteur Snap est présent. L’ancien paquet 2.9 et son minuteur ont été retirés. Aucun certificat public n’a encore été demandé.

Le modèle IPv4 a réussi sur Nginx 1.24 du VPS avec une instance temporaire liée à la boucle locale et un certificat fictif. Le test a vérifié la réponse au défi ACME, la redirection, le refus d’un autre nom d’hôte et la validation TLS sans SNI. La configuration publique et le certificat réel restent soumis à l’autorisation de publication.

Après autorisation de publication, utiliser le site `nova-acme` préparé dans `sites-available`. Il répond uniquement au défi ACME sur l’IPv4 approuvée. Le site `nova-ip` prend ensuite le relais pour la redirection et le HTTPS. Le certificat est valable 160 heures et le renouvellement doit être vérifié. Le modèle TLS présente le certificat aussi pour les navigateurs qui se connectent à l’adresse numérique sans SNI. [Certificats IP Let’s Encrypt](https://letsencrypt.org/2026/03/11/shorter-certs-certbot)

```bash
(
set -euo pipefail
ip_nova=185.248.33.194
sudo install -m 0644 /etc/nginx/nova/journal.conf /etc/nginx/conf.d/nova-journal.conf
sudo rm -f /etc/nginx/sites-enabled/default
sudo ln -sfn /etc/nginx/sites-available/nova-acme /etc/nginx/sites-enabled/nova
sudo nginx -t
sudo systemctl enable --now nginx
sudo ufw allow from 0.0.0.0/0 to any port 80 proto tcp
sudo /snap/bin/certbot certonly --preferred-profile shortlived --webroot \
  -w /var/www/nova-acme --cert-name "$ip_nova" --ip-address "$ip_nova"
sudo ln -sfn /etc/nginx/sites-available/nova-ip /etc/nginx/sites-enabled/nova
sudo nginx -t
sudo systemctl reload nginx
sudo ufw allow from 0.0.0.0/0 to any port 443 proto tcp
sudo /snap/bin/certbot renew --cert-name "$ip_nova" --dry-run
)
```

Le hook `/etc/letsencrypt/renewal-hooks/deploy/nova-nginx` préparé sur l’hôte ne recharge Nginx que pour ce certificat. Le timer de l’installation Snap doit être actif. Contrôler depuis le PC qu’HTTPS valide le certificat sur l’IPv4 et que le port 3000 reste fermé. Avant test des emails de compte, ajouter uniquement `https://185.248.33.194/connexion/mot-de-passe` dans les redirections autorisées du projet Supabase Nova avec les autorisations appropriées. [Redirections Supabase](https://supabase.com/docs/guides/auth/redirect-urls)

### Procédure pour un nom de domaine, si retenu ultérieurement

Utiliser uniquement le nom web Nova approuvé. Après la modification DNS autorisée, vérifier que l’enregistrement A correspond au VPS. Publier un AAAA uniquement après configuration et contrôle de l’IPv6. Préparer la racine ACME et une configuration Nginx HTTP servant uniquement le défi avant de demander le certificat. Ensuite, installer le modèle HTTPS existant et tester son renouvellement. [Certbot en mode webroot](https://manpages.ubuntu.com/manpages/noble/man7/certbot.7.html)

```bash
# Depuis la racine du dépôt approuvé sur le VPS, après accord de publication.
(
  set -euo pipefail
  read -r -p 'Nom web Nova approuvé : ' domaine_nova
  [[ "$domaine_nova" =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]*[a-z0-9])?$ ]]
  sudo install -d -m 0755 /var/www/nova-acme /etc/nginx/nova
  sudo install -m 0644 scripts/exploitation/nginx-nova-proxy.conf /etc/nginx/nova/proxy.conf
  sudo install -m 0644 scripts/exploitation/nginx-nova-journal.conf /etc/nginx/conf.d/nova-journal.conf
  sudo tee /etc/nginx/sites-available/nova >/dev/null <<NGINX
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;
    access_log off;
    error_log /dev/null;
    return 444;
}
server {
    listen 80;
    listen [::]:80;
    server_name $domaine_nova;
    access_log off;
    error_log /dev/null;
    location ^~ /.well-known/acme-challenge/ {
        root /var/www/nova-acme;
        try_files \$uri =404;
    }
    location / { return 404; }
}
NGINX
  sudo rm -f /etc/nginx/sites-enabled/default
  sudo ln -sfn /etc/nginx/sites-available/nova /etc/nginx/sites-enabled/nova
  sudo nginx -t
  sudo systemctl enable --now nginx
  sudo ufw allow 80/tcp
  sudo certbot certonly --webroot -w /var/www/nova-acme --cert-name "$domaine_nova" -d "$domaine_nova"
  sed "s/nova-recette\.example\.invalid/$domaine_nova/g" scripts/exploitation/nginx-nova-vps.conf.example |
    sudo tee /etc/nginx/sites-available/nova >/dev/null
  sudo nginx -t
  sudo systemctl reload nginx
  sudo ufw allow 443/tcp
  sudo certbot renew --cert-name "$domaine_nova" --dry-run
)
```

Ce bloc vise l’installation initiale sur un VPS réservé à Nova. En cas d’échec avant émission, contrôler DNS, accès HTTP et configuration ACME avant reprise. Préparer un hook de déploiement Certbot pour recharger Nginx après un renouvellement réussi.

```bash
sudo install -d -m 0755 /etc/letsencrypt/renewal-hooks/deploy
sudo tee /etc/letsencrypt/renewal-hooks/deploy/nova-nginx >/dev/null <<'RENOUVELLEMENT'
#!/bin/sh
/usr/sbin/nginx -t && /usr/bin/systemctl reload nginx
RENOUVELLEMENT
sudo chmod 0755 /etc/letsencrypt/renewal-hooks/deploy/nova-nginx
systemctl list-timers certbot.timer
```

La suite utilise le [lanceur de publication et de retour de version](4-preparation-vps-1.md#construire-et-vérifier-après-autorisation-de-publication) puis la [recette groupée](4-cible-recette-groupee.md).

## Relevé de configuration réelle du 17 décembre 2026

OuiHeberg a confirmé l’identité SSH du VPS. La connexion hôte a contrôlé Ubuntu 24.04, KVM, deux processeurs, 3 916 Mio de mémoire visible et un disque de 48 318 382 080 octets. L’accès `nova-admin` a été vérifié par clé, puis avec `sudo`. Le mot de passe distant et la connexion SSH root sont désactivés. UFW limite l’accès SSH à l’adresse d’administration observée et refuse les autres connexions entrantes.

Le moteur Docker 29.10.2 est actif. Compose 5.8.1 a validé un modèle fictif avec `config --quiet`. Nginx 1.24.0 a passé `nginx -t`, son service est arrêté et son démarrage automatique est désactivé. Le binaire Node.js 24.24.0 a passé le contrôle de signature et d’empreinte officielle. Le précontrôle complet a réussi. Le poste d’administration a confirmé que les ports 80, 443 et 3000 sont injoignables depuis l’extérieur. Docker indiquait zéro conteneur actif. Les clients PostgreSQL et AWS CLI pour l’export restent à prévoir après qualification de la sauvegarde.

Le premier transfert du script depuis Windows a ajouté un retour chariot à sa dernière ligne. Les installations étaient terminées. Le précontrôle renvoyé en Base64 a vérifié les versions et les ports avec un code 0. Le VPS a ensuite redémarré sur le noyau `6.8.0-155-generic`. Une nouvelle connexion administrative par clé et sudo a confirmé le pare-feu, Docker actif, Nginx arrêté, zéro conteneur et l’absence d’écoute locale sur 80, 443 et 3000.

La clé d’administration est chiffrée dans le dossier SSH privé de WSL. La phrase secrète de cette clé et le mot de passe sudo généré sont chiffrés par Windows pour le compte local, hors dépôt. Les valeurs sont absentes du relevé. En cas de changement d’adresse du poste d’administration, passer par la console de secours OuiHeberg pour actualiser la règle SSH.
