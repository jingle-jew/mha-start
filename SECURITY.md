# Sécurité

L’application est distribuée comme site statique HTTPS. La CSP du document limite scripts, styles, travailleurs et manifeste à l’origine. Les connexions se limitent à l’origine, à GitHub API et à Open-Meteo. La directive d’images autorise HTTPS pour la récupération explicite d’un favicon, Canvas, les blobs et les images locales. La création de frames, les objets et les envois de formulaires sont bloqués. GitHub Pages ne fournit pas de configuration d’en-têtes par projet pour compléter cette politique, notamment pour `frame-ancestors`.

Les signets HTML sont lus dans un élément template inerte. Les URL doivent être absolues, HTTP ou HTTPS, sans identifiants intégrés. Le rendu des notes et des réponses externes construit des nœuds texte. Les images importées sont vérifiées par type et signature, décodées puis réencodées par Canvas. SVG importé et HTML dans le Markdown restent inactifs. Les limites sur fichiers, champs et collections bornent la consommation de ressources. Les sauvegardes emploient une liste de champs défensive et excluent les caches et tout identifiant d’authentification.

Les API publiques fonctionnent sans secret. Le workflow épingle les actions à des révisions et limite les permissions d’écriture Pages au job de publication. Le code tiers livré à l’exécution se limite aux formes SVG Lucide et à leur licence.

Pour signaler une vulnérabilité, ouvrez **Security → Report a vulnerability** si le dépôt propose le signalement privé GitHub. Communiquez la version, les étapes et les conditions d’exposition sans inclure de données personnelles.
