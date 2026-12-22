# Catégories et ordre de l’Architecte comme Core (sans schéma)

Lot livré le 22 décembre par la session principale : fin de la partie « Architecte » de la branche 7 de la [carte des priorités](priorites-20261219.md). Aucun champ de sauvegarde. Référence : RimWorld 1.6.4871 (`DesignationCategories.xml`, `designationCategory` et `uiOrder` de chaque bâtiment, `DesignationCategoryDef.ResolveDesignators`, `MainTabWindow_Architect`).

## Ce qui change pour le joueur

- Deux catégories apparaissent. **Sécurité** : sacs de sable, barricade, pièges, tourelles et mortier. **Divers** : lieux de mariage et de fête, poste d’attache, tombe, caisson, boîte à œufs, marqueur d’enclos, borne à mousse, balise orbitale, console, capsules, pompe à humidité, scanners, multi-analyseur, moniteur de signes vitaux, armoire à outils.
- Les catégories suivent l’ordre de RimWorld : Structure, Production, Mobilier, Énergie, Sécurité, Divers, Sols, Loisirs, Vaisseau, Température. La roue hydraulique passe de Structure à Énergie.
- Dans une catégorie, les bâtiments suivent l’ordre de RimWorld au lieu de l’ordre d’ajout au projet.
- Chaque catégorie commence par ses ordres, comme dans RimWorld : Annuler et Déconstruire partout ; Lisser les murs et Retirer le pont dans Structure ; Retirer le sol, Retirer le pont, Lisser le sol et la peinture des sols dans Sols. Prendre un de ces ordres (ou les touches C et X) laisse la catégorie ouverte telle quelle à la réouverture.
- Le tutoriel, l’aide, l’alerte « Défenses nécessaires » et la notion de la balise orbitale ouvrent les bonnes catégories.

## Code

`src/ui/architect-order.ts` porte la liste des catégories, les ordres de chaque catégorie et l’ordre des bâtiments ; les deux catalogues (`native-catalog.ts` et `layout.ts`) y sont comparés par un test, pour qu’un nouveau bâtiment ne puisse pas rester dans la mauvaise catégorie.

## Écarts et limites

- L’ordre « Déconstruire les conduits » de la catégorie Énergie (`Designator_DeconstructConduit`) n’existe pas encore.
- Les sols gardent l’ordre du catalogue, qui suit déjà les matières.
- Les bâtiments regroupés dans un même bouton par RimWorld (`designatorDropdown`) restent des boutons séparés, sauf les tapis.
- L’inscription dans le bandeau des catégories n’a pas été jugée à l’écran.

## Contrôles

`tests/native-tool-structure-v479.test.ts` (catégorie de chaque construction dans les deux catalogues, ordres en tête, ordre exact de Sécurité et de Structure, catégorie gardée) et les tests de présentation des bâtiments déplacés.
