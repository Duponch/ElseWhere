# Import 47

Branche `codex-import47`, départ `50b707688` au schéma 481. Les règles contrôlées ici proviennent du Core 1.6.4871 installé. Ludeon décrit les deux voies d’aide, spontanée et demandée, dans les [notes de version Beta 19](https://ludeon.com/blog/2018/08/rimworld-beta-19-released/).

## Conteur

`storyteller-fidelity-341.test.ts` échoue au départ. Les troupeaux, les voyageurs, les météorites et enfin la personne sauvage ont reçu leur effet. Depuis le schéma 470, la rançon reste le seul ticket divers sans effet. Elle est inéligible dans le cas testé. Le test tire une véritable rançon dans `ClassicIntro` et exige le refus sans entrée. Il charge également une fixture 469 valide où `wild-man` reste un ticket admissible sans effet, puis tire ce ticket et exige son inscription exacte. L’ordre, les cinq entrées maximales et l’arrivée réelle d’une petite menace restent vérifiés. Les douze tests du fichier passent.

## Renforts alliés et radio (482)

Le propriétaire local `AssistColony` retient la vraie faction, ses membres, leurs biens dans les inventaires ordinaires et les horloges du groupe. Les admissions réutilisent les corps de combattants et les arrivées du jeu. Le groupe peut entrer à pied ou par le vrai cycle capsule, traiter une menace humaine, mécanique ou animale et poursuivre un adversaire hors de la recherche locale. La mise au contact utilise la navigation, le tir et la mêlée existants. La sortie déplace l’original et ses biens dans `WorldPawns` à la vraie bordure après la passe monde. Une récupération de mêlée déjà payée reste vivante quand sa référence locale quitte la carte.

Le groupe chasse, se retire par un vrai trajet, défend son point après un dommage en route, reprend la marche après 1 200 ticks sans dommage et dégage un bord bloqué. Les contrôles Core de 197, 193 et 205 ticks sont franchis au premier pas local pertinent. La retraite ordinaire commence strictement après 25 000 ticks Core. L’acquisition locale voit jusqu’à 65 cases et la cible déjà engagée reste valable jusqu’à 72. Le point défendu emploie le rayon de 28. Les trajectoires, les choix de postes et la résolution de la mêlée sont ceux d’Elsewhere. Les combattants nés localement utilisent le catalogue de combattants et leur équipement existants, avec des noms de groupe et un point de repli pris près d’un colon joignable. Les rations, l’échantillon extérieur et l’équipement complet du groupe Core restent ouverts. Les animaux domestiques hostiles restent exclus par l’autorité de combat actuelle.

`FactionInteraction` reconstruit quinze occasions annuelles espacées d’au moins 0,4 jour, sélectionne la fraction sur le calendrier entier et applique danger élevé, puissance active strictement supérieure à 120 et ennemi de faction commun. Un enragé sauvage compte dans la puissance, mais sans faction il ne constitue pas un ennemi diplomatique. Hors de l’admission, la routine se limite aux vérifications espacées. Sans provenance native du calendrier, la graine et le numéro locaux sont utilisés. L’ancienneté depuis la fondation suit l’horloge de campagne disponible. Les mortiers, les blessures récentes dans `DangerWatcher` et certains coûts de `PawnKindDef` restent adaptés ou incomplets.

La radio exige le vrai contact du négociateur, une alliance et les conditions Core de dialogue. Elle applique la variation de bonne volonté demandée de −25, soit −31 depuis +75 pour une faction dont la valeur naturelle est zéro. Elle enregistre 60 000 ticks de délai à même la faction, tire 800 à 1 000 points et les conserve avec le paiement si l’admission échoue. Elle n’exige pas le seuil de menace du producteur naturel. Elle confirme les menaces non ennemies de l’allié. Les modes rapides utilisent le repli Core 60 % capsules en bordure, 40 % au centre. Les appareils et le rendu des capsules restent ceux déjà livrés. Les alertes diplomatiques distinguent les menaces humaines et mécaniques représentables et les Lords locaux susceptibles de bloquer les visiteurs.

Le lecteur RWS vérifie les cinq phases et les compteurs Scribe, y compris les index de compteurs décalés dans le graphe Core par ses transitions de panique. Il utilise le vrai point de repli du toil et l’horloge de demande radio de la faction. Le tick de création d’un Lord après sa chasse reste absent quand Core l’omet. La panique, les tâches individuelles antérieures, les réservations de ces tâches et la reconstruction des groupes incomplets restent ouvertes. Les points de repli des nouvelles arrivées et les itinéraires d’évacuation suivent le planificateur local. La migration 481 valide strictement l’état de départ puis change le seul numéro.

## Retour opératoire après dépôt

Le toil 12 de `JobDriver_DoBill` revient au patient après dépôt de la prescription. L’import reprend cette frontière pour l’exérèse humaine et pour les quatre opérations vétérinaires déjà représentées. Chaque pile de toute la prescription doit être physiquement au sol avec sa réservation d’origine. La file de collecte doit être vide, la réservation du patient exclusive et le pas déjà payé lisible. Le mandat natif poursuit le retour avant d’administrer la première dose, puis la consommation et le travail se déroulent au chevet. L’ordre de `placedThings` est conservé. Le rapport d’import reconnaît aussi les réservations d’interaction physique vétérinaire.

Le lot ne crée aucun état persistant clinique. Les tests jouent la collecte native, repartent d’une arête réellement payée et vérifient la reprise après recharge. Les préparations avec collecte encore ouverte, une pile fusionnée pour une quantité partielle, un reste de réservation ou un trajet illisible restent déclarées. Une dose humaine simple déjà déposée reste ouverte, car le mandat existant pour cette frontière attend la cargaison réelle du médecin. L’ancien test 12 est devenu un contrôle de ce refus précis. Les 75 assertions du groupe clinique passent.

## Matières des établis et des sarcophages (483)

Trente couples bâtiment–matière rejoignent la table de boucher, les deux tables de couture, la taille de pierre, les deux postes de recherche et les sarcophages. L’Architecte utilise les options du catalogue et conserve les verrous de recherche. Les nouvelles recettes séparent unités de matière, bois, acier et composants. Par exemple la table de boucher en acier reçoit 75 aciers puis 20 bois par les livraisons ordinaires. L’état partiel du cadre se relit exactement. Les nouvelles variantes appliquent les facteurs de travail, résistance au feu, points de vie et valeur des matières reconnues. Les objets, commandes et pictogrammes existants fournissent la présentation.

L’import joue une recherche en or, un plan en jade, un sarcophage en plasteel et un cadre en acier avec ses deux livraisons partielles. Une seconde validation générale de la cuisine imposait encore le bois à la table de boucher. Elle utilise désormais le catalogue historique versionné. Les cuisinières restent en acier. Les ouvrages préparés avant 483 gardent leurs anciennes recettes et statistiques. Le contrôle 482 vérifie le refus des couples futurs et la migration d’un cadre historique par numéro seul. Le groupe de qualification passe ses 36 assertions.

## Destination bloquée et présentation de l’arrivée aquatique (484)

`DeferredSpawner.SpawnBatch` appelle `GenSpawn.Spawn` sur la destination préparée et retire l’original de la file. Le joueur peut donc bloquer cette case entre le tirage et l’apparition. Le mode `Vanish` applique les seuls conflits de `SpawningWipes`. Un mécanoïde d’une case laisse en place le mur ou la porte ordinaire et le terrain exposé. `Pawn_PathFollower.StartPath` cherche alors la première cellule admissible dans `GenRadial.RadialPattern` si la position ne permet plus de marcher. Core détruit le pion si aucune cellule de secours n’est trouvée.

Le corps original paraît à l’échéance sur la destination devenue impraticable. Le schéma 484 garde la provenance de cette apparition dans le seul acteur concerné. Sur sa première demande de trajet, la recherche reprend l’ordre radial Mono et choisit la première position praticable. La perte terminale reste distincte d’un décès médical. Les cartes géographiques peuvent conserver l’original détruit dans `WorldPawns`, et les cartes anciennes enregistrent sa perte dans le groupe mécanique. Elsewhere se remet en mouvement à la décision locale suivante. Les portes fermées suivent les permissions locales des mécanoïdes. La validation 483 refuse le marqueur futur avant une migration neutre.

La première unité de chaque file paraît immédiatement, avec son et effet. Les suivantes attendent 40 ticks Core et leur congruence hachée par carte. Les émissions de brume commencent dès l’inscription de la file avec le décalage −40 et visent chaque fois la première destination qui reste à servir. Un intervalle inférieur à 40 peut donc produire plusieurs brumes sur la même destination. `WaterMist` maintient l’effet 40 ticks. Les variantes d’apparition maintiennent écume et éclaboussures 60 ticks avec leurs tailles propres. Le son `EmergeFromWater` est ponctuel et positionnel, avec volume 35 et variation de hauteur 0,9 à 1,1. Core omet ces émetteurs et le son de la requête dans ses sauvegardes. La brume et le son spécifiques restent à livrer.

## Régression

Les douze fichiers joués par groupes de quatre avec `scripts/test-regression.mjs --maxWorkers=1` couvrent le combat, les anciens Lords, la mêlée, l’abattage, le repos animal, la mousse antifeu, la crémation, la production d’armes et les pièges. Les 150 assertions passent et 103 entrées anciennes confirmées vertes sortent du registre. Il reste 898 entrées à qualifier. Les groupes cliniques et de matériaux sont joués séparément. La fixture de retour clinique doit partir d’un vrai pas payé, ce que le premier placement de la dernière pile humaine ne produisait pas. Le cas animal emploie une jambe effectivement infectée. La fixture RWS des ateliers utilise les empreintes libres, puis le même contrôle refuse toujours les constructions illégitimes.

Les quatre suites des renforts totalisent onze assertions vertes, dont la radio au contact, la recharge avec capsules présentes et le vrai transfert d’un combattant. L’arrivée aquatique et le combat mécanique passent douze contrôles courts, trois contrôles aquatiques historiques et le contrôle terminal géographique supplémentaire. Le long retrait de camp archivé du lot 46 est resté hors du rejeu de ce lot. Le contrat local de nettoyage du corps apparu conserve la nouvelle provenance, et la file de corps en attente la refuse.

## Témoins Steam sur le schéma 484

| Témoin | Mode | Ticks locaux | Recharge avant et après | Publications adoptées | Anniversaire natif | Analyse RWS et conversion |
| --- | --- | ---: | --- | ---: | --- | ---: |
| Yes | Normal | 600 | Identique | 4 | Hors carte, franchi et relu | 13,10 s |
| Test | Normal | 600 | Identique | 4 | Hors carte, franchi et relu | 12,42 s |
| GeneratedSave | Test explicite | 600 | Identique | 4 | Sur la carte, franchi et relu | 10,89 s |

Les trois passages valident le contrat. L’empreinte de chaque fichier source concorde avant et après. Le typage final passe.

## Banc alterné contre `50b707688`

Les deux versions sont compilées avec esbuild sans `--keep-names`. Le rejeu utilise la boucle de `scripts/perf-save-bench.ts` avec le journal des lectures de terrain, un seul processus Node et les ordres A/B puis B/A. Chaque bras de simulation joue 80 ticks locaux d’échauffement puis huit blocs de 70 ticks mesurés. Les contrôles A/A jouent quatre paires. Pour la simulation, les bras repartent du même checkpoint, issu de l’import de Yes par la base ou de l’archive des Forges V432. L’analyse RWS et la conversion de Yes sont mesurées à part à partir du texte en mémoire, avec quatre paires. Le banc isole le moteur et son fil CPU du rendu et de l’adoption des publications.

| Charge | Paires | Base, médiane [min à max] | Import 47, médiane [min à max] | Delta apparié, médiane [min à max] |
| --- | ---: | ---: | ---: | ---: |
| Yes, simulation (ms/tick local) | 8 | 31,453 [25,334 à 38,219] | 28,331 [25,279 à 43,102] | −1,589 [−9,100 à +5,673] |
| Yes, simulation A/A (ms/tick local) | 4 | 28,687 [27,132 à 43,645] | 25,579 [24,465 à 34,046] | −1,638 [−19,181 à +3,975] |
| Les Forges, simulation (ms/tick local) | 8 | 40,932 [33,698 à 49,168] | 35,796 [31,616 à 42,161] | −2,294 [−13,523 à +4,299] |
| Les Forges, simulation A/A (ms/tick local) | 4 | 36,303 [32,209 à 42,662] | 34,487 [29,776 à 36,465] | −3,182 [−7,583 à +1,685] |
| Yes, analyse RWS et conversion (s) | 4 | 13,244 [12,903 à 13,412] | 13,370 [13,201 à 14,554] | +0,302 [−0,054 à +1,141] |

Chaque comparaison de simulation retrouve le même état sérialisé hors numéro de schéma. Les deltas CPU appariés donnent −1,129 ms [−8,686 à +5,586] sur Yes et −2,114 ms [−13,629 à +4,257] aux Forges. Les médianes de simulation restent dans la dispersion de leurs contrôles A/A et le banc ne révèle pas de ralentissement reproductible. L’import ajoute 0,302 s en médiane appariée sur cette session.

## Suite

La chirurgie reste à étendre avant le retour final, ainsi que l’anesthésie humaine simple déjà déposée et la fusion de piles. La présentation de l’arrivée aquatique doit raccorder les impulsions et les sons à des effets d’Elsewhere. La génération complète `SolidBioDatabase` reste ouverte. Les six listes installées de noms sont déjà lues, mais les biographies solides relient 616 histoires absentes du catalogue persistant actuel. Leur admission, avec effets et textes français, précède le tirage 0,25, les filtres `Offworld`, `Tribal` et de genre, `Name.UsedThisGame` et l’échantillon de vingt propositions. Relations, affections initiales et vêtements doivent ensuite être branchés dans l’ordre du générateur de départ.
