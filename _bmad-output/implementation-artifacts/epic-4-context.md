# Epic 4 Context: Vérifier l’application avant usage réel

<!-- Compilé à partir des documents de planification de Nova Services. -->

## Goal

Vérifier sur des données fictives que le site peut être utilisé, protégé, mis à jour et rétabli. Conserver les preuves, les écarts et les décisions d’exploitation avant toute ouverture du pilote.

## Stories

- Story 4.1 – Vérifier une publication et savoir revenir en arrière.
- Story 4.2 – Vérifier les accès autorisés et interdits.
- Story 4.3 – Tester les limites de dépôt et de connexion.
- Story 4.4 – Parcourir le site au clavier et sur téléphone.
- Story 4.5 – Vérifier les délais et le parcours complet sur des demandes fictives.
- Story 4.6 – Recevoir une alerte et orienter une personne en cas de panne.
- Story 4.7 – Restaurer une sauvegarde sans rouvrir d’anciens accès.
- Story 4.8 – Informer les demandeurs et exercer leurs droits.
- Story 4.9 – Décider si le pilote peut ouvrir.

## Requirements & Constraints

- Tester les rôles visiteur, collaborateur, administrateur et compte désactivé, y compris les refus directs. Le serveur vérifie les droits à chaque requête privée.
- Examiner le dépôt, le traitement et l’administration à 360 et 1 280 px. Vérifier le zoom à 200 %, l’absence de débordement horizontal et les actions au clavier.
- Mesurer séparément le dépôt, la liste, la recherche et le détail. Le scénario provisoire prévoit 10 000 demandes et 20 personnes connectées simultanément, avec 100 mesures par type. Les objectifs à vérifier sont 95 % des délais sous 3 s pour le dépôt et sous 2 s pour chaque lecture.
- Distinguer heure d’enregistrement, acceptation chez le prestataire et réception effective dans la boîte. Une panne email ne fait pas perdre la demande.
- Retenir une version de retour compatible avec la base récente. Consigner, sans secret, l’environnement et la version de chaque test de mise en service.
- Vérifier sur l’hébergement choisi les alertes, l’accès privé aux traces, la restauration et la disponibilité des responsables et de leurs suppléants. Les preuves locales ne valent que pour leur environnement.

## Technical Decisions

- Next.js sert les parcours. PostgreSQL conserve les demandes et applique les règles de données. Supabase Auth gère les comptes et les sessions. Garder les clients de recette et les envois séparés de la production.
- La file de confirmation suit au plus trois déclenchements automatiques en 24 h. La vérification d’un état en cours ou incertain ne lance pas un autre envoi.
- Les sauvegardes visent deux points par jour, trente jours de conservation et un exercice isolé avec les emails coupés. Avant réouverture, réappliquer les suppressions et retraits de droits postérieurs à l’archive. Garder les accès fermés si les preuves manquent.
- L’hébergement dans l’UE est privilégié. Vérifier la conformité RGPD et les garanties applicables aux transferts pour chaque prestataire technique avant usage réel.

## UX & Interaction Patterns

- Donner à chaque action importante un libellé et une cible d’au moins 44 px. Les textes courants visent au moins 4,5:1 et les contours et repères de focus visent 3:1 dans les contextes utilisés.
- Le lien d’évitement est le premier arrêt. Le focus est visible. Un dialogue rend le focus au déclencheur avec Échap ou Annuler et un panneau dédié place le focus sur son titre.
- Le récapitulatif d’erreurs reçoit le focus et mène à chaque champ. Les états d’attente, de succès, d’échec et de traitement se comprennent par le texte.
- Les fiches mobiles conservent les mêmes informations que le tableau. Dans le détail mobile, garder le dépôt d’origine, le traitement, le suivi email selon le rôle et l’historique.

## Cross-Story Dependencies

- Les parcours de l’épic 1 et les écrans construits dans les épics 2 et 3 fournissent les cas d’essai, y compris activation et récupération.
- Le pilote exige les preuves d’exploitation, la notice approuvée, les procédures de droits et les responsables nommés. La validation des emails réels utilise une boîte fictive contrôlée.
