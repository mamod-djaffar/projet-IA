# Nova Services — Les 27 stories BMAD

État du 17 décembre 2026. Les statuts sont copiés du suivi BMAD et les intitulés viennent d’epics.md. C1, C2, etc. renvoient à la numérotation des critères de la story. Une preuve locale reste identifiée comme telle. Pour les stories terminées, le tableau reprend la validation enregistrée par BMAD ou par Mamod.

**Total** — 19 `done`, 8 `in-progress`, 0 `backlog`. Le pilote réel de deux semaines, la formation réelle, la comparaison des oublis, la généralisation et la charge à 20 connexions simultanées et 10 000 demandes restent des perspectives facultatives d’exploitation réelle.

| Travail restant | Nombre | Stories |
|---|---:|---|
| Chaîne périodique et compte rendu sur la cible | 1 | 4.6. Réception réelle en recette acquise pour 2.2 et 4.6. |
| Validation sur l’environnement retenu et décisions d’exploitation | 5 | 4.1, 4.2, 4.5, 4.7, 4.8. Le contrôle P-1 du proxy reste dans le dossier avant ouverture. |
| Dossier de remise et bilan de recette | 2 | 4.9, 5.2. Le guide et l’exercice de 5.1 sont acquis. |

| Story et intitulé | Statut BMAD | Critères validés ou preuves disponibles | Critères restant à satisfaire | Intervention de Mamod |
|---|---|---|---|---|
| **1.1** — Déposer une demande sans compte | `done` | C1–C4 validés. Formulaire sans compte, catégories actives, contrôles et avertissement de sortie. Référence, création, historique et email en attente enregistrés ensemble. | Aucun pour la story. La notice complète avant usage réel relève de 4.8. | — |
| **1.2** — Retrouver le résultat d’un envoi interrompu | `done` | C1–C4 validés. Même référence après reprise, saisie conservée selon le cas, catégorie désactivée corrigible, nouvelle demande avec référence distincte. | Aucun. | — |
| **1.3** — Entrer dans l’espace interne et en sortir | `done` | C1–C4 validés. Connexion, erreur générique, déconnexion, expiration, compte désactivé et refus de rôle. | Aucun. Les contrôles de l’hébergement relèvent de 4.2. | — |
| **1.4** — Parcourir les demandes à traiter | `done` | C1–C4 validés. Six informations, persistance après redémarrage, pages de 25, vue À traiter et états de liste. | Aucun. | — |
| **1.5** — Rechercher et filtrer les demandes | `done` | C1–C4 validés. Recherche, filtres combinés, dates inclusives, retour et pagination, vide et remise à zéro. | Aucun. | — |
| **1.6** — Lire le dépôt original et revenir à la liste | `done` | C1–C3 validés. Détail fidèle et en lecture seule, historique de création, retour, demande absente et refus d’accès. | Aucun. | — |
| **1.7** — Changer le statut et voir son historique | `done` | C1–C4 validés. Quatre transitions, commentaires, historique attribué, réouverture et refus des états interdits. | Aucun. Le seuil de 1 000 caractères reste le réglage provisoire du PRD. | Confirmer le seuil définitif si une décision est souhaitée. |
| **1.8** — Garder ma saisie si quelqu’un a déjà modifié la demande | `done` | C1–C3 validés. Conflit sans écrasement, brouillon conservé et échec simulé sans écriture partielle. | Aucun. | — |
| **2.1** — Connaître l’état de mon email de confirmation | `done` | C1, C3 et C4 vérifiés en recette ou en simulation. C2 vérifié sur Yahoo, message reçu et contenu conforme. | La mesure de moins de cinq minutes relève de la 4.5. | Aucun pour cette story. Conserver la première référence comme preuve. |
| **2.2** — Suivre les tentatives automatiques | `done` | C1–C4 validés. Suivi administrateur et rapprochement acquis. Limite, résultat incertain et absence de doublon vérifiés. Recette réelle le 16 décembre avec sonde 200 → 503 → 200, quatre notifications confirmées et code 0. | La vérification de la chaîne périodique sur la cible relève de 4.6. | — |
| **2.3** — Relancer la confirmation à l’adresse initiale | `done` | C1–C4 validés. Annulation, conflit entre deux onglets, auteur, état final et réception contrôlés. Un envoi TEM, compteur automatique à 1 sur 3. Refus collaborateur exercé en recette. | Aucun pour cette story. | Aucune. |
| **3.1** — Inviter une personne et voir son activation | `done` | C1–C4 validés. Invitation réelle, activation, rôle, lien à usage unique et renvoi explicite sur un seul compte. Après migration, deuxième invitation ordinaire refusée et aucun nouvel email TEM. | Aucun pour cette story. | Aucune. |
| **3.2** — Retrouver l’accès à mon compte | `done` | Récupération réelle validée, ancien mot de passe, ancienne session et lien réutilisé refusés. Trois envois `sent` chez TEM et reçus sur Orange, deux à 18 h 34 et un à 18 h 41. | Aucun. | — |
| **3.3** — Retirer ou rendre les accès d’un collègue | `done` | C1–C4 validés. Annulation, changement de rôle, retrait d’accès en session, reconnexion, historique et protection du dernier administrateur. | Aucun pour la story. La durée d’identification des anciens comptes relève de 4.8. | — |
| **3.4** — Tenir les catégories à jour | `done` | C1–C4 validés. Catégories initiales, gestion, rattachement historique, doublons, dernière catégorie et trace. | Aucun. | — |
| **3.5** — Mettre à jour le contact de support | `done` | C1–C3 validés. Annulation, refus de saisie, droits et propagation vérifiés dans Edge sur base fictive. Le contact d’une confirmation reçue sur Yahoo correspond à l’adresse Supabase et au formulaire. | Aucun. | — |
| **4.1** — Vérifier une publication et savoir revenir en arrière | `in-progress` | C3 démontré localement. Une demande créée sur la version récente est restée visible après retour à la version précédente. Lanceur de retour préparé. Guide de configuration spécifique à OuiHeberg VPS Linux 04G à Marseille. | C1–C3 sur l’environnement retenu. Relevé de publication, preuves prestataires, recette post-publication et retour hors production sur l’hébergement. | Confirmer l’accès à la cible, puis autoriser séparément la publication d’essai. Désigner la personne responsable et valider le relevé. |
| **4.2** — Vérifier les accès autorisés et interdits | `in-progress` | C1–C2 vérifiés localement sur quatre profils et confirmés pour les accès administratifs du lot connecté. Contrôles PostgreSQL distincts. | C3 sur l’hébergement. HTTPS, secrets, mots de passe et absence d’exposition publique de la base et des outils privés. | Donner un accord distinct pour la vérification d’hébergement avec le responsable technique. |
| **4.3** — Tester les limites de dépôt et de connexion | `done` | C1–C3 vérifiés localement. Seuils, délai, réseau partagé, compte visé depuis plusieurs adresses, validation des données et référence retrouvée malgré le quota. Seuils de départ déjà acceptés. | Le contrôle du proxy cible reste exigé par P-1 avant ouverture et figure dans le dossier 4.9. | Aucune pour cette story. |
| **4.4** — Parcourir le site au clavier et sur téléphone | `done` | C1–C4 validés. Clavier, largeur, zoom à 200 %, focus, boutons, lisibilité, contrastes et données identiques en mobile. | Aucun. | — |
| **4.5** — Vérifier les délais et le parcours complet sur des demandes fictives | `in-progress` | Petit banc Edge local sur compilation de production : 40 affichages réussis, avec un dépassement pour la liste. Le banc SQL a retrouvé 20 dépôts et vérifié la reprise sans doublon et 10 traitements. Yahoo : dix confirmations sous cinq minutes, borne de 56 388 ms. Banc de dépôt unique prêt et testé sur serveur fictif. | Mesures proportionnées et contrôle email ciblé sur la version déployée. | Autoriser un seul dépôt fictif à mutualiser avec le contrôle email ciblé lors de la recette cible. |
| **4.6** — Recevoir une alerte et orienter une personne en cas de panne | `in-progress` | Recette réelle Nova sur le contrôle dédié le 16 décembre. DOWN puis UP, alertes et rétablissement reçus sur Proton et Yahoo. Minuteur et journal vérifiés localement. | Réception et délai de la chaîne périodique sur la cible, contact de secours et compte rendu de reprise. | Créer le contrôle distinct sur Healthchecks lors de la mise en service autorisée. |
| **4.7** — Restaurer une sauvegarde sans rouvrir d’anciens accès | `in-progress` | Export, chiffrement et restauration native vérifiés avec des données fictives. C2 vérifié dans Edge avec envois coupés. Précontrôle de couverture Nova/Auth testé localement. Minuteur quotidien validé sans activation. | Qualifier le profil d’export Supabase dédié. Les quatre lectures S3 sont refusées au reader. Vérifier la configuration et la restauration d’un point externe protégé sur la cible isolée. | Maintenir le suivi du ticket Scaleway. Le repli Backblaze reste soumis à accord. |
| **4.8** — Informer les demandeurs et exercer leurs droits | `in-progress` | Notice détaillée et contact vérifiés localement par Mamod. Exercice fictif des droits, revue à 90 jours et réapplication après restauration éprouvés localement. Le contrôle automatisé de la notice passe sur l’application locale et détecte un contact différent. | Appliquer le contrôle en lecture seule au formulaire de la version en ligne. | Désignation du responsable et mentions définitives réservées à un usage réel. |
| **4.9** — Décider si le challenge peut être livré | `in-progress` | Dossier de remise préparé. Les preuves fictives de retranscription sont conservées. | URL, version, preuves cible, écarts et décision de remise. | Autoriser la publication séparément, puis valider le dossier complet. |
| **5.1** — Exercer le suivi avec des comptes fictifs | `done` | Deux comptes fictifs ont réussi connexion, recherche, traitement, historique et retour dans À traiter dans Edge. Le guide indique l’action suivante pour Nouvelle et En cours. Contrôle manuel de lecture consigné le 16 décembre. | Joindre les preuves déjà acquises au dossier 4.9. | — |
| **5.2** — Préparer le bilan de recette | `in-progress` | Bilan de remise lu par Mamod, avec distinction entre les preuves locales et celles de la cible. | Ajouter la version publiée, ses résultats et l’arbitrage des éventuels écarts. | Relire uniquement les compléments au moment de la remise. |

## Ce que Mamod peut vérifier à l’écran

Les contrôles des stories terminées servent de repères et n’ont pas à être rejoués pour ce lot.

| Story | Écran ou preuve visible |
|---|---|
| 1.1 | Formulaire public, erreurs par champ et référence après dépôt. |
| 1.2 | Après interruption, saisir ou retrouver la demande sans générer un doublon. Une nouvelle demande reçoit une référence distincte. |
| 1.3 | Écran de connexion, session expirée, déconnexion et refus d’un accès interdit. |
| 1.4 | Liste interne, pages de 25 et vue À traiter. |
| 1.5 | Recherche, filtres combinés, liste vide et remise à zéro. |
| 1.6 | Dépôt original en lecture seule, événement de création et retour à la liste. |
| 1.7 | Formulaire de traitement et transition attribuée dans l’historique. |
| 1.8 | Deux onglets, message de conflit et conservation du brouillon. |
| 2.1 | Confirmation de dépôt, référence et état de l’email. |
| 2.2 | Détail administrateur, historique des tentatives. Lors de l’exercice réel, confirmer la réception de l’alerte et du rétablissement. |
| 2.3 | Bouton de relance et confirmation, puis une seule relance attribuée. |
| 3.1 | Équipe, invitation, activation et renvoi explicite sur le même compte. |
| 3.2 | Connexion et réinitialisation, avec refus de l’ancien mot de passe et du lien réutilisé. |
| 3.3 | Équipe, rôle, désactivation, refus dans la session concernée et historique. |
| 3.4 | Administration des catégories et catégorie historique conservée dans le détail. |
| 3.5 | Contact de support dans l’administration, le formulaire et le message reçu lors de la recette acquise. |
| 4.1 | Sur la cible autorisée, version publiée et demande récente encore visible après retour à la version précédente. |
| 4.2 | Sur la cible autorisée, HTTPS, refus selon le profil et accès privés dans le relevé technique. |
| 4.3 | Message de seuil atteint avec délai et référence existante toujours disponible. |
| 4.4 | Formulaire et détail à 200 %, au clavier, avec focus visible et retour du focus après annulation. |
| 4.5 | Après autorisation, relevé proportionné de dépôt, liste, recherche et détail avec les écarts visibles. Recette Yahoo déjà acquise, contrôle email ciblé restant. |
| 4.6 | Santé de la sonde, réceptions d’alerte et de rétablissement, horodatage dans le relevé. |
| 4.7 | Console Scaleway avec version et verrou à 30 jours. Sur le banc restauré, dépôt, connexion, consultation et traitement. |
| 4.8 | Notice courte et détaillée au formulaire et lien de contact. Faire valider la version réelle et examiner le relevé des droits. |
| 4.9 | Dossier de remise avec URL, version, preuves, responsable de la démonstration et décision. |
| 5.1 | Avec un compte fictif, retrouver la référence, vérifier la transition dans l’historique puis la présence dans À traiter. Le guide doit suffire pour refaire le parcours. |
| 5.2 | Bilan de remise avec preuves existantes, contrôles encore attendus, réceptions distinctes des acceptations et écarts identifiés. |

## Travaux et validations des 8 stories ouvertes

| Story | Développement ou mise en place encore nécessaires | Validation restante |
|---|---|---|
| **4.1** | Préparer les deux versions compatibles et la configuration sur l’hébergement de recette après autorisation. Retour sur base partagée et prévol en lecture seule vérifiés localement. | C1–C3 sur la cible. Relever version, environnement et garanties, puis vérifier dépôt, email test, connexion et détail. Retrouver une demande créée après publication une fois l’ancienne version remise. |
| **4.2** | Configurer HTTPS, réseau privé et accès d’administration sur la cible approuvée. Prévol automatisé vérifié localement. Aucun changement de droits applicatifs identifié. | C3 sur la cible. Contrôler TLS, séparation des secrets et invisibilité publique de la base et des outils privés. Garder les preuves locales C1–C2. |
| **4.5** | Le banc de lectures lance le scénario de remise par défaut. Préparer le relevé du dépôt en respectant les quotas actifs. | Mesurer les quatre parcours et effectuer un contrôle email ciblé sur la version publiée. La recette Yahoo existante est acquise. |
| **4.6** | Minuteur, journal et saisie masquée de l’URL préparés. | Vérifier sur la cible l’alerte, la reprise, les journaux liés à la version et le contact de secours. La qualification du parcours Healthchecks en recette est acquise. |
| **4.7** | Le bucket et les deux profils existent. Confirmer les droits d’inspection et installer le minuteur validé sur le poste autorisé après la recette. | Constater les quatre lectures, déposer et restaurer l’archive fictive, puis qualifier la cadence, les points récupérables et les délais sur la cible isolée. |
| **4.8** | Notice intégrée, contact configuré et exercice fictif documenté. | Vérifier la notice et le contact sur la version publiée. Approbations supplémentaires avant un usage réel. |
| **4.9** | Rassembler les preuves dans le dossier préparé avec le guide 5.1 et le bilan 5.2. | Version en ligne, responsables de la démonstration, écarts et décision de remise. |
| **5.2** | Bilan de remise préparé. | Ajouter les résultats de la cible et les corrections ou écarts avant 4.9. |

### Lots de construction et critères encore ouverts

| Lot | Story | Preuve acquise | Critères et dépendance restants |
|---|---|---|---|
| Surveillance | **4.6** | C1 et C3 exercés localement. Sonde et relais réel vérifiés en recette le 16 décembre. | C2 et C4 sur la cible : relever réception, rétablissement, contact de secours, diagnostic et reprise. |
| Restauration | **4.7** | C2–C3 exercés sur banc isolé, avec envois coupés. La tâche vérifie désormais la couverture Nova/Auth avant l’export. | C1 : profil Supabase, rôles et réglages de reprise, quatre lectures Scaleway et point externe protégé. Rejouer C2–C3 sur ce point isolé et mesurer C4. Ce lot avance indépendamment du VPS dès que les accès dédiés existent. |
| Préparation de la cible | **4.1** | Guide, paquet autonome, prévol et retour de version local sur la même base. | C1–C3 sur le VPS : environnement et version exacte, garanties et séparation, dépôt, email ciblé, connexion, lecture et retour de version. |
| Préparation de la cible | **4.2** | C1–C2 sur banc isolé, rôles PostgreSQL et refus vérifiés. | C3 : certificat, séparation des secrets, ports et accès aux outils, plus contrôle de l’adresse client derrière Nginx. |
| Préparation de la cible | **4.5** | C3 acquis sur les dépôts, reprises et traitements fictifs, preuves Yahoo et panne conservées pour C4. | C1–C2 : mesures du petit échantillon de remise sur le VPS. C4 : un email ciblé distinguant acceptation et réception. |
| Préparation de la cible | **4.8** | Notice locale et contact approuvés. C2–C4 exercés sur données fictives. | C1 : présence de la notice et du contact sur la version en ligne. |
| Dossier | **5.2** | Bilan préparé, distinctions entre les preuves relues par Mamod. | C1–C2 : compléter version publiée, résultats, liens vers les contrôles et traitement des écarts. |
| Dossier | **4.9** | Guide et exercice 5.1 disponibles. | C1–C2 après 5.2 : ajouter URL, version, preuves, responsable de la démonstration et décision de remise datée. |

## Séances groupées pour lever les dépendances

Mamod conserve le PC, Supabase, Scaleway TEM et Healthchecks. La [préparation de la recette](tests/4-cible-recette-groupee.md#critères-et-ressources-avec-le-choix-de-mamod) indique pour chaque story les preuves réalisables avec ces ressources et celles qui restent liées à la cible ou au stockage externe. Le [dimensionnement](tests/4-dimensionnement-cible.md) reste disponible si la question d’un hébergement est rouverte.

1. **Choisir la cible de remise.** Retenir l’hébergement Next.js avec Supabase existant et faire autoriser l’achat ou la publication séparément si nécessaire. Désigner le responsable de la démonstration et confirmer le contact de support. [Comparatif d’hébergement](tests/4-dimensionnement-cible.md)
2. **Regrouper la recette sur la cible autorisée.** Vérifier publication, HTTPS, isolation, limites derrière le proxy, retour arrière, notice, échantillon de performance et email ciblé. Utiliser une même demande fictive quand les parcours le permettent. Faire un exercice d’alerte et de rétablissement commun à 2.2 et 4.6. [Recette groupée](tests/4-cible-recette-groupee.md)
3. **Qualifier le stockage en parallèle.** Attendre le diagnostic Scaleway pour vérifier le dépôt et restaurer le point externe protégé. Garder Backblaze B2 en repli, sous réserve d’accord. [Stockage et restauration](spec-4-7-stockage-et-planification.md)
4. **Préparer la décision de remise.** Ajouter les preuves de la cible au bilan 5.2 et joindre les preuves acquises de 5.1 au dossier 4.9. La direction date sa décision de remise sur données fictives. [Bilan de recette](tests/5-fiches-pilote.md#bilan-de-recette-pour-la-remise)
