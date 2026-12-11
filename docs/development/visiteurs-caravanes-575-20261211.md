# Visiteurs, voyageurs et caravanes marchandes équipés comme RimWorld (schéma 575)

11 décembre 2026, Claude. Suite du [lot 574](drogues-implants-pillards-574-20261210.md), qui signalait les visiteurs en chemise sans arme et les gens des caravanes marchandes sans équipement Core.

## Ce qui change

- **Visiteurs et voyageurs.** Un groupe de visiteurs ou de voyageurs est le groupe pacifique (`Peaceful`) de sa faction dans Core : options, poids et coûts du `PawnGroupMaker`, dépense des points par `ChoosePawnGenOptionsByPoints` (coût maximal de la courbe de la faction, relevé à 1,2 fois le minimum de points d’un groupe, poids par fraction de coût) et **un seul chef de faction** : il pouvait y avoir plusieurs conseillers dans un même groupe, ce que Core refuse (`CanUseOption`, `leaderChosen`). Chaque personne naît avec l’équipement Core de son type (villageois, garde, conseiller), produit par le même générateur que les renforts alliés et les pillards : implants éventuels, vêtements (budget, étiquettes, chapeau melon exigé du conseiller, chaleur selon la saison), repas personnels de `GiveRandomFood` (repas simple, raffiné ou de survie, au lieu du seul repas simple), arme, qualité et usure.
- **Voyageurs des cartes temporaires.** Ils suivent la famille de leur vraie faction : une tribu envoie des guerriers, archers, chasseurs, archers lourds, berserkers et au plus un chef, avec leur équipement tribal et leur pemmican, au lieu de villageois en chemise.
- **Caravanes marchandes** (chez soi et rencontrées sur la carte du monde). Le marchand de ville (`Town_Trader`) et le marchand tribal (`Tribal_Trader`, enfant de `Tribal_Hunter`) ont leur profil Core : vêtements des étiquettes du mercenaire avec le chapeau melon exigé, 400 à 600 d’argent, équipement neuf de qualité normale et une arme à feu de 200 pour le premier ; budget du chasseur, coiffe tribale exigée, arc du chasseur et pemmican pour le second ; implants Core du marchand de ville (chance 0,15, 600 à 1 500). Les gardes (villageois, gardes, mercenaires, guerriers et archers tribaux…) reçoivent l’équipement de leur type, médicaments et drogues de combat compris pour les mercenaires. Les marchandises restent celles du marchand (sur ses bêtes de bât à la maison) ; ses repas personnels ne sont jamais à vendre.
- **Défense.** Un visiteur ou un garde de caravane en défense prend une drogue de combat qu’il porte quand son groupe a été blessé récemment, comme la tâche `Defend` de Core (`JobGiver_TakeCombatEnhancingDrug`, `onlyIfInDanger`).

## Écart corrigé au passage : le corps avant l’arme

Quand un humain armé mourait, son arme tombait d’abord sur la case de sa mort, et comme une case ne porte qu’une pile, **son cadavre ne pouvait plus apparaître** tant que personne ne ramassait l’arme : pas de corps à enterrer, incinérer ou dépouiller. Les visiteurs armés de ce lot l’ont révélé (un marchand tué restait sans cadavre). Dans Core, `Pawn.Kill` pose le cadavre sur la case de la mort (`GenPlace` direct, sinon au plus près), puis `DropAndForbidEverything` lâche l’arme à côté. À partir du schéma 575 : l’arme d’un mort sans cadavre se pose sur la case libre la plus proche autre que la sienne, et un corps dont la case est occupée par une autre pile se pose sur la case libre la plus proche (un corps porté ou retenu attend comme avant).

## Adaptations

- Le négociant exotique garde son profil d’avant (chemise, sans arme) : il ne correspond à aucun type de groupe pacifique de Core.
- Le flux de tirage reste celui des visiteurs d’Elsewhere (pas le générateur global de RimWorld) ; l’ordre suit Core : équipement de chaque personne, puis marchandises du petit marchand.
- Par temps froid, la chaleur libre peut remplacer le chapeau ou la coiffe exigés par une tuque, comme `AddFreeWarmthAsNeeded` ; un nudiste peut partir sans vêtement facultatif.
- L’âge minimal de génération du conseiller (30 ans) et l’âge maximal des tribaux (60 ans) ne sont appliqués à aucune personne née d’un groupe (visiteurs, pillards, alliés) : signalé.
- Dans Core, un mort lâche aussi tout son inventaire autour de son corps (`DropAllNearPawn`) ; ici l’inventaire reste avec le corps (dépouillé, incinéré ou mangé avec lui). Cet écart touche tous les systèmes du corps humain et n’est pas corrigé dans ce lot : signalé.

## Compatibilité

Migration du schéma 574 par le seul numéro : les visiteurs, voyageurs et caravanes déjà présents gardent leur équipement ; les règles s’appliquent aux groupes qui arrivent ensuite.

## Contrôles

- `tests/civilian-gear-575.test.ts` (7 cas) : composition pacifique sur 300 graines (un chef au plus, coût maximal), équipement des deux marchands, visiteurs équipés au schéma 575 et en chemise au schéma 574, départ avec leurs affaires, caravane marchande à la maison, caravane rencontrée, drogue prise en défense, visiteur armé tué : corps sur sa case, arme à côté.
- `tests/burial.test.ts` : la case de la mort occupée par du bois, le corps se pose sur la case voisine libre et l’inhumation suit ; sans aucune case libre alentour, le corps reste retenu comme avant.
- Régression ciblée en deux passes : 52 fichiers des visiteurs, caravanes, commerce et équipement, puis 189 fichiers des morts, cadavres, inhumation, incinération, dépouillement, combat et armes lâchées (1 591 cas). Oracles mis à jour : caravane rencontrée et marchand équipés (`trade-fidelity-338`, `trader-caravans-332`, `assist-tribal-apparel-55`), composition du groupe (`visitor-lord-389`), repas personnel que le visiteur soigné a pu manger (`visitor-care-clinical-v360`) ; les projections vers d’anciens schémas (`schema-384-migration`, `visitor-clothing-314`, `visitor-care-save-v360`, `apparel-trade-save-v456`, `visitor-carriers-390`) partent de visiteurs nés au schéma 574, car l’équipement 575 contient des objets inconnus de ces sauvegardes. Tous verts, sauf trois anciens échecs identiques sur la copie d’avant le lot : `ship-reactor-mech-v451` (deux cas) et la campagne `habitat-apparel-natural` (colon mort au 23ᵉ raid, tick 977 970 sur la copie d’avant, 979 320 ici).
- Garde de performances sur Yes : ×1 −1,4 %, ×6 +3,1 % (verdict « ok » aux deux vitesses).

## Publication

Publié le 11 décembre : commit `795c94e4d`, déploiement Cloudflare `3e4c0df5` à la place de `6c00110b`, copie propre par `git archive`, typage et build Pages verts, 80 contrôles d’octets identiques (production et déploiement).

## Restent signalés

- Les autres naissances humaines n’ont pas encore l’équipement Core de leur type : voyageur qui demande à rejoindre (`Villager`), réfugié de capsule, personnes des quêtes, caravanes étrangères des cartes temporaires, colons de départ.
- Âges de génération par type et inventaire lâché à la mort (voir Adaptations).
