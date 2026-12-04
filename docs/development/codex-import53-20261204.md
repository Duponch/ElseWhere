# Import 53 · 4 décembre 2026

## Page des règles

L’euthanasie des colons et des personnes détenues a ajouté deux souvenirs dans le catalogue au schéma 458. Les onze lignes de la page étaient correctes. L’oracle compare maintenant la longueur exacte de la table à celle du catalogue, comme il le fait pour les autres familles documentées.

## Personnes et familles au départ · schéma 496

Sur les quatre scénarios, le brouillon alloue chaque personne avant le tirage de sa tête. Entre les compétences et la santé, il examine les personnes déjà disponibles, en distinguant les personnes actives, les personnes mortes et les naissances en cours. Les deux loteries échantillonnent chacune quarante couples type de lien/personne, puis calculent leur poids et la probabilité de ne rien créer. La fratrie peut faire naître une mère, puis un père, avec un genre, des âges et un patronyme imposés. Ces personnes ont leurs propres identifiants, faction et dossier clinique. Le registre conserve les vrais parents partagés. Au renouvellement, les liens du candidat écarté et les familles privées que Core nettoie sont retirés. Une naissance abandonnée ne publie ni personne ni lien. La sortie du brouillon transfère les proches au registre hors carte et les candidats choisis aux vrais propriétaires locaux.

L’âge biologique conserve le reliquat des ticks Core. Le passage clinique suit les cicatrices et pertes anciennes, les neuf affections d’anniversaire, les implants Poor/Simple, puis les addictions. Une tentative qui immobilise le candidat est refaite selon la règle de génération. Les proches NonPlayer peuvent conserver leur état incapacitant ou terminal. Le nom de la personne reste cohérent après un renommage, y compris pour un mononyme. Les fiches rejouent les styles et les affections à partir de la frontière réelle qui suit les relations.

La tenue du départ est produite dans le vrai flux et garde les identifiants de ses pièces. Les deux PawnKind joueurs limitent les matières respectivement au tissu synthétique et au tissu ordinaire. Le départ nu tire sa tenue puis la retire. Les drogues que le générateur fournit à un candidat dépendant restent dans son inventaire, selon l’ordre réel des addictions. La tenue, l’inventaire et les objets de réserve suivent des propriétaires distincts. La capsule transporte les objets personnels avec la personne. Le départ tribal remet les mêmes articles aux détenteurs sur la carte.

Les couples entre proches et les doubles liens de couple anciens que le validateur persistant ne représente pas restent dans le tirage et sont signalés lors de sa projection. La présentation du choix ne publie encore aucun graphe d’origine. Les noms de mariage, certains flux de création NonPlayer, la tenue des parents, le compteur de soins de naissance et la passe ultérieure des possessions déposées restent à compléter. Le flux de renouvellement reste privé au brouillon. Les règles ont été relues dans `StartingPawnUtility`, `PawnGenerator`, les travailleurs `PawnRelationWorker_*`, `AgeInjuryUtility`, `PawnApparelGenerator` et `PawnInventoryGenerator` de Core 1.6.4871.

## Filtres biométriques · schéma 497

Les factures d’armes retiennent indépendamment les catégories avec et sans verrou biométrique. Sur une facture mixte, le choix ne filtre que les armes. Le rayon, les types, la qualité et l’état gardent leurs propres contrôles. L’import conserve le compteur et la suspension d’origine et relit les deux refus spéciaux de `ThingFilter`. Le schéma 495 garde sa suspension historique à l’import. Les anciennes factures sans réglage admettent toujours les deux catégories.

## Renforts · schéma 498

Le `Villager` sélectionne sa tenue avant les rations et l’arme. Le tirage consulte les douze périodes climatiques lorsqu’une carte géographique les possède, en prenant celle en cours et la suivante. L’ensemble est préparé avant l’arrivée, avec les couches, pigments et essais de chaleur. La projection de l’usure utilise la proportion de points de vie tirée. Les maxima historiques du catalogue produisent encore certains écarts, dont 234 au lieu de 235 sur certaines parkas et 208 au lieu de 210 sur certaines vestes. Les cartes anciennes sans climat géographique emploient la tenue sans exigence saisonnière. Les tenues des autres PawnKind restent adaptées, dont celles du garde, du conseiller et du mercenaire. Les casques pare-balles en argent et en uranium restent à représenter, ainsi que les variantes métalliques du couteau pour le villageois et le pénitent.

Les nouveaux parcours utilisent les articles, couleurs et modèles existants du catalogue. Le kit du designer ne reçoit aucun nouvel asset.

## Témoins Steam au schéma 498

| Témoin | Ticks locaux | Recharge avant et après | Publications adoptées | Anniversaire natif | Lecture et conversion |
| --- | ---: | --- | ---: | --- | ---: |
| Yes | 600 | Identique | 4 | Hors carte | 22,92 s |
| Test | 600 | Identique | 4 | Hors carte | 18,78 s |
| GeneratedSave, test explicite | 600 | Identique | 4 | Sur la carte | 10,01 s |

Les trois anniversaires franchissent le seuil et se rechargent exactement. Les empreintes des trois sources restent intactes et toutes les assertions de qualification passent. Les durées de lecture et conversion proviennent du passage fonctionnel sous charge.

## Banc de simulation

La mesure recherchée oppose le parent `d18b9568d` à l’intégration `d8718c698` du lot 52, puis compare le lot 53 à sa base. Les exécutables esbuild sans `--keep-names` tournent dans le même processus, sur le même point de reprise public des Forges. Chaque bras s’échauffe sur 100 ticks locaux. Le banc prévoit deux blocs A/B et deux contrôles A/A, chacun avec dix paires de 42 ticks par bras, en inversant le premier bras entre les blocs. La reprise demande 2,85 Gio libres au chargement, puis 2 Gio pendant la paire. Le CPU doit être inactif à 67 % avant la paire et à 60 % pendant celle-ci. Une paire sous ces seuils doit être refaite à partir du même état.

L’examen du lot 52 place le brouillon des candidats dans le démarrage et le tirage des armes à l’admission des alliés. Les nouveaux calculs cliniques demandent une collecte active. Les vérifications biométriques se trouvent aussi dans les décisions d’équipement et de destruction d’armes. Cette lecture indique les points à isoler dans un banc exploitable. Elle ne permet pas d’attribuer l’écart mesuré par le lot 52.

La série reprise a chargé les deux bras du lot 52 et obtenu des états identiques après échauffement, hors numéro de schéma. Avec les bras en mémoire, la surveillance est descendue à 0,73 Gio libre et a observé au plus 17 % de CPU inactif aux vérifications avant paire de ce bloc. Les tentatives A/A et les autres A/B ont également échoué au contrôle d’entrée. Le banc n’a gardé aucune paire. Le surcoût antérieur des Forges reste indéterminé.

## Régression

Le typage passe. Les suites ciblées repassent avec 61 cas distincts sur neuf fichiers, en groupes à un seul worker. La qualification a révélé quatre défauts sur les nouveaux départs. Le transfert doit suspendre les affaires des réservistes, admettre les proches qui appartiennent réellement au registre, reporter les horloges cliniques à l’ouverture des capsules et préserver une copie du reçu présenté à l’utilisateur quand les véritables affaires changent de détenteur. Les tests de naissance, de tenue et des trois scénarios classiques couvrent ces frontières.

Une sonde sur une vraie carte a sauvegardé un groupe allié en transit, puis rejoué l’ouverture des capsules. Le villageois a gardé ses articles d’origine dans la capsule et après l’arrivée. La copie rechargée a produit exactement la même sauvegarde. Le test historique `assist-colony-482.test.ts`, qui joue aussi le combat et le retrait, a atteint son budget de 150 s sous charge.

Le rejeu de `care.test.ts` a confirmé un oracle périmé depuis `c7c9840d2`. Le patient dormait bien alors que la jauge restait à 50 dans les deux ticks de l’ancien test. Le test vérifie maintenant le sommeil clinique, la jauge inchangée avant l’intervalle personnel, puis le gain exact de 150 ticks dans le lit. Les deux fichiers historiques `care.test.ts` et `commercial-sales-save-v203.test.ts` totalisent dix cas verts. Six entrées vérifiées ont été retirées de `tmp/perf/known-failures.json`, qui en conserve 800.
