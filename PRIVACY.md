# Confidentialité

Vos notes, tâches, favoris, fonds, préférences et dispositions sont conservés dans le profil du navigateur. Le site ne contient ni télémétrie ni code d’analyse. Chaque profil et chaque navigateur garde ses propres données. Déplacer les données vers un autre navigateur se fait par sauvegarde et importation.

## Quand des requêtes partent

| Destination | Moment | Données de la requête |
| --- | --- | --- |
| GitHub Pages | Ouverture ou mise à jour de MHA Start | Requête HTTPS habituelle, avec adresse réseau et informations que le navigateur envoie à l’hébergeur |
| Open-Meteo | Recherche de ville ou météo configurée | Nom recherché ou coordonnées, unités et paramètres de prévision |
| GitHub API | Recherche de dépôts ou widget public connecté | Nom de compte recherché ou dépôts suivis |
| Site du favori | Clic sur le raccourci ou recherche explicite de son favicon | Requête vers le site choisi |

Les recherches de favicons ne partent pas au chargement. Les favicons enregistrés sont des images locales. La géolocalisation demande le consentement via le navigateur et arrondit les coordonnées à deux décimales avant utilisation. Open-Meteo reçoit les coordonnées au moment de la prévision. Les requêtes des widgets excluent les identifiants et l’en-tête Referer. Le fournisseur météo demande une utilisation non commerciale de son API gratuite et une attribution. [Conditions Open-Meteo](https://open-meteo.com/en/terms)

## Portée des données

Le navigateur isole son stockage par origine HTTPS. Plusieurs sites GitHub Pages publiés sous le même nom d’hôte partagent cette origine. Le chemin du projet isole la portée de son Service Worker, et le nom de sa base évite les collisions ordinaires. L’isolation vis-à-vis d’autres projets du même hôte dépend de leur code et de leur niveau de confiance.

## Durée de conservation

L’effacement des données de site, la navigation privée et certaines règles du navigateur peuvent supprimer IndexedDB et le cache. Lorsque le navigateur fournit l’option, la demande de stockage persistant est disponible dans **Réglages → Données**. Même après acceptation, conservez une sauvegarde des données importantes. Les sauvegardes JSON contiennent les données personnelles sélectionnées et doivent être rangées comme tout fichier privé.

[Gestion des sauvegardes](docs/backup.md) · [Confidentialité générale de GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)
