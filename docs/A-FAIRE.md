# Ce qui reste, les idées, les points ouverts

Rien n'est en cours : toutes les demandes jusqu'ici sont en ligne (PR #1 à #7).
Cette liste rassemble ce qui a été évoqué ou remarqué, **sans décision du propriétaire**. Lui demander avant de s'y lancer.

## Points ouverts

- **Menu** (prêt, masqué) : faut-il le réafficher ? Si oui, qui peut le modifier ? Aujourd'hui, tout le monde le pourrait.
  Idée : le réserver à une ou deux personnes, sans redemander de code aux autres.
  Un menu « semaine » ou « mois » propose les mêmes plats chaque jour de la période.
- **Variables inutilisées sur Vercel** : `CHEF_CLE`, `ADMIN_CODE`, `SESSION_SECRET` peuvent être supprimées.
- **Anciennes tables en production** (`week_menu`, `day_orders`, `closed_days`…) : gardées exprès. À supprimer seulement sur demande, après sauvegarde.
- **Impression depuis l'iPhone** : la fiche n'a été vérifiée qu'en PDF depuis Chrome, pas sur une vraie imprimante ni depuis Safari iOS.
- **`.claude/launch.json`** contient la configuration « design » propre à la machine du propriétaire (port 5434).

## Idées évoquées

- Présenter l'app au service : les captures de `design/epure/planche.png` et `design/fiche/planche-fiche.png` peuvent servir.
- Enrichir le dictionnaire `lib/plats.ts` avec les plats réellement commandés au bureau (regarder les lignes que `nomUsuel` ne reconnaît pas).
- Retours des collègues à recueillir après quelques jours d'usage (lisibilité de la fiche, utilité de la cloche, suggestions manquantes).

## Si quelque chose est ajouté

Garder l'esprit du projet (voir [`DECISIONS.md`](DECISIONS.md)) : une seule page, rien d'encombrant, aucun code ni compte pour les collègues,
et l'accord du propriétaire avant toute mise en ligne.
