# Palettes et tokens

Les palettes lavande, forêt, bleu, neutre, jaune/kaki, orangé, rouge/rosé et sable/brun ont chacune deux variantes saisies indépendamment. Les familles sont référencées dans `THEME_NAMES` et leurs palettes dans `site/design/themes.css`. Les attributs `data-theme` et `data-mode` pilotent la cascade. En mode automatique, `prefers-color-scheme` détermine la variante dès le chargement.

| Propriété | Rôle |
| --- | --- |
| `--sky-top`, `--sky-bottom`, `--light`, `--ridge-*` | Couleurs du paysage vectoriel |
| `--paper`, `--ink`, `--muted` | Fond du matériau et hiérarchie du texte |
| `--accent`, `--tint`, `--edge`, `--shade`, `--shine` | Teinte de départ, bord, ombre et reflet |
| `--mha-surface-primary`, `--mha-surface-panel`, `--mha-surface-control` | Rôles utilisés par les composants |
| `--mha-selection`, `--mha-focus`, `--mha-border-primary` | Sélection, focus et bord harmonisé |
| `--mha-glass-opacity`, `--mha-blur-primary`, `--mha-tint-strength` | Réglages du matériau en temps réel |

Une photo importée fournit une couleur dominante par échantillonnage Canvas et regroupement des pixels. La teinte et l’accent ont des réglages automatiques indépendants. L’accent choisi est ajusté pour maintenir le contraste, et une photo personnalisée augmente l’opacité minimale du verre. Cette limite aide la lisibilité sur des fonds très chargés.

Pour ajouter une famille, définissez les deux palettes et leurs aperçus. Assurez la cohérence des rôles et inspectez les cartes, le panneau, les focus et le paysage sous les deux variantes.
