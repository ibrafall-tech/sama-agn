# Sama Agn — consignes pour reprendre le projet

Ce fichier est lu automatiquement par Claude Code. Il vaut aussi pour toute personne qui reprend le projet.
Contexte complet : [`docs/HISTORIQUE.md`](docs/HISTORIQUE.md) (toute l'histoire) et [`docs/DECISIONS.md`](docs/DECISIONS.md) (le pourquoi).

## Le projet en une phrase

L'app de commande du déjeuner d'un bureau à Dakar : une seule page, on écrit son nom et sa commande,
tout le monde voit la liste du jour, et celui qui va au restaurant imprime une fiche d'une page.
Production : https://sama-agn.vercel.app — dépôt GitHub `ibrafall-tech/sama-agn` (public).

## Règles absolues (demandées par le propriétaire)

1. **Ne jamais écrire dans la base de production.** Elle contient les vraies commandes des collègues.
   Pour tester avec des données, utiliser la base locale Docker. Sur le site en ligne : lecture seulement
   (GET), aucune commande ni aucun menu de test.
2. **Ne pas fusionner (merge) ni mettre en production sans l'accord explicite du propriétaire.**
   Il donne son accord demande par demande (« mettez en ligne », « faites et mettez en ligne »).
   Un accord vaut pour la demande en cours, pas pour la suivante.
3. **Pas de Tailwind, pas de librairie d'interface, pas de librairie d'animation.** CSS à la main dans `app/globals.css`.
4. **Pas de mode sombre.** L'app reste claire quel que soit le réglage du téléphone.
5. **Simple avant tout.** Montrer seulement ce dont l'utilisateur a besoin, rien d'encombrant.
   Le propriétaire a demandé plusieurs fois d'enlever ce qui n'est pas indispensable
   (historique, « commander pour quelqu'un d'autre », gros bloc du rappel, boutons Changer/Annuler, texte qui défile).
6. **Rien qui ait l'air « fait par une IA »** : pas de thème plaqué (ticket, ardoise…), pas de police à la mode,
   pas de petits labels en CAPITALES espacées, pas de faux numéros, pas de pointillés ni de frises,
   pas de dégradés décoratifs, pas d'ombres décalées, pas d'emoji en plus de 👋. Voir `docs/briefs/brief-design-v2.md`.
7. **Textes courts, tutoiement.** Le wolof seulement là où c'est court et clair, validé par le propriétaire :
   « Nanga def ? 👋 » (nom inconnu), « Baax na ! » (commande envoyée). Jamais un bouton seulement en wolof.
8. **Le dépôt est public** : jamais de secret, de clé ou d'adresse e-mail dans le code, les commits ou les PR.

## Façon de travailler attendue

- Le propriétaire écrit en français, souvent par dictée vocale : comprendre l'intention, pas la lettre.
  Il veut un résultat « pro, irréprochable, qui ne sera pas critiqué », et des réponses en français simple.
- Une branche par demande, depuis `main`, puis une PR sur GitHub. Messages de commit et de PR en français.
- Avant de proposer : `npm run typecheck`, `npm test`, `npm run build` sans erreur, et vérifier **dans un navigateur**
  (téléphone 390 px et ordinateur 1280 px). Pour ce qui se touche au doigt, tester avec un vrai toucher
  (puppeteer `hasTouch`, `page.tap`) : un bug de suggestions n'apparaissait qu'au doigt sur iPhone.
- Pour l'impression : générer le PDF et vérifier qu'il tient sur **une seule page** avec 1, 10, 25, 60 et 160 commandes.
- Garder des captures avant/après dans `design/<étape>/` (ce dossier n'est pas envoyé sur Vercel).
- Mise en ligne : seulement après accord, depuis `main` à jour : `npx vercel deploy --prod --yes`.
  Il n'y a **pas** de déploiement automatique à la fusion. Ensuite, vérifier le site en lecture seule.
- Après une mise en ligne, l'iPhone garde parfois l'ancienne version : dire au propriétaire de fermer et rouvrir l'app.

## Points techniques à ne pas casser

- La page `/` doit rester **statique** (`○ /` dans la sortie de `npm run build`).
- La date du jour est toujours celle de **Dakar** (`jourDakar()` dans `lib/commande.ts`), calculée côté serveur.
- Le schéma (`db/schema.ts`) est **idempotent** et appliqué tout seul au premier appel. Ne jamais supprimer
  une table ou une colonne : les tables des anciennes versions sont gardées exprès (aucune perte de données).
- Chaque commande a un `jeton` secret rendu au seul téléphone qui l'a envoyée (clé `sama-agn:miennes` du localStorage).
  Lui seul peut modifier (`PATCH`) ou annuler (`DELETE`) sa commande, et seulement le jour même. Le jeton ne sort jamais dans la liste.
- Le service worker est `public/sw.js` (cache `sama-agn-v7`). Changer `VERSION` quand les fichiers mis en cache changent.
- Le menu (jour / semaine / mois) est **prêt mais masqué** : `MENU_VISIBLE = false` dans `components/accueil.tsx`.

## Environnement local (machine du propriétaire, Windows)

- Shell : PowerShell et Git Bash. Dans Git Bash, un argument qui commence par `/` est converti en chemin :
  utiliser `MSYS_NO_PATHCONV=1` ou des URL complètes. `curl` depuis bash peut abîmer l'UTF-8 : envoyer les données accentuées avec `node`.
- **Le port 5433 de cette machine appartient à un autre projet** (conteneur `projeta-db-1`) : ne jamais y écrire.
  La base de Sama Agn tourne dans le conteneur `samaagn-db-1` sur le port **5434**
  (`postgres://midi:midi@localhost:5434/midi`, dans `.env.local`, non versionné).
- Si Docker ne répond pas (après un redémarrage), lancer Docker Desktop et attendre que `samaagn-db-1` revienne.
- `.claude/launch.json` : configuration « design » = serveur de dev sur le port 3101 branché sur la base 5434.

## Commandes utiles

```bash
npm run dev          # développement
npm test             # 44 tests Vitest
npm run typecheck
npm run build        # vérifier « ○ / »
npx vercel deploy --yes          # aperçu (attention : branché sur la base de PRODUCTION)
npx vercel deploy --prod --yes   # production, seulement avec l'accord du propriétaire
```
