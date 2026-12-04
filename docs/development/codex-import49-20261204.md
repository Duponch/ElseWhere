# Import 49 — Validation de migration, collecte opératoire et renforts

Base `e8d44613f`, branche `codex-import49`. Les règles comparées sont celles du jeu de base 1.6.4871.

Références relues dans l’installation et la décompilation locales. `JobDriver_DoBill`, `Toils_Haul`, `Toils_JobTransforms` et `GenPlace` pour la collecte et le dépôt. `Lord`, `Trigger_FractionPawnsLost` et `LordToil_PanicFlee` pour les transitions. `PawnInventoryGenerator`, `PawnGenerator` et les `PawnKindDef` Core pour la préparation des recrues. `PawnBioAndNameGenerator`, `PawnNameDatabaseSolid`, `NameUseChecker` et `Dialog_AddPreferredName` pour les noms.

## Validation des migrations

Le validateur construit une fois les listes des ressources et des meubles admis par le schéma. Les objets posés et emballés partagent la liste de meubles à qualité. Les piles portées sont regroupées par porteur dans le même ordre de lecture. La collecte des identités du sous-sol conserve le contrôle d’unicité atomique. Les contrôles et les messages gardent leur ordre. Le mode de test valide toujours chaque schéma intermédiaire.

Les mesures portent sur les trois fichiers demandés, chacun seul puis les trois ensemble, avec `--maxWorkers=1`. Le fichier des Forges garde son archive publique et ses cas courts. Les deux autres archives publiques de ce fichier restent hors de cette mesure. Les limites des tests restent en place. Une durée au plafond constitue un résultat censuré.

| Durée, secondes | Base seule | Optimisé seul | Base en groupe | Optimisé en groupe |
| --- | ---: | ---: | ---: | ---: |
| `migration-v101.test.ts` | 244,37 | 261,72 | 208,89 | 252,97 |
| `prisoner-surgery-save-v457.test.ts` | 34,11 | 46,24 | 34,00 | 43,48 |
| `forge-migration-v443.test.ts` | 762,79 | 835,19 | 824,38 | 842,71 |
| Cas public des Forges dans son fichier | 721,41 | 791,17 | 779,22 | 797,62 |

Les mesures du tableau sont les durées des assertions relevées par Vitest. Le passage groupé dure 1 081,83 s sur la base et 1 154,47 s sur le candidat, chargements et démarrage compris. Les deux assertions longues de V101 atteignent 120 s en isolation sur les deux bras, puis en groupe sur le candidat. Elles passent sur la base lorsqu’elles sont groupées. L’ancienne prison inactive passe seule sur la base et atteint sa limite de 30 s sur le candidat isolé, puis passe en groupe. Le cas public des Forges atteint sa limite de 780 s sur le candidat dans les deux passages. La base groupée dépasse 30 s sur une assertion de refus des biens futurs dans le même fichier. Cette matrice mesurée sous charge ne démontre aucun gain de durée pour les migrations complètes. Les seules erreurs relevées sont des dépassements des délais Vitest.

## Collecte de médicaments

`JobDriver_DoBill` aux étapes 4 et 7 conserve la cible B, le compte courant, la file ordonnée des autres sources, leurs quantités et la pile réellement portée. Les dépôts déjà inscrits par Core restent distincts des sources. Le prochain dépôt est choisi à l’arrivée au chevet. L’étape de dépôt garde les portions effectivement absorbées par chaque pile ainsi que le mandat sur la pile qui a survécu. Le bilan de quantité vaut pour l’ablation d’un carcinome humain et les opérations vétérinaires raccordées.

Les filtres et les mandats ambigus restent déclarés. Cela couvre notamment les réservations physiques et ordinaires concurrentes que le modèle local représente par un mandat exclusif, les ordres dans une étagère dont l’ordre interne source manque, et le maintien d’un mandat physique sur le résidu d’une pile après administration. Les opérations mélangeant pièces à implanter et médicaments requièrent un registre de recette plus général.

Une dose végétale qui pourrit libère le travail et ses réservations au moment où la pile disparaît. La reprise conserve le pas déjà payé quand la source le prouve. Les décisions ultérieures passent par les trajets locaux d’Elsewhere. Le retour après dépôt reprend le mandat ordinaire de chevet.

## Renforts alliés

La panique est évaluée sur une perte effective du groupe. Le seuil employé est le tirage local de Core, indexé par l’identité du Lord. Les incapacités, morts et captures aggravent le rapport de pertes. Les sorties simples réévaluent le rapport sans l’aggraver. Le dénominateur est l’effectif historique du Lord. Les groupes historiques sans reçu conservent leur état.

Le fonctionnement du retrait garde les chemins et les portes du modèle local. La crise de panique appartient au groupe. Dans Core, elle appartient au personnage. L’identité numérique des groupes produits par Elsewhere et le flux de récupération demeurent locaux.

Le générateur prépare les personnes et leurs biens avant le départ des capsules. Le trajet conserve ces originaux et leurs horloges. Les rations suivent le type de recrue et les probabilités de Core, puis rejoignent son inventaire. La qualité et l’usure des vêtements et armes déjà choisis suivent les plages héritées de chaque `PawnKindDef`. La sélection des vêtements et des armes, leurs matériaux, les tenues obligatoires, les autres provisions et les implants de génération restent adaptés. Le modèle local impose notamment de remplacer un membre déjà absent pour poser une prothèse en bois. Core peut générer un personnage dont un membre sain a été remplacé.

La suppression d’un régime alimentaire réaffecte les renforts pendant le trajet. Le test ouvre les capsules après relecture et retrouve les mêmes personnes et les mêmes piles de rations.

## Choix des noms au départ

Les noms seuls proviennent du dossier de jeu choisi. Le catalogue installé a livré 13 437 noms masculins, 1 975 féminins et 724 mixtes, avec l’ordre des entrées et leurs doublons. Chaque scénario a généré huit candidats distincts sur la graine 81337. Le tirage biographique garde sa branche de préférence et le tirage du nom seul possède la sienne. Les permutations successives appartiennent au choix des candidats. L’état capturé par chaque naissance permet de rejouer le même candidat.

Dans Options, sous « Textes de RimWorld », le joueur peut saisir jusqu’à six noms du catalogue qu’il a chargé. La liste est un réglage local du navigateur. La saisie directe utilise le format `Prénom 'Surnom' Nom`. Core propose une recherche dans le catalogue. Le réglage Elsewhere s’applique à la génération d’une nouvelle équipe et conserve les entrées du choix déjà ouvert.

Le contrôle des noms repose encore sur le choix courant. La génération des chefs de faction ne produit pas les objets de nom de Core. La production de ces identités, puis leur transport vers la première naissance, est le préalable au registre mondial complet. Les relations d’origine, les affections initiales avant la tenue et la dotation du premier jour suivent ensuite dans cet ordre. Les possessions distribuées par le scénario arrivent après la génération du personnage.

## Contrôles ciblés

Le typage passe. Les treize fichiers ciblés totalisent 129 assertions vertes, dont 81 pour la clinique, 19 pour les renforts et 29 pour les noms et les Options. Deux nouveaux cas préparaient un état inadmissible. Pour la migration neutre, le patient au repos médical avait déjà été préparé sans demande opératoire active. Pour les capsules, des personnes hors carte utilisaient encore le régime par défaut. Les témoins utilisent désormais un état clinique neutre et un régime réservé à la cohorte, avec les mêmes contrôles de refus et de propriété.

## Témoins Steam au schéma 490

| Témoin | Ticks locaux | Recharge avant et après | Publications adoptées | Anniversaire natif | Histoires exactes | Tâches / réservations reprises | Analyse et conversion |
| --- | ---: | --- | ---: | --- | ---: | --- | ---: |
| Yes | 600 | Identique | 4 | Hors carte | 24 | 12/12 · 32/32 | 14,00 s |
| Test | 600 | Identique | 4 | Hors carte | 6 | 3/3 · 2/2 | 11,40 s |
| GeneratedSave, test explicite | 600 | Identique | 4 | Sur la carte | 58 | 29/29 · 60/60 | 7,89 s |

Les anniversaires ont franchi le seuil et sont relus à l’identique. Les contrôles métier et les empreintes des trois sources passent. Les relevés de cette passe non alternée décrivent la qualification, puis le banc compare les durées à la base.

## Banc alterné contre `e8d44613f`

Les deux moteurs et importeurs sont compilés avec esbuild sans `--keep-names`. Chaque bras reprend le même checkpoint dans le même processus Node. La boucle utilise le lecteur de terrain journalisé du banc de simulation. Il y a 80 ticks d’échauffement par bras, puis huit paires de 70 ticks sur chaque carte et quatre paires pour les contrôles A/A. La lecture RWS et la conversion de Yes utilisent les mêmes octets en mémoire, en quatre paires. Chaque mesure indique la médiane et l’étendue observée.

| Charge | Base | Import 49 | Delta apparié |
| --- | ---: | ---: | ---: |
| Yes, simulation (ms/tick local) | 28,524 [23,538 à 39,359] | 28,707 [25,414 à 37,441] | +0,507 [−6,756 à +8,562] |
| Yes, contrôle A/A (ms/tick local) | 25,805 [25,377 à 33,772] | 28,721 [25,453 à 32,504] | +0,541 [−3,056 à +6,614] |
| Les Forges, simulation (ms/tick local) | 39,078 [29,775 à 45,899] | 37,025 [29,533 à 45,460] | −0,160 [−12,579 à +6,901] |
| Les Forges, contrôle A/A (ms/tick local) | 37,316 [34,369 à 43,361] | 33,342 [32,047 à 38,381] | −1,809 [−11,315 à −0,320] |
| Yes, analyse et conversion (s) | 10,194 [9,935 à 10,370] | 10,263 [9,547 à 10,749] | +0,111 [−0,689 à +0,597] |

Les deux simulations retrouvent le même état sérialisé hors numéro de schéma. Les écarts appariés restent du même ordre que le bruit A/A. Les deltas CPU appariés médians sont de +0,350 ms sur Yes et −0,436 ms aux Forges. L’écart d’import reste à l’intérieur de la dispersion des quatre paires.

Le validateur seul a aussi été comparé sur le même état des Forges au schéma 487, en douze paires alternées de cinq validations après dix échauffements par bras. La médiane passe de 1 614,6 ms [1 515,3 à 1 886,5] à 1 367,5 ms [1 258,3 à 1 524,2]. Le delta apparié est de −283,3 ms [−460,1 à +8,9], soit environ 18 % du temps de référence. Les deux états sérialisés sont identiques. Ce gain du validateur est mesuré dans un processus commun. La matrice Vitest mesure des migrations complètes et reste sensible à la charge de la machine.

## Rejeu du registre et suite

Les quatre fichiers supplémentaires sur les régimes, les soins alimentaires, les vêtements et les objets importés passent leurs 52 assertions. Les trois contrôles ciblés du mode de validation de migration passent aussi. Le registre externe passe de 860 à 844 entrées. Dix-huit assertions ont été retirées après succès. Les deux cas V101 au plafond ont été ajoutés, et les entrées de la prison inactive et des Forges conservent leur cause de délai. Les cas historiques non rejoués restent recensés.

Restent l’équipement complet par type de combattant, le registre mondial des noms, les relations d’origine, les affections initiales et la tenue du premier jour. Les sources opératoires sans preuve de dépôt ou de mandat et les recettes mixtes restent déclarées. La brume et le son de l’arrivée aquatique restent ouverts.
