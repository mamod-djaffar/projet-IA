# Nova Services — Dix confirmations de recette du 11 décembre 2026

Les dix dépôts fictifs autorisés ont utilisé la même boîte de recette contrôlée. Deux séries de cinq ont été espacées de dix minutes après le dernier dépôt de la première série. Chaque référence a été traitée individuellement. La lecture par référence de la liste des envois TEM a renvoyé exactement un envoi par référence, avec le statut `sent` et un essai technique. Les heures ci-dessous sont celles de Paris. L’heure de réception affichée par la boîte de recette reste à renseigner.

Mamod valide la recette Yahoo. Les **dix messages ont été reçus**, avec **dix références distinctes**. **Six** se trouvaient dans les courriers indésirables. Mamod confirme ensuite le contact `assistance@nova-services.example` dans un email reçu. La lecture de Supabase a trouvé une seule adresse configurée, identique à celle du message. L’accueil et la connexion affichent aussi ce contact.

Au moment de la réservation d’un envoi, le travailleur lit le contact dans `nova.support_settings` et le transmet au modèle du message. Le corps reçu atteste la valeur utilisée pour cet envoi. La base conserve la valeur actuelle du paramètre. Les heures de réception individuelles restent à documenter.

| Référence | Dépôt enregistré | Création TEM | Accepté par le serveur destinataire | Heure en boîte |
|---|---:|---:|---:|---|
| NS-08EA3A3295B44A9CB794A92CE5000F35 | 18:28:28.301 | 18:28:31.431 | 18:28:32.353 | À relever |
| NS-187B82431926488698639B6266952D5E | 18:28:32.376 | 18:28:34.760 | 18:28:36.460 | À relever |
| NS-2F9A16C4A0274CC998D643BFE66DC828 | 18:28:39.539 | 18:28:41.547 | 18:28:42.036 | À relever |
| NS-59978A0138124F8A83AE2C9777C7A84E | 18:28:42.524 | 18:28:44.239 | 18:28:44.739 | À relever |
| NS-423A756AB0154FDE8C8F2840858AEDA3 | 18:28:45.349 | 18:28:46.627 | 18:28:50.345 | À relever |
| NS-F1EB649F5CEE465F89F31592831DE411 | 18:39:03.611 | 18:39:05.310 | 18:39:06.000 | À relever |
| NS-92E04565B30A4740A0F1036EB2BC07A4 | 18:39:05.835 | 18:39:07.712 | 18:39:09.060 | À relever |
| NS-E03E67A4C78B4EB0ABD4AFD0DCCD0D3C | 18:39:09.244 | 18:39:11.791 | 18:39:12.826 | À relever |
| NS-A153A47299134C78A1299FF21F8DEAB3 | 18:39:14.608 | 18:39:17.466 | 18:39:18.352 | À relever |
| NS-6718450A024C41FD9C04031B0A471072 | 18:39:17.972 | 18:39:19.230 | 18:39:24.241 | À relever |

Le délai du dépôt jusqu’à l’acceptation par le serveur destinataire va d’environ 2,2 à 6,3 secondes. Les valeurs d’acceptation proviennent de la mise à jour TEM vers `sent`. La comparaison avec la cible de cinq minutes utilise la réception dans la boîte.

## Informations encore utiles dans les messages déjà reçus

Relever les heures dans les messages déjà reçus pour mesurer la cible de cinq minutes. Commencer par l’heure affichée à la minute. Ouvrir les détails uniquement pour les lignes que le rapport marque `à_préciser`. Garder les adresses et les en-têtes complets dans la boîte.

Le calcul se fait localement avec un fichier CSV contenant seulement `reference;reception`, puis une référence connue et son heure de réception par ligne. Utiliser `AAAA-MM-JJTHH:MM+01:00` pour une heure parisienne en décembre affichée à la minute ou `AAAA-MM-JJTHH:MM:SS+01:00` pour une heure affichée à la seconde. Utiliser la réception affichée par Yahoo, y compris pour les indésirables. Garder le fichier hors du dépôt.

```powershell
node tests/recette/45-delais-reception.mjs "$env:TEMP\nova-receptions-yahoo.csv"
```

Le rapport associe les trois heures et calcule le délai depuis le dépôt. À exactement cinq minutes, la cible de moins de cinq minutes est dépassée. Pour une heure à la minute, le calcul laisse une marge de presque une minute de part et d’autre et ne décide que si toute la plage donne le même résultat. Une heure manquante reste visible. Aucun email n’est envoyé et le script ne se connecte ni à Yahoo, ni à TEM, ni à Supabase.

Le suivi de ces mêmes références peut être consulté à nouveau, en lecture seule, avec `node --env-file=.env.local tests/recette/confirmation-email.mjs --suivre NS-REFERENCE`.
