# Créer un widget

Chaque instance possède un identifiant stable, un type, un titre, une configuration validée et une position pour chaque catégorie de largeur.

1. Déclarez le type et sa définition dans `site/src/core/model.js`. Choisissez un nom, une icône, les tailles minimale, initiale et maximale, les paramètres par défaut et la cadence de rafraîchissement. Ajoutez la validation des paramètres sous forme de liste de champs.
2. Ajoutez un module `site/src/widgets/<nom>-widget.js` et enregistrez-le dans `registry.js`. Le registre alimente le catalogue, la configuration et le montage.
3. Implémentez `render(container, instance, context)`. Retournez une liste d’actions, ou `{ actions, refresh }` si la vue est actualisable. Remplissez `container` avec des nœuds DOM. La vue peut proposer le formulaire via `context.configure(instance)`.
4. Si nécessaire, implémentez `configure(container, config)`. Faites retourner au formulaire une fonction qui lit les contrôles au moment de confirmer.
5. Pour les données distantes, utilisez `cachedFetch` avec une clé stable, un délai et une validation de réponse. Affichez des états vide, chargement, erreur et données périmées. Une vue qui a été démontée doit ignorer les résultats tardifs.

Les réglages des instances sont inclus dans les sauvegardes. Les contenus personnels relèvent du modèle IndexedDB. Prévoyez leur migration et leurs limites de taille avant d’ajouter une collection.
