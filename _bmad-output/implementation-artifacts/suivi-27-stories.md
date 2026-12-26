# Nova Services — Les 27 stories BMAD

État du 18 décembre 2026. Les statuts sont copiés du suivi BMAD et les intitulés viennent d’epics.md. C1, C2, etc. renvoient à la numérotation des critères de la story. Une preuve locale reste identifiée comme telle. Pour les stories terminées, le tableau reprend la validation enregistrée par BMAD ou par Mamod.

**Total** — 27 terminées, 0 ouverte. Les cinq epics sont terminés. Le pilote réel de deux semaines, la formation réelle, la comparaison des oublis, la généralisation et la charge à 20 connexions simultanées et 10 000 demandes restent des perspectives facultatives d’exploitation réelle.

Le [tableau détaillé des 27 stories](tests/validation-globale-2026-12-18.md#matrice-des-27-stories) présente les 95 critères. Le 24 décembre, Mamod a levé la réserve sur la première échéance quotidienne de sauvegarde après vérification des six premiers passages planifiés.

| Travail restant | Nombre | Stories |
|---|---:|---|
| Chaîne périodique et compte rendu sur la cible | 0 | 4.6. Exercice réel sur la cible, DOWN et UP reçus sur Yahoo et Proton. |
| Sauvegarde externe et restauration | 0 | 4.7. Compte dédié, export et restauration de la version exacte vérifiés. Six passages quotidiens réussis du 19 au 24 décembre. Le reçu du 24 correspond à la version protégée sur Scaleway. |
| Dossier de décision de remise | 0 | 4.9. Remise pédagogique validée le 18 décembre 2026. |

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
| **4.1** — Vérifier une publication et savoir revenir en arrière | `done` | Version et URL publiées, dépôt mesuré et référence conservée lors du retour hébergé. Connexions, lectures et réception Yahoo ciblée validées. | Aucun. | — |
| **4.2** — Vérifier les accès autorisés et interdits | `done` | Quatre profils vérifiés par SQL sur Supabase. Refus directs et retrait à session ouverte acquis sur le banc. HTTPS, schéma Nova privé, port 3000 fermé et proxy vérifiés sur la cible. | Aucun pour la story. | — |
| **4.3** — Tester les limites de dépôt et de connexion | `done` | C1–C3 vérifiés localement. Seuils, délai, réseau partagé, compte visé depuis plusieurs adresses, validation des données et référence retrouvée malgré le quota. Seuils de départ déjà acceptés. | Le contrôle du proxy cible reste exigé par P-1 avant ouverture et figure dans le dossier 4.9. | Aucune pour cette story. |
| **4.4** — Parcourir le site au clavier et sur téléphone | `done` | C1–C4 validés. Clavier, largeur, zoom à 200 %, focus, boutons, lisibilité, contrastes et données identiques en mobile. | Aucun. | — |
| **4.5** — Vérifier les délais et le parcours complet sur des demandes fictives | `done` | Deux dépôts cibles mesurés et 30 lectures sous 2 s. Vingt dépôts, dix traitements et reprise sans doublon validés sur banc. Dix emails historiques et un contrôle ciblé sur la cible reçus sous cinq minutes. | Aucun. | — |
| **4.6** — Recevoir une alerte et orienter une personne en cas de panne | `done` | Huit annulations tracées sans tentative. Exercice Healthchecks UP → DOWN → UP réel, notifications sur Yahoo et Proton sous cinq minutes. Contrôle cible UP et transmissions automatiques vérifiées le 18 décembre. | Suivre les signaux dans l’exploitation courante. | Aucune pour la recette de la story. |
| **4.7** — Restaurer une sauvegarde sans rouvrir d’anciens accès | `done` | Rôle dédié qualifié sous TLS, version externe protégée et restaurée, anciennes sessions retirées en copie, déclenchement systemd réel et reçu vérifié. Calendrier quotidien actif jusqu’au 10 février. | Suivre la cadence et l’arrêt dans l’exploitation courante. | Aucune pour la recette de la story. Risques hérités de `PUBLIC` acceptés pour la cible fictive. |
| **4.8** — Informer les demandeurs et exercer leurs droits | `done` | Notice, avertissements, détail et contact vérifiés sur la version en ligne. Exercice des droits, revue à 90 jours et réapplication d’une suppression prouvés en recette fictive. | Aucun pour le challenge. Les mentions réelles relèvent d’une ouverture ultérieure. | — |
| **4.9** — Décider si le challenge peut être livré | `done` | C1–C2 satisfaits. Mamod Djaffar, responsable du projet et de la démonstration, a validé le 18 décembre 2026 la remise de `d11b085` sur `https://185.248.33.194`, avec comptes et données fictifs. Contact pédagogique validé au dossier. | — | — |
| **5.1** — Exercer le suivi avec des comptes fictifs | `done` | Deux comptes fictifs ont réussi connexion, recherche, traitement, historique et retour dans À traiter dans Edge. Le guide indique l’action suivante pour Nouvelle et En cours. Contrôle manuel de lecture consigné le 16 décembre. | Joindre les preuves déjà acquises au dossier 4.9. | — |
| **5.2** — Préparer le bilan de recette | `done` | Version, résultats locaux et cible, corrections, impacts et validations manquantes sont documentés. Les preuves email distinguent acceptation et réception. | Continuer à joindre les preuves obtenues au dossier de décision 4.9. | — |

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

## Historique des travaux quand 8 stories étaient ouvertes

Les tableaux suivants conservent les dépendances identifiées avant la recette de la cible. Les statuts et preuves à jour figurent au début du document. La décision de remise a été enregistrée le 18 décembre 2026.

| Story | Développement ou mise en place encore nécessaires | Validation restante |
|---|---|---|
| **4.1** | Préparer les deux versions compatibles et la configuration sur l’hébergement de recette après autorisation. Retour sur base partagée et prévol en lecture seule vérifiés localement. | C1–C3 sur la cible. Relever version, environnement et garanties, puis vérifier dépôt, email test, connexion et détail. Retrouver une demande créée après publication une fois l’ancienne version remise. |
| **4.2** | Configurer HTTPS, réseau privé et accès d’administration sur la cible approuvée. Prévol automatisé vérifié localement. Aucun changement de droits applicatifs identifié. | C3 sur la cible. Contrôler TLS, séparation des secrets et invisibilité publique de la base et des outils privés. Garder les preuves locales C1–C2. |
| **4.5** | Le banc de lectures lance le scénario de remise par défaut. Préparer le relevé du dépôt en respectant les quotas actifs. | Mesurer les quatre parcours et effectuer un contrôle email ciblé sur la version publiée. La recette Yahoo existante est acquise. |
| **4.6** | Minuteur, journal et saisie masquée de l’URL préparés. | Vérifier sur la cible l’alerte, la reprise, les journaux liés à la version et le contact de secours. La qualification du parcours Healthchecks en recette est acquise. |
| **4.7** | Bucket protégé attesté en console, deux profils vérifiés et export ponctuel Nova/Auth restauré localement. Unités sauvegarde installées et vérifiées précédemment sur le VPS. | Résoudre le refus d’écriture, restaurer depuis la version externe et qualifier l’export quotidien, le point de reprise et les délais. |
| **4.8** | Notice intégrée, contact configuré et exercice fictif documenté. | Vérifier la notice et le contact sur la version publiée. Approbations supplémentaires avant un usage réel. |
| **4.9** | Rassembler les preuves dans le dossier préparé avec le guide 5.1 et le bilan 5.2. | Version en ligne, responsables de la démonstration, écarts et décision de remise. |
| **5.2** | Bilan de remise préparé. | Ajouter les résultats de la cible et les corrections ou écarts avant 4.9. |

### Lots de construction et critères encore ouverts

| Lot | Story | Preuve acquise | Critères et dépendance restants |
|---|---|---|---|
| Surveillance | **4.6** | C1 et C3 exercés localement. Sonde et relais réel vérifiés en recette le 16 décembre. | C2 et C4 sur la cible : relever réception, rétablissement, contact de secours, diagnostic et reprise. |
| Restauration | **4.7** | C2–C3 exercés sur banc isolé, avec envois coupés. L’export ponctuel couvre Nova/Auth et la version externe protégée a été restaurée et contrôlée en PostgreSQL. | C1 : export quotidien autorisé et reçu vérifié sur la cible. C4 : mesurer la reprise complète et rapprocher les fonctions vérifiées des objectifs. |
| Préparation de la cible | **4.1** | Guide, paquet autonome, prévol et retour de version local sur la même base. | C1–C3 sur le VPS : environnement et version exacte, garanties et séparation, dépôt, email ciblé, connexion, lecture et retour de version. |
| Préparation de la cible | **4.2** | C1–C2 sur banc isolé, rôles PostgreSQL et refus vérifiés. | C3 : certificat, séparation des secrets, ports et accès aux outils, plus contrôle de l’adresse client derrière Nginx. |
| Préparation de la cible | **4.5** | C3 acquis sur les dépôts, reprises et traitements fictifs, preuves Yahoo et panne conservées pour C4. | C1–C2 : mesures du petit échantillon de remise sur le VPS. C4 : un email ciblé distinguant acceptation et réception. |
| Préparation de la cible | **4.8** | Notice locale et contact approuvés. C2–C4 exercés sur données fictives. | C1 : présence de la notice et du contact sur la version en ligne. |
| Dossier | **5.2** | Bilan préparé, distinctions entre les preuves relues par Mamod. | C1–C2 : compléter version publiée, résultats, liens vers les contrôles et traitement des écarts. |
| Dossier | **4.9** | Guide et exercice 5.1 disponibles. | C1–C2 après 5.2 : ajouter URL, version, preuves, responsable de la démonstration et décision de remise datée. |

## Séances groupées prévues avant la recette de la cible

Mamod conserve le PC, Supabase, Scaleway TEM et Healthchecks. La [préparation de la recette](tests/4-cible-recette-groupee.md#critères-et-ressources-avec-le-choix-de-mamod) indique pour chaque story les preuves réalisables avec ces ressources et celles qui restent liées à la cible ou au stockage externe. Le [dimensionnement](tests/4-dimensionnement-cible.md) reste disponible si la question d’un hébergement est rouverte.

1. **Choisir la cible de remise.** Retenir l’hébergement Next.js avec Supabase existant et faire autoriser l’achat ou la publication séparément si nécessaire. Désigner le responsable de la démonstration et confirmer le contact de support. [Comparatif d’hébergement](tests/4-dimensionnement-cible.md)
2. **Regrouper la recette sur la cible autorisée.** Vérifier publication, HTTPS, isolation, limites derrière le proxy, retour arrière, notice, échantillon de performance et email ciblé. Utiliser une même demande fictive quand les parcours le permettent. Faire un exercice d’alerte et de rétablissement commun à 2.2 et 4.6. [Recette groupée](tests/4-cible-recette-groupee.md)
3. **Qualifier le stockage en parallèle.** Attendre le diagnostic Scaleway pour vérifier le dépôt et restaurer le point externe protégé. Garder Backblaze B2 en repli, sous réserve d’accord. [Stockage et restauration](spec-4-7-stockage-et-planification.md)
4. **Préparer la décision de remise.** Ajouter les preuves de la cible au bilan 5.2 et joindre les preuves acquises de 5.1 au dossier 4.9. La direction date sa décision de remise sur données fictives. [Bilan de recette](tests/5-fiches-pilote.md#bilan-de-recette-pour-la-remise)
