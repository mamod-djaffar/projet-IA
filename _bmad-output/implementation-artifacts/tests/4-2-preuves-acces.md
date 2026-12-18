# Story 4.2 — Vérifier les accès autorisés et interdits

## Vérification Nginx sur le PC

Le 14 décembre 2026, Nginx Windows 1.30.9, téléchargé depuis la source officielle et vérifié par signature PGP, a tourné uniquement sur `127.0.0.1`. Avec un serveur témoin, le banc a vérifié la redirection HTTP 308 vers HTTPS, le refus du certificat fictif lorsqu’il n’est pas approuvé et une connexion correcte avec ce certificat fourni à la requête. Nginx remplace les en-têtes d’adresse, de protocole et de nom transmis par le client. Le journal d’accès conserve la méthode et le statut, sans chemin ni paramètre, et le faux jeton n’y apparaît pas.

Les deux fichiers `scripts/exploitation/nginx-nova-proxy.conf` et `scripts/exploitation/nginx-nova-journal.conf` sont les fragments exercés. Lorsqu’une cible sera autorisée, vérifier leur inclusion effective, le refus des autres noms, la configuration des journaux d’erreur et l’isolement de Next.js, PostgreSQL, Auth et des outils d’exploitation. La preuve locale ne couvre ni le certificat public ni les règles réseau et les journaux de la cible. [Documentation Nginx](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_set_header)

Pour une relecture technique du nouveau banc uniquement, indiquer dans `NOVA_RECETTE_NGINX_BIN` un exécutable Nginx vérifié et dans `NOVA_RECETTE_OPENSSL_BIN` le chemin d’OpenSSL si nécessaire, puis lancer `node tests/recette/42-proxy-local.mjs` depuis la racine du dépôt. Attendu : quatre résultats `true` et arrêt des processus jetables. Le Next.js existant reste disponible.

Première partie de la recette, menée sur des demandes fictives. Les vérifications de mise en service restent à compléter.

Le 10 décembre, les six scénarios de connexion, liste, détail et traitement ont réussi dans Edge sur une base jetable, avec un service d’authentification simulé. Le contrôle distinct de PostgreSQL a réussi pour les quatre profils.

Le 17 décembre, le test PostgreSQL a aussi réussi sur Supabase avec les comptes fictifs existants. Le visiteur et le compte désactivé ne voient aucune ligne. Les deux comptes actifs lisent le même périmètre. Les écritures SQL directes et la lecture de la clé de dépôt sont refusées. Sur la recette publiée, Edge a vérifié la redirection sans session même avec des en-têtes de transfert fournis par le client. Nginx refuse un autre nom d’hôte et ne journalise pas les paramètres. HTTPS est valide, les ports publics 3000 et 5432 ne répondent pas, et l’API publique Supabase refuse le schéma Nova. Les documents distinguent ce contrôle du test de retrait à session ouverte déjà acquis sur le banc. [Relevé de cible](4-cible-recette-groupee.md)

| Accès | Vérification automatisée |
|---|---|
| Visiteur | Le navigateur renvoie à la connexion et PostgreSQL ne fournit aucune demande. |
| Collaborateur et administrateur actifs | Les deux profils lisent la même liste. La recette de traitement vérifie les mises à jour et l’historique sur une demande fictive. |
| Compte désactivé | Le navigateur affiche le refus sans liste. PostgreSQL ne fournit aucune demande. |
| Compte de l’application | La recette PostgreSQL en lecture seule vérifie que le rôle interne n’a aucun droit d’écriture directe sur les demandes et les événements. La modification prévue passe par l’opération de traitement. |

Un essai local distinct a désactivé le collaborateur fictif alors que sa session et le détail étaient ouverts. L’écran de refus est apparu à l’enregistrement puis à la réouverture directe du détail. Le statut, la version et le nombre d’événements en base sont restés identiques.

Le lot d’administration a ajouté la recette en lecture seule `-Administration`. Elle passe dans Edge sur base jetable pour l’accès direct aux deux pages réservées, le refus du collaborateur, le retour aux demandes et les accès de l’administrateur. Une recette locale distincte a vérifié qu’un retrait du rôle ferme les paramètres lors de l’actualisation d’une session existante. Une réactivation exige une nouvelle connexion.

Mamod a confirmé la réussite des deux tests du lanceur `-Administration` contre Supabase. Il reste à vérifier l’absence d’accès public aux services privés sur l’hébergement retenu selon AD-7.
