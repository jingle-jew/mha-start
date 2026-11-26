# Sauvegarde et restauration

La sauvegarde est un fichier JSON `.mha-start.json` avec l’enveloppe `format: "mha-start"`, `version: 1`, `kind`, `data` et `images`. `kind` vaut `preferences` pour l’apparence, ou `full` pour l’ensemble des données de MHA Start. `images` associe chaque identifiant d’image exporté à une URL de données matricielle encodée en base64. La sauvegarde contient les ressources référencées et exclut le cache réseau.

1. Dans **Réglages → Données**, choisissez **Sauvegarde intégrale** ou **Exporter les préférences**.
2. Dans le navigateur de destination, ouvrez **Importer une sauvegarde JSON** et sélectionnez le fichier.
3. Vérifiez le résumé. Pour une intégrale, **Fusionner** combine les collections par identifiant et conserve la disposition des sections actuelle. En cas d’identifiant commun, l’entrée importée l’emporte. Les valeurs visuelles importées différentes des valeurs par défaut sont appliquées. **Remplacer mes données** reprend la sauvegarde intégrale.
4. En cas d’erreur de manipulation, utilisez **Restaurer l’état précédent**. L’application garde un point de restauration local avant l’importation et certaines opérations globales. Restaurer échange ce point avec l’état actuel.

Les fichiers JSON sont limités à 28 Mo. Les images sont réencodées à l’importation. Le format HTML Netscape des signets peut être exporté et importé indépendamment. Il transfère noms, dossiers et URLs. Utilisez le JSON pour conserver les icônes personnalisées et les préférences d’ouverture.
