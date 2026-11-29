# Silhouettes animales — 29 novembre 2026

Les recettes de référence assemblaient essentiellement des boîtes. Les 56 modèles du jeu utilisent maintenant des profils de sections qui dessinent la cage thoracique, le ventre et la croupe de chaque espèce. Le cochon a un ventre plein et un groin court, le sanglier des épaules hautes et un museau descendant. Le cheval a une croupe biseautée et une encolure inclinée. Le dromadaire a une bosse effilée, la tortue une seule carapace bombée. Les ailes sont pliées en huit triangles et les queues articulées en plusieurs boîtes partagent une peau continue. Les facettes restent plates. Les pigments, les motifs et les deux jeux de coordonnées de peinture suivent les pièces anatomiques.

Les attaches des pattes courtes et des ailes sont recalées sur la surface sculptée à la préparation. Les pivots de pose, les masques cliniques, les lots d’instances et la mise à l’échelle par âge sont réutilisés. La cargaison est recalée sur les facettes du dos par le calcul existant. Les yeux vivants et les croix des cadavres utilisent des faces de papier. La simulation et le schéma sont inchangés.

**Contrôle visuel.** 56 gros plans avant et 56 après dans Chrome WebGPU, dans les Éclaircies préparées avec un adulte présenté à la fois et les mêmes caméras. Quatre planches comparatives dans `tmp/ui-polish/animals-final-comparison/`. Les dernières vues du rat, de l’iguane, du canard et du cobra confirment les raccords en pose de repos, de trois quarts.

**Tests.** Typage TypeScript, build Vite et 77 tests ciblés réussis. Ils couvrent les références, les attaches, les masques des cadavres, la peinture, la croissance et la cargaison. Le contrôle historique de libération du maillage humain dans `origami-animal-pawn-geometry` échoue aussi sur `3fce4f94`.

**Coût.** La sculpture est compilée une fois par modèle et par mode d’usure. Aucun calcul par image ni appel de dessin ajouté. Pour un exemplaire de chaque espèce, les corps vivants passent de 13 528 à 13 526 triangles. Le maillage complet stocké, avec les deux états des yeux, passe de 16 216 à 13 974 (−13,8 %). L’usure Gouache optionnelle passe de 53 576 à 47 360 triangles (−11,6 %). En vue Chrome stabilisée, la scène préparée produit huit appels au dessin par espèce. Les soumissions d’ombre occasionnelles ajoutent six appels dans les deux versions. Les chiffres géométriques décrivent le travail soumis, sans extrapolation en millisecondes. Certaines espèces gagnent des facettes, jusqu’à 44 triangles visibles sur un dromadaire vivant. Le coût d’une colonie dépend donc de sa composition.

Les 56 espèces correspondent au registre jouable et à l’atelier. La poule possède une recette de référence isolée et la vache est absente de ce registre. Les captures ne couvrent pas tous les angles ni toutes les poses.

## Triangles par espèce

« Corps » inclut les deux états des yeux. « Vivant » exclut les croix, comme le fait le lot d’animaux vivants.

| Espèce | Corps | Vivant | Espèce | Corps | Vivant |
| --- | ---: | ---: | --- | ---: | ---: |
| alpaga | 300 → 264 | 252 → 256 | husky | 312 → 268 | 264 → 260 |
| âne | 288 → 244 | 240 → 236 | iguane | 156 → 136 | 108 → 128 |
| autruche | 168 → 152 | 120 → 144 | labrador retriever | 312 → 268 | 264 → 260 |
| bison | 296 → 268 | 248 → 260 | lièvre | 208 → 188 | 160 → 180 |
| boomalope | 312 → 260 | 264 → 252 | lièvre des neiges | 208 → 188 | 160 → 180 |
| boomrat | 312 → 252 | 264 → 244 | loup arctique | 412 → 284 | 364 → 276 |
| bouquetin | 288 → 252 | 240 → 244 | loup sylvestre | 416 → 300 | 368 → 292 |
| canard | 180 → 172 | 132 → 164 | lynx | 288 → 252 | 240 → 244 |
| capybara | 172 → 168 | 124 → 160 | mégapareux | 292 → 256 | 244 → 248 |
| caribou | 396 → 352 | 348 → 344 | mégaraignée | 204 → 172 | 156 → 164 |
| casoar | 180 → 164 | 132 → 156 | mégascarabée | 228 → 196 | 180 → 188 |
| cerf | 464 → 420 | 416 → 412 | mufalo | 352 → 308 | 304 → 300 |
| chat | 344 → 310 | 296 → 302 | ours polaire | 308 → 248 | 260 → 240 |
| cheval | 288 → 260 | 240 → 252 | panthère | 288 → 264 | 240 → 256 |
| chèvre | 380 → 306 | 332 → 298 | rat | 304 → 256 | 256 → 248 |
| chinchilla | 184 → 168 | 136 → 160 | raton laveur | 248 → 232 | 200 → 224 |
| cobra | 128 → 120 | 80 → 112 | renard arctique | 400 → 284 | 352 → 276 |
| cochon | 380 → 328 | 332 → 320 | renard roux | 416 → 300 | 368 → 292 |
| cochon d’Inde | 184 → 168 | 136 → 160 | rhinocéros | 292 → 284 | 244 → 276 |
| couguar | 288 → 264 | 240 → 256 | sanglier | 288 → 268 | 240 → 260 |
| dindon | 196 → 176 | 148 → 168 | singe | 424 → 374 | 376 → 366 |
| dromadaire | 312 → 316 | 264 → 308 | spélopède | 204 → 172 | 156 → 164 |
| écureuil | 184 → 168 | 136 → 160 | thrumbo | 308 → 280 | 260 → 272 |
| éléphant | 364 → 340 | 316 → 332 | tortue | 156 → 124 | 108 → 116 |
| émeu | 168 → 152 | 120 → 144 | wapiti | 444 → 400 | 396 → 392 |
| fennec | 416 → 300 | 368 → 292 | warg | 344 → 284 | 296 → 276 |
| gazelle | 316 → 272 | 268 → 264 | yak | 296 → 268 | 248 → 260 |
| grizzli | 308 → 248 | 260 → 240 | yorkshire terrier | 312 → 256 | 264 → 248 |
