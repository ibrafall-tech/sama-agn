# Voix off (facultative)

La vidéo se suffit à elle-même, sans voix. Si tu veux la raconter avec ta voix, voici un texte calé sur les images.
Parle calmement, comme à un collègue. Les temps sont ceux de la vidéo (minute:seconde).

| Quand | À dire |
| --- | --- |
| 0:00 | Chaque midi, c'est la même histoire. Qui veut quoi ? On demande, on note, on recopie… et on oublie quelqu'un. |
| 0:08 | Voici Sama Agn. Le déjeuner du bureau, sur ton téléphone. |
| 0:14 | Tout commence par un lien, envoyé dans le groupe. Tu touches, ça s'ouvre. Pas de compte, pas de mot de passe. |
| 0:20 | Tu écris ton nom. Une seule fois : le téléphone s'en souvient. |
| 0:23 | Puis ce que tu veux manger, comme tu l'écris d'habitude. Tu tapes « thiep », l'app comprend. |
| 0:28 | Même en wolof : « yassa guinar », c'est du yassa poulet. Et avec les quantités : deux bissap. |
| 0:34 | Tu envoies. Baax na ! C'est parti, tout le monde voit ta commande. |
| 0:39 | Tu changes d'avis ? Tu touches ta commande, tu corriges, tu enregistres. |
| 0:49 | Et celui qui va au restaurant ? Il ouvre l'app. Tout est déjà compté. |
| 0:54 | Si quelqu'un commande pendant ce temps, la liste se met à jour toute seule. |
| 0:57 | Il voit qui a pris quoi, à quelle heure. Et un bouton pour imprimer. |
| 1:02 | Une seule page, toujours. En haut, ce qu'il faut demander au restaurant. En bas, chaque nom, qu'on coche en remettant le plat. Plus personne n'est oublié. |
| 1:14 | Tu peux aussi envoyer la liste dans le groupe. |
| 1:19 | Tu as oublié de commander ? À onze heures, ton téléphone te le rappelle. Il suffit d'activer la petite cloche, une fois. |
| 1:29 | Ça marche sur tous les téléphones, iPhone ou Android. Ajoute-la à ton écran d'accueil : elle s'ouvre comme une vraie appli. |
| 1:37 | En résumé : tu ouvres le lien, tu écris ton plat, tu envoies. C'est tout. |
| 1:44 | Sama Agn. Baax na ! |

Pour l'enregistrer : un téléphone posé sur une table, dans une pièce calme, suffit. Le montage (voix + vidéo) se fait
avec n'importe quelle appli de montage, ou avec ffmpeg :
`ffmpeg -i sama-agn.mp4 -i voix.m4a -filter_complex "[0:a]volume=0.35[m];[m][1:a]amix=inputs=2:duration=first" -c:v copy sama-agn-voix.mp4`
