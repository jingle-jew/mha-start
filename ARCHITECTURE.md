# Architecture

MHA Start repose sur HTML, CSS et des modules JavaScript. Le navigateur reçoit des fichiers statiques. Le build produit les métadonnées de version et la liste de précache du Service Worker, puis le pipeline vérifie le résultat sous `/mha-start/`.

| Couche | Responsabilité |
| --- | --- |
| `site/design/` | Palettes, matériaux, grille et styles des composants |
| `site/src/core/` | Validation, données initiales, stockage, sauvegarde, images et placement |
| `site/src/ui/` | Réglages, fenêtres de configuration, favoris et édition |
| `site/src/widgets/` | Catalogue, vues, formulaires et adaptateurs réseau |
| `scripts/` | Aperçu, build et contrôles de fichiers |
| `tests/` | Tests unitaires, intégration multi-moteur et captures |

## Premier rendu

Un petit script lit l’apparence de démarrage avant le premier rendu. Les règles CSS choisissent la variante système directement. IndexedDB fournit ensuite les données structurées. Seuls les deux widgets réseau contactent des fournisseurs et uniquement après configuration. Les accents d’une photo résultent d’un échantillon Canvas de 32 × 32 pixels. La couleur calculée ou choisie passe par un contrôle de contraste sur le matériau de référence.

## Écritures et concurrence

Chaque modification ouvre une transaction IndexedDB, lit le dernier état durable puis applique une mutation ciblée. Les écritures en échec laissent l’état précédent disponible. Le numéro de révision empêche les messages tardifs de réappliquer un état ancien. Le module rouvre une connexion IndexedDB fermée par Safari avant de retenter l’ouverture d’une transaction. BroadcastChannel accélère la synchronisation. Un événement de stockage et une relecture au retour sur l’onglet complètent le mécanisme. La préférence légère d’apparence suit l’état validé dans IndexedDB.

Les images sont stockées sous forme de tableaux d’octets typés. Une transaction valide l’image et ses références ensemble. Les références de l’état courant et du point de restauration déterminent quelles images conserver.

Le schéma IndexedDB possède une voie de migration par version de base. Le modèle interne et le format exporté sont à la version 1. Les champs inconnus sont exclus et les champs connus sont validés. Une version incompatible conduit à un message de stockage indisponible. Le chargement évite alors d’écraser la base. Il est possible d’effacer les données du site depuis le navigateur après avoir sauvegardé ce qui doit être conservé.

## Disposition

Les sections gardent leur ordre dans toutes les largeurs. Au-delà de 920 px, elles peuvent aussi occuper la pleine largeur ou une moitié alignée à gauche ou à droite. Les widgets enregistrent une géométrie propre aux grilles de 4, 8 et 12 colonnes. Lorsqu’un emplacement se chevauche, la carte déplacée a priorité et les autres cartes descendent jusqu’à une ligne libre. Les widgets ajoutés occupent la première place disponible à chaque largeur. Le geste se déroule sur le navigateur avec Pointer Events et une capture du pointeur. L’alternative clavier utilise les mêmes règles de placement et le même historique d’annulation.

## Hors ligne et versions

Le service worker précache l’index, les styles, le manifeste, les icônes et tous les modules du build. Sa clé inclut sa portée et une empreinte des ressources. Une mise à jour attend la fermeture des onglets qui utilisent l’ancienne version. La page de mise à jour reste accessible depuis le serveur pour activer la nouvelle version à la demande. L’activation supprime les anciens caches applicatifs de sa portée et conserve IndexedDB. Les réponses GitHub et météo sont gérées dans le cache IndexedDB, dans une collection distincte des données personnelles. Après une perte de cache, rechargez MHA Start en ligne.

[Ajouter un widget](docs/widgets.md) · [Sauvegarde et restauration](docs/backup.md)
