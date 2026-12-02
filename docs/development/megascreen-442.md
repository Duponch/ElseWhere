# Télévision géante · schéma 442

`MegascreenTelevision` de `Buildings_Joy.xml` est un appareil distinct : emprise 3 × 1, 85 PV, masse 10 kg, puissance 450 W, facteur de plaisir 1,6, coût de définition 260 acier et 22 composants, travail de définition 80 000 ticks Core. Il est démontable et transportable en paquet. Sa définition ne porte ni catégorie Architecte ni prérequis de recherche : les commandes natives permettent d’installer un appareil acquis, sans inventer une construction disponible au joueur.

La zone géométrique de vision mesure sept cases de large et s’étend de deux à sept cases devant l’écran. Ses 42 cases ne représentent pas 42 réservations simultanées : `Jobs_Joy.xml` limite `WatchTelevision` à huit personnes. Les spectateurs doivent avoir une place réelle, assise ou debout, la vue dégagée, la même pièce et un écran alimenté. Le plaisir demeure nul pendant le trajet. Le repos médical consulte aussi cet appareil à partir de la place réelle du patient, selon `WatchBuildingUtility.CanWatchFromBed`.

L’import conserve le nom de définition, les trois cases de l’emprise, la rotation, l’identité et les états électriques. Il ne substitue plus une télévision cathodique. Les paquets suivent les chemins ordinaires de minification, transport et installation. Le travail actif `WatchTelevision` debout reprend sa place, son siège éventuel et son délai ; le parcours distinct du spectateur couché reste classé comme limite de reprise du repos médical.

Le meuble réutilise le producteur et le lot résidents des télévisions. Son dessin et son SVG sont originaux. Les tests de `tests/megascreen-442.test.ts` vérifient les définitions physiques, les quatre orientations, les places de vision, l’alimentation et le plaisir, le patient au lit, les relectures installées et minifiées, les refus historiques, le rendu et l’import.

Deux écarts plus anciens du parcours général de télévision ont été relevés pendant ce travail : la capacité de l’écran plat est calculée sur sa géométrie et les spectateurs de la télévision cathodique exigent encore un siège. Ils restent séparés de cette reprise du nouvel appareil.
