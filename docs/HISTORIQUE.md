# Historique complet du projet

Ce document raconte tout le projet dans l'ordre : chaque demande du propriétaire, ce qui a été fait, ce qui a été
abandonné et pourquoi. Il sert à reprendre le travail sans avoir lu les conversations d'origine (faites avec Claude Code).
Les citations entre « » reprennent les mots du propriétaire, parfois raccourcis.

Repères : dépôt `ibrafall-tech/sama-agn` (public), production https://sama-agn.vercel.app, hébergement Vercel (offre gratuite « Hobby »).

---

## Phase 1 — Première version complète (25 novembre 2026)

**Demande** : une application pour commander les repas du midi au bureau, depuis le téléphone.

Ce qui a été construit (commit `b68f44a`) :
- Next.js 15, React 19, PostgreSQL (Neon sur Vercel, Docker en local), PWA installable.
- Accès par **code du bureau**, code gestionnaire séparé, sessions signées.
- Menu du jour avec **prix**, collage du menu reçu par WhatsApp avec reconnaissance des prix.
- Feuille récapitulative par plat et par personne, à partager ou imprimer.

Le même jour :
- Nom **« Sama Agn »** (« mon déjeuner » en wolof) — `79b5f6a`.
- Identités visuelles successives : « Bazin & Bissap » (indigo, rose hibiscus, mangue), puis palette **« Lagon »**
  (turquoise ciel, corail, mangue) — `de93870`, `2accdd6`. Le **mode sombre est supprimé** : l'app reste claire.
- Finition mobile complète (iPhone et Android, clavier, installation) — `368e0db`.
- Serveurs Vercel à **Francfort (`fra1`)**, la région la plus proche de Dakar — `1ac5600`.

## Phase 2 — Recherche du bon fonctionnement (1er décembre 2026)

Plusieurs essais d'organisation, tous **abandonnés ensuite** parce que trop compliqués pour les collègues :
1. Repas ponctuels par **lien + code à 4 chiffres**, organisateur avec code, suivi en direct, export Excel — `b12d0bb`.
2. **Suppression des prix** : « il n'y a pas de prix dans ces repas » — `3d84432`.
3. Plus de copier-coller : saisie plat par plat, invitation WhatsApp directe — `5a2c617`.
4. Plus aucun code pour les collègues, seulement le nom une fois — `b940721`.
5. **Menu de la semaine** : un plat sénégalais et un plat européen par jour — `152c3eb`, puis « juste le plat » — `213f1de`.
6. Commandes fermées à **12h**, feuille à imprimer, plus d'Excel — `aa157e0`.
7. Impression en PDF généré côté serveur pour les téléphones — `8ec5ea4`.

Leçon retenue : **chaque contrainte en plus (code, prix, menu imposé, heure limite) gênait les collègues.**

## Phase 3 — Refonte : un nom et une commande (11 décembre 2026)

**Demande** : faire beaucoup plus simple.

- `d0e0cdd` : chacun écrit **son nom** (retenu par le téléphone) et **sa commande en texte libre**.
  Le « chef » voyait les commandes en direct sur une page `/chef` protégée par un mot.
  Suppression des sessions, codes, heure limite, menus, PDF, et des dépendances zod et pdf-lib.
- `716ee54`, `e5bc3cc` : réglages de la page du chef.
- `fc0a04c` : **une seule page pour tout le monde**. Plus de page chef ni de mot : la liste du jour est sous le formulaire,
  en direct (toutes les 5 s, `304` si rien ne change), avec « À commander », Imprimer et Partager.
  Chacun peut supprimer **sa** commande grâce à un **jeton** gardé par son téléphone. Les anciens liens `/chef` renvoient vers `/`.
- `f6d0445` : premier design de cette version (bandeau turquoise en dégradé, formulaire flottant).
- PR #1 `refonte-simple` fusionnée.

## Phase 4 — Refonte visuelle « design v2 » (11 décembre 2026)

**Demande** : un vrai travail de design (brief complet dans [`briefs/brief-design-v1.md`](briefs/brief-design-v1.md)).
Trois maquettes ont d'abord été proposées : **refusées**, « elles ont l'air générées par une IA ».
Nouveau brief : [`briefs/brief-design-v2.md`](briefs/brief-design-v2.md) — garder l'ADN de l'existant et le pousser au bout,
avec **l'assiette vue de dessus** comme seul motif (rond blanc, liseré, centre mangue).

Étapes, chacune avec captures avant/après dans `design/etapeN/`, validées une à une :
1. Tokens, bandeau turquoise **uni**, **logo assiette**, formulaire compact quand le nom est connu (« Ibrahima Fall · Pas toi ? ») — `1760d8c`.
2. Liste du jour sobre : initiales turquoise pâle, badge « Toi », « Nouveau » en mangue — `62cd6f2`.
   Textes wolof proposés puis **validés par le propriétaire** (il parle wolof).
3. « À commander » en carte blanche ; wolof gardé seulement là où c'est court : « Nanga def ? », « Baax na ! » — `1a6a0c5`.
4. **« Baax na ! »** : le rond mangue tombe dans l'assiette, la coche se trace (≤ 600 ms, désactivé si mouvement réduit) — `45ec0c1`.
5. Tous les états racontés par l'assiette : liste vide, hors ligne, 404, chargement, erreurs — `a6f9b94`.
6. Ordinateur en deux colonnes (formulaire à gauche, liste à droite), tablette plus large — `8bca028`.
7. Icônes PWA, favicon et image de partage avec l'assiette — `b13c2cd`.
- Mode sombre prévu au brief : **annulé**, « sans mode sombre svp ».
- `8d1c364` : le dossier `design/` n'est pas envoyé sur Vercel.
- `358a0f1` : **impression sur une seule page A4**, quel que soit le nombre de commandes (« l'impression je la veux sur une seule page
  peu importe le nombre de commandes »). Vérifié de 1 à 160 commandes.
- PR #2 `design-v2` fusionnée, mise en ligne, branche `design-v2` supprimée à la demande du propriétaire.

## Phase 5 — Rappel à 11h (11–12 décembre 2026)

**Demande** : « Rappel : une notification vers 11h, "Tu n'as pas encore commandé", pour ceux qui ont installé l'app. »

- `a1cb560` (PR #3) : interrupteur « Rappel à 11h » dans l'app installée (iPhone compris, Web Push).
- Tâche planifiée Vercel `0 11 * * 1-5` (lundi au vendredi) qui appelle `/api/rappels/envoyer`, protégée par `CRON_SECRET`.
  Sur l'offre Hobby, Vercel la déclenche **entre 11h00 et 11h59**.
- On ne rappelle que les téléphones qui n'ont pas commandé, ni depuis ce téléphone, ni sous leur nom.
- Variables ajoutées sur Vercel : `NEXT_PUBLIC_VAPID_CLE`, `VAPID_CLE_PRIVEE`, `CRON_SECRET` (clés neuves, copie locale effacée).
- Vérifié en ligne : `401` sans le secret, icône de notification présente, service worker v7 avec le gestionnaire push.

## Phase 6 — Plus simple et plus malin (12 décembre 2026)

**Demande** (longue) :
- cacher par défaut la liste de tout le monde, « appuyer quelque part, que ça déroule » ; pourquoi pas un « moniteur roulant » ;
- des **suggestions** dans le champ commande, pour toutes les orthographes (« thiep » → Thiéboudienne), « prévoir tous les cas » ;
- enlever les boutons « fréquemment utilisé » sous le champ ;
- une fiche d'impression spéciale et originale ;
- très simple, peu d'informations, des touches personnelles, rien qui fasse « IA », « épatez-moi », prêt à présenter au service.

Puis : « souvent ils n'achètent pas au même endroit… un jour on peut avoir ceci et l'autre jour ce n'est pas disponible…
il faut prévoir un **menu du jour, de la semaine, du mois**… privilégier le plus simple… permettre de décrire exactement ce qu'on veut ».

Fait dans `ed42627` + `e84f7b1` (PR #4) :
- **`lib/plats.ts`** : dictionnaire d'environ 55 plats et boissons avec leurs orthographes (français, wolof, fautes),
  suggestions tolérantes aux fautes, noms usuels pour regrouper (« thiep poulet » = « Thiéboudienne poulet »).
- **Menu** jour / semaine / mois avec le lieu d'achat (« Chez Fatou ») ; le plus précis l'emporte ; sans menu, chacun écrit librement.
- Ma commande : la voir, la changer (`PATCH`), l'annuler.
- Liste repliée avec un texte qui défilait.
- Nouvelle fiche d'impression (au restaurant / à la livraison avec cases à cocher).
- Lighthouse mobile : performance 98, accessibilité 100, bonnes pratiques 100.

## Phase 7 — Corrections après essai sur iPhone (12 décembre 2026)

**Demande** : « enlever le truc commander pour quelqu'un d'autre, enlever le menu pour le moment ou masquer » ;
et : quand on touche une suggestion, « ça ne se remplit pas ».

Fait dans `4fe1561` (PR #5) :
- **Bug des suggestions** : sur téléphone, le bouton touché ne prend pas le focus ; la liste se cachait quand le champ perdait le focus,
  avant que le toucher n'arrive. Correction : la liste attend 250 ms avant de se cacher, et le choix se fait au relâchement du doigt
  (choisir à l'appui faisait remonter « Envoyer » sous le doigt).
- « Commander pour quelqu'un d'autre » retiré.
- Menu **masqué** (`MENU_VISIBLE = false`), le code est gardé.
- Le propriétaire a confirmé ensuite : « ça marche sur mon iPhone ».

## Phase 8 — Écran épuré (12 décembre 2026)

**Demande** : le bloc « Rappel à 11h » est « trop encombrant… juste une icône de cloche » ; « Changer ou Annuler… un peu encombrant aussi » ;
« masquer toutes les informations inutiles… montrer uniquement ce dont il a besoin… très pro… irréprochable ».

Fait dans `b68dc71` (PR #6) :
- Rappel = **une cloche ronde** en haut à droite du bandeau (pleine avec un point corail quand elle est active, petit message à chaque toucher).
- Ta commande : une carte compacte « Ta commande · Envoyée à 21:17 » ; **la commande elle-même est le bouton « Modifier »** ;
  « Annuler ma commande » est rangé dans l'écran de modification.
- La liste des autres : **une seule ligne** « N commandes aujourd'hui · Voir », sans texte qui défile.
- Couleurs de survol seulement avec une souris (sur téléphone, elles restaient collées après un toucher).

## Phase 9 — Fiche d'impression en couleur (12 décembre 2026)

**Demande** : une feuille « personnalisée au max », en couleur, toujours sur une page, bien répartie, bien structurée,
qu'on comprenne tout de suite, pas encombrante, pour celui qui va commander.

Fait dans `a4ae47a` (PR #7) :
- En-tête turquoise avec l'assiette, la date en grand, nombre de commandes et de plats, plage horaire.
- ① Au restaurant : quantités en pastilles, le plat le plus demandé en avant, total.
- ② À la livraison : une carte par plat, noms avec une case ronde à cocher.
- Couleurs imprimées même sans « graphiques d'arrière-plan » ; lisible en noir et blanc.
- Une page A4 vérifiée en PDF pour 1, 10, 25, 60, 160 commandes ; un jour calme le texte grandit (jusqu'à ×1,25), un jour chargé 1 à 4 colonnes.

## Phase 10 — Documentation (12 décembre 2026)

**Demande** : mettre tout le contexte du projet dans des fichiers Markdown, pour qu'une autre personne ou un autre Claude puisse
continuer : README, `CLAUDE.md`, et ce dossier `docs/`.

## Phase 11 — Dossier de présentation (12 décembre 2026)

**Demande** : un dossier `presentation/` avec « plein de captures » des fonctionnalités et un seul document avec le script
de ce qu'il faut dire, « des mots clairs, simples, qui ne sonnent pas IA, avec un ton naturel », pour que les gens comprennent vite.

Fait : `presentation/SCRIPT.md` (déroulé de 5 minutes, démo en direct, questions-réponses, index des images) et
`presentation/captures/` (une trentaine d'images, la fiche en PDF). Les captures sont faites sur la base **locale**
avec des commandes d'exemple datées entre 10h et 11h45. Le dossier n'est pas envoyé sur Vercel.

## Phase 12 — La vidéo (12–13 décembre 2026)

**Demande** : une vidéo animée « très fluide », pour le grand public, qui montre toute l'app de A à Z avec des exemples réels,
**uniquement sur téléphone** (iPhone et Android), compréhensible par quelqu'un qui ne connaît rien à l'informatique.

Fait : `video/sama-agn.mp4` (1080 × 1920, 60 images/s, 1 min 50) et une version légère pour WhatsApp.
- Les écrans sont les vrais écrans de l'app, filmés touche par touche sur la base locale (données d'exemple, jour affiché : lundi 14 décembre).
- Animation calculée image par image dans une page HTML (`video/source/scene.html`), musique et bruitages synthétisés (`son.py`), assemblage ffmpeg.
- Pas de voix off : tout est écrit à l'écran (la vidéo se regarde souvent sans le son). Un texte de voix off est prêt dans `video/voix-off.md`.
- En préparant la fiche pour la vidéo, un défaut a été trouvé et corrigé : avec 4 colonnes, le nombre de plats était coupé à côté d'un nom long.

---

## État actuel (fin de la phase 12)

- En ligne et utilisé par les collègues.
- Écran : bandeau (logo, cloche, salutation, date) → carte commande (nom, champ avec suggestions, Envoyer)
  ou carte « Ta commande » → ligne « N commandes aujourd'hui · Voir ».
- Fiche imprimée en couleur sur une page.
- Menu prêt mais masqué.
- Tests : 44. Lighthouse mobile : 98 / 100 / 100.
- PR fusionnées : #1 à #7. Il n'y a pas de branche en cours.
- La branche distante `claude/upbeat-cori-scpf5b` ne fait pas partie de ce travail : ne pas y toucher.
