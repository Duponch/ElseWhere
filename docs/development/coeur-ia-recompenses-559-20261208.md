# Cœur d’IA en récompense de quête — schéma 559 (8 décembre 2026)

Premier lot de la priorité « fin de partie avec le vaisseau » demandée par Saf le 8 décembre. Avant de le commencer, un point a été corrigé : la chaîne de victoire n’est pas absente. Depuis le [schéma 298](ship-victory298.md), elle comprend l’ordinateur, les capteurs, le lancement, les crédits et la reprise de la colonie, avec des définitions conformes au XML de Core. Ses contrôles ciblés passent au schéma 558. Les manques relevés portent sur les chemins qui mènent à la victoire. Le premier concerne le cœur d’IA, indispensable à l’ordinateur : Elsewhere ne le procurait que par l’information achetée à la console (1 500 argent et une expédition). RimWorld le place aussi dans sa table de récompenses standard.

Référence : RimWorld Core 1.6.4871, lue dans l’installation :

- `ThingSetMakers_Reward.xml` (`Reward_ItemsStandard`) et `Items_Exotic.xml` ;
- les scripts de quête `Script_TradeRequest`, `Script_BanditCamp` et `Script_ItemStash` ;
- le code de `ThingSetMaker_RandomOption.GetSelectionWeight`, `PlayerItemAccessibilityUtility.PlayerOrQuestRewardHas`, `ThingSetMaker_Conditional_MinMaxTotalMarketValue`, `Reward_Items.InitFromValue` et `SitePartWorker_ItemStash`.

## La règle de Core

- Le cœur d’IA (`AIPersonaCore`, valeur 4 000) n’est que « vendable » : aucun marchand ne le vend.
- `Reward_ItemsStandard` tire d’abord une catégorie de récompense pondérée. L’option « cœur d’IA » remplit trois conditions :
  - elle ne peut sortir que si la valeur maximale de la récompense atteint 2 500 ;
  - la recherche Multi-analyseur doit être terminée ;
  - son poids vaut 1 tant que le joueur n’en possède aucun (`weightIfPlayerHasNoItem`), 0,2 sinon.
- « Posséder » se lit comme `PlayerOrQuestRewardHas` :
  - un objet posé sur une carte du joueur (pas dans l’inventaire d’un colon) ;
  - un objet dans une caravane ;
  - un objet détenu par un site du monde.
- Cette table sert :
  - aux récompenses des demandes commerciales et des camps de bandits (`GiveRewards`, `Reward_Items` : valeur × 0,7 à 1,3) ;
  - au contenu des caches de quête (`SitePartWorker_ItemStash` : 0,7 à 1,3 × courbe des points vers la valeur).
- Les autres catégories qui peuvent sortir sans extension pèsent 15 en tout :
  - 3 (Core), 5, 2,5 et 1 (fréquences) ;
  - 1,5 (livres), 1,5 (qualité supérieure) et 0,5 (matières brutes).
- Une faction tribale qui donne la récompense ajoute 10 (option tribale). Les plans et l’option de l’Empire exigent Royalty.

## Dans Elsewhere

- `src/sim/ai-core-reward-559.ts` :
  - chance de l’option, soit poids / (poids + 15, ou + 25 pour un donneur tribal) ;
  - lecture de la possession sur les cartes, dans les caravanes et dans les caches non visitées, faite une seule fois à la rédaction de la récompense.
- Les générateurs d’Elsewhere ne reproduisent pas les catégories de Core une à une (adaptation déjà déclarée). L’option du cœur d’IA est donc tirée avec sa part de Core avant le choix ordinaire :
  - **demandes commerciales** : par option de récompense, au plus un cœur par demande ;
  - **caches de quête et camps de bandits** : le contenu devient le seul cœur (les compléments en or, plastacier ou uranium de Core ne servent qu’au-delà de 5 500, valeur que ces caches n’atteignent pas).
- Aucun tirage supplémentaire tant que l’option ne peut pas sortir : sans Multi-analyseur, ou avec une récompense trop petite, la suite aléatoire et les récompenses sont celles du schéma 558.
- Validation :
  - une récompense de demande commerciale contenant un cœur d’IA est refusée avant 559 ;
  - une cache contenant un cœur sans information payée l’est aussi.

## Migration

558 → 559 par le seul numéro : aucune quête existante ne change de récompense.

## Restent ouverts

- Les autres catégories de `Reward_ItemsStandard` (livres, objets de qualité supérieure, poids par fréquence) restent l’adaptation existante.
- L’œuvre des armes de qualité excellente et celle du sarcophage à l’inhumation.

## Vérifications

`tests/ai-core-reward-559.test.ts`, 4 cas :

- parts de Core : 1/16, 1/26 avec un donneur tribal, 0,2/15,2 quand le joueur en possède un, et zéro sous 2 500, sans recherche ou avant 559 ;
- brouillons sans chance identiques à ceux d’avant ;
- vraies naissances de demande commerciale et de cache sur la campagne géographique des tests de demandes commerciales, avec Multi-analyseur et une richesse déclarée :
  - le cœur sort, est sauvegardé et relu à l’identique ;
  - il est refusé sous le schéma 558 ;
  - posséder la cache abaisse la chance suivante.
- Voisins : 32 fichiers (demandes commerciales, caches et sites, pourparlers, camps de bandits, récompenses différées, vaisseau d’évasion, terminal et départ du vaisseau, meubles d’art) verts. Défaut trouvé et corrigé : la possession du joueur était lue même quand l’option ne pouvait pas sortir (lecture inutile, et `trade-request-run-447` qui remplace le registre des cartes échouait) ; elle n’est plus lue qu’une fois le Multi-analyseur recherché et la valeur suffisante. `peace-talks-birth-v473` dépasse son minuteur sous quatre processus et passe seul.
- `ship-parts-engine-v452` (test ancien, scénario) : le raid de démarrage du réacteur arrive 85 ticks après le démarrage, selon le calendrier de menaces Core, et abattait la bâtisseuse seule avant la fin de la déconstruction de la poutre. La déconstruction est maintenant engagée avant le démarrage et achevée pendant celui-ci ; les mêmes vérifications (dates du réacteur inchangées, menaces actives, rapport scindé, matières rendues) passent.
- Garde de performances (Yes) : ×1 −3,0 %, ×6 −0,3 %, verdict « ok ».
- Témoins (600 ticks) : seuls le numéro de schéma et l’empreinte de conversion changent ; temps par tick revenus au niveau d’avant le lot 558 (Yes 34,8 ms, Test 10,4 ms, GeneratedSave 53,6 ms), ce qui confirme que la hausse du lot 558 venait de la charge de la machine.
