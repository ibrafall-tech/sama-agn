# Sama Agn

*« Mon déjeuner », en wolof.*

Sama Agn, c'est le déjeuner du bureau, sans papier ni liste à faire tourner.

Chaque jour de la semaine, il y a **un plat sénégalais** et **un plat européen**. Chacun choisit l'un des deux, l'organisateur récupère **une seule commande** pour le restaurant.

**Aucun code, aucun mot de passe, aucun lien** pour les collègues : c'est pensé pour des personnes qui ne sont pas à l'aise avec l'informatique.

## Comment ça se passe

### Pour un collègue

- **La première fois**, il ouvre l'application et écrit son **prénom et son nom**. C'est tout : son téléphone s'en souvient.
- **Les autres jours**, il ouvre l'application, **touche son plat** (sénégalais ou européen), puis **Valider**, **avant 12h**. À midi, les commandes se ferment toutes seules.

Il peut changer d'avis tant que les commandes sont ouvertes, ou toucher « Je ne mange pas aujourd'hui ».

### Pour l'organisateur

C'est la seule personne qui a un code. Il l'entre une fois sur son téléphone.

1. **Menu de la semaine** : pour chaque jour du lundi au vendredi, il écrit le plat sénégalais et le plat européen. Le menu revient tout seul chaque semaine ; il le modifie quand il veut.
2. **Aujourd'hui** : il voit les commandes arriver en direct, avec les quantités **pour le restaurant** et la liste **par personne** (avec une case « servi » au moment de distribuer).
3. À 12h les commandes se ferment toutes seules (il peut aussi les fermer plus tôt). Il touche **Imprimer** : la feuille du jour (quantités pour le restaurant, liste par personne avec une case à cocher) part à l'impression. Sur les téléphones qui ne savent pas imprimer une page depuis une app installée, la même feuille s'ouvre en PDF, prête à imprimer.

Il peut aussi ajouter la commande de quelqu'un qui lui a répondu de vive voix, ou corriger une commande même après midi.

## Pensé pour le téléphone

- **Une seule chose à faire par écran**, de grands boutons (44 px minimum) et des textes courts.
- **Installable** sur l'écran d'accueil : un bouton « Installer » sur Android ; sur iPhone, un guide « Partager → Sur l'écran d'accueil ».
- **Aucun zoom involontaire** sur iPhone. Le clavier ne cache jamais le champ en cours.
- Pensé de 320 px (iPhone SE) aux grands écrans, avec les encoches et la barre d'accueil des iPhone prises en compte.

**Identité visuelle « Lagon »**, un seul thème clair : bleu lagon pour les actions, corail pour ce qu'on a choisi, mangue pour les touches de couleur, textes gris ardoise plutôt que noirs.

## Sécurité

- **Pas de code pour les collègues**, volontairement : l'application est faite pour un bureau, chacun donne seulement son nom. Seul l'**organisateur** a un code, pour le menu, les commandes et la feuille à imprimer.
- **Seuls les plats du menu du jour sont acceptés** par le serveur. Personne ne peut modifier la commande d'un autre, et rien ne change après la fermeture, sauf par l'organisateur.
- Session dans un cookie `httpOnly` signé en **HMAC-SHA256**, comparaison du code organisateur en temps constant, en-têtes de sécurité (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).

## Technique

| | |
| --- | --- |
| **Interface et serveur** | Next.js 15 (App Router, route handlers), React 19, TypeScript strict |
| **Base de données** | PostgreSQL via `postgres.js`. Les tables sont créées automatiquement au premier appel. |
| **Validation** | Zod sur chaque requête |
| **PDF** | Feuille du jour générée côté serveur avec pdf-lib |
| **PWA** | Manifeste, icônes générées en code, service worker (pages disponibles hors ligne, données toujours en direct) |
| **Tests** | Vitest : jours de la semaine, heure limite, comptes pour le restaurant, sessions, dates, validations |

## Lancer le projet en local

Prérequis : Node.js 20 ou plus récent, et Docker pour la base de données.

```bash
npm install
cp .env.example .env.local      # puis choisissez le code organisateur
npm run db:up                   # PostgreSQL dans Docker (port 5433)
npm run dev                     # http://localhost:3000
```

Ouvrez ensuite `/organisateur`, entrez le code, et remplissez le menu de la semaine.

### Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | Adresse de la base PostgreSQL |
| `ADMIN_CODE` | Code de l'organisateur |
| `SESSION_SECRET` | Au moins 32 caractères aléatoires, pour signer les sessions |
| `HEURE_LIMITE` | Facultatif : heure limite pour choisir, `12:00` par défaut (heure de Dakar) |

Pour générer un `SESSION_SECRET` :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Changer `SESSION_SECRET` oublie tous les téléphones : chacun devra réécrire son nom.

### Commandes utiles

| Commande | Effet |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm test` | Tests unitaires |
| `npm run typecheck` | Vérification TypeScript |
| `npm run build` | Version de production |

## Organisation du code

```
app/page.tsx           l'app des collègues : le nom la première fois, puis le plat du jour
app/organisateur/      entrée de l'organisateur
app/gestion/           organisateur : commandes du jour, menu de la semaine, feuille à imprimer
app/api/               me, today (menu du jour, ma commande), gestion (organisateur)
components/            écrans et composants de l'interface
lib/                   logique métier : jours, heure limite, comptes, sessions, accès à la base
db/schema.ts           schéma SQL
public/sw.js           service worker (mode hors ligne)
tests/                 tests Vitest
```

---

Réalisé par [Ibrahima Fall](https://github.com/ibrafall-tech).
