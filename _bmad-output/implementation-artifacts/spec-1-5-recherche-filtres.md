---
title: 'Rechercher et filtrer les demandes'
type: 'feature'
created: '2026-12-09'
status: 'done'
context: ['_bmad-output/planning-artifacts/epics.md']
---

La story 1.5 applique FR-7, les écrans E05 et E06, la décision UX A-5 et la règle d’accès AD-4. Elle réutilise la liste, la pagination et le détail existants.

- La recherche, lancée par le bouton « Rechercher », compare la référence entière ou un fragment de l’objet ou du nom, sans distinction de casse.
- Les statuts sélectionnés, la catégorie et la période se combinent avec le texte. Les deux dates incluent toute la journée en heure de Paris. Une période inversée bloque la recherche et affiche un message associé aux deux champs.
- La pagination et le retour du détail conservent les critères. Une recherche relancée repart en page 1. Une recherche sans résultat dispose de son propre message, avec remise à zéro.
- Les valeurs sont transmises séparément de la requête SQL et les droits de lecture existants s’appliquent. Les journaux de développement excluent les URL de la liste et du détail. Le guide de déploiement indique le réglage de journal à appliquer au proxy. Aucune migration supplémentaire.

La recette locale a réussi dans Edge sur une base jetable avec les 26 demandes fictives. Elle a vérifié la recherche par objet, nom et référence, le retour en page 2, la combinaison des filtres, la période inversée, la remise à zéro et l’absence de résultat. Mamod a confirmé la réussite de la recette connectée à Supabase et validé la recherche et les filtres.

Le 10 décembre, le journal de la recette connectée a signalé un refus de connexion avant tout accès à Supabase. L’envoi natif du formulaire portait une origine `null` avec la politique `no-referrer`. Le proxy utilise désormais `same-origin`, qui permet la vérification d’origine et empêche le navigateur de transmettre une URL interne à un autre site. La recette vérifie explicitement la connexion administrateur avant le chargement du formulaire interactif, puis les filtres.
