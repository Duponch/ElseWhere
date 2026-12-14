# Camp de bandits comme Core (13 décembre 2026, sans schéma)

Le camp de bandits (lot 411, quête naturelle depuis le lot 446) gardait une génération à lui : menace à 60 % des points de la colonie, récompense lue sur la courbe des caches à 1,75 fois ces points, seule une faction en paix ayant des ennemis pouvait demander, et la quête ne s’annonçait que par « Camp de bandits », sans lettre d’expiration, d’échec ni de paiement. Ce lot reprend `OpportunitySite_BanditCamp` de Core.

## Ce que fait Core (1.6.4871)

Classes lues : `QuestNode_GetPawn` (`RunInt`, `IsGoodPawn`), `QuestNode_GetSitePartDefsByTagsAndFaction` (`TrySetVars`, validateur de faction), `SiteMakerHelper` (`TryFindSiteParams_MultipleSiteParts`, `TryFindNewRandomSitePartFor`, `TryFindRandomFactionFor`, `FactionCanOwn`), `SitePartDef.FactionCanOwn`, `SitePartWorker_Outpost` (`GenerateDefaultParams`, `ThreatPointsLootMarketValue`), `QuestNode_GetSiteThreatPoints`, `Reward_Items.InitFromValue`, `GenCollection.RandomElementByWeight`. Données : `Script_BanditCamp.xml`, `Scripts_Utility_ThreatsCore.xml`, `Scripts_Utility_RewardsCore.xml` (`Util_GetDefaultRewardValueFromPoints`), `Sites/Parts/BanditCamp.xml`, `Outpost.xml`.

- **Points.** Au moins 350 points pour que la quête existe. Étoile (poids 0,60, 0,25 et 0,15 ; facteurs 1, 1,5 et 2), puis courbe du combat lointain : 155 à 1 250 points pour le camp.
- **Demandeur.** Le chef d’une faction humaine, visible, non vaincue, qui n’est pas un ennemi permanent (les pirates et les tribus sauvages ne demandent jamais). Les chefs de factions hostiles au joueur peuvent demander, avec un poids de 0,15 contre 1.
- **Camp.** La partie `BanditCamp` (héritée de l’avant-poste : faction obligatoire) appartient à une faction hostile au joueur et au demandeur, et jamais à celle du demandeur. Sans telle faction, pas de quête. Tirages : une fois pour la partie, une fois parmi les factions possibles, puis la valeur aléatoire de la partie.
- **Récompense.** `Util_GetDefaultRewardValueFromPoints` sur les points du camp (550 à 200 points, 1 100 à 400, 1 600 à 800, 2 600 à 1 600…), multipliée par 1,75. Les objets valent de 0,7 à 1,3 fois cette valeur (`Reward_ItemsStandard`), avec l’option du cœur d’IA dès 2 500 de valeur maximale. La récompense est tirée après le délai.
- **Délai et lettres.** 12 à 28 jours, désactivé à la génération de la carte ; à l’échéance, « Quête expirée » (le camp a plié bagage) ; si la carte est quittée avant la victoire, « Quête échouée » (le camp s’est dispersé) ; à la victoire, lettre « Paiement reçu » de la faction du demandeur.

## Ce qui change pour le joueur

- Le camp est mesuré à un combat lointain, d’une à trois étoiles, et non plus à 60 % d’un raid ; la récompense suit la courbe de récompense de Core sur les points réels du camp.
- Le chef d’une faction hostile peut, rarement, demander d’abattre un camp ennemi ; les pirates ne demandent jamais.
- La lettre de la quête nomme le camp (« Le repaire des brigands », « Campement de maraudeurs »…), le chef qui demande et sa faction, la faction qui tient le camp et la récompense promise.
- Lettres d’expiration, d’échec et de paiement ; l’onglet Quêtes affiche le nom du camp et « Quête expirée » ou « Quête échouée ».

## Code

- `src/sim/bandit-camp-quest.ts` (nouveau) : `BANDIT_CAMP_ROOT_MIN_POINTS`, `BANDIT_CAMP_HOSTILE_ASKER_WEIGHT`, `BANDIT_CAMP_REWARD_FACTOR`, `DEFAULT_REWARD_VALUE_CURVE`, `defaultRewardValue`, `banditCampRewardValue`, `banditCampAskerCandidates`, `chooseBanditCampAsker`, `banditCampOwners`, nom, lettre de la quête, lettres d’expiration, d’échec et de paiement.
- `src/sim/bandit-camp-411.ts` : `prepareBanditCamp411` suit le script de Core (étoile et courbe du lot de la cache) ; lettre de paiement.
- `src/sim/world-site-goods-263.ts` : `draftRewardItems263`, les objets d’une valeur de récompense.
- `src/sim/world-sites-runtime-263.ts`, `world-site-holder-263.ts`, `world-target-lifecycle-263.ts` : lettres de la quête, d’expiration et d’échec.
- `src/ui3d/native-panels.ts` : nom et état du camp dans l’onglet Quêtes.

Pas de nouveau champ : le format de sauvegarde ne change pas, le comportement s’applique aussi aux parties existantes ; les camps déjà publiés gardent leur menace et leur récompense.

## Écarts restants

- La quête de Core n’est pas acceptée d’office : elle reste proposée 4 à 8 jours avant de disparaître. Elsewhere la publie acceptée ; il faudrait un état « proposée » sauvegardé.
- Core propose un choix de récompense (objets, bonne volonté de la faction, et le butin du camp en plus) ; Elsewhere ne livre que les objets. Le choix demanderait de garder les options dans la sauvegarde.
- `SitePartWorker_Outpost` relève les points du camp au minimum d’un groupe de colonie de la faction ; ce minimum n’existe pas encore dans Elsewhere. Il ne compte que lorsqu’il dépasse les points tirés pour le camp (au moins 155) ; il n’a pas été relevé faction par faction.
- La lettre ne donne pas le nombre ni le type des défenseurs, que Core calcule à la création du site, ni le nom du chef dans le titre (« … et le camp ») : le demandeur n’est gardé que par sa faction.
- Le hasard de Core est un flux global et `CanRun` rejoue le script avant de le lancer ; les tirages des ouvriers de site à la création ne sont pas rejoués.

## Vérification

- `tests/bandit-camp-quest.test.ts` : courbe de récompense et facteur, chefs possibles et leurs poids, factions qui peuvent tenir le camp, 60 camps à 3 000 points (points ajustés, faction hostile aux deux, délai, récompense), refus sous 350 points, lettres, expiration avec sa lettre.
- `tests/native-quests-source-580.test.ts` : nom du camp dans l’onglet Quêtes.
- Tests du domaine : camp de bandits 411 (paiement), quêtes naturelles 446, sites de secours 447, quêtes importées, pertes à la fermeture d’une carte, cache et scanner.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
