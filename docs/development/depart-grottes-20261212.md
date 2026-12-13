# Départs refusés par la génération (12 décembre 2026)

Sans schéma. Une nouvelle partie pouvait être refusée avec « Actual Base_Player candidate refused: Roof intersects a tree. » et revenir à l'écran « Créer le monde ». Trouvé pendant les captures de la [cinématique d'ouverture](cinematique-ouverture-20261212.md).

## Résultat pour le joueur

- Un site de montagne avec des grottes démarre une colonie, avec ses champignons de bois (timbershroom) dans les grottes.
- Les autres départs refusés, trouvés en rejouant des sites, sont corrigés aussi : un renard roux ou un lièvre des neiges comme animal de départ, une pile tombée sur une colonne de ruine ou sous une nacelle luisante, une plante sous une ruche, un animal sauvage tiré à terre, un colon trop faible pour la maladie de cryptosommeil, un colon fiancé à un chef de faction.
- Une partie commencée avec un cocktail Molotov ou du carburant chimique parmi les possessions peut de nouveau être sauvegardée.
- **Dans toute partie en cours**, interdire une pile de carburant chimique ou un arbre emballé n'empêche plus de sauvegarder ni d'actualiser l'affichage. Une ruche qui pousse sur une plante non plus.
- Les capsules s'ouvrent sur ces cartes. Après la première correction, elles restaient fermées.

## Causes

Fréquence avant correction, planète fixe, cartes de 200 cases :

| Sites | Joués | Arbre sous un toit | Animal de départ | Pile sur une colonne |
| --- | --- | --- | --- | --- |
| Tirés au hasard | 45 | 2 | 1 | 1 |
| Montagneux | 40 | 19 | 2 | 1 |

### 1. Un arbre sous un toit

- **D'où vient le message.** `createGeographicNewGame256` valide la carte terminée avec les règles de la sauvegarde. `validateRoofing` (`src/sim/roof-save.ts`) refusait tout arbre sous un toit.
- **Pourquoi maintenant.** Depuis le schéma 408, le champignon de bois pousse dans les grottes, donc sous le toit naturel de la montagne. Pour Core, c'est un arbre ; notre règle datait d'avant lui. Les 21 refus viennent de lui.
- **RimWorld, vérifié** (Core 1.6 décompilé) :
  - `WildPlantSpawner.CheckSpawnWildPlantAt` et `PlantUtility.CanEverPlantAt` ne lisent aucun toit pour refuser un arbre ; sous un toit naturel, seules les plantes de grotte sont tirées ;
  - `Plant_Timbershroom` hérite de `TreeBase` et porte `cavePlant` ;
  - `GenStep_Plants` peut aussi laisser un arbre ordinaire sous un toit construit, par exemple celui d'une batterie d'avant-poste ;
  - `interferesWithRoof` arrête seulement ceux qui construisent un toit et ceux qui sèment.
- **Correction.** Le refus ne vaut plus que pour une sauvegarde antérieure au schéma 408. Les règles de construction d'un toit et de semis ne changent pas.
- **Ailleurs.** Les camps, colonies et sites de quête passent par la même génération : leurs cartes avec grottes étaient refusées de la même façon. L'import RimWorld retirait les arbres sous un toit ; il les garde.

### 2. Les capsules ne s'ouvraient pas

- **Cause.** `captureStartingPlacePhysics256` levait une erreur pour toute plante absente de sa table : champignon de bois, houblon, soie du diable, cacaoyer, rose, entre autres. La praticabilité du cacaoyer manquait aussi dans `actual-local-districts-256.ts`.
- **Portée.** La même lecture sert aux caissons cryogéniques. Celle du cacaoyer sert aussi aux météorites, aux vaisseaux écrasés et aux infestations : une colonie qui cultive ces plantes pouvait y tomber. Cas déduit de la lecture du code, non joué.
- **RimWorld, vérifié** dans les Defs : toutes ces plantes sont sélectionnables, et le cacaoyer se traverse sans s'y arrêter, comme les autres arbres (`TreeBase`).

### 3. L'animal de départ

- **Cause.** Deux espèces d'un ancien profil, le renard roux et le lièvre des neiges, n'étaient pas admises comme animal possédé.
- **Correction.** Elles le sont depuis le schéma 256, celui des animaux de départ.

### 4. Une pile sur une colonne

- **Cause.** L'acier dispersé au départ pouvait tomber sur une colonne de ruine. La sauvegarde d'Elsewhere n'y admet pas de pile.
- **Correction.** L'objet passe à la case suivante dans l'ordre de recherche de Core. Même règle pour une urne et une stèle. **Adaptation** : dans Core, un objet lâché (`GenPlace`) peut finir sur une colonne.

### 5. De l'acier sous une nacelle luisante

- **Cause.** Une ruche de grotte posait sa nacelle luisante sur l'acier dispersé au départ, qui restait sous le bâtiment.
- **RimWorld, vérifié.** `HiveUtility.SpawnExtras` pose la nacelle avec `WipeMode.VanishOrMoveAside` : l'objet s'écarte sur une case voisine.
- **Correction.** La pile s'écarte, comme pour les ruches des temples.

### 6. Un cocktail Molotov de qualité « affreuse »

- **Cause.** Le Molotov des possessions de départ tirait une qualité que la sauvegarde refuse. La partie démarrait, puis ne pouvait plus être sauvegardée une fois la capsule ouverte : 2 parties sur 91.
- **RimWorld, vérifié.** `StartingPawnUtility` ne tire une qualité que pour un objet qui en a une, et une grenade n'en a pas.
- **Correction.** Plus de tirage pour le Molotov. Une capsule déjà enregistrée avec un tel objet s'ouvre normalement et le rend ordinaire.

### 7. Un animal sauvage tiré à terre

- **Cause.** Une vieille blessure très douloureuse pouvait mettre un animal à terre dès sa création, par exemple un écureuil mordu au torse. La génération s'arrêtait là et toute la carte était refusée (« clinical-downing »).
- **RimWorld, vérifié.** `PawnGenerator.GenerateInitialHediffs` remet la santé de l'animal à neuf et refait tous ses tirages, au plus 80 fois.
- **Correction.** Même boucle. Elle vaut aussi pour les troupeaux, les bêtes enragées et les autres animaux créés en cours de partie.

### 8. Un colon trop faible pour la maladie de cryptosommeil

- **Cause.** Le scénario de l'atterrissage forcé donne cette maladie à un colon sur deux. Un colon âgé et blessé, encore debout, tombait à terre avec elle, et la carte était refusée.
- **RimWorld, vérifié.** `ScenPart_ForcedHediff.AllowPlayerStartingPawn` écarte d'avance, au choix des colons, une personne que la maladie mettrait à terre ou tuerait, sauf à partir du soixante-dixième essai.
- **Correction.** Même filtre, au même endroit : après la santé, avant les vêtements. Le cas des soixante-dix essais n'a jamais été rencontré ni joué.

### 9. Du carburant chimique interdit

- **Cause.** Les possessions de départ arrivent interdites, comme tout bien interdit par le joueur. Le contrôle propre au carburant (`src/sim/biofuel-save.ts`) tenait une liste fermée de champs et refusait celui-là : départ refusé pour une tribu, partie impossible à sauvegarder pour un atterrissage. Trois parties sur 61.
- **Hors du départ.** Interdire soi-même une pile de carburant donnait le même blocage dans n'importe quelle partie. L'arbre emballé avait la même liste fermée.
- **Correction.** Les deux contrôles acceptent l'interdiction, sous la règle commune à tous les biens (schéma 256). Les autres matières simples ont été essayées une par une : aucune autre n'est touchée. Vêtements, armes, œufs et cadavres ont leur propre champ et n'ont pas été essayés ici.

### 10. Une plante sous une ruche

- **Cause.** Une ruche ou sa nacelle luisante pouvait naître sur une plante, par exemple un champignon lumineux. La sauvegarde refuse une plante sous un bâtiment : une partie sur 57 refusée au départ.
- **Hors du départ.** Une ruche active produit des nacelles et des ruches filles en cours de partie : le même refus pouvait bloquer la sauvegarde d'une colonie voisine de grottes. Cas reproduit sur une petite carte préparée, pas sur une vraie partie.
- **RimWorld, vérifié.** `GenSpawn.Spawn` efface d'abord ce que le bâtiment recouvre ; une plante disparaît sans récolte ni souche.
- **Correction.** Même effacement, à la naissance et en cours de partie (`src/sim/plant-wipe-256.ts`).

### 11. Un colon fiancé à un chef de faction

- **Cause.** Un colon de départ peut être fiancé au chef d'une faction. Le choix du nom de famille du futur couple (schéma 506) est gardé sur les deux personnes, mais la liste de champs admise pour un chef ne le connaissait pas : une partie sur 117 refusée.
- **Correction.** Un chef accepte les mêmes champs tardifs qu'une personne en caravane (`src/sim/held-pawn-keys-565.ts`).

### Au passage

Le couvert du champignon de bois passe de 25 % à 40 % (`fillPercent` de Core).

## Pourquoi pas de nouveau schéma

Les états acceptés maintenant étaient refusés avant : aucune sauvegarde existante ne peut les contenir. La correction élargit la validation et n'ajoute aucun champ. Deux tirages changent pour une même graine :

- le filtre du cryptosommeil consomme quatre tirages par candidat de l'atterrissage forcé, comme Core : une graine connue donne d'autres colons qu'avant ;
- un départ avec un cocktail Molotov tire une qualité de moins.

Le reste de la génération ne change que sur les cartes qui étaient refusées.

## Vérifications

**Vraies nouvelles parties**, par le chemin du joueur (personnes préparées avant la carte), sans navigateur : génération, 250 ticks joués, capsules ouvertes, validation, sauvegarde relue à l'identique. Chaque partie a sa propre planète.

| Série | Parties | Refus | Causes trouvées |
| --- | --- | --- | --- |
| 1 | 91 | 4 | Molotov (2), animal à terre, cryptosommeil |
| 2 | 61 | 3 | carburant chimique |
| 3 | 57 | 1 | plante sous une nacelle |
| 4 | 117 | 1 | chef de faction fiancé |

Les neuf parties refusées ont été rejouées après correction : toutes démarrent. Les quatre séries couvrent l'atterrissage forcé, la tribu perdue, l'explorateur riche et la brutalité nue, sur des cartes de 250 et 275 cases.

**Planète fixe, 40 sites montagneux, 200 cases** : 22 refus avant, aucun après.

**Tests** : 168 fichiers liés sous trois processus. 156 passent du premier coup, 4 sont sautés. Les 8 autres ont buté sur leur minuteur (7) ou sur une pièce de `tmp/` absente de la copie (1) ; relancés avec un minuteur long et cette pièce, ils passent tous. Typage propre.

**Non faits** : navigateur, garde de performance, et `rws-human-assaults-480` et `mechanoid-water-raid-481`, trop longs pour ce lot.

## Limites

- **Deux animaux encore incomplets.** Le renard roux et le lièvre des neiges de départ appartiennent à la colonie et gardent leur dressage sans entretien. On ne peut encore ni les apprivoiser dans la nature ni les dresser, alors que Core le permet. C'est une règle à part entière, avec un nouveau schéma.
- **Dessin du champignon de bois.** Il existait déjà ; il n'a pas été revu dans un navigateur ici.
- **D'autres refus rares restent possibles.** Chaque série en a révélé un nouveau, le dernier à une partie sur 117. Aucune série complète n'a suivi la dernière correction.
- **Animal toujours à terre.** Un animal qui resterait à terre après 80 nouveaux tirages refuserait encore la carte ; Core le garde à terre. Aucun cas rencontré.
- **Garde de performance.** Pas relancée. Changent la génération, l'ouverture des capsules et la validation ; en cours de partie, une seule recherche de plante à la naissance d'une ruche ou d'une nacelle.

## Publication

Publié le 13 décembre avec les lots 586 à 589 et le correctif des départs refusés (commit `bf10d672c`, déploiement Cloudflare `613a2d04`) ; garde de performance dans [la note 589](caravanes-depart-betes-589-20261213.md#garde-de-performance).
