# Raids qui enlèvent et volent, départ satisfait (schéma 647)

Lot du 19 décembre, confié à l’agent des raids. Branche n° 4 de la [carte des priorités](priorites-20261219.md).

Publié le 22 décembre 2026 avec les lots 638 à 649 : commit `22b1d5959`, déploiement Cloudflare `7b49a06e`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`.

Avant ce lot, un raid sur la carte de la colonie ne faisait qu’attaquer : il ne repartait qu’après de lourdes pertes, à l’expiration de son délai ou quand tous les colons étaient à terre (« les victimes restent sur place »). L’enlèvement de Core existait depuis le schéma 261, mais seulement pour les raids des caravanes et des cartes temporaires. Le raid de la colonie suit maintenant le `LordJob_AssaultColony` de Core : il enlève, il vole, il repart satisfait des dégâts et il s’en va si sa faction cesse d’être hostile.

## Ce que le joueur voit changer

- **Un raid repart satisfait des dégâts.**
  - À sa naissance, le raid tire une part entre 25 et 35 % et mesure la santé de la colonie : points de vie de ses bâtiments, plus 100 par colon libre en pleine santé (moins s’il est blessé).
  - Chaque dégât porté à un bâtiment de la colonie (balles, explosions, mêlée, feu sur un mur) ou à un colon (balles, explosions, mêlée) s’ajoute.
  - Quand le total dépasse cette part de la santé, et au moins 900 points, le message « Les assaillants de X sont satisfaits des dégâts et repartent. » paraît et tout le groupe gagne le bord.
- **Un raid enlève un colon à terre.**
  - Après 300 tics de jeu sans blessure dans le groupe, toutes les 120 tics, le raid regarde si un de ses membres a un colon à terre à moins de 8 cases, hors de combat dangereux.
  - Le groupe annonce l’enlèvement ; les membres proches vont prendre la victime (jusqu’à 18 cases), la portent sur l’épaule et filent par le bord. Les autres couvrent leur retrait pendant 1 200 tics, puis tous fuient.
  - Le joueur peut abattre ou faire tomber le ravisseur : la victime retombe sur place.
  - Un colon emporté hors de la carte est retenu par la faction des pillards (lettre « Enlèvement : X », souvenirs de noces retirés au conjoint, adaptation du conteur à la perte d’un colon, ses travaux libérés) ; il peut rejoindre cette faction avec le temps, comme depuis le schéma 261.
- **Un raid vole des objets de valeur.**
  - À sa naissance, le raid tire un seuil entre 2 et 10 fois la somme des puissances de combat de ses membres (100 au moins chacune).
  - Après 300 tics sans blessure, toutes les 120 tics, il additionne, pour chaque membre debout, l’objet le plus cher à moins de 7 cases (pile au sol accessible, non brûlante, valant au moins 320 d’argent). Au-delà du seuil, le message « Les assaillants de X se mettent à voler des objets de valeur et couvrent leur retrait. » paraît.
  - Pendant 1 200 tics, les membres qui ont un objet à voler et ne sont pas en combat dangereux s’en chargent, les autres continuent l’assaut ; ensuite tous volent ou fuient.
  - Un voleur va à l’objet le plus cher à 12 cases, prend la pile entière ou ce qu’il peut porter (sa capacité divisée par le volume de l’objet), puis file par le bord. Le journal dit « X quitte la carte en emportant … (volé) ».
  - Le joueur peut l’arrêter : à terre ou mort, le voleur lâche l’objet.
- **Un raid dont la faction cesse d’être hostile s’en va** (paix signée, cadeau qui fait remonter la bonne volonté), y compris pendant qu’il se regroupe avant l’assaut. Ce n’était vrai jusqu’ici que pour l’import d’une partie RimWorld.
- **Un raid ne repart plus parce que tous les colons sont à terre** : comme dans Core, il reste pour enlever et voler. Les raids qui n’ont pas ce Lord (sièges, mécanoïdes, raids du réacteur du vaisseau, raid du tutoriel, raids des caravanes et des cartes temporaires) gardent leur comportement.

- **Correction trouvée en chemin** : une personne retenue hors de la carte (colon enlevé, prisonnier d’une faction) qui avait deux blessures de même priorité et de même gravité arrêtait la simulation au moment de ses soins automatiques (« Native equal-priority tend order is not represented »). Le tri suit maintenant `List<T>.Sort` de .NET appelé par `TendUtility.SortByTendPriority` (échange simple à deux, réseau de trois comparaisons à trois, insertion stable de quatre à seize), ce qui donne l’ordre de Core sans erreur (`world-pawn-auto-tend-256.ts`).

## Références de Core lues (1.6.4871)

- `LordJob_AssaultColony.CreateGraph` : `AssaultTimeBeforeGiveUp` (26 000 à 38 000 tics, déjà là), `Trigger_FractionColonyDamageTaken` avec `FloatRange(0.25, 0.35)` et `minDamage` 900 depuis le toil d’assaut, `Trigger_KidnapVictimPresent`, `Trigger_HighValueThingsAround`, `Trigger_BecameNonHostileToPlayer` ; les messages `MessageRaidersSatisfiedLeaving`, `MessageRaidersKidnapping`, `MessageRaidersStealing`, `MessageRaidersLeaving`. `canKidnap` et `canSteal` sont vrais pour l’assaut direct, l’assaut intelligent, l’attente puis l’assaut et les percées ; `LordJob_Siege` et les mécanoïdes ne les ont pas.
- `Trigger_FractionColonyDamageTaken` et `DamageWatcher.Notify_DamageTaken` : seuls les objets de la faction du joueur comptent ; `Lord.initialColonyHealthTotal` vaut `WealthWatcher.HealthTotal` (points de vie des bâtiments artificiels du joueur plus `round(SummaryHealthPercent × 100)` par colon libre).
- `LordJob_Steal`, `LordToil_StealCover`, `Trigger_TicksPassedAndNoRecentHarm(1200)`, `LordToil_DoOpportunisticTaskOrCover` (révision toutes les 181 tics), `JobGiver_Steal` (rayon 12), `JobGiver_ExitMapBest` (200 tics), `StealAIUtility` (`MinMarketValueToTake` 320, rayon 7, seuil `Σ max(combatPower, 100) × Rand(2, 10)` avec la graine du Lord, priorité `MarketValue × stackCount`, refus des objets en feu et des objets réservés).
- `LordJob_Kidnap`, `KidnapAIUtility.TryFindGoodKidnapVictim`, `KidnappedPawnsTracker.Kidnap` : repris du lot 261 (`caravan-kidnap-lord-261.ts`, `caravan-kidnap-261.ts`, `caravan-map-exit-261.ts`).
- `IncidentWorker_RaidEnemy.GenerateRaidLoot`, `RaidLootDistributor`, `ThingSetMaker_MarketValue` et les `raidLootMaker` des factions : lus, pas portés (voir plus bas).

## Code

- `src/sim/raid-assault-647.ts` : le Lord d’assaut (`AssaultLord647`), sa naissance dans `createRaidGroup`, la santé de la colonie, le seuil de vol, les dégâts comptés, le départ satisfait et le départ pacifique.
- `src/sim/raid-steal-647.ts` : le sous-graphe de vol (déclencheur, couverture, devoirs) et le travail du voleur (approche, prise en main, sortie).
- `src/sim/raid-assault-save-647.ts` : validation stricte.
- Branchements : `raids.ts` (départs, message de vol, sortie avec le butin), `raid-behavior.ts`, `temp-map-raids-261.ts` (la source d’enlèvement inclut le raid de la colonie hors regroupement et hors vol), `caravan-kidnap-lord-261.ts` (dernière blessure du Lord, fin du vol à terre), `caravan-map-exit-261.ts` et `caravan-map-exits-261.ts` (sortie du ravisseur vers la faction, lettre), dégâts dans `thing-damage.ts`, `barriers.ts`, `bullet-damage.ts`, `bomb-medical.ts`, `living-melee.ts`.
- Règle « Raids qui enlèvent, volent ou repartent satisfaits » dans `src/rules/domains/danger.ts`.

## Sauvegarde

Deux champs nouveaux, gardés par `Number(w.schemaVersion) >= 647` et refusés en dessous : `RaidGroup.assault647` et `RaiderState.steal647` ; les raisons de départ `satisfied` et `non-hostile` ne sont admises que pour un groupe qui a ce Lord. `asOldSchema` les retire en dessous de 647. Une ancienne partie garde ses raids en cours sans ce Lord ; les raids suivants l’ont.

## Écarts et restes

- **Butin des pillards absent** : Core donne à chaque raid humain des biens tirés par `raidLootMaker` (argent, médicaments, drogues, rations, jade selon la faction) selon les points du raid (`raidLootValueFromPointsCurve`, facteur de la difficulté, nul pour un siège) et les répartit entre les membres les plus forts. Il faut d’abord porter `ThingSetMaker_MarketValue` et `ThingSetMakerByTotalStatUtility`, ce qui dépasse ce lot. Le réglage `raidLootPointsFactor` de la difficulté existe déjà (lot 646).
- Les dégâts du feu sur les colons, des animaux de la colonie et de ses véhicules ne comptent pas pour le départ satisfait ; le feu sur un bâtiment compte.
- Les pensées « colon perdu » de Core (`PawnDiedOrDownedThoughtsUtility` sur un enlèvement) ne sont pas données aux autres colons, comme pour l’enlèvement des caravanes du lot 261.
- Le voleur range l’objet volé dans son inventaire au lieu de le tenir dans les bras (`carryTracker` de Core) : il part avec son équipement et tombe avec son inventaire s’il est abattu, mais il n’est pas dessiné dans ses mains.
- Les cadavres et les objets portés par une personne ne sont pas volés ; seuls les tas au sol le sont.
- Le danger d’un voleur ou d’un ravisseur (`InDangerousCombat`) reste l’adaptation du lot 261 : tout ennemi debout à moins de 12 cases dans la même pièce.
- Les tics sont comptés par pas de dix tics de Core (contrôles à 120 et 181 tics arrondis au pas).
- Un raid mécanoïde n’enlève ni ne vole, comme dans Core ; il ne repart pas satisfait non plus (Core lui donne `Trigger_GameEnding` seulement).

## Tests

`tests/raids-enlevement-647.test.ts` : valeurs de Core (seuil de vol, part et plancher des dégâts, valeur la plus basse), naissance du Lord sur un vrai raid pirate d’une nouvelle partie, départ satisfait après de vrais dégâts à des murs de la colonie, départ quand la faction devient neutre, enlèvement d’un colon à terre jusqu’à la sortie vers la faction (ligne de captivité dans les personnes du monde), vol de piles d’argent jusqu’à la sortie avec le butin (argent conservé), sauvegarde et rechargement, rejeu identique, refus en dessous de 647.
