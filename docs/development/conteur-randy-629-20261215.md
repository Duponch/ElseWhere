# Randy Aléatoire, troisième conteur de Core (schéma 629)

Lot du 15 décembre, livré par l’agent des incidents. Il ajoute Randy Aléatoire (`Randy` dans `Storytellers.xml`) : profil de partie, calendrier d’incidents de `StorytellerComp_RandomMain` et des autres composants de son `StorytellerDef`, choix au menu de création de partie, import des parties RimWorld jouées avec lui, règles. Il compare aussi le calendrier de Cassandra et de Phoebe aux XML de Core et corrige l’écart trouvé.

Publié le 16 décembre 2026 avec les lots 617 à 631 : commit `324c59a77`, déploiement Cloudflare `715b7f82`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −0,1 %, ×6 +1,2 %, verdict « ok » aux deux vitesses avec deux paires.

## Ce qui change pour le joueur

- **Choix au menu de création** (page « Narrateur et aventure ») : « Cassandra Classique » reste le choix par défaut, « Randy Aléatoire » est un vrai bouton, avec sa description. Phoebe reste grisée (elle n’existe encore que par l’import). Les difficultés proposées sont celles de Cassandra : seul « Récit d’aventure » est jouable à la création, Randy n’en impose aucune autre. Le tutoriel garde son conteur ; son choix de fin de tutoriel ne propose encore que Cassandra.
- **Incidents sans cycle ni introduction** : pas de premier raid vers le jour 5, pas de cycle de grosses menaces, pas de visiteur d’introduction. À partir du jour 1 (plus un intervalle), toutes les 100 ticks (1 000 ticks de Core), un tirage décide si un incident arrive : un tous les 1,35 jour en moyenne. Sa catégorie est tirée au poids (divers 3,5, grosse menace 1,4, marchand orbital 1,1, arrivée d’une faction 2,4, petite menace 0,6, débris de vaisseau 0,22). Une catégorie qui ne peut rien lancer est écartée et le tirage reprend parmi les autres, jusqu’à six essais.
- **Grosse menace imposée, pas limitée** : `maxThreatBigIntervalDays 13` est un *plafond* : quand plus de 13 jours se sont écoulés depuis la dernière grosse menace, le prochain incident est une grosse menace. Rien n’empêche deux grosses menaces de se suivre (la consigne de l’agent parlait d’« au plus une par 13 jours », ce qui est faux : voir Core ci-dessous). La force d’une menace est la force habituelle de la colonie multipliée par un facteur de 0,5 à 1,5.
- **Ce qui vient du tirage de Randy** : tous les incidents divers (météo, éclipse, pannes, fléaux, caisses, animaux, chute de météorites, etc.), les raids et autres grosses menaces, les petites menaces (animal enragé isolé, 2 jours d’écart), les visiteurs, caravanes marchandes et voyageurs (poids 4 chacun), les marchands orbitaux, les débris de vaisseau. Les calendriers de Cassandra continuent de tourner en silence pour ne pas changer le format de sauvegarde, mais ne lancent plus rien.
- **Ce qui reste indépendant du tirage** : maladies (dès le premier intervalle, au lieu du jour 9 de Cassandra et du jour 12 de Phoebe), aides alliées (10 par an au lieu de 15), quêtes naturelles (espacées de 0,2 jour au lieu de 3), incidents de la planète (dès le jour 1 au lieu du jour 15), menaces des caravanes et des cartes temporaires (comme Cassandra), homme en noir (comme Cassandra et Phoebe).
- **Population** : les incidents qui dépendent de la population gardent au moins 0,2 de chance relative (Cassandra et Phoebe 0,05), comme `minIncChancePopulationIntentFactor` de Randy.
- **Import** : une sauvegarde RimWorld jouée avec Randy garde son profil, et sa dernière grosse menace (`storyState/lastThreatBigTick`, converti en ticks d’Elsewhere), pour que la grosse menace imposée après 13 jours ne soit pas perdue.
- **Page des règles** : règle « Randy Aléatoire » (domaine « Conteur et incidents »), valeurs lues dans le code, table des poids.

## Écart trouvé dans le calendrier de Cassandra et de Phoebe

Le premier tirage des maladies de Cassandra tombait sur le jour 9 lui-même ; Core saute un composant tant que `DaysPassedSinceSettleFloat <= minDaysPassed`, donc le premier tirage est un intervalle plus tard (jour 9 plus 100 ticks). Phoebe l’avait déjà (jour 12 plus 100 ticks). Corrigé pour toutes les parties, anciennes comprises : `FLU_FIRST_CHECK` vaut maintenant 54 100 ; un calendrier de maladies déjà adopté qui attendait le jour 9 est bloqué jusqu’au premier intervalle valide, et les anciennes sauvegardes (`nextCheck` 54 000) restent valides (`fluLegacyFirstCheck629`). Les autres paramètres relus dans les XML sont conformes (tableau ci-dessous, verrouillé par `tests/storyteller-table-629.test.ts`).

| Composant (Core) | Cassandra | Phoebe | Randy |
|---|---|---|---|
| ThreatBig `OnOffCycle` | min 11, 4,6 j actifs, 6 j de repos, écart 1,9, 1 à 2 menaces, raid imposé avant 20 j | min 13, 8 + 8, 1 menace | aucun (`RandomMain`) |
| ThreatSmall `OnOffCycle` | min 11, 4,6 + 6 | min 13, 8 + 8 | aucun (`RandomMain`) |
| `CategoryMTB` Misc (maison) | min 5, 4,8 j | min 5, 4,8 j | aucun (`RandomMain`) |
| `Disease` humaine et animale | min 9 | min 12 | min 0 |
| `RaidFriendly` | 15 par an, écart 0,4 | 15 par an | 10 par an |
| `TraderCaravanArrival`, `VisitorGroup`, `TravelerGroup` | min 5 / 3 / 1, 5 / 4 / 6 par an | idem | aucun (`RandomMain`) |
| `RandomQuest` (hors Royalty) | 10 j, écart 3 j | idem | 10 j, écart 0,2 j |
| `CategoryMTB` Misc (planète) | min 15, 15 j | idem | min 1, 15 j |
| `OnOffCycle` marchand orbital | 7 + 8 | idem | aucun (`RandomMain`) |

## Références de Core 1.6.4871

- `StorytellerComp_RandomMain.MakeIntervalIncidents` : `Rand.MTBEventOccurs(mtbDays 1,35, 60000, 1000)` (`mtbEventOccurs360` est l’équivalent), `ChooseRandomCategory` (`ThreatBig` imposée si `TicksGame - LastThreatBigTick > 60000 × maxThreatBigIntervalDays`, sinon tirage au poids de `categoryWeights` parmi les catégories non écartées), `GenerateParms` (`DefaultThreatPointsNow` × `randomPointsFactorRange` 0,5 à 1,5 si les points sont positifs), `TrySelectRandomIncident`, boucle de 6 catégories au plus.
- `StorytellerComp.IncidentChanceFinal` / `IncidentChanceFactor_PopulationIntent` : `max(popIntent + décalage de difficulté, minIncChancePopulationIntentFactor)`, donc 0,2 pour Randy.
- `StoryState.Notify_IncidentFired` : `LastThreatBigTick` (initial -1, sauvegardé sous `storyState/lastThreatBigTick` de la carte).
- `Storyteller.InitializeStorytellerComps` : les composants de `BaseStoryteller` (5 actifs) précèdent ceux du conteur ; l’indice du `RandomQuest` de Randy est 8 (13 une fois résolu), celui de `RaidFriendly` 4 (9), contre 15 (20) et 8 (13) pour Cassandra et Phoebe. Ces indices amorcent la graine des cycles d’`IncidentCycleUtility`.
- `Storytellers.xml` (def `Randy`) : `RandomMain` (tag `Map_PlayerHome`, `minDaysPassed` 1, `mtbDays` 1,35, `maxThreatBigIntervalDays` 13, `randomPointsFactorRange` 0,5 à 1,5, `minIncChancePopulationIntentFactor` 0,2, `skipThreatBigIfRaidBeacon`), poids 3,5 / 1,4 / 1,1 / 2,4 / 0,6 / 0,22 ; `Disease` `minDaysPassed` 0 ; `RaidFriendly` 10 par an, écart 0,4 ; `RandomQuest` `minSpacingDays` 0,2 ; `CategoryMTB` Misc de la planète `minDaysPassed` 1 ; pas de `ClassicIntro`, de `OnOffCycle`, de `ShipChunkDrop`, de `FactionInteraction` marchand, visiteur ou voyageur.

## Mise en œuvre

- `GameProfile.storyteller` reçoit `'randy-partial'` (validé strictement à partir du schéma 629, refusé en dessous). **Schéma 629 = le champ `randyMain629` du monde et la valeur de profil.** Aucun changement de schéma n’a été lancé (le numéro était réservé).
- `src/sim/randy-main-state-629.ts` (sans import des incidents, pour le sérialiseur) : état `RandyMain629` (flux propre, prochain intervalle, intervalles lus, tirages réussis, incidents lancés par catégorie, dernière grosse menace, dernier animal enragé), constantes, validateur strict fermé et borné par le temps joué.
- `src/sim/randy-main-629.ts` : adoption au premier pas joué (jamais au chargement : aucun intervalle passé n’est rejoué), `advanceRandyMain629` (un comparatif par tick, un tirage par intervalle), `chooseRandyCategory629`, résolveurs par catégorie qui réutilisent les incidents existants : `fireRandyMisc629` (`cassandra-misc.ts`, loterie des incidents divers), `fireRandyThreatBig629` (`raids.ts` : le raid par la même mise en œuvre que Cassandra, `launchHomeRaid`, sans raid imposé), `startSmallAnimal629` (`cassandra-small.ts`), `fireRandyOrbital629` (`orbital.ts`), `fireRandyArrival629` (`visitors.ts`), `fireShipChunkDrop`.
- Calendriers de Cassandra rendus muets pour Randy sans changer leur format : raids, petites menaces, débris, visiteurs et caravanes, marchand orbital, incidents divers et de la planète consomment leurs créneaux sans rien lancer ; leurs validateurs acceptent les bornes de Randy (`miscFirstCheck629`, `miscIntroTick629`, `worldFirstCheck629`, `homeRaidFloor629`).
- Création : `createGeographicNewGame256` reçoit `storyteller:'randy'` et naît avec le profil, donc tous les calendriers adoptés ensuite sont ceux de Randy ; message `world-draft-start` et contexte de `WorldCreationCallbacks256.start`. Import : `importRandyMain629` (`import-clock.ts`), `readCoreQuestCycle446` accepte `Randy`.
- Interface : page de choix du narrateur (`native-front.ts`, `native-front-presentation.ts`), libellé « Randy Aléatoire » du panneau de menu.

## Restes

- Une grosse menace tirée dont le raid ne trouve aucune faction ennemie ou aucune entrée consomme l’intervalle au lieu de passer à une autre catégorie (Core essaie les autres catégories) ; elle compte comme lancée.
- Le choix du conteur après le tutoriel ne propose que Cassandra ; la fenêtre de création de l’ancien menu DOM (`front-menu.ts`) garde Randy grisé.
- Le tirage de Randy est calé sur la carte de la colonie ; les cartes temporaires et les caravanes gardent les composants communs à tous les conteurs (comme Cassandra).
- `skipThreatBigIfRaidBeacon` est couvert par le refus de grosse menace près d’une balise de raid déjà en place pour tous les conteurs.

## Tests

- `tests/randy-main-629.test.ts` : profil et adoption, premier intervalle (jour 1 plus un), poids des catégories, catégorie écartée, grosse menace imposée après 13 jours (et non limitée), délai moyen de 1,35 jour, 120 jours du calendrier sur une vraie colonie (toutes les catégories lancées, jamais un incident sans grosse menace imposée après 13 jours), rejeu octet pour octet, une vraie grosse menace jouée par le moteur puis sauvegardée et reprise, refus strict du champ et du profil sous le schéma 629, import (profil et dernière grosse menace).
- `tests/storyteller-table-629.test.ts` : les paramètres des trois conteurs contre le tableau de Core ci-dessus.
- Tests existants mis à jour : `tests/native-front-home-story-catalogue.test.ts` (choix de Randy), `tests/natural-quests-446.test.ts` (Randy lisible), `tests/scenarios/malaria-geography-v454.ts` (premier tirage de maladie dérivé de `FLU_FIRST_CHECK`).

Résultats du 17 décembre : les tests du lot, ceux des domaines touchés (incidents, visiteurs, caravanes, raids, import, menu, règles, registre des personnes) et `tests/migration-final-validation.test.ts` passent. Machine chargée, des cas longs ont dépassé leur minuteur (paludisme v454, loterie 341, départ d’un visiteur, campagnes des Éclaircies des tests 331 et 332) ; relancés seuls avec un minuteur plus large, tous passent.
