# Schéma 597 — chute de débris de vaisseau (13 décembre 2026)

Les débris de vaisseau (`ShipChunk`) n’existaient qu’au départ du scénario « Atterrissage en catastrophe ». Le conteur de Core en fait aussi tomber pendant la partie : c’est l’incident `ShipChunkDrop`, que Cassandra et Phoebe portent dans leur composant `StorytellerComp_ShipChunkDrop`. Il manquait à Elsewhere.

## Ce que fait Core (1.6.4871)

Classes lues : `StorytellerComp_ShipChunkDrop`, `IncidentWorker_ShipChunkDrop`, `Storyteller` (`StorytellerTick`, `MakeIncidentsForInterval`, `TryFire`), `IncidentWorker.CanFireNow`, `StoryState.Notify_IncidentFired`, `CellFinderLoose.TryFindSkyfallerCell`, `CellFinder.TryFindRandomCellNear`, `SkyfallerUtility.CanPossiblyFallOnColonist`, `Skyfaller` (`SpawnSetup`, `HitRoof`, `Impact`, `SpawnThings`), `GenPlace.TryFindPlaceSpotNear`, `GenSpawn.CanSpawnAt`, `Rand.MTBEventOccurs`, `GenCollection.RandomElementByWeight`. Données : `Incidents_Map_Special.xml`, `Storytellers.xml`, `Ethereal_Skyfallers.xml` (`ShipChunkIncoming`), `Buildings_Exotic.xml` (`ShipChunk`).

- **Fréquence.** Toutes les 1 000 ticks de Core, un tirage `MTBEventOccurs` sur un temps moyen de 20 jours la première année, puis 40, 80 et 135 jours à 2,75 ans (courbe sur les années de jeu). Aucun tirage au tick 0. Ni poids, ni population, ni délai de reprise : seule la case d’atterrissage peut l’empêcher.
- **Case d’atterrissage.** `CanFireNow` cherche une fois (le second contrôle de `TryFire` lit le résultat mis en cache pour ce tick), puis `TryExecuteWorker` cherche de nouveau. Recherche autour du centre de la carte dans un carré qui couvre toute la carte : vingt essais au hasard, puis toutes les cases dans l’ordre de deux listes de coordonnées mélangées. La case de 2×2 doit être découverte, praticable debout, sur un sol qui porte une construction légère, sans toit épais, sans objet, bâtiment ni autre chute en cours, à 10 cases au moins du bord, et sans colon à moins de 14 cases (le débris explose).
- **Nombre.** Un tirage pondéré : 1 débris (poids 1), 2 (0,95), 3 (0,7) ou 4 (0,4). Les trois derniers poids baissent jusqu’au dixième au cours des 1,2 premières années. Les débris suivants tombent à 5 cases au plus du premier.
- **Chute.** Chaque débris tombe pendant 120 à 200 ticks de Core. Il crève le toit 15 ticks avant l’impact. À l’impact : explosion de type Bombe, rayon 2, 25 dégâts (50 × 0,5, `GenMath.RoundRandom` lit un tirage), qui épargne le débris. Le débris est posé à sa case, ou à la plus proche des trois passes radiales de `GenPlace`.
- **Message.** Un message neutre, pas de lettre. L’incident entre dans la liste des incidents récents de la carte (il n’est pas exclu de la pondération).

## Ce qui change pour le joueur

- Avec Cassandra ou Phoebe, des débris de vaisseau tombent de temps en temps près du centre de la carte, loin des colons : environ un épisode tous les 20 jours au début, puis de plus en plus rarement.
- Un message l’annonce. Chaque débris explose à l’impact (petite explosion qui blesse ce qui se trouve à 2 cases et abîme plantes et bâtiments), puis reste au sol.
- Comme ceux du départ, il se démonte pour récupérer de l’acier et des composants (coût de Core : 40 aciers, 11 composants), ralentit le passage et enlaidit la pièce.
- La chute d’un débris occupe sa case : une météorite ne peut pas tomber dessus pendant sa chute, et inversement.

## Sauvegarde

- Nouveau champ de carte `shipChunkDrop` (`src/sim/ship-chunk-drop-state.ts`) : le flux aléatoire du composant et les débris en vol (date de naissance, date d’impact, toit crevé, case). Validation stricte dans `src/sim/ship-chunk-drop.ts` ; champ local de la carte (`secondary-site-save.ts`).
- Nouveau marqueur `shipChunkDrop` des vagues d’explosion (`bomb-state.ts`) : rayon 2, 25 dégâts (`bomb-system.ts`), source réservée juste avant la vague, débris parmi les cibles déjà touchées.
- Nouvel identifiant `ship-chunk-drop` dans la liste des incidents récents, refusé sous le schéma 597.
- Une partie 596 migre par le seul numéro : le composant s’adopte au premier pas joué, sans tirage rétroactif.

## Écarts restants

- Le hasard de Core est un flux global ; Elsewhere tire d’un flux propre au composant, sauvegardé. Le tirage `RoundRandom` des dégâts lit le flux de santé de la carte, comme la météorite.
- La pose à l’impact simplifie `PlaceSpotQualityAt` : une case est utilisable ou non (pas de rang « mauvais » ni de test de pièce). Elsewhere n’écrase pas un bâtiment déjà présent : le débris va à la case libre la plus proche, et un message le dit s’il n’en trouve aucune.
- Les chutes en cours d’autres sources (capsules de marchandises, raids en capsules, livraisons orbitales) ne bloquent pas encore la case d’atterrissage ; seules les météorites, les fragments de vaisseau et les capsules du départ le font.
- Le débris en vol n’a pas de rendu propre : seul l’impact se voit (explosion, puis débris).
- L’import d’une sauvegarde RimWorld ne reprend pas un `ShipChunkIncoming` en vol.

## Vérification

- `tests/ship-chunk-drop.test.ts` : courbe et nombre, case d’atterrissage (bord, colons, bâtiment, objet, toit épais, chute en cours), incident sur une vraie colonie, aller-retour de sauvegarde puis 25 pas identiques, refus sous 597, explosion de Core (rayon 2, 25 dégâts, débris épargné), démontage commandé, `validateWorld` vide, tirage du composant toutes les 100 ticks et jamais au tick 0.
