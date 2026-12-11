# Sama Agn

Le déjeuner du bureau, sur **une seule page** : chacun écrit son nom et sa commande,
et tout le monde voit la liste du jour, en direct.

Pas de compte, pas de mot de passe, pas de code, pas de prix, pas de menu imposé.

**Le lien : https://sama-agn.vercel.app**

---

## Comment ça marche

1. Ouvre le lien.
2. Écris **ton nom** et **ta commande** (plusieurs lignes possibles).
3. Appuie sur **Envoyer** : « C'est parti ! Ta commande est envoyée. »
4. Juste en dessous, **la liste du jour** : qui a commandé quoi, et à quelle heure.
   Elle se met à jour toute seule toutes les 5 secondes.

Bon à savoir :

- Le téléphone **se souvient de ton nom** : demain, tu n'as plus qu'à écrire ta commande.
- Tes **3 dernières commandes** s'affichent en boutons : un appui et c'est rempli.
- Ta commande porte le badge **Toi**. Le **×** permet de la supprimer (avec confirmation).
  Chacun ne peut supprimer que la sienne, depuis le téléphone qui l'a envoyée.
- **À commander** additionne les plats identiques (« 2 thieb » ou « thieb x2 » comptent
  pour deux) : c'est ce qu'il faut dire au restaurant.
- **Imprimer** sort une feuille propre ; **Partager** envoie la liste par WhatsApp, SMS…
- Chaque jour repart de zéro tout seul (heure de Dakar). Les anciennes commandes restent en base.
- Astuce : « Ajouter à l'écran d'accueil » dans le menu du navigateur, et l'app s'ouvre
  comme une vraie application.

---

## Lancer le projet

Il faut **Node.js 20+** et **PostgreSQL** (Docker suffit).

```bash
npm install
cp .env.example .env.local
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

Une seule variable d'environnement : **`DATABASE_URL`** (connexion PostgreSQL).

### Mise en ligne (Vercel)

Projet Vercel `sama-agn`, région `fra1`. `DATABASE_URL` est réglée dans les réglages du projet.
Déployer : `npx vercel deploy --prod`. Les anciennes variables (`CHEF_CLE`, `ADMIN_CODE`,
`SESSION_SECRET`) ne servent plus.

### Comment c'est fait

- **Next.js 15** (App Router), **React 19**, **TypeScript strict**, **PostgreSQL** avec `postgres.js`.
- La page est statique (servie directement par le CDN) ; la liste arrive par l'API.
- Une seule table : `commandes (id, date, nom, commande, created_at, jeton)` + un index sur
  `(date, created_at)`. `jeton` est un secret rendu au téléphone qui a envoyé la commande :
  lui seul peut la supprimer. Il ne sort jamais dans la liste.
  Les tables des anciennes versions ne sont pas touchées (aucune perte de données).
- Le serveur nettoie tout : nom sur une ligne (60 caractères max), commande de 500 caractères
  max (retours à la ligne gardés). La date est calculée côté serveur, à l'heure de Dakar.
- Le même nom avec la même commande dans les 2 minutes n'est enregistré qu'une fois
  (double appui, réseau lent).
- API :
  - `GET /api/commandes` → commandes du jour (`304` si rien n'a changé)
  - `POST /api/commandes` `{ nom, commande }` → enregistre, renvoie la commande et son `jeton`
  - `DELETE /api/commandes?id=…` (en-tête `x-jeton`) → supprime sa propre commande
- Les anciens liens `/chef/...` renvoient vers la page unique.
- L'app s'installe sur le téléphone (PWA) ; sans réseau, elle s'ouvre quand même et le dit clairement.

```
app/page.tsx              la page unique
app/api/commandes         lire, envoyer, supprimer
components/accueil.tsx    le formulaire
components/liste.tsx      la liste du jour, en direct
lib/commande.ts           validation, nettoyage, dates, résumé
lib/repo.ts, lib/db.ts    base de données
tests/                    tests Vitest
```
