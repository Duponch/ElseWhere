# Télévision géante · schéma 442

`MegascreenTelevision` dans `Buildings_Joy.xml` occupe 3 × 1 cases, possède 85 PV, pèse 10 kg et consomme 450 W. Son facteur de plaisir vaut 1,6. La définition chiffre ses matériaux à 260 unités d’acier et 22 composants, et son travail à 80 000 ticks Core. Le joueur peut démonter, transporter et installer un appareil acquis, comme dans Core.

La zone géométrique de vision mesure sept cases de large et s’étend de deux à sept cases devant l’écran. `Jobs_Joy.xml` limite à huit le nombre de spectateurs qui se partagent ces cases. Les spectateurs doivent avoir une place réelle, assise ou debout, la vue dégagée, la même pièce et un écran alimenté. Le plaisir commence sur place. Le repos médical consulte aussi cet appareil à partir de la place réelle du patient, selon `WatchBuildingUtility.CanWatchFromBed`.

L’import conserve le nom de définition, les trois cases de l’emprise, la rotation, l’identité et les états électriques. Les paquets suivent les chemins ordinaires de minification, transport et installation. Le travail actif `WatchTelevision` debout reprend sa place, son siège éventuel et son délai. La reprise du spectateur couché reste ouverte.

Le meuble réutilise le producteur et le lot résidents des télévisions. Son dessin et son SVG sont originaux. Les tests de `tests/megascreen-442.test.ts` vérifient les définitions physiques, les quatre orientations, les places de vision, l’alimentation et le plaisir, le patient au lit, les relectures installées et minifiées, les refus historiques, le rendu et l’import.

Les anciens parcours de télévision conservent deux adaptations. La capacité de l’écran plat est calculée sur sa géométrie et les spectateurs de la télévision cathodique utilisent toujours un siège.
