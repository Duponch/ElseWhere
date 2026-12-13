# Schéma 590 — masse des caravanes mise en commun, cadavres mangés en route (13 décembre 2026)

Suite des écarts laissés par la [note 587](caravanes-objets-587-20261212.md). Elsewhere vérifiait la charge porteur par porteur : tout objet plus lourd qu’un colon (35 kg) était refusé, carcasses de mécanoïdes et grands cadavres compris. Les cadavres emportés n’étaient jamais mangés en route.

## Ce que fait Core (1.6.4871)

- **Masse.**
  - La capacité d’un porteur vaut 35 kg × sa taille, pour qui peut porter : humain adulte ou bête de bât (`MassUtility.Capacity`).
  - La masse d’une caravane additionne l’équipement et l’inventaire de chacun, sans le poids des corps (`CollectionsMassCalculator.MassUsage`).
  - Sa capacité additionne celle de tous ses membres (`Caravan.MassCapacity`).
  - Aucune règle ne compare un porteur à sa propre capacité.
- **Formation.**
  - La fenêtre refuse seulement une masse totale supérieure à la capacité totale (`Dialog_FormCaravan.CheckForErrors`, « TooBigCaravanMassUsage »).
  - Une caravane reformée peut partir surchargée.
- **Chargement** (`JobDriver_PrepareCaravan_GatherItems.FindCarrier`).
  - Chaque pile va entière à un seul porteur.
  - Ce porteur est d’abord la bête de bât non surchargée au meilleur score : 1 − encombrement − distance/10 × 0,2.
  - À défaut, c’est le colon qui ramasse, s’il n’est pas surchargé. Sinon, une bête de bât ou un prisonnier non surchargé. Sinon, le colon quand même.
  - Un porteur peut donc finir au-dessus de sa capacité. Le colon ramasse dans son inventaire jusqu’à être surchargé avant de transmettre (`IsFinishedCollectingItems`).
- **Voyage.**
  - Une caravane plus lourde que sa capacité ne bouge plus (`Caravan.ImmobilizedByMass`).
  - Sa vitesse suit le rapport entre masse et capacité (`CaravanTicksPerMoveUtility`).
- **Cadavres.**
  - Tout cadavre est un objet emportable : `canLoadIntoCaravan` vaut vrai par défaut, cadavres humains compris.
  - Un cadavre de chair est une nourriture de dernier recours (`DesperateOnly`, `ThingDefGenerator_Corpses`). Il ne se mange que frais (`Corpse.IngestibleNow`).
- **Repas en route** (`Caravan_NeedsTracker.TrySatisfyFoodNeed`, `CaravanInventoryUtility.TryGetBestFood`).
  - Une bête dont le régime admet les cadavres en mange quand elle a faim : chiens, loups, ours, etc.
  - Un humain n’en mange qu’affamé, au stade « Starving », avec la pensée « A mangé un cadavre ».
  - Chaque repas retire une partie extérieure du corps (`Corpse.IngestedCalculateAmounts`).
  - Les bêtes classent leur nourriture selon `CaravanPawnsNeedsUtility.GetFoodScore` : croquettes et foin 5, nourriture de dernier recours pour humains 4, cru médiocre 3, cru savoureux 2, autres aliments sous les repas 1, repas 0. Le score ajoute la nutrition / 100.

## Ce qui change pour le joueur, à partir de 590

- **Une seule masse pour toute la caravane.**
  - La formation n’est refusée que si la masse totale dépasse la capacité totale. Le message est : « La caravane est trop chargée : retirez des biens ou ajoutez des porteurs. »
  - Une carcasse de lancier, un grand cadavre ou un objet de plus de 35 kg part si la caravane a la place.
- **Qui porte quoi.**
  - Chaque pile part entière, sans découpage entre porteurs.
  - Elle va à la bête de bât la moins chargée qui n’est pas surchargée, ou à défaut à son colon : un colon non surchargé d’abord, puis le moins occupé.
  - Les lits de camp emballés suivent le même ordre.
  - Au contact, une bête déjà surchargée ne prend plus rien (`IsUsableCarrier`). La pile va alors à une autre bête de bât ; un meuble emballé reste à son colon, comme une pile quand aucune bête n’est libre (`FindCarrier`).
- **Plus d’annulation en cours de formation pour un porteur trop chargé.** Le ramassage, la remise d’une pile à une bête et la remise d’un meuble emballé n’échouent plus sur la capacité d’un seul porteur : avant 590, la formation était annulée.
- **Voyage.** Rien ne change : l’arrêt pour surcharge et le facteur de vitesse de Core existaient déjà (`group-trip.ts`, `group-route-interval-256.ts`, `planet-navigation.ts`).
- **Cadavres mangés en route.**
  - Un chien de la caravane affamé mange un cadavre d’animal frais emporté, avant les repas.
  - Un colon affamé (faim à zéro) en mange un s’il n’a rien de meilleur, et reçoit « A mangé un cadavre » (sauf ascète, comme sur la carte).
  - Une bouchée retire une partie du corps, la plus proche de la nutrition voulue. Le torse finit le cadavre, qui quitte alors l’inventaire.
  - Un cadavre qui pourrit n’est plus mangé.
- **Les bêtes choisissent leur nourriture comme Core.**
  - La viande vaut 3 au lieu de 4, les œufs fécondés 1 au lieu de 3, et les repas 0 au lieu de 1.
  - Le houblon n’est plus donné aux bêtes en route : Core ne le choisit jamais pour une caravane.

## Adaptations déclarées

- **Distance au porteur.** Elsewhere prévoit tout le chargement au moment de l’ordre, puis le recalcule à l’identique au départ du travail. Le score des bêtes de bât ignore donc la distance ; à égalité, le plus petit identifiant l’emporte.
- **Prisonniers.** Un prisonnier de la caravane ne reçoit aucun bien, comme avant 590.
- **Politiques alimentaires.** Les politiques d’Elsewhere n’ont pas de ligne « cadavres ». Un cadavre n’est donc jamais refusé par une politique, comme sur la carte (lot 568). Dans Core, toutes les politiques de départ les acceptent, sauf « Rien ».

## Ce qui reste différent de Core

- **Cadavres humains.** Core les accepte dans une caravane ; Elsewhere les refuse encore. La dépouille d’Elsewhere renvoie à une personne morte restée dans le monde, et ses vêtements et son équipement sont des piles à part. L’emporter demande de déplacer la personne et son équipement dans le groupe : nouveau format de sauvegarde, déchargement, inhumation, pensées de cannibale en route. C’est un chantier à part entière.

## Sauvegarde

- Aucun champ nouveau. Un monde en 589 migre par le seul numéro.
- Les règles sont gardées par `Number(w.schemaVersion) >= 590` (`SCHEMA_590` de `src/sim/schema-590.ts`).
- Les effets d’inventaire d’une caravane acceptent maintenant un cadavre d’animal mangé entier, en compte négatif.

## Code

- `src/sim/caravan-mass-590.ts` : masse commune, refus global, choix du porteur.
- `src/sim/caravan-corpse-food-590.ts` : cadavres mangés, scores des bêtes.
- `group-capture.ts`, `group-authority.ts` : refus global à la formation.
- `group-loading.ts`, `group-bedroll-loading-256.ts`, `group-packed-animal-loading-258.ts`, `group-animal-formation-256.ts` : chargement.
- `group-animal-food-256.ts`, `group-foraged-ingestion-256.ts` : repas en route.

## Contrôles

`tests/caravan-mass-corpses-590.test.ts` :

- une carcasse de lancier de plus de 35 kg part entière sur le muffalo : 589 la refuse porteur par porteur, et un colon seul est refusé pour la masse totale ;
- ordre des bêtes porteuses et scores de nourriture ;
- en route, un chien mange un cadavre de lièvre et laisse les repas ; en 589, il prend un repas ;
- un colon qui a faim n’y touche pas ; affamé, il le mange et reçoit « A mangé un cadavre ».

Oracles mis à jour, l’ancienne règle restant jouée à 589 :
- `caravan-objects-587` : la carcasse lourde, refusée à 589, part à 590 ;
- `group-regular-freight-v413` : le découpage d’une pile entre porteurs et le meuble refusé à un porteur trop chargé ; à 590, la pile part entière et le meuble est ramassé ;
- `group-packed-animal-v258` : la bête devenue trop chargée refusait la remise ; à 590, le colon garde le meuble (nouveau test).

Passe groupée, avec `--maxWorkers=2` pendant le rejeu de Yes :
- 57 fichiers de caravanes et de groupes : 297 tests verts. Les 3 échecs d’oracle ci-dessus sont corrigés. 9 tests de migration ont dépassé leur minuteur sous la charge ; relancés avec un minuteur long, ils passent.
- 23 fichiers qui forment ou nourrissent une caravane (vaisseau, sites, inventaires, expéditions) : 134 tests verts. 2 dépassements de minuteur, qui passent relancés seuls.
- `starting-packed-world-514` dépasse encore son minuteur de 180 s, fixé dans le test, même relancé seul. Il génère un monde complet sous la charge du rejeu et ne forme aucune caravane.
- Typage sans erreur.

## Publication

Publié le 13 décembre 2026 avec les lots 590 à 597 : commit `19a6c2659`, déploiement Cloudflare `5152b167`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur le commit `99f94b132` (lot 596) : ×1 −5,3 %, ×6 +4,5 %, verdict « ok » aux deux vitesses avec quatre paires.
