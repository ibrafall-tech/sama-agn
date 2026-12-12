# La vidéo de Sama Agn

Une vidéo d'environ **1 min 50** qui montre toute l'app, de A à Z, **sur téléphone**, avec des exemples concrets.
Elle se comprend **sans le son** : chaque étape est écrite en gros. Le son ajoute une musique douce et les petits bruits des touchers.

| Fichier | Pour quoi |
| --- | --- |
| [`sama-agn.mp4`](sama-agn.mp4) | la version de qualité : 1080 × 1920 (format téléphone, vertical), 60 images par seconde. Pour projeter ou publier. |
| [`sama-agn-whatsapp.mp4`](sama-agn-whatsapp.mp4) | la version légère, à envoyer dans un groupe WhatsApp ou en statut. |
| [`apercu.png`](apercu.png) | une image de la vidéo, pour l'annoncer. |
| [`voix-off.md`](voix-off.md) | le texte à lire, seconde par seconde, si tu veux enregistrer ta voix par-dessus. |
| `source/` | de quoi refaire la vidéo (voir plus bas). |

## Ce qu'on voit

| Moment | Ce qui se passe |
| --- | --- |
| 0:00 | **Le problème.** Les messages « qui veut quoi ? » s'empilent, la feuille de papier se remplit de ratures. |
| 0:08 | **Le logo** : la mangue tombe dans l'assiette. « Sama Agn, le déjeuner du bureau, sur ton téléphone. » |
| 0:14 | **Le lien** arrive dans le groupe du bureau. Un toucher, l'app s'ouvre. Pas de compte, pas de mot de passe. |
| 0:20 | **1. Écris ton nom.** Une seule fois. |
| 0:23 | **2. Écris ce que tu veux.** « thiep » → Thiéboudienne poulet ; « yasa gui » → Yassa poulet (en wolof) ; « 2 biss » → 2 Bissap. |
| 0:34 | **3. Envoie.** « Baax na ! », l'animation de l'assiette. |
| 0:39 | **Changer d'avis** : on touche sa commande, on remplace le bissap par un jus de bouye, c'est modifié. |
| 0:49 | **Celui qui va au restaurant** : « Voir », tout est déjà compté. |
| 0:54 | **En direct** : Ibou commande, la liste se met à jour toute seule. |
| 0:57 | **Par personne** : qui a pris quoi, à quelle heure. Puis le bouton Imprimer. |
| 1:02 | **La fiche imprimée**, sur une page : au restaurant, puis à la livraison où l'on coche chaque nom. |
| 1:14 | **Partager** la liste dans le groupe. |
| 1:19 | **Le rappel de 11h** sur l'écran verrouillé, puis la cloche qui l'active. |
| 1:29 | **Sur tous les téléphones** : iPhone et Android, l'icône sur l'écran d'accueil. |
| 1:37 | **En résumé** : ouvre le lien, écris ton plat, envoie. Fini les feuilles volantes. |
| 1:44 | **Fin** : le logo et l'adresse sama-agn.vercel.app. |

Les écrans de la vidéo sont **les vrais écrans de l'app**, filmés touche par touche sur une base de test
(17 commandes d'exemple, lundi 14 décembre). Aucune vraie commande des collègues n'y apparaît.
La musique et les bruitages sont composés par programme : pas de droits d'auteur à régler.

## Refaire ou modifier la vidéo

Tout est dans `source/`. Il faut Node.js, Chrome, Python (numpy) et ffmpeg
(par exemple `pip install imageio-ffmpeg`, qui fournit le binaire).

1. Lancer l'app en local sur le port 3101 avec la base Docker (voir `docs/EXPLOITATION.md`), en build de production
   (`npm run build` puis `npx next start -p 3101`) : la cloche a besoin du service worker.
2. Charger les commandes d'exemple **dans la base locale** : `donnees-demo.sql`.
3. Dans un dossier de travail contenant `scene.html` et un dossier `assets/` (police Plus Jakarta Sans en `jakarta.woff2`,
   `icone.png`, `apercu-lien.png` tirés de `design/etape7/`), lancer :
   - `node capturer.mjs <dossier>/ecrans <profil-chrome>` : filme les écrans de l'app ;
   - `node mesurer.mjs <dossier>/ecrans <profil-chrome>` : position des boutons ;
   - `node fiche.mjs <dossier>/ecrans/fiche.pdf`, puis convertir la page en `fiche.png` et repérer les cases (`fiche.json`).
4. `node rendre.mjs apercu 25,60,90 <dossier-images>` pour voir quelques images,
   puis `node rendre.mjs video 60 image.mp4` pour toute la vidéo (environ 11 minutes).
5. `python son.py sons.json 110.5 son.wav` (le fichier `sons.json` est écrit par le rendu), puis assembler :
   `ffmpeg -i image.mp4 -i son.wav -c:v copy -c:a aac -b:a 192k -shortest sama-agn.mp4`.

Les textes, les durées et les animations sont tous dans `scene.html` (fonction `init`) : chaque scène est commentée.
