# Décisions et préférences

Pourquoi l'app est comme elle est. Avant de changer quelque chose, vérifier que ça ne contredit pas une de ces décisions :
la plupart ont été prises après un essai qui a déplu.

## Le produit

| Décision | Pourquoi |
| --- | --- |
| **Une seule page** pour tout le monde | Les versions avec page « chef », rôles, codes et mots de passe ont été abandonnées : trop compliquées pour des collègues pressés, pas tous à l'aise avec la technique. |
| **Pas de compte, pas de code, pas de mot de passe** | Le nom est demandé une fois et gardé par le téléphone. |
| **Pas de prix** | « Il n'y a pas de prix dans ces repas. » |
| **Commande en texte libre**, aidée par des suggestions | Le lieu d'achat et les plats changent d'un jour à l'autre. On doit pouvoir « décrire exactement ce qu'on veut ». |
| **Menu jour / semaine / mois prêt mais masqué** | Demandé, construit, puis masqué « pour le moment ». Il revient avec `MENU_VISIBLE = true` dans `components/accueil.tsx`. Pas encore de décision sur qui peut le modifier (aujourd'hui : tout le monde). |
| **Pas d'heure limite** | L'heure limite de midi (phase 2) a été retirée. |
| **Pas d'historique « déjà commandé »** | Retiré : encombrant. Le localStorage `sama-agn:historique` est vidé au chargement. |
| **Pas de « commander pour quelqu'un d'autre »** | Retiré à la demande. Pour commander pour un collègue, on touche « Pas toi ? » et on écrit son nom (le téléphone retient alors ce nom). |
| **Chacun ne touche qu'à sa commande** | Jeton secret par commande, gardé par le téléphone. Modifier et annuler seulement le jour même. |
| **La liste des autres est repliée** | Elle n'est utile qu'à celui qui va au restaurant. Une ligne « N commandes aujourd'hui · Voir ». Dépliée d'office sur ordinateur (≥ 1024 px), et le choix de chacun est retenu. |
| **Rappel à 11h = une cloche** | L'interrupteur avec texte était « trop encombrant ». Seulement dans l'app installée (les notifications web l'exigent sur iPhone). Du lundi au vendredi. |
| **Ma commande = un bouton « Modifier »** | Deux gros boutons Changer / Annuler étaient « encombrants ». Annuler est rangé dans l'écran de modification. |
| **Impression sur une seule page A4, en couleur** | Demandé explicitement, « peu importe le nombre de commandes ». Doit rester lisible en noir et blanc. |
| **Chaque jour repart de zéro (heure de Dakar)** | Les anciennes commandes restent en base mais ne s'affichent plus. |

## Le style

- **Identité** : turquoise lagon (`--brand: #168d97`, bandeau `#13808a`), touches de **mangue** (`#ffb84d`) et de **corail**.
  Police unique **Plus Jakarta Sans** (graisses 500–700). Coins arrondis, ombres légères, beaucoup d'air.
- **Motif unique : l'assiette vue de dessus** (rond blanc, liseré clair, centre mangue). Logo, bandeau, icônes, états vides, animation « Baax na ! », en-tête de la fiche.
- **Pas de mode sombre**.
- **Interdits** (ce qui fait « fait par une IA », d'après le brief v2) : thème plaqué (ticket, bulles, ardoise, carnet), polices à la mode
  (Bricolage, Fraunces, Space Grotesk, monospace…), petits labels en CAPITALES espacées, fausses données décoratives (« N° 0713 »),
  pointillés, frises, textures, ombres décalées, verre flouté, dégradés décoratifs, plus de 3 couleurs par écran, emoji en plus de 👋.
- **Textes** : tutoiement, phrases courtes. Wolof validé : « Nanga def ? 👋 » (premier passage), « Baax na ! » (envoyé).
  Salutation « Salut <prénom> 👋 » quand le nom est connu.
- **Accessibilité** : cibles de 44 px minimum, contrastes AA, mouvement réduit respecté, lecteurs d'écran (libellés, régions live).
  Lighthouse mobile à garder : performance ≥ 95, accessibilité 100, bonnes pratiques 100.
- Les couleurs de survol ne s'appliquent qu'avec une souris (`@media (hover: hover)`).

## Les suggestions de plats

- Elles couvrent les orthographes courantes au bureau : `thieb`, `thiep`, `tieb`, `ceeb`, `ceebu jen`, `thiebou dieune`…,
  les protéines en wolof (`guinar` = poulet, `jen` = poisson, `yapp` = viande, `nak` = bœuf, `xar` = mouton) et les fautes de frappe.
- Ordre : le menu du jour (s'il est affiché), puis ce que les collègues ont déjà commandé aujourd'hui, puis le dictionnaire.
- Pas de correcteur automatique ni de soulignement rouge dans le champ (les plats wolof ne sont pas des fautes).
- Les suggestions n'apparaissent **que pendant la frappe**, pas quand on touche le champ pour corriger un mot.
- « À commander » regroupe un même plat écrit de façons différentes (`nomUsuel`), seulement quand c'est sûr.
  Une ligne inconnue reste telle quelle.

## Façon de travailler

- Le propriétaire valide **étape par étape**, sur captures, et veut des explications en français simple.
- Il donne son accord de mise en ligne à chaque fois. Sans cet accord, s'arrêter à la PR.
- Tester sur un vrai téléphone simulé au doigt : la seule régression vue en production (suggestions sur iPhone) venait d'une différence souris / doigt.
