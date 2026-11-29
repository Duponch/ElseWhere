# Silhouettes humaines restaurées — 29 novembre 2026

- **Corps et poses.** Le lot précédent redessinait le corps, les vêtements et les ancrages. Les cinq morphologies retrouvent le rig de `3fce4f94`, avec les mêmes têtes, membres, prises, pivots d’assise et de couchage. Le portrait partage à nouveau ces cotes. Les silhouettes affinées sont conservées dans le tag `modeles-humains-affines-20261129` (`911b8952`).
- **Buste féminin.** Quelques triangles du devant donnent du volume à la poitrine. Les points ajoutés suivent la surface et les coordonnées de peinture d’origine sur les hommes. La chemise, le T-shirt, la tenue tribale, le gilet, les revers du cache-poussière, le manteau et les armures utilisent le même raccord dans le repère du torse. Un contrôle de profondeur sur les cinq morphologies vérifie l’ordre des couches autour de la poitrine.
- **Couvre-chefs.** Les coiffures sans couvre-chef reprennent leurs volumes d’origine. Le masque de tenue conserve les mèches basses sous les bords ouverts. Le casque de reconnaissance et la capuche masquent les cheveux. La carte, l’ombre, le portrait et le catalogue utilisent la même couverture.

Les modèles sont préparés à la construction des lots. Le masque est fixé à la publication de l’apparence et le portrait conserve son cache. Le rendu utilise la même passe et le même attribut de pivot, élargi d’un flottant. Le shader écarte les yeux et les mèches masqués avant de calculer leurs poses. Les sommets sans retouche ignorent la déformation. Le shader reconnaît la plage contiguë des identifiants d’armes en deux comparaisons.

Par rapport au rig d’origine, le devant ajoute deux triangles au corps, au gilet et au manteau, douze au cache-poussière et huit à chacune des deux armures. Les autres pièces, dont les casques et les mèches conservées, gardent leur topologie. Les trois mèches basses représentent 36 triangles.

En Gouache avec usure physique, les bandes gardent leurs deux triangles et partagent les deux sommets de leur diagonale. Pour le corps complet, cela représente 2 080 références distinctes de sommets pour 1 040 triangles, contre 2 226 pour 742 triangles dans le rig affiné. Cette estimation concerne le parcours des sommets. Le nombre de triangles soumis dépend de la tenue.

## Vérification

- Les Éclaircies en pause sous Chrome WebGPU. Les 37 paires de captures avec le rig de `3fce4f94` couvrent les cinq morphologies des deux sexes, les couches de vêtements, les mèches sous les couvre-chefs, le portrait Bio et les poses préparées debout, à la pioche, au fusil, assise et couchée. Les hommes sans couvre-chef sont visuellement identiques, avec au plus un niveau d’écart de luminance sur 255 dans le recadrage central de face et de profil. Les différences visibles chez les femmes se concentrent sur le buste et, sous couvre-chef, sur les cheveux.
- Mesures Pastel sur AMD RDNA-1, au zoom maximal normal, sur deux paires en ordre inversé. Seize soumissions par pose après six d’échauffement. Par rapport à `911b8952`, les appels restent à 74 debout et 77 assis. La restauration des volumes ajoute 318 triangles par soumission dans cette scène, soit environ 0,16 %. Le p50 CPU de soumission est de 2,8 à 4,2 ms pour le rig affiné et de 2,4 à 3,0 ms pour le lot. Aucun calcul CPU par image ajouté.

| Vue | p50 GPU, paire 1, en ms | p50 GPU, paire 2, en ms |
| --- | ---: | ---: |
| Tenue de face | 1,157 → 1,163 | 1,153 → 1,154 |
| Tenue de profil | 1,152 → 1,164 | 1,162 → 1,161 |
| Fusil | 1,165 → 1,174 | 1,177 → 1,176 |
| Assise | 1,370 → 1,367 | 1,366 → 1,369 |

Les écarts GPU vont de −0,003 à +0,012 ms. Les temps sont proches sur cette scène, avec une petite hausse mesurée de face. Les relevés et captures restent sous `tmp/ui-polish/`.

Le typage TypeScript, le build Vite et les tests ciblés de géométrie, de portrait, de pose et de partage des diagonales passent. Cinq assertions historiques ont aussi été reproduites sur le commit de départ, trois dans `smithing-apparel-presentation-v443` et deux dans `origami-actor-wear-zero`. Le lot est limité à la présentation.
