# Silhouettes et encolures animales — 29 novembre 2026

La sculpture de `7e04ff46` s’appliquait aux 56 espèces. Les recettes et la compilation de `3fce4f94` sont rétablies, y compris le bison en un seul volume du lot Modèles. Seuls le mégascarabée, le spélopède et la mégaraignée conservent les profils, les mandibles et les yeux de papier de `7e04ff46`.

Les encolures finissaient sur une face plate qui suivait la tête, parfois devant le poitrail. Leurs sommets inférieurs entrent désormais dans le volume réel du poitrail et le suivent pendant les mouvements de tête. La collerette du cerf est raccordée de la même façon. Le bouquetin, la chèvre et le boomalope ont un cou intégré à la tête. Seul le bas de leur nuque est prolongé. L’encolure de 17 espèces est retouchée, dont celles des oiseaux à cou apparent. Les sommets gardent le pivot, le pigment et l’appartenance clinique de la pièce. La simulation et le schéma sont inchangés.

Chrome WebGPU, Les Éclaircies en pause, adultes préparés à caméra appariée. Avant retouche des cous, 53 espèces sont identiques pixel à pixel à `3fce4f94`. Dans la version finale, les trois insectoïdes sont identiques à `7e04ff46` et le bison à `3fce4f94`. Les empreintes des modèles et des flux de peinture et d’usure concordent avec les références hors des 17 encolures. Les gros plans et les planches comparatives sont dans `tmp/ui-polish/`. Les captures couvrent un angle par espèce et des poses observées, avec des contrôles complémentaires sur les pivots, les masques, la croissance et la cargaison.

Le raccord des cous garde le compte de triangles et les appels de dessin. Tout est préparé avec le modèle. Les bandes d’usure Gouache partagent désormais les sommets de leur diagonale dans l’index existant. Sur un adulte de chaque espèce, le retour arrière fait passer les triangles des corps vivants de 13 526 à 13 552 et ceux des bandes d’usure de 47 360 à 53 420. Les sommets distincts référencés pour l’usure passent de 142 080 à 106 840. Le loup arctique retrouve 88 triangles vivants. Le coût réel dépend des espèces en scène.

Sur la colonie entière en pause, Chrome WebGPU AMD RDNA-1 soumet 60 appels par image ordinaire en Pastel et 76 en Gouache avec usure visible. En Pastel, les triangles passent de 137 940 à 137 560 et les médianes GPU des deux paires, en ordre inversé, de 2,03 à 2,02 ms et de 2,02 à 2,02 ms. En Gouache, les triangles passent de 182 334 à 186 514 et les médianes de 2,24 à 2,23 ms et de 2,25 à 2,24 ms. Les p95 évoluent en sens opposés selon la paire. Les durées couvrent une seule composition de colonie.

81 tests ciblés passent. Le contrôle historique de libération du maillage humain échoue au même endroit que dans le lot précédent. Typage TypeScript et build Vite réussis.

## Modèles conservés

Les silhouettes annulées restent dans le dépôt : l'étiquette `modeles-animaux-affines-20261129` (commit 7e04ff46, version vérifiée des 56 espèces) et l'étiquette `modeles-animaux-brouillon-passage2-20261129` (second passage interrompu, non vérifié, branche `codex-animals2`). On peut les réappliquer en tout ou par espèce.

