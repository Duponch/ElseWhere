# Gisement repéré par le scanner minéral comme Core (13 décembre 2026, sans schéma)

Le scanner minéral à longue portée (lot 412) trouvait déjà des gisements, mais leur quête était inventée : une menace une fois sur deux tirée parmi quatre, avec un budget de « 300 + 50 par personne », jamais au tutoriel, aucune lettre ni fin annoncée. Ce lot remplace cette quête par `LongRangeMineralScannerLump` de Core.

## Ce que fait Core (1.6.4871)

Classes lues : `CompScanner`, `CompLongRangeMineralScanner` (`DoFind`), `QuestScriptDef.CanRun`, `QuestGen.Generate`, `SlateRef` (variable absente), `QuestNode_EvaluateSimpleCurve`, `QuestNode_GetSiteTile`, `QuestNode_ViolentQuestsAllowed`, `QuestNode_GetSitePartDefsByTagsAndFaction`, `SiteMakerHelper` (`TryFindSiteParams_MultipleSiteParts`, `TryFindNewRandomSitePartFor`, `TryFindRandomFactionFor`, `FactionCanOwn`, `GenerateDefaultParams`), `SitePartDef.FactionCanOwn`, les ouvriers `SitePartWorker_Ambush`, `_Manhunters`, `_Outpost`, `_SleepingMechanoids`, `_Turrets` et `_PreciousLump`, `QuestNode_GetDefaultSitePartsParams`, `QuestNode_Letter`, `GenCollection.TryRandomElement`, `Rand.Chance`, `Difficulty.allowViolentQuests`. Données : `Script_LongRangeMineralScannerLump.xml`, `Scripts_Utility_ThreatsCore.xml`, `Sites/Parts/*.xml`, `DifficultyDefs`.

- **Points.** `DoFind` remplit la carte, le minerai et l’ouvrier, mais pas les points. `Util_AdjustPointsForDistantFight` évalue sa courbe sur une variable absente, lue comme zéro : la menace vaut le bas de la courbe, 35 points, quel que soit l’état de la colonie.
- **Menace.** Une chance sur deux si la difficulté permet les quêtes violentes (toutes sauf Paisible). Les six parties de site qui portent l’étiquette de menace du gisement sont, dans l’ordre des fichiers : embuscade en bordure, embuscade cachée, animaux enragés, avant-poste (300 points au moins, faction obligatoire), mécanoïdes endormis (400 points, faction mécanoïde présente) et tourelles (300 points, faction industrielle obligatoire). Celles dont le minimum dépasse les points sont écartées, sauf si aucune ne reste : à 35 points, seules les deux embuscades et les animaux enragés sont possibles, sans faction pour le site.
- **Faction.** Une partie qui exige une faction prend une faction hostile au joueur, ni cachée, ni vaincue, ni temporaire, et de niveau industriel pour les tourelles. Le site n’a pas de faction quand toutes ses parties s’en passent.
- **Second essai.** Si la première passe ne trouve rien, une seconde ne garde que les étiquettes certaines (le gisement seul) ; la chance de menace y est quand même tirée.
- **Délai.** 30 jours, désactivé dès que la carte du site est générée. À l’échéance, lettre neutre « Quête expirée », la quête échoue et le site disparaît.
- **Lettre.** Lettre positive avec le nom et la description de la quête : l’ouvrier, le minerai, les 30 jours, et une phrase sur l’activité hostile si les points de menace du site dépassent zéro.

## Ce qui change pour le joueur

- Quand le scanner trouve un gisement, une lettre positive l’annonce avec le nom du colon qui scannait, le minerai et le délai de 30 jours.
- Une fois sur deux, le gisement est gardé, toujours par une petite menace : une embuscade (en bordure ou cachée) ou quelques animaux enragés. Plus d’avant-poste, de tourelles ni de mécanoïdes autour d’un gisement, et la menace ne grossit plus avec la colonie. La lettre prévient quand le scanner capte une activité hostile.
- Le tutoriel ne protège plus le gisement : sa difficulté (Facile) permet les quêtes violentes, comme dans Core.
- L’onglet Quêtes donne le délai restant tant que la carte n’est pas générée et signale l’activité hostile. Un gisement laissé passer est classé « Quête expirée », avec sa lettre.

## Code

- `src/sim/quest-site-parts.ts` (nouveau) : courbe `DISTANT_FIGHT_POINTS_CURVE` et `distantFightPoints`, catalogue `QUEST_THREAT_PARTS` (minimum de points, faction obligatoire, niveau technologique, mécanoïdes), `chooseQuestSiteParts` (deux passes, tirages de `TryRandomElement`, faction du site, `randomValue` de chaque partie), `questThreatRecord`. La demande d’aide et le prisonnier à libérer (lot 447) lisent désormais la même courbe.
- `src/sim/long-range-scanner-412.ts` : `discoverMineralSite412` suit le script de Core ; constantes `MINERAL_LUMP_SLATE_POINTS`, `MINERAL_LUMP_THREAT_CHANCE`, `MINERAL_LUMP_TIMEOUT_DAYS` ; nom, lettre et lettre d’expiration de la quête.
- `src/sim/deep-drilling.ts` : l’ouvrier est transmis à la quête ; le message d’événement est remplacé par la lettre.
- `src/sim/world-site-holder-263.ts` : lettre d’expiration d’un gisement.
- `src/ui3d/native-panels.ts` : délai, menace et état « Quête expirée » dans l’onglet Quêtes.

Pas de nouveau champ : le format de sauvegarde ne change pas, le comportement s’applique aussi aux parties existantes. Les gisements déjà publiés gardent leur menace d’origine.

## Écarts restants

- Le hasard de Core est un flux global, et `CanRun` rejoue le script (`TestRun`) avant de le lancer pour de bon. Elsewhere fait une seule passe, sur le flux de la carte, avec la même suite de tirages pour les parties de site.
- La case du site reste l’adaptation existante de `TileFinder` en mode « plus proche » (distance 7 à 27).
- Le nom de la quête n’est pas tiré d’une grammaire : Elsewhere choisit une des cinq formes françaises d’après le numéro du site, pour que la lettre et l’onglet Quêtes concordent.
- Chaque contrôleur de menace applique son propre ajustement de Core à la génération de la carte (×0,8 des embuscades, groupe minimal, au moins deux bêtes d’une petite espèce pour les animaux enragés, le poids des espèces lisant au moins 70 points). Le relèvement des points d’animaux enragés jusqu’à la puissance de l’espèce choisie (`SitePartWorker_Manhunters.GenerateDefaultParams`) n’est pas reporté dans le site : l’espèce est choisie à la génération de la carte.

## Vérification

- `tests/mineral-lump-quest.test.ts` : courbe à 35 points, parties possibles à 35, 350 et 500 points selon les factions (hostile, tribale, aucune), quête sans menace, site publié avec 30 jours et sa lettre positive (nom de l’ouvrier, phrase d’activité hostile), tutoriel, expiration avec sa lettre et site visité épargné.
- Tests du domaine : scanner 412, forage profond 280, sites de secours 447, quêtes importées 580, vaisseau 419, camp de bandits 411, cœur d’IA 559.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
