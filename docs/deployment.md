# Déploiement et vérification Safari

## GitHub Pages

Créez un dépôt public indépendant nommé `mha-start` avec une branche `main`. Dans **Settings → Pages → Build and deployment**, choisissez **GitHub Actions**. Le workflow enregistre les résultats de vérification et publie le contenu de `dist/` dans l’environnement `github-pages`.

Pour la première publication, la CLI GitHub identifie le propriétaire par `gh api user --jq .login`. Le dépôt et le site n’utilisent aucun compte prédéfini. Après avoir activé Pages en mode workflow, attendez que **Verify and deploy MHA Start** réussisse. L’URL de l’environnement doit correspondre à `https://<compte>.github.io/mha-start/`. Vérifiez ensuite l’index, le manifeste, la portée du Service Worker et les ressources depuis cette adresse publique. [Workflow GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## Mise à jour d’un onglet déjà ouvert

Dans **Réglages → À propos**, choisissez **Mettre à jour MHA Start**. Pour un ancien onglet, ouvrez directement `mise-a-jour.html` sous la même adresse d’installation. Cette page est chargée depuis le serveur et active le nouveau cache de l’application avant de revenir à la grille. Les données enregistrées restent dans IndexedDB.

## Safari installé

Testez la version installée sur le Mac avec l’URL d’aperçu ou de production. L’interface Général de Safari 27.3 sur macOS 27.3 contient le choix Page d’accueil pour les onglets et fenêtres. Playwright WebKit couvre le moteur et la logique, et Safari peut avoir des différences propres à son interface, son profil et ses règles de données de site.

- **Visuel** · Dans chacun des modes, examinez le fond, les cartes et le panneau. Testez un fond utilisateur et les options de contraste ou de transparence de l’appareil.
- **Interactions** · Testez Escape, navigation au clavier, réorganisation, redimensionnement, import et export. Vérifiez les données après fermeture et réouverture normales.
- **Réseau** · Configurez une ville et un dépôt public. Rechargez sans connexion après le premier chargement et observez l’indicateur des données mises en cache.
- **Démarrage** · Avec autorisation, définissez MHA Start dans **Safari → Réglages → Général**, puis vérifiez ⌘T et ⌘N. [Réglages Apple](https://support.apple.com/fr-ca/guide/safari/ibrw1020/mac)

Pour un essai WebDriver facultatif du Safari installé, le réglage Safari **Développeur → Autoriser l’automatisation à distance** doit être actif. Cette autorisation est distincte des réglages de page d’accueil. L’utilisation quotidienne de MHA Start ne dépend pas de WebDriver.

Le test de fumée est disponible avec `node scripts/safari-smoke.js http://127.0.0.1:4760/mha-start/`. Il utilise une fenêtre WebDriver isolée pour vérifier le verre, les icônes, les thèmes, une note de test et le Service Worker. Rechargez l’application dans la fenêtre Safari ordinaire pour la vérification des réglages et de la fermeture normale.

## Vérifications locales consignées

Safari 27.3 sur macOS 27.3 a affiché le build statique sous `/mha-start/`. Le panneau a appliqué Lavande en direct. Une note synthétique a persisté après rechargement, fermeture et réouverture de l’onglet. Le déplacement au pointeur, le redimensionnement et leur annulation ont été essayés. La recherche publique Open-Meteo et le widget de dépôt public GitHub ont affiché des réponses réelles. Safari a également rechargé le site local alors que le serveur d’aperçu était arrêté. La réinitialisation de l’aperçu a rétabli ses données initiales.

La suite Playwright utilise des réponses synthétiques pour les cas de panne, de cache périmé et de réseau hors ligne. Un redémarrage du Mac et le démarrage du site depuis ⌘T et ⌘N sont des vérifications distinctes à effectuer après autorisation et publication.
