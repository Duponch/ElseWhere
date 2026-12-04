# Import 45 · reprise des échecs historiques

Départ `19f582ba`, branche `codex-import45`, schéma 476. Les règles Core sont comparées à l’installation 1.6.4871. Les archives privées de référence restent sur leur volume d’origine.

## Conservation des piles

Les douze cas de `simulation.test.ts` passent sur la base de branche. Les cinq graines jouent leurs 12 000 ticks avec validation de la matière, des réservations et des relectures. Les sept contrôles isolés passent aussi, dont les priorités, les empreintes, le dépôt, le sommeil et le choix du repas à la fin du chantier. Le correctif de l’oracle est déjà présent dans le commit rebasé `d33ae347`.

La contre-épreuve rejoue les mêmes ordres sur la graine 1. Au tick 2 815, le porteur a dix unités de bois dans sa cargaison. Il en réclame sept à la pile 251, qui contient exactement sept unités. L’ancien oracle totalise les dix unités portées et les sept réservées, soit 17 pour la pile au sol. Le registre produit et le calcul indépendant donnent sept. La sauvegarde stricte et sa relecture sont identiques à cette frontière. L’identifiant 255 du relevé de novembre appartient à une autre réalisation du scénario.

## Échecs nommés

| Fichier | Tests réussis | Cause et décision |
| --- | ---: | --- |
| `simulation.test.ts` | 12 | Les cinq graines et les cas historiques passent avec les oracles exacts du lot 44. |
| `death-thoughts-v274.test.ts` | 15 | Les souvenirs vus de près ou à distance, familiaux, hostiles et empilés passent sur la base de branche. |
| `death-thoughts-save-v274.test.ts` | 8 | La migration neutre, les limites historiques et la mémoire du visiteur à son départ passent depuis le rebasage. |
| `food-readability-v393.test.ts` | 5 | Le pilote de préparation prépare une seule fois les vivres de caravane. Le refus de case n’apparaît plus. |
| `cooking-hat-353.test.ts` | 7 | L’oracle fixe de 46 ignorait les deux chapeaux en laine de mouton. Le test vérifie la liste ordonnée de chaque matériau ordinaire et les deux nouveaux cas. |
| `daylight-speed-engine-v492.test.ts` | 4 | Le reçu booléen différé comparé par les deux fabriques passe avec le correctif `19f582ba`. |
| `infection-colony.test.ts` | 2 | Le pilote attendait la mise à terre avant d’envoyer sa première commande de défense. Sur la base, Ada meurt pendant cet échange et les 30 doses restent en stock. Le scénario corrigé donne au joueur une défense mobilisée dès la menace et une médecin affectée aux soins. |

La campagne infection conserve des combattants sains au départ, avec le trait Core Douillet chez Ada. À la graine 20, le pilote corrigé obtenait bien le soin avant le tick 3 250, puis le tirage naturel de l’infection échouait. La graine fixe 63 conserve la blessure au tick 3 005 et donne le portage à 3 052, le lit à 3 102 et une vraie dose consommée à 3 210. L’infection se déclare à 5 832. Mina traite le même cas à 6 962 et 13 495, l’immunité atteint son seuil à 15 787 et la guérison intervient à 22 822. Les relectures et les grands livres passent. Huit doses ont effectivement été dépensées et il en reste 22. L’échéance de soin et les assertions de convalescence sont conservées.

Le registre historique de novembre comporte initialement 3 067 entrées sur 846 fichiers. Les groupes de reprise distinguent les anciens tests absents du registre actif, les assertions renommées, les réussites constatées et les échecs encore reproduits.

La première mise à jour fait passer le registre partagé à 2 180 entrées. Elle retire 146 assertions anciennes effectivement vertes, 686 entrées de 170 fichiers retirés du registre actif et 55 intitulés que les fichiers redécouverts n’enregistrent plus. Les campagnes, le second passage du registre et les sondes de capsule le ramènent ensuite à 1 969 entrées encore sans verdict. Le remplacement vérifie l’empreinte du registre partagé avant d’écrire, afin de préserver les corrections concurrentes.

Les huit premiers groupes du registre ont été rejoués sans filtre de titre sur le schéma 476. Ils donnent 469 réussites sur 80 fichiers, 11 cas ignorés et aucun échec. Huit groupes supplémentaires au schéma 479 donnent 597 réussites et trois échecs sur 80 autres fichiers. Les deux oracles d’étagère omettaient les quatre métaux ajoutés au schéma 474. `ShelfBase` leur donne bien la catégorie `Metallic`. Le test vérifie les douze matériaux dans l’ordre ainsi que l’admission de chacun à sa version d’introduction. Le troisième oracle attendait une baisse de faim à chaque tick local. Il vérifie maintenant le coup de mine au tick local, l’immobilité des besoins hors de leur intervalle Core et leur mise à jour à l’échéance hachée. Les trois échecs se reproduisent sur `19f582ba` et les 27 cas des trois fichiers voisins passent après correction, avec un cas historique ignoré. Les quatre premiers fichiers longs repris donnent 30 réussites supplémentaires.

| Fichier long | Réussites | Durée du groupe |
| --- | ---: | ---: |
| `biome-products.test.ts` | 7 | 121 s |
| `misc-demo-v180.test.ts` | 2 | 176 s |
| `trade-request-fulfillment-v462.test.ts` | 8 | 257 s |
| `tutorial-profile-347.test.ts` | 13 | 269 s |
| `couple-cold-transactions-v463.test.ts` | 8 | 474 s après correction |

Le rejeu de `pod-rescue-save-v264.test.ts` valide les trois contrats de capsule et les 68 archives publiques par groupes de huit. Chaque archive suit le contrôle de migration strict du fichier de test. Cinq délais Vitest se révèlent insuffisants. Les Aulnes intégrées du schéma 284 dépassaient 240 secondes avec 245 secondes sur le candidat et 265 sur `19f582ba`. Leur budget individuel passe à 360 secondes, comme ceux des Aulnes 223 et 224 et des Éclaircies 419. Le délai des Forges 432 passe de 420 à 600 secondes. Les cinq rejeux réussissent, en 217 secondes pour les Aulnes 284, 261 et 258 secondes pour les Aulnes 223 et 224, 203 pour les Éclaircies et 432 pour les Forges. Les validations de chaque étape, du schéma final et du monde restent en place. Cela clôt les six fichiers longs reportés du lot 44.

Le rejeu du couple découvre un vrai écart du nettoyage à la sortie d’une carte. Le même cas échoue sur `19f582ba`. Après le premier Reform, la personne restée au camp reprend son sommeil. À l’abandon explicite, la préparation fixe le délai des besoins à 20, puis le nettoyage réel le ramène à zéro comme si la personne allait encore chercher du travail sur cette carte. La règle du lot 43 rouvre désormais les besoins uniquement pour la personne qui reste sur la carte. La comparaison transactionnelle intégrale reste en place. Le test exige le sommeil repris, l’identité de la personne et de ses biens, un seul souvenir et la relecture exacte du résultat. Les huit cas de `couple-cold-transactions-v463.test.ts` passent en 474 secondes avec `263c271c0`.

Le refroidisseur passe ses six cas. La reprise du textile reproduit les quatre mêmes échecs sur `19f582ba` et au schéma 479. Le pilote atteint la première récolte au tick 111 466 et le vêtement porté au tick 112 198, au-delà de son délai Vitest de 30 secondes. L’essai de croissance avançait l’horloge principale mais laissait périmer le budget de chemin sauvegardé. L’essai V70 renumérotait un monde neuf qui contient des données de lecture postérieures. L’essai de rendu attendait quatre lots alors que le houblon donne un cinquième lot préchauffé. L’allocation initiale peut aussi réordonner les lots. Le test associe chaque espèce à sa géométrie, puis vérifie la même matrice et la même géométrie après relecture. Les autres corrections conservent les bornes de croissance, la conservation de la récolte et les refus précis des données futures. Les cinq cas passent en 65 secondes avec `8d69760b8`.

Survivants passe ses six cas en 242 secondes. Les trois graines 42, 93 et 2 048 atteignent chaque fin de journée avec leur grand livre et leur relecture exacte, jusqu’à trois jours par colonie. Énergie passe ses deux cas ordinaires en 538 secondes. La colonie archivée du jour 24 joue la recherche, la congélation, la production, la nuit sur batteries et la coupure puis le raccord physique. Le diagnostic optionnel de défense reste hors du rejeu ordinaire. La campagne de raid passe ses cinq jours en 164 secondes, avec reprise du travail et des repas après le combat. Le préflight Environnement passe en 106 secondes depuis le vrai jour 76, avec adoption du climat, placements et continuation exacte. L’hiver complet et les récoltes du printemps exigent l’option `ENVIRONMENT_JOURNEY=1`. Le joueur ordinaire passe ses trois graines en 953 secondes, jusqu’à huit jours, avec les grands livres et relectures du scénario. Le typage du schéma 479 avec le correctif d’abandon et les oracles textiles passe.

Le premier rejeu de la campagne Habitat naturelle, réactivée par `RETIRED_TESTS=1`, ouvre le raid 23 puis échoue dans le pilote partagé à `energy-player.ts:203`. `19f582ba` reproduit le même accès au carnet électrique absent. La cadence électrique introduite dans `33ccd51b70` s’exécutait avant la branche de défense. Le pilote accepte désormais l’appel à la défense sans carnet pour un raid actif. Les transitions du réseau continuent d’exiger leur carnet.

Le rejeu suivant passe le combat, construit les six meubles, plante l’hémérocalle et fabrique la chemise, puis échoue après douze jours sur la chemise restée au sol. Le pilote avait considéré l’ordre d’équipement reçu au tick 977 200 comme définitif. La mobilisation a interrompu cet ordre. Il recherche maintenant la même chemise après le danger, quand la personne est libre. L’assertion exige toujours l’identité du vêtement et de la personne qui le porte. Le rejeu complet passe en 299 secondes, du tick 969 414 au tick 996 600, avec quatre personnes vivantes, trois nouvelles boucheries et le vêtement porté. La campagne retrouve sa place dans le registre. Les 13 contrôles voisins du pilote, des transitions électriques et de la défense héritée passent, ainsi que le typage.

## Assaut intelligent · schéma 477

`ImmediateAttackSmart` devient un propriétaire de raid actif. Son poids progresse de zéro à 0,5 entre zéro et mille points. Le facteur de points de 0,95 se combine à celui du mode d’arrivée. La recomposition peut changer l’effectif. L’arrivée à pied conserve alors le vrai point d’entrée et réserve les cellules du nouvel effectif. Le test exige effectivement une recomposition qui change la taille du groupe. Les entrées ordinaires et les groupes en regroupement gardent leurs propres règles.

La grille dérivée des tourelles dangereuses coloniales examine la portée utile et la ligne de vue, ajoute 45 par tourelle, sature à 255 et propage les risques dans les édifices voisins. Elle n’est construite que pour une décision Smart qui possède des tourelles. Le coût de chemin reçoit huit fois la valeur de la grille. Le choix du poste réutilise la portée, la couverture et l’accès physique. Il inclut la préférence du Core pour le demi-plan du tireur, avec examen du demi-plan opposé quand le meilleur score ne dépasse pas 0,33.

Deux membres d’une faction connaissent les mêmes 30 % de pièges par mécanisme de hachage. Un piège connu ajoute 800 au chemin et 40 ticks Core au pas. Le passage ne le déclenche pas. Le sel Mono de session disparaît à la fermeture de RimWorld et le RWS ne l’enregistre pas. Elsewhere emploie la graine persistante de la planète ou de la carte. Cela conserve les probabilités, le partage de l’information et les relectures exactes. L’observation des portes invalide aussi la grille dérivée pour que sa reconstruction après relecture reste identique. Le schéma 476 valide strictement avant la migration par numéro seul. Les 13 contrôles d’arrivée passent, dont les quatre cas spécifiques au Lord Smart. Les 50 contrôles voisins passent, avec le raid tribal joué depuis la vraie sauvegarde des Éclaircies et les tests des pointes et engins explosifs.

Le tirage est raccordé au calendrier local des raids, qui garde son ordre de génération. L’import des Lords humains actifs demeure la limite du lecteur RWS. Les constantes de cette tranche proviennent du Core 1.6.4871 installé. [Contexte officiel des stratégies de raid](https://ludeon.com/blog/2021/12/update-1-3-3200-improves-defense-tools-and-raid-strategies/)

## Dose opératoire dans une pile · schéma 478

Le travail humain `DoBill` sans chevet admet maintenant une pile de plusieurs doses. `JobDriver_DoBill` et `ReservationManager` réservent la pile entière avec `stackCount=-1`. Le `count=1` de la tâche indique la quantité à prendre. L’import exige les deux réservations d’origine, la pile au sol et l’arête payée. Les lectures des réservations tiennent compte de la quantité actuelle de la pile, même si elle grandit avant l’arrivée. Au contact exact, la dose portée reçoit une identité propre et la pile source garde son identité au sol. La séparation préserve les conditions physiques de la dose. L’annulation libère les vraies réservations et conserve la quantité totale. La première case du chevet se résout après cette prise.

La règle étend un état existant et date la nouvelle combinaison par le numéro de schéma. Les versions 476 et 477 la refusent strictement. La migration 477 vers 478 n’écrit que le numéro une fois l’ancien état validé. Le typage et les 63 contrôles de préparation, de facture médicale et de sauvegarde passent. Les demandes multi-ingrédient exigent encore la vraie file B, ses reliquats et toutes les doses physiques déposées. Les opérations vétérinaires doivent employer le conducteur et les propriétaires animaux.

## Matières du mobilier de loisir · schéma 479

Le fer à cheval, l’anneau, le plateau d’Ur, le poker et le billard proposent l’argent, l’or, le plasteel et l’uranium. `Buildings_Joy.xml` donne à ces cinq meubles les catégories `Metallic`, `Woody` et `Stony`. Le billard réclame 80 unités du métal, 80 de tissu et 30 de bois. Le poker réclame 50 du métal, 50 de tissu et 25 de bois. Le chantier, les statistiques et l’Architecte suivent les matières réellement admises. Les pictogrammes et modèles existants représentent ces mêmes objets. Le schéma 478 refuse ces matériaux pour les cinq familles jusque-là limitées. Les migrations après validation stricte changent le numéro seul.

Core enregistre `stuffToUse` dans les plans `Blueprint_Build`. La reprise lit ce champ et conserve le métal s’il est déjà admis par le vrai chantier. Le test vérifie un billard en plasteel posé, un plan de billard en argent, une table de poker en or en chantier, un fer à cheval en uranium minifié, deux plans de bibliothèques et le plan d’une caisse de couchage pour animal. Deux positions de la première fixture échouaient pour le terrain ou l’occupation. Les positions corrigées conservent les contrôles de placement, et tous les nouveaux plans se rechargent à l’identique. Le typage, les 45 autres cas du groupe et le rejeu ciblé final passent.

## Témoins Steam au schéma 479

| Témoin | Mode | Ticks locaux | Relectures | Publications adoptées | Anniversaire natif | Conversion mesurée |
| --- | --- | ---: | --- | ---: | --- | ---: |
| Yes | Normal | 600 | Identiques avant et après | 4 | Franchi et relu hors carte | 11,32 s |
| Test | Normal | 600 | Identiques avant et après | 4 | Franchi et relu hors carte | 10,00 s |
| GeneratedSave | Test explicite | 600 | Identiques avant et après | 4 | Franchi et relu sur carte | 9,34 s |

Le contrat d’import et de simulation passe sans erreur sur les trois sources. Les fichiers d’origine sont intacts selon la vérification d’empreinte après le passage. Le second parcours, sur `8d69760b8`, reprend les trois sources pour 600 ticks chacune, retrouve les mêmes empreintes de conversion, les relectures exactes et les anniversaires natifs. Il mesure respectivement 9,82 s, 9,08 s et 8,15 s pour ses trois conversions. Le banc A/B mesure séparément le coût de conversion de Yes.

## Coût mesuré

Référence `19f582ba`, candidat 479. Les bundles esbuild sont compilés sans `keep-names`. Le banc réutilise le moteur, ses dix ticks Core par tick local et les lectures journalisées. Pour chaque sauvegarde, chaque bras chauffe 75 ticks, puis joue huit blocs de 55 ticks dans l’ordre alterné AB/BA. Quatre paires A/A répètent la référence. Les deux états finaux sont identiques en neutralisant uniquement le numéro de schéma.

| Carte | Médiane A en ms [min–max] | Médiane B en ms [min–max] | Écart apparié B−A [min–max] | Contrôle A/A |
| --- | ---: | ---: | ---: | ---: |
| Yes | 20,64 [17,75–25,81] | 22,86 [17,37–27,94] | +1,34 [−0,44 à +6,19] | −1,74 [−4,56 à +0,35] |
| Les Forges | 50,54 [38,27–66,87] | 41,42 [30,60–69,58] | −11,39 [−24,45 à +19,72] | −0,43 [−7,82 à +2,88] |

Le CPU du fil donne +1,12 ms sur Yes [−0,84 à +5,15] et −10,95 ms sur Les Forges [−18,16 à +14,20]. Trois paires de lecture et conversion de Yes donnent 11,37 s côté A et 11,22 s côté B, avec un écart médian apparié de −0,15 s [−1,34 à +0,73].

La seconde mesure Yes remet en jeu le même point de reprise strict, après 120 ticks d’échauffement, avant chacun des 24 blocs de 140 ticks. Les temps de rechargement sont hors chronomètre. L’écart médian apparié tombe à +0,15 ms au mur [−7,24 à +9,78] et +0,05 ms CPU [−5,80 à +9,16]. Les quatre contrôles A/A donnent −0,09 ms au mur [−3,61 à +2,78]. La dispersion des deux séries ne permet pas de confirmer un ralentissement stable sur Yes.

## Frontières Core confirmées

### Arrivée des mécanoïdes par l’eau

Les terrains `river-shallow`, `river-chest-deep` et `ocean-shallow` sont déjà praticables et importés. `PawnsArrivalModeWorker_EmergeFromWater` part d’une carte de surface avec rivière ou côte, choisit une case praticable de rivière ou d’océan reliée à la colonie, puis compte plus de 50 cases d’eau praticables dans un rayon horizontal inclusif de 30. Le Core conserve le premier centre valide si son remplissage donne moins de 51 cases. Les vingt reprises concernent donc la recherche qui retourne un centre invalide. Le chemin de préparation courant des raids élargit l’accès en ouvrant les obstacles franchissables par effraction. Le raccord de l’arrivée aquatique doit employer une vraie lecture d’accès à la colonie.

`DeferredSpawner` fait apparaître le premier petit et le premier grand immédiatement, si leurs files existent. Les mécanoïdes de taille corporelle supérieure à 1,5 occupent la seconde file. L’échéance de mise en file commence après 40 ticks Core. La brume et la sortie suivent chacune leur congruence hachée par carte. Les intervalles viennent de 8 secondes divisées par l’effectif total, avec facteur 2,7 pour les grands. La durée d’étourdissement est tirée entre 120 et 240 ticks à partir du hachage Mono de la chaîne `ThingID` de chaque personne mécanique. Ces deux files nécessitent un propriétaire capable de promouvoir les originaux sans changer leur identité et de les transférer vers `WorldPawns` lors d’un retrait de carte. L’import lit `map/deferredSpawner/requests` avec son contenu profond, ses destinations et ses horloges. L’effectif mécanique courant exclut le centipède de la composition générée et la validation courante arrête l’étourdissement à 120 ticks. Ces deux contrats restent à étendre avant activation.

### Renforts alliés

`RaidFriendly` exige une menace élevée et une somme de puissance des hostiles actifs strictement supérieure à 120. Il tire une faction alliée à la colonie et ennemie d’au moins une menace présente. La demande radio produit 800 à 1 000 points, coûte 25 de bonne volonté et ouvre un délai de 60 000 ticks Core. Ses deux modes de repli sont `EdgeDrop` et `CenterDrop`, à 60 et 40 %. Les deux producteurs convergent vers `LordJob_AssistColony`.

Ce Lord combat pendant 25 000 ticks Core avant de chercher une sortie réelle. Les échéances de menace, température, piégeage et dégagement restent propres au Lord. Il faut introduire des propriétaires actifs distincts, sans arrêt commercial ni cadeau, avant le transfert final de chaque personne et de son inventaire. Les primitives de tir et de mêlée couvrent déjà plusieurs types de cibles. La recherche tactique et sa validation sont actuellement limitées aux humains. Leur extension doit couvrir les mécanoïdes et insectes que les alliés peuvent venir combattre.

### Biographies solides

Les références `ResourceManager` de `globalgamemanagers` pointent vers quatre `TextAsset` de `resources.assets`. Le parcours natif de `ResourcesAPIInternal.LoadAll` de Unity 2022.3.35f1 parcourt les chemins dans l’ordre et transmet cet ordre au tableau managé. Il donne `backstories`, `names`, `rare`, `requested`. L’ordre physique des objets inverse deux de ces entrées. Le lecteur préparé pour cette structure identifie 308 biographies complètes et 16 136 noms seuls. Les histoires se résolvent par leurs vrais identifiants de définitions. Les 616 références des biographies se situent toutes hors du catalogue persistant actuel.

La branche de choix préparée vérifie le tirage 0,25 avant les histoires mélangées, les catégories de faction et de genre, l’exclusion du nom déjà utilisé, les vingt propositions et la sélection pondérée. La branche de nom solide maintient l’ordre des listes mutées par les mélanges. Ces outils restent hors du producteur jouable. L’admission des histoires, de leurs effets et de leurs titres français doit précéder le raccord, puis les relations, affections initiales et vêtements doivent entrer au bon endroit dans le flux de génération.

`PawnGenerator` place les relations après les traits et compétences. Il prend les personnes de même définition sur les cartes, dans le monde et parmi les temporaires, y compris les morts. Chaque lot autorisé de relations tire 40 couples personne–relation, puis les pondère contre un poids d’absence fondé sur 45 et 2,7 par personne de la faction du joueur. Les liens de sang sont traités avant les autres. L’état clinique vient ensuite, avec les affections de l’âge, les implants, les parties manquantes de la définition, les addictions adultes admises et les affections initiales du type de pion. Si le résultat rend le pion incapable de se lever et que la demande l’interdit, la santé est réinitialisée et le tirage reprend. L’équipement passe par les vêtements, l’inventaire puis l’arme si la demande en permet une. Ces étapes restent à raccorder au même flux que les biographies.
