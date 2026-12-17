# Nova Services — Comparaison de l’hébergement du challenge

## Comparaison pour la décision de remise

Supabase reste hébergé pour PostgreSQL et l’authentification dans les deux options. Le PC sert aux essais. Aucune machine Linux disponible en permanence n’a été identifiée.

| Point | Render Starter à Francfort | OVHcloud VPS-1 en France |
|---|---|---|
| Application | Next.js en mode serveur, HTTPS et maintenance de la plateforme gérés. 0,5 CPU et 512 Mo à qualifier avec le build et un petit échantillon de parcours. Le gratuit se met en veille. | 2 vCPU, 4 Go de RAM et 40 Go SSD pour Next.js, Nginx et les scripts. Capacité de départ à confirmer en recette. Prévoir les mises à jour Ubuntu, le pare-feu, SSH et le renouvellement du certificat. |
| Tâches planifiées | Deux tâches séparées pour les confirmations et la copie quotidienne. La durée d’exécution détermine la facture au-delà du minimum. | Tâches système et scripts existants. Un seul planificateur actif pour les confirmations, avec journal et vérification de l’exécution. |
| Sauvegarde et alerte | Les tâches planifiées ne partagent pas le disque du service web. La sonde a besoin d’une preuve de fraîcheur accessible avec des droits limités. Le canal externe d’alerte et son déclenchement réel restent à exercer. | Le fichier de preuve de sauvegarde reste lisible par la sonde sur l’hôte selon le montage déjà prévu. Healthchecks reste externe. Vérifier la notification et le rétablissement après interruption de la sonde. |
| Journaux | Journaux web et des tâches conservés sept jours sur Hobby. Vérifier le retrait des secrets et conserver séparément les seuls relevés nécessaires à la remise. | Journaux Nginx et système sous notre responsabilité. Régler la rotation, l’accès et le nettoyage. Conserver la configuration qui exclut les jetons du journal du proxy. |
| Limites anti-abus | Render documente `X-Forwarded-For`. L’origine de `X-Real-IP`, utilisé par Nova, n’est pas établie. Vérifier le comportement sur une cible autorisée, y compris face à un en-tête fourni par le client, avant d’accorder la confiance au proxy. | Port Next.js privé et Nginx seul en entrée. Réutiliser la configuration qui remplace `X-Real-IP` par l’adresse observée. Réexécuter le contrôle sur la cible. |
| Séparation développement et publication | Projet Render avec environnements séparés, secrets par service, URL Auth, comptes et données dédiés à la remise. Désactiver le déploiement automatique avant publication autorisée. | Développement sur le PC, instance web et secrets dédiés à la remise. Dans les deux options, vérifier que les essais locaux ne modifient pas les données ou comptes de la version publiée. |
| Retour arrière | Restauration d’un déploiement conservé depuis le tableau de bord. Vérifier les réglages partagés qui peuvent avoir changé et la compatibilité avec la base. | Garder deux versions construites et identifiées. Remettre en service la précédente et retrouver la même demande fictive sur la même base. Dans les deux cas, tester le retour sans restauration de base. |

[Render tarifs et ressources](https://render.com/pricing) · [Régions](https://render.com/docs/regions) · [Veille de l’offre gratuite](https://render.com/docs/free) · [Tâches](https://render.com/docs/cronjobs) · [Disques](https://render.com/docs/disks) · [Journaux](https://render.com/docs/logging) · [Environnements](https://render.com/docs/projects) · [Retour arrière](https://render.com/docs/rollbacks) · [Adresse client](https://render.com/articles/how-render-handles-ddos-attacks) · [OVHcloud France](https://www.ovhcloud.com/fr/vps/vps-france/)

**Coût de démarrage.** Render revient à **9 $ par mois avant taxes au minimum** pour Starter à 7 $ et deux tâches à partir de 1 $ chacune. Le VPS-1 revient à **4,49 € HT par mois sans engagement**, selon le relevé du catalogue français, avec **0 € de frais d’installation**. Le tarif affiché à partir de 3,81 € HT correspond au prix mensuel équivalent sur douze mois dans ce relevé. Confirmer le panier et la localisation avant décision. Ajouter environ **0,16 € HT par mois pour 10 Go d’archives Scaleway** si ce stockage est retenu, ce qui donne **4,65 € HT par mois** dans cet exemple pour le VPS. La résiliation OVHcloud prend effet en fin de période, selon les conditions du service. [Catalogue OVHcloud](https://eu.api.ovh.com/1.0/order/catalog/public/vps?ovhSubsidiary=FR) · [Résiliation OVHcloud](https://docs.ovhcloud.com/fr/guides/account-and-service-management/managing-billing-payments-and-services/how-to-cancel-services) · [Coûts des tâches Render](https://render.com/docs/cronjobs) · [Stockage Scaleway](https://www.scaleway.com/fr/tarifs/storage/)

**Postes communs.** Le coût supplémentaire de Supabase peut rester nul si le projet existant convient. Un passage de Free à Pro, si nécessaire, commence à 25 $ par mois avant taxes. Ajouter selon l’usage la sortie des archives, une restauration temporaire, le renouvellement du domaine et les dépassements des offres email et alerte. Confirmer le périmètre de l’export logique, notamment les comptes Auth, les rôles et les réglages à reconstituer à partir de secrets séparés. Les sauvegardes intégrées Supabase Pro de sept jours ne couvrent pas la copie externe protégée prévue pour Nova. Le traitement européen reste privilégié et les garanties de transfert demeurent à vérifier. [Coûts Supabase](https://supabase.com/kb/faqs/platform/database-only-cost) · [Export et reprise Supabase](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) · [Sauvegardes Supabase](https://supabase.com/docs/guides/platform/backups) · [TEM](https://www.scaleway.com/en/transactional-email-tem/) · [Healthchecks](https://healthchecks.io/pricing/) · [Accord Render](https://render.com/dpa)

**Décision actuelle de Mamod.** Préparer le VPS Linux 04G OuiHeberg à Marseille, à 7 € TTC par mois sans engagement, pour Next.js et les tâches Nova. PostgreSQL et Auth restent dans Supabase. Les comparaisons Render et OVHcloud retracent l’étude antérieure. Le stockage Scaleway attend la réponse au ticket. Backblaze B2 reste le repli sans compte ouvert. [Préparation du VPS](4-ouiheberg-configuration.md)

## Comparaison historique avec Supabase autohébergé

**Candidat à qualifier.** Render Web Service Starter à Francfort exécute Next.js en mode serveur, fournit HTTPS et les journaux de déploiement, et laisse PostgreSQL et Auth dans le Supabase actuel. Réutiliser ce projet pour la démonstration si la séparation avec les autres usages et les comptes est vérifiée. Le plan réel de Supabase, sa région et ses quotas restent à confirmer. L’option gratuite de Render se met en veille et la version de démonstration dépend de son redémarrage. [Tarifs et ressources Render](https://render.com/pricing) · [Régions](https://render.com/docs/regions) · [Limites du plan gratuit](https://render.com/docs/free)

**Écarts à traiter avant choix.** Garder les rôles PostgreSQL distincts et TLS vérifié. Qualifier la connexion directe ou le pooler Supabase en mode session, avec séparation des secrets, et prouver que le frontal fournit côté serveur une adresse client fiable avant de modifier la règle actuelle qui attend Nginx et `X-Real-IP`. Le script de sauvegarde autohébergé et son export des rôles demandent une vérification de couverture avec Supabase géré, notamment Auth et les réglages nécessaires à la reprise. La restauration s’effectue isolément, avec envois coupés. La sauvegarde planifiée de Render ne peut pas partager le fichier local du reçu avec le service web. Il faudra une preuve de fraîcheur lisible côté sonde, avec droits séparés, ou conserver une chaîne de supervision et de sauvegarde déjà validée sur un hôte d’exploitation. Aucune de ces adaptations ne vaut autorisation de changer la cible. [PostgreSQL Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Export et reprise Supabase](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) · [Disques et tâches Render](https://render.com/docs/disks)

| Poste | Option gérée | VPS entièrement autohébergé |
|---|---|---|
| Application et tâches | Starter 7 $/mois, puis au minimum 1 $ par mois et par tâche. Prévoir deux tâches pour les confirmations et l’export quotidien, soit 9 $/mois au minimum avant dépassement. | VPS-3 France retenu comme repli dans le chiffrage antérieur, 12,24 € HT/mois estimés sans engagement, à confirmer au panier. Tâches sur l’hôte incluses dans ce prix. |
| PostgreSQL et Auth | Coût incrémental nul si le projet existant convient et qu’aucun changement de plan n’est nécessaire. En cas de passage de Free à Pro, 25 $/mois à partir du tarif publié, soit au moins 34 $/mois pour l’application, les tâches et Supabase. | Inclus sur le VPS. Prévoir le temps de maintenance du système et des services. Si Next.js seul est placé sur un petit VPS et Supabase conservé, le coût de Supabase suit la branche gérée. |
| Stockage externe, emails, alerte et domaine | Postes communs. Exemple de stockage Scaleway à 0,16 € HT/mois pour 10 Go selon le chiffrage, ou Backblaze à qualifier. Vérifier les quotas TEM et du canal d’alerte, le renouvellement du domaine s’il est dû, les sorties réseau et les taxes. Compter une cible de restauration temporaire si nécessaire. | Même budget pour ces postes communs. L’exemple avec VPS-3 et 10 Go chez Scaleway donne environ 12,40 € HT/mois avant les postes conditionnels. |

Render facture les tâches au temps d’exécution au-delà du minimum. Supabase Free peut mettre en pause les projets peu actifs. Les sauvegardes intégrées de Supabase Pro sont conservées sept jours et ne remplacent pas la copie externe de Nova. Avant toute souscription, confirmer le prix réel, la durée de la démonstration, le lieu des traitements et les garanties de transfert. L’accord de Render prévoit des traitements aux États-Unis malgré un emplacement d’exécution européen. [Tâches Render](https://render.com/docs/cronjobs) · [Coûts et veille Supabase](https://supabase.com/kb/faqs/platform/database-only-cost) · [Sauvegardes Supabase](https://supabase.com/docs/guides/platform/backups) · [Accord Render](https://render.com/dpa) · [Catalogue OVHcloud](https://www.ovhcloud.com/fr/vps/)

Cette comparaison antérieure explique le dimensionnement du VPS-3 quand PostgreSQL et Supabase Auth devaient aussi tourner sur le serveur. Le dimensionnement à retenir pour la remise figure dans la comparaison en tête de ce document.

Depuis le poste local, les quatre connexions configurées pour le dépôt, l’interne, les confirmations et la sonde ont répondu. Elles passent par le gestionnaire de connexions Supabase avec `verify-full`. Les quatre rôles ont confirmé l’absence de privilèges superutilisateur et de contournement des règles de ligne. Ces lectures n’ont changé aucune donnée. La connexion depuis un hébergeur et le périmètre de l’export restent à vérifier.

Tarifs du catalogue public OVHcloud France consultés le 14 décembre 2026. Aucune commande passée. Les dimensions ci-dessous reprennent l’architecture validée et restent à qualifier sous charge sur la cible réelle.

## Réutiliser ce qui est disponible

La recette pédagogique peut continuer sans VPS sur le PC actuel. Il dispose d’environ 7,8 Gio de RAM, quatre processeurs logiques et 131 Gio libres au moment du relevé. Next.js, Edge et le projet Supabase de recette fonctionnent déjà. Le domaine d’envoi, Scaleway TEM et le contrôle pédagogique Healthchecks sont configurés. Le PC n’a pas de commande Docker disponible et n’est pas qualifié comme serveur permanent de la cible. Aucun serveur Linux européen mutualisable n’a été confirmé.

Si une machine existante dispose des ressources requises et de l’isolation prévue, elle peut éviter l’achat du VPS. La cible définie par l’architecture tient sur une seule machine avec **6 vCPU, 12 Go de RAM et 100 Go SSD**, Ubuntu 24.04 LTS, Docker Compose, Nginx, Next.js, Supabase Auth et PostgreSQL. Publier Nginx en HTTPS et garder les composants privés hors d’Internet. Héberger la sonde en dehors de la machine et les archives chiffrées dans le stockage distinct prévu. Lancer la génération de charge depuis le PC de recette et éviter de la faire en même temps qu’une restauration sur le même serveur.

Supabase recommande 4 cœurs, 8 Go de RAM et 80 Go SSD pour son ensemble de services. Nova désactive les composants inutiles. Le VPS-3 apporte en plus la marge prévue pour Next.js, les connexions PostgreSQL, les journaux et le fichier de sauvegarde temporaire. Les 10 000 demandes représentent un stock modeste. Les 20 sessions simultanées, le rendu des pages et les tâches concurrentes déterminent surtout la marge nécessaire. Aucun essai ne démontre à ce jour que la taille inférieure maintiendrait les objectifs d’affichage sur la cible. [Exigences Supabase](https://supabase.com/docs/guides/self-hosting/docker)

## Offres françaises comparées

Tarifs mensuels équivalents HT. Les formules six ou douze mois sont prépayées. Le catalogue France indique **0 € de frais d’installation** pour les quatre plans et les trois modes. La disponibilité du centre de données en France, le montant du panier et les conditions du contrat restent à confirmer avant achat. [Gamme OVHcloud France](https://www.ovhcloud.com/fr/vps/best-vps/) · [Catalogue public OVHcloud France](https://eu.api.ovh.com/1.0/order/catalog/public/vps?ovhSubsidiary=FR)

| Offre | vCPU · RAM · SSD | Mois sans engagement | 6 mois prépayés | 12 mois prépayés | Appréciation Nova |
|---|---|---:|---:|---:|---|
| VPS-1 | 2 · 4 Go · 40 Go | 4,49 € | 4,26 € | 3,81 € | Au minimum publié pour Supabase seul, avec trop peu de marge pour la cible commune validée. |
| VPS-2 | 4 · 8 Go · 75 Go | 8,49 € | 8,06 € | 7,21 € | Candidat si le dimensionnement est révisé et si charge, espace libre et restauration sont qualifiés. |
| VPS-3 | 6 · 12 Go · 100 Go | 12,24 € | 11,62 € | 10,40 € | Offre la moins chère qui reprend la configuration déjà validée. |
| VPS-4 | 8 · 24 Go · 200 Go | 23,49 € | 22,31 € | 19,96 € | Aucune preuve actuelle ne justifie cette taille. |

### Chiffrage historique du VPS-3

Le scénario historique de serveur tout-en-un revenait à **12,24 € HT (14,69 € TTC) le premier mois** pour le VPS-3. Avec 10 Go d’archives en moyenne à 0,01606 € HT/Go/mois, le total indicatif était **12,40 € HT par mois**. [Tarifs de stockage Scaleway](https://www.scaleway.com/en/pricing/storage/)

Le VPS-3 revient à **69,72 € HT payés d’avance pour six mois** ou **124,80 € HT pour douze mois**, hors autres postes. Le catalogue indique une reconduction de l’engagement par défaut pour les formules prépayées. Attendre les résultats du pilote avant de s’engager. [Catalogue public OVHcloud France](https://eu.api.ovh.com/1.0/order/catalog/public/vps?ovhSubsidiary=FR)

Pour arrêter le VPS, ouvrir **Mes services → menu du VPS → Résilier mon service**. En cas d’engagement, utiliser l’action **Résilier mon engagement** indiquée par OVHcloud. La résiliation prend effet en fin de période de validité ou d’engagement. OVHcloud indique que la demande peut être faite jusqu’à **24 h avant l’échéance**. Vérifier la date d’effet dans la console, programmer un rappel quelques jours avant et récupérer les preuves et données nécessaires avant fermeture. Ne pas compter sur un remboursement anticipé d’une période prépayée. [Aide officielle à la résiliation](https://docs.ovhcloud.com/fr/guides/account-and-service-management/managing-billing-payments-and-services/how-to-cancel-services) · [Contrats OVHcloud France](https://www.ovhcloud.com/fr/terms-and-conditions/contracts/)

## Vérifier une machine déjà mise à disposition

Sur la machine Linux autorisée, dans un terminal réservé à l’exploitation, exécuter ces commandes en lecture seule. Comparer les cœurs, la mémoire et le volume applicatif à la configuration ci-dessus. L’adresse de recette, l’isolement réseau, la capacité disponible et la preuve de charge restent à contrôler.

```bash
nproc
free -h
df -h /
docker compose version
nginx -v
```

Attendu pour la cible validée : capacité équivalente à six vCPU, 12 Go de RAM et 100 Go SSD sur la machine, avec de l’espace disponible après l’installation, Ubuntu 24.04, Docker Compose et Nginx. Si le volume applicatif est distinct de `/`, lancer aussi `df -h` en indiquant son point de montage. La [recette groupée](4-cible-recette-groupee.md) décrit les contrôles suivants et les résultats attendus.
