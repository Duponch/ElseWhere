# Seconde expédition de Yes vers le vaisseau : former la caravane — schéma 566 (10 décembre 2026)

Suite du [schéma 565](vaisseau-yes-565-20261209.md) : la première expédition (quatre colons, quatre jours de vivres) a perdu le siège six fois. La seconde part mieux préparée : six colons (Frankie, Barra, Chris, Caroline, Josianne, Billy), 2 600 riz, 268 pemmicans, 40 médicaments à base de plantes, 10 médicaments, quatre bisons pour porter les vivres, le thrumbo et le grizzly pour combattre. Former cette caravane depuis Yes a montré une dizaine d’écarts avec RimWorld dans la formation des caravanes. Ils sont corrigés au schéma 566, migration par le seul numéro.

Référence : RimWorld Core 1.6.4871, code de :

- `LordJob_FormAndSendCaravan` (transitions `PauseTransition` / `UnpauseTransition`, `Trigger_MentalState`, `Trigger_NoMentalState`, `TransitionAction_EndAllJobs`), `LordToil_PrepareCaravan_Pause`, `LordToil_PrepareCaravan_GatherAnimals`, `LordToil_PrepareCaravan_GatherItems`, `LordToil_PrepareCaravan_CollectAnimals`, `CaravanFormingUtility.StartFormingCaravan` ;
- `Need_Food` (`PercentageThreshHungry`, `PercentageThreshUrgentlyHungry`), `RaceProperties.FoodLevelPercentageWantEat`, `Need_Rest` (`VeryTired`), `FoodUtility.TryFindBestFoodSourceFor` ;
- `Dialog_FormCaravan.TryFormAndSendCaravan`, `GatherAnimalsAndSlavesForCaravanUtility.CanRoperTakeAnimalToDest`, `Pawn.ShouldAvoidFences`, `Building_Door.PawnCanOpen` ;
- `PawnUtility.CanCasuallyInteractNow` (`IsFormingCaravan`), `WorkGiver_GatherAnimalBodyResources`, `AnimalPenUtility.GetPenAnimalShouldBeTakenTo`, `WorkGiver_InteractAnimal.CanInteractWithAnimal` ;
- `PawnUtility.FertileMateTarget`, `JobGiver_Mate`.

Sources XML : `Duties_Caravan.xml` (`PrepareCaravan_GatherItems`, `PrepareCaravan_Wait`, `PrepareCaravan_GatherAnimals`, `PrepareCaravan_CollectAnimals`, `PrepareCaravan_Pause`), `ThinkTreeDefs` (`SatisfyVeryUrgentNeeds`), `ThinkTreeDefs/Animal.xml` (le devoir du seigneur passe avant `JobGiver_Mate`), `Keyed` anglais (`MessageCaravanFormationPaused`, `MessageCaravanFormationUnpaused`, `CaravanRoamerCannotReachSpots`).

## Ce que Yes a montré, et ce qui est corrigé

### Un bison en préparation se met à saillir, et la caravane est annulée

Pendant le rassemblement, un bison commence une saillie, et la préparation s’annule (« un animal ne peut plus suivre »). Dans Core, un animal rassemblé pour une caravane suit le devoir `PrepareCaravan_Wait`, qui lui donne toujours une tâche avant que son arbre de décision n’atteigne `JobGiver_Mate` : il ne s’accouple pas.

**Corrigé** (`animal-life.ts`, `CARAVAN_NO_MATING_SCHEMA_566`) : un mâle sur une ligne de préparation ne commence plus de saillie. Une femelle sur une telle ligne n’est pas non plus choisie comme partenaire : chez Elsewhere, une femelle visée attend sur place (adaptation existante) et bloquerait le rassemblement ; Core la laisserait marcher.

### Les bisons ne sortaient pas de leur enclos

L’enclos des bisons a un portillon fermé (case 89, 162). La formation acceptait les bisons, leurs meneurs allaient les chercher, puis tout le monde attendait au point de rassemblement : un animal rassemblé cherchait sa route avec la navigation d’un animal mené ordinaire, qui n’ouvre pas les portillons fermés, et respectait sa zone autorisée. 6 800 ticks plus tard, Billy, épuisé, entrait en errance psychotique.

Dans Core, un animal d’enclos évite toujours les clôtures (`Pawn.ShouldAvoidFences`), mais passe un portillon que son meneur peut ouvrir (`Building_Door.PawnCanOpen`), et un pion rattaché à un seigneur ne respecte pas les zones autorisées.

**Corrigé** (`wildlife.ts`, `CARAVAN_LED_ROUTE_SCHEMA_566`) : un animal rassemblé pour une caravane se déplace avec la navigation des animaux domestiques transporteurs d’Elsewhere (portes et portillons ouverts physiquement, jamais de clôture pour un animal d’enclos), sans zone autorisée.

Dans Core, la fenêtre de formation refuse d’emblée le départ quand un animal d’enclos, même mené, ne peut atteindre ni le point de rassemblement ni la sortie (« CaravanRoamerCannotReachSpots »). **Ajouté** (`group-authority.ts`, `ROAMER_REACH_SCHEMA_566`) : la formation refuse un tel animal avec le message « [nom] ne peut atteindre ni le point de rassemblement ni la sortie, même mené par un colon. ». La recherche est la même que celle du déplacement. Un chien ou un ours, qui ne sont pas des animaux d’enclos, ne sont pas concernés.

### Un colon ramenait un bison de la caravane à son enclos

Une fois sortis, les bisons attendaient au point de rassemblement, hors de leur enclos : Cory, resté au foyer, partait aussitôt en ramener un à l’enclos, et la préparation s’annulait. La traite, la tonte, le dressage et l’apprivoisement auraient fait de même. Dans Core, un animal qui forme une caravane n’accepte aucune de ces interactions (`CanCasuallyInteractNow` renvoie faux pour `IsFormingCaravan`, et la mise à l’enclos passe par la même règle).

**Corrigé** (`forming-caravan-566.ts`, lu par `animal-handling.ts`, `animal-products.ts` et `animal-leading.ts`) : un animal sur une ligne de préparation est exclu du dressage, de l’apprivoisement, de la traite, de la tonte et de la mise à l’enclos jusqu’au départ ou à l’annulation.

### Le chargement se faisait colon après colon

Elsewhere confiait toutes les lignes destinées aux bêtes de bât au premier colon, puis chargeait la caravane ligne après ligne. Core fait rassembler les animaux et les objets par tous les colons en parallèle (`LordToil_PrepareCaravan_GatherAnimals`, `LordToil_PrepareCaravan_GatherItems`).

**Corrigé** (`group-loading.ts`, `group-driver.ts`, `group-animal-formation-256.ts`, `PARALLEL_LOADING_SCHEMA_566`) : les lignes des bêtes de bât et les animaux à rassembler sont répartis entre les membres (le moins chargé qui atteint la source ou l’animal) ; chaque membre charge sa propre ligne suivante sans attendre que les lignes précédentes soient finies. Le pemmican déjà remis à une bête de bât est reconnu comme chargé.

Sur Yes, la première formation (deux bêtes, chargement en série) partait après 2 765 ticks ; avec les six bêtes et le seul chargement réparti, elle part après 1 539 ticks.

### Les animaux rassemblés suivaient leur meneur pendant le chargement

Dans Elsewhere, un animal rassemblé suivait son meneur, et un meneur dont l’animal s’éloignait de plus de 8 cases s’arrêtait pour l’attendre. Sur Yes, après une crise, Billy est resté sur un lit entouré de murs : le grizzly ne trouvait aucune case libre à côté de lui, et Billy attendait le grizzly. Le chargement est resté bloqué. Dans Core, pendant le chargement, les animaux attendent au point de rassemblement (`LordToil_PrepareCaravan_GatherItems`, devoir `PrepareCaravan_Wait`) et les colons chargent librement ; les meneurs ne reprennent leurs bêtes qu’au moment de sortir (`LordToil_PrepareCaravan_CollectAnimals`).

**Corrigé** (`group-animal-formation-256.ts`, `GATHERED_ANIMALS_WAIT_SCHEMA_566`) : pendant le chargement, un animal rassemblé rejoint le point de rassemblement (à 2 cases au plus) et y attend ; son meneur charge sans l’attendre. Aux autres étapes, un meneur trop loin de son animal va le rechercher au lieu de rester sur place.

### Un membre ne mangeait ni ne dormait pendant la formation

Dans Core, les colons d’une caravane en formation mangent et se reposent quand il le faut (`Duties_Caravan.xml`) : pendant le chargement, ils mangent dès qu’ils ont faim (`Hungry`, sous 24 % pour un humain) ; aux autres étapes, seulement quand ils ont très faim (`UrgentlyHungry`, sous 12 %). À toutes les étapes, ils se reposent quand ils sont très fatigués (`VeryTired`, sous 14 %). Un colon qui s’effondre d’épuisement reste dans la formation, qui l’attend. Elsewhere ne laissait aucun besoin à un membre : Billy, épuisé par sa crise, s’effondrait, et la formation était annulée (« L’effondrement physique engagé doit se terminer avant la formation »). Un membre qui mange ou dort comptait d’ailleurs comme une « activité concurrente », qui annulait aussi la formation.

**Corrigé** (`group-driver.ts`, `FORMATION_NEEDS_SCHEMA_566`) : aux seuils de Core, un membre mange ou se repose avec les règles ordinaires d’Elsewhere, et la formation l’attend. Un effondrement d’épuisement est traité comme hors formation : le colon dort au sol, puis reprend. Une fois son besoin servi, le membre retourne à la formation : il ne reçoit ni travail, ni loisir, ni soins urgents à donner (dans Core, le devoir de formation remplace son comportement ordinaire). Les états physiques passagers (vomissement, étourdissement, fuite, feu, descente d’un meuble, dépôt d’une cargaison) n’annulent plus une formation engagée ; une bagarre (`SocialFighting`, une crise dans Core) la met en pause comme une crise. Une nouvelle formation refuse toujours un colon dans l’un de ces états.

Deux défauts trouvés en le vérifiant sont corrigés :

- l’offre de besoins d’Elsewhere propose aussi le sommeil selon l’emploi du temps : appelée pour la faim, elle envoyait la nuit des membres reposés (57 %) dormir dans leur lit, loin de la sortie. Le repas et le repos sont maintenant proposés séparément, chacun à son seuil de Core ;
- le repas qu’un membre tient en mangeant était compté comme cargaison de la caravane : le calcul de masse échouait, et le chargement suivant (« Le chargement ne peut plus être confirmé »), ou la remise d’un sac à un bison, annulait la formation, parfois sans message. Ce repas, ou une cargaison tenue pendant un état passager, n’est plus compté (`formationHeldPile566`).

Rejoué sur Yes depuis l’état bloqué : Billy mange, dort environ 2 600 ticks au pied de son lit, charge ses 9 lignes, puis la caravane sort.

Avec toutes ces règles, la formation complète de Yes part après 3 176 ticks (environ 1 h 15 de jeu) : les colons mangent quand ils ont faim, et les bêtes, qui attendent au point de rassemblement pendant le chargement, sont reprises à la sortie.

### Une crise mentale pendant la formation annulait la caravane

Dans Core, quand un membre d’une caravane en formation entre en crise, la formation se met en pause (« La formation de la caravane reprendra quand tout le monde se sera remis de sa crise ») et tous les membres reprennent leur comportement ordinaire (`PrepareCaravan_Pause` lance `MainColonistBehaviorCore`). Quand plus personne n’est en crise, la formation reprend et chaque membre termine la tâche qu’il avait prise (`TransitionAction_EndAllJobs`). Elsewhere annulait la préparation, et en silence quand l’annulation venait du moteur.

**Corrigé** (`group-driver.ts`, `group-human-admission-257.ts`, `CARAVAN_PAUSE_SCHEMA_566`) : la crise d’un membre met la préparation en pause (`paused566`, sauvegardé) avec le message « Formation de la caravane en pause : elle reprendra quand tout le monde sera remis de sa crise. ». Les membres vivent normalement : travail, repas, habillement. À la fin de la crise, chaque membre termine sa tâche (sa cargaison de travail est déposée sur la carte après une vérification de tous les dépôts), puis « Vos colons reprennent la formation de la caravane. ». Pendant la pause, l’admission des membres n’est pas réexaminée.

Rejoué sur Yes : Billy entre en errance psychotique 200 ticks après le début de la formation. La formation reste en pause environ 5 300 ticks, reprend ; Billy, épuisé, mange, dort, puis charge ses lignes, et la caravane part 8 482 ticks après le début de la formation. La partie, validée tous les 20 ticks, reste sauvegardable tout du long.

Trois défauts trouvés en vérifiant la pause sont corrigés au passage :

- l’annulation d’une préparation remettait chaque membre au repos sans lâcher la tâche qu’il avait commencée (ici, aller mettre un vêtement), ce qui rendait la partie **impossible à sauvegarder** (« Invalid equipment phase », puis « Invalid meal reservation ») : depuis le schéma 566, un membre occupé à sa propre tâche la garde ;
- un membre en attente d’inactivité (promenade de Core, `Wait`) au début de la formation ou à sa reprise gardait cette attente pendant que la formation le déplaçait : partie **impossible à sauvegarder** (« Invalid actual local civil wander task »). Core termine la tâche en cours de chaque membre au début (`StartFormingCaravan`, `EndCurrentJob`) : l’attente est maintenant terminée elle aussi ;
- le message de refus d’une bête gestante était une phrase interne en anglais : il est maintenant en français (« Une bête gestante ne peut pas encore quitter la carte : sa gestation hors carte n’est pas encore prise en charge. »).

## Partie jouée

Depuis la sauvegarde Yes convertie (schéma 565, tick 1 230 575), outil privé `tmp/import67/form.ts` : six colons, quatre bisons, le thrumbo et le grizzly, 42 lignes de vivres et de médicaments. Rassemblement, sortie des bisons par le portillon, chargement réparti entre les six colons (les bêtes attendent au point de rassemblement, les colons affamés vont manger), reprise des bêtes à la sortie, départ au tick 1 233 751. La sauvegarde est valide au départ.

Le voyage vers le vaisseau (environ 16 jours de jeu) et le siège restent à jouer au prochain lot. Le foyer de Yes, avec ses sept colons restés sur place, se simule à environ 28 ticks par seconde sans affichage, soit environ neuf heures de calcul pour le trajet.

## Limites signalées à Saf

- **Bêtes gestantes** : Elsewhere refuse encore qu’une bête gestante parte en caravane : il n’y a pas de propriétaire hors carte pour la gestation, la fausse couche et le nouveau-né si la caravane disparaît. Dans Core elles voyagent. Sur Yes, 9 bisons sont concernés.
- **Membre à terre** : un membre tombé pendant la formation annule encore la caravane ; Core le retire de la liste et le fait porter (`Notify_PawnLost`, `gatherDownedPawns`).
- **Manger dans son inventaire** : sur une carte, un colon d’Elsewhere ne mange jamais la nourriture qu’il porte (seulement la bière, les drogues et l’ambroisie). Core la compare à celle de la carte (`FoodUtility.TryFindBestFoodSourceFor`, `canUseInventory`, l’inventaire pénalisé de 32 points d’optimalité, la carte selon la distance). Sur Yes, Billy, très affamé à la sortie avec du riz et du pemmican sur lui, retourne manger au foyer. C’est une règle générale de l’alimentation : elle fera un lot à part.

## Contrôles

- Tests du lot (`tests/caravan-formation-566.test.ts`) : 9 cas, dont la migration 565 → 566 par le seul numéro et le refus d’un marqueur de pause dans une sauvegarde 565 ; chaque règle est comparée au schéma 565.
- Quatre anciens contrats attendaient l’annulation de la formation sur une bagarre, un étourdissement, un vomissement, un feu ou un chancellement sous une balle (`formation-stagger-save-reader`, `group-admission-v412`, `group-admission-late-social-v412`). Ils restent vérifiés au schéma 565, avec un validateur strict du schéma précédent (`validateCampaignSchema565`), et la règle de Core est vérifiée à côté au schéma 566.
- Série voisine (formation, caravanes, groupes, animaux, crises, besoins, repas, sommeil) : 85 fichiers, 439 cas verts, 7 sautés comme avant.
- Typage vert.
- Garde de performance (`node scripts/perf-guard.mjs`, Yes) : ×1 −1,0 % (42,06 et 41,82 ms par macro-tick contre 41,70 et 43,05), ×6 +1,2 % (24,00 et 23,85 contre 23,66 et 23,61), verdict « ok » aux deux vitesses.
- Yes, sans affichage (outils privés sous `tmp/import67/`) : formation complète jusqu’au départ (3 176 ticks), crise de Billy rejouée jusqu’au départ (8 482 ticks, partie validée tous les 20 ticks), et l’état bloqué de Billy et du grizzly rejoué jusqu’à la sortie.

## Publication

Publié le 10 décembre à la demande de Saf : commit `a64a300a3`, copie propre par `git archive`, typage et build Pages verts, déploiement Cloudflare `12dfa3d4` à la place de `4d03c9e4` ; 26 contrôles d’octets identiques entre le build et les deux adresses (production et déploiement). Procédure et reçus : `tmp/publication-20261210-566/`, jonction `node_modules` retirée par `cmd /c rmdir`.
