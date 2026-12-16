# Restes des quêtes comme Core (schéma 621)

Lot du 15 décembre, confié à l’agent des quêtes. Il reprend les restes du [lot 611](quetes-proposees-611-20261214.md) : le chef de faction qui signale une cache (jamais sauvegardé), les récompenses de la demande commerciale (une adaptation à la place de `RewardsGenerator`), les personnes en capsule (le constructeur de personnes d’Elsewhere à la place de `PawnGenerator`), et vérifie dans le code ce qui manque vraiment parmi les scripts de quête que `python scripts/core-coverage.py --missing QuestScriptDef` donne pour absents.

Publié le 16 décembre 2026 avec les lots 617 à 631 : commit `324c59a77`, déploiement Cloudflare `715b7f82`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −0,1 %, ×6 +1,2 %, verdict « ok » aux deux vitesses avec deux paires.

## Ce que fait Core (1.6.4871)

Classes et définitions lues : `Script_DownedRefugee.xml` et `Script_PrisonerWillingToJoin.xml` (`OpportunitySite_DownedRefugee`, `OpportunitySite_PrisonerWillingToJoin`), `Scripts_JoinerThreatCore.xml` (`Util_JoinerThreat_Joiner`, `ThreatReward_Raid_Joiner`), `QuestNode_Root_ItemStash` et ses règles de nom, `QuestNode_GiveRewards`, `QuestGen_Rewards`, `RewardsGenerator`, `Reward_Pawn.InitFromValue`, `ThingSetMaker_RefugeePod`, la définition `SpaceRefugee` de `PawnKinds`, `QuestNode_End`, `QuestUtility.SendLetterQuestAvailable`, `MainTabWindow_Quests`.

- **Le demandeur d’une quête de site.** Le réfugié à terre (`OpportunitySite_DownedRefugee`) et la cache d’objets tirent un demandeur au hasard parmi aucun et le chef d’une faction en paix (poids 0,2 contre 0,3 ; la cache 0,4 contre 0,6, même rapport). Le demandeur donne son nom au titre et au texte de la quête (« la planque de trésors de Ilse », « un ami blessé de Ilse »). Le prisonnier prêt à rejoindre (`OpportunitySite_PrisonerWillingToJoin`) n’a pas de demandeur : c’est lui qui appelle.
- **Menace et délai.** Le réfugié est gardé avec la chance 0,7 (délai de 7 à 15 jours) ; le prisonnier est toujours gardé (12 à 28 jours). À l’expiration, le réfugié donne la lettre « Quête expirée » (signal perdu) et le prisonnier la lettre standard de `QuestNode_End` (échec) : « Quête échouée ».
- **Récompenses de la demande commerciale (`TradeRequest`).** Pas d’acceptation d’office : trois choix. `useDifficultyFactor` faux, `allowGoodwill` vrai, la faveur royale sans extension jamais tirée, l’objet demandé interdit parmi les objets de `Reward_Items` (les compléments de valeur de `RewardsGenerator` l’ignorent). La valeur est celle que le lot 284 tire déjà (valeur marchande × facteur de richesse × 1,5 à 2,1) ; le tirage des choix est celui de `QuestGen_Rewards.GiveRewards` : objets seuls, bonne volonté seule ou les deux, personne qui rejoint la caravane (`giveToCaravan`).
- **Personne en capsule.** `Reward_Pawn.InitFromValue`, la personne qui rejoint (`Util_JoinerWalkIn`) et le réfugié à terre sont des `SpaceRefugee` : chance de dépendance chimique 0,08, implants 0,08. Core génère les dépendances avant l’équipement et met deux à cinq doses de la drogue acceptée dans la poche. À la génération, la personne n’a pas de faction : toutes les substances sont possibles (luciférium compris).
- **Cacher une quête.** Toute quête non historique peut être masquée : elle passe dans l’onglet « Historique » et continue. Dans les lectures faites, aucune préférence de récompense ne figure dans l’onglet des quêtes de Core : les préférences (refuser la bonne volonté) appartiennent aux quêtes de l’extension qui les utilise.

## Ce qui change pour le joueur

- **Le chef qui signale une cache n’est plus perdu.** Il est sauvegardé avec la cache : le titre de la quête devient « Planque de trésors de Ilse » (quand quelqu’un l’a signalée), l’onglet Quêtes affiche « Signalée par Ilse, … » avec le nom actuel de sa faction, et la quête garde son demandeur d’une sauvegarde à l’autre.
- **Le réfugié à terre a un demandeur comme Core.** Même tirage (rien ou un chef en paix) ; la quête porte un nom tiré comme Core (« Sauver Anna », « Le secours d’Anna », « Le salut d’Anna »…), un texte qui donne l’âge et le métier de la personne, le demandeur, la menace, le délai en jours. Le prisonnier reçoit ses noms propres (« L’évasion de Brak », « Faire évader Brak »…) et son texte (« Un prisonnier détenu par … a réussi à voler une radio et vous appelle ! »).
- **Lettres de fin.** Quand le signal d’un réfugié est perdu, une lettre « Quête expirée : … » l’annonce ; quand le prisonnier n’est plus atteignable, la lettre « Quête échouée » (« Vous avez échoué à la quête « … ». »).
- **Demande commerciale : trois choix de Core.** Les récompenses sont des objets, de la bonne volonté ou les deux (une partie de la valeur en objets, le reste en bonne volonté, comme le camp de bandits) ; la bonne volonté n’est plus offerte quand la faction vous apprécie déjà au-delà du seuil de Core. L’objet demandé n’est jamais tiré comme objet de récompense ; comme dans Core, les compléments de valeur (argent, or, uranium, jade, plasteel) ne tiennent pas compte de cette interdiction. Une personne qui rejoindrait la caravane n’est pas proposée : une caravane d’Elsewhere ne peut pas accueillir de nouveau membre (reste ci-dessous).
- **Réfugiés avec dépendances.** Le réfugié des quêtes, la personne poursuivie qui rejoint la colonie et la personne offerte par le camp de bandits peuvent naître dépendants d’une drogue (une fois sur douze et demie), avec leurs doses dans la poche, comme les captifs depuis le lot 588.
- **Paiement du camp de bandits : une lettre par part.** Les capsules d’objets et l’arrivée de la personne envoient chacune la lettre « Paiement reçu » (deux quand les deux arrivent) ; la bonne volonté seule reste un simple message, comme dans Core.

## Anciennes parties

Un seul champ est nouveau : `asker621` (nom, identifiant et faction du chef) sur la cache d’objets et le réfugié à terre. Schéma 621 : le passage est donc en partie un changement de format. La sauvegarde est lue strictement : le champ n’existe pas avant 621, n’est accepté que pour une cache non payée ni de bandits, ni du minerai, ni du vaisseau d’évasion, ni d’un prisonnier, et sa faction doit exister dans le registre (le nom affiché est celui de la faction au moment où l’on regarde, comme `[asker_faction_name]`, et le nom du chef reste celui du tirage si le chef meurt et qu’un autre lui succède). Les caches et les réfugiés déjà posés n’ont pas de demandeur et gardent leurs anciens noms et textes ; aucune lettre, quête ou personne n’est inventée. Le réfugié à terre tire son demandeur entre la carte et la case (nouvelle étape du flux des quêtes naturelles) seulement à partir du 621. Les changements de comportement (récompenses de la demande commerciale, dépendances des réfugiés, lettres du paiement) s’appliquent à toute naissance faite après le chargement, comme pour une mise à jour de RimWorld : une demande commerciale déjà proposée garde ses choix, un réfugié déjà né ses affaires.

## Scripts de quête réputés absents : ce qui existe déjà

Le compteur de couverture ne les trouve pas parce qu’Elsewhere les a écrits sous d’autres noms ; vérification faite dans `src/` :

| Script de Core | Dans Elsewhere |
| --- | --- |
| `OpportunitySite_DownedRefugee`, `OpportunitySite_PrisonerWillingToJoin` | sites de sauvetage du lot 447 (`rescue-site-447.ts`, `kind` `downed-refugee` et `prisoner-joiner`) ; lot 621 : demandeur, noms, textes, lettres d’échec |
| `Util_JoinerThreat_Joiner`, `ThreatReward_Raid_Joiner` | personne poursuivie (`quests.ts`, `offerPursuedJoiner446`, `joiner-threat-444.ts`) : délai de 600 à 1 200 ticks, raid de 1 800 à 2 400 ticks, poids 0,6 |
| `RefugeePodCrash` | incident du caisson (`pod-rescue.ts`), très testé |
| `Util_JoinerDropIn`, `Util_SendItemPods`, `Util_MechCluster`, `Util_RaidDelayRepeatable` | aucune quête du jeu de base ne les utilise : seuls des scripts d’extension les appellent (reliquaire des pèlerins, `QuestNode_Root_DelayedRewardDropPods` de poids 0). Rien à écrire sans extension. |

## Restes

- **Récompense « personne » de la demande commerciale.** Core la donne à la caravane (`QuestPart_GiveToCaravan`). Une caravane d’Elsewhere ne gagne jamais de membre : la livraison transactionnelle de `trade-request-fulfill-284.ts` n’accepte que des piles. Le générateur est donc appelé sans personne (`itemsOnly`). À reprendre avec un accueil de membre dans une caravane.
- **Préférences de récompense.** Elles tiennent à la faveur royale : sans extension, rien à jouer. Non traité.
- **Masquer une quête acceptée.** Core la range dans l’historique en la laissant active. Elsewhere n’a que « Masquer » pour une offre (lot 611) ; masquer une quête acceptée demande un champ, une commande et un bouton. Non traité.
- **Réfugié du caisson (`RefugeePodCrash`).** Garde son profil de blessures local et son nom « Naufragé N » : la dépendance chimique n’y est pas tirée, ni `DamageUntilDowned` ni la faction tirée par `GetRandomFactionForRefugee` (0,6 de chance d’une faction humaine).
- **Implants des réfugiés** (chance 0,08 : `techHediffsChance`) et argent d’habillement 0 à 1 000 : non tirés pour les réfugiés des quêtes.
- **Âge, passé, traits de la personne en capsule** : le tirage existait déjà (lot 611 : âge, passé admis pour `SpaceRefugee`, traits de naissance) ; la faction de la récompense du camp n’est pas gardée entre la proposition et l’arrivée, donc les dépendances sont tirées « sans faction ».
- **Nom de la quête dans la lettre d’échec d’un réfugié à terre** : il suit le nom de la quête acceptée ; la quête importée (`sourceQuest580`) garde son titre.

## Code

- `src/sim/quest-asker-621.ts` (nouveau) : enregistrement du demandeur, validation stricte, nom courant de sa faction.
- `src/sim/rescue-quest-621.ts` (nouveau) : noms, textes et lettres des quêtes de secours.
- `src/sim/trade-request-rewards-621.ts` (nouveau) : récompenses de la demande commerciale par `generateQuestRewards611` (option `itemsOnly`) ; `draftTradeRequestRewards284` y renvoie dès le schéma 621 quand le producteur donne la faction.
- `src/sim/space-refugee-addictions-621.ts` (nouveau) : dépendances et doses du réfugié ; `starting-addictions-447.ts` et `captive-addictions-588.ts` reçoivent le type `SpaceRefugee` (0,08).
- Modifiés : `item-stash-quest.ts`, `rescue-site-447.ts`, `quests.ts`, `bandit-camp-offer-611.ts`, `bandit-camp-411.ts` (lettres), `world-site-producer-263.ts`, `world-sites-state-263.ts`, `world-sites-save-263.ts`, `world-sites-runtime-263.ts`, `world-site-holder-263.ts`, `trade-request-producer-284.ts`, `trade-request-rewards-284.ts`, `quest-rewards-611.ts`, `src/ui3d/native-panels.ts`, `src/rules/domains/world.ts`.

## Tests

- `tests/quests-remains-621.test.ts` : une cache signalée garde son demandeur à l’enregistrement et au rechargement, sa quête porte son nom ; lecture stricte avant 621, faction inconnue, forme erronée, cache payée ou de bandits ; une demande commerciale réelle (campagne géographique préparée) naît avec les choix du générateur, valide, identique après rechargement.
- `tests/quests-remains-units-621.test.ts` : les récompenses de la demande commerciale (1 à 3 choix numérotés, objet demandé jamais rendu, bonne volonté bornée, mêmes tirages à graine égale, flux de santé intact, ancien schéma inchangé, faction au-dessus du seuil sans bonne volonté) ; dépendance des réfugiés à la chance de Core (1 500 naissances), doses de 2 à 5 après l’équipement ; une lettre par part au paiement du camp.
- `tests/rescue-sites-447.test.ts` : le tirage du demandeur entre la carte et la case.
- Relancés sans changement : `item-stash-quest`, `prisoner-joiner-gear-580`, `native-quests-source-580`, `bandit-camp-offer-611`, `quest-rewards-611`, `rules-page`, `trade-request-run-447`, `trade-request-test-run-447`, `ai-core-reward-559`, `joiner-threat-444`, `natural-quests-446`, `bandit-camp-411`, `bandit-camp-quest`, `starting-addictions-447`, `captive-chemical-need-588`, `stranger-in-black`, `quests-v183`, `quest-bridge-v183`, `quest-save-v183`, `quest-demo-v183`, `quest-scout-v183`, `native-quests-history-ergonomics`, `rws-world-quests-import`, `trade-request-generation-v462`, `trade-request-fulfillment-v462`, `native-trade-request-delivery`, puis `migration-final-validation` seul.
- Non lancés : passe rapide, suite complète, garde de performance, rejeu de Yes (consigne du lot). Coût : un tirage de dépendance par réfugié né, un tirage de demandeur par site de réfugié, aucun parcours par tick.

## Interface

- Aucune capture : les lignes ajoutées à l’onglet Quêtes (« Signalée par », description du réfugié) sont du texte brut dans des rangées existantes.
