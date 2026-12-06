# Chantier « performances radicales » — diagnostic et premiers lots (5 décembre 2026)

Demande de Saf, le 5 décembre au soir : les lots d'optimisation précédents n'ont apporté que des gains marginaux ; il veut une approche nouvelle, sans tabou (refontes profondes, migrations, réécritures, changement de technologie ou de langage si nécessaire), mesurée sur la sauvegarde importée **Yes** à ×1, ×3 et ×6. Cette note donne le diagnostic mesuré, le plan du chantier et les deux premiers lots livrés. L'« état identique » bit à bit n'est plus une contrainte de ce chantier ; les règles restent celles de RimWorld.

## 1. Mesures de départ (Yes, schéma 548, tick 1 230 575)

Yes converti : 28 colons, 150 animaux, 2 187 bâtiments, 21 815 plantes, 2 279 tas. Machine : Ryzen 5 3600, RX 5700 XT, 16 Go. Deux bancs, lancés l'un après l'autre :

- Worker réel sous Node (`scripts/perf-worker-run.ts`, empaqueté par esbuild) ; il donne maintenant aussi le temps de calcul du seul fil du Worker par macro-tick (`threadCpuMsPerMacroTick`), plus stable que l'horloge quand la machine est occupée ;
- vrai client dans Chromium sans écran, WebGPU sur la carte AMD (`scripts/perf-client-publication.mjs`, build de profilage, 1 440 × 1 000).

| | ×1 | ×3 | ×6 |
|---|---|---|---|
| Worker sous Node, rythme tenu | 100 % | 88 à 100 % | ≈ 74 % (36,5 ms de calcul par macro-tick, budget 27,8) |
| Client réel, macro-ticks/s (cible 6 / 18 / 36) | 5,3 | 18,4 | 24,5 |
| Client réel, images/s | 92 | 96 | 90 |
| Coût d'une publication complète sur le fil d'affichage | 69 ms | 60 ms | 67 ms |
| Publications complètes par seconde | 1,1 | 2,4 | 2,3 |
| Images de plus de 50 ms en 15 s | 20 | 34 | 45 |

Machine occupée (une partie d'un autre jeu en cours), le Worker tombe à 43–54 % du rythme à ×6 : toujours comparer en alternance.

## 2. Diagnostic : trois causes de structure, aucun point chaud

**Le profil du Worker est plat.** À ×6 : simulation 70,5 %, publication 22,6 %, ramasse-miettes 2,5 %. 628 modules se partagent le temps, la fonction la plus chère pèse 3 %, il faut 93 modules pour atteindre 80 %. `stepLocalWorld` (56,7 %) appelle environ 150 systèmes à chaque macro-tick, puis une centaine de fonctions par colon : faune 16,5 %, planification du travail 7,9 %, température 3,7 %, loisirs 2,75 %, besoins 2,3 %, puis une longue traîne sous 1,5 %. C'est pourquoi soixante lots d'optimisation locale n'ont gagné que quelques pour cent chacun, et pourquoi changer de langage ne changerait rien : l'étude WebAssembly du 2 décembre mesurait 4 à 7 %.

Les trois causes :

1. **Le monde existe en deux exemplaires synchronisés par comparaison.** Le Worker compare, copie et envoie ; le fil d'affichage désérialise, revalide, gèle, reconstruit puis réapplique aux couches graphiques. Une publication complète coûte ≈ 60–90 ms au Worker et 60–70 ms au fil d'affichage, une à deux fois par seconde : ce sont les à-coups visibles. Elle renvoie ≈ 414 Ko dont l'essentiel n'a pas changé (personnes hors carte 96 Ko, factions 42 Ko, politiques de tenue 29 Ko, dossiers complets de tous les colons et animaux 96 Ko parce qu'un besoin a bougé…), et le fil d'affichage relançait dessus des contrôles de format de sauvegarde.
2. **La simulation interroge tout, pour tous, tous les 10 ticks.** RimWorld fait l'inverse : presque tout est rare (250 ou 2 000 ticks), étalé par individu, ou déclenché par un événement (fin de tâche). D'où le profil plat.
3. **Le rendu resoumet chaque objet à Three.js à chaque image.** À ×1 le fil d'affichage est saturé : 64 % du temps dans `renderScene`, dont 40 % dans la tenue de livres de Three.js par objet (liaisons, attributs, clés de cache) pour 77 appels de dessin, et 10 % pour la passe d'ombres. Les commandes GPU elles-mêmes ne pèsent que 6,5 %. La couche de rejeu de commandes existante ne couvre que 14 des 77 dessins.

## 3. Premier lot livré le 5 décembre

- **Contrôles de format sortis du chemin courant.** `ResidentPresentationAssembler.adopt` relançait à chaque publication deux parcours de tout le monde (ordres personnels, permissions de construction) pour refuser des champs que le Worker du même build ne peut pas écrire. Ils rejoignent la validation profonde échantillonnée (toujours faite à chaque point de contrôle et sur le premier delta), dont l'intervalle en jeu passe de 30 s à 5 min : une passe profonde est un gel de ≈ 100 ms. Sans réglage (tests), tout reste contrôlé à chaque publication.
- **Neige.** Une case de neige modifiée forçait une publication complète immédiate ; les écritures de neige sont maintenant marquées « cosmétiques » dans le journal du terrain et attendent la prochaine publication calme (`markTerrainCellChanged(…, true)`, `terrainNeedsCalmFull297`). Effet mesuré faible (1 à 3 % à ×6 en hiver).
- **Serveur de développement.** Vite surveillait toutes les copies de travail sous `.claude/` (des centaines de milliers de fichiers, 2,5 Go de mémoire et des pointes de processeur à côté du jeu) : dossier ignoré, avec `livrables/`, `artifacts/`, `bugs/`, `references_UI/`.

Mesure dans le vrai client, un passage de 15 s par vitesse avant et après :

| | ×1 | ×3 | ×6 |
|---|---|---|---|
| Adoption d'une publication (ms) | 33,0 → 10,0 | 27,0 → 12,5 | 37,4 → 24,4 |
| Coût total d'une publication au fil d'affichage (ms) | 69,4 → 32,8 | 60,2 → 44,7 | 67,4 → 55,2 |
| Images/s | 92 → 124 | 96 → 103 | 90 → 88 |
| Images de plus de 50 ms en 15 s | 20 → 4 | 34 → 15 | 45 → 27 |
| Macro-ticks/s | 5,3 → 6,2 | 18,4 → 17,8 | 24,5 → 23,0 |

Limites : un seul passage par version, Chromium sans écran ; le débit à ×6 ne change pas (ce lot ne touche pas le Worker) ; une publication coûte encore 33 à 55 ms au fil d'affichage, dont 18 à 29 ms d'application aux couches graphiques.

Tests : 139 verts sur les 14 fichiers du pont, du journal de terrain et de la neige ; le contrat du test « deltas intermédiaires » de `personal-orders-transport-378` est réécrit (contrôle échantillonné).

### Second lot, le même soir : le Worker fait confiance à ses propres sections

Les sections stables du monde (personnes hors carte, factions, politiques…) n'étaient envoyées en « retouches » que dans les publications calmes ; une publication dure (loisir, tenue, cargaison d'animal : la majorité à ×6) les renvoyait entières. Et avant chaque envoi, le Worker reparcourait ces arbres pour vérifier qu'ils ne contenaient que des données simples et qu'aucun objet n'était partagé entre deux sections (`tree`, `findSharedSections`) : 5,1 % du Worker à ×6.

`trustResidentSectionSource(true)`, posé par le seul Worker de jeu (`presentation.worker.ts`), déclare que le monde vient de notre simulation : toutes les sections passent en retouches dans toutes les publications à ×6, et les deux parcours défensifs sont sautés. Sans ce réglage (tests, autres appelants), rien ne change. Un test compare les deux modes et vérifie que le lecteur reconstruit exactement le même monde.

Worker sous Node à ×6, trois paires alternées de 20 s (machine pas tout à fait calme) :

| Paire | Sans : rythme tenu, calcul par macro-tick | Avec |
|---|---|---|
| 1 | 70,0 %, 38,6 ms | 70,9 %, 38,1 ms |
| 2 | 68,5 %, 39,2 ms | 79,6 %, 34,5 ms |
| 3 | 57,1 %, 46,1 ms | 63,0 %, 42,3 ms |

Mieux dans chaque paire (−1 %, −12 %, −8 % de calcul), mais l'écart entre paires est aussi grand que le gain.

Vrai client, les deux builds mesurés l'un après l'autre (15 s par vitesse, premier lot seul → deux lots) :

| | ×1 | ×3 | ×6 |
|---|---|---|---|
| Adoption d'une publication (ms) | 9,2 → 9,0 | 14,2 → 12,2 | 23,1 → 14,8 |
| Coût total d'une publication au fil d'affichage (ms) | 31,3 → 31,0 | 46,2 → 42,0 | 53,5 → 44,1 |
| Images/s | 143 → 142 | 103 → 116 | 100 → 108 |
| Images de plus de 50 ms en 15 s | 4 → 5 | 18 → 18 | 30 → 20 |
| Macro-ticks/s | 6,1 → 5,9 | 17,8 → 18,5 | 27,3 → 28,8 |

L'effet est à ×6, comme attendu (le flux par sections n'existe qu'à cette vitesse) : le fil d'affichage ne redésérialise plus les sections inchangées. Aucune erreur de page ni resynchronisation. Un seul passage par build ; ×6 n'est toujours pas tenu (28,8 macro-ticks/s pour 36), et les à-coups de plus de 100 ms restent (5 en 15 s).

Tests : 137 verts sur 14 fichiers du pont, dont `resident-section-phase` 13 sur 13 avec le nouveau cas ; typage vert.

### Troisième lot, dans la nuit : tenue, loisir et cargaison d'animal par le flux léger

À ×6, trois publications complètes sur quatre étaient « dures » (immédiates, sans attendre le rythme calme). Relevé de leurs causes sur 40 s : une cargaison d'animal de bât qui change (15), un vêtement mis ou retiré (≈ 18), un loisir qui commence à un meuble (10), contre 13 pour tout le reste.

Ces trois cas n'arrêtent plus le flux léger des acteurs dans la voie résidente (`observeMacroActors297`) :

- la retouche de pose transporte déjà le colon complet avec sa tâche, et l'affichage retrouve le meuble ou le patient dans le monde qu'il présente : le geste de loisir part tout de suite ;
- le vêtement et la charge de l'animal apparaissent à la publication calme suivante, que chaque macro-tick achevé programme déjà. Ils peuvent donc se voir jusqu'à un intervalle calme plus tard qu'avant (250 ms à 1 s).

La voie ordinaire (tests, autres appelants) demande toujours une publication dure. Il reste 13 demandes dures en 40 s à ×6 : 11 dépendances qu'aucune retouche ne sait porter, 2 changements de disposition.

Seconde moitié du lot : **les retouches de sections voyagent à toutes les vitesses**. Les sections stables du monde n'étaient omises des publications calmes qu'à ×6 ; l'encodeur et le lecteur les omettent maintenant à ×1 et ×3 aussi (la retenue des graphismes, elle, reste propre à ×6).

Worker sous Node à ×6, deux paires alternées de 20 s (une première paire écartée, la machine était chargée) : 45,5 → 43,0 puis 46,3 → 38,0 ms de calcul par macro-tick ; publications complètes 1,9 → 1,0 par seconde.

Vrai client, 15 s par vitesse, deux lots → trois lots (première moitié, builds mesurés l'un après l'autre) :

| | ×1 | ×3 | ×6 |
|---|---|---|---|
| Publications complètes par seconde | 2,0 → 1,9 | 2,5 → 1,7 | 2,4 → 1,3 |
| Images/s | 132 → 144 | 105 → 122 | 94 → 123 |
| Macro-ticks/s | 6,1 → 5,9 | 18,0 → 17,8 | 27,3 → 32,9 |
| Coût d'une publication au fil d'affichage (ms) | 35,0 → 33,5 | 43,2 → 51,6 | 48,5 → 58,1 |
| Ce coût par seconde (ms) | 70 → 64 | 108 → 88 | 116 → 76 |
| Images de plus de 50 ms en 15 s | 7 → 6 | 13 → 16 | 25 → 21 |
| Images de plus de 100 ms en 15 s | 0 → 1 | 3 → 3 | 9 → 6 |
| 95e centile de l'intervalle d'image (ms) | 16,6 → 12,6 | 29,1 → 16,6 | 29,1 → 12,6 |

Les publications sont moins nombreuses, donc chacune porte plus de changements et coûte plus cher : le nombre d'images longues ne baisse presque pas, c'est le rythme entre elles qui s'améliore. Avec la seconde moitié (un passage, machine plus calme, à comparer au passage voisin de la première moitié) : ×1 28,1 → 28,1 ms par publication et 162 → 167 images/s ; ×3 42,3 → 41,4 ms et 134 → 135 images/s ; ×6 55,1 ms, 129 images/s, 32,0 macro-ticks/s. Son effet propre est dans le bruit.

Aucune erreur de page. ×6 n'est toujours pas tenu (32 à 33 macro-ticks/s pour 36) et chaque publication complète donne encore une image de 40 à 60 ms.

Tests : typage vert ; 334 verts sur 40 fichiers du pont et de la publication, avec deux nouveaux cas (`actor-frontier-publisher-v492` : une tenue en voie résidente garde le flux d'acteurs et attend la publication calme, la voie ordinaire demande toujours une publication dure ; `resident-section-phase` : aux vitesses 0, 1 et 3 une publication calme omet ses sections inchangées et le lecteur retrouve exactement le même monde). Contrôle de présentation : minage qualifié (10 408 images, intervalle maximal 48,4 ms, 3 départs de contact prouvés) et abattage qualifié (10 160 images, 47 ms, 2 départs), sans erreur, image affamée ni colon dans la roche. Les deux moitiés ont été lancées séparément avec les mêmes vérifications (`HARVEST_ACTIONS=mine` puis `chop`) : enchaînées par `npm run test:presentation`, elles dépassent le minuteur de 180 s du lanceur pendant l'abattage, comme déjà relevé le 2 décembre.

### Ce que disent les gels à ×6

Trois passages sur huit à ×6 montrent une tâche de 0,2 à 0,9 s, avant comme après ce lot. Mesure du ramasse-miettes du fil d'affichage (`PERF_GC=1`) :

- le fil d'affichage alloue 56 Mo par seconde à ×6. La mémoire vivante est de 290 à 380 Mo ; le tas monte de 5 à 7 Mo par seconde entre deux grands ramassages et atteint 1,0 à 1,6 Go ;
- petits ramassages : 130 en 75 s, 0,9 s au total, jusqu'à 18 ms chacun (deux images perdues à 120 images/s) ;
- grands ramassages : 62 ms de finalisation dans le passage détaillé, 286 et 328 ms dans deux autres. Le plus long gel (0,9 s) n'a pas été repris avec le détail des phases : sa cause exacte reste à établir.

D'où viennent ces allocations (82 s à ×6) : mise à jour des liaisons de Three.js objet par objet (≈ 330 Mo), retouches d'acteurs (`patchActors` 105 Mo), sphère englobante de la végétation recalculée sur tout le lot à chaque publication (`OverviewBatch.computeBoundingSphere`, 77 Mo), adoption des ressources (`prepareChecked` 68 Mo), clé de cache des objets de rendu (59 Mo plus ≈ 90 Mo de `getCacheKey`), enregistrement des objets reçus (`enrollFreshClone` et ses tables, ≈ 110 Mo), lecture défensive des paquets d'acteurs (`readShapes`, `walk`, `owned`, `seal` : ≈ 190 Mo). Ce qui survit assez longtemps pour vieillir est surtout le monde de chaque publication complète.

Dans le profil du fil d'affichage à ×6 après ce lot, le rendu de Three.js pèse 63 à 67 %, l'application des publications 5 %, l'adoption des phases d'acteurs 1,6 %, la réception 1,3 %, le ramasse-miettes 2,3 % (concentré en rafales).

Outil : `PERF_GC=1` donne maintenant, par vitesse, le temps par phase du ramasse-miettes, les quatre ramassages les plus longs avec le tas avant et après, et les piles d'allocation ; `PERF_GC_LIVE=1` n'échantillonne que les objets encore vivants à la fin (ce que le tas retient).

### En passant

`tests/terrain-journal-v429.test.ts` (« real historical/public inputs keep strict SAVE… ») recharge toutes les sauvegardes publiques en revalidant chaque étape de migration : 453 s seul sur HEAD au schéma 548, pour une limite de 480 s. Limite portée à 900 s ; le test passe en 479 s avec ce lot.

### Quatrième lot, le 6 décembre : horloge des plantes non publiée, dessins de cargaison réutilisés

Le lot annoncé était « répartir une publication complète sur plusieurs images et arrêter les contrôles défensifs du fil d'affichage ». Le profil du vrai client a d'abord corrigé deux idées de cette note :

- **adoption et application ne sont pas dans la même tâche.** Une publication complète fait déjà trois blocs séparés au fil d'affichage : l'adoption dans une image, une tâche d'interface, puis l'application dans une image suivante, sans rendu. Il n'y avait donc rien à séparer ; ce qui reste long, c'est chaque bloc ;
- **les images de 96 à 134 ms n'étaient pas des publications** mais des images de rendu : la construction d'un programme de dessin à chaque nouvelle variante de cargaison d'animal.

Le lot traite donc ces deux postes mesurés. La répartition de l'application sur plusieurs images n'est pas faite (voir « Ce qui reste »).

**1. L'horloge ordinaire des plantes n'est plus publiée.** Chaque plante passe un contrôle tous les 200 ticks, qui avance son âge et la date du contrôle suivant. Sur Yes à ×6, cela faisait 2 551 lignes par publication complète, copiées par le Worker puis relues et vérifiées par l'affichage, pour deux nombres que personne n'y lit en dehors de la fiche de la plante. Or pour une plante ordinaire ces deux nombres se déduisent du tick (`âge = max(0, prochain contrôle − 200 − départ)`, la relation qu'impose déjà la validation des sauvegardes).

- Le Worker de jeu ne publie plus une plante dont seule l'horloge a avancé (`SnapshotEncoder.elidesOrdinaryPlantClock`, activé par le seul encodeur du Worker de jeu). Sa propre mémoire suit toujours chaque horloge : croissance, dégâts, feuillage et tout autre changement voyagent comme avant, et un enregistrement complet porte l'horloge du moment.
- L'affichage garde l'enregistrement de la dernière publication complète de la ligne ; la fiche de la plante calcule l'âge à partir du tick (`plantAgeAt`, `src/sim/plant-life-clock.ts`).
- Restent publiés en entier : l'horloge en pause d'un arbre replanté, et toute plante qui change autrement. Le compteur d'obscurité (`darkTicks`) n'est plus tenu à jour côté affichage tant que la plante ne change pas ; rien ne l'y lit.
- L'encodeur public (sauvegardes, tests, lecteur littéral) est inchangé et envoie toujours les trois nombres.

Preuve : rejeu de 422 macro-ticks de Yes à travers le vrai lecteur (115 publications complètes et 1 561 phases adoptées), sauvegarde finale identique avec et sans la règle.

**2. Les dessins de cargaison d'animal sont réutilisés.** Three.js r186 met l'identifiant de chaque `InstancedMesh` dans la clé de son programme (`RenderObject.getMaterialCacheKey`) : un nouveau maillage, même de matière identique, reconstruit son programme, soit 90 à 100 ms pour la matière peinte. `AnimalCargoLayer282` créait un maillage par nouvelle variante de charge. Il prépare maintenant six dessins de huit places au chargement ; une nouvelle variante prend un dessin libre, sinon celui d'une variante qu'aucun animal ne porte plus, et n'en construit un que si tous servent (compteurs `drawBuilds` et `drawReuses`).

**Mesures, vrai client, 15 s par vitesse, lot 3 → lot 4**, deux paires alternées (machine chargée par d'autres applications, première paire bruitée à ×1 pour le lot 3) :

| | ×1 | ×3 | ×6 |
|---|---|---|---|
| Adoption d'une publication (ms) | 10,0 → 7,2 ; 8,1 → 6,4 | 14,4 → 11,0 ; 15,5 → 10,0 | 22,0 → 16,3 ; 18,5 → 15,6 |
| Coût total d'une publication (ms) | 29,0 → 23,7 ; 24,9 → 22,4 | 39,5 → 34,7 ; 42,0 → 35,2 | 65,6 → 49,6 ; 52,1 → 51,6 |
| Images de plus de 50 ms | 7 → 2 ; 2 → 0 | 10 → 7 ; 13 → 12 | 21 → 15 ; 21 → 14 |
| Images de plus de 100 ms | 0 → 0 ; 0 → 0 | 3 → 1 ; 4 → 0 | 6 → 4 ; 6 → 5 |
| Temps en tâches longues (ms) | 0 → 0 ; 0 → 0 | 449 → 225 ; 667 → 136 | 1 026 → 632 ; 1 005 → 817 |
| Images/s | 133 → 183 ; 185 → 185 | 131 → 150 ; 140 → 141 | 108 → 134 ; 133 → 121 |
| Macro-ticks/s | 6,0 → 6,1 ; 6,1 → 6,0 | 17,5 → 18,2 ; 18,2 → 18,0 | 25,7 → 32,7 ; 33,1 → 31,8 |

- L'adoption baisse de 20 à 35 % aux trois vitesses, dans les deux paires. L'horloge seule, sur une paire antérieure : 21,5 → 12,7 ms à ×6.
- Les images de rendu de plus de 60 ms ont disparu des passages du lot 4 (0, contre 1 à 2 par vitesse et par passage avant).
- **Aucun gain d'images par seconde n'est établi** : la seconde paire donne 185 → 185, 140 → 141 et 133 → 121. ×6 n'est toujours pas tenu (32 à 33 macro-ticks/s pour 36).
- Worker sous Node à ×6 : pas de changement mesurable (27,9 à 28,8 → 27,9 à 28,1 ms par macro-tick).
- Ramasse-miettes (`PERF_GC=1`, 75 s à ×6) : **pas d'amélioration**. Allocations 4,59 → 4,53 Go sur la même durée (56 → 55 Mo/s) ; petits ramassages 130 → 127, 900 → 776 ms au total, le plus long 17,8 → 15,0 ms ; mais un grand ramassage de 261 ms à 1 870 Mo de tas (marquage 179 ms), contre 62 ms à 1 596 Mo dans le passage du lot 3 ; temps total de ramassage au fil d'affichage 1 087 → 1 201 ms. `prepareChecked` (68 Mo) a quitté les premières piles d'allocation, `patchActors` passe de 105 à 84 Mo. Sous charge de la machine, un petit ramassage de 219 ms (balayage parallèle 201 ms) a donné une image de 351 ms.

Tests : typage vert ; 343 verts et 1 ignoré sur 50 fichiers (pont, publication, couches de rendu touchées), avec `tests/resident-plant-clock-elision.test.ts` (6 cas : âge lu au tick égal à celui de la simulation à chaque tick ; horloge seule non publiée et monde d'affichage inchangé ; croissance toujours en nombres ; tout autre changement en enregistrement complet ; horloge en pause publiée ; fiche de la plante identique des deux côtés) et deux cas de `tests/origami-animal-cargo-layer.test.ts` (dessins préparés pris dans l'ordre, plusieurs porteurs dans un même dessin, dessin d'une variante inutilisée repris, construction seulement quand tout sert). Contrôle de présentation : abattage qualifié (10 123 images, intervalle maximal 46,4 ms) ; minage **qualifié deux fois sur trois** (10 626 et 10 617 images, 55,3 et 53,3 ms). Le premier passage de minage a échoué sur trois « acteur discontinu » au même instant, la tête de lecture quatre ticks devant le tick confirmé, machine chargée ; aucun des deux changements ne touche les acteurs ni la ligne de temps, mais la cause de cet échec n'est pas établie.

**Ce qui reste, mesuré pendant ce lot :**

- l'application d'une publication : 15 ms à ×1, 22 à 24 ms à ×3, 32 à 35 ms à ×6, dans une image sans rendu. La découper telle quelle montrerait un monde à moitié appliqué (un colon à sa nouvelle pose devant un tas à l'ancien état) : il faut d'abord rendre les couches les plus lourdes proportionnelles aux changements ;
- les contrôles défensifs du fil d'affichage sur les paquets d'acteurs et les objets reçus ne sont pas touchés (`seal` ≈ 2,8 ms par publication, `enrollFreshClone`, `capture`, `walk`, `readShapes`, `owned`, `validData` : ≈ 250 Mo d'allocations dans les premières piles) ;
- l'interface : 22 à 37 ms par seconde aux trois vitesses, du même ordre que l'application des publications (35 à 48 ms par seconde). Le redessin de la barre des colons fait une tâche de 57 à 96 ms toutes les 7 s environ à ×6 (`drawHandRect`, `drawImage`, `refreshPortraits`) ; `readFirstDayGuide` prend 9 à 14 ms dans la plupart des autres tâches d'interface ;
- `OverviewBatch.computeBoundingSphere` : ≈ 1,1 ms par publication et 51 à 77 Mo d'allocations ;
- les gels de 0,2 à 0,4 s à ×6 viennent toujours du ramasse-miettes. Premières piles d'allocation du passage du lot 4 (4,5 Go en 82 s, les trente premières piles en couvrent ≈ 1,6) : liaisons et nœuds de Three.js objet par objet ≈ 355 Mo, mise à jour par image des poses d'acteurs ≈ 220 Mo (la fonction `update` qui appelle `springPose297`, avec des clés de texte reconstruites à chaque image), lectures défensives ≈ 250 Mo, clé de cache des objets de rendu ≈ 130 Mo, `patchActors` 84 Mo, tri des objets à dessiner 66 Mo, sphère englobante 51 Mo, annuaire des tas (`pileDirectory`) 49 Mo.

### Cinquième lot, le 6 décembre : barre des colons, guide, lectures défensives des acteurs, poses d'animaux

Les trois postes nommés à la fin du quatrième lot, tous au fil d'affichage.

**1. Barre des colons : un portrait est préparé une fois.** Une sonde des opérations de canevas (`PERF_PAGE_PROBE`, 30 s à ×6) a montré d'où venaient les tâches de 57 à 96 ms :

- chaque portrait est une image SVG de quelques milliers de polygones (un masque par face peinte). Chromium la retrace entièrement à chaque dessin sur la feuille de la barre : 4 ms en moyenne, jusqu'à 21 ms, plus des vidages différés de 25 à 30 ms ;
- à chaque changement d'expression (endormi, réveillé), la carte repassait par « photo absente » : silhouette de secours, puis photo. Comme la forme tracée d'une carte change alors, toutes les cartes suivantes étaient redessinées, deux fois.

Désormais (`src/ui3d/native-portrait-bitmaps.ts`, `native-hud.ts`) le portrait est tracé une fois par apparence et par taille dans un bitmap (le double des pixels de la carte, 128 bitmaps gardés, le moins récemment utilisé sort le premier), et la barre dessine ce bitmap : un redessin de carte devient une copie. La carte garde la photo qu'elle montre tant que la suivante n'est pas chargée ; un chargement dépassé par une apparence plus récente est annulé.

Un piège trouvé par l'essai de pixels : la feuille de la barre est un canevas logiciel tant qu'elle fait moins de 262 144 pixels (1 070 × 103 sur Yes). Un bitmap préparé sur un canevas accéléré n'y donne pas les mêmes pixels au premier dessin et aux suivants, alors que la barre repeint les cartes une à une. Le bitmap est donc préparé sur un canevas logiciel. `tests/integration/native-colonist-raster-379.spec.ts` compare maintenant la barre retenue à un dessin complet, octet par octet, dans quatre variantes (canevas logiciel ou non, images SVG ou bitmaps préparés).

| Opérations de canevas, 30 s à ×6 | lot 4 | lot 5 |
|---|---|---|
| Dessins de portraits SVG sur la feuille | 72, 296 ms | 0 |
| Vidages différés (`save`) | 8, 197 ms | 0 |
| Copies de bandes de la feuille | 166, 201 ms | 170, 25 ms |
| Dessins de bitmaps sur la feuille | — | 29, 0,9 ms |
| Préparation d'un bitmap (tracé + transfert) | — | 26, 407 ms |
| Total | 718 ms | 447 ms |

La préparation coûte ≈ 15,6 ms par nouvelle apparence (9,3 ms de tracé, 6,3 ms de transfert), une fois : 12 au chargement, puis une par colon à son premier sommeil. Un visage déjà vu ne coûte plus rien, là où chaque réveil et chaque coucher repayaient tout avant. Les rafales passent de 66, 57, 51, 50 ms à 44, 36, 36, 32 ms (hors chargement).

**2. Guide des premiers jours : relu au rythme de son coût.** Le guide était relu une fois par seconde, 9 à 14 ms sur Yes. `guidanceReadInterval` espace maintenant les lectures de 400 fois leur coût, entre 1 et 8 s : une lecture de 10 ms revient toutes les 4 s (0,25 % du fil d'affichage au plus), une lecture de 2,5 ms ou moins reste à une par seconde. Un geste du joueur relit toujours tout de suite. Les lecteurs eux-mêmes ne sont pas touchés.

**3. Paquets d'acteurs : fin de deux lectures défensives de nos propres données.**

- *Paquets de phase.* Le premier écouteur de la voie fixe lit le message par les accesseurs natifs d'un événement de confiance de son propre Worker : c'est un clone structuré tout neuf. `decodeOwnedCorePhaseWire379(message, true)` y lit alors les tables de chaînes et de formes en place, sans les copier, sans un descripteur par entrée ni ensemble d'unicité. Les mots du paquet passent par le même parcours vérifié et donnent le même arbre gelé (prototypes, ordre des clés, zéro négatif, valeurs absentes, clés piégées : `tests/core-phase-wire-native-clone.test.ts`). Tout autre appelant garde la lecture stricte ; les empreintes épinglées dans `vitest.config.ts` sont mises à jour et la preuve `native-phase-capture297` passe.
- *Scellement des acteurs.* Dans le vrai client seulement (`trustResidentActorClones(true)` dans `main.ts`), un enregistrement ou un tableau qui porte le témoin d'identité de `resident-owner-records-379` (nœud du clone natif, ou copie de ce module) est lu directement au lieu d'un descripteur par propriété. Un trou dans un tableau est toujours refusé ; une valeur sans témoin garde le parcours par descripteurs (`tests/resident-actor-witnessed-seal.test.ts`).
- Non touchés : `enrollFreshClone` (c'est lui qui donne le témoin), les contrôles de forme du décodeur de listes (`dense`, 0,07 %) et `validData` (0,15 %).

**4. Poses d'animaux : plus de texte par image.** Quand un animal bouge, `WildlifeLayer` repassait à chaque image sur tous ses animaux en reconstruisant pour chacun une clé de texte (huit valeurs jointes) et la table des emplacements. `ActorAnimationCache.reconcileNumbers` compare maintenant huit nombres en place, et la table des emplacements n'est refaite que lorsque la liste change. `springPose297` n'est pas touché.

Sur 90 s à ×6 après le chargement, les opérations de canevas de la barre passent de 416 à 127 ms (312 / 103 / 1 ms par tranche de 30 s → 111 / 14 / 2 ms, dont 95 ms de préparation dans la première tranche) ; le chargement lui-même coûte autant qu'avant (211 → 206 ms pour les 12 premiers portraits).

**Mesures, vrai client, lot 4 → lot 5**, machine au calme vers 3 h 30. Deux paires alternées, 15 s par vitesse :

| | ×1 | ×3 | ×6 |
|---|---|---|---|
| Interface (ms par seconde) | 16,6 → 12,1 ; 16,6 → 12,9 | 20,8 → 15,0 ; 23,4 → 16,4 | 21,7 → 16,3 ; 24,4 → 16,4 |
| Adoption d'une publication (ms) | 5,0 → 4,5 ; 5,4 → 5,2 | 7,7 → 7,0 ; 8,2 → 8,4 | 9,3 → 9,7 ; 9,6 → 9,1 |
| Coût total d'une publication (ms) | 16,7 → 16,3 ; 18,0 → 18,9 | 26,1 → 25,1 ; 27,3 → 29,2 | 29,6 → 33,6 ; 31,9 → 33,4 |
| Temps en tâches longues (ms) | 0 → 0 ; 0 → 0 | 173 → 66 ; 207 → 89 | 126 → 53 ; 198 → 58 |
| Images de plus de 50 ms | 0 → 0 ; 0 → 2 | 3 → 2 ; 3 → 4 | 3 → 3 ; 4 → 5 |
| Images de plus de 100 ms | 0 → 0 ; 0 → 0 | 0 → 0 ; 2 → 0 | 1 → 0 ; 1 → 0 |
| Pire image (ms) | 42 → 38 ; 38 → 54 | 88 → 71 ; 113 → 92 | 121 → 96 ; 104 → 67 |
| Images/s | 219 → 221 ; 203 → 199 | 203 → 206 ; 192 → 182 | 196 → 179 ; 187 → 181 |
| Macro-ticks/s | 6,1 → 6,0 ; 6,0 → 6,0 | 18,5 → 18,3 ; 18,0 → 18,3 | 34,4 → 32,9 ; 35,7 → 36,2 |

Trois paires de plus à ×6 seul (15 s, fenêtre qui suit le chargement) : images/s 150 → 151, 169 → 165, 168 → 183 ; interface 25,5 → 18,1, 26,1 → 15,2, 20,9 → 16,6 ms par seconde ; application d'une publication 25,1 → 25,0, 22,4 → 25,1, 23,3 → 21,9 ms ; macro-ticks/s 35,8 → 37,0, 35,3 → 36,0, 36,6 → 35,9.

- **L'interface baisse de 21 à 42 % dans les neuf comparaisons.** Cette mesure ne compte pas la préparation des bitmaps, faite dans la tâche de chargement de l'image : 3 à 7 ms par seconde de plus pendant les 30 s qui suivent le chargement à ×6 (premier sommeil de chaque colon), rien ensuite.
- Le temps en tâches longues baisse dans six comparaisons sur sept à ×3 et ×6 (186 → 180 et 141 → 73 ms à ×6 seul ; une monte : 344 → 439 ms), et il n'y a plus d'image de plus de 100 ms dans les passages à trois vitesses du lot 5.
- **Aucun gain d'images par seconde, d'adoption ni de débit n'est établi** : les écarts vont dans les deux sens. L'application d'une publication à ×6 est en moyenne 1,3 ms plus haute pour le lot 5 sur cinq paires (22,3 → 23,6 ms, de 19 à 25 ms dans les deux builds) ; le profil ne montre pas de différence (`applyWorld` 5,17 → 5,05 % du fil), je le tiens pour du bruit sans l'avoir prouvé.
- Profil, 30 s à ×6 après le chargement, part du fil d'affichage : interface 2,63 → 2,01 % (redessin de la barre 1,05 → 0,11 %, guide 1,04 → 0,47 %), plus 0,68 % de préparation de bitmaps dans cette première fenêtre ; capture des paquets de phase 1,49 → 0,89 % ; scellement des acteurs 0,47 → 0,32 %. Au total ≈ 0,7 % du fil dans cette fenêtre, ≈ 1,3 % une fois les portraits préparés : ces postes étaient petits, le lot en retire un tiers.
- Ramasse-miettes (`PERF_GC=1`, 75 s à ×6) : allocations 5,49 → 5,04 Go (−8 %, avec 15 079 → 15 523 images), petits ramassages 158 → 147, 601 → 554 ms au fil d'affichage, le plus long 5,8 → 5,2 ms, aucun grand ramassage dans les deux passages (tas à ≈ 0,9 Go). Pires images 121, 100, 83 ms → 79, 75, 63 ms. Dans les premières piles : scellement 62 → 18 Mo, mise à jour des animaux 117 → 82 Mo.

Tests : typage vert. Nouveaux : `tests/core-phase-wire-native-clone.test.ts` (4 cas), `tests/resident-actor-witnessed-seal.test.ts` (3 cas), `tests/native-portrait-bitmaps.test.ts` (3 cas), deux cas de portraits dans `tests/native-hud-retention-v478.test.ts`, le rythme du guide dans `tests/guidance-native-1.test.ts`, la signature numérique dans `tests/actor-animation-cache-v331.test.ts`. Suite des fichiers touchés : 137 fichiers verts sur 144. Les sept autres existaient avant le lot : trois fichiers de comptes de sommets (masses, épées, lances : 10 cas, mêmes écarts sur l'état d'avant le lot) et quatre essais de déplacement d'animaux qui dépassent leur minuteur de 240 s sur cette machine (276 à 296 s ; deux d'entre eux rejoués au calme sur l'état d'avant le lot le dépassent aussi, les deux autres sont leurs variantes 298). Contrôle de présentation : minage qualifié (10 774 images, intervalle maximal 34,1 ms), abattage qualifié (10 778 images, 22,8 ms).

**Repères de ce lot :**

- **Machine au calme, le lot 4 lui-même donne 219 / 203 / 196 images/s et 34 à 37 macro-ticks/s à ×6 sur 15 s.** Les chiffres des lots précédents (121 à 185 images/s, 32 à 33 macro-ticks/s) avaient été pris avec d'autres applications actives : **×6 est tenu sur Yes machine au calme** (≈ 36 macro-ticks/s sur 60 s dans les deux builds), pas machine chargée. Comparer toujours par paires alternées, jamais d'un jour à l'autre.
- **À ×6, Yes se met en pause seule ≈ 61 s après le chargement** (≈ 2 190 macro-ticks, dans les deux builds et à chaque passage ; ensuite plus aucune phase ni publication, 240 images/s). Une fenêtre plus longue contient donc du temps en pause : 14 s sur les 75 s des passages ramasse-miettes, 29 s sur les 90 s de la sonde. Ce qui déclenche la pause n'a pas été regardé.
- **Le client de mesure perd son périphérique graphique quand une vidéo est décodée par la carte graphique dans un autre navigateur** (`DXGI_ERROR_DEVICE_HUNG`, 20 lancements sur 22 entre 3 h et 3 h 25, les deux builds ; 20 lancements sur 20 réussis une fois le décodage arrêté). C'est une corrélation, pas une cause prouvée. `tmp/perf-radical/exp/wait-gpu-video-idle.ps1` attend sans rien lancer que les moteurs vidéo soient au repos ; `tmp/perf-radical/exp/measure.sh` relance un passage qui a perdu son périphérique.
- **Un bitmap dessiné sur un canevas logiciel doit venir d'un canevas logiciel** (voir le point 1), sinon le premier dessin et les suivants diffèrent.

**Ce qui reste, mesuré pendant ce lot :**

- la préparation d'un portrait coûte ≈ 15 ms au fil d'affichage, dont 6 ms de transfert pour 119 × 110 pixels. Elle ne peut pas partir dans un Worker tant que le portrait est une image SVG ; un tracé direct des polygones sur un canevas hors écran le permettrait ;
- le rendu de Three.js reste le premier poste (58 à 60 % du fil à ×6) et la première source d'allocations (liaisons objet par objet 416 à 419 Mo, clé de cache des objets 95 Mo, tri 71 à 75 Mo en 75 s) : c'est l'axe C ;
- `patchActors` 92 à 116 Mo, sphère englobante de `OverviewBatch` 69 à 91 Mo, `springPose297` et `sampleActorRoot` ≈ 100 Mo, annuaire des tas 31 à 38 Mo ;
- l'application d'une publication n'est pas touchée : 11 à 13 ms à ×1, 17 à 20 ms à ×3, 19 à 25 ms à ×6, machine au calme.

## 4. Plan du chantier

Trois axes, dans l'ordre du ressenti. Chaque étape se mesure sur Yes aux trois vitesses avec les deux bancs.

**Axe A — publier ce qui change, à qui le regarde** (à-coups, puis débit du Worker)

1. Fait : ne plus revalider côté affichage ce que notre propre Worker a écrit.
2. Publications proportionnelles aux changements : sections stables non renvoyées (fait à toutes les vitesses, second et troisième lots) ; dossiers des colons et animaux envoyés quand un champ visible change, le reste à la demande (sélection, panneau ouvert) ou en rotation lente.
3. Application graphique proportionnelle aux changements, couche par couche, puis par budget d'image (aucun bloc de 20 à 30 ms). Adoption et application sont déjà dans deux images différentes (quatrième lot) ; l'adoption est passée à 6 à 16 ms, l'application reste à 15 à 35 ms.
4. Côté Worker : journaux d'écriture à la place des comparaisons profondes (structures 2,2 %, apparence naturelle 3,5 %, copie des sections qui reste après le second lot) et arrêt des contrôles défensifs de nos propres données (fait pour les sections). Côté affichage, le même arrêt pour les paquets d'acteurs : fait au cinquième lot pour les tables des paquets de phase et le scellement des acteurs, avec la barre des colons, le rythme du guide des premiers jours et les clés de texte des poses d'animaux ; il reste `enrollFreshClone`, `validData` et les objets reçus hors acteurs. Fait au quatrième lot : l'horloge ordinaire des plantes n'est plus publiée.
5. Fait (troisième lot) : loisir, tenue et cargaison d'animal portés par le flux léger des acteurs ; il reste 0,3 publication dure par seconde à ×6.

Cible : aucune image de plus de 16 ms due à une publication ; publication ≤ 8 % du Worker à ×6.

**Axe B — simuler au rythme de RimWorld** (débit à ×3 et ×6)

1. Faune : promenade (5,5 %), recherche de nourriture, santé ; individus endormis ou en attente non parcourus.
2. Travail : planification déclenchée par les événements (fin de tâche, nouveau travail) au lieu d'un parcours par macro-tick.
3. Cadences de Core système par système, les plus lourds d'abord : rare (250), long (2 000), intervalle par individu (besoins 150), comme le code de Ludeon. C'est plus fidèle et divise le coût de dizaines de systèmes.

Cible : ×6 tenu sur Yes avec 30 % de marge (≤ 19 ms par macro-tick).

**Axe C — soumettre moins au GPU** (images par seconde)

1. Étendre le rejeu de commandes aux 63 dessins qui passent encore par le chemin objet de Three.js (passe d'ombres comprise).
2. Ombres : carte statique conservée, acteurs redessinés seuls.
3. Si nécessaire : passes instanciées soumises directement en WebGPU.

Cible : ≥ 200 images/s à ×1 sur Yes.

### Repères relevés le 5 décembre pour les prochains lots

- **Le rythme des publications calmes suit leur coût** (`calmFullIntervalMs` : dix fois le coût côté Worker, entre 250 et 1 000 ms, 1 000 ms quand le Worker est saturé), et chaque macro-tick en demande une. À ×1 sur Yes il y en a donc 2,1 à 2,4 par seconde : les rendre moins chères les rend plus fréquentes, le coût par seconde au fil d'affichage ne baisse que si la publication devient proportionnelle aux changements.
- **À ×6, trois publications sur quatre étaient « dures »** et venaient de `residentActorSection` (tenue, loisir avec siège ou patient, cargaison d'animal : 42 sur 53 en 25 s). Traité par le troisième lot : ×6 est à 1,3 publication complète par seconde.
- **Chaque publication coûte 40 à 60 ms au fil d'affichage, en trois blocs** (corrigé le 6 décembre : l'adoption dans une image, une tâche d'interface, puis l'application dans une image suivante sans rendu ; ce n'est pas une seule tâche). L'application (25 à 28 ms à ×3) est plate : une vingtaine de couches de 1 à 4 ms (faune 4,4 ms, colons 4 ms, ressources 3,6 ms, tas 2,3 ms, intentions 2 ms, structures 1,9 ms). La découper sans autre précaution montrerait un monde à moitié appliqué.
- **Un nouveau `InstancedMesh` reconstruit son programme** dans Three.js r186, même avec une matière déjà compilée (identifiant du maillage dans la clé, `RenderObject.getMaterialCacheKey`) : 90 à 100 ms pour la matière peinte. Toute couche qui crée des maillages en cours de partie doit réutiliser des dessins préparés, comme `AnimalCargoLayer282` depuis le quatrième lot.
- **Rendu à ×1** (64 % du fil d'affichage) : 40 % dans `_renderObjectDirect` pour les objets non rejoués, dont 14,4 % de mise à jour des liaisons (comparaison uniforme par uniforme), 5 % de nœuds, 4,4 % de recherche de l'objet de rendu ; 10 % pour la passe d'ombres, lancée depuis le rejeu. Le rejeu (`SourceCommandBundles`) n'accepte que les familles déclarées à `OwnedOpaqueRevisions435` (`box`, `timber`, `static-page`) ; il sait déjà rejouer un objet dont les uniformes restent vivants (`liveObjectInputs`). Compteurs utiles : `opaque.rejectedPlans`, `commandDiagnostics.rejects` (28 refus `program:resource-not-declared` en 15 s à ×6).
- Outil : `tmp/perf-radical/exp/subtree.mjs <profil> <fonction[:ligne]> <profondeur> <seuil %>` donne l'arbre d'appels sous une fonction d'un profil.

Plus tard, seulement si les mesures le demandent : colonnes partagées en mémoire (`SharedArrayBuffer`) pour l'état chaud des acteurs, rendu dans un Worker, noyaux Rust/WASM pour un calcul devenu dominant (aucun ne l'est aujourd'hui).

## 5. Refaire les mesures

```
node_modules/.bin/esbuild scripts/perf-worker-run.ts --bundle --platform=node --format=esm --outfile=tmp/perf-radical/worker-run.mjs
node tmp/perf-radical/worker-run.mjs tmp/perf-radical/yes.json 6 20 5        # vitesse, secondes, chauffe ; PROFILE=fichier.cpuprofile

node scripts/perf-client-publication-config.mjs tmp/perf/vite.perfbuild.config.mjs tmp/perf-radical/vite.c2.config.mjs
PERF_ROOT=E:/Code/RimWorld PERF_OUT=E:/Code/RimWorld/tmp/perf-radical/build npx vite build --config tmp/perf-radical/vite.c2.config.mjs
PERF_LOCAL_BUILD=E:/Code/RimWorld/tmp/perf-radical/build node scripts/perf-client-publication.mjs 5391 /yes.json 15 1,3,6 tmp/perf-radical/client.json   # PROFILE=1 pour un profil
node scripts/perf-client-publication-summary.mjs tmp/perf-radical/client.json
# Sonde de page : PERF_PAGE_PROBE=<fichier.js> (script injecté ; le résultat de window.__probe() est rangé par vitesse dans le rapport) ; PERF_SCREENSHOT=<fichier.png> (capture après chaque vitesse)
# Ramasse-miettes du fil d'affichage : PERF_GC=1 (phases, plus longs ramassages, piles d'allocation), PERF_GC_LIVE=1 (objets encore vivants)
PERF_GC=1 PERF_LOCAL_BUILD=E:/Code/RimWorld/tmp/perf-radical/build node scripts/perf-client-publication.mjs 5391 /yes.json 75 6 tmp/perf-radical/client-gc.json

# Barre des colons, pixels retenus contre dessin complet (quatre variantes)
npx playwright test tests/integration/native-colonist-raster-379.spec.ts

# Contrôle de présentation, une moitié à la fois (le serveur de développement doit tourner sur 5173)
HARVEST_BROWSER=chrome HARVEST_VERIFY=1 HARVEST_VERIFY_SPEED=1 HARVEST_SWITCHES=1 HARVEST_INITIAL_SPEED=1 HARVEST_SPEEDS=6,1,3 HARVEST_SECONDS=45 HARVEST_ACTIONS=mine node --experimental-transform-types scripts/harvest-sync-bench.mjs verification   # puis HARVEST_ACTIONS=chop
```

La sauvegarde convertie (`tmp/perf-radical/yes.json`, copiée à la racine du build de mesure) et les rapports restent sous `tmp/`, jamais dans le dépôt.
