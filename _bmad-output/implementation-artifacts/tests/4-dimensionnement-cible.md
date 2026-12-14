# Nova Services — Configuration minimale et comparaison OVHcloud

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

### Recommandation et coût complet indicatif

En l’absence de machine existante conforme, choisir **un VPS-3 en France, mensuel sans engagement**, pour la première recette. Le serveur coûterait **12,24 € HT (14,69 € TTC) le premier mois**. Avec 10 Go d’archives en moyenne à 0,01606 € HT/Go/mois, le total indicatif est **12,40 € HT par mois**. L’hypothèse inclut un sous-domaine déjà maîtrisé, un certificat gratuit, les emails et la sonde dans les quotas, ainsi que l’absence de seconde machine facturée. Ajouter les volumes supplémentaires, les dépassements de quotas, le renouvellement du domaine ou le coût d’une deuxième machine s’ils deviennent nécessaires. La sauvegarde incluse du VPS ne remplace pas les archives indépendantes, chiffrées et protégées prévues par le PRD. [Tarifs de stockage Scaleway](https://www.scaleway.com/en/pricing/storage/) · [TEM Essential](https://www.scaleway.com/en/transactional-email-tem/) · [Scaleway Serverless Jobs](https://www.scaleway.com/en/pricing/serverless/) · [Healthchecks.io](https://healthchecks.io/pricing/) · [Let's Encrypt](https://letsencrypt.org/about/)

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
