---
title: 'Gérer les accès existants et les paramètres métier'
type: 'feature'
created: '2026-12-10'
status: 'done'
context: ['_bmad-output/planning-artifacts/epics.md']
---

Le lot suit 3.3, 3.4 puis 3.5. Les invitations et la récupération (3.1 et 3.2) dépendent du service d’envoi. La relance métier 2.3 dépend du suivi des envois. L’administration des comptes déjà créés, les catégories et le contact de support fonctionnent avec les briques existantes. Références FR-4, FR-9 à FR-11, NFR-1, NFR-4, NFR-7, E07 à E09, AD-1, AD-2, AD-4, AD-6, UX A-6 et A-11.

- Les panneaux de changement de rôle et de désactivation identifient le compte et l’effet. Le rôle et l’état sont revérifiés dans PostgreSQL. Un verrou commun protège le dernier administrateur actif et la confirmation contrôle que le compte correspond encore à celui affiché.
- Le contrôle de session exige une nouvelle connexion après réactivation, à partir de la date de création de la session Auth vérifiée. Le serveur lit uniquement les informations nécessaires et n’écrit pas dans les tables Auth. [Sessions Supabase](https://supabase.com/docs/guides/auth/sessions)
- Les catégories se modifient sans changer leur identifiant. La base contrôle les noms actifs après normalisation et protège la dernière catégorie active. Un conflit à la réactivation permet de choisir un autre nom dans le même panneau.
- Le contact de support commun reste l’unique valeur utilisée pour les écrans et pour les futurs messages. Les opérations écrivent une trace avec leur auteur, leur cible et une date. Le journal reste réservé au compte technique.

La migration `20261210011200_internal_administration.sql` ne dépend pas de la migration de la file d’envoi. Le lanceur `-Administration` vérifie les accès directs et l’accès administrateur sans modifier les données. Le compte technique peut retrouver les traces dans `nova.admin_events`.

Mamod a confirmé l’application de la migration et la réussite des deux tests comptés par la recette connectée. Les stories 1.3, 3.3, 3.4 et 3.5 sont terminées.

Le 11 décembre, dix confirmations distinctes ont été reçues. Le 12 décembre, Mamod a confirmé le contact affiché dans un message. La comparaison en lecture seule avec le paramètre unique Supabase et les écrans publics a réussi. Le travailleur lit ce paramètre à la réservation et l’insère dans le message. [Relevé de la recette groupée](tests/3-5-4-5-confirmations-2026-12-11.md)

## Vérifications réalisées

- Edge et PostgreSQL sur base jetable : confirmation et annulation, changements de rôle, retrait d’accès avec une session ouverte, nouvelle connexion après réactivation, intervention toujours visible dans l’historique, deux rétrogradations simultanées en conservant un administrateur actif.
- Ajout, renommage, désactivation et réactivation dans Edge, ainsi que circulation entre Paramètres et formulaire public. PostgreSQL a vérifié le doublon normalisé, le cas de réactivation après correction, la dernière catégorie active, le rattachement historique et le journal protégé.
- Contact : erreur et conservation de la saisie, annulation et modification. La nouvelle adresse a été vérifiée sur le formulaire, la confirmation, la connexion, la liste et dans les données de préparation de l’email. Une confirmation utilise aussi l’adresse actualisée si le formulaire a été ouvert avant la modification. La comparaison avec un message réellement reçu complète C2.
- La lecture du catalogue Supabase a confirmé que le propriétaire de la migration a accès aux colonnes de session utilisées. Les cinq catégories actives présentes dans la base n’ont pas de doublon après normalisation. La migration attend la recette connectée.
