# MHA Start

MHA Start rassemble vos favoris, la météo, vos notes et vos tâches sur une page de démarrage à modeler à votre goût. Choisissez une palette, ajoutez une photo ou agencez vos widgets. Vos données restent dans le navigateur.

[Aperçu sur ordinateur](docs/reference/accueil.jpg) · [Les seize variantes](docs/reference/palette-contact.jpg)

## Premiers pas

1. Dans **Favoris**, choisissez **Ajouter** ou importez un fichier de signets HTML depuis **Réglages → Données**.
2. Ouvrez **Réglages → Apparence** pour choisir un thème. Le mode automatique suit le système.
3. Dans **Disposition**, ajoutez les widgets voulus. En mode édition, faites glisser les poignées ou utilisez les flèches du clavier.
4. Configurez votre ville dans **Météo**. Ajoutez **GitHub** depuis le catalogue pour suivre les dépôts publics qui vous intéressent.

## Définir la page d’accueil de Safari

Prenez l’adresse HTTPS affichée par GitHub Pages après le déploiement, au format `https://<compte>.github.io/mha-start/`.

1. Dans Safari, ouvrez **Safari → Réglages → Général**.
2. Collez l’adresse dans **Page d’accueil**.
3. Sélectionnez **Page d’accueil** dans **Les nouvelles fenêtres affichent**.
4. Sélectionnez **Page d’accueil** dans **Les nouveaux onglets affichent**.
5. Ouvrez une fenêtre avec ⌘N et un onglet avec ⌘T pour vérifier.

[Guide Apple pour la page d’accueil de Safari](https://support.apple.com/fr-ca/guide/safari/ibrw1020/mac)

L’adresse fonctionne également comme site dans Chrome, Firefox et Edge. Les réglages d’ouverture d’onglets sont propres à chaque navigateur.

## Sauvegarde

Depuis **Réglages → Données**, exportez une sauvegarde intégrale avant d’effacer les données de site ou de changer de navigateur. Après le premier chargement, les fonctionnalités locales restent disponibles tant que le navigateur conserve ses caches. Les favoris pointent toujours vers les sites d’origine, dont l’accès dépend de leur propre disponibilité. [Sauvegarde et restauration](docs/backup.md)

## Exécuter localement

Avec Node.js 24, lancez `npm ci` puis `npm run dev`. L’aperçu est accessible à `http://127.0.0.1:4760/mha-start/`. Ce serveur d’aperçu est réservé au développement. En production, GitHub Pages sert uniquement les fichiers de `dist/`.

- [Architecture](ARCHITECTURE.md) · [Design](DESIGN.md) · [Confidentialité](PRIVACY.md)
- [Contribution et vérifications](CONTRIBUTING.md) · [Sécurité](SECURITY.md) · [Historique](CHANGELOG.md)
- [Déploiement et validation Safari](docs/deployment.md) · [Licence MIT](LICENSE)
