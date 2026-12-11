# Sama Agn

Le déjeuner du bureau, sans prise de tête : chacun écrit son nom et sa commande,
le chef les voit arriver en direct sur son téléphone.

Pas de compte, pas de mot de passe, pas de code, pas de prix, pas de menu imposé.

---

## Pour un collègue

1. Ouvre le lien de l'app (le chef te l'envoie une fois).
2. Écris **ton nom** et **ta commande**. Tu peux écrire sur plusieurs lignes.
3. Appuie sur **Envoyer**. L'écran dit « C'est parti ! » : c'est fait.

Bon à savoir :

- Le téléphone **se souvient de ton nom** : demain, tu n'as plus qu'à écrire ta commande.
- Tes **3 dernières commandes** s'affichent en boutons : un appui et c'est rempli.
- En haut, un petit bandeau vert te rappelle si tu as **déjà commandé aujourd'hui**.
- Si l'app se ferme pendant que tu écris, ton texte est gardé.
- Astuce : ajoute l'app à l'écran d'accueil (menu du navigateur → « Ajouter à l'écran
  d'accueil »). Elle s'ouvre alors comme une vraie application.

## Pour le chef

Ton écran est à l'adresse **`https://<le-site>/chef`**.

1. La première fois, écris le **mot du chef** (la valeur de `CHEF_CLE`), puis **Entrer**.
   Majuscules ou minuscules : peu importe.
2. Ensuite, ce téléphone s'en souvient : `/chef` ouvre directement tes commandes.
3. Astuce : depuis ton écran, « Ajouter à l'écran d'accueil » crée une icône **Chef**
   qui ouvre directement tes commandes (et non la page des collègues).

L'adresse complète `/chef/<mot>` marche aussi (pratique en favori). Un mauvais mot
affiche « Ce n'est pas le bon mot ». Si le mot change, l'écran le dit et redemande le nouveau.

- Tu vois les commandes du jour (heure de Dakar), de la plus ancienne à la plus récente :
  le nom, l'heure et la commande. Le total est en haut, avec la date.
- L'écran se met à jour **tout seul toutes les 5 secondes**. Une nouvelle commande
  s'affiche avec un badge « Nouveau ». Si l'onglet est en arrière-plan, son titre
  affiche le nombre de nouvelles commandes.
- **À commander** : en bas, les plats identiques sont additionnés
  (« 2 thieb » ou « thieb x2 » comptent pour deux). C'est ce qu'il faut dire au restaurant.
- **×** supprime une commande en erreur (l'app demande de confirmer).
- **Imprimer** sort une feuille propre, noir sur blanc, avec le résumé.
- **Partager** envoie la liste en texte (WhatsApp, SMS…) ou la copie.
- **Lien des collègues** copie l'adresse à envoyer aux collègues.
- Chaque jour repart de zéro tout seul. Les anciennes commandes restent en base.

---

## Lancer le projet

Il faut **Node.js 20+** et **PostgreSQL** (Docker suffit).

```bash
npm install
cp .env.example .env.local   # puis choisir une vraie CHEF_CLE
npm run db:up                # PostgreSQL dans Docker, port 5433
npm run dev                  # http://localhost:3000
```

Les tables se créent toutes seules au premier appel (`npm run db:migrate` le fait à la main si besoin).

| Commande | Rôle |
| --- | --- |
| `npm run dev` | serveur de développement |
| `npm test` | tests (Vitest) |
| `npm run typecheck` | vérification TypeScript |
| `npm run build` | build de production |

### Variables d'environnement

| Nom | Rôle |
| --- | --- |
| `DATABASE_URL` | connexion PostgreSQL |
| `CHEF_CLE` | mot du chef, **au moins 8 caractères**, facile à retenir mais pas évident (ex. `baobab-77`). Majuscules ignorées. |

Générer une clé : `node -e "console.log(require('crypto').randomBytes(12).toString('base64url'))"`

### Mise en ligne (Vercel)

Déployé sur Vercel, région `fra1`. Dans les réglages du projet Vercel, définir
`DATABASE_URL` et `CHEF_CLE`, puis déployer. Les anciennes variables
(`ADMIN_CODE`, `SESSION_SECRET`, `HEURE_LIMITE`, `OFFICE_CODE`) ne servent plus : on peut les supprimer.

### Comment c'est fait

- **Next.js 15** (App Router), **React 19**, **TypeScript strict**, **PostgreSQL** avec `postgres.js`.
- Une seule table : `commandes (id, date, nom, commande, created_at)` + un index sur `(date, created_at)`.
  Les tables des anciennes versions ne sont pas touchées (aucune perte de données).
- Le serveur nettoie tout : nom sur une ligne (60 caractères max), commande de 500 caractères max
  (retours à la ligne gardés). La date est calculée côté serveur, à l'heure de Dakar.
- Le même nom avec la même commande dans les 2 minutes n'est enregistré qu'une fois
  (double appui, réseau lent).
- API :
  - `POST /api/commandes` `{ nom, commande }` → enregistre
  - `GET /api/chef` (en-tête `x-chef`) → commandes du jour (réponse `304` si rien n'a changé)
  - `DELETE /api/chef?id=…` (en-tête `x-chef`) → supprime une commande
- Le mot du chef est vérifié à chaque appel, en temps constant ; un mauvais mot coûte une demi-seconde (deviner devient très lent). La page du chef n'est
  jamais mise en cache, jamais indexée, et son adresse n'est jamais transmise aux autres sites.
- L'app s'installe sur le téléphone (PWA) ; sans réseau, elle s'ouvre quand même et le dit clairement.

```
app/page.tsx              écran des collègues
app/chef/page.tsx         entrée du chef (mot à taper une fois)
app/chef/[cle]/page.tsx   écran du chef
app/api/commandes         enregistrer une commande
app/api/chef              lire / supprimer (chef)
components/               les écrans (accueil, chef, icônes)
lib/commande.ts           validation, nettoyage, dates, résumé
lib/chef.ts               vérification de la clé
lib/repo.ts, lib/db.ts    base de données
tests/                    tests Vitest
```
