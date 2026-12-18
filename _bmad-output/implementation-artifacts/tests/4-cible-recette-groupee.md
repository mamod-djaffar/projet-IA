# Nova Services — Préparation de la recette sur la cible

Pour la remise du challenge, utiliser une cible isolée avec des données fictives. Relever séparément dépôt, liste, recherche et détail sur un petit échantillon et joindre les preuves email déjà acquises, complétées d’un contrôle ciblé. Vérifier une seule chaîne d’alerte et une sauvegarde quotidienne externe protégée avec restauration. Les scénarios de charge étendue et le pilote réel décrits dans les fiches historiques restent disponibles pour une ouverture ultérieure autorisée. [Critères de remise](../../planning-artifacts/epics.md#epic-4)

La cible validée est le VPS Linux 04G OuiHeberg à Marseille, au mois sans engagement, pour Next.js avec Supabase géré. Vérifier le pare-feu de l’hôte, les connexions IPv4 et IPv6 prévues et l’adresse observée par Nginx avant le contrôle des limites de dépôt et de connexion. [Configuration OuiHeberg](4-ouiheberg-configuration.md) · [Publication et retour](4-preparation-vps-1.md)

La tâche email peut être appelée depuis n’importe quel planificateur autorisé. Renseigner `NOVA_CONFIRMATION_ORIGIN`, `NOVA_CONFIRMATION_WORKER_SECRET` et, pour le précontrôle, `NOVA_EMAIL_TEST_RECIPIENT` dans les secrets du poste ou du service, hors dépôt. Après publication autorisée, `node scripts/exploitation/confirmation-planifiee.mjs --verifier` vérifie la route en lecture seule. La tâche périodique prévue utilise `--executer` seulement après autorisation des envois. Le mode recette configuré sur le serveur continue de limiter les envois à la boîte autorisée. Aucun appel réel n’a été déclenché par les tests de ce lanceur.

Les quatre connexions Supabase ont passé le contrôle en lecture seule depuis le PC. Depuis la racine du dépôt, `node --env-file=.env.local scripts/exploitation/verifier-connexions.mjs` indique l’état des quatre rôles sans afficher leurs coordonnées. Sur la cible autorisée, exécuter `node scripts/exploitation/verifier-connexions.mjs` dans l’environnement qui injecte déjà les quatre connexions. Attendu : quatre états `conforme` et code 0.

État au 14 décembre 2026. La recette peut utiliser des données fictives. L’accord sur la cible et l’autorisation de publication d’essai précèdent son installation et son usage. L’audit global et l’ouverture du pilote ont leurs propres autorisations.

## Critères et ressources avec le choix de Mamod

Le 14 décembre, Mamod a demandé de conserver le PC, Supabase, Scaleway TEM et Healthchecks. Aucun achat ni publication approuvée. Le choix ne change ni les critères d’acceptation ni l’architecture prévue pour l’usage réel.

| Story | À terminer avec les ressources existantes | Preuve qui demande une ressource hébergée distincte ou la cible réelle |
|---|---|---|
| 2.2 | Alerte et rétablissement réels vérifiés sur la vraie sonde Nova avec base fictive, le 16 décembre. | Joindre le relevé acquis. La preuve de la surveillance périodique de la cible relève de 4.6. |
| 4.1 | Prévol et retour sur la même base démontrés en local. | C1–C3 vérifiés sur la cible. Publication HTTPS, dépôt, email, connexion et lecture réussis, demande conservée après retour. |
| 4.2 | Les profils, le retrait à session ouverte et les restrictions en base sont éprouvés. Le banc Nginx local couvre le remplacement des en-têtes et l’exclusion du jeton du journal. | C3 vérifié sur la cible : certificat valide, ports privés non exposés, accès anonyme refusé, contrôle du proxy et du journal réussi. |
| 4.5 | C3 démontré localement. Les dix confirmations historiques Yahoo sont reçues sous cinq minutes, borne maximale 56 388 ms. | Les quatre types d’opération sont mesurés jusqu’à l’affichage sur la cible. L’unique confirmation ciblée est reçue dans Yahoo sous cinq minutes. |
| 4.6 | Quatre notifications réelles reçues en recette. Le contrôle distinct et la saisie masquée pour la cible sont préparés. | Vérifier la chaîne périodique externe au service d’envoi, son délai, la reprise et le compte rendu sur la cible. |
| 4.7 | Restaurer localement a déjà prouvé C2 et les cas fictifs de C3. C’est la base du scénario de reprise sur la cible, sans reprise automatique des envois incertains. | C1 : espace d’archives privé distinct, réellement versionné, protégé 30 jours avec une sauvegarde quotidienne. TEM seul ne fournit pas cet espace. C4 et la reprise réelle demandent des points et délais de la configuration retenue. L’instance de restauration doit être isolée, sans exiger par principe l’achat d’un deuxième VPS. |
| 4.8 | Notice pédagogique et exercice des droits fictifs vérifiés. Notice réelle, durées définitives et vérifications auprès des prestataires réservées à une ouverture aux données réelles. | Vérifier la notice pédagogique, les avertissements de saisie et le contact approuvé sur la version en ligne. Relier la preuve de réapplication des suppressions au relevé de restauration. |
| 4.9 | Compléter le dossier, le responsable de démonstration et le contact de support. Le test de retranscription est acquis. | Joindre l’URL, la version et les preuves applicables à la remise, puis dater la décision de remise. |
| 5.1 | Deux exercices fictifs réussis dans Edge et guide court disponible. Contrôle manuel de lecture confirmé. | Joindre les preuves déjà acquises au dossier de remise. |
| 5.2 | Préparer le bilan avec les preuves locales, simulées et les écarts. | Ajouter les résultats de la cible et relier les corrections à leur vérification. |

## Inventaire et prérequis

| Bloc | Ressources disponibles | À préparer sur la cible approuvée |
|---|---|---|
| Serveur, version et adresse web | Dépôt GitHub, build Next.js local, retour de version prouvé sur une base de recette locale, PC Windows et Edge. Accès DNS démontré pour le domaine d’envoi. | Cible OuiHeberg et IPv4 de démonstration validées. Préparer les deux images repérables, puis après autorisation obtenir le certificat HTTPS de l’IPv4 et vérifier les accès depuis l’extérieur. |
| Base et comptes | Projet Supabase hébergé utilisé pour la recette, migrations déjà vérifiées sur ce projet, rôles séparés, accès de recette administrateur et collaborateurs. | Confirmer la région, le forfait, l’isolement des données et comptes fictifs publiés, les secrets et la connexibilité en TLS vérifié depuis la cible. |
| Emails | Scaleway TEM Essential à Paris, domaine `mail.nova.pharmaciearago.com` validé, envois API et SMTP Auth déjà exercés, confirmations Yahoo et réinitialisations Orange reçues. | Sur la cible de recette, lier l’expéditeur approuvé, la boîte de test, la configuration Auth et les tâches prévues. Réserver les envois à la boîte autorisée. Couper les deux fonctions email et bloquer le SMTP pour la charge et la restauration. Les dix confirmations déjà reçues servent au relevé des délais. |
| Surveillance | Healthchecks.io Hobbyist, deux destinataires d’essai, alerte de sonde fictive reçue en 7 min 30 s. Minuteur Nova préparé et phases exercées avec un relais simulé. | Réutiliser le canal indépendant de TEM dont les garanties conviennent à la recette. Réserver le contrôle, stocker son URL en privé, activer la tâche sur la cible après accord et relever l’alerte et le rétablissement. |
| Sauvegardes | Scripts de sauvegarde et de contrôle, export chiffré vérifié, restauration PostgreSQL native et parcours Edge réussis sur le PC. | Vérifier le bucket Scaleway déjà configuré, la couverture de l’export quotidien et la protection de 30 jours. Séparer les identités, la clé de déchiffrement et les secrets de reconstruction. Prévoir une restauration isolée avec envois coupés. |
| Mesure et démonstration | Banc local étendu, parcours fictifs vérifiés, notice pédagogique et calculateur de bilan prêts. | Préparer un petit jeu fictif et relever séparément les quatre parcours en gardant actives les limites anti-abus. |

Ne publier que Nginx en HTTP pour la redirection et en HTTPS pour l’application. Next.js, PostgreSQL, Supabase Auth et les outils d’administration restent privés, avec accès d’exploitation réservé. Nginx doit remplacer l’adresse client transmise à l’application par celle qu’il a observée et exclure les jetons et les paramètres sensibles de ses journaux. Fixer la version exacte du paquet dans `NOVA_RELEASE_VERSION`. Les secrets restent dans l’environnement de chaque service, et les vérifications de rôle et SMTP restent limitées à la recette.

## Coûts à prévoir

L’enveloppe de travail approuvée reste de **15 à 25 € HT par mois** pour les services réunis. Le tableau distingue le VPS retenu et les autres postes selon leur usage.

| Poste | Budget et déclenchement |
|---|---|
| Hébergement | OuiHeberg VPS Linux 04G à **7 € TTC par mois sans engagement**, disque et une IPv4 inclus. Supabase reste géré séparément. [Offre OuiHeberg](https://www.ouiheberg.com/fr/vps-linux) |
| DNS et certificat web | Utiliser un sous-domaine du domaine contrôlé si Mamod confirme le droit de le créer. L’émission et le renouvellement du certificat peuvent utiliser Let's Encrypt à **0 €**. Le domaine et son renouvellement suivent le contrat existant. [Let's Encrypt](https://letsencrypt.org/about/) |
| Emails | Essential inclut **300 emails**, puis **0,25 € par 1 000 emails** selon l’offre publique. Vérifier le compteur du compte, les autres envois du projet et le quota demandé avant l’exercice. [Scaleway TEM Essential](https://www.scaleway.com/en/transactional-email-tem/) |
| Archives | Multi-AZ Standard Paris à **0,01606 € HT/Go/mois**, soit environ **0,16 €** pour 10 Go effectivement stockés. Compter la somme des versions conservées. Vérifier les sorties de données et leur éventuelle facturation. [Tarifs Scaleway Object Storage](https://www.scaleway.com/en/pricing/storage/) |
| Sonde et notifications | Réutiliser Hobbyist pour la recette pédagogique déjà approuvée. Le minuteur fonctionne sur le VPS existant et Healthchecks vérifie la présence des signaux. [Tarifs Healthchecks.io](https://healthchecks.io/pricing/) |

## Séance commune et relevés attendus

### Point de départ sur OuiHeberg

Le 17 décembre, le VPS administré par clé est prêt et Nginx est arrêté. Les modèles Nginx et Compose ont été vérifiés avec les versions installées sur le VPS, un certificat fictif et des paramètres de démonstration. Compose a confirmé le port 3000 lié à la boucle locale, les deux envois coupés et les montages en lecture seule. La durée réelle, le certificat public et les parcours restent à relever sur la version publiée.

Le certificat d’autorité public Supabase a été placé sur le VPS dans `/etc/nova/supabase-ca.pem`. Le compte de service sans connexion et le répertoire des reçus sont prêts. Depuis le VPS, la négociation TLS vérifiée vers le serveur PostgreSQL et la réponse HTTPS de Supabase Auth ont abouti. Le contrôle Auth sans clé a renvoyé HTTP 401. Ces deux résultats démontrent la connectivité et la confiance TLS, indépendamment des droits applicatifs. Après le choix du projet fictif Nova et de l’IPv4, `/etc/nova/web.env` a été créé en mode 0600 avec l’URL Auth explicite, des secrets distincts du développement et `NOVA_EMAIL_ENABLED=0` et `NOVA_AUTH_EMAIL_ENABLED=0`. L’exécution de l’application avec cette configuration reste à autoriser.

Les preuves des trois scénarios initialement ignorés et le bilan de sécurité restent utilisables. Le diff du code applicatif, des dépendances et des migrations est vide depuis le commit consolidé `0f29b72fa93dcf357545135f7b0bfa441487d81d`. La compilation en mode production de ce commit a réussi dans Docker sur le VPS, avec des arguments Supabase fictifs et une sortie limitée au cache de construction. Aucun conteneur n’a été lancé. Le commit possède le Dockerfile, le fichier Compose et le contrôle de connexion pour servir d’image de retour après validation sur la même base. Les preuves locales des dix emails Yahoo, du contrôle Healthchecks et de la restauration isolée restent au dossier.

Pour la première publication, confirmer que le projet Supabase choisi est fictif et séparé du développement, et que les éventuelles redirections de compte se limitent à l’origine et à la route approuvées. Le stockage externe et son export restent en attente de qualification. Tant qu’ils ne sont pas prouvés, la première publication reste une recette et la décision finale 4.9 reste ouverte. [Configuration Auth](https://supabase.com/docs/guides/auth/redirect-urls)

**Préparation effective sur le VPS.** Les deux archives Git ont été comparées par SHA-256 après transfert. Docker a construit `43178880263415ce7c040aa0cc9be069f18e9fde` pour la remise (image `sha256:e40afeb72d953b36cc99e7c27ca86fd750c812c0e6896c1e77cbc695d6727b0b`) et `0f29b72fa93dcf357545135f7b0bfa441487d81d` pour le retour (image `sha256:930a5465f2cc09219dcc5537f876db22461f207b49a06ee27848bf796cad3473`). Les deux commits ont le même code applicatif et les mêmes migrations. Le premier essai du vérificateur de connexion a révélé un droit de lecture manquant pour l’utilisateur `node`. L’extraction a été corrigée dans un dossier temporaire privé, les images reconstruites et le banc local de version a passé ses six scénarios.

Depuis un conteneur temporaire de l’image de remise, les quatre comptes PostgreSQL ont passé le contrôle TLS et de rôle. Le vérificateur de l’image de retour est lisible par `node`. Compose confirme le port Next.js sur `127.0.0.1`, les volumes en lecture seule, la notice pédagogique et les deux envois coupés. Les sites Nginx IPv4 sont préparés sans lien actif, le candidat ACME passe `nginx -t`, et les six unités d’exploitation passent `systemd-analyze verify` avec les minuteurs Nova inactifs. La configuration de la sonde est valide, l’URL privée du relais reste à saisir. Le contrôle final n’a trouvé aucun conteneur actif ni port web en écoute. Ces résultats précèdent la publication. [Guide HTTPS IPv4](4-ouiheberg-configuration.md#adresse-ipv4-de-démonstration-choisie)

**Publication d’essai du 17 décembre 2026.** La version `43178880263415ce7c040aa0cc9be069f18e9fde` est active sur `https://185.248.33.194`. Le certificat public Let’s Encrypt contient l’IPv4 dans ses noms valides et expire le 24 décembre à 07 h 04 UTC. Le renouvellement d’essai avec le hook Nginx a réussi et le minuteur Certbot est actif. UFW reste actif avec les deux ports web IPv4 ajoutés. Depuis le PC, HTTPS fonctionne et les ports 3000 et 5432 du VPS sont injoignables. Les deux canaux email restent désactivés et DNS n’a pas changé.

À 16 h 03 UTC, les sept contrôles publics ont réussi, dont le retour vers la connexion pour un visiteur, les refus des deux routes privées et la redirection HTTP vers HTTPS. Les trois contrôles Edge de la notice sont positifs. Le proxy a rejeté un nom d’hôte inattendu. Des en-têtes de transfert fournis par le client n’ont pas changé l’origine du retour à la connexion. Le journal réel écarte le paramètre de test. L’API Supabase a refusé la lecture anonyme du schéma Nova (HTTP 406). Le test SQL en lecture seule avec le visiteur, le collaborateur, l’administrateur et le compte désactivé a réussi sur Supabase, en complément des tests navigateur précédents. [Preuves détaillées des droits](4-2-preuves-acces.md)

Le dépôt fictif `NS-5BE5EBE7FDA241838B9AEA7D4F53BED7` a affiché sa confirmation en **620 ms** dans Edge à 16 h 04 UTC. À 16 h 05 UTC, sous `0f29b72fa93dcf357545135f7b0bfa441487d81d`, le même envoi soumis avec la même clé a restitué exactement la même référence (HTTP 200). La version `4317888` a ensuite été rétablie et l’accueil HTTPS a répondu 200. Les deux canaux email sont restés coupés pendant tout l’exercice. La mesure est celle d’un seul dépôt depuis le PC. Les mesures connectées et l’email ciblé restent à effectuer.

Le contrôle préalable de l’envoi autorisé pour cette référence a comparé l’adresse d’origine en base à la boîte Yahoo configurée, en lecture seule. La demande contient une adresse fictive en `@example.test`. Les adresses diffèrent, les deux canaux restent coupés et aucun email n’a été déclenché. Pour le contrôle ciblé, il faut autoriser un nouveau dépôt fictif dont Yahoo est l’adresse d’origine. La référence du retour arrière reste conservée.

Mamod a ensuite autorisé un nouveau dépôt destiné à la boîte Yahoo déjà validée et une seule confirmation. Le 17 décembre à 17 h 20 min 31 s 840 UTC, Edge a confirmé `NS-E2F8CBDDB2444F9A8DC193A8AC5EE860` en **607 ms** sur la cible. Une instance temporaire de l’image `4317888`, accessible uniquement dans son propre conteneur, a validé le précontrôle (`204`) et accepté une seule demande d’envoi pour cette adresse et cette référence. Scaleway a répondu `200` à 17 h 21 min 04 s UTC, puis indiqué `sent`, un essai technique et une acceptation par le serveur destinataire à 17 h 21 min 05 s UTC. La lecture SQL confirme une seule tentative acceptée et aucune relance manuelle. L’instance temporaire a été arrêtée et supprimée. Les deux canaux sont restés désactivés dans l’application publique.

Mamod a confirmé la réception effective dans la **boîte de réception Yahoo** le 17 décembre à **18 h 21, heure de Paris**, avec le contenu, la référence et le contact conformes. La précision d’affichage de Yahoo est la minute. Entre l’horodatage du dépôt et la fin de la minute affichée, la borne haute est **88 160 ms**, sous cinq minutes. La réception dans la boîte est distincte du statut d’acheminement TEM. Avec la validation de la publication, du retour arrière et des connexions et lectures sur la cible, ces preuves couvrent 4.1 et 4.5.

À 16 h 13 UTC, le lanceur de sonde a consigné `sonde.alerte`, `file: incertain`, `sauvegarde: indisponible` et `signal: non_configuré` dans le journal `nova-surveillance-recette`, avec environnement, version et identifiant `ec84ceea-fbe8-4c3a-81a0-1c123170b77d`. Le service et le minuteur de surveillance sont installés, le minuteur reste inactif. Aucun appel n’a été fait à Healthchecks. Le guide de diagnostic conserve l’état incertain et attend le rapprochement, sans relancer d’envoi. Le retour à l’état nominal doit être observé après obtention d’un point de sauvegarde vérifié et résolution de la file.

La lecture SQL a identifié dix anciens envois acceptés dont l’acheminement n’était pas reporté dans Nova. Elle n’a trouvé ni état `uncertain` explicite ni réservation bloquée. Le rapprochement des dix confirmations Yahoo déjà validées et de la confirmation ciblée a mis à jour les onze états d’acheminement. Toutes les requêtes ont répondu `200` et aucun nouvel envoi n’a été tenté. À 17 h 23 min 52 s UTC, la sonde a quitté l’état de file `incertain` et signalé `retard`, sauvegarde `indisponible` et signal `non_configuré`. Identifiant du journal `1f8955d9-f93a-4ffd-a834-9f2d8f5420cf`. Les canaux publics de confirmation restent coupés.

Le contrôle complémentaire de 4.6, en lecture seule, a trouvé huit confirmations `pending` associées à des domaines réservés aux exemples. Sept dépôts ont plus de 24 heures et le huitième est le témoin du retour arrière. Aucun de ces huit messages ne vise Yahoo. Les lignes ont été conservées. Pour le prochain passage, dissocier le traitement des confirmations échues de l’envoi et conserver le témoin jusqu’à son échéance. La file d’attente et la sauvegarde restent des états mesurés par la sonde, sans forcer artificiellement un retour à l’état nominal.

La lecture détaillée confirme zéro tentative et zéro relance programmée pour ces huit confirmations. Le dernier dépôt donne un repère d’échéance au **18 décembre 2026 à 17 h 04 min 34 s, heure de Paris**. La fonction utilise l’heure propre à chaque entrée de file. Proposition soumise à accord : après cette échéance, vérifier de nouveau les huit références et appeler `nova.sweep_confirmation_queue(destinataire, référence)` directement sous le rôle dédié, une fois par référence et sans lancer le travailleur email. L’appel marque les entrées éligibles comme échues, conserve les demandes et leurs historiques et crée une alerte interne d’expiration. Le banc isolé a confirmé sept expirations tracées, zéro tentative, les neuf demandes et leurs historiques conservés, le dépôt récent et la référence hors périmètre inchangés, et aucun doublon au rejeu. Aucun état de Supabase n’a été modifié. Les nouvelles alertes d’expiration restent visibles par la sonde pendant 15 minutes. Garder Healthchecks en pause pendant ce traitement et recontrôler l’état nominal après la fenêtre et après obtention d’un point de sauvegarde vérifié.

**Option d’annulation immédiate.** Aucun mécanisme existant ne retire proprement une confirmation en attente avant son échéance. Le statut d’échec ouvrirait la relance manuelle et ne représenterait pas l’annulation. La migration préparée `20261217220000_cancel_fictitious_confirmations.sql` introduit l’état distinct `cancelled`, avec une trace horodatée et l’administrateur actif dans le journal d’exploitation. L’opération réservée au propriétaire de la migration refuse tout le lot si une référence est hors périmètre, a déjà été tentée ou n’est plus en attente. Elle ne modifie ni les dates de dépôt, ni les demandes, ni leurs historiques. Le suivi public conserve l’exigence de clé privée, et le suivi administrateur affiche l’annulation sans offrir de relance. La sonde conserve ses règles et ses états pour les autres envois et la sauvegarde. Les trois tests ciblés et le contrôle TypeScript ont réussi. L’essai utilise une base jetable. La migration et la modification d’affichage restent locales et attendent une autorisation distincte avant application. Le repli sans changement de code reste l’expiration ordinaire à échéance.

**Procédure d’application préparée.** Mamod a validé le lot d’annulation et son affichage. La lecture SQL de la cible a figé les huit références, leurs statuts, dates de dépôt et nombres d’événements dans `%LOCALAPPDATA%/NovaServices/annulation-confirmations-20261217.json`, hors Git. L’empreinte est `2883eee99292c6ddcd608c36ee853f1d2af2564efc29055253e376d1cb6aa65f`. Le témoin du retour arrière fait partie du lot, avec son dépôt et son historique inchangés.

1. Après accord pour enregistrer et publier le correctif, repérer et construire l’image à partir de son commit, conserver les images `4317888` et `0f29b72` et vérifier que les deux canaux email restent désactivés et que la tâche de confirmation est inactive. Le code d’affichage reste compatible avec les états actuellement enregistrés.
2. Dans le projet Supabase fictif, appliquer `20261217220000_cancel_fictitious_confirmations.sql` une fois l’application autorisée. Cette migration crée l’opération et le nouvel état, sans annuler de confirmation. Vérifier `has_function_privilege` pour refuser l’exécution aux rôles de dépôt, internes, de confirmation et de surveillance. Publier l’image compatible avant de créer le premier état Annulé.
3. Vérifier le manifeste avec `Get-FileHash -Algorithm SHA256` et comparer les huit lignes à l’état courant. Dans une transaction explicite, appeler uniquement `nova.cancel_fictitious_confirmations` avec l’identifiant d’administrateur et les huit références de ce manifeste. Utiliser un délai d’attente de verrou court. Contrôler le retour `8`, huit annulations horodatées et attribuées, zéro tentative, ainsi que l’égalité des statuts, dates et historiques avec le manifeste avant de valider la transaction. Toute divergence impose un `ROLLBACK`. La fonction refuse un lot dont une ligne a changé, dont une référence n’est pas fictive ou dont une tentative existe.
4. Après validation, vérifier sur la cible que l’état Annulé s’affiche sans bouton de relance, que le dépôt témoin reste consultable, que les onze confirmations acceptées sont intactes et que les deux canaux restent désactivés. Si un problème survient avant l’annulation, remettre l’image `4317888` et laisser la migration sans données nouvelles. Après annulation, conserver l’état Annulé et les traces, et rétablir uniquement une image compatible avec cet état. Revenir aux images historiques sans correctif dégraderait le suivi public et interne. Ne jamais replacer les entrées annulées en attente pour un retour arrière.

Le manifeste a été obtenu en lecture seule. La migration, l’annulation et la publication du correctif n’ont pas été exécutées.

**Recontrôle du lot et du retour arrière.** L’empreinte du manifeste privé correspond au relevé initial. Il contient exactement huit références distinctes de l’environnement `challenge`, dont le témoin du retour arrière. Sur base jetable, le test couvre désormais un lot complet de huit, un lot trop grand, un doublon et une relance manuelle après annulation. Il compare les lignes des demandes et leurs historiques avant et après l’opération et confirme qu’aucune tentative d’envoi n’est créée. Le précontrôle de couverture de l’export a également réussi. Ces résultats n’attestent aucun changement sur le projet hébergé.

Mamod a créé le contrôle **Nova Services - Cible de remise**, en pause, avec une période de cinq minutes, un délai de grâce de cinq minutes et les intégrations Proton et Yahoo associées. L’URL a été saisie en mode masqué puis enregistrée par SSH dans le fichier privé `/etc/nova/surveillance.env`, propriétaire `root`, mode `0600`. Le contrôle de configuration renvoie `{"sonde":true,"relais":true}`. Le fichier chiffré de transfert a été retiré du poste après succès.

Depuis le VPS, la négociation TLS avec `hc-ping.com` a réussi en vérifiant le certificat et le nom du serveur, sans requête vers le contrôle. Le service et le minuteur passent le contrôle systemd. La sonde réelle indique toujours `file: retard` et `sauvegarde: indisponible`. Le minuteur reste désactivé et inactif, le contrôle en pause et les deux canaux email de l’application coupés. Avant activation permanente, vérifier l’état nominal, puis mesurer l’alerte et le rétablissement lors d’un exercice contrôlé sur la cible. Comparer le délai constaté à l’objectif de 15 minutes. Aucune notification de ce contrôle n’a été déclenchée.

Le 18 décembre, depuis une session SSH par clé rétablie, le conteneur publié confirme la version `43178880263415ce7c040aa0cc9be069f18e9fde` et les deux canaux email désactivés. Le minuteur de surveillance est désactivé et inactif. La commande `--verifier-sonde`, sans transmission Healthchecks, retourne encore `file: retard` et `sauvegarde: indisponible`. L’annulation, sa migration et la publication compatible restent à autoriser. La recette d’alerte sur la cible attend un état nominal constaté.

**Exécution du 18 décembre.** Le correctif d’annulation `d11b085f9e2bf07dcbfe95ec014d4b7fb4c8ee3e` a été publié depuis l’image `sha256:a00d5ebb66026b5c0479a9f6c6666dfbfa21a9a9dac8f93fec8ade61adc5cb80`, sans push. Les deux images historiques étaient disponibles. La migration a été appliquée avant les changements d’état et le contrôle confirme que les rôles applicatifs ne peuvent pas appeler la fonction administrative. HTTPS et les catégories répondent sur la version compatible. La transaction a validé les huit références et leurs historiques, puis a enregistré huit annulations sans tentative. Une lecture séparée confirme huit traces horodatées et huit actions attribuées à l’administrateur. Le conteneur confirme les deux canaux email désactivés. Le premier précontrôle avait échoué car son libellé était transmis à `psql` comme nom de base. La correction du lanceur a permis l’exécution sans changement de mécanisme. La sonde réelle voit maintenant la file et le reçu en état `ok`. Après annulation, utiliser uniquement une image compatible avec cet état pour un éventuel retour applicatif.

**Exercice Healthchecks sur la cible.** Depuis le VPS, la sonde a transmis l’état nominal à **06:18:15 UTC**, un échec simulé à **06:18:18 UTC** et le résultat nominal réel de reprise à **06:18:58 UTC**. Identifiant de journal `315db801-b7c6-4974-9e53-645572038ab6`. Le tableau du contrôle **Nova Services - Cible de remise** confirme les transitions UP → DOWN → UP, puis sa remise en pause. L’échec simulé a duré environ 40 secondes. Yahoo affiche les deux notifications à **07:18, heure de Paris**, dans la même minute que les signaux. Les deux sujets DOWN et UP ont été constatés dans Proton avant **07:23**, ce qui borne le délai sous cinq minutes pour les deux notifications. L’heure de remise exacte n’est pas visible dans le relevé Proton. La dernière lecture directe de la sonde confirme la file et la sauvegarde en état nominal. Les deux minuteurs restent désactivés et les canaux email applicatifs coupés. [Fonctionnement des signaux Healthchecks](https://healthchecks.io/docs/)

Pour les mesures connectées sans fichier de sessions, depuis PowerShell à la racine du dépôt, saisir les mots de passe dans Edge uniquement. Utiliser deux comptes fictifs différents. Le banc attend la liste après chaque connexion et mesure ensuite liste, recherche et détail en lecture seule. La recette interactive attend les deux connexions et reste à exercer sur ces comptes.

```powershell
node tests/recette/45-lectures-cible.mjs https://185.248.33.194 NS-5BE5EBE7FDA241838B9AEA7D4F53BED7 --connexion
```

Deux premières exécutions ont expiré avant une connexion. La séance suivante a réussi le 17 décembre à 17 h 14 UTC sur la version `4317888`, avec l’administrateur et le collaborateur fictifs actifs. Aucun fichier de session n’a été créé. Edge a mesuré les parcours depuis le PC, cache navigateur désactivé par l’interception, sur la référence du dépôt de remise. Les cinq tests ciblés du banc réussissent également.

| Parcours sur la cible | Lectures réussies | Sous 2 s | 95e centile | Maximum |
|---|---:|---:|---:|---:|
| Liste | 10/10 | 10/10 | 974 ms | 974 ms |
| Recherche | 10/10 | 10/10 | 870 ms | 870 ms |
| Détail | 10/10 | 10/10 | 910 ms | 910 ms |

Les deux connexions et les lectures couvrent le parcours connecté de 4.1 et les mesures de lecture de 4.5. Le dépôt initial, dont la référence a servi à la recherche et au détail, a été confirmé en 620 ms. Il reste l’email ciblé après accord sur un dépôt adressé à Yahoo dès le départ.

1. **Avant publication, avec Mamod et le responsable technique.** La cible approuvée est le VPS OuiHeberg avec `https://185.248.33.194`. Identifier le responsable de la démonstration et le contact de support. Obtenir l’autorisation de publication d’essai. Valider les garanties du canal et du stockage avant usage. Les données de la recette restent fictives et la notice réelle relève d’une ouverture ultérieure.
2. **Sur la cible approuvée, avec le responsable technique.** Depuis le dossier Compose, relever la configuration déployée et la version du processus. Les commandes ci-dessous sont en lecture seule. La version doit correspondre au commit choisi. Les ports privés ne doivent pas écouter sur une adresse publique. Vérifier aussi les règles du pare-feu et du fournisseur. Ces commandes n’exportent ni le fichier d’environnement ni les modèles de configuration contenant des secrets.

   ```bash
   nova_compose=(sudo docker --host unix:///var/run/docker.sock compose
     --project-name nova-challenge --env-file /etc/nova/deploiement.env
     -f /opt/nova-services/scripts/exploitation/compose.nova.yaml)
   "${nova_compose[@]}" ps next
   "${nova_compose[@]}" images next
   "${nova_compose[@]}" exec -T next node -p 'process.env.NOVA_RELEASE_VERSION ?? "version absente"'
   sudo ss -lnt
   ```

3. **Depuis PowerShell sur le PC de recette, après publication autorisée.** Rassembler les vérifications publiques en une commande depuis la racine du dépôt. Utiliser l’origine HTTPS, le commit complet relevé sur l’hôte et le contact de support validé. Attendre sept contrôles publics conformes, les trois résultats de la notice à `true` et un code 0. `écart` désigne une réponse contraire à l’attendu et `indisponible` un contrôle qui n’a pas abouti. La version déclarée dans ce relevé doit être jointe à la preuve de version relevée sur l’hôte. Les ports privés, droits SQL, proxy et parcours connectés ont leurs preuves propres.

   ```powershell
   $novaRecette = Read-Host 'Origine HTTPS de recette autorisée'
   $novaVersion = Read-Host 'Commit complet relevé sur le serveur'
   $novaSupport = Read-Host 'Adresse publique de support validée'
   node tests/recette/4-releve-cible.mjs $novaRecette $novaVersion $novaSupport |
       Tee-Object -FilePath "$env:TEMP\nova-releve-cible.json"
   $LASTEXITCODE
   ```

4. **Sur la même cible isolée, sous contrôle technique.** Après le prévol, faire la recette connectée 4.1/4.2/P-1. Utiliser le banc de dépôt ci-dessous pour chronométrer une demande fictive et relever sa référence. Utiliser la même demande pour le contrôle email ciblé, la connexion et le détail. Garder la base en place, revenir au paquet compatible et retrouver la même référence. Tester l’adresse réellement vue par le proxy. Pour 4.5, mesurer les quatre parcours séparément. Le banc de lectures couvre liste, recherche et détail. Le quota reste actif et un refus HTTP 429 est consigné. [Relevé d’exploitation](4-exploitation-et-ouverture.md)
5. **Alertes et restauration sur la même cible, hors charge.** Pour 2.2 et 4.6, provoquer une seule fois un échec fictif contrôlé et confirmer la réception et le rétablissement par le canal retenu. Relever les heures à la réception, avec une cible de moins de 15 minutes. Pour 4.7, restaurer une sauvegarde réellement déposée dans une instance isolée et comparer l’âge du point et le temps de reprise à 24 heures et un jour ouvré. Les commandes de restauration et les résultats attendus détaillés figurent dans le relevé dédié. [Sonde et sauvegardes](4-6-4-7-sonde-et-sauvegarde.md)
6. **Dossier de remise.** Joindre la preuve Yahoo déjà validée et le résultat ciblé de la version publiée. Réunir les preuves 4.1 à 4.8, le relevé de l’exercice fictif 5.1 et le bilan 5.2 dans le dossier 4.9. [Relevé Yahoo](3-5-4-5-confirmations-2026-12-11.md) · [Fiches de recette](5-fiches-pilote.md)

## Preuves déjà obtenues pour le prévol

- Application locale et Edge : six contrôles conformes. Navigation sans compte et sans données privées dans le rapport. Aucun dépôt, aucun envoi.
- Tests automatisés avec réponses simulées : sept contrôles conformes dans le cas nominal. Une redirection vers un autre site, une sonde accessible sans secret, un catalogue absent et le navigateur indisponible sont distingués. Une URL avec des identifiants est refusée avant la première requête.
- Contrôle manuel de Mamod le 16 décembre : formulaire, notice détaillée et support, connexion administrateur, liste paginée, recherche dans À traiter avec un seul résultat, dépôt original, statut En cours et historique attribué. Contrôle local en lecture seule. [Relevé de recette](5-fiches-pilote.md#bilan-de-recette-pour-la-remise)
- Cible hébergée : aucun contrôle lancé. Restent notamment le certificat HTTPS de la cible, la redirection HTTP réelle, les ports, le proxy et les parcours après publication. Aucun statut de story ne change sur ces seules preuves.

## Banc de lectures de la cible 4.5

Pour la remise, préparer un petit jeu fictif et deux comptes actifs sur la cible autorisée. Avec deux états de session distincts, lancer la commande ci-dessous. Elle mesure dix affichages par parcours et signale les erreurs et dépassements observés. Le dépôt se mesure séparément avec le banc dédié.

Le prototype du relevé a été exécuté dans Edge sur une compilation de production **locale**, avec 25 demandes fictives, deux sessions, dix opérations par parcours et aucun email. Le maximum de l’échantillon était de **2 282 ms** pour la liste (9 sur 10 sous 2 s), **1 203 ms** pour la recherche, **767 ms** pour le détail et **466 ms** pour le dépôt. Les 40 opérations ont réussi. L’écart d’un affichage de liste est à comparer au relevé de la cible.

Le fichier privé `nova-sessions.json` contient les états Playwright `storageState` des comptes sur le même hôte. Ces états donnent accès aux sessions. Les garder hors du dépôt, les retirer et révoquer les sessions à la fin de la séance. Un compte dupliqué ou une session expirée est refusé avant le lancement d’Edge.

```powershell
$novaRecette = Read-Host 'Origine HTTPS de recette autorisée'
$novaReference = Read-Host 'Référence fictive à retrouver'
node tests/recette/45-lectures-cible.mjs $novaRecette $novaReference "$env:TEMP\nova-sessions.json" |
    Tee-Object -FilePath "$env:TEMP\nova-lectures-cible.json"
$LASTEXITCODE
```

Le rapport de remise donne dix mesures par type de lecture et les écarts observés par rapport à deux secondes. Les expirations restent dans le total et aucun cookie ne figure dans le rapport. Le scénario effectue uniquement des lectures. Pour une qualification de capacité facultative, après autorisation de la charge, ajouter `--capacite` avant le tube PowerShell et fournir 20 sessions sur un jeu de 10 000 demandes fictives. Ce mode mesure 100 opérations par type et attend au moins 95 lectures sous deux secondes.

## Banc de dépôt de la cible 4.5

Depuis PowerShell à la racine du dépôt, après autorisation de la publication d’essai, du dépôt et du contrôle email ciblé. Réutiliser les variables du précontrôle email déjà chargées dans la session pour cette cible (`NOVA_CONFIRMATION_WORKER_SECRET` et `NOVA_EMAIL_TEST_RECIPIENT`). Le précontrôle vérifie en lecture seule le mode recette du serveur et la correspondance avec la boîte maîtrisée.

```powershell
$novaRecette = Read-Host 'Origine HTTPS de recette autorisée'
node tests/recette/45-depot-cible.mjs $novaRecette --depot-fictif |
    Tee-Object -FilePath "$env:TEMP\nova-depot-cible.json"
$LASTEXITCODE
```

Le relevé couvre un navigateur Edge sans compte, un formulaire fictif et une mesure du clic jusqu’à l’affichage de la référence. Le code 0 confirme que la référence a été affichée. Examiner aussi `sousLaCible` pour relever un dépassement du repère de trois secondes. Si une requête a été transmise sans référence visible, vérifier d’abord dans la liste et les traces avant toute répétition. Le scénario autorise une seule requête de dépôt, sans nouvelle tentative ni redirection de cette requête. La tâche email de la cible peut prendre en charge cette confirmation. Relever son acceptation et sa réception séparément, avec la même référence.

Preuve locale du banc Edge sur serveur fictif. La confirmation et la référence ont été relevées pour un HTTP 201. Le refus HTTP 429 a été consigné. Dans les deux cas, les tentatives vers une autre adresse et la répétition du dépôt ont été bloquées avant d’atteindre le serveur. Le précontrôle refusé a empêché le lancement d’Edge. Aucun email envoyé.

## Notice pédagogique sur la cible 4.8

Le relevé groupé ci-dessus inclut la 4.8. Pour un diagnostic ciblé, cette commande vérifie la notice, l’invitation à saisir des données fictives, l’avertissement du champ de description, l’ouverture du détail et la concordance des liens avec le contact visible. Les trois résultats attendus sont `true` et le code est 0. Le relevé ne contient pas l’adresse.

```powershell
$novaSupport = Read-Host 'Adresse publique de support validée'
node tests/recette/48-notice-cible.mjs $novaRecette $novaSupport |
    Tee-Object -FilePath "$env:TEMP\nova-notice-cible.json"
$LASTEXITCODE
```

Le scénario Edge a confirmé ces trois points sur l’application locale en cours d’exécution. Avec un contact attendu différent, le contrôle a signalé l’écart. La vérification sur la version publiée reste à effectuer.

Le 17 décembre, les quatre tests du relevé groupé ont réussi, dont un scénario Edge sur serveur fictif. Le contrôle complémentaire de l’invitation aux données fictives et de l’avertissement de saisie a aussi réussi sur l’application locale après vérification des connexions Supabase. La phase de recette hébergée reste à effectuer.
