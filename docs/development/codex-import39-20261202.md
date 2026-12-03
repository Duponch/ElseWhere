# Import 39 et reprise des règles Core

Base `d1af9ebb`, Core 1.6.4871 sans extension. Le lot suit [le bilan d’import 38](codex-import38-20261202.md). Le passage de 446 valide d’abord le schéma historique, puis change le seul numéro. Les nouvelles données de site et les ordres d’aide déjà émis restent présents dans les fixtures renumérotées pour que le validateur historique les refuse.

## Candidats au départ

Les quatre scénarios génèrent le groupe actif puis les candidats de réserve à partir d’un même compteur Verse. Une nouvelle proposition repart après le dernier candidat produit. L’aperçu, le renommage et la création rejouent les bornes enregistrées par le sélecteur. Ce compteur est transitoire et la colonie provisoire utilisée par l’import conserve sa règle 445.

Le double passage dans les initialiseurs de besoins, le tirage d’âge et l’intervalle d’initialisation qui le suit précèdent le choix de la tête et des biographies. Le choix de la tête utilise la graine privée de l’identité d’aperçu, les six formes éligibles dans l’ordre des defs et cinq propositions pondérées. Il laisse le flux de naissance intact. Le portrait annoncé est conservé quand la carte attribue l’identifiant définitif. Les biographies mélangées, les traits, la forme du corps, les compétences et les passions avancent le compteur partagé avec leurs canaux entiers ou flottants. Entre le corps et les compétences, la mélanine utilise les neuf teintes Core déjà représentées, les seuils en simple précision et les deux tirages du jeu sans Biotech installé. La couleur des cheveux suit les 18 gènes, le filtre du teint, la variation de luminosité et le grisonnement après 40 ans. Le résultat est arrondi au plus proche dans la couleur RGB24 enregistrée. Une installation où Biotech est présent mais désactivé peut intercaler un sélecteur de conflits de gènes.

`PawnAddictionGenerator` utilise le même compteur juste après les compétences. Il applique la chance de la faction, les exclusions technologiques et l’abstinence, dans l’ordre des `ChemicalDef` installées. L’addiction, la tolérance et les complications du foie ou des reins passent par le dossier clinique existant. Six tests vérifient les frontières de probabilité, la séquence des tirages et le raccordement au constructeur des candidats.

Le tirage des coiffures et des barbes reprend `PawnStyleItemChooser` après la santé et avant les modificateurs du scénario. Astropolitan emploie les 26 coiffures urbaines et les poids de barbes urbaines et rurales. Corunan emploie ses 12 coiffures et ses 10 choix de barbe. Une femme n’alloue aucun tirage de barbe en Core sans DLC. Les candidates et candidats partagent le même flux, avec accumulation en simple précision et ordre des définitions Core. Les nouveaux identifiants utilisent les formes originales communes aux deux styles graphiques. Le schéma 448 valide le 447 avant de ne changer que son numéro. Les styles tribaux ajoutés dans le 448 restent réservés aux nouvelles naissances de départ. Le lecteur RWS conserve sa sélection précédente.

La génération complète reste ouverte. La lecture des TextAsset de l’installation 1.6.4871 donne 356 prénoms masculins, 312 féminins, 15 surnoms masculins, 11 féminins, 42 mixtes et 988 noms de famille dans les six listes `Names`. Le flux de biographies contient 16 435 occurrences ouvrantes `PawnBio` au comptage brut, avant les filtres de `SolidBioDatabase`. `GeneratePawnRelations` échantillonne des candidats parmi les personnes déjà générées, puis opère deux loteries pondérées. `GenerateInitialHediffs` tire les blessures ou pertes de membres par tranches d’un huitième de l’espérance de vie, parcourt les anniversaires simulés, puis peut ajouter des affections technologiques avant les addictions. Elsewhere conserve ses noms, ses profils de santé hors addictions, son équipement et son graphe de relations dans ces étapes. Ces adaptations déplacent le compteur à graine égale.

Le contrôle des intervalles rejoue la version demandée par le constructeur. Une équipe préparée en 447 conserve ses bornes de naissance même après l’ajout des tirages de style dans le 448. La création native affiche les quatre départs dans le catalogue et reprend les quantités de `CLASSIC_STARTS_436` dans la fiche de chaque départ.

## Quêtes

Le compteur Verse de l’occasion narrative suit désormais la sélection et la génération du dossier. Les producteurs des caches, des camps de bandits, des commandes commerciales et des pourparlers reçoivent le même tirage que le dossier de recrue poursuivie. L’état transmis change à la frontière de cette occasion, même lorsque la génération sélectionnée n’émet aucun dossier. Un RWS ne donne pas l’état de `Rand` global à cette étape. Les délais de ces sites utilisent `randInt(12,28)` et le réfugié `randInt(7,15)`. La demande commerciale tire sa période d’acceptation `4~8` jours à l’initialisation, puis sa durée entière de mission avec le minimum de voyage en simple précision. Ces tirages respectent leur canal entier ou flottant. Les choix de demandeur, les récompenses et la résolution de texte gardent des adaptations qui modifient encore le parcours complet du flux.

Le contrôle `TestRun` de `TradeRequest` avance aussi ce compteur avant le calcul de son poids, y compris lorsque sa progression lui donne ensuite un poids nul. Il choisit une carte de colonie avec un colon libre présent, un établissement, les jours entiers de mission, puis un produit admissible. Il refuse une durée trop longue après le choix du produit. Un contrôle réussi évalue ensuite le facteur flottant de valeur. Le contrôle réutilise les lecteurs locaux sans créer d’offre, d’identité, de récompenses ni d’échéance d’acceptation. Les lecteurs de produits, de quantités, de richesse et d’itinéraire gardent leurs adaptations. Les autres racines gardent leur contrôle d’éligibilité local. Sept tests couvrent le contrôle, dont un modèle géographique borné de 92 tuiles avec une économie locale de 32 × 32.

À la génération de la racine `TradeRequest` retenue, l’échéance d’acceptation précède une nouvelle sélection sur le même flux. Carte, établissement et produit utilisent des entiers, même quand un seul choix est admissible. Core poursuit la génération des récompenses si la durée de ce second trajet vaut −1. Elsewhere conserve les tirages de la préparation privée puis refuse le dossier, car le registre exige une durée positive. Les sélecteurs et les récompenses restent bornés par les catalogues et la navigation d’Elsewhere.

Les pourparlers partagent désormais ce flux dès le `TestRun`. Le foyer habité, la faction et le site utilisent trois tirages entiers dans cet ordre. Si aucune faction n’est admissible, le choix du foyer a déjà consommé son tirage. Le `Run` recommence la sélection et tire ensuite `randInt(12,28)` pour l’échéance. Le site civil assemble encore ses tuiles dans l’ordre de la navigation locale. `FastTileFinder.ComputeQueryJob` remplit sa liste Core par incréments atomiques depuis plusieurs fils. La correspondance exacte des tuiles à graine donnée reste ouverte. Les lettres des demandes commerciales et des pourparlers ouvrent leurs vrais dossiers.

Les deux racines de secours utilisent le même canal entier pour le foyer habité et le site dans `TestRun` et `Run`. Le contrôle d’admissibilité laisse le monde et ses identifiants intacts. Le jeu effectue deux tirages de difficulté avant le choix du foyer dans `Run`. Les tests reconstituent cet ordre sur une colonie réellement sortie des capsules. La cache et le camp de bandits utilisent aussi l’indice entier du flux partagé lorsqu’ils sont produits par ce calendrier. La géographie admissible reste celle du moteur local. Le repli par remplissage de `FastTileFinder`, le choix des parties du site et le reste du tirage des demandeurs restent partiels.

Les deux missions de secours figurent dans Quêtes. Leur dossier identifie la personne et la case, indique l’échéance et ouvre cette case dans Monde. Le globe reste une consultation. L’approche, la visite et l’aide utilisent les ordres habituels. Le résultat rejoint l’historique à l’aide apportée ou à la fermeture du site.

`DownedRefugee` et `PrisonerWillingToJoin` ont chacun un producteur natif. Le site possède la personne et ses biens jusqu’à la visite. La carte reçoit les mêmes identifiants. Le réfugié arrive à terre avec ses blessures. Le script Core laisse la chance de faction absente et le producteur du site passe zéro à ce tirage, ce qui le laisse sans faction personnelle. Le prisonnier a une faction geôlière et un emplacement de détention. L’ordre d’aide doit parvenir au contact avant que la personne rejoigne la colonie. À l’échéance d’un site jamais visité, les blessures temporaires du réfugié guérissent. Il entre au registre du monde avec la réception de ses biens et sans carte d’origine. Un test joue cette échéance puis vérifie la relecture exacte.

La recherche de site, les contrôleurs de menaces et les distributions de récompense réemploient leurs représentations locales. Le demandeur, les biographies, les biens, les gardes et la génération de la prison ont encore des écarts.

## Trajets et télévision

- `JobDriver_DoBill` reprend séparément l’approche d’un ingrédient, sa livraison au point d’interaction et le dernier déplacement vers l’établi. Le retour final vérifie les ingrédients effectivement posés, même si `targetB` désigne encore un objet consommé ou déplacé. Au schéma 449, la collecte opportuniste compatible conserve le pas engagé vers la source et les deux réservations. Le colon fusionne le prélèvement à portée réelle dans l’original déjà porté. La capacité de portage du moment fixe la quantité prise. Le lecteur valide le 448 avant de changer son seul numéro. La suite du chemin et les dépôts maintiennent leur représentation locale. Les réservations que cette géométrie empêche de réunir conservent une livraison distincte.
- `JobDriver_PaintBuilding`, `JobDriver_PaintFloor` et les deux pilotes de décapage reprennent le pas engagé de collecte ou d’approche pour chaque surface retenue. Un compteur actif ne devient du travail que lorsque le personnage se trouve sur le bon toil. Le jeu source ne sérialise pas le suffixe du `PawnPath`. Le moteur recalcule ce suffixe et garde le repli local lorsqu’un déplacement source ne correspond plus à la géométrie convertie.
- `Pawn_PathFollower.StartPath` remet à zéro le crédit de déplacement si la prochaine case porte une porte utilisable encore en cours d’ouverture et dont le délai réel dépasse 20 ticks Core. L’import applique cette séparation au pas déjà payé, y compris si son compteur sérialisé n’a encore rien consommé. Une porte ouverte ou déjà assez rapide conserve le crédit documenté.
- `Toils_LayDown`, `ThinkNode_Priority_GetJoy`, `JobGiver_GetJoyInBed` et `JoyGiver_WatchBuilding` déclenchent un vrai loisir au lit. La revue utilise un intervalle de 211 ticks Core déphasé par l’identité et observé au macro-tick. Le colon doit être éveillé et déjà allongé. La tâche réserve sa place, respecte le seuil de loisir, le planning, la capacité, l’alimentation et la visibilité du téléviseur et démarre sans crédit anticipé. `GenClosest` exige une route vers la case du téléviseur en mode `OnCell`, vérifiée sans déplacer le colon. Une réservation de démontage exclut le meuble dès l’admission. La convalescence peut reprendre à la même place après l’arrêt du téléviseur. Dans le sommeil ordinaire, la revue intervient uniquement lorsque le réveil coïncide avec la fenêtre et que le lit est encore occupé. Les choix concurrents de prière et de méditation sont représentés dans le choix pondéré. Les activités correspondantes au lit restent à produire. Le tirage de loisir utilise la source de simulation existante.

## Régressions graphiques déjà reproduites sur la base

| Fichier et cas | Cause | Correction |
| --- | --- | --- |
| `pile-forbidden-marker` — `shelf identity levels keep their own pictogram anchors and retain the item height and scale` | Oracle de l’ancienne échelle inférieure à 1 | Taille au sol conservée et position vérifiée sur chacune des trois tablettes. |
| `natural-scene-presentation/core` — `real Core dispatch retains F32/geometry/order/bounds/versions through cluster-crop edits and recovery` | Fixture privée incomplète | Owner raccordé au budget de reconstruction et au présentateur préparé réels. |
| `natural-scene-presentation/core` — `frame invalidated after actual Plant update uses complete C without an extra Nature read or ghost` | Même fixture | Mêmes vérifications de lectures et de récupération. |
| `natural-scene-presentation/core` — `own result discrimination tolerates inherited resources while preserving World extra changed` | Même fixture | Même comparaison d’état et de géométrie. |
| `natural-scene-presentation/core` — `mutable Core fallback keeps Nature then Plant then frame-check ordering and Proxy reads` | Même fixture, puis oracle des lectures internes antérieures à la mémorisation | Ordre et lectures inter-couches comparés exactement, état et changements identiques, réduction des lectures internes vérifiée. |
| `prepared-resource-resolved-surface` — `resolved Resource final surface keeps direct resident UV and no address SSBO in first Pastel/Gouache and real shadow CPU packing` | L’oracle assimilait la lumière du terrain à une seconde banque de peinture RGBA | Banque de lumière identifiée par sa texture effective. Banque, échantillonneur et lectures de peinture toujours contrôlés. |

Les trois corrections portent sur les tests.

## Témoins Steam

La qualification finale du schéma 450 utilise `qualify-rws-witnesses`. Chaque témoin joue 600 ticks locaux, avec contrôle régulier du monde, quatre publications et sonde native d’anniversaire. Les deux relectures sont exactes et le contrôle de contrat relève zéro erreur. Le passage 449 avait mesuré 14,916 s sur Yes, 15,943 s sur Test et 10,859 s sur GeneratedSave.

| Témoin | Lecture et conversion | Relectures | Anniversaire | Publications adoptées | Pertes déclarées |
| --- | ---: | --- | --- | ---: | ---: |
| Yes | 11,639 s | Identiques avant et après | Hors carte, 44 → 45 ans | 4 | 0 |
| Test | 10,588 s | Identiques avant et après | Hors carte, 70 → 71 ans | 4 | 0 |
| GeneratedSave, mode développeur | 7,441 s | Identiques avant et après | Sur carte, 29 → 30 ans | 4 | 0 |

Les trois empreintes source sont identiques avant et après et à celles des qualifications 447 et 448. Les empreintes de conversion intègrent le numéro du schéma. Les causes terminales absentes des données Core de Yes restent indéterminables.

## Mesures A/B

Base `d1af9ebb`, Node 24.22.1, simulation fermée avec `scripts/perf-save-bench.ts` empaqueté par esbuild sans `--keep-names`. Yes joue 60 macro-ticks d’échauffement puis 240 mesurés dans chaque passage. Les Forges reprend le fichier public `v432`, avec 90 puis 360. L’import Yes inclut la lecture du XML et la conversion. Séries en paires alternées dans la même session sous la charge des autres travaux. Les crochets donnent les extrêmes observés.

| Première série, avant garde des propriétaires vides | Base | Lot | Différence des médianes | Médiane des différences appariées |
| --- | ---: | ---: | ---: | ---: |
| Yes | 30,791 ms [29,396–31,734] | 31,319 ms [28,790–31,760] | +1,71 % | +0,128 ms |
| Les Forges | 35,850 ms [33,887–37,072] | 34,645 ms [33,580–36,433] | −3,36 % | −0,689 ms |
| Import Yes | 14,470 s [14,439–14,501] | 14,539 s [14,009–15,068] | +0,48 % | +0,069 s |

Deux paires sur quatre sont plus rapides sur chacun des deux mondes. Une passe de qualification et de mesure supplémentaire suit le retrait des allocations à vide et le resserrement du contrôle des propriétaires de secours.

Les exports de Yes de la première série ont le même contenu hors numéro de schéma. Ils conservent notamment la frontière d’identités à 68 039.

| Série finale, ordre des paires inversé | Base | Lot | Différence des médianes | Médiane des différences appariées |
| --- | ---: | ---: | ---: | ---: |
| Yes | 30,016 ms [29,091–30,374] | 29,853 ms [28,208–30,873] | −0,54 % | −0,262 ms |
| Les Forges | 34,930 ms [33,820–35,218] | 34,689 ms [33,689–35,956] | −0,69 % | −0,241 ms |
| Import Yes | 14,256 s [14,107–14,404] | 13,890 s [13,099–14,681] | −2,57 % | −0,366 s |

Yes est plus rapide dans deux des quatre paires finales et Les Forges dans trois. Les fourchettes se recouvrent. La série finale ne montre aucun ralentissement médian, et les deux séries ne suffisent pas à établir un gain stable. La conversion finale de Yes demeure identique hors numéro. Le coût CPU de Yes sur le banc correspond à 33,5 macro-ticks par seconde. Le rythme ×6 demanderait 36 macro-ticks par seconde avant même la présentation.

La série finale du tableau précède les corrections de régression. Le contrôle des capsules intervient sur un nouvel Atterrissage encore contenu dans ses capsules au moment de la sauvegarde. Les bancs chargent des colonies déjà en jeu.

| Confirmation après les échéances de quête | Base | Lot | Différence des médianes | Médiane des différences appariées |
| --- | ---: | ---: | ---: | ---: |
| Yes | 30,500 ms [30,041–30,742] | 30,293 ms [29,651–30,598] | −0,68 % | −0,391 ms |
| Les Forges | 34,349 ms [34,171–35,846] | 33,828 ms [33,015–34,742] | −1,52 % | −1,262 ms |
| Import Yes | 14,439 s [14,438–14,439] | 14,464 s [14,426–14,501] | +0,17 % | +0,025 s |

Trois des quatre paires sont plus rapides sur chaque monde dans cette série. L’écart d’import reste dans la dispersion des passages. L’export de Yes ne diffère de la base que par le numéro. Cette mesure précède le correctif de mise à feu des caissons. Cette transition n’est exécutée qu’à la destruction d’un caisson ou au terme de sa mèche. Le banc de confirmation atteint 33,0 macro-ticks par seconde sur Yes, sous le rythme de 36 du ×6.

| Série après les dernières corrections de produit | Base | Lot | Différence des médianes | Médiane des différences appariées |
| --- | ---: | ---: | ---: | ---: |
| Yes | 30,523 ms [29,575–35,097] | 31,490 ms [30,986–31,650] | +3,17 % | +0,795 ms |
| Les Forges | 27,943 ms [25,996–36,390] | 33,521 ms [26,941–34,396] | +19,96 % | +1,871 ms |
| Import Yes | 14,242 s [14,238–14,246] | 13,046 s [11,306–14,787] | −8,40 % | −1,196 s |

Yes est plus rapide dans une paire sur quatre et Les Forges dans deux. Sur Les Forges, la base à elle seule varie de 26,0 à 36,4 ms. L’écart de cette série appelle une nouvelle comparaison alternée sur 360 macros après 90 de chauffe, avec le temps CPU et une empreinte de l’état hors numéro de schéma.

| Confirmation avant la garde de libération des secours | Base | Lot | Différence des médianes |
| --- | ---: | ---: | ---: |
| Yes, durée observée | 30,371 ms [24,987–33,543] | 32,588 ms [29,025–34,303] | +7,30 % |
| Yes, CPU du processus | 46,810 ms [41,322–48,567] | 48,546 ms [45,008–50,956] | +3,71 % |
| Les Forges, durée observée | 34,142 ms [34,072–34,270] | 33,877 ms [32,775–34,745] | −0,78 % |
| Les Forges, CPU du processus | 50,497 ms [49,781–51,083] | 51,085 ms [49,697–52,558] | +1,16 % |

Après 450 macros, les huit empreintes sont identiques sur chaque sauvegarde, hors numéro de schéma. Le profil de Yes n’isole aucun des nouveaux producteurs. La libération de travail faisait cependant une suppression de propriété même quand aucun ordre d’aide n’était actif. La garde supprime cet appel inutile et ses six tests de secours passent. Trois prélèvements avec profilage donnent 27,736 ms en base, 28,902 ms avant la garde et 28,645 ms avec la garde. Cette mesure sert au diagnostic du profil. La comparaison sans profileur relève aussi le temps CPU du fil de simulation.

| Série avec la garde, six paires Yes et deux paires Forges | Base | Lot | Différence des médianes | Médiane des différences appariées |
| --- | ---: | ---: | ---: | ---: |
| Yes, durée observée | 30,306 ms [24,332–32,498] | 31,158 ms [25,118–31,826] | +2,81 % | +0,337 ms |
| Yes, CPU du fil | 29,989 ms [24,133–31,208] | 30,014 ms [24,736–31,033] | +0,08 % | +0,150 ms |
| Les Forges, durée observée | 33,748 ms [33,632–33,863] | 34,782 ms [32,742–36,821] | +3,06 % | +1,034 ms |
| Les Forges, CPU du fil | 33,311 ms [33,289–33,333] | 34,135 ms [32,333–35,936] | +2,47 % | +0,824 ms |

Les mêmes états sont obtenus hors numéro de schéma. Yes partage également ses six paires entre base et lot, en durée observée comme en CPU du fil. Les Forges partage les deux paires. Le banc a mesuré 360 macros par passage, après 120 de chauffe sur Yes et 90 sur Les Forges.

| Paires rapprochées de 20 macros dans le même processus, ordre inversé une paire sur deux | Base | Lot | Médiane des différences appariées | Paires favorables |
| --- | ---: | ---: | ---: | ---: |
| Yes, durée observée | 32,309 ms [19,967–49,635] | 33,019 ms [15,660–50,130] | −0,833 ms | 15/24 |
| Yes, CPU du fil | 32,375 ms [19,550–49,250] | 33,600 ms [15,600–49,250] | −0,750 ms | 14/24 |
| Les Forges, durée observée | 40,908 ms [28,043–92,300] | 41,195 ms [28,127–76,864] | +0,245 ms | 8/18 |
| Les Forges, CPU du fil | 40,600 ms [27,300–87,500] | 39,450 ms [26,600–76,550] | +0,375 ms | 8/18 |

Ce contrôle rapproche chaque comparaison sous une charge changeante. Il utilise deux moteurs empaquetés avec la même boucle physique et deux états indépendants. Après 600 macros sur Yes et 480 sur Les Forges, l’état reste identique entre base et lot hors numéro de schéma. L’estimateur apparié favorise le lot sur Yes. Les durées absolues des séries longues et les paires des Forges laissent le budget de performance à confirmer. Le client à ×6 reste à qualifier.

### Série du schéma 448

Les mêmes bancs esbuild sans `--keep-names` ont rejoué la base `d1af9ebb` et le lot juste avant le correctif d’arrivée au comptoir historique. Yes compte quatre paires de 240 macros après 60 de chauffe. Les Forges compte quatre paires de 360 macros après 90 de chauffe. L’ordre de passage est inversé d’une paire à l’autre.

| Mesure | Base, médiane [étendue] | Lot, médiane [étendue] | Écart des médianes | Médiane des écarts appariés |
| --- | ---: | ---: | ---: | ---: |
| Yes, simulation | 30,361 ms [29,958–31,982] | 30,210 ms [29,804–30,730] | −0,50 % | −0,463 ms |
| Les Forges, simulation | 33,697 ms [30,671–33,960] | 33,355 ms [32,885–34,722] | −1,01 % | −0,342 ms |
| Yes, lecture et conversion | 14,455 s [14,429–14,481] | 14,313 s [14,306–14,320] | −0,98 % | −0,142 s |

Trois des quatre paires sont favorables au lot sur chaque monde. Toutes les répétitions d’un même moteur donnent la même empreinte finale. Yes atteint 33,1 macros par seconde à la médiane mesurée. Le ×6 demande 36 macros par seconde avant publication et affichage.

### Série longue du schéma 449

La même série compare la base à la première version du trajet avec cargaison. Cette série précède le rejet à la commande d’interdiction et la lecture des piles par les index de publication.

| Mesure | Base, médiane [étendue] | Lot, médiane [étendue] | Écart des médianes | Médiane des écarts appariés |
| --- | ---: | ---: | ---: | ---: |
| Yes, simulation | 27,845 ms [23,850–29,857] | 29,934 ms [27,950–31,508] | +7,50 % | +2,670 ms |
| Les Forges, simulation | 33,159 ms [26,836–35,673] | 30,040 ms [28,002–33,255] | −9,40 % | −0,629 ms |
| Yes, lecture et conversion | 13,699 s [13,082–14,317] | 14,214 s [13,613–14,815] | +3,76 % | +0,515 s |

Les quatre paires de Yes sont plus lentes dans cette série. Deux des quatre paires des Forges sont plus rapides. L’import de Yes ne contient aucun prélèvement avec cargaison actif. La série dans un même processus compare aussi le coût de chaque paire et les états finaux sans leur numéro de schéma.

La série finale du schéma 449 alterne les deux moteurs dans un même processus, après 120 macros de chauffe. Yes compte 24 paires de 20 macros et Les Forges en compte 18. Le moteur du lot inclut l’interdiction et la lecture du checkpoint ou du delta sans relire toutes les piles. À la fin de chaque série, les deux mondes sont identiques hors numéro de schéma.

| Mesure | Base, médiane [étendue] | Lot, médiane [étendue] | Médiane des écarts appariés | Paires au bénéfice du lot |
| --- | ---: | ---: | ---: | ---: |
| Yes, temps mural | 30,869 ms [17,962–50,668] | 32,096 ms [18,436–48,705] | −0,218 ms | 13 / 24 |
| Yes, temps CPU du fil | 30,850 ms [16,400–50,800] | 32,025 ms [17,950–45,300] | −0,400 ms | 13 / 24 |
| Les Forges, temps mural | 38,957 ms [28,449–81,489] | 39,196 ms [32,388–79,603] | +2,536 ms | 7 / 18 |
| Les Forges, temps CPU du fil | 37,900 ms [27,350–77,350] | 38,675 ms [32,800–79,700] | +3,125 ms | 7 / 18 |

Le signe de l’écart change entre les deux séries. L’exigence de coût par tick reste à confirmer.

La comparaison limitée à la fin du schéma 448 (`7d07eb47`) et au schéma 449 (`94735c37`) utilise les mêmes octets d’entrée dans les deux moteurs. Après 120 macros de chauffe, douze paires alternent des blocs de 50 macros dans un même processus. Les états finaux restent identiques hors numéro. La médiane appariée de Yes augmente de 1,025 ms au temps mural et de 1,100 ms au temps CPU du fil. Cinq paires sur douze favorisent le lot. Pour Les Forges, l’écart est de +6,263 ms au temps mural et +6,260 ms au temps CPU, avec trois paires favorables sur douze.

| Mesure | Schéma 448, médiane [étendue] | Schéma 449, médiane [étendue] |
| --- | ---: | ---: |
| Yes, temps mural | 29,995 ms [21,701–43,952] | 32,061 ms [22,490–44,321] |
| Yes, temps CPU du fil | 29,380 ms [21,260–43,440] | 31,560 ms [22,500–42,820] |
| Les Forges, temps mural | 43,737 ms [32,600–52,359] | 49,190 ms [37,567–59,648] |
| Les Forges, temps CPU du fil | 42,340 ms [32,500–51,240] | 48,290 ms [35,940–58,120] |

Le débit requis reste non qualifié. Les écarts appariés de ce passage vont de −3,304 à +7,697 ms sur Yes et de −5,232 à +15,809 ms sur Les Forges. Aucun prélèvement avec cargaison n’est actif dans l’import de Yes.

Le contrôle suivant compare le moteur `85c5c512` à `d1af9ebb`. Les deux moteurs empaquetés avec esbuild sans `--keep-names` tournent dans le même processus, sur les mêmes octets d’entrée. Chaque bras chauffe pendant 120 macros, puis joue douze blocs de 50 macros en alternant l’ordre de chaque paire. Les empreintes des états finaux coïncident hors numéro. Les deux imports à froid par bras alternent séparément en ABBA sur la source Steam intacte.

| Monde | Base médiane [étendue], ms par tick | Lot médiane [étendue], ms par tick | Différence appariée médiane [étendue], ms | Paires plus rapides |
| --- | ---: | ---: | ---: | ---: |
| Yes | 28,869 [19,988–39,111] | 27,341 [21,244–39,544] | +0,556 [−7,277 à +8,830] | 4/12 |
| Les Forges | 47,866 [33,161–54,456] | 45,615 [32,572–52,218] | −0,669 [−16,759 à +6,221] | 6/12 |

L’écart apparié médian de temps CPU du fil vaut +0,330 ms sur Yes et −1,080 ms sur Les Forges. L’import Yes passe de 14,084 s [13,917–14,252] à 13,692 s [13,496–13,889]. Les paires et la dispersion laissent le seuil de débit de Yes non validé.

Le rejeu avec la correction d’effondrement et les filtres de stockage (`0c458121` côté produit) reprend le même banc et les mêmes entrées. L’état intégral au terme des 720 macros coïncide à nouveau sur chaque monde, hors numéro de schéma.

| Monde | Base médiane [étendue], ms par tick | Lot médiane [étendue], ms par tick | Différence appariée médiane [étendue], ms | Paires plus rapides |
| --- | ---: | ---: | ---: | ---: |
| Yes | 32,851 [24,424–42,758] | 27,977 [23,796–49,532] | −0,694 [−8,902 à +13,359] | 8/12 |
| Les Forges | 46,406 [33,859–57,726] | 48,687 [37,983–55,539] | +2,350 [−10,672 à +16,522] | 4/12 |

Le temps CPU du fil suit ces écarts appariés avec −0,650 ms sur Yes et +3,120 ms sur Les Forges. Les signes divergent de la série précédente. Le passage à ×3 et ×6 dans le client et le seuil d’absence de ralentissement restent à qualifier.

La mesure finale oppose `d1af9ebb` au schéma 450 avec le même banc empaqueté par esbuild sans `--keep-names`. Les deux versions chargent les mêmes octets. L’ordre alterne B/A puis A/B dans un même processus, sur douze paires de 50 macros après 120 macros d’échauffement. Les deux états complets coïncident à la fin, hors numéro de schéma.

| Monde | Base médiane [étendue], ms par tick | Lot médiane [étendue], ms par tick | Écart apparié médian [étendue], ms | Paires plus rapides |
| --- | ---: | ---: | ---: | ---: |
| Yes | 23,062 [18,931–28,901] | 23,175 [19,328–33,112] | +0,122 [−7,632 à +7,497] | 6/12 |
| Les Forges | 37,346 [22,780–58,877] | 35,692 [23,668–45,593] | −1,421 [−16,896 à +12,898] | 7/12 |

L’écart apparié médian du temps CPU du fil est de +0,630 ms sur Yes et de −1,560 ms sur Les Forges. La dispersion et les signes des séries précédentes laissent le seuil d’absence de ralentissement à vérifier.

La lecture et conversion de Yes à froid donnent 12,837 s [10,830–12,869] sur la base et 11,741 s [10,767–12,887] sur le 450. L’ordre est A/B, B/A puis A/B, avec un processus neuf par import. L’écart apparié médian vaut −0,064 s [−1,096 à +0,018]. Les six conversions produisent le même prochain identifiant. Les deux états de la dernière paire sont identiques hors numéro de schéma.

### Qualification après la correction météo

| Témoin au schéma 451 | Import | Ticks locaux | Relectures | Publications adoptées | Anniversaire natif |
| --- | ---: | ---: | --- | ---: | --- |
| Yes | 10,482 s | 600 | Identiques avant et après | 4 | Hors carte, 44 → 45 ans |
| Test | 11,100 s | 600 | Identiques avant et après | 4 | Hors carte, 70 → 71 ans |
| GeneratedSave, mode développeur | 7,748 s | 600 | Identiques avant et après | 4 | Sur carte, 29 → 30 ans |

Les trois originaux gardent leur empreinte. Les trois contrôles de contrat et les trois listes de pertes restent vides. Les causes terminales absentes du dossier source de Yes restent indéterminables.

La reprise après les corrections de fin de campagne et de choix des quêtes retrouve les mêmes conversions au 451. Les relectures avant et après 600 ticks restent identiques. Les douze publications et les trois anniversaires sont validés. Les sources conservent leurs empreintes. Cette reprise mesure 10,638 s sur Yes, 10,568 s sur Test et 7,983 s sur GeneratedSave en mode développeur.

Le rejeu du 451 répète le banc esbuild sans `--keep-names` contre `d1af9ebb`. Les 120 macros d’échauffement précèdent douze paires alternées de 50 macros dans un même processus. Les états complets et les messages concordent après 720 macros, hors numéro de schéma.

| Monde | Base médiane [étendue], ms par tick | 451 médiane [étendue], ms par tick | Écart apparié médian [étendue], ms | Paires plus rapides |
| --- | ---: | ---: | ---: | ---: |
| Yes | 20,937 [15,721–30,151] | 20,389 [16,200–30,851] | +0,484 [−5,936 à +5,333] | 5/12 |
| Les Forges | 33,028 [24,625–43,046] | 34,989 [26,198–46,232] | +0,198 [−5,685 à +15,017] | 6/12 |

L’écart apparié médian du temps CPU du fil vaut +0,310 ms sur Yes et +0,330 ms sur Les Forges. Les étendues appariées traversent zéro et la limite d’absence de ralentissement reste à établir.

Pour l’import froid de Yes, les trois paires A/B, B/A et A/B donnent 10,855 s [10,644–10,870] sur la base et 10,640 s [10,637–10,723] en 451. L’écart apparié médian vaut −0,132 s [−0,233 à −0,004]. Toutes les conversions ont le même prochain identifiant. Les deux états de la dernière paire concordent hors schéma.

La dernière série reprend le même protocole après les corrections de fin de campagne et de quête. Les deux empreintes concordent de nouveau sur chaque monde après 720 macros, hors numéro de schéma.

| Monde | Base médiane [étendue], ms par macro-tick | Lot médiane [étendue], ms par macro-tick | Écart apparié médian [étendue], ms | Paires plus rapides |
| --- | ---: | ---: | ---: | ---: |
| Yes | 21,274 [15,070–28,831] | 20,336 [18,733–35,486] | +0,690 [−5,605 à +6,655] | 5/12 |
| Les Forges | 33,931 [22,636–41,391] | 34,612 [23,596–43,283] | +2,074 [−10,219 à +10,831] | 4/12 |

L’écart apparié médian du temps CPU du fil est de +0,780 ms sur Yes et +2,340 ms sur Les Forges. La mesure appariée penche vers un ralentissement. La dispersion laisse le seuil de non-régression non validé. L’import froid de Yes passe de 10,950 s [10,918–10,980] à 10,856 s [10,650–10,864]. Les trois paires sont plus rapides, avec un écart médian de −0,086 s [−0,329 à −0,061]. Toutes les conversions gardent la frontière d’identités à 68 039. Les deux états de la dernière paire diffèrent seulement par le numéro de schéma.

Le Worker de production, empaqueté avec esbuild et exécuté dans Node, utilise les mêmes octets de Yes sur les deux versions. Chaque mesure dure 20 secondes après cinq secondes de chauffe. Deux paires A/B puis B/A sont mesurées à chaque vitesse.

| Vitesse | Base, part du rythme | Lot, part du rythme |
| --- | ---: | ---: |
| ×3 | 97,2 % et 97,2 % | 100,1 % et 97,1 % |
| ×6 | 80,7 % et 78,8 % | 79,2 % et 79,1 % |

Le ×6 de Yes reste sous le rythme demandé. Ces résultats incluent la publication du Worker. La présentation de bout en bout reste à qualifier. Une sonde de diagnostic a brièvement chevauché le groupe 75, et un premier relevé Worker a été interrompu après une erreur de lecture de son JSON. Les chiffres ci-dessus proviennent des passages alternés complets.

## Sélection de régression

Le [registre des échecs et de leurs corrections](codex-import39-regression-20261202.md) suit la couverture des fichiers et les reprises ciblées. Le contrôle des capsules accepte les valeurs de loisir du nouvel Atterrissage 447. Les six créations concernées passent leurs deux relectures et la reprise jusqu’à l’ouverture. Le catalogue de recettes autorise la viande humaine dès la création d’une facture de fourrage. Les deux Architectes affichent les coûts avec le matériau choisi. Les caissons ordinaires et spatiaux explosent au dernier tick de leur mèche à partir de leur dernier état admissible. L’éclairage des plantes lit les fonctions de toiture après leur initialisation. L’alphacastor utilise le masque `DendrovoreAnimal`, y compris les croquettes et les produits agricoles récoltés compatibles. Le seuil des anciens schémas reste en vigueur. Le typage complet passe.

Le contrôle des mécanoïdes révèle un écart du produit après le départ réel d’une caravane. Le décodeur connaît les identités occupées mais la garde du tir historique ignorait le propriétaire collectif. La sauvegarde brute et la publication reconnaissent maintenant le vrai colon hors carte dans le refroidissement du tir. Un objet transporté ne peut prendre l’identité d’un ancien humain ou d’un mécanoïde. Les cas positif et forgés sont vérifiés en sauvegarde, en checkpoint et en delta. La page des règles affiche les 25 armes à distance de son catalogue et sa référence de portée pointe sur le calcul réellement utilisé.

Lors d’un effondrement de fatigue, la tâche d’errance est libérée au tirage qui déclenche la chute. Le pas déjà engagé reste payé. Le rejeu préserve le sommeil involontaire, les messages et une sauvegarde relue à l’identique. Les filtres de stockage offrent une case aux 21 objets du catalogue qui manquaient dans l’arbre. Les huit contrôles vérifient les catégories, les intersections et les permissions après relecture.

Le schéma 450 conserve le stock physique déjà généré par le commerce exotique. Les caravanes peuvent transporter les deux lances psychiques. Les vaisseaux exotiques peuvent les échanger et sauvegarder leurs défenses d’éléphant, avec leurs charges et leurs points de structure. Une lance fraîche reste à deux charges. Le vaisseau de vrac refuse cette marchandise. Le rejeu du vaisseau exotique confirme la sauvegarde et le checkpoint intégraux. Le lecteur valide strictement le 449 avant de changer son numéro. Une pièce de ce stock introduite dans le 449 est refusée.

Le contrôleur d’un changement de tenue historique établit maintenant sa durée maximale à partir des vêtements admis par le schéma du fichier. Une ancienne tâche de casque ne peut hériter de la durée d’une capuche introduite ultérieurement. Une sauvegarde de test réellement construite en 244 accepte les neuf ticks du casque et refuse les quatorze ticks forgés.

Depuis le 329, le calendrier mondial tire les éclipses. Les gardes du calendrier local imputaient encore chaque éclipse à ses propres occasions, puis refusaient l’état du monde après le tirage mondial. Le 451 conserve le nombre d’éclipses issues du tirage mondial dans l’historique climatique. Il contrôle ce nombre avec les occasions du calendrier mondial et leur délai réel. Les compteurs antérieurs conservent leur interprétation et le passage du 450 change le seul numéro.

L’abandon de la dernière carte conserve le carnet d’historique validé de la campagne. Les tests jouent l’abandon, la relecture exacte et la réinstallation. La reformation du camp garde la vraie personne et son inventaire, libère ses tâches locales sur l’original et permet à la carte d’arrivée de publier un checkpoint lisible. Le rejeu du camp part du vrai témoin issu du moteur.

## Présentation

La sonde locale n’a pas pu joindre le serveur Vite. La version empaquetée, ouverte par Chrome avec musique et sons désactivés, a exécuté le minage et relevé 7 551 images, cinq sauts sur les données brutes et aucune roche occupée. La limite globale de 180 secondes a interrompu la sonde avant la fin de l’abattage. La présentation complète reste à qualifier.
