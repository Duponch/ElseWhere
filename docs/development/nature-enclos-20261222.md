# Nature et enclos comme Core

Lot du 22 décembre 2026 (session principale), dans le schéma 657 qui n'était pas encore publié. Référence : RimWorld 1.6.4871.

## Ce qui change en jeu

- **Départ des animaux sauvages.** Un animal sauvage quitte la carte quand la saison ne convient plus à son espèce, quand la température du dehors sort de sa plage de confort de plus de 10 °C (il court), ou au hasard, une fois toutes les 1 440 heures en moyenne. La décision passe avant la faim et le sommeil, comme dans `Animal.xml`. La sortie est tirée au hasard sur le bord. Aucun message. Le repeuplement ne choisit que des espèces que la saison supporte.
- **Répartition entre les enclos** (`WorkGiver_RebalanceAnimalsInPens`, priorité 60) : un dresseur mène une bête vers un enclos moins chargé, avec 20 % d'écart toléré. Un animal marqué « à relâcher » n'est plus mené à un enclos.
- **Nourriture d'un enclos** (`ITab_PenFood`) sur le marqueur : taille, repousse par jour (et moyenne de chaque saison dans l'infobulle), consommation, réserve au sol, jours restants, une ligne par espèce, capacité par espèce.
- **Espèces acceptées** : la fiche du marqueur ne proposait que quatre espèces ; elle les propose toutes, avec « Tout accepter » et « Tout refuser ».
- **Alerte** « Animal attaché affamé » (`Alert_HitchedAnimalHungryNoFood`), après 2 500 tics de Core sans manger.

## Écarts corrigés en chemin

- Une plante se broutait dès 10 % de croissance ; Core demande la croissance de récolte (65 % pour l'herbe et presque toutes les plantes). Un arbre se broute à tout âge, feuilles tombées ou non, mais seulement par les espèces qui en mangent.
- Les sept premières espèces du jeu (cerf, gazelle, muffalo, dromadaire, lièvre, lièvre des neiges, renard) mangeaient ou pouvaient manger des arbres : leur régime (`VegetarianRoughAnimal`) l'exclut.
- Une jeune plante nourrissait autant, à croissance égale, qu'une plante mûre ; la valeur nutritive dépend maintenant de la croissance (`NutritionFactorFromGrowth`). Riz 0,175 (au lieu de 0,18), buisson de baies ancien 0,5 (au lieu de 0,35), cacaoyer 1,5 (au lieu de 2), fumefeuille et psychoïde 0,2 (absents).
- Un animal sauvage affamé partait par le bord le plus proche ; il sort maintenant par une case tirée au hasard, comme `JobGiver_ExitMapRandom`.
- Un dresseur en route ajoutait à sa corde toute bête proche, même déjà dans un bon enclos. Il ne prend plus que celles qui vont au même enclos.

Conséquence : les pâturages nourrissent moins qu'avant. Un troupeau trop grand pour son enclos demandera du foin.

## Fichiers

`wildlife-leaving.ts`, `seasonal-temperature.ts`, `pen-balance.ts`, `pen-food.ts` (nouveaux) ; `wildlife.ts`, `wildlife-exit.ts`, `wildlife-food.ts`, `biome-flora.ts`, `animal-diet-v256.ts`, `animal-leading.ts`, `animal-leading-377.ts`, `work-planner.ts`, `core-animal-alerts.ts`, `native-special-inspection.ts`.

Sauvegarde : un animal nourri peut porter `exiting`, une conduite peut porter `balanced657` ; les deux sont refusés avant le schéma 657.

## Limites

- La capacité s'affiche pour toutes les espèces d'enclos ; Core demande d'ajouter les espèces une par une (liste gardée sur le marqueur).
- `JobGiver_EatRandom` (un animal goûte un objet au hasard, tous les 60 jours) est absent.
- Pas vu à l'écran.

## Contrôles

- `tests/nature-657.test.ts` (huit cas) : départs selon la saison et la température, rééquilibrage entre deux enclos, nourriture et espèces d’un enclos, alerte d’un animal attaché affamé, partie enregistrée en plein repas d’une jeune plante ou d’un arbre.
- 158 fichiers de tests touchant pâturage, enclos, plantes et animaux : 1 515 cas réussis sur 1 525. Les dix échecs ont été traités : cinq cas décrivaient l’ancienne règle de pâturage ou l’ancien départ (adaptés à la règle de Core), un cas suivait encore les noms de zones d’avant le lot 657, un cas avait une fixture invalide, les trois derniers viennent des lots 653 à 655 en cours.
- `tests/crashlanded-colony.test.ts` : le cas du bois brouté utilise un castor géant, qui mange les arbres : le lièvre n’en mange pas dans Core.
- Pas vu à l’écran ; pas encore mesuré par la garde de performance (elle passe avant la publication du jour).
