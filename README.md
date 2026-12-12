# Sama Agn

**Le déjeuner du bureau, sur une seule page.** Chacun écrit son nom et ce qu'il veut manger.
La personne qui va au restaurant voit tout, en direct, et imprime une fiche d'une page.

« Sama agn » veut dire « mon déjeuner » en wolof. L'app sert un bureau à Dakar.

**En ligne : https://sama-agn.vercel.app**

![Les écrans](design/epure/planche.png)

Pas de compte, pas de mot de passe, pas de code, pas de prix.

> **Tu reprends le projet ?** Lis dans cet ordre :
> 1. ce README ;
> 2. [`CLAUDE.md`](CLAUDE.md) : les règles à respecter (aussi pour un assistant IA) ;
> 3. [`docs/HISTORIQUE.md`](docs/HISTORIQUE.md) : toute l'histoire du projet et des demandes, étape par étape ;
> 4. [`docs/DECISIONS.md`](docs/DECISIONS.md) : pourquoi l'app est comme elle est, et ce qu'il ne faut pas refaire ;
> 5. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) : comment le code est fait ;
> 6. [`docs/EXPLOITATION.md`](docs/EXPLOITATION.md) : lancer, tester, mettre en ligne, dépanner ;
> 7. [`docs/A-FAIRE.md`](docs/A-FAIRE.md) : ce qui reste, les idées, les points ouverts.
>
> **Tu présentes l'app ?** Tout est dans [`presentation/`](presentation/) : le script à dire ([`SCRIPT.md`](presentation/SCRIPT.md)) et une trentaine de captures.
> Et une vidéo de 1 min 50, au format téléphone, qui montre tout : [`video/`](video/LISEZMOI.md).

---

## Comment ça marche (pour les collègues)

1. Ouvre le lien (ou l'icône sur l'écran d'accueil du téléphone).
2. La première fois, écris **ton nom**. Le téléphone s'en souvient.
3. Écris **ta commande**. Des suggestions apparaissent pendant que tu tapes
   (« thiep » → Thiéboudienne, « yasa gui » → Yassa poulet, fautes comprises). Touche-en une pour la remplir.
   Plusieurs lignes possibles, avec des quantités (« 2 Bissap »).
4. **Envoyer** → « Baax na ! C'est envoyé. »
5. Ta commande reste affichée en une ligne. **Touche-la pour la modifier**, ou pour l'annuler.
6. En dessous, une ligne : « 7 commandes aujourd'hui · **Voir** ». Elle déplie :
   - **À commander** : chaque plat avec sa quantité, à lire au restaurant ;
   - **Par personne** : qui a commandé quoi, et à quelle heure ;
   - **Imprimer** (la fiche d'une page) et **Partager** (WhatsApp, SMS…).
7. La **cloche** en haut à droite (app installée seulement) : un rappel à 11h, du lundi au vendredi,
   si tu n'as pas encore commandé.

Bon à savoir :
- La liste se met à jour toute seule toutes les 5 secondes.
- Chaque jour repart de zéro, à l'heure de Dakar. Les anciennes commandes restent en base.
- On ne peut modifier ou annuler **que sa propre commande**, depuis le téléphone qui l'a envoyée, et seulement le jour même.
- Installer l'app : « Ajouter à l'écran d'accueil » dans le menu du navigateur (Safari : bouton Partager).

## La fiche imprimée

Toujours **une seule page A4**, en couleur (lisible aussi en noir et blanc), de 1 à plus de 160 commandes :
1. **Au restaurant** : chaque plat et sa quantité, le plus demandé en avant, le total ;
2. **À la livraison** : une carte par plat, les noms avec une case à cocher quand le plat est remis.

![Fiches](design/fiche/planche-fiche.png)

---

## Lancer le projet

Il faut **Node.js 20+** et **PostgreSQL** (Docker suffit).

```bash
npm install
cp .env.example .env.local      # puis ajuster DATABASE_URL
npm run db:up                   # PostgreSQL dans Docker (port 5433 par défaut)
npm run dev                     # http://localhost:3000
```

Les tables se créent toutes seules au premier appel (`npm run db:migrate` le fait à la main).

| Commande | Rôle |
| --- | --- |
| `npm run dev` | serveur de développement |
| `npm test` | tests Vitest (44 tests) |
| `npm run typecheck` | vérification TypeScript |
| `npm run build` | build de production (la page `/` doit rester statique `○`) |
| `npm run db:up` | base PostgreSQL dans Docker |
| `npm run db:migrate` | appliquer le schéma à la main |

Variables d'environnement (voir [`.env.example`](.env.example)) :

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | connexion PostgreSQL (obligatoire) |
| `NEXT_PUBLIC_VAPID_CLE` | clé publique des notifications (rappel à 11h) |
| `VAPID_CLE_PRIVEE` | clé privée des notifications |
| `CRON_SECRET` | secret que Vercel envoie à `/api/rappels/envoyer` |

Sans les trois dernières, tout marche sauf la cloche du rappel.

Mise en ligne : `npx vercel deploy --prod --yes` depuis `main` (détails et précautions dans
[`docs/EXPLOITATION.md`](docs/EXPLOITATION.md)).

## Technique, en bref

- **Next.js 15** (App Router), **React 19**, **TypeScript strict**, **PostgreSQL** via `postgres.js`, **web-push**.
  Aucune librairie d'interface, pas de Tailwind, pas de librairie d'animation : du CSS à la main.
- La page est **statique** (servie par le CDN). Les données arrivent par l'API, toutes les 5 s, avec ETag (`304` si rien n'a changé).
- **PWA** installable, qui s'ouvre aussi sans réseau.
- Hébergement **Vercel** (région `fra1`, Francfort, la plus proche de Dakar), base PostgreSQL (Neon).

```
app/page.tsx                    la page unique
app/api/commandes               lire, envoyer, modifier, annuler
app/api/menu                    le menu (prêt mais masqué)
app/api/rappels                 s'abonner / se désabonner au rappel
app/api/rappels/envoyer         envoyé par la tâche planifiée Vercel à 11h
components/accueil.tsx          bandeau, formulaire, « Baax na ! », ma commande
components/champ-commande.tsx   le champ commande et ses suggestions
components/liste.tsx            la liste du jour et la fiche imprimée
components/impression.ts        fait tenir la fiche sur une page A4
components/rappel.tsx           la cloche
lib/plats.ts                    le dictionnaire des plats et toutes leurs orthographes
lib/commande.ts                 validation, nettoyage, dates de Dakar, regroupement par plat
lib/repo.ts, lib/db.ts          base de données
db/schema.ts                    le schéma (appliqué tout seul)
tests/                          tests Vitest
design/                         captures avant/après de chaque étape (non envoyées sur Vercel)
presentation/                   script de présentation et captures (non envoyés sur Vercel)
video/                          la vidéo de l'app et de quoi la refaire (non envoyée sur Vercel)
docs/                           toute la documentation du projet
```

Le détail est dans [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
