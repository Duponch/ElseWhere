# Vente de prisonniers et d’animaux aux marchands comme Core (schéma 615)

14 décembre 2026, agent du commerce. Référence : RimWorld 1.6.4871 (code décompilé, `Data/Core/Defs/ThoughtDefs`, `TraderKindDefs`). Ce lot ajoute le commerce des personnes et des animaux de Core avec les caravanes marchandes en visite : vendre un prisonnier ou un animal de la colonie, avec les pensées `KnowPrisonerSold`, `SoldMyLovedOne` et `SoldMyBondedAnimal` laissées absentes par [la culpabilité](culpabilite-ventes-613-20261214.md). Les parties 1 et 2 du cahier des charges sont livrées pour les caravanes en visite. La partie 3 (achat d’esclaves) et la vente aux vaisseaux en orbite et aux comptoirs restent absentes (voir plus bas).

## Ce qui change pour le joueur

- **Vendre un prisonnier.** Dans la fenêtre d’échange d’une caravane d’esclavagistes (caravane d’esclavagistes étrangers ou tribaux), chaque prisonnier de la colonie apparaît sur une ligne « Nom · prisonnier » côté vente, au prix de Core. Une autre caravane affiche la ligne grisée : « Ce marchand n’achète pas de personnes. » Un colon libre ne paraît jamais. Un prisonnier libéré, en fuite, en évasion, en état mental violent, à terre, porté ou hors d’atteinte du marchand n’est pas proposé.
- **Le prisonnier vendu part.** Il laisse tomber par terre, interdits, son arme et le contenu de ses poches. Il quitte aussitôt la carte avec ses vêtements, comme un prisonnier libéré qui sort. La colonie touche l’argent du marchand, et la vente compte dans la bonne volonté de la faction comme une vente d’objets. Le journal écrit « X a vendu Y à Z ».
- **Vendre un animal.** Chaque animal de la colonie que la caravane prend en commerce apparaît avec son nom, son espèce et son sexe. Les caravanes de vrac et du chaman prennent les bêtes de ferme ; celle des esclavagistes étrangers et la caravane de guerre tribale prennent les bêtes de combat ; la caravane exotique prend les quatre familles. Un animal d’une espèce que la caravane ne prend pas est grisé : « Ce marchand n’achète pas cette espèce. » Un animal à terre ou en état mental n’est pas proposé ; un animal hors d’atteinte, ou que la saison et la température dehors ne lui conviennent pas, non plus. Un animal réservé pour une caravane du joueur est grisé.
- **L’animal vendu reste chez le marchand.** Il perd son maître, son lien, sa zone et ses ordres ; son dressage reste. Il rejoint les bêtes à vendre de la caravane, qui l’emmène en partant. Il peut être racheté au prix d’achat (lot 407) et revient alors avec son nom.
- **Pensées.**
  - « Prisonnier vendu » : −3 d’humeur pendant 4 jours, jusqu’à 5 fois, cumul aux trois quarts. Elle touche chaque colon sauf le négociateur et les psychopathes, si le prisonnier n’était pas de la faction du marchand.
  - « Un proche vendu » : −10 d’humeur pendant 120 jours et −10 d’opinion envers le négociateur. Elle touche un parent, un enfant, un frère ou une sœur, un demi-frère ou une demi-sœur, un grand-parent, un petit-enfant, un neveu ou une nièce, un oncle ou une tante, un cousin, l’époux, le fiancé ou l’amant du vendu, selon sa relation la plus importante avec lui. Deux souvenirs au plus par négociateur, une pile d’humeur par négociateur.
  - « Compagnon lié cédé » : −10 d’humeur et −10 d’opinion envers le négociateur, pendant 60 jours, pour le colon lié à l’animal vendu.
  - Le négociateur ne s’en veut pas à lui-même.
- **Sauvegarde.** Ces ventes, les trois souvenirs et les lignes de reçu sont acceptés à partir du schéma 615 et refusés avant.

## Règle de Core

- `TradeUtility.AllSellableColonyPawns` :
  - **Prisonniers.** Seuls les prisonniers tenus (`PrisonerIsSecure`) sont vendables : pas libérés, avec une faction hôte, ni en état mental agressif, ni à faire sortir de la carte, ni en évasion.
  - **Animaux.** Les animaux de la colonie sans faction hôte, ni en état mental, ni à terre, avec `SeasonAndOutdoorTemperatureAcceptableFor`.
  - **Caravane en visite.** Elle exige en plus `!Downed` et `ReachableForTrade`. Un vaisseau en orbite passe `checkTemperature` à faux.
- `Pawn_TraderTracker`, `TraderKindDef.WillTrade` : un générateur de stock qui prend la chose.
  - `StockGenerator_Slaves` prend tout humain.
  - `StockGenerator_Animals` prend un animal dont les `tradeTags` croisent `tradeTagsSell` ∪ `tradeTagsBuy`.
  - Caravanes de Core :

    | Caravane | Vend | Achète en plus |
    |---|---|---|
    | Vrac (étrangère et tribale), chaman | ferme | exotique |
    | Esclavagistes étrangers (`PirateMerchant`) | combat | peu commun, exotique |
    | Exotique | peu commun, combat, ferme, compagnie | exotique |
    | Guerre tribale | combat | exotique |
    | Combat et esclavagistes tribaux | pas d’animaux | — |
- `Tradeable.PlayerSellableNow` refuse une personne de la faction du marchand, sauf prisonnier. Il refuse aussi un animal qui forme une caravane.
- Prix (`Tradeable.GetPriceFor`, `TradeUtility.GetPricePlayerSell`) :
  - **Vente** : valeur marchande × 0,6 × (1 + amélioration), au moins 0,01. Les facteurs du type de prix, de vente et des humains valent un sans Ideology.
  - **Plafond** : le prix d’achat, valeur × 1,4 × (1 − amélioration), au moins 0,5.
  - **Arrondi** à l’unité au-dessus de 99,5.
- `Pawn.PreTraded` (vente par le joueur), dans cet ordre :
  1. `DropAndForbidEverything` : chose portée, équipement et inventaire tombent interdits ; les vêtements restent.
  2. `ownership.UnclaimAll`.
  3. `SetGuestStatus(null)`.
  4. Histoire `SoldPrisoner`.
  5. `SetFaction(null)`.
  6. `relations.Notify_PawnSold(négociateur)`.

  `TradeDeal.TryExecute` compte les personnes vendues dans la bonne volonté (`Notify_PlayerTraded`).
- `KnowPrisonerSold` :
  - `Tradeable_Pawn.ResolveTrade` émet l’évènement `SoldSlave` quand le vendu n’est pas de la faction du marchand.
  - `IdeoUtility.Notify_HistoryEvent` et `PreceptComp_KnowsMemoryThought` du précepte `Slavery_Classic` le donnent à chaque personne de la faction du négociateur présente sur sa carte, sauf lui.
  - Valeurs XML : −3, 4 jours, cumul 5, annulé par Psychopathe, jamais pour un pensionnaire de quête.
- `Pawn_RelationsTracker.Notify_PawnSold` : pour chaque personne liée vivante qui a une humeur, la relation la plus importante donne ses `soldThoughts` avec le négociateur pour autre personne, puis le lien `Bond` est retiré.
  - **`SoldMyLovedOne`** (`Thought_MemorySocial`) : −10 d’humeur et d’opinion, 120 jours, cumul 10, deux par autre personne. Les relations qui la donnent : Parent, Child, Sibling, HalfSibling, Grandparent, Grandchild, NephewOrNiece, UncleOrAunt, Cousin, Spouse, Fiance, Lover.
  - **`SoldMyBondedAnimal`** (−10 d’opinion, 60 jours, cumul 10, deux par autre personne) et **`SoldMyBondedAnimalMood`** (−10 d’humeur, 60 jours, cumul 10), donnés par `Bond`.
  - Le multiplicateur de cumul par défaut vaut 0,75.

## Ce qui est fait

- `src/sim/pawn-trade-615.ts` :
  - ce que chaque caravane rachète (`caravanWillTradeHuman615`, `caravanWillTradeAnimal615` sur `TRADER_ANIMAL_RACES_407`) ;
  - le prix (`pawnSellPrice615`) ;
  - les biens vendables et leurs refus (`colonyPawnGoods615`) ;
  - les pensées (`notifyPrisonerSold615`, `notifyAnimalSold615`) ;
  - l’exécution de la vente (`dropSoldPawnGoods615`, `completePrisonerSale615`, `completeAnimalSale615`).
- Commerce :
  - `trade-goods.ts` : `tradeGoods` rend `pawnGoods`, `quoteTrade` accepte les lignes `{prisonerId, quantity: -1}` et `{animalId, quantity: -1}` à partir du schéma 615 ;
  - `trade.ts` fait tomber les affaires du vendu dans la transaction, ajoute les lignes au reçu et à la bonne volonté, puis termine la vente après la transaction ;
  - `trade-state.ts` et `trade-save.ts` portent les nouvelles lignes de panier et de reçu.
- Fenêtre d’échange (`src/ui3d/native-local-trade.ts`) : lignes `prisoner:<id>` et `sell-animal:<id>` côté vente, avec leur refus.
- Pensées :
  - `mood-pool-memories-350.ts` : trois souvenirs d’humeur. `sameOther` permet deux souvenirs par autre personne et une pile par autre personne, comme `stackLimitForSameOtherPawn`.
  - `grudge-rules.ts` : deux rancunes.
  - `room-experience.ts` : validation.
- Départ du prisonnier : la raison `'sold'` s’ajoute aux départs de prisonniers (`prisoner-exit.ts`, `prisoner-save.ts`). Un prisonnier vendu n’a pas à se trouver au bord de la carte.
- `tests/scenarios/old-schema.ts` retire sous 615 :
  - les ventes ;
  - les trois souvenirs ;
  - les reçus de vente ;
  - les liens de parenté du vendu.
- Page des règles : règle « Vendre un prisonnier ou un animal » du domaine du commerce, avec la table de ce que rachète chaque caravane.

## Adaptations

- Le prisonnier vendu quitte la carte à l’instant de la vente : il devient un dossier d’identité (`prisonDepartures`, raison `sold`) avec ses vêtements. Dans Core, il devient une personne de la caravane (esclave du marchand) qui part à pied avec elle ; en campagne, il ne devient pas encore une personne du monde.
- Le chagrin d’un proche suit les liens de parenté d’Elsewhere (`relationshipIndex`), dont la liste des relations recouvre celle de Core.

## Tests

- `tests/pawn-trade-615.test.ts`, 6 tests :
  - vente d’un prisonnier à une caravane d’esclavagistes : prix, argent, reçu, départ avec ses vêtements, « Prisonnier vendu » sans le psychopathe ni le négociateur, « Un proche vendu » en humeur et en opinion ;
  - refus : marchand sans esclaves, prisonnier en fuite ou à terre, panier refusé sous 615 ;
  - vente d’un animal lié, devenu bête à vendre puis racheté avec son nom ;
  - refus d’une espèce que la caravane ne prend pas ;
  - pile d’humeur par négociateur ;
  - vente par la vraie fenêtre d’échange et la commande signée ;
  - pour chaque vente, aller-retour de sauvegarde, refus strict au schéma 614 et validation de la projection sous 615.
- Tests existants relancés et verts : `trader-animals-407`, `trade-fidelity-327`, `trade-fidelity-338`, `native-local-trade-v476`, `prison-thoughts-610`, `grudges`, `mood-pool-350`, `room-experience`, `trade-economy`, `trade-storage`, `prisoner-release-save-v267`, `exotic-trade-v123` (67 tests), `rules-page`, puis `migration-final-validation` seul.

## Ce qui reste absent

- **Achat de personnes** : aucun marchand ne vend encore d’esclaves (`StockGenerator_Slaves`). Une personne achetée qui rejoint la colonie reste à faire. L’achat d’animaux existe depuis le lot 407 ; l’animal acheté reçoit son nom depuis le lot 606.
- **Vaisseaux en orbite** : ni prisonniers ni animaux vendus par la console. Elsewhere n’a pas le vaisseau esclavagiste (`Orbital_PirateMerchant`), et le passage de l’animal par la balise reste à faire.
- **Comptoirs** : pas de vente depuis une caravane du joueur à une colonie de faction (`group-trade.ts` ne connaît que des objets).
- **Refus propres à Elsewhere** :
  - un colon arrêté ne se vend pas encore (« Un colon arrêté ne peut pas encore être vendu. ») : Elsewhere n’a pas d’état de colon emmené hors carte par un marchand ;
  - un prisonnier dont le raid n’est pas fini ou qui appartient à une évasion ne se vend pas ;
  - une personne ou un animal qui porte un meuble emballé ne se vend pas.
- **Autres absences** :
  - l’histoire `SoldPrisoner` ;
  - la pénalité de bonne volonté `MemberSold`, propre aux pensionnaires de quête ;
  - un visiteur marchand sans type de caravane de Core affiche prisonniers et animaux grisés.

Publié le 15 décembre 2026 avec les lots 611 à 616 : commit `698738d7d`, déploiement Cloudflare `07f9b08d`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −2,9 %, ×6 +2,4 %, verdict « ok » aux deux vitesses avec deux paires.
