# Story 4.4 — contrôles clavier, mobile et zoom

Essais dans Edge le 10 décembre 2026 avec une base jetable et des comptes fictifs :

- À 360 et 1 280 px, le dépôt, le détail et Paramètres tiennent dans la largeur de la page.
- La touche Tab atteint le lien d’évitement. Entrée place le focus sur le contenu. Un envoi invalide place ensuite le focus sur le récapitulatif.
- Le détail présente le dépôt original, le traitement, le suivi email administrateur et l’historique dans le même ordre aux deux largeurs.
- Dans Paramètres, Entrée ouvre le panneau de modification du support et place le focus sur son titre. Annuler rend le focus au bouton de départ.

## Recette automatisée complémentaire

L’option `-Accessibilite` du lanceur demande uniquement le mot de passe de l’administrateur fictif. Elle vérifie les écrans et ouvre puis annule le panneau du support. Elle ne modifie aucun réglage et ne déclenche aucun email.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\tests\recette\1314-lancer.ps1 -Accessibilite
```

Le 10 décembre 2026, trois parcours et leur test parent ont réussi dans Edge sur une base isolée. Les vérifications couvrent le dépôt, la connexion, la récupération, l’écran de lien invalide, la liste, le détail, les utilisateurs et les paramètres. Les deux largeurs vérifiées sont 360 et 1 280 px. Pour le zoom de page à 200 %, Edge a confirmé un facteur de deux et une échelle de pincement inchangée. À chaque passage, la liste a conservé les six valeurs par ligne et aucun débordement horizontal n’a été relevé. [Réglage du zoom de page dans Chromium](https://chromium.googlesource.com/chromium/src/+/lkgr/chrome/browser/ui/zoom/chrome_zoom_level_prefs.cc)

- Cibles vérifiées à 44 px, y compris les liens de lecture, de récupération et les entrées du récapitulatif d’erreurs. Tab atteint le lien d’évitement et affiche son contour. Le panneau du support rend le focus après annulation. Un essai complémentaire sur la base jetable a confirmé le retour du focus après Échap sur le dialogue de relance et le parcours d’activation et de définition du mot de passe avec Auth simulé.
- Les contrastes mesurés sont de 14,32:1 pour le texte courant, 5,82:1 pour le texte secondaire sur le fond, 7,43:1 pour les erreurs, 3,56:1 pour le contour des champs, 5,17:1 pour le focus sur panneau et 4,77:1 sur le fond. Le test vérifie aussi le bouton principal, le focus du menu et les badges de statut présents.

Mamod a validé la recette visuelle sur son environnement. Les contrôles ont réussi pour le zoom à 200 %, le clavier, la visibilité du focus, la lisibilité du dépôt et du détail, les boutons et le retour du focus après Annuler.
