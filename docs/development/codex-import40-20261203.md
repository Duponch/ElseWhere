# Import 40 · couverture Core et activités de la première année

Le relevé confronte les définitions de l’installation Steam 1.6.4871 et les conditions du code local de Core aux catalogues, aux producteurs natifs, au chargement strict et à l’importeur d’Elsewhere. Les trois sauvegardes Steam servent à qualifier la conversion, tandis que le classement vise une colonie ordinaire pendant ses 60 premiers jours. La fréquence varie avec le biome, le conteur, la population et les choix du joueur. Les 10 ticks Core par tick local, TypeScript et le Worker de simulation restent les unités et le cadre du travail.

## Inventaire classé

Le dépouillement des entrées nommées directement sous `Defs` donne 738 `ThingDef`, 85 `PawnKindDef`, 195 `JobDef`, 57 `IncidentDef`, 23 `QuestScriptDef`, 281 `ThoughtDef`, 125 `HediffDef`, 80 `RecipeDef` et 43 `TraitDef`. Pour la recherche et le travail, le contrôle inclut aussi les entrées nommées imbriquées dans les opérations XML. Il retrouve 77 projets de recherche, 20 types de travail et 105 donneurs de travail dans les tables correspondantes du jeu. Ces nombres comptent des entrées de définition. Les travaux ci-dessous vérifient séparément les points d’entrée jouables et la reprise de leur état.

| Priorité première année | Famille et fréquence | Couverture et écart constaté | Preuve Core → Elsewhere |
| --- | --- | --- | --- |
| 1 | Travail courant et reprise de partie. Construction, soins, transport et extraction sont quotidiens | Les travaux usuels ont leur simulation. La reprise en cours reste limitée à une sélection de pilotes. `Mine`, `ConstructFinishFrame`, `Repair`, `HaulToContainer`, `TendPatient`, `Hunt`, `SocialRelax`, `Play_Billiards` et `Play_Poker` arrivent au cas de refus. Les métadonnées des 105 donneurs sont présentes. | `WorkGiverDefs`, `JobDefs`, `JobDriver_*` → `work-givers-rimworld.ts`, `import-active-jobs.ts`, `farming.ts`, `work-release.ts` |
| 1 | Agriculture et élevage. Une saison suffit pour que les écarts de culture ou de rendement changent les réserves | Nourriture, fibre, forêt, fleurs, fermentation, enclos, reproduction et produits d’élevage ont des parcours natifs. Le cacao et sa recherche existaient, mais son champ importé devenait un champ de pommes de terre. L’hémérocalle du pot existe, la culture décorative en pleine terre manque. `Cow` et `Sheep` sont convertis en yak et alpaga avec des différences d’alimentation, de reproduction et de production, notamment 14 laits par jour et 45 laines par 10 jours dans Core. | `Plants`, `Races_Animal_CowGroup.xml`, `Races_Animal_SheepGroup.xml` → `map-plants.ts`, `forestry-content-291.ts`, `map-pawns.ts`, `animal-species.ts` |
| 1 | Humeur et traits. Besoins lus tous les jours, dose seulement si une personne consomme | 43 définitions de traits représentées. Les besoins de nourriture, repos, confort, beauté, loisir, intérieur, extérieur et chimie, ainsi que des souvenirs sociaux, de santé et de deuil, ont des producteurs. Les pensées spécifiques `AteInsectMeatDirect` et `AteInsectMeatAsIngredient` restent sans équivalent, même si les ingrédients et plats existent. Les dix drogues ont des objets et effets natifs, avec tolérance, dépendance, sevrage et surdose lorsqu’ils existent. La satisfaction chimique était limitée aux premières substances raccordées. | `ThoughtDefs`, `TraitDefs`, `ThingDefs_Items/Drugs`, `Need_Chemical_Any` → `traits.ts`, `mood.ts`, `food-ingestion-thoughts.ts`, `chemical-desire-392.ts`, `core-drugs-395.ts`, `drug-intake-395.ts` |
| 2 | Menaces et incidents de carte. Cassandra donne autour de 8 à 9 créneaux de grosse menace et 12 à 13 événements divers la première année, avant les filtres locaux | Le calendrier natif et les raids humains ou mécaniques tournent. À 451, cinq grosses menaces avaient un ticket sans producteur. Meute et rage collective sont reprises dans ce lot. Infestation ordinaire, vaisseaux défoliant et psychique restent ouverts. Les trois pèsent 6,7 sur 17,4 dans la table brute, avant points, refire et conditions. Manquent aussi certaines stratégies de raid, l’arrivée amicale, la chute ordinaire de morceaux, l’infestation de forage et, côté divers, l’inconnu qui rejoint, la météorite, la migration animale et l’humain sauvage. | `Incidents_Map_Threats.xml`, `Incidents_Map_Misc.xml`, `Storytellers.xml`, `IncidentWorker_*` → `big-threats-328.ts`, `raids.ts`, `raid-spawn.ts`, `cassandra-misc.ts` |
| 2 | Livres, loisirs et commerce. Une bibliothèque ou un achat suffit, selon l’accès du biome et les stocks | Roman, manuel et schéma sont des objets transportés, vendus et lus physiquement. La lecture en chaise, la bibliothèque, l’achat orbital et la recherche guidée sont présents. Les plafonds des manuels, les gains des nouveaux exemplaires et l’expérience intellectuelle commune sont repris. La vitesse d’effet liée à la lumière et à la santé, la sélection de sujets de schéma, les effets de quête et certains réglages de lecture restent incomplets. | `Books`, `BookOutcomeDoerGainSkillExp`, `JobDriver_Reading` → `book-state-295.ts`, `reading-runtime-295.ts`, `bookcase-room-383.ts` |
| 2 | Santé, maladies et chirurgie. Soins ordinaires fréquents, implant ou pathologie spécifique selon la partie | Soins, infections, immunité, membres, implant bionique et archotech, greffe, restauration et Scaria sont jouables. L’ablation est limitée dans Elsewhere aux bras et jambes, avec couverture de cas plus étroite que `Recipe_RemoveBodyPart`. L’exérèse du carcinome, l’anesthésie et l’euthanasie hors exécution restent ouvertes. La maladie `OrganDecay` garde un poids dans la loterie sans producteur. | `Hediffs`, `Recipes_Surgery`, `Recipe_RemoveBodyPart`, `Recipe_ExciseCarcinoma` → `surgery-rules.ts`, `flu-incidents.ts`, `sickly-disease-361.ts` |
| 3 | Bâtiments, mobilier et énergie. Construction quotidienne, écarts surtout dans les choix de milieu et matériaux | Lits humains et animaux, rangements, ateliers, loisirs, éclairage, énergie, peinture et clôtures ont des objets et commandes natifs. Certaines matières de mobilier sont ramenées à l’acier. Le conduit étanche Core coûte dix aciers et autorise la pose sur l’eau, mais devient un conduit ordinaire à l’import. Le mobilier royal écarté par le périmètre des lots précédents reste converti en lit double. | `Buildings_Furniture.xml`, `Buildings_Power.xml` → `map-buildings.ts`, `building-materials.ts`, `furniture-stats.ts` |
| 3 | Armes, habits et objets courants. Usure et échanges réguliers, variantes rares suivant le métier et la technologie | Armes à feu, arcs et armes de mêlée individuelles, armures et textiles disposent de leurs familles de fabrication et de port. L’outillage en pierre et la plupart des lames sont natifs. Le couteau Core admet des matières métalliques, dont plusieurs deviennent la version plasteel ou un équivalent à l’import. L’armement et les habits de départ exacts restent un point distinct de la génération humaine. | `ThingDefs_Misc/Weapons`, `MeleeNeolithic.xml`, `GenRecipe` → `map-items.ts`, `production-recipes.ts`, `equipment-rules.ts`, `apparel-definitions.ts`, `picto-artwork.test.ts` |
| 3 | Recherche et quêtes. Quelques quêtes pendant l’année, dizaines de projets possibles | Les 77 noms de recherche Core ont une destination. Les sept racines de quêtes naturelles sont déclenchables. La reprise des personnes, sites, récompenses et conditions reste partielle dans les variantes hors témoins. Les entrées techniques XML ne valent pas 23 racines naturelles. | `ResearchProjectDefs`, `QuestScriptDef`, `QuestNode_*` → `map-colony.ts`, `natural-quests-446.ts`, `world-sites-runtime-263.ts`, `rescue-site-447.ts` |
| 4 | Récompenses et équipements exotiques. Occasionnels, souvent après une quête ou un achat rare | Lance psychique et cargaisons exotiques courantes sont branchées. Émanateur psychique, cellule vanométrique et réacteur chimique infini restent sans mécanique et sans reprise générale. | `Buildings_Special.xml` → `exotic-stock-cargo-450.ts`, `map-buildings.ts` |

## Reprises de ce lot

- Les deux grosses menaces animales s’exécutent à leur créneau. La rage collective choisit une espèce présente avec au moins trois animaux visibles, sauvages et disponibles. Elle ajuste le budget au-dessus de 250 points, mélange le troupeau et démarre la rage temporaire sur ses membres réels. Elle ne crée aucune scaria. Le délai de redéclenchement est d’un jour Core et le journal n’enregistre que les déclenchements réels.
- La meute choisit une espèce du biome, utilise les poids de combat et borne l’effectif à 2–100. Les nouvelles identités passent par l’arrivée au bord, la recherche de cellules de marche proches, la scaria et la rage permanente. Le départ individuel est daté à 60 000–119 999 ticks Core après l’arrivée. La rage et l’incapacité gardent priorité sur ce départ. La génération zoologique réutilise le constructeur actuel et ses refus cliniques. Une carte historique non géographique utilise sa navigation locale pour la dispersion. Les trois autres tickets de grosse menace gardent leur fonctionnement historique.
- Le schéma 452 admet les échéances des espèces éligibles et le dernier déclenchement de rage collective. La validation 451 refuse ces valeurs avant la migration par numéro seul. L’import lit `mindState/exitMapAfterTick` et `storyState/lastFireTicks` quand les données sont présentes. Ces reprises utilisent les lettres, l’inspection de santé et les modèles animaux existants. Elles n’ajoutent aucun objet, outil, bâtiment ou projet à illustrer.
- La prise réelle d’une drogue sociale donne 0,2 de satisfaction chimique. Une drogue dure donne 0,3. Une dose médicale, y compris luciférium et pénoxycyline, laisse ce besoin inchangé. Les ordres et les prises de politique utilisent les mêmes effets à l’ingestion.
- Chaque lecture réelle développe l’intellect de 0,1 XP par tick Core avant les facteurs d’apprentissage du lecteur. Un manuel arrête sa leçon au niveau 2, 5, 8, 10, 12, 14 ou 16 selon la qualité, tout en laissant se poursuivre l’XP intellectuelle commune. Les nouveaux livres prennent leurs gains de qualité dans les courbes Core. Les données inscrites dans les exemplaires sauvegardés ou importés restent intactes.
- Les zones Core de cacaoyer conservent leur plante et les recherches de sylviculture et de cacao conditionnent toujours le semis.
- Si un monde compatible en remplace un autre pendant l’admission de la scène, le dernier reprend la banque d’arbres déjà préparée. La course reproduite demandait deux préparations du même modèle. Les changements de clé de peinture, de besoin réel ou de banque gardent leur chemin de préparation séparé.

## Présentation native

Sonde native WebGPU sur une version empaquetée utilisable hors ligne, avec le son et la musique désactivés. Deux actions distinctes ont joué 45 secondes chacune, avec passages par ×6, ×1 et ×3. Le contrôle canonique des soumissions est positif dans les deux cas et n’a signalé aucune occupation de roche pleine. La limite du contrôle est restée à 180 secondes.

| Action | Images | Médiane / p95 / p99 | Départs avec contact prouvé | Sauts soumis encore comptés après classification |
| --- | ---: | --- | ---: | ---: |
| Minage | 10 073 | 4,2 / 7,2 / 11,0 ms | 3 | 8 |
| Abattage | 10 103 | 4,2 / 6,3 / 10,9 ms | 2 | 2 |

Les maxima de réponse soumise au changement de vitesse sont de 35,1 ms au minage et de 34,4 ms à l’abattage. Les 23 suppressions de roche et les 11 suppressions d’arbre ont été observées dans leurs phases respectives. Le délai de préparation du navigateur était de 41,224 s et 38,223 s, en dehors des 45 secondes de jeu par phase.

## Témoins Steam et régression

Chaque source a gardé son empreinte. Les deux relectures sont exactes pour chaque témoin. Les erreurs d’import, de contrat et de simulation après 600 ticks sont toutes à zéro. Les listes de pertes restent vides dans le contrat. Les causes terminales de décès que Core n’avait pas enregistrées dans Yes restent indéterminables.

La comparaison des imports Yes reprend une date de rage animale collective réellement présente sur la carte. Pour les deux versions importées séparément, ce champ du calendrier et le numéro de schéma sont les seules différences du monde sauvegardé.

| Témoin | Chargement dans la qualification | Ticks locaux | Publications adoptées | Sonde native après relecture |
| --- | ---: | ---: | ---: | --- |
| Yes | 12,533 s | 600 | 4 | Hors carte, 44 → 45 ans |
| Test | 14,263 s | 600 | 4 | Hors carte, 70 → 71 ans |
| GeneratedSave, mode développeur | 9,355 s | 600 | 4 | Sur carte, 29 → 30 ans |

Le même fichier convertit et se recharge exactement via le gestionnaire réel du Worker d’import normal sur la base 451 et sur le 452. Le contrat historique de 600 ticks a aussi été joué dans son mode développeur explicite, comme dans les lots précédents.

- Défaut produit reproduit sur 451. `fixed-tree-world-admission.test.ts` échouait sur la reprise du dernier monde compatible, avec deux préparations au lieu d’une et cinq autres cas réussis. Les six réussissent après le correctif.
- Changement d’oracle lié à la règle Core. `novel-physical-v482.test.ts` demandait au manuel orbital de faire progresser un lecteur déjà au-dessus du plafond. Le lecteur de la fixture est désormais un débutant et la preuve de progression reste exigée. Les tests séparés couvrent les sept plafonds et le maintien de l’expérience intellectuelle commune.
- Mise au point des nouvelles fixtures. La pénoxycyline passe par son emploi programmé, le colon sans trait omet le champ facultatif, le champ de cacao porte ses recherches achevées et le test de refus 451 conserve réellement la donnée future qu’il injecte. Les validateurs métier n’ont pas été assouplis pour ces tests.
- Le groupe des six fichiers consacré à l’import, aux deux menaces, au conteur et au renouvellement géographique donne 57 réussites et un cas ignoré. Les deux fichiers rejoués pour la lecture et les drogues donnent 28 réussites.
- Le contrôle final des types passe. Cinq fichiers ciblés passent ensuite, soit 53 tests, dont l’admission des arbres, les pictogrammes et la reprise RWS des échéances animales et de l’historique de rage.

## Coût face à la branche intégrée

La base A est `1aeda1d5` (schéma 451) et B est `7e92ff55` (schéma 452). Le banc de simulation utilise les deux moteurs empaquetés par esbuild sans `--keep-names`, dans le même processus Node. Les deux moteurs lisent le même état initial, chauffent chacun sur 120 ticks locaux, puis jouent douze paires de 50 ticks avec inversion de l’ordre à chaque paire. Le delta est la médiane des différences B − A. Les plages indiquent les valeurs extrêmes mesurées pendant que le lot de performance travaillait en parallèle.

| Sauvegarde, métrique | A, médiane [extrêmes] | B, médiane [extrêmes] | Delta apparié [extrêmes] | B plus rapide |
| --- | ---: | ---: | ---: | ---: |
| Yes, temps mural | 23,839 [16,225–40,011] ms | 25,948 [16,988–37,841] ms | +0,655 [−4,920 à +17,540] ms | 6/12 |
| Yes, CPU du fil | 23,740 [15,940–37,180] ms | 25,630 [16,860–35,640] ms | +0,800 [−3,760 à +15,640] ms | 6/12 |
| Les Forges, temps mural | 42,708 [33,514–49,265] ms | 41,091 [28,778–53,331] ms | −1,364 [−13,028 à +9,337] ms | 7/12 |
| Les Forges, CPU du fil | 42,180 [32,180–48,760] ms | 40,160 [29,060–53,120] ms | −1,240 [−13,440 à +9,660] ms | 7/12 |

Les deux empreintes finales coïncident bit à bit hors numéro de schéma après 720 ticks locaux, sur Yes et sur Les Forges. Sur Yes, B précède A dans cinq de ses six paires gagnantes. Cet effet d’ordre et les plages appariées limitent l’interprétation du premier delta.

Le contrôle suivant utilise deux copies indépendantes de la base et un candidat, avec les six ordres répétés quatre fois. Après 120 ticks d’échauffement et 24 séquences de 30 ticks sur chacun, les trois empreintes coïncident. Face à la moyenne des deux bases, l’écart médian du candidat sur Yes est de −0,529 ms en temps mural [−7,932 à +15,237] et de −0,750 ms en CPU du fil [−7,567 à +15,883]. Les deux copies de la base diffèrent en valeur absolue de 2,654 et 2,350 ms en médiane sur les mêmes métriques. Les séries donnent des deltas de signes opposés sur Yes et la dispersion dépasse ces deltas.

Trois paires à froid AB, BA, AB lisent et convertissent Yes dans des processus séparés, sans inclure l’écriture de l’export dans le chronomètre. A prend 12,905 s [11,970–14,275], B 12,249 s [11,076–12,591]. Le delta apparié est de −0,894 s [−2,026 à −0,313], avec trois paires favorables. Ces écarts incluent le bruit machine, comme le reste de la mesure de chargement.

Le Worker de simulation mesure aussi le front confirmé de Yes sur deux paires par vitesse, AB puis BA, avec cinq secondes d’échauffement et vingt secondes de mesure par passage.

| Vitesse | A, ticks locaux confirmés/s | B, ticks locaux confirmés/s | Deltas B − A par paire |
| --- | ---: | ---: | ---: |
| ×3 | 17,588 et 17,975 | 17,842 et 17,838 | +0,254 et −0,137 |
| ×6 | 24,471 et 22,660 | 22,632 et 25,017 | −1,839 et +2,357 |

À ×6 les publications comptaient 478 ticks pour le premier passage de chaque paire et 447 pour le second, indépendamment de la version. Le Worker confirme 62,87–69,49 % du débit visé à cette vitesse, contre 97,71–99,86 % à ×3.

## Suite du carnet

Les reprises des travaux actifs usuels, les bovins et ovins, l’hémérocalle de pleine terre, les pensées liées aux repas d’insectes et les opérations cliniques courantes restantes ont la priorité. Viennent ensuite les trois autres grosses menaces, les incidents divers et les variantes de siège, les effets de lecture et les variantes de matériaux détaillés dans le tableau. La génération des candidats de départ attend les noms des listes `Names` lues dans l’installation, les filtres `SolidBioDatabase`, les relations, les affections initiales et la tenue ou l’équipement.

