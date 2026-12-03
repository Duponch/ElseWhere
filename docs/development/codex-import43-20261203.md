# Import 43 · cadence des besoins et reprises de Core

Branche `codex-import43`, base `d4eaedf2` issue de main avec perf20 et perf21. Les règles viennent du Core installé 1.6.4871 rev590 et des classes citées ci-dessous. Le tick local d’Elsewhere conserve dix ticks Core. Les migrations valident la version enregistrée avant de changer son numéro.

## Régressions vérifiées sur la base

Les cinq échecs demandés se reproduisent sur la base. Les cinq fichiers passent ensemble après correction, avec 46 tests. La future matière physique reste refusée par le schéma historique.

| Échec | Cause et correction |
| --- | --- |
| Migration 402 | Le RWS préparé porte un pantalon `WoolSheep`. L’import avant le lot 41 l’adaptait en laine de muffalo et l’import actuel reprend la laine de mouton. Le cas 402 prépare l’ancienne adaptation et compare tout le contenu hors numéro. Les refus 402 et 453 de la matière future sont testés. |
| Catalogue des bonnets | Le bonnet en laine de mouton est légitime au schéma 454. Les listes et filtres historiques gardent leurs propres produits. |
| Facture mixte de fonte et destruction | La facture 433 doit être créée par le constructeur 433. Le constructeur courant confirme des filtres de vêtements apparus au schéma 454. Le compteur, les deux catégories et les exclusions Core restent contrôlés. |
| Meute enragée | Le faux schéma 451 portait des politiques alimentaires plus récentes. Le cas prépare la forme historique avant d’y ajouter l’échéance future de la meute, puis vérifie son refus propre. |
| Animal clinique en déplacement | L’évaluation anticipée vient de la réconciliation clinique depuis `40ac613d`. Le test observe ce lecteur et vérifie l’arête de déplacement entière. |

## Cadences de carte

- **Besoins, schéma 467.** Le propriétaire local calcule le franchissement haché de `Pawn_NeedsTracker` dans ses dix phases. Faim, repos, loisirs et tolérances avancent par 150 ticks Core, avec une seule évaluation des facteurs sur la valeur d’entrée. La récupération dans la couchette et le compteur d’épuisement suivent l’intervalle. Le sommeil applique sa vérification des autres tâches tous les 211 ticks Core comme `Toils_LayDown`. La passe locale engage ces effets à la clôture du bloc qui contient l’échéance. Les ordres forcés et les urgences gardent leurs interruptions. La reprise de décision au terme d’un travail libère sa réservation et rend la demande de repas à nouveau admissible. Le secours d’un animal dressé attend la fin de son déplacement de promenade, y compris entre deux arêtes.
- **Température, schéma 468.** Les échanges passifs s’exécutent à la phase physique 7 modulo 120 de `MapTemperatureTick`. L’état de simulation et la sauvegarde contiennent immédiatement le résultat. La publication ordinaire transmet la température via sa section existante, au même rythme que les chauffages, refroidisseurs, aérations et portes qui gardent leurs propres cadences de simulation. La topologie thermique locale, la moyenne des murs et le modèle des toits restent adaptés. Core échantillonne une partie des murs à chaque passage et distingue les toits épais.
- **Pourriture, schéma 469.** L’échéance Rare utilise l’identifiant physique modulo 250 de `TickList`. Le Worker lit la classe d’échéance courante via le journal des piles. Une pile arrivée à la limite analytique peut subsister seulement jusqu’à sa première échéance Rare, avec son ancre précédente. Sa disparition réconcilie ses réservations et sa propriété sans attendre le tick local suivant. La publication urgente reste réservée aux biens détenus et aux tâches ou préparatifs qui peuvent en dépendre. Une denrée au sol sans réservation est transmise dans la publication ordinaire. Le retrait du dernier ordre personnel efface sa file devenue vide, comme l’exige le schéma enregistré. Le retrait des produits explicitement détruits par les retombées est exécuté par leur propre écrivain. Les œufs fécondés gardent leur conduite Normal. L’exposition et les lecteurs d’admission conservent le modèle analytique local. Ils ne reproduisent pas encore l’échantillon de température et l’intégration de `CompRottable.CompTickRare`.

## Reprises médicales et personne sauvage

Le lecteur RWS reprend le transport opératoire humain à une dose pour l’anesthésie, l’euthanasie et le retrait simple. Le toil 7 garde le patient, la réservation, la dose portée et l’arête chargée vers le véritable chevet. La reprise reste avant le dépôt, l’anesthésie et le travail médical. Les préparations multi-doses, les dépôts intermédiaires, les reprises vétérinaires en préparation et les arêtes non prouvées restent déclarés. Le groupe de reprise humaine et d’opérations vétérinaires donne 29 réussites.

`Waist` est un emplacement utilitaire de couverture nulle. `Recipe_RemoveBodyPart` requiert une prothèse, un organe récupérable, un hediff défavorable visible ou un retrait forcé par la définition. Aucune recette ni aucun hediff Core ordinaire admis ne produit cet état sur `Waist`. Un `SurgicalCut` explicite de débogage à 99 999 y produirait une partie manquante, car la partie est destructible. Ce cas forcé reste hors du validateur ordinaire.

Le schéma 470 introduit la personne sauvage libre comme humain sans faction. L’apprivoisement réserve le vrai receveur et les rations du soigneur. La tentative parcourt les trois dialogues et deux repas, applique le seuil Animaux 7, le délai de 30 000 ticks Core et le risque de rage à l’échec. Le succès conserve l’identité et les biens. L’import reprend le genre, les biens, la désignation et l’horloge de tentative lisible. Les trajets natifs, la détention et les pilotes RWS en cours restent partiels. [Relevé de la personne sauvage](../research/wild-human-core-470.md)

## Lecture et conduit étanche

- **Lecture, schéma 471.** `ReadingSpeed` applique le niveau effectif en Intellect, la conscience, la vue plafonnée à 100 % et la lumière de la case lue au contact. La lumière vaut 80 % du facteur à zéro et 100 % à partir de 30 %. Le multiplicateur s’applique aux leçons et aux points de recherche issus du livre. Le plaisir du livre et l’expérience intellectuelle de base du pilote gardent leurs propres taux.
- **Conduit étanche, schéma 472.** `WaterproofConduit` hérite en Core d’un transmetteur traversable 1 × 1, de 35 ticks de travail et de 80 PV. Il coûte 10 aciers, dépend de l’électricité et exige le tag `WaterproofConduitable` du terrain ou de sa fondation. Les eaux peu profondes, le marais et la boue l’acceptent. Les sols secs, les ponts et l’eau profonde le refusent. Comme dans `ShortCircuitUtility`, le câble étanche transmet l’électricité sans entrer dans la liste des `PowerConduit` ordinaires du court-circuit. L’import accepte le vrai conduit sur un terrain admissible et conserve ses dégâts. L’outil, les pictogrammes livrés et le modèle dans le lot électrique existant distinguent le câble étanche.

## Qualification du schéma 472

Le typage, les cinq fichiers de régression (46 tests), les contrôles de besoins et de promenade (20 tests), le groupe opératoire (29 tests), les six contrôles de la personne sauvage, les deux de lecture et les 34 du conduit et de ses voisins passent. Le groupe de publication (34 tests) couvre la chaleur, les six cas de pourriture Rare et la preuve historique des phases du Worker avec les sources épinglées sur main. Les trois contrôles historiques de conservation passent aussi. Leur fixture conserve le schéma 466, antérieur à la reprise immédiate de l’arbre de décision et à la retraite Rare.

| Source | Import de qualification | Ticks locaux | Relectures | Publications adoptées | Anniversaire natif |
| --- | ---: | ---: | --- | ---: | --- |
| Yes | 12,315 s | 600 | Avant et après exactes | 4 | Hors carte, 44 à 45 ans |
| Test | 11,815 s | 600 | Avant et après exactes | 4 | Hors carte, 70 à 71 ans |
| GeneratedSave, mode développeur | 7,263 s | 600 | Avant et après exactes | 4 | Sur carte, 29 à 30 ans |

Les contrats donnent zéro erreur et les trois empreintes source sont intactes. Les temps de ce tableau incluent les conditions de la qualification et sont distincts du banc alterné.

Le contrôle de présentation dans Chrome/WebGPU a terminé les 45 secondes de la mine avant la limite globale de 180 secondes. Les 45 secondes de l’abattage ont ensuite passé séparément avec les mêmes assertions et la même séquence de vitesses ×1, ×6, ×1, ×3. La mine a produit 10 639 soumissions et l’abattage 10 352. Les deux rapports qualifient les 22 transitions par action, avec quatre sorties de contact prouvées et zéro occupation solide ou interruption des soumissions. Les effets et la musique étaient coupés.

## Diagnostic de la pause V196

Le diagnostic V196 cherchait `[data-speed="0"]`, un bouton de l’ancienne interface HTML. L’interface native détache les enfants HTML de la coquille en dehors de la vue, y compris le bouton et l’indicateur `#loading`. L’absence de cet indicateur avait donc fait passer l’attente de démarrage avant un blocage certain sur le bouton. Chrome confirme la pause sur le point cliquable calculé par l’interface native. Le rechargement attend le changement d’époque de présentation et compare la carte entière à la projection officielle de la sauvegarde.

La planche des sept espèces historiques utilise une sauvegarde temporaire validée par le vrai Worker. La version précédente injectait un clone directement dans le moteur de rendu, ce que la garde de propriété Full refuse. La scène publique d’origine est rechargée pour le parcours de transport. Les contrôles d’herbe lisent le marqueur actuel, 254 pour une case candidate à la teinte et 255 pour une case propre, ainsi que l’image après modification du répertoire de pigment partagé.

Le scénario complet passe sous Chrome/WebGPU. Après la prise du cadavre au tick 16 et son dépôt au tick 21, les deux sauvegardes du Worker passent la validation de campagne et leurs projections sont identiques aux cartes affichées. Le test vérifie 73 observations d’un cadavre unique, le passage par les deux mises en main, les sept géométries partagées et 156 pipelines, sans erreur WebGPU ni requête en échec.

## Coût mesuré

Le banc de simulation utilise les bundles esbuild sans `keep-names` sur la base `d4eaedf2` et le schéma 472. A et B tournent dans le même processus, après 75 ticks locaux d’échauffement par bras, puis huit paires alternées AB/BA de 55 ticks. Quatre paires A/A mesurent la dérive. Les deux états de chaque contrôle A/A ont la même empreinte. Les nouvelles cadences changent naturellement l’empreinte entre A et B. Le candidat à publications urgentes et le candidat qui les regroupe ont aussi été comparés sur 240 ticks avec les mêmes entrées.

| Sauvegarde | Base, médiane [min., max.] | Schéma 472, médiane [min., max.] | Écart B−A apparié, médiane [min., max.] | Contrôle A/A, médiane [min., max.] |
| --- | ---: | ---: | ---: | ---: |
| Yes | 27,47 [20,50 à 39,45] | 25,96 [20,39 à 32,25] | −3,41 [−8,26 à +5,51] | +1,19 [−3,65 à +2,59] |
| Les Forges | 31,74 [26,18 à 48,95] | 36,75 [26,85 à 40,02] | +1,48 [−13,11 à +11,74] | −5,19 [−6,89 à +8,10] |

Les mesures du tableau sont en ms par tick local. La médiane de l’écart apparié sur le temps CPU du fil vaut −3,26 ms sur Yes et +1,70 ms sur Les Forges. Le gain médian sur Yes se retrouve dans les deux séries de simulation seule. Sur Les Forges, le léger surcoût médian se retrouve également. Les écarts changent de signe au fil des paires et les contrôles révèlent une dérive sur la machine. La parité des Forges reste à confirmer. Les empreintes des deux versions de publication sont identiques sur les deux cartes après 240 ticks.

L’import RWS de Yes, lecture du fichier et conversion comprises, donne 12,79 s [12,26 à 12,89] sur la base et 12,49 s [12,40 à 12,51] au schéma 472. L’écart médian apparié est −0,40 s [−0,40 à +0,25] sur trois paires alternées, avec les deux bundles déjà chargés. La première série avait donné +0,11 s en médiane appariée.

Le Worker sur Yes a révélé un coût de publication que le banc de simulation seul ne mesure pas. À ×6, le premier candidat passe de 80,46 % à 70,66 % de la cadence cible et de 2,95 à 5,55 publications de sections par seconde. Le raccord de la température à la publication ordinaire a remonté la cadence à 81,56 % lors du passage suivant, où la base donnait 83,82 %. Les pertes de nourriture au sol sans réservation ont ensuite rejoint la même publication. L’expiration liée à une tâche et la disparition d’un bien détenu gardent leur barrière urgente.

| Yes, Worker réel | Base, % de la cible | Schéma 472, % de la cible | Écart apparié, points |
| --- | ---: | ---: | ---: |
| ×3 | 100,21 [99,97 à 100,44] | 99,81 [99,78 à 99,84] | −0,40 [−0,60 à −0,19] |
| ×6 | 81,04 [76,28 à 85,80] | 76,37 [72,23 à 80,51] | −4,67 [−5,29 à −4,05] |

Le banc Worker charge la même sauvegarde convertie, chauffe cinq secondes et mesure vingt secondes dans chaque bras de deux paires AB/BA par vitesse. Il compte le front physique confirmé. À ×6, le lot envoie encore de 3,9 à 4,3 publications de sections par seconde, contre 2,8 à 3,0 sur la base. Le recul apparaît dans les deux paires de la dernière série. L’exigence de débit à ×6 reste ouverte malgré le gain médian sur la simulation seule de Yes.

Un profil diagnostique supplémentaire de douze secondes par bras montre 3,09 à 3,73 demandes Full par seconde dans `observeMacroActors297` et 2,11 à 2,27 détections terrain par seconde. La preuve du front des acteurs est la première piste à isoler pour les surcroîts de publication. Avec l’instrumentation, la cadence de cette paire s’est inversée, de 59,39 % à 61,57 %. Ce profil ne permet pas d’attribuer l’écart de débit à un seul producteur.

## Familles à poursuivre

- `RaidFriendly` exige un allié déclaré et plus de 120 points de puissance chez les personnes et créatures qui constituent une menace active. Le choix de l’allié est pondéré par le goodwill augmenté de 120. La ligne `FactionInteraction` de `Storytellers.xml` donne quinze incidents par an, un espacement de 0,4 jour et un seuil de danger élevé. `LordJob_AssistColony` exige un propriétaire allié distinct, une chasse aux menaces de la faction, un repli et des sorties après le seuil strict de 25 000 ticks, en cas de température dangereuse ou lorsqu’un groupe doit creuser pour sortir. Les stratégies `ImmediateAttackSmart`, `ImmediateAttackSappers`, `ImmediateAttackBreaching`, `ImmediateAttackBreachingSmart`, `Siege` et l’arrivée `EmergeFromWater` demandent leurs conduites, leurs horloges et la reprise de leurs Lords.
- Pour les schémas de recherche, `ReadingOutcomeDoerGainResearch` tire une ou deux recherches éligibles, selon les prérequis, l’état d’achèvement et le repli Core lorsque la liste initiale est vide. Le bonus global à deux sujets vaut 1,25 avant partage. Le catalogue courant conserve sa sélection de trois sujets. Les 77 définitions de recherche Core installées ont leurs règles de génération, et l’ensemble Elsewhere doit encore relier cette éligibilité et le stock de livres à ses recherches actives.
- Les matières métalliques des meubles restent à reprendre. La base Core `SansComfortBedBase`, par exemple, accepte les catégories métallique, boisée et pierreuse. Dans `map-items.ts`, le plastacier, l’or, l’argent et l’uranium gardent leur identité pour les équipements et deviennent de l’acier pour la construction. Le raccord doit conserver la matière dans la commande, le chantier, le bâtiment et son import, appliquer ses facteurs de statistiques et de valeur, et respecter les catégories de chaque meuble.
