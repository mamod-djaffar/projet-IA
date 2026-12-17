# Nova Services — Décisions de pilote et validations restantes

Le 10 décembre 2026, Mamod a accepté le cadre du pilote, le cadre d’exploitation avec les noms à compléter et la préparation de la notice. Les cibles sont des objectifs à vérifier. Les preuves et autorisations d’ouverture gardent leurs propres critères.

| Décision | Cadre accepté | Justification et effet |
|---|---|---|
| Cadre du pilote | Deux semaines après feu vert, avec trois comptes nominatifs proposés, un administrateur et deux collaborateurs. Garder 20 connexions simultanées et 10 000 demandes conservées comme scénario de charge. Relever le volume et la cadence réels. Prévoir l’enveloppe de travail de 15 à 25 € HT par mois pour l’infrastructure de départ, à confirmer au panier et ajuster si une seconde machine ou un service d’alerte s’ajoute. Maintenir les seuils de cinq dépôts par IP en dix minutes et de dix échecs de connexion en quinze minutes. Viser 95 % des lectures sous deux secondes et des dépôts sous trois secondes, ainsi que la réception de l’email sous cinq minutes en fonctionnement normal. | Une petite équipe facilite le suivi quotidien, tandis que le banc vérifie une capacité plus large. Le cadrage fixe les valeurs de départ pour 4.3 et 4.5, puis le périmètre et les dates de 4.9 et 5.1. [Budget de l’architecture](../planning-artifacts/architecture/architecture-projet-ia-2026-11-19/architecture.md) · [Configurateur OVHcloud](https://www.ovhcloud.com/fr/vps/configurator/) |
| Exploitation | Nommer un référent Nova Services, un responsable technique et leur suppléant respectif. Choisir un canal privé indépendant de TEM, par exemple un canal téléphone/SMS existant, et fixer les horaires. Suivre deux points de sauvegarde chiffrés par jour dans un espace privé distinct, protégés et conservés trente jours. Viser une alerte reçue sous quinze minutes, au plus vingt-quatre heures de données perdues et un jour ouvré jusqu’à reprise vérifiée à partir de la prise en charge. Restaurer en environnement isolé avec les emails coupés et réappliquer suppressions et retraits de droits avant réouverture. | Séparer l’alerte des emails métier évite de dépendre de leur disponibilité pendant un incident. Les désignations et le canal permettent l’exercice 4.6. Les sauvegardes et mesures encadrent 4.7 et apportent des preuves à 4.9. [Architecture AD-6 et exploitation](../planning-artifacts/architecture/architecture-projet-ia-2026-11-19/architecture.md) |
| Données personnelles | Préparer une notice courte et son détail. Reprendre comme propositions à justifier douze mois après le dernier passage à Traitée, trente jours pour le diagnostic et les sauvegardes, et six mois pour les traces de sécurité. Revoir mensuellement les dossiers ouverts sans changement depuis quatre-vingt-dix jours. Faire valider séparément leurs durées maximales et celle d’identification des anciens collaborateurs, la base juridique, les destinataires, le contact et les exceptions motivées, datées et réexaminées. Le support transmet, le responsable vérifie l’identité puis autorise l’intervention qui est tracée de façon minimale. | La revue des dossiers ouverts conduit à une décision motivée. La validation de la notice et de la procédure est nécessaire pour 4.8, et l’exercice de réapplication des suppressions apporte une preuve complémentaire pour 4.7. [PRD NFR-6 et Q-4](../planning-artifacts/prds/prd-projet-ia-2026-11-18/prd.md) · [Guide CNIL sur les durées de conservation](https://www.cnil.fr/sites/cnil/files/atoms/files/guide_durees_de_conservation.pdf) |

## À compléter dans le même dossier de préparation

| Point | Éléments à renseigner ou vérifier |
|---|---|
| Pilote | Noms ou comptes de départ, date de début après feu vert, cadence observée, canaux retenus pour les appels et emails et point de départ de la mesure des oublis. Vérifier les prix au panier avant tout engagement. Les 10 000 demandes représentent un stock de vérification. |
| Exploitation | Noms du référent Nova Services, du responsable technique et de leurs suppléants, canal privé retenu, plages horaires et contact de secours. Relever l’heure de réception de l’alerte, le dernier point effectivement récupérable et le temps jusqu’à rétablissement vérifié. |
| Données personnelles | Identité et contact du responsable du traitement, contact d’exercice des droits, base juridique, destinataires et prestataires, durées et exceptions justifiées. Approuver le texte avant insertion dans le formulaire et consigner la vérification humaine de la procédure. [Brouillon de notice](notice-donnees-brouillon.md) |
| Emails | Attendre le résultat de la référence déjà acceptée. À la reprise, utiliser le relevé existant pour vérifier l’issue de cette référence. Les autres essais se font sur des références ou des comptes fictifs dédiés. |

Le 15 décembre 2026, Mamod a reporté la désignation du responsable et des contacts au choix de l’exploitant. Il a retenu le cadre de conservation comme base à faire approuver et la procédure d’exercice des droits, y compris la confirmation de l’effacement ciblé auprès de Scaleway TEM. Les décisions et preuves encore attendues pour l’usage réel sont reprises dans le dossier 4.8. [Notice et preuves](notice-donnees-brouillon.md)

## Décisions validées pour la suite de la recette

| Sujet | Accord de Mamod | Suite à confirmer |
|---|---|---|
| Stockage | Réutiliser un profil d’inspection existant si ses droits se limitent aux quatre contrôles du bucket. Conserver les droits limités du writer et du reader. | En l’absence de profil conforme, demander à Scaleway les autorisations minimales documentées et l’explication des refus. |
| Cible de recette | OuiHeberg VPS Linux 04G à Marseille, à 7 € TTC par mois sans engagement, pour Next.js et les tâches Nova. Supabase reste en place pour PostgreSQL et Auth. | Vérifier les caractéristiques livrées et la capacité sur la cible. Obtenir une autorisation distincte pour la publication. [Préparation](tests/4-ouiheberg-configuration.md) |
| Challenge et données | Mamod représente la direction du projet fictif. Il valide la notice pédagogique, les durées des données fictives et la répartition des responsabilités. Les durées d’usage réel restent des propositions. | Nommer les responsables et suppléants, joindre les preuves et présenter le dossier d’ouverture pour accord séparé. |

## Réalignement de la remise validé par Mamod

- Remettre une version en ligne sur des données fictives, avec exercices, guide utilisateur et bilan de recette. Le pilote réel, sa formation et la décision de généralisation relèvent d’une ouverture ultérieure autorisée.
- Dimensionner la cible selon le besoin. Prévoir une sauvegarde quotidienne externe protégée et restaurée. Vérifier une seule chaîne d’alerte fonctionnelle. Une alternative à Scaleway demande une preuve de protections équivalentes et un accord sur le stockage.
- Mesurer les parcours de façon proportionnée et reprendre les preuves email déjà acquises. Un contrôle ciblé sur la version déployée reste nécessaire.

La publication, l’audit global, la remise et l’ouverture du pilote restent des décisions distinctes. [Relevé d’exploitation](tests/4-exploitation-et-ouverture.md)
