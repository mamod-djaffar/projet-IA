---
title: 'Se connecter et consulter les demandes'
type: 'feature'
created: '2026-12-04'
status: 'in-review'
context: ['_bmad-output/planning-artifacts/epics.md']
---

## Périmètre

- 1.3 · Connexion, déconnexion et contrôle des accès E03/E09, selon FR-4, FR-10, NFR-1, AD-1 et AD-2.
- 1.4 · Liste E05, tri stable et pages de 25, vue À traiter, mêmes informations sur ordinateur et téléphone, selon FR-2, FR-5 et AD-4.

Ce lot suit l’ordre validé et fournit un parcours testable depuis le dépôt public jusqu’à la liste de l’équipe. Le détail de la demande, le traitement, la recherche et la gestion des comptes suivent leurs stories prévues.

## Implémentation

- Next.js vérifie l’identité avec Supabase Auth côté serveur. Les cookies de session restent inaccessibles au JavaScript du navigateur. Les réponses internes et de session sont privées et sans cache. La déconnexion retire les cookies et ferme la session de ce navigateur.
- PostgreSQL applique les droits de lecture du rôle serveur dédié dans la transaction qui reçoit l’identité vérifiée. La liste présente le résumé des demandes et contrôle l’activité du profil à chaque lecture. Le seuil de connexion est partagé en base, par adresse réseau et par compte.
- Le premier administrateur est préparé par la procédure SQL privée après la création de son compte Auth. La migration est fournie à Mamod pour application dans Supabase.
- La revue de ce lot est effectuée sans sous-agent. L’intégration réelle de l’espace interne est à vérifier en recette après l’application de la migration et l’ajout de profils fictifs.

## Vérifications

- 16 tests automatisés réussis, avec le dépôt public testé sur son ancienne base locale isolée et les dépendances internes simulées. Les vérifications couvrent notamment les profils, les déconnexions, le compteur partagé par compte et la sélection des lignes.
- Dans Edge, le formulaire public et la connexion sont utilisables à 360 px. L’ouverture directe des pages internes sans session renvoie à la connexion, sans liste dans la réponse. Les réponses privées demandent au navigateur de ne pas les mettre en cache.
- La syntaxe des 23 instructions PostgreSQL et des 3 routines est vérifiée par analyse statique. Le test des droits sur la base de recette reste à lancer après la migration. Celle-ci n’a été exécutée dans aucun environnement.
