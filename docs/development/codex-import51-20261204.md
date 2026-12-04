# Import 51 · 4 décembre 2026

## Continuation et migrations

Le tirage des armes tribales du lot 50 est réservé au schéma 491. Une partie exécutée en 490 conserve ses anciennes armes de rôle et son ordre de tirage. La migration vérifie le schéma 490, puis change le seul numéro. Les personnes et les biens déjà préparés restent dans leurs capsules, y compris les équipements importés ou produits au schéma 490. Le budget variable des chefs respecte désormais l’arrondi flottant intermédiaire de Mono.

Le profil d’une validation stricte du témoin public V90 a identifié deux premiers postes. Le contrôle historique du brouillard parcourait les 62 500 cases et reconstruisait le descripteur de chaque index. Pour les données privées issues du décodage, le lecteur vérifie l’index propre, le type d’enregistrement et l’absence du champ prospectif, dans l’ordre d’origine. Le contrôle des anciens catalogues vérifie chaque règle à sa clé d’origine et parcourt toujours les enfants dans l’ordre d’énumération. Sur le graphe décodé, il évite d’allouer une paire par champ.

Le second passage consolide les vérifications de terrain lorsque la case pré-256 décodée ne porte aucun modificateur. Le substrat et la pierre restent vérifiés, et toute case modifiée repasse dans les contrôles historiques complets. Les gardes historiques de victoire et d’usure inspectent toujours chaque clé et chaque domaine dans leur ordre d’origine, en réutilisant la garantie que leurs champs décodés sont des données. Les lecteurs publics conservent leurs vérifications de descripteurs.

Les profils isolés donnent 188 ms dans `validateSchema` sur la base, 143 ms après le premier passage et 131 ms après le second. Le point d’appel du brouillard passe de 29 à 5 échantillons au premier passage, et le contrôle du catalogue d’armures de 19 à 5 ms inclusives. Pour chaque série, les deux bundles esbuild passent huit validations d’échauffement par bras, puis douze paires alternées de six validations du même témoin V90. Le monde d’entrée reste identique.

| Millisecondes par validation V90 | Base `dce577b48` | Import 51 | Delta apparié |
| --- | ---: | ---: | ---: |
| Premier passage | 170,19 [135,84 à 200,88] | 146,87 [120,93 à 203,29] | −25,93 [−69,89 à +46,55] |
| Second passage | 193,47 [183,95 à 206,64] | 158,49 [130,26 à 193,97] | −34,88 [−72,34 à +10,02] |

Le premier passage donne 106,98 s pour le témoin V90 dans le groupe V101 et 123,20 s lors de son rejeu seul avec le schéma 493, pour une limite de 120 s. Le second passage au schéma 493 ramène le test seul à 112,92 s. Les refus stricts V91/V101 passent en 116,71 s dans le groupe. Chaque étape intermédiaire reste contrôlée avec `tests/setup-migration-steps.ts`.

## Candidats au départ

Les quatre scénarios transmettent tous `canGeneratePawnRelations=true` et le facteur 20 de `StartingPawnUtility.DefaultStartingPawnRequest`. Les chefs étrangers gardent des poids familiaux positifs. Les réservistes générés après le premier candidat peuvent aussi modifier ses liens. Un départ solitaire ne permet donc pas d’isoler un tirage universellement sans relations.

Le point à reprendre est la naissance, après les compétences et avant les hediffs. Le brouillon doit alors posséder les identités réelles, les proches générés et l’ordre des relations directes. Les deux familles de relations échantillonnent chacune 40 couples personne/type, avant la loterie qui peut ne produire aucun lien. Le choix Sibling peut créer des parents hors carte. Le renouvellement détruit la famille d’un candidat seulement si aucun autre candidat ne la partage. Les huit dernières positions du flux ne suffisent pas à reconstituer ces mutations à la livraison.

La génération locale des addictions existe. Les affections d’âge du départ restent réduites à la fragilité et au mal de dos du producteur historique. Core applique les vieilles blessures, implants, membres imposés et addictions avant de décider s’il faut effacer et rejouer les hediffs d’un candidat tombé. L’équipement géographique passe encore par les fournitures du scénario. Core tire la tenue, l’inventaire et l’arme, puis applique la nudité quand le scénario la demande, et génère enfin les possessions. Le tirage des relations, les autres hediffs et cette production de biens restent ouverts.

## Renforts citadins

Le schéma 492 active le choix de l’arme pour `Town_Guard` et `Town_Councilman`, selon les `PawnKindDef`, `ThingStuffPair` et `PawnWeaponGenerator` de Core 1.6.4871. Le garde dépense 250 à 400 et le conseiller 200. Le producteur écarte les options au-dessus du budget ou interdites par l’incapacité de tirer, puis applique le poids de chaque arme dans l’ordre décroissant des prix. Le calcul du prix conserve les matières fixes, le travail de fabrication et les arrondis Core. Les points de vie et la qualité sont tirés après la sélection. Vient ensuite le tirage de biocodage à chance zéro. Chaque arme appartient déjà au catalogue du jeu et est produite dans le manifeste avant le départ des capsules.

Le tirage utilise encore le flux du producteur de renforts d’Elsewhere. Le mercenaire exige le biocodage à 20 %. Des variantes métalliques du couteau manquent pour le villageois et le pénitent. La tenue reste adaptée. `PawnApparelGenerator` applique les pièces obligatoires, les incompatibilités de couche, les essais d’ensemble et les substitutions de chaleur avant le post-traitement et le choix d’arme. Les mêmes pièces équipées isolément ne suffisent pas à reproduire cette génération.

## Dépôts d’implantation

Le schéma 493 reprend les opérations humaines d’implantation déjà représentées lorsque le RWS montre le retour au chevet ou le travail anesthésié, aux toils 12 et 14. La prescription est d’une pièce et de deux doses. Les portions suivent l’ordre de `placedThings`. `Bill_Medical` consomme la première dose de médicament dans cet ordre. Si sa portion disparaît alors que la pile survit, le mandat entier de cette pile reste attaché à l’opération. Il disparaît à la fin du travail, à l’annulation ou si la pile est détruite. Les identités provisoires des piles divisées sont comptées dans les deux frontières de consommation.

La continuation reprend le chevet et le coût restant du pas avant l’opération, ou le travail lu et son horloge après anesthésie. Le travail continue au tick local d’Elsewhere. Les collectes mixtes encore en route aux toils 4 et 7 restent déclarées, ainsi que les sites anatomiques ou les mandats non représentables. Les animaux du Core n’ont pas les recettes humaines d’implantation et conservent leur propre lecteur de collectes à plusieurs doses.

## Témoins Steam au schéma 493

| Témoin | Ticks locaux | Recharge avant et après | Publications adoptées | Anniversaire natif | Histoires exactes | Tâches / réservations reprises | Analyse et conversion |
| --- | ---: | --- | ---: | --- | ---: | ---: | ---: |
| Yes | 600 | Identique | 4 | Hors carte | 24 | 12/12 · 32/32 | 14,52 s |
| Test | 600 | Identique | 4 | Hors carte | 6 | 3/3 · 2/2 | 13,14 s |
| GeneratedSave, test explicite | 600 | Identique | 4 | Sur la carte | 58 | 29/29 · 60/60 | 11,13 s |

Les anniversaires ont franchi le seuil et leurs sauvegardes se rechargent à l’identique. Les contrôles métier passent et les empreintes des trois sources restent identiques. Le passage avant le second allègement du validateur donne les mêmes compteurs, avec des conversions en 12,56 s, 12,65 s et 9,15 s. Les durées de ce tableau proviennent du dernier passage de qualification.

## Banc de simulation alterné

Les bundles esbuild sont compilés sans `--keep-names`. Dans le même processus, chaque bras charge le même checkpoint, joue 80 ticks d’échauffement puis huit paires alternées de 70 ticks sur chaque carte. La boucle emploie le lecteur de terrain journalisé du moteur. Les contrôles A/A emploient quatre paires. L’analyse RWS et la conversion de Yes partent des mêmes octets en mémoire, en quatre paires.

| Charge | Base | Import 51 | Delta apparié |
| --- | ---: | ---: | ---: |
| Yes, simulation (ms/tick local) | 28,566 [23,689 à 39,570] | 32,127 [27,432 à 39,980] | +2,525 [−6,997 à +10,000] |
| Yes, contrôle A/A (ms/tick local) | 32,949 [27,059 à 34,942] | 29,430 [22,570 à 34,359] | −3,662 [−12,084 à +7,300] |
| Les Forges, simulation (ms/tick local) | 46,363 [38,617 à 55,896] | 42,762 [32,039 à 51,693] | −3,794 [−16,288 à +8,984] |
| Les Forges, contrôle A/A (ms/tick local) | 43,134 [40,847 à 46,115] | 34,328 [33,748 à 38,862] | −6,829 [−12,349 à −5,956] |
| Yes, analyse et conversion (s) | 11,651 [10,199 à 12,583] | 12,713 [10,974 à 12,998] | +0,690 [+0,161 à +1,773] |

Les deux moteurs produisent le même état sérialisé à l’exception du numéro de schéma. Les écarts CPU médians du dernier passage sont de +2,000 ms/tick sur Yes et −2,586 ms/tick sur Les Forges. Le passage avant le second allègement du validateur donnait +0,915 ms/tick sur Yes et −3,136 ms/tick sur Les Forges en temps écoulé. La hausse sur Yes et la baisse sur Les Forges sont du même ordre que la dérive des contrôles A/A. Le banc de simulation ne tranche donc pas le coût propre du lot. La conversion de Yes est plus lente dans les huit paires des deux passages, avec des hausses appariées médianes de +0,435 s puis +0,690 s. La cause n’a pas été isolée.

Un troisième passage sur Yes a entrelacé huit paires A/B et huit paires A/A avec deux instances indépendantes du bundle témoin et 120 ticks d’échauffement par bras. Le delta apparié A/B est de +5,695 ms/tick [−11,643 à +13,364], contre +0,806 [−14,106 à +13,693] pour A/A. Les états restent identiques. Les trois hausses médianes sur Yes justifient de garder une réserve sur son débit, malgré la dispersion des contrôles.

Le profil complémentaire de 150 ticks sur chaque bras retrouve les mêmes postes principaux et aucune chirurgie active. Dans cette seule prise, la conversion du candidat dure 13,89 s et celle de la base 14,63 s. Le profil de conversion reste dominé par les lectures de géographie déjà présentes. Il n’isole pas la hausse mesurée par les paires et ne remplace pas les mesures alternées.

## Contrôles

Le typage passe. Les 23 assertions sur les renforts passent. Les 101 assertions chirurgicales ciblées couvrent les anciens préparateurs et la nouvelle reprise mixte. Le cas mixte montre la première dose, le mandat entier de la pile résiduelle et ses publications, la recharge pendant le travail, le résultat clinique et sa tache de sang, la destruction du mandat et l’annulation sans remboursement. Le nouveau contrôle de terrain vérifie le même ordre de refus sur la base et le candidat pour la pierre invalide, le lissage naturel futur, un pont futur et le substrat d’eau peu profonde.

Les 27 assertions du rejeu historique chirurgical passent, ainsi que les cinq contrôles ciblés des étapes et des propriétaires historiques. Le registre externe passe de 835 à 820 entrées. Treize contrôles chirurgicaux, le contrôle d’usure à deux cartes et la migration V90 sortent du registre après réussite. La brume et le son de l’arrivée aquatique restent ouverts.
