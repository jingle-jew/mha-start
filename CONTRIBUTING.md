# Contribuer

Utilisez Node.js 24 et installez les dépendances épinglées avec `npm ci`. Exécutez `npx playwright install chromium webkit firefox` une fois pour installer les moteurs de test.

- `npm run check` vérifie la syntaxe et les ressources statiques.
- `npm test` exécute les tests unitaires.
- `npm run test:e2e` exécute les tests en navigateur.
- `npm run test:visual` recapture les écrans de référence dans les résultats Playwright.
- `npm run dev` sert le build à `http://127.0.0.1:4760/mha-start/`. Relancez le serveur ou exécutez `npm run build` après une modification.

Ajoutez les fichiers CSS aux répertoires de design et fournissez des noms accessibles aux boutons graphiques. Les modules distants doivent être configurés avant leur première requête et préserver une vue locale en cas de panne. Vérifiez également Safari installé pour les changements de glisser-déposer, de dialogues, de fichiers et de stockage.

[Créer un widget](docs/widgets.md) · [Modifier une palette](docs/themes.md)

Les images dans `docs/reference/` viennent de WebKit sur macOS avec une taille CSS fixe et des réponses de test synthétiques. Exécutez `MHA_COMPARE_REFERENCE=1 npm run test:visual` sur un environnement comparable pour effectuer une comparaison visuelle. Pour régénérer la référence après une modification intentionnelle, utilisez `MHA_REFERENCE_DIR="$PWD/docs/reference" npm run test:visual`.
