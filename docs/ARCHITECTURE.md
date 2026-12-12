# Architecture

## Vue d'ensemble

```
Téléphone / ordinateur
  └─ page statique « / » (CDN Vercel)            app/page.tsx → components/accueil.tsx
       ├─ toutes les 5 s : GET /api/commandes     (ETag → 304 si rien n'a changé)
       ├─ envoyer / modifier / annuler            POST · PATCH · DELETE /api/commandes
       ├─ cloche : PUT / DELETE /api/rappels      (abonnement Web Push)
       └─ service worker public/sw.js             (hors ligne + notifications)

Vercel (fra1)
  ├─ fonctions /api/*                             lib/repo.ts, lib/menu.ts, lib/rappels.ts
  ├─ tâche planifiée 0 11 * * 1-5 → GET /api/rappels/envoyer (Bearer CRON_SECRET)
  └─ PostgreSQL (Neon)                            schéma db/schema.ts, appliqué tout seul
```

- **Next.js 15.5** App Router, **React 19**, **TypeScript strict**, **postgres.js**, **web-push 3.6**. Tests **Vitest**.
- Aucune librairie d'interface : tout le style est dans `app/globals.css` (variables CSS en tête de fichier).
- La police Plus Jakarta Sans est auto-hébergée au build (`next/font`), sans requête à Google.

## Les fichiers

| Fichier | Rôle |
| --- | --- |
| `app/page.tsx` | la page unique (statique) |
| `app/layout.tsx` | métadonnées, police, couleur du thème, enregistrement du service worker |
| `app/globals.css` | tout le style, y compris l'impression (`@media print`, `html.impression`) |
| `app/api/commandes/route.ts` | GET / POST / PATCH / DELETE des commandes du jour |
| `app/api/menu/route.ts` | GET / PUT du menu (masqué dans l'interface) |
| `app/api/rappels/route.ts` | PUT (s'abonner, mettre à jour) / DELETE (se désabonner) |
| `app/api/rappels/envoyer/route.ts` | appelé par la tâche planifiée : envoie les notifications |
| `app/icons/[variant]/route.tsx` | icônes PWA générées (192, 512, maskable, apple, badge) |
| `app/manifest.webmanifest/route.ts` | manifeste PWA |
| `app/opengraph-image.tsx` | image de partage (WhatsApp…) |
| `app/not-found.tsx`, `app/offline/page.tsx` | 404 et page hors ligne |
| `components/accueil.tsx` | bandeau, formulaire, « Baax na ! », « Ta commande », modification, dialogue d'annulation, messages |
| `components/champ-commande.tsx` | le champ commande et ses suggestions |
| `components/liste.tsx` | `useJour` (lecture en direct), la liste repliable, « À commander », « Par personne », la fiche imprimée |
| `components/impression.ts` | fait tenir la fiche sur une page A4 |
| `components/rappel.tsx` | la cloche (abonnement Web Push) |
| `components/menu-dialogue.tsx` | la fenêtre du menu (masquée) |
| `components/icones.tsx` | logo, assiette, animation « Baax na ! », icônes |
| `components/initiales.ts` | initiales pour les ronds de nom |
| `components/sw-register.tsx` | enregistre `public/sw.js` |
| `lib/commande.ts` | validation, nettoyage, dates de Dakar, lecture d'une ligne (quantité), regroupement par plat, texte à partager |
| `lib/plats.ts` | dictionnaire des plats, orthographes, suggestions, noms usuels |
| `lib/menu.ts` | périodes jour / semaine / mois, lecture et écriture des menus |
| `lib/repo.ts` | ajouter, lire, modifier, supprimer une commande |
| `lib/rappels.ts` | abonnements et liste des téléphones à rappeler |
| `lib/db.ts` | connexion PostgreSQL et application du schéma (`ready()`) |
| `db/schema.ts` | le schéma, idempotent |
| `scripts/migrate.mjs` | applique le schéma à la main |
| `public/sw.js` | service worker (cache `sama-agn-v7`, hors ligne, push) |
| `tests/*.test.ts` | 44 tests : commande, plats, menu, rappels |

## Base de données

Schéma dans `db/schema.ts`, appliqué automatiquement par `ready()` au premier appel (et par `npm run db:migrate`).
Toutes les instructions sont idempotentes (`create … if not exists`, `add column if not exists`).

| Table | Colonnes | Rôle |
| --- | --- | --- |
| `commandes` | `id`, `date`, `nom`, `commande`, `created_at`, `jeton` | une ligne par commande ; index `(date, created_at)` |
| `rappels` | `endpoint` (clé), `p256dh`, `auth`, `nom`, `commande_le`, `cree_le` | les téléphones qui ont activé la cloche |
| `menus` | `id`, `du`, `au`, `lieu`, `plats`, `cree_le` | un menu par période ; index `(du, au)` |

Les tables des versions d'avant (`week_menu`, `day_orders`, `closed_days`…) existent encore en production et **ne doivent pas être supprimées**.

## L'API

Toutes les réponses sont en JSON avec `Cache-Control: no-store`. Les messages d'erreur sont en français, prêts à afficher.

| Requête | Corps / paramètres | Réponse |
| --- | --- | --- |
| `GET /api/commandes` | en-tête `If-None-Match` | `{ date, commandes[], menu }` + `ETag`, ou `304` |
| `POST /api/commandes` | `{ nom, commande }` | `201` la commande + son `jeton` ; `200` si doublon (même nom et même texte en moins de 2 min) ; `422` avec `champ` si invalide |
| `PATCH /api/commandes?id=…` | en-tête `x-jeton`, `{ commande }` | la commande modifiée ; `403` si ce n'est pas la sienne ou pas celle du jour |
| `DELETE /api/commandes?id=…` | en-tête `x-jeton` | `{ ok, id }` ; `403` si ce n'est pas la sienne |
| `GET /api/menu?portee=jour\|semaine\|mois` | | `{ menu }` |
| `PUT /api/menu` | `{ portee, lieu, plats }` | `{ ok }` ; sans plats, le menu de la période est retiré |
| `PUT /api/rappels` | `{ abonnement, nom, commandeAujourdhui }` | `{ ok }` |
| `DELETE /api/rappels` | `{ endpoint }` | `{ ok }` |
| `GET /api/rappels/envoyer` | `Authorization: Bearer <CRON_SECRET>` | nombre envoyé / retiré ; `401` sans le secret |

Limites : nom 60 caractères (une ligne), commande 500 caractères (retours à la ligne gardés), menu 30 plats de 80 caractères.

## Le côté navigateur

Clés du `localStorage` :

| Clé | Contenu |
| --- | --- |
| `sama-agn:nom` | le nom de la personne |
| `sama-agn:brouillon` | la commande en cours d'écriture |
| `sama-agn:miennes` | `{ id: jeton }` des commandes envoyées depuis ce téléphone |
| `sama-agn:liste-ouverte` | si la liste des autres est dépliée |
| `sama-agn:historique` | ancien historique, vidé au chargement |

États de l'écran (`components/accueil.tsx`) :
- chargement : une carte vide qui « respire » garde la place (pas de saut de mise en page) ;
- nom inconnu : « Nanga def ? 👋 », champs nom + commande ;
- nom connu : « Salut <prénom> 👋 », « Ibrahima Fall · Pas toi ? », champ commande ;
- après envoi : « Baax na ! C'est envoyé. » avec l'animation de l'assiette ;
- en revenant plus tard : « Ta commande · Envoyée à HH:MM », la commande en bouton « Modifier » ;
- modification : « Modifier ta commande », Enregistrer, Retour, Annuler ma commande (avec dialogue de confirmation).

## Les suggestions (`lib/plats.ts`)

- `PLATS` : environ 55 plats et boissons `{ nom, variantes[], avec? }`. `avec` donne les versions par protéine
  (poulet, poisson, viande, bœuf, agneau, mouton), par exemple Thiéboudienne → « Thiéboudienne poulet », « Thiébou yapp ».
- `GARNITURES` : les mots wolof des protéines (`guinar`, `jen`, `yapp`, `nak`, `xar`…), tous essayés.
- `son(s)` : forme « phonétique » pour comparer : minuscules, sans accents, sans `h`, `ou` → `u`, `y` → `i`, lettres doublées réduites.
- `suggerer(saisie, duJour, max, menu)` : note chaque entrée (début de mot, mot entier, fautes tolérées par distance de Levenshtein :
  1 faute dès 5 lettres, 2 dès 7). Bonus : menu +8, déjà commandé aujourd'hui +4 (+ popularité), mot exact +5.
- `nomUsuel(ligne)` : le nom canonique, seulement si la correspondance est sûre (sert au regroupement de « À commander »).
- `separerQuantite(ligne)` : garde le préfixe de quantité (« 2 ») quand on choisit une suggestion.

Le champ (`components/champ-commande.tsx`) suggère pour **la ligne où se trouve le curseur**, seulement pendant la frappe.
Toucher une suggestion remplace la ligne. Clavier : flèche bas pour entrer dans la liste, Entrée pour choisir, Échap pour fermer,
Ctrl+Entrée pour envoyer. Le `pointerdown` est annulé (le clavier du téléphone reste ouvert) et le choix se fait au `click`.
Quand le champ perd le focus, la liste attend 250 ms avant de se cacher, sinon le toucher sur iPhone était perdu.

## Le regroupement (`lib/commande.ts`)

`lireLigne` lit la quantité (« 2 thieb », « thieb x2 », « thieb ×2 ») et le nom usuel. `parPlat` regroupe les commandes du jour par plat
(quantité totale et personnes). `resumer` (« À commander ») et la fiche imprimée s'appuient dessus, triés par quantité décroissante.

## La fiche imprimée

- Composant `Fiche` dans `components/liste.tsx`, caché à l'écran (`.fiche { display: none }`), affiché seulement à l'impression.
- `components/impression.ts` : sur `beforeprint`, ajoute la classe `impression` à `<html>`, mesure la fiche et cherche le nombre
  de colonnes (1 à 4) et l'échelle (`zoom`, jusqu'à ×1,25 un jour calme) qui gardent le texte le plus grand possible sur
  273 mm de haut (A4 moins les marges de 12 mm). Variables CSS : `--feuille-colonnes`, `--feuille-largeur`, `--feuille-echelle`.
- `print-color-adjust: exact` : les couleurs s'impriment même sans l'option « graphiques d'arrière-plan ».
- Sur l'écran : bouton « Imprimer » dans la liste dépliée ; Ctrl+P marche aussi.

## Le rappel à 11h

1. La cloche (`components/rappel.tsx`) n'apparaît que si l'app est installée et que le navigateur gère les notifications push.
2. Un toucher demande la permission, s'abonne avec la clé publique `NEXT_PUBLIC_VAPID_CLE` et envoie l'abonnement (`PUT /api/rappels`)
   avec le nom et « a déjà commandé aujourd'hui ». Ces deux infos sont remises à jour quand elles changent.
3. Vercel appelle `/api/rappels/envoyer` du lundi au vendredi à 11h (UTC = heure de Dakar), entre 11h00 et 11h59 sur l'offre Hobby.
4. `aRappeler(jour)` choisit les téléphones qui n'ont pas commandé aujourd'hui, ni depuis ce téléphone, ni sous leur nom.
5. Message « Tu n'as pas encore commandé. » (durée de vie 1 h). Toucher la notification ouvre l'app.
   Les abonnements morts (404 / 410) sont supprimés.

## Sécurité

- Le jeton d'une commande n'est jamais renvoyé dans la liste ; seul le téléphone qui a envoyé la commande le connaît.
- Le serveur nettoie et limite tout ce qu'il reçoit ; la date vient toujours du serveur.
- En-têtes : `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy` (`next.config.ts`).
- `/api/rappels/envoyer` exige `CRON_SECRET`.
- Les fichiers `.env*` ne sont jamais envoyés à Vercel (`.vercelignore`), ni versionnés (`.gitignore`), sauf `.env.example`.
- Le menu peut être modifié par n'importe qui (comme la liste) : à revoir si le menu est réaffiché.
