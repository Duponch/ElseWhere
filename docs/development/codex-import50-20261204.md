# Import 50 · schéma 490 · 4 décembre 2026

## Mildiou

L’assertion de `crop-blight-v270.test.ts` échouait déjà sur `01505fa37`. `c156a0148` a ajouté l’hémérocalle au catalogue des semis, que le test utilisait comme liste des plantes sensibles. Dans Core, `PlantProperties.Blightable` exige une plante semable, une récolte avec rendement supérieur à 0,001 et l’absence de `neverBlightable`. `Plants_Cultivated_Decorative.xml` donne à l’hémérocalle une catégorie de récolte sans rendement. Le test exige désormais explicitement l’immunité de l’hémérocalle, de la rose et de la soie du diable, et garde l’acceptation de toutes les autres cultures du catalogue.

## Validation des migrations

Le profil CPU isole une validation stricte de Les Forges au schéma 490, après quatre validations d’échauffement. Les trois parcours des champs de chantier prennent 583 ms sur ce profil (250 ms pour les propriétaires campagne, 157 ms pour le transport local et 176 ms pour les règles métier locales). Sur le profil candidat, leurs échantillons cumulent 144 ms. La petite vérification propriétaire des pions, évaluée séparément dans le profil initial, reste en place.

Le lecteur privé parcourt les mêmes propriétaires et observe les mêmes règles et le même ordre de refus. Sur les enregistrements ordinaires qu’il vient de décoder, il examine les descripteurs des seuls champs présents, dans l’ordre des déclarations. Les objets à prototype inhabituel et les champs hérités réempruntent la lecture complète. La validation publique continue d’examiner tous les descripteurs. Le lecteur privé réutilise aussi la géométrie des dépôts de cuisine pour les contrôles d’un même appel. Chaque étape historique reste validée par la suite de migration.

Même processus Node, deux bundles esbuild sans `--keep-names`, dix validations d’échauffement par bras, douze paires alternées de cinq validations du même monde. Les temps sont les médianes et les étendues en millisecondes par validation.

| Les Forges | Base `01505fa37` | Import 50 | Delta apparié |
| --- | ---: | ---: | ---: |
| Validation stricte | 1 490,07 [1 074,56 à 1 601,93] | 1 125,67 [791,38 à 1 170,86] | −347,04 [−487,14 à −235,47] |

Les deux bras sérialisent le même état. Le gain apparié représente environ 23 % de la médiane de référence.

L’assertion publique de `forge-migration-v443.test.ts` a passé seule avec `--maxWorkers=1`, dans sa limite de 780 s. Vitest mesure 678,50 s pour le test et le processus complet dure 705,84 s. Elle valide toutes les étapes de la sauvegarde complète, du schéma 266 au schéma courant, puis compare la sérialisation à celle du témoin au seul numéro changé. Le relevé du lot 49 était de 791,17 s dans une autre session et ne constitue pas un bras alterné de cette mesure.

## Noms des candidats et renforts

Une fois la planète préparée, les deux parcours de création transmettent les propriétaires de noms du monde au choix des candidats. L’admission vérifie que le registre appartient au monde confirmé. Les comparaisons de `NameUseChecker` couvrent les mots de tous les noms et les surnoms des noms triples. `Name.UsedThisGame` compare aussi prénom et patronyme pour les triples, et le surnom au nom simple. Les candidats temporaires et les prénoms modifiés par le joueur alimentent la recherche des collisions. Le renouvellement et le rejeu reprennent la même liste de propriétaires.

Les chefs sont les seuls propriétaires présents dans le brouillon actuel. Un chef produit avec un nom simple conserve sa chaîne entière, et une identité native conserve ses composantes. Les chefs restent générés par le producteur actuel, et le choix sans les listes de l’installation conserve les noms français de secours. Le registre est transitoire et la sauvegarde reste au schéma 490.

Pour sept types de renforts tribaux, le choix des armes utilise le budget, les étiquettes, les valeurs marchandes et les coefficients de matériaux Core. Le producteur écarte les options de tir interdites, applique la pondération à l’ensemble admissible dans l’ordre des prix et équipe le propriétaire réel avant le départ des capsules. La variante, sa qualité et son usure sont déjà dans le manifeste persistant existant. Les combinaisons admises emploient des armes, des modèles et des pictogrammes déjà au catalogue.

La génération de la tenue, les autres types de renforts et le tirage global du producteur restent adaptés. Le couteau du pénitent et du villageois exige encore des variantes métalliques absentes. Une tenue exacte doit notamment reprendre les exclusions de couche, les essais de combinaison, les exigences de faction et les substitutions dues au froid.

## Témoins Steam

| Témoin | Ticks locaux | Recharge avant et après | Publications adoptées | Anniversaire natif | Histoires exactes | Tâches / réservations reprises | Analyse et conversion |
| --- | ---: | --- | ---: | --- | ---: | ---: | ---: |
| Yes | 600 | Identique | 4 | Hors carte | 24 | 12/12 · 32/32 | 10,39 s |
| Test | 600 | Identique | 4 | Hors carte | 6 | 3/3 · 2/2 | 10,45 s |
| GeneratedSave, test explicite | 600 | Identique | 4 | Sur la carte | 58 | 29/29 · 60/60 | 9,81 s |

Les anniversaires ont franchi le seuil et leurs sauvegardes se rechargent à l’identique. Les contrôles métier passent et les empreintes des trois sources restent identiques. Les durées de ce tableau proviennent du passage de qualification.

## Banc de simulation alterné

Le banc utilise les bundles esbuild sans `--keep-names` et le lecteur de terrain journalisé du moteur. Dans un même processus, chaque bras charge le même checkpoint, joue 80 ticks d’échauffement puis huit paires alternées de 70 ticks sur chaque carte. Les contrôles A/A emploient quatre paires. L’analyse RWS et la conversion sont mesurées à partir des mêmes octets en mémoire, en quatre paires sur Yes. Les nombres sont les médianes et les étendues observées.

| Charge | Base | Import 50 | Delta apparié |
| --- | ---: | ---: | ---: |
| Yes, simulation (ms/tick local) | 27,855 [24,324 à 44,800] | 27,392 [23,787 à 34,567] | −1,444 [−10,233 à +7,313] |
| Yes, contrôle A/A (ms/tick local) | 33,566 [28,112 à 37,880] | 28,164 [24,142 à 30,404] | −5,993 [−8,064 à −2,201] |
| Les Forges, simulation (ms/tick local) | 42,346 [37,060 à 47,602] | 36,946 [33,930 à 45,476] | −6,247 [−13,200 à +5,055] |
| Les Forges, contrôle A/A (ms/tick local) | 38,783 [34,245 à 52,368] | 35,890 [31,835 à 44,029] | −5,239 [−8,339 à +2,281] |
| Yes, analyse et conversion (s) | 13,190 [12,948 à 13,253] | 13,409 [12,976 à 13,951] | +0,265 [−0,091 à +0,725] |

Les écarts CPU médians sont de −1,114 ms sur Yes et −5,914 ms sur Les Forges. Les A/A montrent une dérive du même ordre. Les mesures ne révèlent pas de ralentissement par tick et ne permettent pas d’attribuer un gain de simulation au lot. Les deux états sérialisés sont identiques, et les deux bras emploient le schéma 490.

## Contrôles

Le typage passe. Les trois groupes de régression couvrent 149 assertions sur les candidats, la création, les renforts, le mildiou et les lecteurs de sauvegarde. Le départ de l’Explorateur fortuné, les vingt assertions de géographie historique et les deux contrôles ciblés des étapes de migration passent aussi. Le test de création refuse un registre appartenant à un autre brouillon et compare le nom proposé à celui de la personne effectivement sortie de capsule.

Le rejeu de `prisoner-surgery-save-v457.test.ts` passe ses huit assertions. Le cas de la prison sur une carte inactive dure 25,29 s, pour une limite de 30 s. Trois assertions de `migration-v101.test.ts` passent, dont le refus strict V91/V101 en 117,81 s, pour une limite de 120 s. La migration du témoin V90 échoue encore sur le délai, à 124,98 s. Le registre externe passe de 844 à 835 entrées. Neuf tests sont retirés après réussite et le délai V90 reste recensé.

## Frontières restantes

`PawnGenerator.GeneratePawnRelations` intervient entre les compétences et les affections initiales. Le tirage Core peut lier un candidat à un réserviste, modifier une personne déjà née ou créer des parents qui restent propriétaires hors carte. Le choix local matérialise les originaux à la livraison et compose encore un lien parmi les seuls sélectionnés. Le prochain changement doit admettre les personnes dès leur tirage, préserver l’ordre des relations directes et pouvoir annuler les effets d’une naissance rejetée. Les affections initiales et la tenue du premier jour suivent cette frontière.

Pour une implantation, `SurgeryInstallImplantBase` prescrit deux doses et une pièce. `Bill_Medical` consomme la première dose selon l’ordre réel des dépôts au début du travail. Le collecteur physique sait transporter les deux familles, tandis que le préparateur compatible avec les toils 4 et 7 ne valide que les doses. Une reprise générale doit encore représenter séparément la prescription de chaque ingrédient, l’ordre des dépôts et le mandat d’une pile dont la première dose est consommée sans épuiser la pile. Ces reprises restent déclarées.

La brume et le son de l’arrivée aquatique restent ouverts.
