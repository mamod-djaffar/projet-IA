# Nova Services — Exercices, bilan de remise et fiches du pilote

Pour la remise pédagogique, les preuves attendues sont l’exercice fictif, le guide utilisateur et le bilan de la version en ligne. Le pilote de deux semaines, la formation d’une équipe réelle, la comparaison des oublis, la décision de généralisation et les essais à 20 connexions simultanées et 10 000 demandes restent facultatifs pour une exploitation ultérieure.

## Guide court de la démonstration

1. Sur le formulaire, saisir des coordonnées fictives et une boîte de test maîtrisée si l’email est exercé. Envoyer et noter la référence affichée.
2. Se connecter avec le compte collaborateur de test. Dans **Demandes**, ouvrir **À traiter** et retrouver la référence au moyen de **Rechercher**.
3. Ouvrir la demande et lire le **Dépôt original**. Dans **Traitement**, choisir **En cours** et enregistrer. Vérifier dans **Historique** la transition et son auteur, puis retourner à **À traiter**.
4. Pour une demande réellement résolue dans l’exercice, choisir **Traitée** et saisir le commentaire de résolution. Une demande **Nouvelle** reste à examiner. Une demande **En cours** garde une action de suivi à identifier.

## Bilan de recette pour la remise

La recette est publiée sur `https://185.248.33.194` avec la version `d11b085f9e2bf07dcbfe95ec014d4b7fb4c8ee3e`. Les deux canaux email sont coupés et seuls des comptes et des données fictifs sont utilisés. Les mesures antérieures de la version `4317888` sont conservées et le changement de version couvre l’annulation des confirmations fictives. [Relevé de la cible](4-cible-recette-groupee.md)

| Preuve | Résultat et périmètre |
|---|---|
| Formation fictive et suivi | Deux collaborateurs ont réussi dans Edge. La base et les comptes de l’essai étaient isolés. Aucune tentative d’envoi pendant l’exercice. |
| Emails | Dix confirmations historiques reçues sur Yahoo sous cinq minutes, borne maximale 56 388 ms. Sur la cible, une seule tentative pour `NS-E2F8CBDDB2444F9A8DC193A8AC5EE860`, puis acceptation TEM et réception en boîte Yahoo à 18 h 21 le 17 décembre, confirmée par Mamod. Référence, contenu et contact conformes. Borne haute de réception 88 160 ms à la minute. |
| Retour de version et accès | Sur la cible, retour réel vers `0f29b72`, même référence avec le même envoi, restauration de `4317888`, accueil HTTPS 200. Sept contrôles publics réussis et port 3000 fermé. Test SQL réel sur les quatre identités et scénarios de droits en navigateur sur banc local. Le défaut de lecture du vérificateur Docker a été corrigé et vérifié par reconstruction et six scénarios simulés. |
| Performances | Sur la cible, dépôt fictif confirmé en 620 ms. Avec deux comptes fictifs, les 30 lectures Edge réussissent sous 2 s. 95es centiles de 974 ms en liste, 870 ms en recherche et 910 ms en détail. Les preuves locales des 20 dépôts, dix traitements et de la reprise sans doublon restent acquises. |
| Restauration | Le parcours de sauvegarde avec le compte dédié a réussi depuis le VPS. La version exacte, chiffrée et verrouillée 30 jours en mode Compliance, a été récupérée et restaurée en PostgreSQL isolé. Contrôles sur 47 demandes, 50 événements, six comptes, six identités, deux références témoins et zéro ancienne session après purge de la copie. Les profils actifs voient 47 demandes. Le profil désactivé et le contexte sans session en voient zéro. Un minuteur de qualification a déclenché la sauvegarde avec succès. |
| Surveillance | Quatre notifications réelles Proton et Yahoo après incident simulé sur la sonde de recette le 16 décembre. Exercice d’alerte et de rétablissement sur la cible validé. Les huit annulations fictives sont tracées sans tentative d’envoi. Le contrôle cible est revenu à UP et le VPS transmet ses signaux nominaux toutes les cinq minutes. |
| Protection des données | Notice pédagogique, avertissement, détail et contact conformes dans Edge sur la version publiée. Exercice des droits, revue à 90 jours et réapplication d’une suppression vérifiés sur les bancs fictifs. |

**Contrôle manuel local confirmé par Mamod le 16 décembre 2026.** Le formulaire public affichait la notice détaillée et le contact de support. Le compte administrateur de test a ouvert la liste paginée. Dans **À traiter**, une recherche de `NS-71A91C9B7F4F4677B31B97D8F52B5287` a rendu un seul résultat. Le détail montrait le dépôt original, le statut **En cours** et l’historique chronologique avec les intervenants. La vérification s’est déroulée en lecture seule. Mamod a également relu ce bilan et confirmé que les preuves locales et celles de la cible étaient correctement distinguées.

**5.1 — Exercice fictif et guide.** Les deux parcours des collaborateurs fictifs dans Edge ont vérifié connexion, recherche, traitement, historique et retour dans **À traiter**. Le guide indique l’action suivante pour chacun des statuts **Nouvelle** et **En cours**. Le contrôle manuel du 16 décembre confirme la lisibilité du parcours avec l’administrateur. La preuve du changement de statut provient de l’exercice Edge.

Le dossier 4.9 rassemble les preuves techniques et la décision de remise pédagogique enregistrée le 18 décembre 2026. L’ouverture aux vraies demandes relève d’une décision distincte.

## Pièces à joindre au dossier de remise

| Pièce | Preuve et opération restante |
|---|---|
| Version et sécurité · 4.1, 4.2 | URL, version, HTTPS, quatre profils SQL, retour réel, connexions et lectures Edge documentés. Email ciblé confirmé dans Yahoo. |
| Délais et email · 4.5 | Les quatre mesures de parcours sont consignées. L’unique envoi ciblé a été accepté par TEM puis par le serveur destinataire et reçu en boîte Yahoo sous cinq minutes. |
| Exploitation et reprise · 4.6, 4.7 | Export avec le compte dédié, dépôt protégé, restauration isolée et reçu vérifiés. Les deux minuteurs sont actifs et configurés pour le démarrage. Le 18 décembre à 11:15 UTC, le signal nominal a été transmis à Healthchecks. [Preuves d’exploitation](4-6-4-7-sonde-et-sauvegarde.md) |
| Confidentialité · 4.8 | Notice en ligne et exercice fictif documentés. L’exploitant réel, la notice réelle et ses procédures sont réservés à une décision ultérieure. |
| Démonstration · 5.1, 5.2 | Le guide, les deux exercices et le bilan de la cible sont au dossier. Aucun report n’est acté. |

Les preuves indiquent le milieu de chaque essai et distinguent la réception de notifications de la simulation de l’incident. [Recette groupée](4-cible-recette-groupee.md) · [Exploitation](4-exploitation-et-ouverture.md)

## Décision de remise validée · 4.9

| Élément | État du dossier |
|---|---|
| URL et version | `https://185.248.33.194` · `d11b085f9e2bf07dcbfe95ec014d4b7fb4c8ee3e`. Publication et HTTPS contrôlés. Les images historiques ont été vérifiées avant intervention. Après annulation, un retour applicatif utilise une image compatible. |
| Démonstration | Mamod Djaffar est responsable du projet et de la démonstration. Comptes et données exclusivement fictifs. Guide et exercice 5.1 disponibles. |
| Support | `novaservices.contact@proton.me`, lien vérifié sur la version en ligne. |
| Exploitation au dernier contrôle | Les huit annulations sont tracées, le compte dédié a produit un reçu valide et la sonde transmet automatiquement à Healthchecks. Le contrôle cible est revenu à UP. Les deux canaux email applicatifs restent désactivés. |
| Coûts et engagements | VPS OuiHeberg à 7 € TTC/mois sans engagement, seul coût récurrent confirmé dans ce dossier. Healthchecks Hobbyist gratuit. Supabase Free reste à confirmer dans la console. TEM Essential déjà configuré, canaux désactivés pour la remise. L’archive ponctuelle est stockée dans l’essai Object Storage confirmé jusqu’au 15 mars 2027. Un éventuel coût après l’essai reste à valider avant de s’engager. |
| Décision et date | Remise pédagogique de `d11b085` validée par Mamod Djaffar le 18 décembre 2026 sur `https://185.248.33.194`. |

Les fiches suivantes restent disponibles pour un pilote réel après décision d’ouverture. Les relevés renseignés sont réservés au référent et aux personnes habilitées.

### Références techniques de la remise

- [Installation, HTTPS, stockage privé des paramètres et retour de version](4-ouiheberg-configuration.md)
- [Bilan QA et revue de sécurité](test-summary.md) et [preuves d’accès sur la cible](4-2-preuves-acces.md)
- [Maintenance, incidents et support niveaux 1 et 2](4-exploitation-et-ouverture.md)
- [Surveillance, rétention, sauvegarde quotidienne et restauration isolée](4-6-4-7-sonde-et-sauvegarde.md)
- [Notice pédagogique et exercice des droits](4-8-revue-demandes-inactives.md)

### Contrôle de conformité du 18 décembre 2026

| Exigences | Preuves retenues | Points encore ouverts |
|---|---|---|
| Dépôt, enregistrement, référence, reprise et confirmation · FR-1 à FR-3, AD-1, AD-3, AD-5 | Tests de dépôt et de reprise, preuve Yahoo réelle, test de retour avec la même référence et vérification des huit annulations bornées. [Parcours et recette](4-cible-recette-groupee.md) | Les deux canaux métier restent coupés sur la cible pédagogique. |
| Connexion, administration des comptes et droits · FR-4, FR-10, AD-1, AD-2 | Séparation SQL et navigateur, essais d’invitation, activation, récupération, liste des membres et restrictions administrateur/collaborateur. [Preuves d’accès](4-2-preuves-acces.md) · [Bilan QA](test-summary.md) | Les responsabilités d’une exploitation avec des données réelles relèvent d’une ouverture ultérieure. |
| Liste, détail, recherche, statuts et historique · FR-5 à FR-9, AD-4 | Exercices 1.4 à 1.8 et 5.1, profils fictifs dans Edge, tests des conflits et conservation des historiques. [Suivi des stories](../suivi-27-stories.md) · [Recette cible](4-cible-recette-groupee.md) | Les preuves restent applicables aux fonctions inchangées de `d11b085`. |
| Paramètres · FR-11, AD-2, AD-4 | Catégories et contact de support exercés, contact visible et lien vérifié sur la cible. [Recette cible](4-cible-recette-groupee.md) | — |
| Séparation développement et cible, secrets, accès et HTTPS · NFR-1, AD-2, AD-6, AD-7 | Projet Supabase réservé aux données fictives, identités séparées, configuration privée, TLS vérifié, port applicatif interne, accès SSH par clé et pare-feu restreint. Identifiants PostgreSQL récurrents réservés au service de sauvegarde. [Configuration OuiHeberg](4-ouiheberg-configuration.md) · [Sécurité](test-summary.md) | — |
| Accessibilité et performances · NFR-2 | Recette clavier, zoom et focus, performances en charge proportionnée, contrôle email réel sur la cible. [Suivi et preuves](../suivi-27-stories.md) · [Recette cible](4-cible-recette-groupee.md) | — |
| Déploiement, versionnement et retour · NFR-3 | `d11b085` est la version applicative active. Test de retour précédent conservé au dossier. Procédure de retour adaptée à l’état Annulé. Scripts et unités de sauvegarde installés séparément sur le VPS. [Exploitation de la cible](4-cible-recette-groupee.md) | Conserver une image compatible avec l’annulation pour les futurs retours. |
| Journaux, alertes et incident · NFR-4, AD-6 | Journaux expurgés, exercice réel Healthchecks, détection et reprise sur Yahoo et Proton et compte rendu d’intervention. Période et délai de grâce de cinq minutes. Contrôle cible UP et transmissions automatiques vérifiées. [Sonde et sauvegarde](4-6-4-7-sonde-et-sauvegarde.md) · [Guide d’incident et support](4-exploitation-et-ouverture.md) | — |
| Sauvegarde et reprise · NFR-5, AD-6 | Chiffrement avant transfert, version externe verrouillée et restaurée avec vérification des comptes, des droits et des huit annulations. Premier passage et passage planifié systemd réussis sous l’identité dédiée. Le reçu est pris en compte par la sonde et l’arrêt du 10 février est installé. [Preuves de qualification](4-6-4-7-sonde-et-sauvegarde.md) | Le compte dédié lit tous les schémas avec contournement du RLS et conserve les permissions héritées de `PUBLIC` acceptées pour la cible fictive. |
| Confidentialité · NFR-6, AD-6, AD-7 | Notice pédagogique et contact validés, parcours d’exercice des droits, accès et suppression encadrés. Procédure de prévention de reprise des sessions documentée et testée sur données fictives. [Données et droits](4-8-revue-demandes-inactives.md) · [Restauration](4-6-4-7-sonde-et-sauvegarde.md) | Dossier d’usage réel et durées définitives à valider séparément. |
| Maintenance, support et contrôle humain · NFR-7 | Guide de maintenance, incidents, support niveau 1 et niveau 2, recette fictive, relecture utilisateur et validations enregistrées. [Guide d’exploitation](4-exploitation-et-ouverture.md) · [Guide utilisateur](#guide-court-de-la-démonstration) | Responsable et date consignés dans la décision de remise. |

Depuis la QA du commit `0f29b72`, `4317888` a consolidé les preuves de la cible. Le seul changement applicatif du passage de `4317888` à `d11b085` couvre l’affichage et la traçabilité de l’annulation. Le contrôle TypeScript et la recette SQL ciblée ont réussi, puis la publication, la migration et l’annulation ont été vérifiées sur la cible. Les scripts et unités d’exploitation corrigés sont installés séparément sur le VPS. La protection de la sauvegarde après interruption et après échéance a été vérifiée sur banc. Le précontrôle sous l’identité dédiée, le déclenchement planifié et la prise en compte du nouveau reçu ont réussi sur la cible. Le démarrage automatique a été contrôlé dans la configuration du VPS, qui n’a pas été redémarré pendant cette vérification.

### Bilan consolidé de la construction

Les **27 stories sont terminées**. Le dépôt public avec référence, la reprise après interruption, les comptes et leurs droits, la recherche, le traitement avec historique, les confirmations et relances, les réglages, la notice et le support ont été construits et exercés. Le guide de démonstration, le bilan de recette et les procédures d’exploitation sont réunis dans ce dossier. [Suivi BMAD](../suivi-27-stories.md)

- **QA locale du 16 décembre.** La suite standard a compté 74 réussites et trois scénarios connectés ignorés. Deux scénarios ont été rejoués avec leurs prérequis, droits PostgreSQL et expiration des quotas. Le dépôt interrompu s’appuie sur les essais antérieurs et la reprise validée par Mamod. ESLint, TypeScript et les audits npm ont réussi lors de cette campagne. [Bilan QA et revue de sécurité](test-summary.md)
- **Recette hébergée.** Publication et retour arrière vérifiés, HTTPS valide, port applicatif privé, contrôles d’accès et de proxy réussis. Les 30 lectures Edge sont passées sous deux secondes. L’unique confirmation ciblée a été reçue sur Yahoo. Le dossier conserve le relevé de version de chaque mesure. [Recette groupée](4-cible-recette-groupee.md)
- **Exploitation.** Alertes et rétablissement vérifiés sur Proton et Yahoo. Export avec le compte dédié, dépôt chiffré protégé et restauration isolée contrôlés. Le déclenchement automatique de qualification a réussi, puis les deux minuteurs permanents ont été activés. Les six passages du 19 au 24 décembre sont confirmés. Le reçu du 24 a été rapproché de la version protégée sur Scaleway. La configuration de démarrage a été contrôlée sans redémarrage intégral. [Sonde et sauvegarde](4-6-4-7-sonde-et-sauvegarde.md)

### Risques résiduels et contrôles complémentaires

| Domaine | Contrôle à consigner lors de la validation globale |
|---|---|
| Qualité | Relier la preuve de version `d11b085` aux versions des scripts et unités d’exploitation installés séparément. Si un écart est trouvé, rejouer uniquement les vérifications du composant concerné. Le bilan QA du 16 décembre reste un relevé historique, complété par les preuves de la cible. |
| Sécurité | Vérifier en lecture seule la conformité de la configuration réellement en service aux preuves existantes, en ciblant les changements d’exploitation récents. Contrôler les permissions des fichiers privés et des répertoires temporaires, la séparation entre identité applicative et sauvegarde, et l’absence de secrets dans les journaux. Le compte de sauvegarde contourne le RLS et conserve des droits hérités de `PUBLIC`, acceptés pour le projet fictif. |
| Bout en bout | Réutiliser les preuves pour confirmer la chaîne dépôt, référence, recherche, traitement et historique, ainsi que l’alerte et la reprise. Si une preuve manque pour un changement récent, cibler ce seul parcours sur données fictives. Garder les deux canaux email applicatifs désactivés. Le contrôle Yahoo déjà réussi couvre le cas d’envoi réel. |
| Exploitation | Les sauvegardes des 25 et 26 décembre après la mise à jour PostgreSQL sont vérifiées dans le [rapport d’audit](audit-securite-2026-12-18.md#suivi-de-la-correction-03--postgresql-sur-supabase). Vérifier la reprise après redémarrage lors d’une maintenance autorisée, si cette preuve est requise. Après le dernier dépôt automatique du 10 février 2027, contrôler l’expiration effective des versions et marqueurs avant la fin de l’essai Scaleway le 15 mars. Le stockage restant expose à un coût. |
| Données personnelles | Réserver la cible et la notice aux données fictives. Pour toute ouverture réelle, établir les responsabilités, mentions, durées et garanties de traitement et réévaluer les droits du compte de sauvegarde. |

Ces compléments restent à exécuter selon les cas. Ils concernent la validation globale ou l’exploitation après remise. La décision pédagogique du 18 décembre 2026 est consignée ci-dessus.

## Préparation d’un pilote facultatif

| À renseigner | Valeur ou preuve |
|---|---|
| Version et période | Durée validée de deux semaines après feu vert. À renseigner lors de l’ouverture : version, dates et heures de revue. |
| Équipe | Trois comptes nominatifs au départ, un administrateur et deux collaborateurs. À renseigner : référent, responsable technique et suppléants, responsable du traitement, contacts et horaires. |
| Périmètre | Scénario de charge validé de 20 connexions simultanées et 10 000 demandes conservées. Budget de travail de 15 à 25 € HT/mois. Les seuils restent ceux du PRD. À renseigner : canaux réellement suivis, traitement des appels et des emails, cadence observée. |
| Mesure de départ | Période, sollicitations, oublis, exclusions motivées et données manquantes |
| Preuves | Accès, capacités, réception des emails, retour de version, alerte, restauration, notice et données personnelles |
| Décision | Autorisation d’ouvrir, date, responsable et éventuelles conditions. Les écarts bloquants sont résolus avant ouverture. |

Pour l’essai de reprise d’une sollicitation, le référent répond depuis le canal choisi en orientant vers le formulaire ou retranscrit le cas avec les coordonnées requises. Il vérifie ensuite que la demande apparaît dans la liste avec sa référence. La même méthode de comptage doit s’appliquer aux canaux de la période de comparaison et du pilote.

Le 14 décembre 2026, Edge a vérifié la retranscription de deux sollicitations fictives, l’une par téléphone et l’autre par email. Le formulaire a affiché deux références distinctes. Un collaborateur s’est connecté, les a retrouvées par recherche et a vérifié l’objet, le nom, l’email et le téléphone dans chaque dépôt original. L’essai utilise un banc isolé, sans envoi et sans ouverture de pilote.

```powershell
node tests/recette/35-support-navigateur.mjs --reprise-pilote
```

La direction doit encore retenir la manière d’orienter ou de retranscrire les sollicitations réelles sur chaque canal. Le référent relève ensuite la situation de départ, avec ce même périmètre et les données manquantes indiquées.

## Revue quotidienne du pilote facultatif

Au début du pilote, chaque collaborateur exerce sur une demande fictive la connexion, la recherche et le suivi. Consigner la date, le résultat et l’éventuel besoin de formation. Pendant deux semaines, relever chaque jour les demandes Nouvelle et En cours, expliquer les actions décidées et noter les exclusions avec leur raison.

Le 16 décembre, deux comptes collaborateurs fictifs ont réussi l’exercice dans Edge. Chaque compte a retrouvé sa demande par référence, enregistré En cours, vérifié l’historique puis retrouvé la demande dans À traiter. Aucune tentative d’envoi n’a été enregistrée. Cet essai sur base jetable prépare l’exercice de l’équipe après le feu vert.

Le rejeu demandé par Mamod a de nouveau donné deux exercices réussis et zéro tentative d’envoi. Les quatre tests du calculateur sont passés. La commande de rapport a rendu sur un jeu fictif 14 jours, 140 sollicitations, 14 oublis, 28 exclusions et un taux de 10 %. Sans période de départ, le rapport présente une première mesure. Les réceptions d’emails et la décision restent à renseigner.

```powershell
node tests/recette/35-support-navigateur.mjs --formation-pilote
```

| Date | Canaux inclus | Sollicitations reçues | Demandes suivies | Oublis | Exclusions justifiées | Action et responsable |
|---|---|---:|---:|---:|---|---|
| À renseigner | À renseigner | | | | | |

Un oubli est une sollicitation reçue mais absente du suivi lors de la revue quotidienne, sans exclusion justifiée. Calculer le taux en divisant les oublis par le total des sollicitations reçues sur le périmètre. Si le total vaut zéro, laisser le taux indisponible. Lorsque la période de départ manque de données comparables, présenter le pilote comme première mesure.

Le calcul local prend un fichier JSON privé avec `avant` et `pilote`. Chaque période contient `début`, `fin` (dates incluses au format `AAAA-MM-JJ`), `canaux` et `revues`. Chaque revue contient `date`, `sollicitations`, `oublis` et `exclusions`. Les comptes couvrent l’ensemble des canaux déclarés. Enregistrer une revue à zéro quand elle a eu lieu et qu’il n’y a eu aucune sollicitation. Laisser une journée absente quand la mesure manque. Indiquer `"avant": null` si aucune mesure de départ n’est disponible. Garder les références et les motifs d’exclusion dans le relevé privé de revue, séparément des totaux.

```powershell
node scripts/exploitation/bilan-pilote.mjs "$env:TEMP\nova-pilote.json"
```

Le résultat fournit les totaux, le taux par période et l’écart en points si les deux périodes sont complètes et couvrent les mêmes canaux. Un pilote incomplet ou une période sans sollicitation ne produit pas d’écart. Copier les chiffres dans le bilan 5.2 avec leurs sources. Les tests utilisent uniquement des nombres fictifs.

## Bilan du pilote facultatif et décision de généralisation

L’option `--rapport` transforme le même relevé privé en bilan Markdown. Elle reprend les nombres et proportions disponibles et explicite si une comparaison est possible. Les mesures d’incident et de parcours, les corrections, les écarts et la décision sont à renseigner avec les preuves du pilote.

```powershell
node scripts/exploitation/bilan-pilote.mjs "$env:TEMP\nova-pilote.json" --rapport
```

Consigner les résultats avec le même périmètre, la version suivie et la qualité des données. Relever les incidents, demandes retrouvées, réouvertures, abandons signalés, limites déclenchées et emails acceptés puis reçus. Pour chaque anomalie bloquante, joindre la correction et sa vérification. Pour chaque écart reporté, préciser l’impact, le responsable, la suite et l’accord explicite.

| Bilan | Avant pilote | Pendant le pilote | Interprétation et preuve |
|---|---:|---:|---|
| Sollicitations, oublis et taux d’oubli | | | |
| Dépôts retrouvés, réouvertures, abandons et limites | | | |
| Emails acceptés et reçus | | | |
| Incidents, rétablissement et écarts | | | |

La direction date sa décision de généraliser, de prolonger ou de corriger avant de poursuivre. Elle indique la raison, les suites, les responsables et les échéances.
