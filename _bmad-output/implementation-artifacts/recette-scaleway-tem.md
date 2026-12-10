# Scaleway TEM — paramètres et recette groupée

Vérification documentaire du 10 décembre 2026. Pour Nova Services, TEM Paris est adapté à une recette avec des données fictives. Le responsable du traitement conserve la décision de mise en service et les justificatifs applicables à son compte.

## Garanties et points à consigner

| Point | Éléments vérifiés et action |
|---|---|
| Contrat de sous-traitance | Le DPA fait partie du contrat. Pour les données d’envoi traitées pour Nova Services, Scaleway intervient comme sous-traitant. Conserver la version du DPA et les conditions TEM applicables à l’organisation. [Contrats Scaleway](https://www.scaleway.com/fr/contrats/) · [DPA](https://www-uploads.scaleway.com/DPA_2024_FR_0230ccdb42.pdf) |
| Localisation et accès | La politique TEM situe contenu, métadonnées, journaux et sauvegardes à Paris et indique l’absence de sous-traitant dédié au contenu ou aux métadonnées TEM. La liste générale couvre d’autres services, et la politique prévoit des accès nécessaires à la prestation, dont le support. Consigner ce périmètre et vérifier les accès et garanties applicables. La messagerie choisie par le demandeur relève de son propre opérateur. [Politique TEM](https://www.scaleway.com/en/docs/transactional-email/reference-content/data-privacy/) · [Liste des sous-traitants](https://www.scaleway.com/en/subprocessorlist/) |
| Contenu et sécurité | L’API utilise HTTPS. Scaleway déclare chiffrer le contenu pendant le traitement et dans les sauvegardes, sans suivi d’ouverture ni usage pour entraîner des modèles. Nova Services envoie seulement la référence, la confirmation et le support, à l’adresse saisie. [Politique TEM](https://www.scaleway.com/en/docs/transactional-email/reference-content/data-privacy/) |
| Conservation et exercice des droits | Le contenu est supprimé à la fin du traitement, selon les cas de la politique. Les sauvegardes chiffrées durent sept jours. Les adresses, l’objet et les traces d’envoi restent conservés tant que le domaine TEM est actif. Avant tout usage réel, documenter la durée admissible et demander à Scaleway le délai d’effacement ciblé et la confirmation écrite par ticket. [Politique TEM](https://www.scaleway.com/en/docs/transactional-email/reference-content/data-privacy/#3-data-retention) |

## Coûts et prérequis

L’offre **Essential** suffit pour la recette. Le tarif affiché est de **300 emails inclus par organisation et par mois**, puis **0,25 € HT pour 1 000 emails supplémentaires**, sans abonnement. À 3 000 emails et avec le quota inclus disponible, prévoir environ **0,68 € HT**, hors domaine et hébergement. Les envois sont comptés par destinataire. La documentation indique un quota de départ de 10 000 emails mensuels. Vérifier le tarif et le quota de l’organisation dans la console avant l’activation. [Tarifs TEM](https://www.scaleway.com/fr/tarifs/managed-services/) · [Facturation](https://www.scaleway.com/en/docs/transactional-email/faq/) · [Quotas](https://www.scaleway.com/en/docs/transactional-email/reference-content/tem-capabilities-and-limits/)

Préparer un compte Scaleway autorisé à créer un projet et une application IAM, un domaine dont la zone DNS est accessible et une boîte de recette sous votre contrôle. Le guide de Scaleway indique que la vérification DNS peut prendre jusqu’à 48 heures. [Guide Scaleway](https://www.scaleway.com/en/docs/transactional-email/quickstart/)

## Une session de configuration et un essai

Le domaine de recette déclaré est `mail.nova.pharmaciearago.com` dans la région Paris. Les quatre contrôles DNS sont validés. Utilisez `notifications@mail.nova.pharmaciearago.com` comme expéditeur pour l’API et le SMTP.

1. **Scaleway et DNS.** Dans le projet de recette, ouvrir **Domains & Web Hosting → Transactional Email**, choisir **Essential**, ajouter un sous-domaine d’envoi, par exemple `notifications.votre-domaine.fr`, puis appliquer les valeurs SPF, DKIM, MX et DMARC fournies par la console pour ce sous-domaine. Un sous-domaine dédié évite de modifier la messagerie principale. S’il existe déjà un SPF pour le nom choisi, fusionner les valeurs de SPF dans un seul enregistrement. Attendre **Vérifié**. Créer une application IAM dédiée au projet et une clé avec les droits de création d’email et de lecture du suivi. Le jeu public `TransactionalEmailFullAccess` couvre ces actions et doit rester limité à ce projet. Conserver l’identifiant du projet et la clé secrète dans un espace privé. [Domaine d’envoi](https://www.scaleway.com/en/docs/transactional-email/how-to/configure-domain-with-transactional-email/) · [Clés IAM](https://www.scaleway.com/en/docs/transactional-email/how-to/generate-api-keys-for-tem-with-iam/) · [Droits TEM](https://www.scaleway.com/en/docs/iam/policies-permissions/permission-sets/)
2. **Supabase.** Dans le projet de recette et depuis le SQL Editor, exécuter dans l’ordre `supabase/migrations/20261210011500_confirmation_worker.sql` puis `supabase/migrations/20261210011800_team_account_links.sql`, après la migration d’administration. La première prépare aussi la relance manuelle. Créer ensuite une fois le compte dédié aux confirmations avec les commandes suivantes. Dans `psql`, utiliser `\password nova_confirmation_web` pour définir le mot de passe avec une saisie masquée.

   ```sql
   CREATE ROLE nova_confirmation_web LOGIN NOBYPASSRLS;
   GRANT nova_confirmation_worker TO nova_confirmation_web;
   ```

3. **Application locale.** Après la configuration SMTP et des modèles d’Auth, lancer cette commande depuis la racine du dépôt. Le script masque le mot de passe PostgreSQL et les deux clés privées. Il reprend le certificat, `sslmode=verify-full` et le suffixe du projet à partir de la connexion interne existante. Il encode le mot de passe et conserve les autres réglages.

   ```powershell
   powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\tests\recette\configurer-emails.ps1
   ```

   Pour une configuration manuelle, les réglages attendus sont les suivants.

   ```dotenv
   NOVA_CONFIRMATION_DATABASE_URL=<connexion SSL du compte dédié>
   NOVA_EMAIL_ENABLED=1
   NOVA_EMAIL_MODE=recette
   NOVA_EMAIL_TEST_RECIPIENT=<boîte de recette contrôlée>
   NOVA_CONFIRMATION_WORKER_SECRET=<secret de la tâche>
   NOVA_TEM_SECRET_KEY=<clé secrète de l’application IAM>
   NOVA_TEM_PROJECT_ID=<identifiant du projet Scaleway>
   NOVA_TEM_SENDER=<adresse du sous-domaine validé>
   NOVA_AUTH_EMAIL_ENABLED=1
   NOVA_AUTH_SITE_URL=http://localhost:3000
   NOVA_AUTH_ADMIN_SECRET_KEY=<clé secrète serveur Supabase de la recette>
   NOVA_AUTH_LINK_SECRET=<32 octets aléatoires encodés en 64 caractères hexadécimaux>
   ```

   Redémarrer le serveur de développement sur `localhost:3000`. La recette appelle le travailleur directement. La planification et l’exposition publique sont des réglages de mise en service distincts.

4. **Un seul essai.** Depuis la racine du dépôt, exécuter la commande ci-dessous. Elle vérifie d’abord le mode du serveur, la configuration et les droits en base. Elle crée ensuite une seule demande fictive, limite l’exécution à sa référence et affiche le résultat d’acceptation.

   ```powershell
   node --env-file=.env.local tests/recette/confirmation-email.mjs
   ```

   Ouvrir la boîte de recette et comparer la référence. Vérifier que le message contient le contact de support et ne recopie aucune coordonnée ni description. Dans le détail administrateur, vérifier l’acceptation et les deux compteurs. Si l’état reste incertain, examiner le relevé de cette référence avant un autre dépôt.

## Invitations, récupération et relance dans la même recette

### Preuve réelle du premier message

Le 10 décembre 2026 à **14 h 33 CET**, Mamod a reçu sur Yahoo la confirmation de la demande fictive `NS-3DE40703DD1A4036B8604D1198CE8DE0`. Il a vérifié la confirmation de l’enregistrement, la référence exacte, le contact de support et l’absence de description et de coordonnées du demandeur dans le corps. Le modèle utilisé identifie Nova Services et ne promet aucun délai de résolution.

Le dépôt était enregistré avant l’appel d’envoi. L’application avait confirmé l’acceptation initiale. La consultation **GET** du relevé TEM Paris, filtrée sur l’objet exact, le projet et les adresses de recette, a trouvé une seule entrée. Scaleway indique **`sent`**, **une tentative d’acheminement**, créée à **11 h 55 min 46 s CET** et mise à jour à **14 h 33 min 54 s CET**. La réception dans la boîte est une preuve distincte. Le délai constaté est de **2 h 38** pendant l’incident API et SMTP, que Scaleway plaçait encore sous surveillance dans son point de 13 h 48. Ne rejouer ni le dépôt ni l’envoi de cette référence. [Incident TEM](https://status.scaleway.com/incidents/yf15yc0tknrr) · [Lecture du relevé TEM](https://www.scaleway.com/en/developers/api/transactional-email/emails)

Le critère de réception et de contenu **2.1 C2** est satisfait, avec C1, C3 et C4 issus de la recette locale. Pour **2.2 C4**, Mamod confirme le rapprochement et le résumé corrigé : 1 déclenchement Nova sur 3, 1 tentative TEM, acceptation initiale à 11 h 55 et acceptation par le serveur destinataire à 14 h 33. L’alerte réelle reste à mesurer. Pour **4.5**, mesurer dix envois sur de nouvelles demandes fictives depuis le dépôt jusqu’à la réception.

### Preuve réelle de la relance 2.3

Le 10 décembre 2026, Mamod a validé C1–C4 pour `NS-A1DD31585DD748C1BA6C3FA5B9CF65DE`. L’annulation n’a déclenché aucun envoi. Le second onglet n’a pas pu répéter la relance. La seule relance a été enregistrée à **19 h 49 CET**, avec son auteur administrateur. La référence, l’adresse initiale et le statut métier ont été conservés, ainsi que le compteur **1 sur 3**. Le rapprochement et l’affichage final ont été vérifiés. Le refus pour un collaborateur avait été exercé en recette navigateur et SQL.

Le relevé TEM consulté en lecture seule contient **un envoi `sent`**, avec **une tentative technique**. Création à **19 h 54 min 09,616 s CET**, dernière mise à jour à **19 h 54 min 14,499 s CET**, soit **4,883 s côté Scaleway**. Mamod confirme la réception sur Yahoo à **19 h 54 CET**. La mesure interne de Scaleway couvre son propre traitement. L’objectif des dix confirmations de dépôt en moins de cinq minutes relève de la story 4.5.

### Préparer la séance sans envoi

Depuis la racine du dépôt, effectuer ce contrôle après le redémarrage de Next.js. Il vérifie la configuration locale des liens, la disponibilité de la file et le droit d’exécuter les cinq fonctions de la migration des comptes. Il demande seulement un `HEAD` au serveur local et interroge le catalogue PostgreSQL. **Ce contrôle a réussi sur le projet de recette le 10 décembre.** Le SMTP et les modèles sont vérifiés par la réception et l’ouverture des vrais liens fictifs.

```powershell
node --env-file=.env.local tests/recette/confirmation-email.mjs --verifier
```

Le 10 décembre, le `503` a été reproduit avec le diagnostic `delai-connexion-sql` après deux délais de connexion de trois secondes. La connexion TLS du compte `nova_confirmation_web`, son rôle et les droits des cinq fonctions ont été confirmés. La limite du compte d’envoi passe à huit secondes. Pour la charger, redémarrer Next.js et rejouer `--verifier`. Six lectures directes du catalogue avec de nouvelles connexions du pool corrigé ont réussi. La commande complète a également réussi sur Next.js.

En cas d’échec, la commande distingue le format de la configuration TEM côté Next.js, la présence et les droits des fonctions SQL, et les problèmes de connexion ou de lecture du catalogue PostgreSQL. Seule la lecture du catalogue est réessayée une fois. Le contrôle ne communique aucun détail de connexion et ne déclenche aucun email.

Réserver deux adresses distinctes, contrôlées par l’équipe et encore absentes de Nova Services. Utiliser la première pour l’invitation puis la récupération une fois le compte activé. Utiliser la seconde uniquement pour l’essai de renvoi d’invitation sur le compte en attente. Choisir une adresse fictive absente et distincte pour le contrôle de réponse publique. Consigner les références, horaires et résultats. Garder les adresses, mots de passe et liens hors du relevé Git.

### Exécuter les parcours après résolution et accord de recette

Mamod a confirmé la résolution. Procéder dans cet ordre sur le serveur et le projet de recette, avec le travailleur général arrêté pendant la séance.

1. Rejouer `--verifier`, puis lire la preuve historique avec `--suivre NS-3DE40703DD1A4036B8604D1198CE8DE0`. Cette lecture consulte uniquement le relevé de Scaleway. Selon le contrôle de Mamod, l’application conservait l’acceptation à 11 h 55 et un déclenchement automatique. La lecture par identifiant TEM a confirmé `sent`, une tentative technique et une mise à jour à 14 h 33 min 54 s heure de Paris. Utiliser `--rapprocher` pour enregistrer ce relevé de livraison dans Nova Services, puis recharger le détail. Cette commande utilise un accès de recette protégé et vise une seule référence. Elle consulte TEM en lecture seule et enregistre uniquement une livraison confirmée pour un envoi déjà associé. Elle ne réserve aucune tentative et ne lance aucune relance. Vérifier la date d’acceptation initiale, le compteur à 1 sur 3, une tentative technique et le relevé d’acceptation par le serveur destinataire vers 14 h 33. La preuve Yahoo reste distincte.
2. La relance 2.3 est validée. Conserver sa référence comme preuve. Pour un nouvel exercice, préparer une autre demande fictive avec échec simulé et relever `--suivre` avant et après l’exécution ciblée.
3. Envoyer la première invitation, activer ce compte, tester le renvoi sur l’autre compte en attente, puis exercer la récupération avec le premier compte. Les vérifications d’interface et des liens figurent ci-dessous. Ouvrir les liens sur le PC de recette et hors de la session administrateur, dans un autre profil de navigateur.
4. Pour la mesure **4.5**, lancer la commande sans option une fois par nouvelle demande fictive, dix fois au total. Pour chaque référence, noter l’heure UTC de confirmation d’enregistrement affichée par le script, l’heure d’arrivée dans la boîte et l’écart. Garder les horodatages TEM dans des colonnes distinctes. Si la réception est incertaine, consulter `--suivre` sur cette référence avant de poursuivre, sans la renvoyer. La relance et les emails de compte ont leurs propres relevés et ne remplacent pas les dix confirmations.

```powershell
node --env-file=.env.local tests/recette/confirmation-email.mjs --suivre NS-3DE40703DD1A4036B8604D1198CE8DE0
node --env-file=.env.local tests/recette/confirmation-email.mjs --rapprocher NS-3DE40703DD1A4036B8604D1198CE8DE0
node --env-file=.env.local tests/recette/confirmation-email.mjs
```

| Référence fictive | Confirmation du dépôt (UTC) | Statut et heure TEM (UTC) | Réception en boîte (UTC) | Écart depuis le dépôt | Moins de 5 min |
|---|---|---|---|---|---|
| À renseigner pour chaque essai | | | | | |

### Détail des manipulations

1. Dans le Supabase de recette, configurez le SMTP personnalisé d’Auth avec l’expéditeur TEM validé. Utilisez `smtp.tem.scaleway.com`, le port `587` avec STARTTLS, l’identifiant du projet TEM comme nom d’utilisateur et une clé secrète TEM réservée à Supabase Auth comme mot de passe. Pour la séance locale sur le PC qui exécute Next.js, renseignez `http://localhost:3000` dans **Authentication → URL Configuration → Site URL** et autorisez `http://localhost:3000/connexion/mot-de-passe` dans les redirections. Ouvrez les liens reçus sur ce même PC. Pour une recette hébergée, utilisez son origine HTTPS aux deux endroits, ainsi que dans `NOVA_AUTH_SITE_URL`. Désactivez l’inscription publique et le suivi des clics. Gardez les paramètres des liens hors des journaux du proxy. [Connexion SMTP Scaleway](https://www.scaleway.com/en/docs/transactional-email/reference-content/smtp-configuration/) · [SMTP Supabase](https://supabase.com/docs/guides/auth/auth-smtp) · [Redirections Supabase](https://supabase.com/docs/guides/auth/redirect-urls)
2. Dans **Authentication → Email Templates**, utilisez le lien suivant dans **Invite user** et **Reset password**. Laissez le texte d’invitation expliquer comment contacter l’administrateur si le lien a expiré. [Modèles Supabase](https://supabase.com/docs/guides/auth/auth-email-templates#redirecting-the-user-to-a-server-side-endpoint)

   | Modèle | Lien à insérer |
   |---|---|
   | Invite user | `{{ .SiteURL }}/connexion/mot-de-passe?token_hash={{ .TokenHash }}&amp;type=invite` |
   | Reset password | `{{ .SiteURL }}/connexion/mot-de-passe?token_hash={{ .TokenHash }}&amp;type=recovery` |

3. Après redémarrage du serveur de recette, invitez un collaborateur fictif vers une boîte contrôlée. Vérifiez « Activation attendue », tentez une seconde invitation, puis ouvrez et rechargez le lien. Cliquez seulement ensuite sur **Confirmer le lien**, définissez le mot de passe et reconnectez-vous. Vérifiez le rôle, l’absence d’accès aux écrans administrateur et le refus à la réutilisation du lien. Pour tester la reprise, renvoyez l’invitation d’un autre compte fictif déjà en attente et vérifiez que seule sa ligne initiale existe.
4. Depuis la connexion, demandez un lien pour une adresse inconnue puis pour le compte fictif actif. Vérifiez que le texte affiché est identique. Pour le compte actif, ouvrez le mail, confirmez et changez le mot de passe. Réutilisez le lien pour constater le refus et vérifiez qu’une nouvelle connexion est nécessaire. Depuis **Utilisateurs**, demandez aussi un lien pour le compte fictif actif.
5. Pour la relance, laissez la tâche planifiée arrêtée pendant cet essai manuel. Préparez une seule demande fictive avec un échec simulé sans appel à TEM.

   ```powershell
   node --env-file=.env.local tests/recette/confirmation-email.mjs --preparer-relance
   ```

   Ouvrez la référence affichée dans le détail administrateur. Annulez puis confirmez sur l’adresse initiale. Vous pouvez ouvrir la demande dans deux onglets avant de confirmer pour vérifier que la seconde confirmation crée zéro tentative supplémentaire. Exécutez ensuite la file pour cette seule référence, en remplaçant `NS-REFERENCE` par la valeur affichée.

   ```powershell
   node --env-file=.env.local tests/recette/confirmation-email.mjs --executer-relance NS-REFERENCE
   ```

   Vérifiez la date, l’auteur, le résultat, la référence et le compteur automatique, puis retrouvez un seul déclenchement pour cette référence dans TEM et un seul mail dans la boîte contrôlée. Faites une pause si un résultat reste en cours ou incertain et consultez le relevé existant. Vérifiez aussi l’absence de l’action pour le collaborateur et la conservation du support dans le message après un changement validé sur le contact de recette.
