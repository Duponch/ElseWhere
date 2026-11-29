# Silhouettes humaines et couvre-chefs — 29 novembre 2026

| Retour | Correction |
| --- | --- |
| Corps cubiques | Le torse rectangulaire avait des bras séparés et une tête posée à plat. Les panneaux dessinent le bassin, la taille, la cage thoracique et les épaules. Le cou s'emboîte dans le col et la mâchoire s'amincit sous le crâne. Les manches, paumes, jambes et bottes sont profilées. |
| Proportions | Les jambes sont allongées, le crâne est réduit et la prise descend avec la main. Les cinq morphologies ont des largeurs distinctes d'épaules, de taille et de bassin. Les ancrages d'outil, d'arme, d'assise et de couchage suivent les nouvelles cotes du rig. |
| Poitrine et vêtements | La poitrine féminine avance sur le seul panneau avant. La chemise, le gilet, le cache-poussière ouvert, le manteau et les armures suivent le même profil, avec des marges entre couches. |
| Cheveux sous un couvre-chef | Le masque laissait passer toute la hauteur des longues mèches. Les trois pièces conservées commencent sous le bord des couvre-chefs ouverts et s'ancrent derrière les joues. Le casque de reconnaissance et la capuche enveloppent la tête. La carte, l'ombre, le portrait et le catalogue de développement lisent la même couverture. |

## Coût géométrique

Triangles opaques du lot, incluant les trois expressions résidentes. Les cinq morphologies utilisent la même topologie.

| Pièce ou famille | Avant | Après |
| --- | ---: | ---: |
| Corps masculin, féminin, mince, massif et corpulent, chacun | 250 | 211 |
| Coiffure rasée / crête / courte | 12 / 24 / 48 | 12 / 24 / 48 |
| Mèche balayée, chignon, frange et coupe au bol, chacune | 60 | 60 |
| Cheveux longs et couettes, chacun | 72 | 72 |
| Afro, ébouriffée, ondulée et bouclée, chacune | 84 | 84 |
| Casque simple, pare-balles (acier ou plastacier) et tuque (tissu ou laine), chacun | 24 | 24 |
| Casque de reconnaissance | 60 | 60 |
| Chapeau de cowboy et melon, chacun | 36 | 36 |
| Capuche relevée | 36 | 14 |
| Gilet / cache-poussière / manteau | 12 / 36 / 12 | 20 / 30 / 28 |
| Armure de reconnaissance / de plaques | 120 / 132 | 124 / 124 |

Un couvre-chef ouvert garde 36 triangles visibles pour les cheveux longs, ondulés ou en couettes. Les autres coiffures disparaissent sous le bord. La capuche et le casque de reconnaissance couvrent tous les cheveux. Le modèle statique utilise des UV compatibles avec l'encodage compact des traits. Le masque est évalué à l'adoption de la tenue, dans le flux d'apparence en place. Le portrait utilise les mêmes triangles avec sa mise en cache habituelle. La déformation et les huit os restent dans le lot GPU existant.

L'usure physique optionnelle passe de 1 040 à 742 triangles pour le corps et de 144 à 56 pour la capuche. Le gilet et le manteau y ajoutent respectivement 28 et 48 triangles. Le corps économise 298 triangles dans cette passe avant les vêtements.

Au zoom maximal normal, deux paires de 16 soumissions après six images d'échauffement par pose gardent 74 appels debout et 77 assis. Le lot sélectionne 394 → 357 triangles par instance dans la tenue mesurée, et la scène soumet 222 triangles de moins en incluant l'ombre.

| Pose | p50 GPU avant → après, paire 1 | p50 GPU avant → après, paire 2 |
| --- | ---: | ---: |
| Tenue superposée | 1,156 → 1,161 ms | 1,165 → 1,142 ms |
| Pioche | 1,155 → 1,161 ms | 1,165 → 1,139 ms |
| Assise | 1,377 → 1,379 ms | 1,400 → 1,358 ms |

Les p50 CPU des soumissions varient de 2,3 à 3,7 ms avant et de 2,0 à 4,9 ms après selon la paire. Aucune étape CPU par image n'est ajoutée. Ces mesures à charge partagée ne montrent pas de hausse GPU reproductible.

## Vérification

- Les Éclaircies sous Chrome WebGPU et AMD RDNA-1, avec 48 vues avant et 48 après pour les corps, tenues et 13 formes de coiffure. Les 26 coiffures nommées partagent ces formes. Le contrôle croise les couvre-chefs équipables et la capuche avec les quatre orientations. Des vues rapprochées couvrent aussi la pioche, le marteau, la visée, l'assise, le sommeil, le portrait Bio et la fiche Santé. Les captures locales sont sous `tmp/ui-polish/`.
- Typage TypeScript et build Vite. Quinze fichiers Vitest ciblés, 96 tests réussis. L'assertion de rétention de pose de `pawn-native-pipeline-v331` échoue également avec les sources du commit de départ.
- Le masque et le voile de guerre figurent dans Core 1.6. Le catalogue d'Elsewhere les ignore à l'import, comme la coiffe tribale, le masque en tissu, le Gunlink, la capuche indépendante et les casques assisté et anti-psychique. Les captures portent sur les couvre-chefs équipables. Le lot est limité au rendu humain.
