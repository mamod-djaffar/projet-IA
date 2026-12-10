---
title: 'Consigner un traitement et protéger une saisie concurrente'
type: 'feature'
created: '2026-12-09'
status: 'done'
context: ['_bmad-output/planning-artifacts/epics.md']
---

## Périmètre

Les stories 1.7 et 1.8 s’appuient sur le détail de la story 1.6 validé en recette. FR-8, FR-9, E06 et AD-4 déterminent les transitions, la longueur du commentaire, l’atomicité et la reprise après conflit.

## Mise en œuvre

- PostgreSQL recontrôle le profil actif à partir de l’identité vérifiée, verrouille la demande et compare sa version avant d’écrire. Une seule opération inscrit le nouveau statut, la nouvelle version et l’événement. Le rôle interne conserve la lecture et peut appeler cette opération précise. La demande d’origine et l’historique ne sont pas modifiables directement par ce rôle.
- Le formulaire propose uniquement les transitions autorisées. La saisie de plus de 1 000 caractères reste affichée pour correction. L’historique affiche l’identité de l’auteur, la date, les deux statuts et le commentaire en texte.
- Après conflit, le rechargement du détail garde le brouillon en mémoire. La version courante détermine les prochains choix. L’utilisateur doit redemander explicitement l’enregistrement.

## Essais

- 26 tests locaux réussis. Une instance PostgreSQL jetable a confirmé les quatre transitions, le seuil exact, le refus d’accès, le conflit sans écrasement et l’annulation de la mise à jour si l’écriture de l’historique échoue.
- La migration a été appliquée sur Supabase. Une lecture du catalogue a confirmé le droit du rôle interne d’exécuter l’opération de traitement.
- Edge a reproduit deux défauts. Les champs étaient disponibles avant le chargement du formulaire interactif. Après un échec réseau, le navigateur vidait le nouveau statut et empêchait le nouvel envoi. Le formulaire attend désormais d’être prêt et conserve les deux champs en cas d’échec.
- La recette locale avec Edge et une base jetable a confirmé le premier changement, le refus d’un changement concurrent, le rechargement, les commentaires invalides, la reprise après coupure et l’historique après réouverture. La demande finit « En cours », en version 4, avec quatre événements. Mamod a confirmé la réussite de la recette connectée à Supabase et validé le traitement, le conflit et la conservation du brouillon.
- Le 10 décembre, le démarrage Next.js sans nom d’hôte explicite a reproduit la liste de statuts désactivée sur `127.0.0.1`. À test et serveur identiques, le formulaire reste désactivé si cette adresse manque dans `allowedDevOrigins`, et la recette passe avec l’adresse autorisée. Le lanceur utilise désormais `localhost` par défaut. La vérification volontairement sans scripts s’exécute dans son propre contexte de navigateur.
