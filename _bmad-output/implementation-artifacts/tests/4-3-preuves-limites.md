# Story 4.3 — Recette des limites

Vérifications du 10 décembre 2026 avec des données fictives, dans Edge et sur une base PostgreSQL jetable. Les tests de base se lancent avec `NOVA_DEPOSIT_TEST_DATABASE_URL` vers `127.0.0.1/nova_story12_test`. Le serveur local utilisé par le test HTTP se renseigne dans `NOVA_DEPOSIT_TEST_URL`. Les tests ne demandent aucun identifiant de recette hébergée.

| Cas | Résultat observé |
|---|---|
| Dépôt public | Cinq envois passent. Le sixième affiche une restriction temporaire et son délai dans Edge. La saisie reste présente et la demande refusée est absente en base. |
| Reprise du même dépôt | Deux appels HTTP simultanés obtiennent la même référence. La même opération la conserve une fois le quota atteint. Un envoi distinct redevient possible à l’expiration simulée de la fenêtre SQL de dix minutes. |
| Connexion | Dix échecs sont suivis d’une restriction et du délai à la onzième tentative dans Edge. Le test SQL vérifie le même plafond pour une adresse partagée et pour un compte visé depuis plusieurs adresses. L’expiration simulée libère les deux compteurs. |
| Validation directe | Les champs blancs, l’email mal formé, le dépassement de longueur et les catégories inconnues ou inactives sont refusés. Les demandes écartées ne sont pas écrites. Le message de connexion reste générique pour un compte inconnu. |

La recette locale suffit pour relire les critères logiciels avant validation. L’essai via le proxy de déploiement avec plusieurs réseaux complétera la recette d’exploitation lorsque l’environnement sera prêt.

Le même test SQL se rejoue sur une base neuve en mémoire avec les migrations du dépôt. Le mode PostgreSQL local existant reste utilisable. L’essai jetable a confirmé le quota de dépôt, la reprise avec la même référence, les deux compteurs de connexion et leur expiration.

```powershell
$env:NOVA_RECETTE_PGLITE_MODULES = Join-Path $env:TEMP 'nova-recette-1314-sql/node_modules'
$env:NOVA_RECETTE_LIMITES = '1'
node --test tests/limits-db.test.mjs
```
