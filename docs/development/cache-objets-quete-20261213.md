# Cache d’objets comme Core (13 décembre 2026, sans schéma)

La cache d’objets (lot 263, quête naturelle depuis le lot 446) gardait une génération à elle : la menace et la valeur des objets lisaient directement les points de menace de la colonie, l’avant-poste prenait une faction tirée comme pour les caravanes, aucune personne ne signalait la cache, la lettre disait seulement « Cache signalée » et l’expiration passait sans lettre. Ce lot la remplace par `OpportunitySite_ItemStash` de Core.

## Ce que fait Core (1.6.4871)

Classes lues : `QuestNode_RandomNode` (`GetNodesCanRun`, `TestRunInt`), `GenCollection` (`RandomElementByWeight`, `TryRandomElement`, `RandomElement`), `Rand.Range`, `QuestNode_GetPawn` (`TestRunInt`, `RunInt`, `IsGoodPawn`), `QuestGen_Get.GetMap`, `QuestNode_GetSiteTile`, `QuestNode_GenerateSite`, `QuestGen_Sites.GenerateSite`, `SitePartWorker_ItemStash`, `QuestNode_GetSiteThreatPoints`, `QuestTuning.PointsToRewardMarketValueCurve`, `Reward_Items.InitFromValue`, `FactionDialogMaker.RequestAICoreQuest`. Données : `Script_ItemStash.xml`, `Scripts_Utility_ThreatsCore.xml` (`Util_RandomizePointsChallengeRating`, `Util_AdjustPointsForDistantFight`, `Util_GenerateSite`), `Sites/Parts/ItemStash.xml`, `AmbushEdge.xml`, `AmbushHidden.xml`.

- **Points.** `Util_RandomizePointsChallengeRating` tire une étoile (poids 0,60, 0,25 et 0,15) et multiplie les points par 1, 1,5 ou 2 pour la cache ; `Util_AdjustPointsForDistantFight` passe ensuite le résultat dans la courbe du combat lointain (35 à 1 250 points). La menace et la valeur des objets lisent ces points ajustés : la cache vaut de 0,7 à 1,3 fois la courbe de récompense à ces points, jamais plus de 2 366 pièces environ. Elle ne peut donc jamais contenir de cœur d’IA, dont l’option demande une valeur maximale de 2 500 ; seule l’information payée en place un.
- **Personne qui signale la cache.** Si la quête n’a pas déjà quelqu’un (l’information payée nomme le chef de la faction), un nœud au hasard choisit « personne » (poids 0,4) ou le chef d’une faction non hostile (0,6) : vivant, d’une faction visible, humaine, non vaincue. Sans chef possible, la cache n’a personne. Le chef ne sert qu’au texte de la quête.
- **Menace.** 85 % si la difficulté permet les quêtes violentes, parmi les six parties `ItemStashQuestThreat` (les mêmes que pour le gisement du scanner) avec leurs minimums de points et leurs règles de faction. `hiddenSitePartsPossible` ajoute toujours le marqueur de menace inconnue : les deux embuscades sont cachées, la description ne nomme que l’avant-poste, les tourelles, les animaux enragés ou les mécanoïdes endormis, puis « il y a peut-être une menace inconnue ». Une cache sans menace et une cache gardée par une embuscade se lisent donc pareil.
- **Délai.** 12 à 28 jours, désactivé quand la carte du site est générée ; à l’échéance, lettre « Quête expirée » (des communications interceptées disent que d’autres ont pris la cache), puis échec.
- **Ordre des tirages.** Étoile, carte (un tirage même pour une seule colonie), personne (le test du chef tire, puis le nœud, puis un second test et le choix entre plusieurs chefs), case, parties de site, marqueur de menace inconnue, objets, délai.

## Ce qui change pour le joueur

- Les caches sont plus modestes et leur menace aussi : elles suivent les points d’un combat lointain, une à trois étoiles, au lieu des points d’un raid sur la colonie. Une grande colonie ne voit plus de caches à plus de 2 400 pièces ni de cœur d’IA dans une cache naturelle.
- La lettre porte le nom de la quête (« Planque de trésors », « Cabane de provisions »…), la valeur estimée, la liste des objets et ce que l’on sait de la menace ; six fois sur dix, quand une faction est en paix avec la colonie, c’est son chef qui la signale.
- Une embuscade n’est plus annoncée : la quête dit seulement qu’une menace inconnue pourrait se cacher sur place.
- À l’échéance, une lettre annonce que d’autres ont pris la cache ; l’onglet Quêtes classe la quête « Quête expirée ».

## Code

- `src/sim/item-stash-quest.ts` (nouveau) : `ITEM_STASH_CHALLENGE_RATINGS`, `ITEM_STASH_THREAT_CHANCE`, `ITEM_STASH_NO_ASKER_WEIGHT`, `ITEM_STASH_LEADER_ASKER_WEIGHT`, `itemStashChallengeRating`, `itemStashQuestPoints`, `itemStashAskerCandidates`, `chooseItemStashAsker`, nom, description de la menace, lettre et lettre d’expiration.
- `src/sim/world-site-producer-263.ts` : `prepareItemStashBirth263` suit le script de Core avec `chooseQuestSiteParts` du lot du scanner et rend la personne et les points de la quête.
- `src/sim/world-sites-runtime-263.ts` : lettre de la quête naturelle.
- `src/sim/world-site-holder-263.ts` : lettre d’expiration (pas pour un camp de bandits, un vaisseau ni une demande d’aide, qui ont la leur).
- `src/ui3d/native-panels.ts` : nom de Core, menace connue et « Quête expirée » dans l’onglet Quêtes.

Pas de nouveau champ : le format de sauvegarde ne change pas, le comportement s’applique aussi aux parties existantes ; les caches déjà publiées gardent leur contenu et leur menace.

## Écarts restants

- Le chef qui signale la cache n’est pas gardé dans la sauvegarde : il figure dans la lettre, pas dans l’onglet Quêtes, et le nom de la quête n’a pas la forme « La planque de … » de Core. Le garder demanderait un champ et un schéma.
- La description ne donne ni le nombre d’ennemis de l’avant-poste ni l’espèce et le nombre des animaux enragés, que Core calcule dès la création du site ; Elsewhere les tire à la génération de la carte.
- Le hasard de Core est un flux global et `CanRun` rejoue le script avant de le lancer. Elsewhere fait une seule passe sur le flux des quêtes naturelles (ou celui de la carte pour l’information payée), avec la suite de tirages ci-dessus ; les tirages propres aux ouvriers des menaces lors de la création du site ne sont pas rejoués.
- La case du site reste l’adaptation existante de `TileFinder` (distance 7 à 27).

## Vérification

- `tests/item-stash-quest.test.ts` : étoiles et courbe, chef de faction en paix seulement et ordre de ses tirages, 80 caches à 3 000 points (points ajustés, menaces, faction de l’avant-poste et des tourelles, part sans menace, part avec un chef, valeur sous le seuil du cœur d’IA), même cache pour le même état du flux des quêtes, lettre (valeur, objets, chef, menace cachée jamais nommée), expiration avec sa lettre.
- `tests/ai-core-reward-559.test.ts` réécrit : une cache naturelle n’a jamais de cœur d’IA, comme dans Core ; la détention et le refus des sauvegardes 558 passent par une cache préparée.
- `tests/native-quests-source-580.test.ts` : nom de Core et « Quête expirée » dans l’onglet Quêtes.
- Tests du domaine : scanner, quêtes naturelles 446, sites de secours 447, vaisseau 419, aide militaire 482, camp de bandits 411, quêtes importées.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
