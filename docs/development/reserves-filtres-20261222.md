# Réserves : zone « Dépotoir », filtres spéciaux, fonte complète

Lot du 22 décembre 2026, écrit par la session principale. Référence : RimWorld Core 1.6.4871. Il ajoute deux formes au format de sauvegarde, gardées par le schéma 660 déjà réservé et pas encore publié.

## Ce qui change pour le jeu

- **Zone « Dépotoir »** (`Designator_ZoneAddStockpile_Dumping`). Un second outil de l’Architecte crée une réserve qui n’accepte que les cadavres et les blocs de roche ou de scorie, nommée « Zone de dépotoir ».
- **Filtre d’une zone neuve** (`StorageSettingsPreset.DefaultStockpile`). Une nouvelle zone de stockage accepte la nourriture, les produits, les matières, les objets, les armes, les vêtements et les bâtiments emballés, mais ni plantes, ni blocs, ni cadavres. Avant, elle acceptait une liste propre à Elsewhere.
- **Étagère neuve** : les sept catégories de `StorageShelfBase`, priorité « Préférée » ; un arbre déraciné n’y entre plus.
- **Filtres spéciaux des réserves** (`SpecialThingFilterDef`). Dans l’arbre des objets autorisés, une catégorie ouverte montre d’abord ses filtres, précédés d’une étoile comme dans RimWorld : cadavres de colons, d’étrangers et de grande taille ; ouvrages inachevés ; armes et vêtements à fondre, à brûler ou non ; armes à verrou biométrique ou non ; vêtements portés ou non par un mort.
- **Filtres spéciaux des factures** : les mêmes, quand ils ont un sens pour la recette (brûler seulement les vêtements de mort, par exemple). Le dépeçage a ceux des cadavres humains, refusés au départ comme dans Core.
- **Fonte complète**. « Fondre une arme » et « Fondre une armure » acceptent tout ce que Core dit fusible : gilets, pantalons, vestes et casques pare-balles, armures et casques de marine et de reconnaissance, ceintures, lance-grenades, minigun, armes à charge, grenades, armes blanches néolithiques en métal. Chaque métal de l’objet est rendu à 25 %, avec un arrondi tiré séparément, sans les composants. Avant, seules les armes et armures d’un seul métal passaient.
- **Cases cochées au départ**. Une nouvelle facture de fonte a tout coché ; « Brûler des vêtements » a tout coché sauf les deux ceintures, comme `RecipeDef` (une recette sans filtre par défaut reprend son filtre fixe). Avant, tout était décoché : **un joueur qui ajoute la facture sans la régler fond ou brûle ce qui est à portée**, comme dans RimWorld.
- Les métaux qu’une colonie peut obtenir en fondant ses objets, lus par les demandes d’échange, comptent maintenant tous les métaux de l’objet au lieu d’une quantité supposée.

## Règles reprises de Core

- Un filtre spécial décoché retire les objets qu’il reconnaît parmi ceux de la liste. Décocher « à fondre » et « à ne pas fondre » ne laisse donc rien.
- Cocher ou décocher une catégorie fait suivre les filtres spéciaux de toute la branche (`ThingFilter.SetAllow`) ; « Tout effacer » et « Tout autoriser » les remettent tous à « autorisé ». La case d’une catégorie est partielle quand un de ses filtres est refusé (`Listing_TreeThingFilter.AllowanceStateOf`).
- Un filtre n’apparaît que si un objet admissible de la catégorie peut lui correspondre.
- Un cadavre est « de grande taille » à partir de 0,75 de taille corporelle, âge compris. Un cadavre est celui d’un colon si la personne appartenait à la faction du joueur.
- Un vêtement « de mort » a été porté par un mort (`WornByCorpse`). Les ceintures, paquetages et désignateurs n’affichent pas ce filtre, mais comptent comme propres.
- Les lances psychiques ne brûlent pas (`burnableByRecipe` à faux) ; elles brûlaient avant ce lot.

## Sauvegarde

- `refused660` : enregistrement des filtres refusés (`true`), jamais vide, sur une case de réserve, une étagère, un groupe lié et une facture. Refusé avant 660, retiré par `asOldSchema`.
- Les nouvelles clés de fonte sont refusées avant 660. Une facture plus ancienne ne les a pas : elle continue de refuser ces objets jusqu’à ce que le joueur les coche.
- Import RimWorld : `disallowedSpecialFilters` est lu pour les réserves, les étagères et les factures.

## Limites

- Trémies, tombes, sarcophages et mortiers n’ont pas encore d’onglet de stockage, alors que Core leur en donne un.
- Les filtres des marqueurs d’enclos par sexe et ceux des livres ne sont pas couverts ici.
- Une scorie mécanoïde reste une scorie d’acier (adaptation antérieure).
- Pas vu à l’écran. Coût non mesuré : la clé qui regroupe les piles pour les transporteurs ne change que pour les vêtements, les armes et les cadavres.

## Fichiers et contrôles

`special-filters-660.ts`, `storage-condition.ts`, `storage-filters.ts`, `smelting-content.ts`, `smelting-rules.ts`, `cooking-bills.ts`, `ui/storage-presets.ts`, `ui/storage-filter-tree.ts`, `ui3d/native-storage-editor.ts`, `ui3d/native-inspector.ts`, `import/rimworld/colony-filters.ts`. Tests : `tests/storage-presets.test.ts`, `tests/special-filters-660.test.ts` (transporteur réel, sauvegarde, schéma 659, fonte de chaque nouvel objet, import, arbre). Les tests de fonte et de brûlage plus anciens suivent les nouvelles cases cochées.
