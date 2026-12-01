# Sama Agn

*« Mon déjeuner », en wolof.*

Sama Agn organise les repas commandés ensemble au bureau, sans papier ni liste à faire tourner.

L'organisateur crée le repas et envoie **un lien et un code à 4 chiffres** sur WhatsApp. Chacun touche le lien, choisit son plat, et c'est fini. L'organisateur récupère **une seule commande groupée** pour le restaurant.

Ni compte, ni mot de passe, ni application à télécharger : c'est pensé pour des personnes qui ne sont pas à l'aise avec l'informatique.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/02-code.jpg" width="230" alt="Écran du code : quatre grandes cases pour les quatre chiffres reçus sur WhatsApp"><br><sub><b>Le code</b> reçu avec le lien</sub></td>
    <td align="center"><img src="docs/screenshots/03-choix.jpg" width="230" alt="Choix des plats : on touche un plat, puis Valider ma commande"><br><sub><b>On touche</b> son plat, on valide</sub></td>
    <td align="center"><img src="docs/screenshots/08-commande-groupee.jpg" width="230" alt="Commande groupée pour le restaurant avec les quantités"><br><sub><b>Une seule commande</b> pour le restaurant</sub></td>
  </tr>
</table>

## Comment ça se passe

### Pour un collègue : 4 gestes, la première fois

1. Il touche le lien reçu sur WhatsApp.
2. Il écrit son **prénom et son nom**. Une seule fois : son téléphone s'en souviendra pour tous les repas suivants.
3. Il tape le **code à 4 chiffres** du message, dans quatre grandes cases. La suite s'ouvre toute seule.
4. Il **touche son plat**, puis **Valider**. Il peut changer d'avis tant que les commandes sont ouvertes.

Les fois suivantes, il n'a plus qu'à taper le code et choisir.

### Pour l'organisateur : une seule personne

1. Il entre son **code organisateur** une fois sur son téléphone.
2. **Nouveau repas** : la date en un geste (aujourd'hui, demain…), le restaurant, et le menu. Il **écrit chaque plat** puis touche « Ajouter », ou reprend en un geste un plat déjà servi ou tout le dernier menu. Rien à copier ni à coller.
3. **Envoyer l'invitation** : le message WhatsApp contient déjà le lien et le code.
4. Il voit les commandes arriver en direct. Ensuite, il **ferme les commandes** et **envoie la commande groupée au restaurant**.
5. Pour la distribution, la vue **Par personne** liste ce que chacun a choisi, avec une case « servi ». Il peut aussi **imprimer** ou **exporter vers Excel**.

Il peut ajouter la commande de quelqu'un qui lui a répondu de vive voix, corriger une commande même après la fermeture, ou changer le code si le message a trop circulé.

<details>
<summary><b>Toutes les captures d'écran</b></summary>
<br>

| Prénom et nom | Code | Choix |
| :---: | :---: | :---: |
| <img src="docs/screenshots/01-nom.jpg" width="220" alt="Première visite : le prénom et le nom, une seule fois"> | <img src="docs/screenshots/02-code.jpg" width="220" alt="Le code à 4 chiffres dans quatre grandes cases"> | <img src="docs/screenshots/03-choix.jpg" width="220" alt="Choix des plats avec le bouton Valider ma commande"> |
| **Confirmation** | **Vos repas (organisateur)** | **Le repas : invitation et suivi** |
| <img src="docs/screenshots/04-confirmation.jpg" width="220" alt="Confirmation : c'est noté, avec la commande"> | <img src="docs/screenshots/05-vos-repas.jpg" width="220" alt="Liste des repas de l'organisateur avec le nombre de personnes qui ont commandé"> | <img src="docs/screenshots/06-repas.jpg" width="220" alt="Invitation avec le lien et le code, nombre de personnes et de plats"> |
| **Par personne (distribution)** | **Commande groupée** | **Nouveau repas** |
| <img src="docs/screenshots/07-par-personne.jpg" width="220" alt="Liste par personne avec cases à cocher au moment de servir"> | <img src="docs/screenshots/08-commande-groupee.jpg" width="220" alt="Commande groupée pour le restaurant après fermeture"> | <img src="docs/screenshots/09-nouveau-repas.jpg" width="220" alt="Création d'un repas : on écrit chaque plat, plats déjà servis en un geste"> |
| **Espace organisateur** | | |
| <img src="docs/screenshots/10-organisateur.jpg" width="220" alt="Connexion de l'organisateur avec son code"> | | |

</details>

## Pensé pour le téléphone

- **Une seule chose à faire par écran**, de grands boutons (44 px minimum) et des textes courts.
- **Installable** sur l'écran d'accueil : un bouton « Installer » sur Android ; sur iPhone, un guide « Partager → Sur l'écran d'accueil ». Une fois installée, l'app liste ses repas en cours.
- **Aperçu soigné dans WhatsApp** : le lien affiche le nom du repas et le restaurant.
- **Aucun zoom involontaire** sur iPhone. Le clavier ne cache jamais le champ en cours.
- **Testé de 320 px (iPhone SE) aux grands écrans**, avec les encoches et la barre d'accueil des iPhone prises en compte.

**Identité visuelle « Lagon »**, un seul thème clair :
- bleu lagon pour les actions ;
- corail pour ce qu'on a choisi ;
- mangue pour l'avatar ;
- textes gris ardoise plutôt que noirs.

## Sécurité

- **Lien impossible à deviner** (8 caractères aléatoires) **et code à 4 chiffres**. Le menu n'apparaît qu'après le bon code, et le code n'est jamais envoyé au téléphone des collègues.
- Après **20 codes faux en 15 minutes**, le repas refuse les nouveaux essais un moment. L'organisateur peut changer le code à tout moment.
- **Seuls les plats du menu sont acceptés** par le serveur. Personne ne peut modifier la commande d'un autre, et rien ne change après la fermeture, sauf par l'organisateur.
- Session dans un cookie `httpOnly` signé en **HMAC-SHA256**, comparaisons de codes en temps constant, en-têtes de sécurité (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).

## Technique

| | |
| --- | --- |
| **Interface et serveur** | Next.js 15 (App Router, route handlers), React 19, TypeScript strict |
| **Base de données** | PostgreSQL via `postgres.js`. Les tables sont créées automatiquement au premier appel. |
| **Validation** | Zod sur chaque requête |
| **PWA** | Manifeste, icônes générées en code, service worker (pages disponibles hors ligne, données toujours en direct) |
| **Tests** | Vitest : saisie des plats, regroupement des commandes, textes WhatsApp, export Excel, sessions, code, dates, validations |

## Lancer le projet en local

Prérequis : Node.js 20 ou plus récent, et Docker pour la base de données.

```bash
npm install
cp .env.example .env.local      # puis choisissez le code organisateur
npm run db:up                   # PostgreSQL dans Docker (port 5433)
npm run dev                     # http://localhost:3000
```

Ouvrez ensuite `/organisateur`, entrez le code, et créez un premier repas.

### Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | Adresse de la base PostgreSQL |
| `ADMIN_CODE` | Code de l'organisateur, la seule personne qui crée les repas |
| `SESSION_SECRET` | Au moins 32 caractères aléatoires, pour signer les sessions |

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
app/r/[slug]/          page d'un repas pour les collègues (nom, code, choix)
app/page.tsx           accueil de l'app installée : mes repas
app/organisateur/      entrée de l'organisateur
app/gestion/           repas de l'organisateur : liste, création, suivi, modification
app/api/               me, r/[slug] (repas, code, commande), meals (organisateur), history
components/            écrans et composants de l'interface
lib/                   logique métier : menus, textes WhatsApp, export, sessions, accès à la base
db/schema.ts           schéma SQL
public/sw.js           service worker (mode hors ligne)
tests/                 tests Vitest
docs/screenshots/      captures d'écran du README
```

---

Réalisé par [Ibrahima Fall](https://github.com/ibrafall-tech).
