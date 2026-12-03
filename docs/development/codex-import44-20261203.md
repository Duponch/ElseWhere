# Import 44 · régression des cadences Core

Le worktree `codex-import44` part de `a2eb835f`, après le rebasage du lot 43 sur perf22. La référence avant les changements de cadence est `31c6ba52`. Les comparaisons utilisent le Core installé 1.6.4871 et conservent les dix ticks Core par tick local.

## Régression

Le lanceur `scripts/test-regression.mjs` utilise la découverte de Vitest et exclut le manifeste des campagnes. La sélection croise les familles des noms de fichiers, les imports des règles touchées et les scénarios qui jouent plusieurs jours. Les campagnes ont un relevé distinct afin que leur absence dans le registre courant ne compte pas comme un passage.

Le premier groupe rejoue 14 fichiers. Il donne 79 réussites et trois échecs sur 82 tests. Les six cas de promenade des Éclaircies passent en 1 402 secondes. Les trois cas en échec passent sur la référence `31c6ba52`.

| Cas | Cause | Correction |
| --- | --- | --- |
| Travail réservé avec recherche d’un repas en attente | L’oracle courant attendait que le moteur cherche un repas pendant un travail déjà réservé. Cette règle appartient à la continuation historique. | Le cas historique est validé par le chargeur strict 466. Il vérifie l’unique recherche en attente et la progression du chantier. Le cas Core exige zéro recherche, la même réservation et la progression du chantier. |
| Trois personnes dorment sur leurs cases attitrées | L’oracle attendait un gain de repos après chaque tick local. | L’essai vérifie quinze ticks et attend, pour chaque personne, exactement un gain à l’échéance Core hachée de 150 ticks. La pose et le couchage restent contrôlés. |
| Récupération au sol et dans les deux lits | L’oracle appliquait les taux de repos à un appel hors échéance. | Le test mesure une phase hors échéance, puis le gain Core de quinze unités locales. Les rapports entre sol, bois et granit gardent leur précision. |

Les trois fichiers retestés après correction donnent 33 réussites. Aucun changement de simulation n’est nécessaire pour ces trois oracles.

## Origine des publications complètes à ×6

Le Worker a chargé le même Yes converti depuis `31c6ba52`. Chaque variante instrumentée compte les motifs de refus sur les mêmes 300 ticks locaux, après un préfixe de 80 ticks, dans deux parcours en ordre inverse. Les fonctions de preuve lisent des captures immuables. La référence sans modification de cadence et la variante qui cadence les jauges en gardant les anciennes offres donnent chacune deux refus liés aux loisirs par fenêtre. Les offres de fin de travail font monter ce total à vingt. L’entrée dans une tâche de lecture à l’étape de prise, pendant le déplacement, fait partie de ces refus. La chaleur ajoute 25 échéances passives par fenêtre à raison d’une toutes les douze unités locales. Le regroupement livré dans le lot 43 leur rend la publication ordinaire. Aucune échéance de retrait d’un aliment n’a produit de changement visible dans cette fenêtre. Ces durées instrumentées servent à l’attribution des causes.

La preuve graphique lit maintenant le loisir au moment où le rendu le lit, quand le colon est en train de s’y adonner. La sélection d’un livre et la marche vers un futur siège rejoignent la publication ordinaire. Une pose existante transmet la fin du loisir et le démarrage sans siège, site ni patient. Les nouvelles références externes gardent leur contrôle complet. Les nouveaux tests comparent les flux Main à un Full de référence avec le producteur et le lecteur de frontière existants. La sauvegarde du monde joué garde son empreinte pendant cette comparaison. Deux rejeux séparés avec et sans le correctif donnent la même empreinte sur Yes et Les Forges après 300 ticks locaux.

Dans les deux fenêtres instrumentées, les refus de loisirs passent de vingt à huit par 300 ticks locaux. Dans le banc sans instrumentation à ×6, l’ordre AB donne 54,55 % puis 79,11 % de la cadence cible, et l’ordre BA donne 68,77 % puis 79,91 %. Les écarts appariés sont +24,56 et −11,14 points, avec le signe pris du candidat par rapport au lot 43. Ces deux paires, très dispersées, ne certifient pas un débit récupéré.

La première sonde WebGPU a effectivement miné et soumis les images, avec effets et musique coupés. Elle a refusé deux discontinuités au même tick de simulation 2 157, après 40,2 ms entre deux images soumises à ×6. Les deux déplacements mesurés étaient de 1,00 et 1,19 case. Le lanceur s’est arrêté avant l’abattage. Le minage de référence et l’abattage du candidat passent en parcours séparés. La trace brute de la référence montre aussi deux discontinuités non soumises au tick 2 157, de 0,43 et 0,39 case. Le minage du candidat échoue une deuxième fois au tick 2 157, avec trois acteurs et une adoption de 152,7 ms au maximum dans le parcours. Le rejeu de la même carte du tick 2 000 au tick 2 163 donne les mêmes captures et les mêmes décisions de frontière avec les deux versions de la preuve. Les trois travailleurs n’ont acquis aucun loisir dans cette fenêtre. L’accroc reste ouvert dans la présentation du minage.

## Coût mesuré

Le banc de simulation seule emploie les bundles esbuild sans `keep-names`. Chaque carte joue 75 ticks locaux d’échauffement par bras, puis huit paires alternées AB/BA de 55 ticks dans le même processus. Quatre paires A/A répètent la référence. Les nombres sont les médianes et les intervalles min–max en ms par tick local.

| Référence | Carte | A | B | Écart apparié B−A | Contrôle A/A |
| --- | --- | ---: | ---: | ---: | ---: |
| Lot 43 intégré | Yes | 25,46 [19,76–32,85] | 25,22 [18,07–28,65] | −0,63 [−9,46 à +6,05] | −3,76 [−7,72 à +5,06] |
| Lot 43 intégré | Les Forges | 39,38 [28,20–51,47] | 38,86 [27,16–48,93] | −1,91 [−16,63 à +17,79] | −0,04 [−4,30 à +4,39] |
| Avant les cadences, avec perf22 | Yes | 29,13 [20,81–41,26] | 26,64 [22,83–35,98] | −0,21 [−12,11 à +5,98] | −5,36 [−6,82 à −0,70] |
| Avant les cadences, avec perf22 | Les Forges | 37,83 [30,64–55,34] | 34,64 [26,42–41,64] | −4,73 [−18,27 à +9,79] | −4,53 [−20,42 à +5,24] |

Le temps CPU du fil donne des écarts médians appariés de −0,15 et −2,69 ms face au lot 43, et de −0,43 et −4,54 ms face à la version avant les cadences. Les deux comparaisons face au lot 43 donnent aussi des empreintes finales identiques. Les séries A/A montrent la dérive de charge de la machine.

La lecture et la conversion de Yes ont été mesurées en trois paires alternées. Face au lot 43, les médianes de groupe sont de 14,02 et 15,92 s, avec un écart médian apparié de +0,16 s [−0,37 à +2,63]. Face à la révision avant les cadences, elles sont de 14,09 et 14,87 s, avec un écart médian apparié de −0,13 s [−0,37 à +1,03]. Le correctif de publication n’appelle aucun lecteur de l’importeur et ces deux séries couvrent des variations de charge comparables à leurs écarts.

Le banc Worker de référence compare la même sauvegarde à la révision avant les cadences avec perf22. Il chauffe chaque bras pendant cinq secondes et mesure vingt secondes dans deux paires AB/BA par vitesse. Les nombres sont les médianes et les intervalles min–max du pourcentage de cadence physique confirmée.

| Carte | Vitesse | A | B | Points d’écart appariés |
| --- | --- | ---: | ---: | ---: |
| Yes | ×3 | 98,52 [97,09–99,94] | 99,00 [98,28–99,72] | +0,48 [−1,66 à +2,63] |
| Yes | ×6 | 59,02 [54,05–63,99] | 70,90 [69,09–72,70] | +11,88 [+5,10 à +18,65] |
| Les Forges | ×3 | 99,76 [99,71–99,82] | 99,33 [98,77–99,89] | −0,43 [−0,94 à +0,07] |
| Les Forges | ×6 | 58,24 [55,29–61,19] | 58,92 [56,10–61,73] | +0,68 [−5,09 à +6,44] |

Les deux paires à ×6 favorisent le candidat sur Yes, dans cette charge. Les paires des Forges donnent des signes opposés. Les deux cartes restent sous le débit ×6 demandé.

Le rejeu de simulation seule au schéma 474 reprend huit paires et quatre contrôles A/A face au lot 43 intégré. En neutralisant les seuls numéros de schéma, les deux cartes gardent la même empreinte finale. Aucun schéma de recherche nouveau ni meuble d’un nouveau métal n’entre dans les états joués pendant ce banc de charge.

| Carte | A (ms) | B (ms) | Écart apparié B−A (ms) | Contrôle A/A (ms) |
| --- | ---: | ---: | ---: | ---: |
| Yes | 25,53 [16,03–43,07] | 26,19 [17,27–41,47] | +1,08 [−14,36 à +9,10] | −2,18 [−13,98 à +6,22] |
| Les Forges | 42,63 [27,38–57,23] | 37,65 [32,34–53,63] | −5,75 [−21,15 à +12,60] | −1,53 [−19,09 à +6,36] |

Le temps CPU du fil donne des écarts appariés de +1,14 ms [−9,65 à +7,09] sur Yes et −4,85 ms [−14,22 à +10,80] sur Les Forges. Leur dispersion et le contrôle A/A empêchent d’attribuer un écart stable à ces nouveaux contenus sur ces cartes.

La lecture et conversion de Yes en 474 donnent 13,63 s [12,99–13,65] sur A et 14,67 s [14,49–14,87] sur B lors de trois paires alternées. Les trois écarts sont positifs, avec +1,01 s en médiane [0,86 à 1,88].

Une série dédiée confirme la dispersion de ce coût. Quatre paires alternées de lecture et conversion donnent +0,122 s [−0,510 à +0,749] au mur et +0,032 s [−0,453 à +0,654] pour le CPU du fil. Les deux paires A/A donnent +0,190 s [0,095 à 0,285] au mur. Le chargement des bâtiments prend +0,006 s [−0,001 à +0,028] dans ces paires. La plus grande dispersion est dans la génération du fond de colonie, de −0,522 à +0,744 s. La première série ne permet donc pas d’attribuer sa seconde supplémentaire au traitement des matériaux.

Le schéma 475 conserve les mêmes empreintes par carte face au lot 43 intégré, après neutralisation des seuls numéros de schéma. Les huit paires finales donnent les coûts ci-dessous.

| Carte | A (ms) | B (ms) | Écart apparié B−A (ms) | Contrôle A/A (ms) |
| --- | ---: | ---: | ---: | ---: |
| Yes | 18,95 [15,55–31,32] | 19,71 [16,08–26,72] | +0,77 [−4,60 à +2,64] | −0,22 [−2,66 à +1,63] |
| Les Forges | 31,40 [22,78–39,54] | 26,30 [22,58–33,04] | −3,03 [−14,55 à +5,71] | +0,23 [−7,75 à +2,97] |

Le temps CPU du fil donne +0,70 ms [−4,51 à +3,71] sur Yes et −3,26 ms [−14,51 à +5,96] sur Les Forges. La dispersion des paires et des contrôles ne permet pas de trancher le signe de l’écart sur Yes.

Les trois paires d’import de cette dernière série donnent 11,67 s [11,43–12,30] sur A et 12,47 s [10,89–13,14] sur B. Les écarts appariés donnent +0,80 s [−0,54 à +0,84].

Le dernier passage au schéma 476 répète les huit paires et les quatre A/A contre le lot 43 intégré. Les états finaux des deux cartes gardent la même empreinte en neutralisant uniquement le numéro de schéma.

| Carte | A (ms) | B (ms) | Écart apparié B−A (ms) | Contrôle A/A (ms) |
| --- | ---: | ---: | ---: | ---: |
| Yes | 19,97 [15,64–26,33] | 19,98 [17,68–26,18] | +0,19 [−5,88 à +5,51] | −1,16 [−3,08 à +6,62] |
| Les Forges | 25,00 [23,03–32,30] | 26,24 [19,72–30,34] | −2,24 [−5,55 à +5,64] | +0,69 [−4,04 à +8,99] |

Les médianes de temps CPU apparié donnent +0,55 ms sur Yes et −2,69 ms sur Les Forges, avec des paires des deux signes sur les deux cartes. La lecture et conversion de Yes passent de 11,77 s [11,30–12,24] à 11,89 s [11,40–12,39], avec +0,12 s apparié [+0,10 à +0,14] dans cette série.

Une seconde mesure Yes remet en jeu le même point de reprise strict, après 120 ticks d’échauffement, avant chacun des 24 blocs de 140 ticks. Les paires alternent A/B et B/A dans un seul processus. Le rechargement de chaque bloc reste hors chronomètre. L’écart médian apparié donne −0,53 ms [−5,01 à +5,00] au mur et −0,83 ms [−4,24 à +4,80] pour le CPU du fil. Les quatre contrôles A/A donnent +3,37 ms [−2,28 à +4,60] au mur. Les deux séries finales ne mettent pas en évidence de régression stable du coût par tick sur Yes.

## Première sélection de régression élargie

| Groupe | Fichiers joués | Réussites | Échecs | Ignorés |
| --- | ---: | ---: | ---: | ---: |
| Première sélection, dont la promenade réelle des Éclaircies | 14 | 79 | 3 | 0 |
| Température, sélection courte | 24 | 181 | 0 | 1 |
| Sommeil et lits, sélection courte | 26 | 217 | 11 | 0 |
| Repas et conservation, sélection courte | 36 | 162 | 16 | 0 |
| Promenade et secours, sélection courte | 13 | 84 | 1 | 3 |
| Loisirs et santé, sélection courte | 42 | 327 | 1 | 0 |
| Besoins et pensées, sélection courte | 54 | 345 | 4 | 0 |

| Fichier | Assertions qui échouaient | Rejeu sur `31c6ba52` |
| --- | --- | --- |
| `foundations300-food-pending-engine300.test.ts` | Offre de repas pendant un travail réservé | Réussite |
| `human-sleeping-spot.test.ts` | Trois dormeurs attribués, récupération au sol et facteurs de matériaux | Deux réussites |
| `animal-beds-440.test.ts` | Récupération du repos dans la caisse et le panier | Deux réussites |
| `bedroll-v256.test.ts` | Nombre de matières du catalogue initial | Échec préexistant. La laine de mouton est admise depuis 454 et figure dans `Items_Resource_Stuff.xml`. |
| `double-bed-core-v313.test.ts` | Récupération de deux occupants, dans les quatre orientations, maintien de la seconde place après retrait du premier propriétaire, repos seulement après le déplacement jusqu’à la tête du lit | Six réussites |
| `double-bed-services-v313.test.ts` | Faim du patient sur l’arête de portage, avant dépôt à côté de l’autre occupant | Réussite |
| `native-bed-television-447.test.ts` | Entrée de la tâche de télévision après récupération complète dans son lit | Réussite |
| `dining.test.ts` | Faim des deux colons avant ingestion, places distinctes | Réussite |
| `feeding.test.ts` | Phases au chevet avant nutrition, interruptions dont la perte de la ration, clinique de cinq jours | Trois réussites. La clinique nécessite un diagnostic de la simulation. |
| `fine-meal-persistence-v152.test.ts` | Retrait à quatre jours d’un repas fin | Réussite |
| `fodder-food-v316.test.ts` | Choix selon les préférences et la diète, nutrition avant ingestion, ration au chevet | Trois réussites |
| `food-items.test.ts` | Changement d’activité pendant un transport en cours, nutrition des baies et du riz, récupération de la pile livrée | Quatre réussites |
| `food-policy.test.ts` | Choix de la pile et faim lors de l’admission | Réussite |
| `food-readability-v393.test.ts` | Phase préparatoire de la caravane au milieu du test des états d’alimentation | Échec préexistant. La préparation demandait deux fois la même désignation à domicile. |
| `lavish-meal-persistence-v154.test.ts` | Retrait à quatre jours d’un repas somptueux | Réussite |
| `milk-food-v120.test.ts` | Retrait à quatorze jours du lait | Réussite |
| `rescue.test.ts` | Perte de repos dès le début du portage et récupération après dépôt | Réussite |
| `television-recreation-v208.test.ts` | Calcul exact du gain de loisir et de sa tolérance après contact | Réussite |
| `death-thoughts-save-v274.test.ts` | Limites et admission des types de souvenirs selon le schéma | Échec préexistant. Les deux souvenirs d’euthanasie entrent au schéma 458. Les plafonds historiques de 25 et 35 restent vérifiés avant le plafond de 45. |
| `schedules.test.ts` | Repos en chemin et au lit, réveil critique pour manger, durée d’épuisement et fatigue après migration | Trois réussites |

Les nouveaux oracles énumèrent les dix phases Core de chaque tick local à l’aide du hash de l’identité. Le repos doit être constant en dehors de la pulsation de 150 ticks, puis gagner exactement quinze unités de récupération locale. La faim ne reçoit aucun crédit avant l’ingestion. Pour les produits périssables, l’interpolation franchit d’abord l’âge maximal et la pile disparaît à sa première échéance Rare, déterminée par l’identifiant modulo 250.

Le scénario clinique imposait le travail vingt-quatre heures sur vingt-quatre au seul soignant. Sur le candidat, il s’est effondré au tick 23 661 et a commencé une errance psychotique par manque de loisirs au tick 25 978. La faim du patient a atteint zéro au tick 29 984, après son dernier repas assisté au tick 24 437. Le patient est resté alité et a ensuite reçu son prochain repas. Dans le Core, le nourrissage est un travail médical ordinaire. Le planning de travail ferme les offres ordinaires de sommeil et de loisirs. Le scénario de clinique emploie le planning ordinaire, avec un lit attribué et un fer à cheval accessibles. Ses exigences de soins, de nombre de repas, de faim minimale, de grand livre et de relecture restent identiques.

Les 36 assertions des 209 fichiers ont toutes repassé leur rejeu ciblé. Trois échouaient aussi sur la référence. Les quatre cas ignorés n’ont pas participé au verdict. Dans le scénario d’épuisement, le compteur reste à 90 après six pulsations et le premier effondrement tombe exactement au tick local 3 674, avec rejeu intégral et contrôle du tirage. Le budget de ce fichier couvre les deux continuations validées de plus de 3 500 ticks.

La campagne naturelle de prison passe ses deux précontrôles et le parcours complet. Le prisonnier a été recruté au tick 331 544. Il avait reçu 31 repas en captivité, puis six après son recrutement. Les contrôles finaux au tick 343 544 vérifient son travail, son sommeil dans son lit, quatre colons entretenus et la conservation des ressources. Le diagnostic optionnel de combat reste ignoré par défaut.

Atterrissage a joué sept jours avant son premier échec, au tick 42 408. La référence `a2eb835f`, rejouée depuis le même point de reprise du jour 7, reproduit l’échec au même tick. Le travail de récolte 429 a produit six unités de riz, retiré la plante et avancé à une autre plante tout en gardant son identité. L’ancien oracle exigeait la fin du travail entier. Il vérifie désormais soit cette fin avec la disparition du travail, soit la transition vers une vraie cible déjà réservée. Chaque récolte comptabilisée exige la disparition de la plante originale, une seule correspondance et le propriétaire du travail. La continuation corrigée passe les contrôles finaux au tick 144 000. Le relevé compte 1 463 unités de riz, 107 repas au riz et deux récoltes sur chacune des 80 cases initiales.

## Sélection transversale

Les treize groupes supplémentaires couvrent les scénarios connectés aux règles touchées et ceux qui jouent plusieurs jours. Ils ont exécuté 145 fichiers et recensé 1 312 réussites, 19 échecs et un cas ignoré au premier passage.

Le rejeu des 55 assertions des deux sélections sur la base de branche `a2eb835f` reproduit les 55 échecs, dans 36 fichiers. Le rejeu avant les cadences, sur `31c6ba52`, isole cinq échecs plus anciens. Atterrissage emploie son propre rejeu réel au jour 7.

| Tests | Assertions en échec au premier passage | Rejeu sur `31c6ba52` |
| --- | --- | --- |
| `allowed-area-navigation-v312`, `allowed-area-services-v312`, `stone-buildings`, `colony-economy` | Faim pendant le retour en zone, sommeil engagé après réduction de zone, gain des lits de pierre et de bois, tolérance liée aux attentes de prospérité | Quatre réussites |
| `carnivore-lavish-consumption-v159`, `vegetarian-lavish-consumption-v157`, `corpses`, `domestic-lifecycle` | Date de retrait des deux repas et de la viande, perte de trois réservations vétérinaires ou de dressage | Six réussites |
| `group-provisions-v391`, `interrupted-cargo`, `pemmican-v389`, `player-hauling` | Annulation du départ, repas porté en sommeil, retrait des vingt unités et d’un ingrédient en transit, annulation du transport de riz | Cinq réussites |
| `passive-cooling` | Valeur de température du témoin sans refroidissement après 500 ticks | Réussite |
| `reading-runtime-v482` | Vitesse réelle de la dernière leçon avant le plafond | Réussite |
| `devilstrand-358` | Liste historique des textiles qui comptait la laine de mouton ajoutée en 454 | Échec préexistant |
| `heatwave` | Budget de 30 secondes du scénario complet | Dépassement préexistant |

Les 19 assertions ont repassé leur rejeu. Les observations vérifient la valeur de faim ou de repos hors échéance, puis la pulsation de 150 ticks, ainsi que l’identité et le propriétaire de la pile avant le retrait Rare. Le cas du pemmican joue le pas physique juste avant l’échéance et vérifie que la suppression d’un ingrédient laisse le vrai portage finir son arête. L’annulation du départ laisse le pemmican dans son véritable inventaire jusqu’au retrait de la pile. La canicule conserve son parcours et ses assertions de survie, de ravitaillement, de relecture et de conservation, avec un budget de 90 secondes.

La reprise de six fichiers longs ajoute les cultures et l’hygiène alimentaire, la médecine, la frontière du sommeil et les deux dossiers de deuil. Elle donne 22 réussites et deux échecs au premier passage. La frontière du sommeil passe effectivement à ×3 et ×6. Les deux oracles en cause appliquaient encore le retrait immédiat. Ils échouent aussi sur `a2eb835f` et réussissent tous deux avant les cadences sur `31c6ba52`. Dans `food-crops.test.ts`, le cumul de l’âge des quarante pommes de terre reste vérifié après fusion. Chaque culture garde ensuite exactement sa quantité et sa pile jusqu’au tick Rare déterminé par son identité, et ce tick retire toute la pile dans son propre compteur. Dans `medicine.test.ts`, la dose végétale garde son propriétaire et sa réservation jusqu’à son échéance Rare, sans raccourcir le soin. L’échéance retire exactement la dose et met fin au soin sans expérience acquise. Le contrôle distinct d’annulation par la politique de soins reste identique. Les deux rejeux ciblés passent.

La sélection totalise 360 fichiers du registre et 57 assertions corrigées, dont cinq déjà en échec avant le lot 43. Les campagnes jouées en dehors du registre ont leurs relevés ci-dessous. Six fichiers longs présélectionnés restent à jouer, `couple-cold-transactions-v463`, `pod-rescue-save-v264`, `biome-products`, `misc-demo-v180`, `trade-request-fulfillment-v462` et `tutorial-profile-347`. La sélection a aussi laissé ouvertes les autres campagnes historiques du manifeste, dont Survivants.

Le scénario historique de `simulation.test.ts`, joué en dehors du registre courant, donne trois réussites et cinq premiers échecs. Les cinq se reproduisent sur `a2eb835f` et `31c6ba52`. Ils concernent le reçu de suppression d’une case de stockage, le plan autorisé sur une plante à dégager, la fin du chantier avant sommeil ou recherche d’un repas, et l’ancien grand livre de réservations. Ce dernier comptait aussi la cargaison déjà prise dans la quantité demandée au dépôt suivant. Le nouveau contrôle distingue le total porté de la seule quantité réservée sur cette nouvelle pile et exige toujours que la somme des réservations tienne dans chaque pile.

Le rejeu révèle quatre autres attentes anciennes. La destination de meilleur rang ne reçoit que la quantité qui lui reste disponible. Un colon reste physiquement sur son poste lorsque le scénario le mobilise. La recherche d’un dépôt parcourt dès le premier passage la dernière pile admissible et choisit sa case de stockage la plus proche. Seule la portion restante peut être prise par la personne libérée de son poste alors que dix portions sont encore réservées par le porteur. Les sept contrôles courts du fichier passent. Le cas à 40 colons conserve ses mille ticks et dispose de 90 secondes. Les cinq graines de la campagne de conservation passent chacune leurs 12 000 ticks et leurs deux rejeux, en 109 à 127 s par graine. Les contrôles de conservation et de réservations portent sur les 60 000 ticks joués.

Deux défauts produit ont été isolés lors de ces reprises. Une rotation invalide pouvait atteindre le calcul des cases occupées avant le contrôle de l’ordre. Le refus précoce laisse le monde rigoureusement intact, dans l’aperçu comme dans l’exécution. Sur Yes, le banc qui dépassait 900 ticks a aussi rencontré deux souvenirs `chitchat` vieillis au-delà de leur durée et un souvenir de pluie expiré chez des personnes hors carte mises en sommeil. La référence échouait au même point, au contrôle de sauvegarde des 1 000 ticks. `Pawn.TickMothballed` fait avancer l’âge et les records sans exécuter `Need_Mood`. Le monde conserve désormais l’âge des souvenirs à ce seul rendez-vous de 15 000 ticks Core. Il garde la date de chaque événement et recale les échéances avec la représentation déjà admise. Le cas RWS ciblé vérifie l’âge exact, la date de l’exposition et la validation de la même identité avant et après le rendez-vous. La sauvegarde stricte de Yes passe ensuite tous les contrôles à intervalles de 100 ticks, jusqu’aux 1 900 ticks joués.

Le scénario `habitat-apparel-colony.test.ts` passe au schéma 475. Il migre la colonie 89, joue deux jours réels et vérifie que le vêtement de remplacement est produit puis porté, avec ses contrôles de conservation et de relecture.

## Témoins Steam

| Témoin | Mode | Ticks locaux | Relectures | Publications adoptées | Anniversaire natif | Conversion mesurée |
| --- | --- | ---: | --- | ---: | --- | ---: |
| Yes | Normal | 600 | Identiques avant et après | 4 | Personne hors carte, franchi et relu | 12,61 s |
| Test | Normal | 600 | Identiques avant et après | 4 | Personne hors carte, franchi et relu | 10,50 s |
| GeneratedSave | Test explicite | 600 | Identiques avant et après | 4 | Personne sur carte, franchi et relu | 7,98 s |

Le programme de qualification a vérifié l’empreinte de chaque source après son passage. Les trois sources sont intactes. Les validations de contrat, d’import et de simulation donnent zéro erreur. Les durées de conversion ci-dessus proviennent de la qualification de 476. Le même contrat avait été vérifié en 472, 474 et 475. Les compteurs d’import par famille et les pertes déclarées restent identiques sur chaque témoin.

## Reprises livrées après les cadences

- **Perte forcée de la taille, schéma 473.** La perte du site conceptuel `Waist` est admise lorsqu’elle est déjà enregistrée. Le site conserve sa couverture nulle et la perte garde les effets propres à `MissingBodyPart`. Les recettes ordinaires et les dégâts continuent à exclure le site intact. Le test RWS utilise le def nommé dans un dossier de santé et vérifie le monde intégral après relecture. Le garde 472 refuse ce contenu futur avant la migration, qui change le numéro seul.
- **Sujets des schémas de recherche.** La création native regarde les 77 projets Core dans leur ordre, retient les projets accessibles et inachevés, puis utilise toute la liste si elle est vide. En cas de tirage de deux sujets, leur somme vaut 1,25 fois le gain de la qualité. Le flux Verse du livre reste indépendant des deux tirages de qualité et de stock. Les schémas déjà enregistrés gardent leurs sujets. Le préfixe de tirage de l’auteur et le crédit de lecture lorsque les prérequis du sujet restent ouverts demeurent adaptés.
- **Métaux du mobilier courant, schéma 474.** L’or, l’argent, le plasteel et l’uranium sont admis pour les lits compatibles, les tables et sièges rigides, les chevets et commodes, les pots, les tables d’échecs et les étagères. Le chantier réclame les vraies matières. Le lit médical garde 80 unités fixes d’acier et cinq composants en plus des 40 unités du matériau choisi. Les points de vie, le travail, la beauté et l’inflammabilité suivent les facteurs de ces métaux. L’Architecte et les modèles résidents existants emploient leurs choix et couleurs. Les objets posés et transportables, les plans et les cadres RWS gardent la matière admissible. Les tests vérifient les livraisons, la reprise exacte d’un cadre, le refus par le garde 473 et la migration par numéro seul. Les autres familles de construction à matériau encore réduit restent à traiter.
- **Source d’une préparation opératoire, schémas 475 et 476.** Le toil 4 humain garde la dose d’origine au sol et ses deux réservations exclusives pendant son pas déjà engagé. Les trois recettes admises sont l’anesthésie, l’euthanasie et la perte d’un site opérable. Le médecin prend la même dose après la fin du pas payé, à la case exacte pour `OnCell`, ou au contact cardinal ou diagonal possible pour `Touch`. Un angle fermé impose une autre case de contact. Le médecin choisit ensuite la première cellule d’interaction du patient dans son lit actuel. Le passage au travail, l’anesthésie et la consommation restent au chevet. L’oubli de `moving` reprend le défaut vrai de Core aux toils 4 et 7. Les gardes 474 et 475 refusent les états futurs respectifs avant leurs migrations par numéro seul. Les piles de plusieurs unités, les préparations vétérinaires et les recettes à plusieurs composants restent à reprendre.
- **Noms mélangés des candidats.** Le dossier d’installation déjà choisi permet de lire les six listes `Names`. L’installation utilisée par le lot en donne 352 et 308 prénoms, 12, 9 et 42 surnoms, et 988 noms de famille. La sélection fige son catalogue à l’ouverture, puis l’aperçu, le renouvellement, le réordonnancement et la matérialisation Worker rejouent les mêmes entrées. Le chemin mélangé conserve les essais et l’ordre des tirages de `NameBank`. Les listes ne sont pas sérialisées dans le monde. Les noms et biographies solides, les exclusions du registre mondial et le reste de la génération des relations, affections initiales et équipement conservent leurs adaptations.

Le typage et les groupes ciblés passent. Les groupes du site forcé, des schémas de recherche et du mobilier donnent respectivement 41, 52 et 44 tests verts. Le schéma 475 passe 198 contrôles de chirurgie et de couchage et les noms passent 69 contrôles du démarrage, du lecteur et des options. Le schéma 476 passe le typage et 89 contrôles ciblés, dont le chemin après fermeture d’un angle, l’attente de l’arête payée, la conservation de la dose à l’annulation, les pictogrammes et le chargement du 475. Dans les nouveaux tests, le barème de qualité est indexé à partir de zéro, le schéma du stock doit contenir exactement ses deux sujets pour cette graine et le bâtiment achevé acquiert son propre identifiant.

## Frontières Core des préparations et des raids

Le pilote `JobDriver_DoBill` peut sauvegarder le trajet du toil 4 jusqu’à la pile de médicament. `GenPath.ResolvePathMode` résout son intention de contact en `OnCell` ou `Touch`. `Pawn_PathFollower.ExposeData` sauvegarde le mode résolu et `ReachabilityImmediate` fixe la condition d’arrivée. La cellule opératoire n’est connue qu’au départ du toil 7. La phase de ramassage admise depuis 475 attend le vrai choix du chevet et 476 garde aussi le mode `Touch` déjà résolu. Le lecteur ne prend jamais le type de terrain à l’import pour preuve du mode d’un trajet enregistré.

Dans une opération ordinaire à dose unique, le retour au patient du toil 12 suit le premier accès au chevet. Les tâches instantanées de dépôt et de réservation gardent le médecin sur la même case. Si le médecin est toujours arrivé, le pilote enchaîne le retour, le démarrage opératoire et la consommation. La recette `DoBill` est également non suspendable. Un trajet après dépôt réclame une preuve de l’état particulier dans la source.

`ImmediateAttackSmart` participe déjà au tirage local avec son poids Core. L’assaut correspondant requiert encore la grille Core d’évitement dans les chemins et le choix des postes de tir, ainsi que la connaissance de 30 % des pièges attribuée au Lord. `EmergeFromWater` cherche une connexion réellement franchissable à la colonie et un bassin de plus de 50 cases d’eau dans un rayon inclusif de 30. Le premier petit et le premier grand mécanoïde apparaissent immédiatement. Les deux files suivantes ont chacune leurs échéances, partent d’un délai de 40 ticks Core et conservent leurs membres et leur étourdissement avant apparition. Le Lord commun existe dès le départ. Ce propriétaire différé reste à livrer. Les renforts doivent garder un propriétaire distinct `AssistColony` qui chasse les ennemis, gère le repli et décide du départ. Les corps de règle sont décrits par `LordJob_AssaultColony`, `PawnsArrivalModeWorker_EmergeFromWater`, `DeferredSpawner` et `LordJob_AssistColony` du Core 1.6.4871.

## Sources de la génération qui reste à reprendre

`SolidBioDatabase` lit les TextAssets de `Backstories/Solid` dans `resources.assets`. Les définitions de `Data/Core/Defs/BackstoryDefs/Solid` résolvent leurs références d’enfance et d’âge adulte. L’inventaire installé contient 299 biographies normales, neuf biographies rares, leur entrée abstraite, 16 135 entrées de noms et une entrée `Requested`. `PawnBioAndNameGenerator.GiveAppropriateBioAndNameTo` peut tirer les biographies avec une probabilité de 0,25 avant les deux tirages de l’histoire mélangée. Les quatre scénarios conservent cette possibilité. Les filtres de départ sont le genre, la catégorie `Offworld` ou `Tribal` sur au moins une des deux périodes de vie et le registre des noms déjà utilisés. `Name.UsedThisGame` compare le surnom ou le couple prénom et nom dans les propriétaires du monde, des cartes et les propriétaires temporaires, morts compris. La sélection examine vingt tirages de biographies après la préférence du joueur. Un résultat rare peut rouvrir cette sélection après un tirage à 0,5. Une biographie retenue fournit directement les deux périodes et le nom. En cas de retour aux histoires mélangées, le tirage à 0,5 des noms solides intervient entre les histoires et le choix d’un nom issu des six listes. L’intégration du registre et de ce préfixe de tirages précède les relations, les affections initiales et la tenue du premier jour.

Le lecteur courant retrouve les six listes par leur nom dans le fichier binaire. L’ordre du chargement des biographies doit être confirmé dans `ResourceManager` pour reproduire les vingt propositions de `Resources.LoadAll`. Les références vers les 784 définitions d’histoire se résolvent dans l’inventaire installé. Le chargement de ces entrées ne consomme aucun tirage. `Requested` rejoint le catalogue des noms seuls. La génération solide distingue une liste mixte et une liste propre au genre, puis mélange la liste choisie avec N−1 tirages entiers.
