> **Document historique.** Brief de design n°1 écrit par le propriétaire le 11 décembre 2026, gardé pour le contexte.
> Il ne décrit plus l'app actuelle : le mode sombre a été abandonné, la liste est repliée, le rappel est une cloche…
> L'état actuel est dans [`../HISTORIQUE.md`](../HISTORIQUE.md) et [`../DECISIONS.md`](../DECISIONS.md).

# Mission : la refonte visuelle de Sama Agn

Tu travailles sur **Sama Agn** (https://sama-agn.vercel.app — repo `ibrafall-tech/sama-agn`).
Le produit et le code sont bons. **Il reste le design.** Ton travail : rendre l'app vraiment belle, chaleureuse et mémorable, celle que les collègues ont envie d'ouvrir chaque midi. Sans casser ce qui marche, et sans la rendre plus compliquée.

Lis ce prompt en entier avant de commencer.

---

## 1. Ce qu'est l'app (ne change pas ça)

Le déjeuner du bureau, à Dakar, sur **une seule page** :
1. J'écris mon nom (mémorisé sur le téléphone) et ma commande.
2. J'appuie sur **Envoyer** → « C'est parti ! ».
3. En dessous, **la liste du jour**, en direct (rafraîchie toutes les 5 s) : qui, quoi, à quelle heure.
4. **À commander** additionne les plats identiques : c'est ce qu'on lit au restaurant.
5. **Imprimer** / **Partager** (WhatsApp, SMS).

Pas de compte, pas de prix, pas de menu. Les utilisateurs sont des collègues de bureau, sur téléphone surtout (Android milieu de gamme, réseau parfois lent), à 12 h, pressés. Certains ne sont pas à l'aise avec la technique.

**Règle d'or : compréhensible en 3 secondes par n'importe qui.** Peu de texte, parcours court, grandes cibles. La beauté doit servir ça, jamais le gêner.

---

## 2. Ce qui existe (je l'ai analysé pour toi — vérifie dans le code)

Stack : Next.js 15 (App Router), React 19, TypeScript strict, PostgreSQL (`postgres.js`). Zéro librairie UI, zéro Tailwind : **tout le style est dans `app/globals.css`** (~330 lignes, variables CSS en français : `--brand`, `--corail`, `--mangue`…). Police : Plus Jakarta Sans via `next/font`.

| Fichier | Rôle |
| --- | --- |
| `components/accueil.tsx` | bandeau + formulaire + état « C'est parti ! » |
| `components/liste.tsx` | liste du jour, résumé « À commander », imprimer/partager, dialogue de suppression, toast |
| `components/icones.tsx` | icônes SVG inline + `Logo` |
| `app/not-found.tsx`, `app/offline/page.tsx` | 404 et hors-ligne |
| `app/icons/[variant]/route.tsx` | icônes PWA dessinées en code |
| `app/manifest.webmanifest/route.ts`, `app/layout.tsx` | couleurs de thème, police, métadonnées |
| `lib/commande.ts`, `lib/repo.ts`, `app/api/*`, `tests/*` | logique et API — **ne pas toucher** |

### Ce qui est déjà bien (à garder)
- Mobile d'abord, safe-areas iPhone, `interactiveWidget: resizes-content`, champs à 18 px (pas de zoom iOS).
- Accessibilité sérieuse : labels, `aria-invalid`, `role="alert"`, focus géré après envoi, `prefers-reduced-motion`.
- Détails soignés : textarea qui grandit, puces « 3 dernières commandes », badge « Toi », animation d'arrivée d'une nouvelle commande, pastille « En direct », feuille d'impression propre.
- Page statique servie par le CDN, aucune dépendance front lourde. **Ça doit rester léger.**

### Ce qui fait « app générique » aujourd'hui (à corriger)
1. **Aucune identité.** Bandeau dégradé turquoise + ronds flous + carte blanche flottante + avatars colorés : c'est le look « template SaaS / IA » vu partout. Rien ne dit « déjeuner », « Dakar », « entre collègues ».
2. **Logo faible** : un carré avec deux pastilles, illisible en petit. L'icône PWA (assiette vue de dessus) ne lui ressemble pas.
3. **Hiérarchie plate** : nom, commande, liste, résumé ont tous le même poids. Le formulaire occupe tout l'écran même quand je connais déjà mon nom.
4. **« À commander » est un gros bloc turquoise** qui, souvent, ne contient que des « 1 » (une ligne par plat). C'est l'élément le plus utile pour la personne qui appelle le restaurant, mais il ressemble à une bannière décorative.
5. **Avatars à couleurs aléatoires** (8 couleurs vives) : bruit visuel qui ne porte aucune information.
6. **Desktop** : une colonne de 560 px perdue au milieu d'un grand fond vide.
7. **Pas de mode sombre**, alors que beaucoup de téléphones sont en sombre.
8. **404 et hors-ligne** : corrects mais tristes (gros « 404 » pâle).

---

## 3. Direction artistique

### Étape 0 obligatoire : propose avant de coder
Avant de toucher au code, propose-moi **3 directions visuelles différentes**. Pour chacune :
- un nom et 2 phrases d'intention ;
- palette (avec contrastes AA vérifiés), typographies (titres + texte), forme des éléments ;
- **une maquette HTML statique** de l'écran principal sur mobile (390 px) avec de vraies données (7 commandes, dont un nom long et une commande sur 3 lignes), capturée en image.

Puis **attends mon choix**. Ne code pas la refonte avant.

### Ma piste préférée (à inclure parmi les 3, et à challenger si tu as mieux)
**« Le ticket du jour ».** La liste partagée ressemble à un vrai ticket de commande de restaurant : papier crème, bord dentelé, typo un peu « caisse » pour les quantités et les heures, total en bas. Le résumé « À commander » devient **le bas du ticket**, ce qu'on lit au téléphone au restaurant. L'impression sort naturellement comme un ticket.
- Ambiance chaude de cantine dakaroise : tons sable / crème, une couleur forte franche (piment, bissap, mangue ou bleu indigo — à toi de proposer), pas de dégradés flous.
- Une touche locale **subtile** (un motif discret, un détail graphique) — **pas de cliché** (pas de wax partout, pas de baobab, pas de clipart).
- Le nom « Sama Agn » (« mon déjeuner » en wolof) mérite un vrai logotype.

Les deux autres directions doivent être **vraiment différentes** (pas trois variantes de couleur).

### Contraintes de style, quelle que soit la direction
- **2 familles de polices max**, via `next/font` (auto-hébergées, `display: swap`, sous-ensemble latin, seulement les graisses utilisées). Choisis des polices avec du caractère, pas Inter/Roboto par défaut.
- Toutes les couleurs dans des **variables CSS** (tokens) en haut de `globals.css`, pour la version claire **et** sombre.
- Contraste **WCAG AA** partout (4.5:1 texte, 3:1 éléments d'interface), y compris en sombre.
- Animations **en CSS uniquement**, courtes (≤ 400 ms), utiles (retour d'action, arrivée d'une commande). Respecter `prefers-reduced-motion`.

---

## 4. Ce que je veux, écran par écran

### En-tête
- Logotype Sama Agn + date du jour. « Bonjour 👋 » / « Salut Awa 👋 » : garder le principe, le rendre plus chaleureux.
- Plus compact quand le nom est connu : le formulaire doit être visible sans défiler sur un écran de 360 × 640.

### Formulaire
- Quand le nom est connu, **ne pas répéter un grand champ « Ton nom »** : afficher « Awa » de façon discrète avec un lien « Pas toi ? » qui rouvre le champ. (Comportement identique côté données : c'est toujours `nom` qui est envoyé.)
- La commande est l'action principale : c'est le champ qui doit attirer l'œil.
- Les puces « mes dernières commandes » : plus visibles, un appui = rempli.
- Bouton **Envoyer** : le plus fort de la page, toujours atteignable au pouce. États : normal, appuyé, envoi (spinner), désactivé.
- Erreurs : claires, à côté du champ, sans agresser.

### Après envoi : « C'est parti ! »
- Un vrai moment de satisfaction (animation courte, coche, éventuellement la commande qui « rejoint » le ticket). Vibration déjà présente : garder.
- Bouton « Nouvelle commande » secondaire.

### La liste du jour
- Lisible d'un coup d'œil : **nom en gras, commande, heure en discret**.
- Remplacer les avatars aléatoires par quelque chose qui a du sens (initiales sobres, ou rien) — à toi de proposer.
- Ma commande : badge « Toi » + bouton supprimer bien visible pour moi seul.
- Nouvelle commande qui arrive en direct : animation douce, badge « Nouveau ».
- Pastille « En direct » / « Hors ligne » : discrète mais claire.
- Doit rester belle avec **1 commande** et avec **25 commandes**.

### « À commander » (le résumé)
- C'est **le** contenu de la personne qui appelle le restaurant : quantité en gros, plat à côté, total de plats.
- Doit rester sobre quand toutes les quantités valent 1. Propose une solution (ex. : liste compacte, ou affichage seulement si au moins un plat est en double — **pose-moi la question avant de changer cette règle**).

### Actions Imprimer / Partager
- Bien intégrées (au pied du ticket ?), pas deux gros boutons posés à la fin.

### États à soigner (tous, sans exception)
- Chargement (squelette), liste vide (« Personne pour l'instant » : rendre ça drôle ou chaleureux), hors-ligne, erreur d'envoi, dialogue de suppression, toast, 404, page `/offline`.

### Desktop (≥ 1024 px)
- Deux colonnes : formulaire à gauche (collant en haut), ticket du jour à droite. Pas de grand vide.
- Tablette : une colonne plus large, bien proportionnée.

### Mode sombre
- Automatique selon `prefers-color-scheme`. Mettre à jour `colorScheme` et `themeColor` dans `app/layout.tsx` (un `themeColor` par schéma).

### Identité hors page
- Icônes PWA (`app/icons/[variant]/route.tsx`) **cohérentes avec le nouveau logo** (192, 512, maskable avec zone de sécurité, apple).
- `theme_color` / `background_color` du manifest alignés sur la nouvelle palette.
- Une image de partage Open Graph (`app/opengraph-image.tsx`) pour que le lien soit joli quand on le partage sur WhatsApp.

### Impression
- Garder une feuille propre noir et blanc. Si tu pars sur le ticket, l'impression doit en être la version papier.

---

## 5. Ce que tu ne dois PAS faire

- **Ne touche pas** à `lib/`, `app/api/`, `db/`, `scripts/`, `tests/` (sauf si un test casse à cause d'un changement de texte voulu, et dis-le-moi).
- **Ne change pas les fonctionnalités** : pas de nouvelle page, pas de compte, pas de prix, pas de menu. Si une idée de fonctionnalité te paraît vraiment utile, **note-la dans le résumé final**, ne la code pas.
- **Ne rajoute pas Tailwind, ni une librairie UI, ni une librairie d'animation.** CSS pur, comme aujourd'hui. Toute nouvelle dépendance doit être justifiée et validée par moi.
- **N'écris jamais dans la base de production.** Elle contient les vraies commandes des collègues. Pour tester avec des données, utilise la base locale Docker (`npm run db:up`) et ajoute tes commandes de test via l'API locale.
- Ne change pas les textes au hasard. Le ton actuel (tutoiement, phrases courtes, « C'est parti ! ») est bon. Tu peux proposer de meilleurs microtextes, en liste, pour validation.
- Ne casse pas : focus après envoi, `aria-*`, cibles ≥ 44 px, champs ≥ 16 px, safe-areas, PWA, page statique.

---

## 6. Méthode de travail

1. **Lis** tout le front (`app/`, `components/`, `globals.css`) et lance l'app en local (config `.claude/launch.json`, port 3100, base Docker).
2. **Capture l'existant** (avant) : mobile 360 et 390 px, tablette 768, desktop 1280, avec 0, 1, 7 et 25 commandes.
3. **Étape 0** : 3 directions + maquettes → **tu attends mon choix**.
4. Travaille sur une **branche `design-v2`**, en petits commits clairs (tokens → typo/logo → formulaire → liste/ticket → états → desktop → sombre → icônes/OG → impression).
5. Après chaque grande étape, **fais des captures** (Playwright ou l'aperçu) et **critique ton propre travail** avant de passer à la suite. Si des compétences de design sont disponibles (frontend-design, design-critique, accessibility-review, ux-copy), utilise-les et dis-moi lesquelles.
6. Teste les cas limites : nom de 60 caractères, commande de 500 caractères sur plusieurs lignes, emoji dans le nom, 25 commandes, réseau coupé, police système agrandie (texte 130 %), mode sombre, impression (aperçu PDF).
7. Avant de finir : `npm run typecheck`, `npm test`, `npm run build` **sans erreur**. Vérifie Lighthouse mobile (Performance, Accessibilité ≥ 95) et que la page reste statique.
8. Ouvre une **pull request** vers `main` avec : captures avant/après (mobile + desktop, clair + sombre), la liste des changements, les choix faits et pourquoi, ce que tu n'as pas pu faire (TODO visibles), et tes idées de fonctionnalités notées à part. **Ne merge pas et ne déploie pas en production sans mon accord.**

---

## 7. Comment je jugerai le résultat

- Un collègue qui ouvre le lien pour la première fois commande **en moins de 15 secondes**, sans explication.
- Quelqu'un qui revient demain commande **en 2 appuis** (puce + Envoyer).
- La personne qui appelle le restaurant lit « À commander » **sans réfléchir**.
- Quand je montre l'app, on me dit « c'est beau », pas « c'est propre ».
- Rien n'est plus lent, rien n'est cassé, l'accessibilité est au moins aussi bonne qu'avant.

Commence par l'étape 1 et 2, puis montre-moi les 3 directions.
