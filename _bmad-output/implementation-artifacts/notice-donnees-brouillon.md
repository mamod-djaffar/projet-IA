# Nova Services — Brouillon de la notice sur les données personnelles

Structure approuvée le 10 décembre 2026 pour préparation. Les éléments entre crochets sont à renseigner et à faire valider par le responsable du traitement. Ce document est conservé dans le dossier BMAD jusqu’à la validation du texte. [Exemples de mentions d’information de la CNIL](https://www.cnil.fr/fr/exemples-de-formulaire-de-collecte-de-donnees-a-caractere-personnel)

## Texte du challenge approuvé le 12 décembre 2026

### Sur le formulaire

> **Démo Nova Services · Vos données**
>
> Nova Services est une entreprise fictive créée pour un challenge pédagogique. Saisissez un nom, un numéro de téléphone et une demande inventés. Utilisez uniquement une boîte email de recette que vous contrôlez pour recevoir la confirmation. Évitez les mots de passe, les informations de santé et les coordonnées d’autres personnes. L’équipe du projet se sert des exemples pour vérifier le dépôt, l’email de confirmation et le traitement de la demande. Pour une question sur les données de l’essai, utilisez le contact de support affiché sur cette page.

### Derrière « En savoir plus sur vos données »

> Les champs marqués comme obligatoires sont nécessaires pour enregistrer le dépôt de test. L’application conserve ce que vous saisissez, la référence, les dates et l’historique de la demande pour permettre à l’équipe habilitée de vérifier le parcours.
>
> Supabase héberge la base de recette. Scaleway TEM reçoit l’adresse de la boîte de recette et les informations nécessaires pour acheminer la confirmation, qui contient la référence et le contact de support. Le choix de la boîte de recette détermine où le message est reçu. Une adresse de recette qui permet d’identifier une personne reste une donnée personnelle.
>
> L’équipe prévoit de retirer les demandes et les comptes de test de la base active dans les 30 jours suivant la fin de la recette. Les journaux de diagnostic et les sauvegardes de recette sont prévus pour 30 jours à compter de leur création. Une trace peut être conservée plus longtemps si un incident l’exige et que l’équipe en documente le motif et la date de réexamen. Les prestataires appliquent leurs propres délais techniques. L’équipe vérifiera les conditions d’effacement des informations d’acheminement chez Scaleway.
>
> Utilisez le contact de support affiché pour demander l’accès à une information qui vous concerne, sa correction ou son effacement. Indiquez la référence si vous l’avez. L’équipe vérifiera que la demande vous concerne avant d’agir.

Le formulaire affiche ce texte quand `NOVA_PRIVACY_NOTICE_MODE=challenge` est défini et qu’aucun fichier de notice n’est configuré. Le contact provient du paramètre de support commun. Le 12 décembre 2026, Mamod a validé l’affichage et confirmé que `novaservices.contact@proton.me` est joignable et correspond au lien. Ce texte concerne les séances pédagogiques autorisées. Le tableau ci-dessous distingue les durées proposées des décisions nécessaires pour une ouverture réelle.

| Catégorie | Proposition pour la recette fictive | Avant utilisation réelle |
|---|---|---|
| Demandes, comptes et historique de recette | Supprimer les jeux et comptes fictifs dans les 30 jours suivant la fin de la recette, après prélèvement des preuves utiles sans données identifiantes. Préserver les données existantes hors du périmètre de recette. | Demandes traitées et historique : 12 mois après le dernier passage à « Traitée », à justifier. Demandes ouvertes : revue mensuelle après 90 jours sans activité. Fixer la durée maximale et les exceptions motivées. |
| Journaux | 30 jours au plus après chaque entrée pour les diagnostics. Pour l’essai, proposer aussi 30 jours pour les traces de sécurité, sauf incident documenté exigeant leur préservation. | Diagnostics : 30 jours. Traces de sécurité : 6 mois proposés, à justifier. Fixer la durée d’identification des anciens collaborateurs, puis régler la dissociation ou l’anonymisation lorsque l’identité n’est plus nécessaire. |
| Sauvegardes et suivi des emails | 30 jours pour les sauvegardes. Demander l’effacement ciblé des métadonnées TEM de recette à la clôture et confirmer le délai réel. | Appliquer les 30 jours aux sauvegardes et réappliquer les suppressions après restauration. Documenter la conservation chez le prestataire et le traitement des exceptions. |

Mamod valide les délais de nettoyage ciblé pour le challenge. Le périmètre et les procédures restent à identifier avant leur application. Les durées d’usage réel sont des propositions à faire approuver. La politique de TEM indique que certaines métadonnées restent conservées tant que le domaine est actif. Les délais affichés doivent tenir compte des garanties réellement obtenues. [Guide CNIL sur les durées](https://www.cnil.fr/sites/cnil/files/atoms/files/guide_durees_de_conservation.pdf) · [Conservation chez TEM](https://www.scaleway.com/en/docs/transactional-email/reference-content/data-privacy/)

## Texte court prévu dans le formulaire

**Vos données personnelles**

[Nom juridique du responsable du traitement] utilise les informations de ce formulaire pour enregistrer votre demande, vous confirmer sa référence et permettre à l’équipe autorisée de la traiter. Les champs indiqués sont nécessaires pour enregistrer une demande et vous recontacter. Ne communiquez aucun mot de passe, secret ou donnée sensible.

Pour exercer vos droits sur vos données, contactez [contact dédié]. La rubrique « En savoir plus sur vos données » explique qui peut y accéder, combien de temps elles sont conservées et comment exercer vos droits.

## Texte détaillé prévu derrière « En savoir plus sur vos données »

| Rubrique | Texte à compléter avant publication |
|---|---|
| Responsable et contact | Le responsable du traitement est [nom juridique et coordonnées]. Pour les demandes relatives à vos données, utilisez [contact dédié ou délégué à la protection des données s’il y en a un]. |
| Finalités et base juridique | Nous enregistrons les demandes, communiquons leur référence et suivons leur traitement. [Indiquer la base juridique retenue et expliquer les finalités complémentaires effectivement documentées, le cas échéant.] |
| Informations utilisées | Le formulaire demande votre nom, votre email, votre téléphone, l’objet, la catégorie et la description de votre demande. Nous conservons également sa référence et les informations nécessaires au suivi. Si un champ obligatoire reste vide, le dépôt ne peut pas être enregistré. |
| Destinataires | Les personnes habilitées à traiter et administrer les demandes utilisent les données nécessaires à leur rôle. [Préciser les destinataires et prestataires effectivement retenus, les traitements confiés et, en cas de transfert hors UE, les garanties et leur moyen de consultation.] |
| Durée de conservation | [Publier les durées et critères approuvés pour les demandes ouvertes, les demandes traitées, l’historique, les journaux et les sauvegardes. Décrire le traitement des exceptions et la réapplication des suppressions après restauration.] |
| Droits | Vous pouvez exercer vos droits sur les données vous concernant auprès de [contact dédié]. [Préciser les droits applicables selon la base retenue, ainsi que l’autorité de contrôle.] La référence peut aider à retrouver la demande. Nous vérifions votre identité et le périmètre de la demande avant de communiquer, rectifier ou supprimer les informations. |

## Points à finaliser avant la publication

La notice pédagogique et son contact joignable sont validés. Le 15 décembre 2026, Mamod a reporté la désignation du responsable et des contacts au choix de l’exploitant. Il a retenu le cadre de conservation comme base à faire approuver et la procédure d’exercice des droits proposée, y compris la confirmation de l’effacement ciblé auprès de Scaleway TEM. Le tableau précise les preuves à réunir avant usage réel.

| Décision | Cadre retenu | Preuve attendue |
|---|---|---|
| Responsable, contact et finalités | Pour un usage réel, nommer l’entité juridique et désigner un titulaire et un suppléant pour les droits. Faire justifier la base juridique de chaque finalité par le responsable. Garder l’adresse de support déjà validée pour le challenge. | Notice courte et détaillée approuvée avec identité, contact fonctionnel, finalités, base juridique, destinataires, droits et recours CNIL. |
| Durées, exceptions et limites du jeu pédagogique | Reprendre les durées provisoires à justifier : demandes traitées 12 mois depuis le dernier passage à Traitée, diagnostics et sauvegardes 30 jours et sécurité 6 mois. Pour les demandes ouvertes, conserver la revue à 90 jours avec décision humaine. Fixer séparément une durée maximale pour les dossiers ouverts et pour l’identification des anciens comptes. Pour le jeu pédagogique, recommander 30 jours après la fin de la recette, avec périmètre écrit avant nettoyage. | Tableau approuvé avec déclencheur du délai, action à échéance, personne responsable et traitement des exceptions. Aucun nettoyage automatique déclenché par la revue des 90 jours. |
| Prestataires, effacement et exercice des droits | Réutiliser la procédure avec vérification d’identité, autorisation, trace minimale et réapplication après restauration. Vérifier les garanties et la procédure d’effacement des prestataires réellement retenus, notamment les métadonnées TEM, avant de promettre un délai. | Relevé fictif signé par les personnes désignées, procédure TEM confirmée, liste des prestataires et garanties applicables. |

La durée de conservation et la base juridique doivent correspondre à la finalité et aux preuves de l’organisme. [Information des personnes](https://www.cnil.fr/fr/conformite-rgpd-information-des-personnes-et-transparence) · [Bases légales](https://www.cnil.fr/fr/les-bases-legales/liceite-essentiel-sur-les-bases-legales)

- Nommer le responsable du traitement sous sa raison sociale exacte et désigner un titulaire et un suppléant pour la boîte professionnelle dédiée aux droits. Vérifier le traitement de ses messages et convenir qui répond aux personnes. Faire approuver la base juridique pour chaque finalité réelle. La recommandation est de distinguer la gestion d’une démarche demandée par la personne du suivi du service lorsque les situations diffèrent et de faire documenter la base applicable par le responsable.
- Valider la liste effective des destinataires et prestataires, le lieu et la durée de leurs traitements, et le moyen de consulter les éventuelles garanties de transfert. Inclure TEM et faire confirmer par ticket le délai et la preuve d’une suppression ciblée de métadonnées. Nommer la CNIL et indiquer comment exercer les droits applicables. [Effacement chez Scaleway TEM](https://www.scaleway.com/en/docs/transactional-email/reference-content/data-privacy/) · [Réclamation auprès de la CNIL](https://www.cnil.fr/fr/adresser-une-plainte)
- Justifier les propositions de conservation séparément. Douze mois après le dernier passage à Traitée, trente jours pour les journaux de diagnostic et les sauvegardes, six mois pour les traces de sécurité. En cas de réouverture, la durée de la demande traitée repart du nouveau passage à Traitée. La revue mensuelle des demandes ouvertes depuis au moins quatre-vingt-dix jours sans changement conduit à une décision humaine.
- Décider des durées maximales des demandes ouvertes et de l’identification des anciens collaborateurs. Inscrire chaque exception avec sa raison, son périmètre, sa date et son échéance de réexamen.
- Faire relire la notice et exercer la procédure sur des données fictives avec les personnes désignées. Le support transmet, le responsable vérifie et autorise, puis la personne habilitée exécute et trace l’intervention. [Droits des personnes](https://www.cnil.fr/fr/passer-laction/les-droits-des-personnes-sur-leurs-donnees) · [Exercice fictif et revue mensuelle](tests/4-8-revue-demandes-inactives.md)
