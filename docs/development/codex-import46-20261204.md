# Import 46

Branche `codex-import46`, depuis `7727a1fb8` (schéma 479). Les sources Steam ont été lues sur place. Les sources de référence sont les définitions Core et le code 1.6.4871.

## Échecs signalés

| Cas | Cause vérifiée | Correction |
| --- | --- | --- |
| `furniture-c-363.test.ts`, couchage double et sac double | Oracles périmés. Pendant quatre ticks locaux les deux personnes étaient couchées dans leurs places, mais le prochain `Need_Rest.NeedInterval` n’était pas arrivé. | Vérifier à chaque tick les deux mandats, leurs cases et la valeur exacte du repos. À chaque phase individuelle de 150 ticks Core, le gain est celui de la couche, avec l’efficacité 0,8 pour le couchage au sol. |
| `rws-import.test.ts`, pantalon et rapport | Oracles périmés. `Apparel_Pants304` de la Petite colonie porte le `stuff` `WoolSheep`. `Items_Resource_Stuff.xml` donne une vraie définition distincte de `WoolMuffalo`. | Vérifier `sheep-wool-pants`, sa matière de vêtement et la ligne « repris » du rapport français. |
| `rws-production-import.test.ts`, coiffe tribale | Fixture historique périmée. L’import actuel ajoute `sheep-wool: false`, une clé de filtre future pour le schéma 400. `Apparel_Headgear.xml` confirme 50 unités de tissu, 6 000 ticks Core de travail, Artisanat 4, trois postes et la faction tribale. | Valider la vraie facture actuelle, son refus en 400, puis une facture du catalogue 400, acceptée en 400 et refusée en 399. |
| Couvre-chefs de `WoolSheep` | Défaut produit trouvé pendant la vérification. La liste locale des tissus rabattait encore tuque, masque et voile en tissu ordinaire. | Réutiliser la liste de tissus du catalogue de confection. Le contrôle conserve la matière réelle sur les quatre familles de couvre-chefs en tissu concernées et relit à l’identique. |

L’import des zones de stockage signale une fois par zone leur première insertion dans le tableau courant à `markStockpileRowsChanged`.

## Lords humains présents à l’import (480)

Le propriétaire local retient les membres originaux dans l’ordre du Lord, la faction du monde, le numéro du Lord, le `curLordToilIdx`, sa durée et les compteurs d’effectif et de pertes violentes. Il reprend les phases ordinaires de `LordJob_AssaultColony` et la chaîne `LordJob_StageThenAttack` (regroupement, assaut, sortie). Une liste ambiguë ou incomplète est déclarée en perte. Chaque personne conserve son identité, sa case, les affections représentables, les vêtements, l’arme et les biens admis par le modèle existant. Le Lord importé possède son propre groupe et ne consomme aucun ticket de naissance du conteur.

Le code Core `Lord.SetJob` isole le tirage de création sous `loadID × 193`. L’import emploie le compteur de `Trigger_TicksPassed` et la plage inclusive 26 000–38 000. Le regroupement emploie `Rand.RangeSeeded(delay.min, delay.max, raidSeed)`, sa cellule, son propre compteur et le seuil de 30 % appliqué lors d’une nouvelle perte. Les décisions collectives s’appliquent à la prochaine frontière locale. La sortie ordinaire suit un vrai chemin à pied et transfère la personne, son arme et ses vêtements vers `WorldPawns` à la bordure, avec leurs identifiants. Le combat, les phases de publication et les sauvegardes sont joués dans le test. La migration 479 → 480 valide d’abord le 479 et change seulement le numéro.

Restent adaptés ou perdus dans ce périmètre les tâches et trajectoires individuelles déjà engagées, les préparations des sapeurs ou brècheurs, la panique, les transitions de vol, enlèvement et dégâts à la colonie, et le ramassage opportuniste. Le rapport RWS indique les écarts rencontrés. Le mouvement et les décisions de la tactique locale restent ceux d’Elsewhere. Une capture locale ultérieure tire la résistance du profil générique, car le `PawnKindDef` individuel n’alimente pas encore ce tirage. Le repli sans registre de factions reste ouvert.

## Frontière physique mécanique

Le rejeu aquatique a exposé un défaut produit du déplacement mécanique. Entre deux ticks locaux, le temps restant du trajet restait calculé au tick entier. Une sauvegarde prise au Core de l’apparition suivante était refusée alors que les autres mécanoïdes avaient encore une arête en cours. Les déplacements en cours rejoignent la passe physique existante des mécanoïdes. La durée restante utilise la phase physique courante. Une régression vérifie aussi un Scyther ordinaire au troisième Core d’un trajet, avec la même arête et une recharge exacte.

## Arrivée mécanique par l’eau (481)

Une occasion de raid mécanique peut tirer la stratégie Core sur une carte de surface côtière ou fluviale. Son poids va de 0 à 0,25 entre 500 et 1 000 points face au regroupement mécanique de poids 1. La recherche d’arrivée précède la composition et la stratégie applique le facteur 0,8. Le candidat doit être une surface d’eau fluviale ou maritime praticable, reliée à la colonie sans ouvrir une brèche. Le remplissage cardinal comprend toutes les cases d’eau praticables dans le rayon horizontal de 30. La première mare candidate doit dépasser 50 cases.

Les destinations distinctes sont tirées dans l’ordre des personnes mécaniques, puis les files séparent les gabarits au seuil strict de 1,5. La première unité de chaque file paraît immédiatement. La suivante attend le délai de 40 ticks Core et sa congruence hachée par carte. Les intervalles reprennent 8 secondes divisées par l’effectif total, avec facteur 2,7 pour les grands. La file détient le vrai acteur et son temps d’étourdissement restant. Le décompte commence à l’apparition. Le contrôle réutilise la simulation physique et la notification de menace existantes, avec une seule lecture d’échéance quand une file est active.

Le contrôle de retrait joue `MapRemoved` sur le camp archivé 736. L’original non apparu rejoint `WorldPawns` avec son identité et ses 197 ticks d’étourdissement. Le camp est retiré et le nouvel état se relit exactement. Ce contrôle a pris 508 s avec validation de tous les schémas intermédiaires depuis 260. Les tests courts jouent une arrivée de trois Scythers sur une carte fluviale générée, un original tiré du XML Scribe, et l’exclusion du pont avec le passage de la frontière entière signée. Le schéma 480 refuse la file future. Sa migration neutre est comparée à l’identique hors numéro.

Le lecteur RWS vérifie la forme de `map/deferredSpawner/requests`, les identités profondes et référencées, le Lord, les positions appariées, les horloges et l’étourdissement. Les graphismes et sons d’apparition ne sont pas sérialisés par Core. La production locale affiche l’arrivée dans le journal et l’alerte, avec les modèles mécaniques existants. La brume et le son Core restent absents. Quand une construction bloque une destination entre le tirage et l’apparition, Elsewhere attend la prochaine congruence. Le choix du district accessible se fonde sur les régions reconstituées localement. Le départ natif utilise le numéro de carte d’Elsewhere lorsque le numéro Core est absent. Le tirage des durées natif suit le hachage Mono et les identifiants locaux. Les imports reprennent les durées sérialisées. Les grands modèles que le générateur mécanique actuel ne tire pas restent ouverts. La file enregistre les grands originaux repris lorsque leur définition est prise en charge.

## Frontière des renforts alliés

Le producteur naturel exige le danger élevé de `DangerWatcher` et une puissance active strictement supérieure à 120 pour `RaidFriendly`. Une bête sauvage enragée peut contribuer à la puissance. La sélection diplomatique exige aussi une menace dont la faction est ennemie de l’allié. `FactionInteraction` offre 15 occasions annuelles à Cassandra et Phoebe, espacées d’au moins 0,4 jour. L’appel radio suit ses propres conditions de contact, d’alliance et de température. Il applique les 25 points de bonne volonté et le délai de 60 000 ticks Core avant la tentative, avec un budget de 800 à 1 000 points. Il reste à raccorder ces deux producteurs et le propriétaire `AssistColony`. Ce dernier a besoin de chercher des cibles humaines, mécaniques et animales à 65 cases, de garder une cible jusqu’à 72 cases et d’avancer vers l’ennemi le plus proche quand la recherche locale échoue. Il rend ensuite les originaux au monde après son trajet de sortie. Son repli ordinaire se déclenche strictement après 25 000 ticks Core. Les temps d’arrivée, de danger thermique et de piégeage restent propres à son graphe.

## Témoins Steam sur le schéma 481

| Témoin | Mode | Ticks locaux | Recharge avant et après | Publications adoptées | Anniversaire natif | Analyse RWS et conversion |
| --- | --- | ---: | --- | ---: | --- | ---: |
| Yes | Normal | 600 | Identique | 4 | Hors carte, franchi et relu | 12,20 s |
| Test | Normal | 600 | Identique | 4 | Hors carte, franchi et relu | 10,46 s |
| GeneratedSave | Test explicite | 600 | Identique | 4 | Sur la carte, franchi et relu | 8,98 s |

Les trois contrats passent sans erreur de validation, de recharge ou de transport. Les empreintes des fichiers source restent identiques. Les publications comprennent un état complet et trois deltas.

## Coût mesuré contre le schéma 479

Le rejeu reprend la boucle du banc de sauvegarde dans deux bundles esbuild sans `--keep-names`. Un seul processus Node alterne A/B puis B/A. Chaque version joue 80 ticks locaux d’échauffement, puis des blocs mesurés de 70 ticks. Les Forges utilisent le même checkpoint dans les deux bras. Yes utilise sa conversion Steam et le journal existant pour les lectures de terrain. Le résultat sérialisé est identique hors numéro de schéma à la fin de chaque comparaison. Les temps sont des médianes suivies de l’intervalle min–max. Le delta est la médiane des différences appariées, calculées avant l’agrégation.

| Charge | Paires | Base | Import 46 | Delta apparié |
| --- | ---: | ---: | ---: | ---: |
| Yes, simulation (ms/tick local) | 8 | 26,946 [20,538 à 35,571] | 29,317 [23,745 à 36,600] | +1,591 [−4,983 à +8,672] |
| Yes, simulation A/A (ms/tick local) | 4 | 21,396 [19,186 à 28,309] | 22,814 [17,038 à 24,096] | −0,829 [−5,015 à +3,149] |
| Les Forges, simulation (ms/tick local) | 8 | 36,280 [26,409 à 45,538] | 36,829 [26,733 à 47,213] | +1,104 [−9,661 à +11,954] |
| Les Forges, simulation A/A (ms/tick local) | 4 | 33,505 [28,410 à 36,336] | 30,850 [26,075 à 36,119] | −1,523 [−9,933 à +5,116] |
| Yes, analyse RWS et conversion (s) | 4 | 13,025 [10,908 à 13,730] | 13,157 [12,555 à 13,896] | +0,132 [−1,175 à +2,988] |

Les deltas médians de simulation restent dans la dispersion de leur contrôle A/A. Le temps CPU du fil de simulation donne +1,779 ms [−4,700 à +6,486] sur Yes et +1,443 ms [−9,600 à +11,829] sur Les Forges. La mesure porte sur le moteur compilé. Elle ne mesure pas l’adoption des publications du Worker dans le navigateur.

Le contrôle de Yes à point fixe recharge avant chaque bloc la même sauvegarde échauffée de 120 ticks locaux. Sur douze paires alternées de 110 ticks, la base donne 31,615 ms [28,183 à 36,102] et le candidat 30,657 ms [26,112 à 40,214]. Le delta apparié donne −0,980 ms [−4,866 à +4,464] et le temps CPU du fil −0,914 ms [−4,255 à +3,845]. Les quatre paires A/A de 110 ticks donnent +1,869 ms [−3,529 à +3,375]. Chaque bloc retrouve le même état sérialisé hors numéro. Les deux séries sur Yes ne font pas apparaître de ralentissement reproductible. La mesure aux Forges et celle de l’import laissent leur écart médian dans le bruit du rejeu.

## Contrôles

Les cinq échecs signalés ont été reproduits sur le départ 479. Après correction, les trois fichiers concernés passent avec 45 assertions vertes et un cas sauté. Les voisins de l’import des objets et de la production passent avec 38 assertions. Le typage final, le scénario des trois Lords et les quatre cas de la file aquatique passent. Le rejeu du registre emploie `scripts/test-regression.mjs --maxWorkers=1` par groupes de quatre fichiers. Le groupe des raids et des mécanoïdes passe ses 22 assertions.

Le rejeu historique couvre vingt fichiers. Le premier passage donne 441 assertions vertes et un délai dépassé dans `natural-events-v227.test.ts`, sur l’archive réelle des Aulnes. Le cas a duré 327 s sur le candidat et 314 s sur `7727a1fb8`, pour une limite de 240 s. Avec un budget individuel de 420 s, le cas passe en 304 s. Il conserve son admission historique avec toutes les étapes de migration, les douze ticks et les comparaisons des vues retenues. Les vingt fichiers totalisent ainsi 442 assertions vertes. Le registre passe de 1 338 à 1 001 entrées à qualifier après 336 assertions rejouées avec succès et le retrait d’un ancien intitulé de `double-bed-construction-v313.test.ts`. Le commit `886fbae3b` avait remplacé cet intitulé par le contrôle vert de l’emballage, du transport et de la réinstallation tournée.

## Suite du carnet

- Terminer le propriétaire `AssistColony`, ses producteurs Core et l’import de ses groupes actifs, puis les préparations chirurgicales à plusieurs doses et les préparations vétérinaires.
- Propager les matières Core du mobilier et des établis dans les recettes, les ordres de travail et les plans importés.
- Lire les biographies solides à l’installation. `SolidBioDatabase.LoadAllBios` utilise les `TextAsset` Unity sous `Backstories/Solid`. Une entrée sans ses deux histoires fournit un nom à part. `PawnBioAndNameGenerator` tire 0,25 avant les histoires mélangeables, choisit la catégorie par son poids, examine la branche des noms préférés et échantillonne vingt biographies avant de filtrer. Conserver les catégories `Offworld` et `Tribal`, le genre, le patronyme imposé, les tâches interdites et `Name.UsedThisGame`. Une biographie rare peut déclencher une seconde recherche sur le tirage 0,5. Les relations, affections de départ et équipements du premier jour suivent ce raccordement.
