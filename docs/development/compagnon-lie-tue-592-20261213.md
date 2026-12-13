# Schéma 592 — « a tué mon compagnon lié », points de menace des caravanes, pillard en feu (13 décembre 2026)

Trois écarts avec RimWorld corrigés :
- **« A tué mon compagnon lié ».** C’est un reste signalé par le lot 583 : un animal lié tué par quelqu’un ne donnait pas ce souvenir, parce que la mort d’un animal ne gardait pas son auteur.
- **Points de menace des caravanes.** Le rejeu de la seconde expédition de Yes l’a trouvé : une caravane de 8 colons armés tombait sur un seul hors-la-loi armé d’un couteau, car les incidents de caravane prenaient leurs points dans la courbe des visiteurs (45 à 500, surtout 50 à 100).
- **Pillard en feu.** Le rejeu du siège de Yes au vaisseau s’arrêtait sur une partie invalide au 3e raid (« Tactical path misses its post. ») : deux tribaux en feu, à mi-pas sur leur chemin de panique, se choisissaient une cible, puis la panique leur redonnait un chemin sans retirer cette cible.

## Ce que fait Core

`PawnDiedOrDownedThoughtsUtility.AppendThoughts_Relations` traite aussi les animaux morts.

- **Auteur.** C’est l’instigateur du `DamageInfo` qui tue. L’abattage (`JobDriver_Slaughter`) et l’achèvement d’une proie à la chasse passent par `ExecutionUtility`, qui garde le bourreau comme instigateur.
- **Qui se souvient.** Les personnes liées à l’animal (`PotentiallyRelatedPawns` ayant une humeur), sauf l’auteur lui-même. Un animal n’a pas d’humeur, et aucune personne n’a d’autre relation avec un animal.
- **Souvenir.** Chacune garde contre l’auteur la pensée `killedThought` de la relation `Bond`, `KilledMyBondedAnimal` (`Thoughts_Memory_Social.xml`) :
  - −10 d’opinion pendant 60 jours ;
  - cumul limité à 300 souvenirs, et à 10 par auteur ;
  - effet cumulé dégressif (×0,75 par souvenir), comme les autres « a tué mon… ».
- **Pas d’ami ni de rival.** `OpinionOf` un animal vaut 0 : sa mort ne donne jamais « a tué un ami » ou « a tué un rival ».
- **Personne absente.** `ShouldGetThoughtAbout` demande la même faction à une personne absente de la carte (une personne du monde dans Core).

## Elsewhere, à partir de 592

- **Abattage, chasse et coups.** L’abattage et la fin de la chasse transmettent l’auteur, tout comme les coups violents passés par `commitAnimalImpact` : balles, mêlée et explosions.
- **Souvenir.** La personne liée (`startingPet.bondedPawnId`, aussi rempli par l’import de RimWorld) garde contre l’auteur le souvenir social `killed-my-bonded-animal`, avec les valeurs de Core.
  - Il entre dans l’opinion et dans le détail de la fiche sociale : « A tué mon compagnon lié ».
  - Si l’auteur est la personne liée elle-même, il n’y a aucun souvenir.
  - Une personne en voyage ne le reçoit que pour un animal de la colonie.
- **Code.** `notifyAnimalKilledBy592` dans `src/sim/killed-my-583.ts` ; appels dans `commitAnimalImpact` (`wildlife-health.ts`), `animal-slaughter.ts` et `hunting.ts`.
- **Import de RimWorld.** `KilledMyBondedAnimal` est repris quand l’auteur est une personne importée.
- **Adaptations déclarées, les mêmes qu’au lot 583.**
  - Seul un auteur humain laisse un souvenir. Dans Core, un animal ou un mécanoïde peut aussi en être l’objet, mais ici seuls les humains ont une ligne d’opinion.
  - Seules les personnes présentes physiquement sont concernées : sur une carte ou dans un groupe en voyage.
- **Coûts.** Le calcul n’a lieu qu’à la mort d’un animal lié, tué par une personne : aucun parcours n’est ajouté à chaque tick.

## Points de menace des caravanes

### Ce que fait Core

`StorytellerComp_CategoryIndividualMTBByBiome` tire d’abord l’échéance de l’incident, puis `DefaultParmsNow` lui donne ses points. Toutes les catégories en cause ont besoin de points (`needsParmsPoints`) :
- `Ambush` et `ManhunterAmbush` sont des `ThreatBig` ;
- `CaravanDemand` est une `ThreatSmall` ;
- `CaravanMeeting` est une `Misc`.

Ces points sont `DefaultThreatPointsNow(caravan)`, calculés pour la caravane comme pour une carte :
- **Richesse.** C’est `Caravan.PlayerWealthForStoryteller` : 0,7 × (équipement, vêtements et inventaire de chaque membre, plus la valeur marchande des membres du joueur).
- **Colons libres.** Chacun compte par la courbe de richesse, rapprochée à 65 % de sa santé.
- **Animaux.** Ceux qui peuvent apprendre « Libérer » et ne sont pas à terre comptent pour 0,08 × leur puissance de combat, puis ×0,7 dans une caravane.
- **Tirage.** Le total est multiplié par `CaravanPointsRandomFactorRange` (0,7 à 0,9), puis par l’adaptation, l’échelle de menace et les jours écoulés, et borné comme sur une carte.

Ensuite :
- `IncidentWorker_CaravanDemand` multiplie ses points par 1 à 1,7 entre `CanFireNow` et le choix de la faction qui exécute.
- `ManhunterAmbush` en garde 0,75 ; Elsewhere le faisait déjà.
- Les gardes d’une caravane rencontrée prennent leurs propres points, 550 à 1 000 (`GenerateGuardPoints`), déjà repris au lot 338.

### Elsewhere, à partir de 592

- **Ordre des tirages.** L’échéance est tirée la première, puis les points par `caravanThreatPoints592` (`src/sim/caravan-threat-points-592.ts`), avec le même calcul que les cartes (`computeThreatPoints`, qui reçoit le facteur aléatoire de la cible).
- **Exigence.** Elle tire son facteur de 1 à 1,7 après sa vérification de faction.
- **Adaptations déclarées.**
  - La richesse de la caravane compte ses biens et ses meubles emballés, sans la valeur marchande des personnes ni des animaux. C’est la même limite que sur la carte de la colonie (`colony-wealth.ts`).
  - L’adaptation du narrateur est celle de la carte de la colonie.
- **Avant 592.** Le tirage dans la courbe des visiteurs reste inchangé.

## Pillard en feu

Dans Core, `BurningResponse` est en tête de l’arbre de décision humain (`ThinkTreeDefs/Humanlike.xml`), avant les devoirs de combat : une personne en feu court, puis s’éteint, sans acquérir de cible tant qu’elle brûle. `attachPawnFire` retirait déjà les intentions de combat à l’allumage, mais la révision de la cible en marchant (`reviewRaiderOnTheMove570`, `reviewAssistRoute570`, appelée dans `engine.ts` avant `processBurning`) ne regardait pas le feu.

Cette révision pouvait aussi lancer un saccage (`startTrash581`) : le rejeu a relevé sept tribaux en feu qui gardaient un ordre de mêlée sur un caisson, une poutre ou le réacteur du vaisseau, et deux qui frappaient, car les coups sont joués par la boucle de combat (`advanceMelee`) quel que soit le feu.

À partir de 592 :
- la révision en marchant est sautée pour une personne en feu ;
- `advanceMelee` retire tout ordre de mêlée d’une personne en feu, sans coup porté (une bagarre sociale se termine comme pour une personne à terre).

`tests/burning-raider-592.test.ts` met le feu à un pillard en marche à 22 cases des colons : il court en panique sans jamais recevoir de cible ni d’ordre de mêlée ; au schéma 591, le même montage lui donne une cible. Un second cas donne un ordre de saccage à un pillard en feu : il est retiré sans coup.

## Sauvegarde

Aucun champ nouveau. Les points des caravanes et la révision du pillard en feu ne changent qu’à partir de 592.
- Le souvenir `killed-my-bonded-animal` n’est accepté qu’à partir de 592.
- La limite du nombre de souvenirs sociaux suit le nombre de sortes « a tué mon… » de chaque schéma. Une sauvegarde 591 qui contiendrait ce souvenir est refusée.
- Un monde en 591 migre par le seul numéro.

## Contrôles

`tests/killed-bonded-animal-592.test.ts` :
- un colon abat d’une balle le lièvre lié à un autre colon : seul le colon lié garde le souvenir, à −10. La sauvegarde est valide et se recharge à l’identique ; la même sauvegarde est refusée en 591 ;
- aucun souvenir quand la personne liée tue elle-même l’animal, quand aucune personne n’est l’auteur, ou avant 592 ;
- l’abattage complet d’un animal lié laisse le souvenir contre celui qui l’a abattu.

Le chemin de la chasse (achèvement d’une proie liée, retournée à l’état sauvage) suit le même appel, sans test à part.

`tests/caravan-threat-points-592.test.ts`, sur la caravane acquise du lot 462 :
- une embuscade reçoit exactement `DefaultThreatPointsNow(caravan)`. La caravane de test, un colon et un prisonnier au premier demi-jour, reste au plancher de 35 points de Core, ce qui est le résultat attendu ;
- le prisonnier ne compte pas comme colon libre : avec huit colons, la part des colons est multipliée par huit pour le même tirage ;
- une exigence reçoit ces points multipliés par 1 à 1,7 ;
- avant 592, l’embuscade garde le tirage de la courbe des visiteurs.

`tests/burning-raider-592.test.ts` : un pillard en marche qui prend feu ne se choisit aucune cible ni ordre de mêlée tant qu’il brûle (le même test échoue en 591), et un pillard en feu lâche un ordre de saccage sans porter de coup.

### Passe ciblée

Deux passes, à deux processus :
- 307 fichiers touchant caravanes, incidents, menace, social, animaux, chasse, abattage, migrations et sauvegarde ;
- 59 fichiers de feu, raids, mêlée, saccage et renforts.

Échecs relevés, tous expliqués :
- **Dépassements de minuteur sous charge.** Partie ordinaire de cinq à huit jours, cinq migrations entières des Forges, renforts alliés du lot 482. Relancés seuls, la partie ordinaire passe. Les renforts alliés et la récupération du raid de mécanoïdes dans l’eau (lot 481) passent aussi, et ont été lancés côte à côte sur une copie propre de 591 : même durée (357 s pour la paire). Leurs minuteurs de 330 s et 120 s passent à 600 s et 300 s.
- **Dons diplomatiques du lot 450 (quatre tests).** Leur préparation migre une sauvegarde acquise du schéma 259 à travers toutes les étapes, ce qui prend désormais environ 240 s. Leurs minuteurs de 180 et 240 s sont portés à 900 s ; les quatre tests passent.
- **`animal-area-lifecycle-v465`.** Son attente datait d’avant le lot 587 : un cadavre d’animal dans l’inventaire est refusé en 586 et accepté depuis 587.
- **`diplomatic-gifts-migration-v450`, premier cas** (sauvegarde acquise du schéma 273). Il comparait la sauvegarde migrée à l’original renuméroté. Or les étapes suivantes ajoutent du contenu : budget de chemin et phase physique du schéma 297, vêtements de cuir dans les politiques. La référence est désormais la même sauvegarde marquée 274 puis migrée, comme pour `asNumberOnly`. Le test passe.
- **Échec antérieur, non corrigé.** Le second cas du même fichier échoue déjà en 591 : il fabrique une sauvegarde 273 en renumérotant une partie courante, qui contient la tuque, la phase physique de 297 et le mouvement capturé de Core. Le réparer demande une projection complète vers le schéma 273 dans `tests/scenarios/old-schema.ts`, hors de ce lot.

Le typage et le contrôle des documents passent. Les en-têtes de schéma de six pages, restés à 582, sont mis à jour. Un lien vers le bilan sonore des anciens insectes, retiré avec les grillons de nuit, ne pointe plus vers un fichier absent.

## Publication

Publié le 13 décembre 2026 avec les lots 590 à 597 : commit `19a6c2659`, déploiement Cloudflare `5152b167`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur le commit `99f94b132` (lot 596) : ×1 −5,3 %, ×6 +4,5 %, verdict « ok » aux deux vitesses avec quatre paires.
