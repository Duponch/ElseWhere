# Colonies étrangères générées comme Core (schéma 651)

Lot du 22 décembre, confié à l’agent du monde. Branche n° 9 de la [carte des priorités](priorites-20261219.md).

Jusqu’ici, attaquer la colonie d’une autre faction ouvrait une carte avec quelques pièces dessinées par Elsewhere, sans rues, ni éclairage, ni salle à manger. La base est maintenant générée par la même suite de règles que RimWorld (`BaseGen`), selon le niveau technologique de la faction, avec ses habitants, ses défenses et son butin.

## Ce que le joueur voit changer

- **La base est un vrai village.**
  - Un rectangle de 34 à 38 cases de côté, à 12 cases au moins du bord de la carte, coupé par des rues ou des allées pavées.
  - Des bâtiments aux murs de pierre ou de bois : dortoirs (toujours au moins un), salles à manger avec tables, chaises et repas servis, brasseries avec des tonneaux en fermentation, salles de batteries.
  - Dehors, des champs semés d’une seule culture à maturité inégale, parfois avec une petite réserve de récolte, et des génératrices.
  - Des lampes ou des torches dehors et dans chaque pièce, le chauffage ou le refroidissement selon la température.
- **Elle dépend du niveau de la faction.**
  - Une tribu dort dans des lits, des sacs de couchage ou à même le sol, s’éclaire à la torche et se chauffe au feu de camp. Elle n’a ni électricité, ni tourelle, ni mortier.
  - Une civilisation extérieure ou des pirates ont lampes sur pied, radiateurs, batteries chargées, extincteurs automatiques, tourelles et parfois des mortiers.
- **Elle est défendue sur son bord.** Une ceinture de 2 ou 4 cases (une fois sur deux seulement pour une tribu) porte des sacs de sable en lignes interrompues. Hors des tribus, elle a une tourelle pour 30 cases de contour et, quand elle fait 4 cases, un mortier pour 75 cases.
- **Ses mortiers tirent.** Une personne par mortier va chercher les obus posés à côté (5 à 8, explosifs ou incendiaires), charge et tire sur les assaillants, ou sur un bâtiment du joueur une fois sur deux.
- **Ses habitants défendent, puis attaquent.** Ils tiennent le centre de la base. Le message « Les défenseurs de X passent à l’attaque. » paraît quand :
  - 20 % d’entre eux sont perdus ;
  - une blessure tire 40 % de chances, ou un bâtiment endommagé 40 % ;
  - 3 % de chances toutes les heures ;
  - dix heures ont passé ;
  - l’un d’eux est très affamé (moins de 12 % de nourriture).

  Si les deux factions font la paix, ils reviennent défendre la base.
- **Il y a un vrai butin.** Trois à dix piles d’une seule sorte (armes, vêtements, matières premières ou marchandises diverses) d’une valeur de 1 800, sous un toit, en plus des repas, des récoltes et des obus de la base. Tout est interdit au départ.
- **La fin n’a pas changé** : quand plus aucun défenseur ne tient debout, la colonie est détruite. On peut alors revendiquer ou démonter ses bâtiments, et tout emporter en reformant la caravane.
- **Une carte de colonie déjà ouverte dans une ancienne partie garde son ancienne base** et ses anciens défenseurs. Une colonie déjà attaquée puis quittée retrouve ses habitants dans une base nouvelle ; les premiers d’entre eux servent les mortiers.
- **Corrigé au passage** :
  - la petite tourelle ne provoque plus de décharge sous la pluie (`Turret_MiniTurret` n’a pas `shortCircuitInRain`), dans toutes les parties ;
  - un colon ne va plus recharger une torche ou une génératrice, ni cuisiner sur un feu de camp, qui appartient à une autre faction ;
  - un défenseur sorti de la zone à défendre y revient : l’attente entre deux recherches de cible l’empêchait de tracer son chemin.

## Références de Core

Code 1.6.4871, sans extension ; valeurs XML de `Rules_BasePart_*.xml`, `Factions_Misc.xml` et `Core/Defs/MapGeneration`.

| Sujet | Classe | Valeurs |
|---|---|---|
| Place de la base | `GenStep_Settlement` | côté 34 à 38, bord de 12 cases, graine 1806208471 |
| Pile de symboles | `BaseGen`, `SymbolStack` | dernier entré, premier résolu ; règle tirée au poids parmi celles qui peuvent se résoudre |
| Base | `SymbolResolver_Settlement` | points 1150 à 1600, éclairage, extincteurs (0,75 et un par 400 cases), défense de bord, au moins un bâtiment et un dortoir |
| Dehors | `SymbolResolver_BasePart_Outdoors_*` | division en grille (2 à 4 pièces, allées de 1 à 5) ou en deux ; feuille vide 0,01, champ 0,65 (55 % au plus), génératrices 0,3 (9 %), bâtiment 1 ; décor une fois sur quatre |
| Dedans | `SymbolResolver_BasePart_Indoors_*` | dortoir 1,25, brasserie 0,75 (8 %), salle à manger 1,25, batteries 1 (6 %) |
| Pièces | `SymbolResolver_EmptyRoom`, `Doors`, `ExtraDoor`, `EnsureCanReachMapEdge` | seconde porte à 25 %, puis 80 % pour une grande pièce ; chaque pièce rejoint le bord de la carte |
| Température | `SymbolResolver_Interior_*` | refroidisseur au-dessus de 22 °C, chauffage sous 3 °C, second sous −45 °C |
| Défense | `SymbolResolver_EdgeDefense`, `EdgeSandbags`, `EdgeMannedMortar` | lignes de 2 à 5 sacs, trous de 1 à 5 ; 30 et 75 cases ; 5 à 8 obus |
| Courant | `GenStep_Power` | graine 1186199651 ; câble de 13 cases pour une tourelle, batterie neuve chargée de 20 à 50 % |
| Habitants | groupes `Settlement` des factions | tribus, civilisations extérieures et pirates, un chef au plus |
| Butin | `SymbolResolver_LootScatter`, `MapGen_DefaultStockpile`, `ThingSetMakerByTotalStatUtility` | 3 à 10 piles, 1 800, pièce de 300 au plus |
| Défenseurs | `LordJob_DefendBase` | déclencheurs ci-dessus, 25 000 ticks |
| Servants | `LordJob_ManTurrets`, `JobDriver_ManTurret` | obus à 40 cases au plus |

`src/sim/base-gen-map-651.ts` tient une carte de travail privée, `base-gen-symbols-651.ts` la pile et ses règles, `settlement-base-651.ts` publie le résultat, `settlement-loot-651.ts`, `settlement-people-651.ts`, `settlement-power-651.ts` et `settlement-lord-651.ts` portent le reste. L’ancien plan (`foreign-base-layout-263.ts`) et son butin sont supprimés.

## Sauvegarde

- `worldDefence263.base651` : état du groupe (défense ou assaut), date, pertes et dégâts déjà jugés, servants des mortiers. Facultatif, seulement pour une colonie étrangère.
- `factionId` admis sur douze genres de meubles de plus (torche, lampe, radiateur, feu de camp, refroidisseur passif, tonneau, sac de couchage, emplacement, génératrice à bois, extincteur, table, chaise).
- Un de ces meubles sans faction, comme la table carrée d’une ruine, reste libre d’usage et démontable comme avant.
- Les deux champs sont refusés sous le schéma 651. Aucune conversion : une ancienne carte n’a ni l’un ni l’autre.

## Mesures

Carte de 200 × 200 cases, sur une cinquantaine de colonies d’une même planète, machine chargée par d’autres travaux : la base prend 0,12 à 0,94 s, le courant 5 à 280 ms, sur une entrée complète de 2 à 7,8 s dont le reste (relief, plantes, ruines) existait déjà. La pose des ruines, ralentie par le nombre de murs, passe de 3,2 à 1 s sur une grande base tribale grâce à un rejet rapide des bâtiments éloignés, sans changer un seul tirage. En jeu, les règles des défenseurs coûtent environ 3 % d’un tick de la partie d’essai.

## Tests

- `tests/settlement-base-651.test.ts` : valeurs de Core, groupes d’habitants, butin, puis trois vraies attaques de caravane (civilisation extérieure, tribu, pirates) avec validation, rechargement, rejeu identique, publication vers l’affichage, refus sous 651, tir du mortier, passage à l’attaque, retour à la paix et destruction de la colonie.
- Rejoués : sites, camps de bandits, vaisseau d’évasion, sièges, mortiers, torches, sacs de couchage, emplacements, ruines, décharges sous la pluie, repas, imports de bâtiments, mémoire et cartes secondaires, migration finale.
- `tests/rules-page.test.ts` échoue sur la règle `recherche.vitesse`, à cause d’une modification en cours de `research.ts` étrangère à ce lot.

## Écarts restants

- La base suit les règles de Core, pas ses tirages exacts : Core tire la graine de chaque symbole d’un code de hachage de .NET, remplacé ici par un flux propre à chaque colonie. Une même planète ne donne donc pas la base de RimWorld.
- Pas de contenu d’extension : ni salle du trône, ni terminal, ni dépollution, ni sol toxique.
- Pas de sol sur un pont ; un terrain ferme remplace le marais ou l’eau profonde sous un mur de pierre.
- Sac de couchage en tissu ou en cuir léger seulement ; cultures limitées à celles du catalogue ; rien de propre aux armes et vêtements qui n’ont pas de prix commercial dans Elsewhere.
- Un câble ne traverse pas la roche.
- Les dégâts aux bâtiments sont jugés d’après leur somme, sans vérifier que le joueur en est l’auteur : un incendie peut déclencher l’attaque.
- Le rayon de défense reste celui d’Elsewhere (28 cases).
- Pendant l’assaut, les habitants ne cherchent pas à piller ni à enlever les assaillants à terre ; ils attendent près d’eux.
- Le rendu n’a pas été regardé à l’écran.
