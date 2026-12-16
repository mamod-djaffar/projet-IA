---
title: '4.7 – Vérifier une archive Scaleway et préparer sa planification'
type: 'feature'
created: '2026-12-15'
status: 'in-progress'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="Périmètre de la story et du stockage confirmé par Mamod">

## Intent

Utiliser le bucket privé déclaré prêt pour sauvegarder et restaurer le jeu fictif existant. Documenter la saisie masquée des clés dédiées et préparer deux passages quotidiens sur Ubuntu.

</frozen-after-approval>

## Implementation Notes

- Réutiliser le banc PostgreSQL isolé et les deux scripts de sauvegarde et d’intégrité.
- Le mode Scaleway est explicite et ne s’applique qu’au banc PostgreSQL local. Le test écrit une archive fictive protégée trente jours. L’exercice ne doit pas viser Supabase ni envoyer d’email.
- La planification est livrée inactive. La vérification des identités distantes, de la restauration et de la cadence reste nécessaire.
- Le 15 décembre, la restauration PostgreSQL native locale a réussi en 48 secondes, avec les suppressions et retraits de droits réappliqués et zéro réservation d’envoi incertain. Cinq tests ciblés de la sonde et du précontrôle, les contrôles de syntaxe et la validation ESLint ont réussi.
- Le nouveau mode refuse Windows avant tout appel distant. Ubuntu/WSL et les deux profils dédiés restent à préparer chez Mamod. L’exercice Scaleway et l’installation des unités systemd n’ont pas été exécutés.
- Sous WSL, après les modifications déclarées des deux politiques, Node.js résout le client AWS officiel 2.44.1. Avec le profil lecteur et le point d’accès Paris explicites, la liste des objets réussit. Les quatre lectures de configuration et la lecture de la région échouent côté Scaleway avec `AccessDenied` (code CLI 254), même sans configuration AWS auxiliaire. L’API IAM refuse la consultation des métadonnées des clés depuis les profils dédiés. Rapprocher les applications porteuses des clés, leur projet préféré, les règles IAM et les identifiants de la politique du bucket depuis la console administrateur. Aucun objet créé et aucun statut clôturé.
- Le précontrôle affiche les motifs connus par opération. Un profil d’inspection distinct peut exécuter les quatre lectures de configuration. L’écriture reste réservée au writer et le téléchargement au reader. Le système refuse le dépôt tant qu’un contrôle de configuration manque. Dans WSL, le contrôle réel rapporte toujours quatre refus sur le profil reader. Les unités ont été validées sans activation et les deux échéances ont été calculées.

## Suite après le réalignement approuvé

Le calendrier quotidien à 06 h UTC a été vérifié dans WSL sans activation. Aucun profil local d’inspection et aucun accès effectif aux quatre lectures ne sont disponibles. Le ticket ci-dessous reste prêt à adresser à Scaleway depuis le compte du projet.

**Solution de repli soumise à accord.** Backblaze B2 en région EU Central stocke les archives à Amsterdam, propose le verrou Compliance et permet de séparer les droits des clés par bucket et préfixe. L’offre publique annonce les 10 premiers Go gratuits. Vérifier le total, les garanties AD-7 et l’expiration effective avant choix. Qualifier la confidentialité du bucket, ses accès et le verrou avant d’écrire, puis effectuer le même exercice d’intégrité et de restauration. Le script Scaleway actuel utilise des appels propres à ce parcours et devra être adapté à la preuve de configuration du prestataire retenu. [Région EU Central](https://www.backblaze.com/docs/en/cloud-storage-data-regions) · [Object Lock](https://www.backblaze.com/cloud-storage/solutions/object-lock) · [Droits des clés](https://www.backblaze.com/docs/cloud-storage-application-key-capabilities) · [Tarifs](https://www.backblaze.com/cloud-storage/pricing)

## Demande préparée pour le support Scaleway

À transmettre depuis le [formulaire de création d’un ticket Scaleway](https://console.scaleway.com/support/create/). [Aide officielle à la création d’un ticket](https://www.scaleway.com/en/docs/account/support/open-a-support-ticket/)

L’inventaire AWS CLI dans WSL ne montre que les deux profils opérationnels. Le fichier de clés appartient au compte Linux et est en mode 600. Mamod autorise la réutilisation d’un profil d’inspection existant si ses droits sont limités, et conserve les permissions actuelles des comptes opérationnels pendant le diagnostic.

**Objet** — Permissions minimales pour lire la configuration d’un bucket privé

Bonjour, nous cherchons à vérifier en lecture seule le bucket privé `nova-services-backups`, projet `nova-services`, région `fr-par`. AWS CLI 2.44.1 atteint `https://s3.fr-par.scw.cloud`. La liste d’objets réussit avec le profil reader. La console indique `ObjectStorageObjectsRead` et `ObjectStorageBucketsRead` pour ce dernier, ainsi que des autorisations ciblées de lecture du versionnement, du verrou et de l’ACL dans la politique de bucket. Les requêtes suivantes renvoient toujours `AccessDenied`.

| Appel S3 | Identifiant de requête |
|---|---|
| GetBucketVersioning | `txg96c6d60554814ae9aa08-006b2234c3` |
| GetObjectLockConfiguration | `txg1dbcaef966f64e0ab3a0-006b2234ca` |
| GetBucketAcl | `txgc59790503bd54c588e64-006b2234d1` |
| GetBucketPolicyStatus | `txg5a36f26810b246c1b1b3-006b2234d7` |

Pouvez-vous identifier, à partir de ces requêtes, le rattachement ou l’autorisation effective qui bloque les trois premières lectures ? Pour `GetBucketPolicyStatus`, l’appel figure parmi les opérations prises en charge, mais nous ne trouvons pas son autorisation dans la liste des actions utilisables dans la politique de bucket. Quel jeu IAM et quelle action ciblée permettent cette quatrième lecture sans droit de modification, de suppression ou d’administration générale ? Si cette délégation est indisponible, quelle lecture de configuration en API permet de vérifier de manière équivalente qu’une politique existante n’accorde aucun accès public ?

## Qualification documentaire de Backblaze B2

Les appels B2 documentent le versionnement et le verrouillage Compliance ainsi que la lecture de la visibilité privée du bucket. Le contrôle devrait s’appuyer sur ces preuves natives ou S3 documentées, car `GetBucketPolicyStatus` n’apparaît pas dans la liste B2 consultée. Exiger un bucket `allPrivate`, vérifier les clés limitées au bucket ou préfixe, sans capacité `deleteFiles` pour les identités opérationnelles, puis démontrer verrouillage, vérification de version et restauration isolée. Avec B2, une clé d’écriture peut masquer un objet par son nom. Vérifier la lisibilité de la version verrouillée à partir de son identifiant et l’expiration effective après la rétention. Conserver le chiffrement Nova avant dépôt et la clé privée séparée. [Opérations B2](https://www.backblaze.com/docs/cloud-storage-api-operations) · [Droits B2](https://www.backblaze.com/docs/cloud-storage-map-iam-policies-and-s3-acls-to-backblaze-b2-access-controls) · [Cycle de vie](https://www.backblaze.com/docs/en/cloud-storage-lifecycle-rules) · [Accord de traitement](https://www.backblaze.com/company/policy/dpa-for-eea-eu-residents)
