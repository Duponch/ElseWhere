# Schéma 594 — âges des personnes proposées, morsures du demi-dévoré, repas des visiteurs (13 décembre 2026)

Ce lot traite trois restes de la [note 591](captifs-naissances-591-20261213.md) : les naissances sans type de Core, le demi-dévoré des caissons anciens et la nourriture des personnes de passage.

## Ce que fait Core (1.6.4871)

- **Personnes proposées.**
  - L’arrivée spontanée et le voyageur qui rejoint (`WandererJoin`, `Incidents_Map_Misc.xml`) naissent en `Villager`.
  - Le réfugié des quêtes naît en `SpaceRefugee`.
  - `GenerateRandomAge` leur applique les bornes d’âge et le cryptosommeil de leur type (règle détaillée dans la note 591) : 5 % pour `Villager`, 100 % pour `SpaceRefugee`.
- **Demi-dévoré** (`ThingSetMaker_MapGen_AncientPodContents.GenerateHalfEatenAncient`).
  - Un `AncientSoldier` complet, équipé, reçoit `Rand.Range(6, 10)` morsures de `Rand.Range(3, 8)` points. Les bornes hautes sont exclues : 6 à 9 morsures de 3 à 7 points, et non 6 à 10 et 3 à 8 comme l’écrivait la note 591.
  - Chaque morsure (`DamageWorker_Bite`) choisit une partie extérieure au hasard, pondérée par sa couverture. L’armure portée l’atténue (tranchant, sans pénétration) et s’use. Le trait Coriace divise les dégâts.
  - Rien ne force la personne à terre : selon les morsures, elle reste debout, tombe ou, rarement, meurt.
- **Visiteurs et marchands.**
  - Leur devoir (`Defend`, `LordToil_DefendPoint`) passe par `SatisfyBasicNeedsAndWork`, donc par `JobGiver_GetFood`.
  - `FoodUtility.TryFindBestFoodSourceFor` donne d’abord, sans condition, la nourriture de leur inventaire ; à défaut, ils cherchent sur la carte, nourriture de la colonie comprise.
  - Ils n’ont pas de politique alimentaire (seuls les humains du joueur en ont une).
  - `IsForbidden(Thing, Faction)` est faux pour une faction autre que celle du joueur : ils ignorent ses marques d’interdiction.
- **États mentaux.** `ForbidUtility.CaresAboutForbidden` est faux pour une personne en état mental : elle ignore les marques d’interdiction.

## Ce qui change dans Elsewhere, à partir de 594

- **Âges des personnes proposées** (`background-generation.ts`, `core-kind-age-591.ts`).
  - L’arrivée spontanée, le voyageur qui rejoint et le réfugié des quêtes reçoivent les règles d’âge de leur type avant le tirage de leurs histoires.
  - Leur âge chronologique compte leurs années de cryptosommeil : presque toujours pour le réfugié spatial, une fois sur vingt pour le villageois.
  - L’offre montre cet âge avant l’arrivée. Les tirages sont privés : l’âge biologique, les histoires, les traits et les compétences ne bougent pas.
- **Demi-dévoré** (`ancient-half-eaten-594.ts`, `functional-ancient-population-256.ts`).
  - Il reçoit les morsures de Core sur son corps équipé, au lieu des contusions qui le couchaient toujours. Les morsures que l’armure divise deviennent des contusions, comme dans Core.
  - Il sort du caisson debout, à terre ou mort, et ses morsures saignent dès l’ouverture (le caisson fige l’horloge médicale jusque-là).
  - Ses vêtements portent l’usure des morsures.
  - Tout se tire sur le flux privé de la personne : le flux de génération de la carte reste exactement celui de 593.
- **Visiteurs et marchands.**
  - Une fois leurs propres vivres épuisés, ils mangent la nourriture de la colonie quand ils ont faim, sans politique alimentaire, et ignorent les marques d’interdiction (`visitors.ts`, `prison-food.ts`, `captive-food-591.ts`).
  - Ils ne commencent un repas que pendant le séjour du groupe : le devoir de départ de Core (`ExitMapBest`) n’en comprend pas. Un visiteur ne quitte pas la carte au milieu d’un repas, comme avant.
  - Adaptation : un marchand avec qui un colon négocie ne part pas manger pendant l’échange, comme il ne part pas se promener.
- **États mentaux.** Une personne en état mental prend la nourriture interdite qu’elle trouve (`captive-food-591.ts`). Une crise de boulimie le faisait déjà.

## Journal des événements plein

- Le rejeu du siège de Yes a trouvé une sauvegarde refusée (« Invalid event log. ») : une fausse couche d’animal ajoutait une 81e entrée au journal sans le couper à 80. La partie restait impossible à enregistrer jusqu’au prochain avis.
- Un balayage de tous les ajouts au journal en a trouvé cinq sans la coupe : fausse couche (`animal-miscarriage-407.ts`), sortie d’un banni (`pawn-banish-exit-378.ts`), mort d’un arbre déraciné (`tree-transfer.ts`), avis du monde des caravanes (`group-world-ownership-259.ts`) et annonce du scénario de rencontre (`encounter-scenario.ts`). Ils gardent désormais les 80 dernières entrées, comme tous les autres.
- Sans garde de schéma : le journal ne pèse sur aucun choix de la simulation, et l’état coupé est celui que produisait l’avis suivant. Core n’a pas de journal plafonné qui bloque la sauvegarde : le plafond est propre à Elsewhere.

## Écarts avec Core et restes

- **Courbe d’âge.** L’âge biologique reste tiré par l’échantillonneur adulte d’Elsewhere (18 à 99 ans). La courbe humaine de Core admet aussi 14 à 17 ans. Le changer modifierait toutes les personnes générées : chantier à part, à mesurer sur une campagne.
- **Scénario de rencontre armée.** Ce scénario n’existe pas dans Core, et sa sentinelle n’a pas de type de Core.
- **Personnes de passage sans faction de Core.** Les marques d’interdiction de cellule ou de zone ne concernent que les gens du joueur, comme dans Core.

## Sauvegarde

- Aucun champ nouveau. Une partie en 593 migre par le seul numéro.
- Les règles sont gardées par `Number(w.schemaVersion) >= 594` (`SCHEMA_594` de `src/sim/schema-594.ts`).

## Vérification

`tests/naissances-passages-594.test.ts` :
- sur 400 identités : réfugié spatial presque toujours passé par le cryptosommeil, villageois environ une fois sur vingt ; âge biologique et histoires identiques à 593, aucun cryptosommeil en 593 ;
- sur 160 graines de demi-dévoré :
  - flux de la carte et butin identiques à 593 ;
  - fiches médicales valides, morsures seulement ;
  - certains restent debout, d’autres tombent, et des vêtements sont usés ;
  - en 593, toujours les contusions qui le couchent ;
- règle des marques d’interdiction par type de personne, en 594 et en 593 ;
- un visiteur affamé sans vivres mange un repas interdit de la colonie, sauvegarde en plein repas comprise ; en 593, il n’y touche pas.

`tests/captifs-naissances-591.test.ts` vérifie le demi-dévoré de 591 à 593.

`tests/animal-policies-407.test.ts` vérifie qu’une fausse couche sur un journal plein garde 80 entrées.

## Publication

Publié le 13 décembre 2026 avec les lots 590 à 597 : commit `19a6c2659`, déploiement Cloudflare `5152b167`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur le commit `99f94b132` (lot 596) : ×1 −5,3 %, ×6 +4,5 %, verdict « ok » aux deux vitesses avec quatre paires.
