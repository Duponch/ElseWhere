# Schéma 598 — l’homme en noir (13 décembre 2026)

Quand le dernier colon debout tombe, Cassandra, Phoebe et Randy envoient dans Core un homme en noir qui rejoint aussitôt la colonie : c’est l’incident `StrangerInBlackJoin`, porté par leur composant `StorytellerComp_Triggered`. Il manquait à Elsewhere.

## Ce que fait Core (1.6.4871)

Classes lues : `StorytellerComp_Triggered` (`Notify_PawnEvent`), `StorytellerCompProperties_Triggered`, `IncidentQueue` (`IncidentQueueTick`), `QueuedIncident`, `Storyteller.TryFire`, `IncidentWorker.CanFireNow` (`FiredTooRecently`, `minGreatestPopulation`), `StoryState.Notify_IncidentFired`, `IncidentDef.ShouldIgnoreRecentWeighting`, `StatsRecord` (`greatestPopulation`, défaut 3 au chargement), `IncidentWorker_WandererJoin`, `PawnGenerator.GenerateGearFor`, `PawnApparelGenerator` (`GenerateStartingApparelFor`, `PostProcessApparel`), `PawnInventoryGenerator` (`GenerateInventoryFor`, `GiveRandomFood`), `PawnInventoryOption.GenerateThings`, `PawnWeaponGenerator.TryGenerateWeaponFor`, `PawnGenerator.PostProcessGeneratedGear`, `QualityUtility.GenerateQualityGeneratingPawn`, `GenCollection.TryRandomElementByWeight`, `Rand.RangeInclusive`. Données : `Storytellers.xml`, `Incidents_Map_Special.xml`, `PawnKinds_Special.xml`.

- **Déclencheur.** Un colon humain est mis à terre, meurt ou est enlevé, et aucune autre personne humaine du joueur hors prison (toutes cartes, caravanes et transporteurs compris) n’est debout. L’incident est alors mis en file 180 ticks plus tard, s’il pourrait partir tout de suite. À son tick, il est tenté une seule fois.
- **Conditions.** Carte de colonie du joueur ; 60 jours depuis le précédent ; la colonie a compté au moins trois colons un jour (`greatestPopulation`, qui vaut 3 pour une sauvegarde qui ne l’a pas) ; une case d’entrée au bord, découverte et reliée à la colonie. Catégorie spéciale : il n’entre pas dans les incidents récents.
- **La personne.** Née dans la faction du joueur, homme, capable de violence, travaux violents et de soin permis, 20 à 55 ans, histoires Offworld, Outlander ou Outsider, tir de 8 à 16, 5 % de dépendance chimique. Équipement : chemise à col, pantalon, cache-poussière, gilet pare-balles et chapeau de cow-boy, chacun dans une matière tirée selon sa fréquence, de bonne qualité (±1 rang), teints en gris très sombre ; cinq médicaments industriels ; repas pour 10 de nutrition (repas simple, raffiné ou de survie) ; revolver de bonne qualité (±1 rang), en parfait état. Il entre par le bord de la carte et une lettre positive l’annonce.

## Ce qui change pour le joueur

- Avec Cassandra ou Phoebe, quand plus personne ne tient debout dans la colonie (tous à terre, morts ou enlevés), un homme en noir arrive 18 ticks plus tard et rejoint la colonie. Il peut relever les blessés, les soigner et défendre la colonie.
- Il ne revient pas avant 60 jours, et jamais dans une colonie qui n’a jamais compté trois colons.
- Une lettre positive le présente, avec un éventuel lien familial avec un colon.

## Sauvegarde

- Nouveau champ de carte `strangerInBlack` (`src/sim/stranger-in-black-state.ts`) : flux aléatoire, plus grande population atteinte, « quelqu’un est debout » à la fin du dernier pas, date du dernier passage, tick de l’essai en file. Validation stricte dans `src/sim/stranger-in-black.ts` ; champ local de la carte (`secondary-site-save.ts`).
- Une partie 597 migre par le seul numéro. Le composant s’adopte au premier pas joué : la plus grande population vaut alors au moins 3 (défaut de Core au chargement d’une sauvegarde qui ne la connaît pas), sauf dans une partie neuve qui compte ses colons.

## Écarts restants

- Core reçoit un événement par personne (à terre, mort, enlevé, perdue avec sa carte). Elsewhere constate à la fin de chaque pas le passage de « quelqu’un est debout » à « personne n’est debout » : même moment pour la chute du dernier, mais pas de second essai si un colon déjà à terre meurt plus tard dans une colonie déjà tombée. La lecture se fait d’abord sur la carte ; toute la campagne n’est relue que si personne n’y est debout, et toutes les 100 ticks pour la plus grande population.
- La file de Core peut contenir plusieurs essais ; Elsewhere en garde un seul (un second essai dans les 18 ticks échouerait de toute façon sur les 60 jours, sauf si le premier a échoué).
- Les tirages suivent des flux propres au composant et à l’équipement, pas le flux global de Core. La case d’entrée est celle des arrivées d’Elsewhere (`arrivalEntry`). Nom choisi dans une courte liste de prénoms masculins d’Elsewhere.
- Core garde les 11 ou 12 repas en une seule pile au-delà de la limite de pile ; Elsewhere les répartit en piles de 10 au plus.
- La fin de partie de Core (« des voyageurs rejoignent la colonie » quand il ne reste personne, `GameEndedWanderersJoin`) reste absente : Elsewhere ne termine pas la partie quand la colonie est perdue.

## Vérification

- `tests/stranger-in-black.test.ts` : défaut de population d’une partie migrée, refus à moins de trois colons et pendant 60 jours, file à 18 ticks après la chute du dernier colon, aller-retour de sauvegarde puis mêmes pas, refus sous 598, arrivée de l’homme en noir (homme, 20 à 55 ans, tir 8 à 16, cinq vêtements sombres, revolver, cinq médicaments, 11 ou 12 repas), `validateWorld` vide, aucun envoi tant que quelqu’un est debout, validation stricte.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
