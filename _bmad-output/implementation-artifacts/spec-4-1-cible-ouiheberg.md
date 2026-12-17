---
title: 'Préparer le serveur OuiHeberg retenu'
type: 'chore'
created: '2026-12-17'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="Cible choisie par Mamod">

## Intent

Préparer la configuration du VPS Linux 04G OuiHeberg à Marseille avec Ubuntu 24.04 LTS. Réutiliser Docker Compose, Nginx, Supabase et les mécanismes de version déjà préparés. Mettre à disposition les commandes et un précontrôle en lecture seule.

La préparation est locale. La publication et la recette hébergée requièrent un accord distinct.

</frozen-after-approval>

## Implementation Notes

- Le guide OuiHeberg couvre la console, l’administration par clé, UFW, le dépôt signé Docker, Node.js vérifié, l’accès privé à la configuration et HTTPS après accord. Le guide de publication conserve le lanceur et le retour arrière actuels.
- Le précontrôle accepte un inventaire initial et ajoute la détection d’une écoute hors boucle locale sur le port 3000. Il vérifie Node.js via le chemin des unités. La capacité du VPS et l’exposition réseau restent à vérifier sur la cible.
- Quatre groupes de tests WSL ont réussi sur outils simulés. Les dix blocs Bash du guide ont passé le contrôle syntaxique. Les commandes de configuration serveur sont restées à l’état de préparation.
- L’architecture, le registre, le guide de recette et le suivi indiquent OuiHeberg comme cible retenue. La story 4.1 reste ouverte jusqu’à la publication et au retour de version vérifiés.
- La prise en main a été préparée pendant l’attente de l’empreinte indépendante. `ouvrir-ssh-ouiheberg.bash` compare l’empreinte confirmée avant de transmettre l’authentification à OpenSSH. `installer-dependances-vps.bash` sépare le prévol du VPS en lecture seule et l’installation des paquets avec les ports web fermés. Le guide relie ces scripts au précontrôle et au lancement autorisé de Nginx.
- Trois groupes de tests WSL ont réussi sur les nouveaux contrôles, avec SSH, UFW et le gestionnaire de paquets simulés. Le relevé de la clé de signature Docker officielle a expiré sous WSL puis a confirmé l’empreinte attendue depuis Windows. L’installation réelle des paquets et le contrôle de l’hôte restent à vérifier.
