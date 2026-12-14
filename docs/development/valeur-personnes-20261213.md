# Valeur marchande des personnes et des animaux comme Core (13 décembre 2026)

## Ce qui change pour le joueur

Elsewhere estimait la richesse de la colonie sans la valeur des personnes ni des animaux. Or, dans RimWorld, le conteur compte cette valeur pour fixer la force des menaces. Les raids, les embuscades et les autres menaces étaient donc plus faibles que dans RimWorld, surtout pour une colonie peuplée ou riche en bêtes.

Désormais, chaque colon et chaque animal de la colonie a une valeur marchande calculée comme dans Core :

- dans la richesse de la colonie, échantillonnée toutes les 501 ticks : le panneau d’économie affiche la ligne « Personnes et animaux » ;
- dans la richesse d’une caravane ;
- dans la richesse de la planète qui fixe la menace des sites.

Un animal blessé a enfin un prix ; il était jusqu’ici refusé.

## Règle de Core

`StatWorker_MarketValue` donne à une personne la valeur de base de sa race (1 750 pour un humain), multipliée par `PriceUtility.PawnQualityPriceFactor`, plus `PriceUtility.PawnQualityPriceOffset`. La statistique `MarketValue` arrondit ensuite à 5 au-dessus de 200.

Le facteur de qualité se compose ainsi :

- **Santé :** `Lerp(0,2, 1, santé résumée)`.
- **Capacités :** pour chacune des onze capacités de Core, ×0,6 si la personne n’en est pas capable (Mouvement au-dessus de 0,15, les autres au-dessus de 0). Sinon, ×`Lerp(0,5, 1, niveau)`. Ce niveau est calculé pour un prix : il ne garde que les dégâts et pertes de membres, les membres artificiels, la douleur et les effets des implants. Les autres affections n’ont pas `priceImpact` : chaleur, maladies, drogues, dos en mauvais état, etc.
- **Compétences :** courbe `AverageSkillCurve` de la moyenne des douze compétences, qui passe par les points (0 ; 0,2), (5,5 ; 1) et (20 ; 3). Une compétence interdite compte pour 0.
- **Âge :** facteur du stade de vie, 0,5 pour un bébé, 0,9 pour un enfant de 3 à 9 ans, 1 ensuite.
- **Traits :**
  - −0,15 pour incisif et douillet ;
  - −0,2 pour voix agaçante et pyromane ;
  - −0,1 pour respiration inquiétante ;
  - −0,15 et −0,1 pour les deux degrés d’attrait pour les drogues.
- **Beauté :** + 0,2 × beauté (de −2 à +2).
- **Plancher :** le facteur vaut au moins 0,1.

Le décalage ajoute la valeur de base de l’objet rendu par chaque membre artificiel ou implant installé. Les pièces en bois et le dentier n’ont pas de prix.

La richesse d’une carte du joueur pour le conteur (`Map.PlayerWealthForStoryteller`) vaut objets + bâtiments × 0,5 + personnes. Les personnes comptent pour la valeur de chaque pion de la faction du joueur (`WealthWatcher.ForceRecount`). Pour une caravane, `Caravan.PlayerWealthForStoryteller` vaut 0,7 × (affaires de chacun + valeur des pions du joueur). Sur une carte temporaire, seuls les animaux comptent par leur valeur.

## Dans Elsewhere

- `src/sim/pawn-market-value.ts` : `humanMarketValue` et `livingAnimalMarketValue`. Le calcul des animaux reprend celui du lot 261 (`calculateAnimalMarketValue261`), avec une saisie clinique réelle pour un animal blessé.
- `src/sim/colony-wealth.ts` : la valeur des personnes (`pawnsKnown`) entre dans le total et dans la richesse du conteur. Les personnes ne sont plus listées « sans prix ».
- `src/sim/caravan-threat-points-592.ts` et `src/sim/world-known-threat-298.ts` : les personnes et les animaux du joueur comptent dans la richesse d’une caravane, et un animal blessé a un prix.
- **Sauvegarde :** le format de l’échantillon de richesse change (`pawnsKnown` peut valoir plus que zéro), d’où le schéma 603 (`PAWN_WEALTH_SCHEMA`). Une ancienne partie garde son échantillon jusqu’au suivant, au plus 501 ticks plus tard.

## Ce qui reste différent

- La valeur d’un cadavre (viande, cuir, fraîcheur) est arrivée le même jour, dans un lot à part : [valeur des cadavres](valeur-cadavres-20261213.md). La rançon d’un colon enlevé est arrivée le même jour : [demande de rançon](rancon-20261213.md) (schéma 604).
- Les esclaves (×0,75) et les hôtes de quête n’existent pas dans Core sans extension.

## Vérification

Sur une copie propre de `main` avec le lot, au schéma 603 :

- typage propre et `python scripts/check-docs.py` sans écart ;
- `tests/pawn-market-value.test.ts` (7 tests) et les 41 fichiers qui touchent la richesse, les points de menace, l’économie et la page des règles : 296 tests passés ;
- `tests/raid-factions-331.test.ts` lancé seul (8 tests) ;
- `npm run test:smoke` (8 fichiers, 43 tests) et `tests/migration-final-validation.test.ts` seul (9 tests) ;
- tests des quêtes livrées le même jour (gisement, cache, camp de bandits, cœur d’IA, source des quêtes) et `tests/prisoner-joiner-gear-580.test.ts` : 39 tests passés.

Cinq oracles supposaient des personnes sans prix ; ils vérifient maintenant que la valeur entre dans la richesse (lièvre apprivoisé, colon en cryptosommeil) ou fixent la valeur des personnes à zéro quand ils imposent une richesse (`raids-v105`). Le test de migration depuis 579 de `prisoner-joiner-gear-580` attendait aussi les états des débris de vaisseau et de l’homme en noir, qui ne naissent qu’au premier pas joué : il les retire de l’attendu et reçoit un minuteur de deux minutes (25 secondes seul).

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
