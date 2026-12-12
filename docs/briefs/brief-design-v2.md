> **Document historique.** Brief de design n°2 écrit par le propriétaire le 11 décembre 2026, gardé pour le contexte.
> Il ne décrit plus l'app actuelle : le mode sombre a été abandonné, la liste est repliée, le rappel est une cloche…
> L'état actuel est dans [`../HISTORIQUE.md`](../HISTORIQUE.md) et [`../DECISIONS.md`](../DECISIONS.md).

# Correction de cap : on abandonne les 3 maquettes

Les 3 directions ne me conviennent pas. Elles ont l'air générées par une IA : un thème plaqué (ticket, bulles de messagerie, affiche), des polices à la mode, des petits labels en capitales, des faux numéros (« TICKET N° 0713 »), des pointillés, des frises, des ombres décalées. C'est de la décoration, pas une identité. **L'app actuelle était plus naturelle et plus personnelle que ces 3 propositions.**

Donc : **une seule direction, celle de l'existant, en beaucoup mieux.** Pas de nouveau thème. On garde l'ADN actuel et on le pousse jusqu'au bout, avec quelques détails qu'on ne voit nulle part ailleurs.

Supprime `design/maquettes/` de la branche. Garde les captures « avant » et le réglage `design` de `.claude/launch.json` (base Docker sur le port 5434). Retire `test.png` s'il traîne encore.

---

## 1. Ce qu'on garde (c'est l'identité de Sama Agn)

- **Le turquoise lagon** (`--brand: #168d97`) comme couleur principale. **Mangue** et **corail** restent, mais en petites touches seulement.
- **La structure** : le bandeau turquoise en haut, la carte du formulaire qui le chevauche, la liste du jour en dessous.
- **Plus Jakarta Sans**, la seule police. Pas de deuxième police, pas de police « machine à écrire ».
- **Le ton** : tutoiement, « Bonjour 👋 », « C'est parti ! », phrases courtes.
- **Les formes douces** : coins arrondis, ombres légères, beaucoup d'air.
- **Toute la logique et toute l'accessibilité actuelles.**

## 2. Ce qu'on enlève (c'est ce qui fait « template »)

- Les **ronds flous en dégradé** dans le bandeau et dans le résumé.
- Le **dégradé** du bandeau. Il devient un turquoise **uni**, franc.
- Les **avatars arc-en-ciel**. Ils deviennent des initiales sobres, toutes dans la même teinte turquoise pâle. Seule « ma » commande garde un accent.
- Le **gros bloc turquoise « À COMMANDER »** en capitales espacées.
- Le **800 partout** (graisse trop lourde) : on garde le gras pour les noms et les titres, pas pour tout.

## 3. La signature : l'assiette

Le seul motif graphique de l'app, c'est **l'assiette vue de dessus** : un rond blanc avec un liseré clair, et un rond mangue au centre. Il existe déjà dans le logo et dans l'icône PWA. On en fait le fil rouge, **net, jamais flou**, et on ne rajoute aucun autre motif.

1. **Logo redessiné** autour de l'assiette, lisible même à 24 px. L'icône PWA, le favicon et l'image de partage (`app/opengraph-image.tsx`, à créer) utilisent exactement le même dessin.
2. **Dans le bandeau** : une grande assiette, nette, coupée par le bord à droite. Elle remplace les ronds flous. C'est tout le décor du bandeau.
3. **Le moment « C'est parti ! »** : le rond mangue tombe dans l'assiette, puis la coche apparaît. Animation CSS courte (≤ 600 ms), désactivée avec `prefers-reduced-motion`. C'est LE moment de plaisir de l'app.
4. **La liste vide** : une assiette vide (elle existe déjà, à peaufiner), avec un texte chaleureux.

Si un détail ne vient pas de l'assiette ou ne sert pas à comprendre plus vite, **il n'a rien à faire là**.

## 4. La touche personnelle : le wolof

C'est une app de bureau à Dakar. La touche locale ne vient pas d'un motif : elle vient de **la façon dont on parle**. Propose-moi **quelques microtextes en wolof**, mélangés au français comme on le fait au bureau (salutation, liste vide, « C'est parti ! », peut-être le nom du résumé). Exemple d'esprit : un « Salut Awa 👋 » qui devient plus naturel.

- **Donne-moi une liste avec la traduction de chaque texte, et n'en mets aucun dans le code avant que je l'aie validée.** Je parle wolof, je corrigerai.
- Le texte reste compréhensible par quelqu'un qui ne parle pas wolof. Jamais un bouton seulement en wolof.

## 5. Les écrans, en concret

- **Bandeau** : turquoise uni, logo + date, salutation. Plus bas qu'aujourd'hui quand mon nom est connu.
- **Formulaire** : si le nom est connu, « Ibrahima · Pas toi ? » en petit, et la commande devient le champ principal (c'était déjà dans tes maquettes, c'était bien). Puces « déjà commandé » : turquoise pâle, simples, sans pointillés.
- **Liste du jour** : une carte blanche, une ligne par personne. Nom en gras, commande, heure en gris. « Toi » : liseré turquoise à gauche (comme aujourd'hui) + badge. « Nouveau » : petite touche mangue, une seule couleur.
- **À commander** : une carte **blanche** sous la liste, pas un bloc coloré. Titre normal, sans capitales espacées (« À commander, 11 plats »). Chaque plat sur une ligne, avec la quantité dans un petit rond turquoise. Les quantités de 2 ou plus sont plus visibles que les 1. **On garde la liste complète**, sans regrouper les « 1 de chaque ».
- **Imprimer / Partager** : deux boutons texte discrets au pied de la carte « À commander ».
- **Desktop ≥ 1024 px** : formulaire à gauche (collant en haut), liste et résumé à droite.
- **Mode sombre** : « le lagon la nuit », un bleu-vert très profond, pas du gris. Contrastes AA.
- **404, hors ligne, chargement, erreur, dialogue de suppression, toast** : même langage, sobres.

## 6. Les interdits (c'est ce qui donne l'air « fait par une IA »)

- Aucune police à la mode : ni Bricolage Grotesque, ni Fraunces, ni Space Grotesk/Mono, ni IBM Plex Mono, ni Archivo, ni Instrument Serif, ni police monospace pour les chiffres. Les chiffres alignés passent par `font-variant-numeric: tabular-nums` sur Plus Jakarta.
- Aucun petit label en CAPITALES espacées.
- Aucune fausse donnée décorative (numéro de ticket, « N° », code-barres, « BON APPÉTIT » en bas de page).
- Aucun pointillé, bord dentelé, frise, rayure, texture papier, grain.
- Aucune ombre pleine décalée (néo-brutalisme), aucun verre flouté, aucun dégradé décoratif, aucune lueur.
- Pas plus de **3 couleurs** visibles sur un écran (turquoise + une touche mangue ou corail + les gris).
- Pas d'emoji ajoutés en plus de 👋.
- Pas de métaphore (ticket, ardoise, conversation, carnet…). Sama Agn est Sama Agn.

## 7. Méthode

1. Pas de maquette séparée : **travaille directement dans le vrai code**, sur `design-v2`.
2. **Étape 1 seulement : tokens + bandeau + logo + formulaire.** Envoie-moi des captures avant/après **côte à côte** (390 px, nom inconnu et nom connu), et la liste des textes wolof. **Puis arrête-toi et attends mon avis.**
3. Ensuite, une étape à la fois (liste, résumé, « C'est parti ! », états, desktop, sombre, icônes/OG, impression), avec des captures avant/après à chaque fois.
4. Avant chaque envoi, pose-toi la question : **« est-ce que ça ressemble à un template ou à un site vu ailleurs ? »** Si oui, recommence ce morceau.
5. Toujours : ne touche ni à `lib/`, ni à `app/api/`, ni aux tests. Jamais la base de production. Typecheck, tests et build sans erreur à la fin. Une PR, pas de merge sans moi.
