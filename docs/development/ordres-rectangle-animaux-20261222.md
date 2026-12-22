# Chasser, apprivoiser, abattre et revendiquer au rectangle (sans schéma)

Lot livré le 22 décembre par la session principale : première partie de la branche 7 de la [carte des priorités](priorites-20261219.md). Aucun champ nouveau dans la sauvegarde ; les règles valent pour toutes les parties. Référence : RimWorld 1.6.4871 (`Designator_Hunt`, `Designator_Tame`, `Designator_Slaughter`, `Designator_Claim`, `Designator_Cancel`, `WorkGiver_HunterHunt.HasHuntingWeapon`, `DesignationCategories.xml`).

## Ce qui change pour le joueur

- La palette **Ordres** gagne quatre outils : **Chasser** (O), **Abattre un animal** (M), **Apprivoiser** (N) et **Revendiquer**. On clique ou on trace un rectangle plein, comme pour Dépouiller. Avant, ces ordres ne se donnaient qu’un animal ou un bâtiment à la fois.
- **Apprivoiser** prend aussi les personnes sauvages du rectangle.
- **Chasser et apprivoiser se remplacent** : donner l’un retire l’autre, depuis la carte, l’inspection ou le tableau Faune. Avant, un animal pouvait porter les deux ordres.
- **Annuler** retire aussi les ordres des animaux et des personnes sauvages du rectangle (chasse, apprivoisement, abattage, remise en liberté). Avant, il les laissait en place sans le dire. Le menu du clic droit « Retirer toutes les désignations » les compte aussi.
- **Avertissements de RimWorld** au moment de l’ordre, une fois par espèce : aucun colon affecté à la chasse ; aucun chasseur avec une arme de chasse ; espèce qui attaque quand on la blesse ; espèce qui attaque si l’apprivoisement échoue ; personne d’assez compétent en Animaux ; animal lié à un colon qui en aura de la peine s’il est abattu.
- **Repères au-dessus des animaux** : « à apprivoiser » et « à relâcher » s’ajoutent à « à chasser » et « à abattre ».
- **Armes de chasse** : une arme dont le projectile explose (grenades, molotovs, lance-roquettes, lanceurs) ne permet plus de partir chasser. Avant, le colon prenait la tâche et son tir était refusé.
- La palette Ordres suit l’ordre de RimWorld. Les ordres que RimWorld ne montre que sur l’objet choisi (désinstaller, dépouiller, ouvrir, combler) viennent après Revendiquer.
- Trois icônes d’objets manquaient (corps de termite et de mille-pattes) : leurs fichiers sont ajoutés.

## Règles et code

| Core | Elsewhere |
|---|---|
| `DrawStyleCategoryDefOf.FilledRectangle` | catégorie `rectangle` de `designator-draw-styles.ts` |
| `CanDesignateThing` des quatre outils, case hors du brouillard | `targetsIn` dans `src/sim/animal-area-orders.ts` |
| `RemoveAllDesignationsOn` avant Hunt et Tame ; Slaughter et ReleaseAnimalToWild s’excluent | `give` ; `clearReleaseForSlaughter364`, déjà là |
| `ShowDesignationWarnings`, seuil de 1,5 % de vengeance | `warn`, `REVENGE_WARNING_CHANCE` |
| `Designator_Cancel` retire les désignations des choses de la case | `cancelAnimalOrders` |
| `HasHuntingWeapon` : arme à distance, qui blesse, sans projectile explosif | `isHuntingWeapon` |

## Écarts et limites

- La touche N va à Apprivoiser ; Revendiquer n’en a pas, alors que RimWorld donne la même aux deux.
- Relâcher dans la nature reste un bouton de l’animal choisi : dans RimWorld non plus, il n’est pas dans la palette.
- Les avertissements passent par le journal des événements, comme ceux de l’exécution et de la remise en liberté.
- Les repères n’ont pas été jugés dans une partie à l’écran ; seules les icônes l’ont été.

## Contrôles

`tests/animal-area-orders.test.ts` (6 tests : rectangle, remplacement, avertissements, animal lié, annulation, armes, ordre de la palette) et la revendication dans `tests/ancient-decor-628.test.ts`. Tests voisins : chasse, abattage, ordres personnels, dépouillement, annulation, icônes, curseurs, repères.
