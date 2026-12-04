# Import 52 · 4 décembre 2026

## Coût de l’import de Yes

Deux bundles esbuild sans `--keep-names` rejouent dans le même processus le point d’entrée de l’import Worker, sur les mêmes octets. Les sondes datent la lecture XML, l’analyse, la planète, la colonie provisoire, les tâches et soins, les réservations, la validation stricte, l’écriture et la recharge. Chaque bras chauffe une fois. Les paires alternent l’ordre de passage. Les sauvegardes comparées ont la même empreinte hors numéro de schéma.

| Phase, en secondes | Avant le lot 51 (`dce577b48`) | Base intégrée (`3c33bab5c`) | Écart apparié, six paires |
| --- | ---: | ---: | ---: |
| Lecture et analyse, médianes par phase | 0,389 / 0,165 | 0,369 / 0,140 | −0,025 / −0,007 |
| Colonie provisoire | 10,499 | 11,672 | +0,933 [−2,377 à +5,856] |
| Tâches actives, demandes chirurgicales comprises | 0,057 | 0,080 | +0,014 [+0,000 à +0,045] |
| Factures vétérinaires | 0,002 | 0,003 | +0,001 [−0,000 à +0,002] |
| Validation stricte du monde importé | 1,538 | 1,510 | +0,111 [−0,940 à +0,267] |
| Parcours entier | 19,780 | 21,219 | +1,780 [−3,804 à +5,745] |

La colonie provisoire concentre la hausse médiane. Le relevé par phase mesure l’endroit où elle apparaît, avec de fortes variations de charge. Il ne désigne pas un changement du lot 51 comme cause de cette différence. Les tâches et les soins représentent quelques dizaines de millisecondes. La validation stricte et la recharge parcourent toujours les mêmes contrôles.

`initial-animals` construit déjà les lecteurs physiques dont `Fog` a besoin après l’admission du point de départ. Le registre de faune et le compteur des identités sont les seules écritures entre cette capture et le brouillard. Les dépôts ordinaires de `ScenPart_ScatterThings` récupèrent aussi les régions, les pièces et la connexité par les portes déjà lues dans leur groupe de dépôts. Les piles ordinaires gardent leurs propres lectures et mandats. Chaque création de débris de vaisseau invalide la capture, car elle change les obstacles et peut effacer des plantes. Le test traversant deux composantes disjointes vérifie les pièces et la connexité avec des captures indépendantes. Les mêmes cellules sont sondées dans le même ordre et les tirages restent identiques.

| Phase, en secondes | Base intégrée | Avec les captures réutilisées | Écart apparié, huit paires |
| --- | ---: | ---: | ---: |
| Lecture, analyse et conversion | 14,542 [14,210 à 14,962] | 12,200 [12,006 à 12,641] | −2,347 [−2,608 à −1,894] |
| Colonie provisoire | 11,120 [10,919 à 11,405] | 8,885 [8,711 à 9,317] | −2,336 [−2,420 à −1,702] |
| Validation stricte du monde importé | 1,603 [1,552 à 1,653] | 1,522 [1,436 à 1,630] | −0,101 [−0,146 à +0,077] |
| Parcours entier avec écriture et recharge | 20,472 [19,949 à 21,078] | 17,921 [17,660 à 18,574] | −2,452 [−2,938 à −1,789] |

## Personnes au départ

Dans Core sans DLC, `WorldGenerator.GenerateWorld` réinitialise `Rand` à la graine du monde, exécute `PostWorldGenerate` et appelle ensuite `Scenario.PostIdeoChosen`. `ScenPart_ConfigPage_ConfigureStartingPawns` génère d’abord le groupe retenu, peut le renouveler jusqu’à vingt fois, puis remplit les places de réserve. Le brouillon d’Elsewhere transmet maintenant le flux effectivement laissé par sa création de la faction du joueur. À la naissance il alloue le vrai `ThingID`, y compris quand une tentative sera rejetée. Le choix de tête utilise cet identifiant. Le brouillon possède les personnes, leur affiliation, leur état et la position du flux. Sortir une personne du groupe retenu ou renommer un candidat ne reconstruit pas son dossier. Le renouvellement prend le flux conservé et produit une autre personne. La carte et ses capsules reçoivent les instances déjà préparées, avec les réservistes dans leur registre hors carte.

Le client accepte désormais les trois scénarios classiques que le Worker savait déjà préparer. Le menu attend la réponse au renouvellement avant de rafraîchir la fiche. Le parcours Chrome a aussi trouvé que l’adaptateur principal omettait la commande de préparation des personnes. Le dossier affichait alors des candidats de secours que le Worker refusait au démarrage. L’adaptateur transmet désormais les deux commandes, préparation et renouvellement, au même Worker. L’oracle de l’interface utilise la graine distribuée par la planète préparée. Le reçu de propriété vit dans le brouillon. Une fois la partie créée, la sauvegarde contient les identités et dossiers ordinaires.

Le rejeu Chrome du menu DOM passe avec les effets sonores et la musique coupés. Il vérifie le changement d’une seule fiche sur huit, puis les noms des trois personnes reçues dans la colonie. Le navigateur a utilisé le backend WebGL2 de secours. La sonde portait sur la création, le renouvellement et l’admission de la nouvelle partie.

La sélection des liens de naissance reste ouverte. Core échantillonne quarante couples personne/type de parenté avant son premier choix pondéré, puis quarante autres pour les liens non consanguins. Le travail de génération d’un frère ou d’une sœur peut créer des parents hors carte. Le registre devra garder ces proches dès leur naissance et les retirer seulement quand aucun autre candidat ne les partage. Le couple de présentation historique reste une adaptation. Les blessures anciennes, les implants, le retraitement des hediffs et la tenue complète demandent encore leur vrai passage après les relations. Le renouvellement conserve pour l’instant le flux privé du brouillon, alors que le jeu de base restaure le flux global à la sortie de `GenerateWorld`. Les fiches géographiques affichent encore des possessions adaptées pour les scénarios habillés. Le départ nu indique leur absence conformément à `ScenPart_NoPossessions`.

## Collectes opératoires mixtes · schéma 494

`JobDriver_DoBill` réutilise la collecte physique de `Toils_Recipe` pour les pièces et les doses. Aux toils 4 et 7, l’import reprend la pièce représentée, deux doses compatibles, les quantités de la file B, les réservations des sources et la pile réellement portée. Il garde le pas payé. Au toil 4, aucun chevet de travail ni dépôt futur n’est inscrit. Au toil 7, le trajet vise le chevet lu. Le pilote choisit réellement les futurs dépôts au contact et les inscrit dans leur ordre. Le registre du schéma 493 conserve la première dose administrée et la réserve restante jusqu’à la fin du travail ou à l’annulation.

Les essais couvrent les deux ordres, pièce ou médicament en premier, un prélèvement partiel dans une vraie pile et la pile déjà portée. Ils vérifient l’absence d’administration avant l’approche, la conservation de la matière, la recharge pendant la préparation, le refus historique 493 et la migration d’un état neutre. Pour ces recettes, `allowMixingIngredients` est désactivé et `WorkGiver_DoBill` choisit une seule définition pour les deux doses. Les recettes dépourvues de pièce représentée, les incohérences de doses et les ambiguïtés de réception directe restent déclarées. Les animaux du Core ne reçoivent pas les recettes humaines d’implantation.

## Renforts et armes biométriques · schéma 495

Le mercenaire tireur (`Mercenary_Gunner`) utilise la sélection `Gun` avec son budget Core de 330 à 650. Le prix, les poids, la capacité de tirer, l’ordre du catalogue et les arrondis sont conservés au choix de l’arme. Après la qualité et l’usure, l’arme reçue a 20 % de chance d’être liée à l’identité de la personne avant le départ de sa capsule. Comme pour les autres renforts, le flux autour du choix reste celui d’Elsewhere. L’équipement contrôle le verrou au vrai ordre et à la reprise du travail. Le commerce exclut ces armes des ventes du joueur et leur valeur d’échange vaut zéro. L’inspection conserve le nom enregistré. Un propriétaire RWS introuvable laisse l’arme verrouillée au nom d’origine. Une référence vers une identité future est refusée par le validateur.

Le corpus vérifié est Core 1.6.4871. Le filtre Core par défaut autorise la refonte des armes biocodées. Une facture RWS qui exclut l’une des deux catégories biométriques est déclarée et suspendue avec son compteur d’origine. Ces filtres spéciaux restent à représenter. Le mécanisme remonte à la branche 1.1, avant les variantes d’Odyssey. [Notes officielles de la mise à jour 1.1.2565](https://store.steampowered.com/news/posts/?appids=294100&enddate=1586374793&feed=steam_community_announcements)

La tenue reste adaptée. Les ensembles de `Villager`, `Town_Guard` et `Town_Councilman`, dont le melon obligatoire du conseiller, ont leurs combinaisons admises dans le catalogue. Le `Mercenary_Gunner` demande encore les casques pare-balles en argent et en uranium. Ceux en acier et en plastacier existent. Le prix du casque en or dépasse son budget de 1 000 à 1 500. Les quatre rôles consultent la température de deux douzièmes de l’année. Leurs tirages d’ensemble dépendent des couches incompatibles, des réessais de dépense et de tenue, des probabilités par `shortHash` et des vêtements chauds ajoutés après l’ensemble principal. Les variantes du couteau pour le villageois et le pénitent restent aussi ouvertes. Les sources sont `PawnKinds_Outlander.xml`, `PawnKinds_Mercenary.xml`, `Apparel_Headgear.xml`, `Items_Resource_Stuff.xml`, `PawnApparelGenerator` et `StatWorker_MarketValue`.

## Témoins Steam au schéma 495

| Témoin | Ticks locaux | Recharge avant et après | Publications adoptées | Anniversaire natif | Histoires exactes | Tâches / réservations reprises | Lecture et conversion |
| --- | ---: | --- | ---: | --- | ---: | ---: | ---: |
| Yes | 600 | Identique | 4 | Hors carte | 24 | 12 / 32 | 19,16 s |
| Test | 600 | Identique | 4 | Hors carte | 6 | 3 / 2 | 15,34 s |
| GeneratedSave, test explicite | 600 | Identique | 4 | Sur la carte | 58 | 29 / 60 | 13,66 s |

Les trois anniversaires franchissent le seuil puis se rechargent exactement. Les contrôles métier passent et les empreintes des trois sources restent intactes. Les durées de qualification reflètent la charge de ce passage et sont distinctes du banc alterné.

Une seconde conversion sur les sources finales produit les trois mêmes empreintes. Le parcours normal de `GeneratedSave` renvoie actuellement `converted`, aussi bien sur `3c33bab5c` que sur le lot 52. La mention historique `Invalid terrain grid` est donc périmée sur cette base. La qualification de ce lot a employé le mode test explicite, avec ses contrôles de contenu.

## Banc de simulation alterné

Les bundles esbuild passent dans le même processus, sans `--keep-names`. Le banc prend les mêmes checkpoints de Yes et de Les Forges, échauffe chaque bras pendant 100 ticks locaux, puis joue huit paires alternées de 70 ticks. Deux instances indépendantes du bundle de base donnent les quatre paires de contrôle A/A. Les états sérialisés après échauffement et en fin de parcours sont identiques hors numéro de schéma.

| Temps écoulé, ms par tick local | Base | Lot 52 | Delta apparié |
| --- | ---: | ---: | ---: |
| Yes, A/B | 47,994 [28,392 à 82,627] | 38,663 [27,669 à 69,454] | −8,079 [−25,908 à +6,395] |
| Yes, A/A | 47,996 [35,169 à 57,205] | 41,152 [34,990 à 44,266] | −9,143 [−17,615 à +9,097] |
| Les Forges, A/B | 65,671 [34,607 à 134,757] | 52,430 [36,370 à 116,668] | −5,144 [−80,198 à +51,090] |
| Les Forges, A/A | 97,327 [71,842 à 104,850] | 69,803 [56,877 à 73,650] | −32,630 [−37,763 à +1,808] |

Le delta CPU du fil médian vaut −4,893 ms sur Yes et +5,814 ms sur Les Forges. Les deux contrôles A/A donnent respectivement −5,357 et −11,729 ms. Une seconde série sur Les Forges entrelace six paires A/B de 50 ticks avec six paires A/A de même longueur, après 100 ticks d’échauffement par bras. Les empreintes restent identiques hors numéro de schéma.

| Les Forges, seconde série, ms par tick local | Premier bras | Second bras | Delta apparié |
| --- | ---: | ---: | ---: |
| Temps écoulé A/B | 65,450 [48,102 à 88,897] | 72,696 [64,546 à 140,565] | +16,039 [−2,204 à +51,668] |
| Temps écoulé A/A | 55,003 [43,714 à 67,254] | 63,567 [47,936 à 93,731] | +10,192 [−4,173 à +28,511] |
| Temps CPU du fil A/B | 49,380 [34,360 à 61,580] | 57,030 [49,080 à 71,860] | +5,770 [+0,280 à +21,840] |
| Temps CPU du fil A/A | 45,460 | 47,500 | +3,580 [−9,040 à +11,900] |

Sur Yes, les deltas mesurés sont dans la dispersion de la base jouée contre elle-même. Sur Les Forges, la hausse médiane du temps CPU se répète, avec un contrôle A/A également en hausse dans la seconde série. La charge externe et la dispersion laissent le surcoût des Forges indéterminé.

## Régression

Les deux échecs du rejeu ciblé sont des oracles périmés. `drafting.test.ts` exigeait une hausse de repos au tick de l’effondrement. Le test vérifie maintenant le sommeil immédiat, la valeur inchangée jusqu’au premier intervalle personnel et le gain exact à cet intervalle. `furniture-travel.test.ts` attendait une seule case pour les deux vaisseaux écrasés. Les deux définitions héritent de `CrashedShipPartBase`, une emprise fixe de 6 × 3. L’oracle indépendant vérifie cette emprise pour les bâtiments et les requêtes de point.

Les deux fichiers repassent ensemble avec 12 cas. Les passages historiques avec rapport JSON totalisent 88 cas distincts. Quatorze entrées confirmées ont été retirées de `tmp/perf/known-failures.json`. Le registre passe de 820 à 806 entrées à reprendre. Les trois suites ciblées de création repassent après le raccordement des commandes du menu, avec 30 cas. Le typage du schéma 495 est passé après réduction de la concurrence du compilateur, dont le premier passage avait échoué sur une allocation mémoire.
