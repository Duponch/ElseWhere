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

### Sixième lot, le 6 décembre : application d'une publication, couche par couche

Le point 3 de l'axe A : ce que coûte, au fil d'affichage, l'application d'une publication complète (`SceneRenderCore.applyWorldWithinSurfaceReads`, dans une image sans rendu).

**Ce que les sondes ont montré.** Une sonde de page (`tmp/perf-radical/exp/apply-probe.js`) chronomètre la soixantaine d'étapes de l'application ; une autre compte ce qui change entre deux mondes appliqués ; une troisième (`furn-probe.js`) détaille chaque reconstruction du mobilier.

- Yes applique 46 à 50 publications en 15 s à ×1, 33 à ×3, 29 à 30 à ×6 machine au calme (36 à 37, 30 à 33, 23 à 24 machine chargée).
- Entre deux mondes appliqués, **les 28 dossiers de colons et les 150 dossiers d'animaux sont tous de nouveaux objets** (l'âge change à chaque tick) : on ne peut pas sauter un acteur parce que son dossier est le même. Ce qui change à l'image est bien plus rare : 33 animaux en mouvement à ×1, 107 à ×6.
- Les ressources changent peu : 4, 11 puis 23 lignes sur 21 800 ; les structures 36 à 40 sur 2 187 (carburant 17, fleurs 13, portes 3 à 6, courant 3 à 5) ; les tas 5 à 76 sur 2 282.
- **Le profil de l'application est plat** : la première fonction pèse 4,2 % de l'application, et la plupart des couches suivent déjà les changements (plantes par bloc, cultures par image préparée, mobilier par zone de 32 cases, portes). Il n'y a pas une couche à refaire, mais des parcours entiers répétés à chaque application, et deux reconstructions du mobilier plus larges que le changement.

**Quatre parcours retirés, résultat identique.**

1. *Icônes d'ordres.* Pour connaître la hauteur de l'arbre sous une marque d'abattage, la couche relisait les 21 800 ressources à chaque mise à jour, pendant l'application et hors d'elle. Pendant l'application, l'index des ressources de la scène répond case par case ; la couche garde ces réponses pour le même monde, et une marque posée sur une case jamais demandée relit les arbres une fois (`DesignationIconLayer.adoptTrees`, `SceneRenderCore.designationTreeAt`).
2. *Vue d'ensemble lointaine.* La sphère englobante de toutes les instances était recalculée à chaque plante modifiée, même vue cachée. Elle est calculée à sa première lecture (`OverviewBatch.deferBoundingSphere`) ; `computeBoundingSphere` reste immédiat pour les autres couches.
3. *Survol.* Six recherches dans toutes les structures (fer à cheval, télévision, éolienne, évent, climatiseur, lampe solaire) deviennent une liste des structures de ces six sortes, gardée pour le tableau gelé d'un monde publié (`hover-hint-structures.ts`).
4. *Colons.* Le lit, le siège et le meuble de loisir d'un colon étaient cherchés par un parcours des structures ; pour un tableau gelé, `structureById` répond par son index. Dans le profil du lot 5 ce parcours pesait 24 % de `PawnLayer.update`, dans l'application comme dans le flux léger des acteurs.

**Deux reconstructions du mobilier ramenées à leur changement.**

5. *Fleurs en pot.* Sur Yes, chaque reconstruction partielle du mobilier vient d'une fleur en pot qui change de stade de dessin : toutes les structures des zones voisines étaient produites à nouveau pour ne réécrire, à la fin, que les quatre tiges. Quand les seuls changements sont des plantes de pots, les pièces de ces pots sont produites seules et remplacent les anciennes une pour une (`FurniturePresentation.ownPartPatches`). Un pot qui gagne ou perd des pièces (plante semée ou retirée, fleurs d'un rosier mort), tout autre changement dans la même publication, le jeu de nouveaux modèles : le chemin par zones, comme avant.
6. *Le premier changement après une remise à zéro.* **La pire application des passages à ×3 (70 à 91 ms) était une reconstruction complète du mobilier, 2 187 structures et 7 294 pièces, pour une seule fleur.** La signature des structures tient un reçu de ce qui a changé depuis la dernière construction du mobilier ; toute relecture complète le refusait (`pendingOther`), y compris quand elle retrouvait chaque structure à sa place avec ses valeurs. Or un monde est appliqué une seconde fois « avec remise à zéro » après chaque chargement (`main.ts`) et à chaque retour de la page au premier plan (`visibilityChanged`) : la relecture ne trouvait rien, ne reconstruisait rien, mais laissait le refus levé, et le premier vrai changement suivant refaisait tout le lot au lieu de ses zones. Une relecture complète qui ne trouve ni valeur changée, ni structure déplacée, ajoutée ou retirée garde désormais le reçu (`ResidentStructureSignature379.read`) ; toute autre garde le refus, comme les changements d'axes de portes et de colis. Dans le vrai client, ce premier changement après le chargement (macro-tick 1 230 839 à 1 230 869 selon le passage) passe de 42 à 71 ms de reconstruction complète (huit passages, les deux builds) à 21,5 et 23,7 ms de réécriture par zones (deux passages).

Un colon ou un animal n'est toujours pas sauté quand rien de visible n'a changé pour lui : voir « Ce qui reste ».

**Vérification dans le vrai client.** Une sonde (`tmp/perf-radical/exp/verify-probe.js`) refait, après chaque mise à jour des icônes d'ordres et du mobilier, le calcul complet avec une seconde instance de la même classe et compare. Sur Yes, 15 s à chaque vitesse, machine au calme côté carte graphique : 125 mises à jour d'icônes (dont une marque d'abattage) et 6 du mobilier — le premier changement après le chargement, par zones, puis 5 par les pièces des pots à ×6 —, toutes identiques au calcul complet (6 390 pièces de mobilier), sans erreur.

**Mesures, vrai client, lot 5 → lot 6 (points 1 à 5).** Paires alternées, 15 s par vitesse, **machine chargée** (une autre application active : 115 à 180 images/s au lieu des 196 à 219 de la nuit, donc des durées plus longues que celles du cinquième lot dans les deux builds). Deux paires aux trois vitesses :

| | ×1 | ×3 | ×6 |
|---|---|---|---|
| Application d'une publication, moyenne (ms) | 15,2 → 13,8 ; 15,4 → 14,2 | 23,0 → 17,3 ; 24,0 → 20,8 | 30,4 → 25,4 ; 30,6 → 26,3 |
| Application, médiane (ms) | 14,8 → 12,5 ; 14,9 → 14,0 | 19,9 → 15,2 ; 21,6 → 17,5 | 28,6 → 24,2 ; 30,2 → 23,4 |
| Application par seconde (ms) | 37,4 → 33,2 ; 36,9 → 35,1 | 45,9 → 37,9 ; 47,9 → 44,2 | 46,5 → 38,8 ; 48,9 → 40,3 |
| Applications de plus de 25 ms | 1 → 2 ; 0 → 0 | 5 → 2 ; 8 → 5 | 15 → 11 ; 14 → 11 |
| Coût total d'une publication (ms) | 23,1 → 21,9 ; 23,0 → 21,6 | 34,8 → 26,8 ; 35,1 → 31,9 | 43,2 → 39,1 ; 44,9 → 39,1 |
| Images de plus de 33 ms | 5 → 7 ; 8 → 9 | 22 → 13 ; 20 → 16 | 24 → 22 ; 24 → 24 |
| Image au 99ᵉ centile (ms) | 24,9 → 20,9 ; 25,0 → 20,9 | 33,5 → 25,0 ; 33,3 → 29,2 | 37,4 → 33,4 ; 37,4 → 37,5 |
| Images/s | 171 → 175 ; 168 → 182 | 144 → 176 ; 150 → 162 | 149 → 150 ; 151 → 151 |
| Macro-ticks publiés par seconde | 6,0 → 6,0 ; 6,0 → 6,0 | 18,0 → 18,1 ; 17,9 → 18,0 | 34,9 → 35,6 ; 36,2 → 34,1 |

Trois paires de plus à ×6 seul : application 36,7 → 33,8, 33,7 → 30,4, 38,9 → 34,9 ms (médiane 31,7 → 29,4, 31,2 → 28,2, 36,1 → 29,8) ; images de plus de 33 ms 38 → 26, 34 → 28, 40 → 39 ; images/s 127 → 127, 145 → 150, 116 → 123 ; macro-ticks publiés 31,4 → 31,1, 33,6 → 34,3, 27,8 → 28,9 par seconde.

- **L'application d'une publication baisse dans les neuf comparaisons** : −8 à −9 % à ×1, −13 à −25 % à ×3, −8 à −16 % à ×6.
- Les images par seconde montent à ×1 et ×3 dans les quatre comparaisons (+2 à +22 %) ; à ×6 elles ne bougent pas dans trois paires sur cinq. Je ne tiens pas ce gain pour établi sur une machine aussi bruitée.
- **Le débit de simulation ne change pas** (32,8 macro-ticks publiés par seconde en moyenne sur les cinq paires à ×6, dans les deux builds). Le résumé du banc affiche le tick du dernier monde appliqué, qui avance par publication complète : sur 15 s il s'écarte de ±4 % du débit réel du Worker. Pour le débit, lire `publishedCoreTicks` dans le rapport.
- **La cible de l'axe A n'est pas atteinte** : une application reste au-dessus de 16 ms dans presque toutes les publications à ×3 et ×6.
- Ces paires sont à refaire machine au calme (les 11–13 / 17–20 / 19–25 ms du cinquième lot ne se comparent pas aux chiffres ci-dessus). Deux passages sur seize ont dû être relancés : une vidéo était de nouveau décodée par la carte graphique ; les mesures ont attendu.

**Lot 5 → lot 6 complet (points 1 à 6).** Deux paires alternées de plus, 15 s par vitesse, machine encore chargée (131 à 180 images/s) :

| | ×1 | ×3 | ×6 |
|---|---|---|---|
| Application d'une publication, moyenne (ms) | 16,1 → 15,6 ; 16,7 → 15,9 | 24,1 → 20,1 ; 25,4 → 20,7 | 32,8 → 26,4 ; 30,8 → 28,0 |
| Pire application (ms) | 28,2 → 22,7 ; 29,3 → 31,7 | 89,9 → 48,4 ; 91,3 → 46,1 | 70,3 → 41,5 ; 68,7 → 50,1 |
| Application par seconde (ms) | 38,5 → 35,2 ; 40,0 → 38,1 | 48,2 → 41,4 ; 49,0 → 40,0 | 41,5 → 36,8 ; 43,0 → 39,1 |
| Pire image (ms) | 54,2 → 54,1 ; 54,1 → 66,7 | 137,4 → 83,2 ; 200,1 → 75,1 | 108,4 → 79,1 ; 87,6 → 75,0 |
| Images de plus de 100 ms | 0 → 0 ; 0 → 0 | 1 → 0 ; 3 → 0 | 1 → 0 ; 0 → 0 |
| Images de plus de 33 ms | 14 → 6 ; 11 → 10 | 30 → 23 ; 33 → 29 | 29 → 32 ; 33 → 30 |
| Images/s | 180 → 163 ; 164 → 162 | 155 → 145 ; 131 → 141 | 136 → 141 ; 133 → 137 |
| Macro-ticks publiés par seconde | 6,0 → 6,0 ; 6,1 → 6,0 | 17,9 → 18,0 ; 17,9 → 17,9 | 32,6 → 34,9 ; 31,0 → 33,7 |

- Avec les neuf comparaisons du tableau précédent, **l'application baisse dans quinze comparaisons sur quinze** : −3 à −9 % à ×1, −13 à −25 % à ×3, −8 à −20 % à ×6.
- **La pire application à ×3 passe de 90 à 47 ms** (le premier changement du mobilier après le chargement) et celle de ×6 de 70 à 41–50 ms (les fleurs en pot) ; il n'y a plus d'image de plus de 100 ms dans ces deux passages du lot 6, contre cinq dans ceux du lot 5.
- **Toujours aucun gain d'images par seconde établi** (elles baissent dans une paire à ×1 et une à ×3), ni de débit : les 2 à 3 macro-ticks/s de plus à ×6 dans ces deux paires ne se retrouvent pas dans les cinq précédentes.

**Reconstruction partielle du mobilier (point 5), sonde `furn-probe.js`.** Trois paires alternées de 30 s à ×6, la même sonde sur les deux builds, les mêmes changements de stade aux mêmes ticks (4 à 6 par passage) : 9,9 à 35,6 ms par zones (13 reconstructions, médiane 16,9, moyenne 19,5) contre 6,2 à 16,9 ms par les pièces des pots (14 reconstructions, médiane 7,8, moyenne 9,8). Ce qui reste dans une reconstruction par les pièces : relevé des valeurs des 2 187 structures 1,2 à 2,7 ms, production des pots 0,4 à 0,7 ms (2 ms la première fois), écriture dans le lot 2 à 4 ms dont 1,7 à 3,4 ms pour la sphère englobante, repliée sur les 7 294 pièces à chaque écriture, plages de dessin 0,5 à 2,3 ms ; et hors du mobilier, dans la même étape, la mise à jour des murs 1 à 6 ms. Un premier passage de la sonde, plus bruité (une écriture à 13 ms), m'avait fait croire à tort que ce chemin ne gagnait rien.

Tests : typage vert. Nouveaux : `tests/furniture-own-parts.test.ts` (5 cas : pièces du pot seules, repli quand le nombre de pièces change, changement mêlé à un autre, écriture refusée, ce qui compte comme changement de plante), `tests/resident-structure-signature-unmoved.test.ts` (3 cas, sur de vraies publications résidentes : reçu gardé par une relecture sans changement, refusé par une valeur changée, un échange, un ajout, un retrait, des axes ou des colis changés ; le changement qui suit une remise à zéro réécrit ses zones), `tests/designation-tree-lookup.test.ts` (3 cas : index pendant l'application, réponses gardées ensuite, monde suivant), `tests/overview-deferred-sphere.test.ts` (2 cas), `tests/hover-hint-structures.test.ts` (2 cas), `tests/pawn-layer-frozen-structures.test.ts` (1 cas). Suite des couches touchées et de la signature des structures : 151 fichiers verts sur 156 (939 cas, 926 verts). Les cinq autres échouent de la même façon sur l'état d'avant le lot : comptes de sommets des masses, épées et lances (10 cas, déjà notés au cinquième lot), des armures de forge et de la ceinture utilitaire (3 cas, rejoués sur l'état d'avant le lot). Sept de ces fichiers ont dépassé leur minuteur dans le passage groupé, lancé pendant qu'une vidéo et un passage du banc occupaient la machine (30 min au lieu de 14) ; rejoués seuls, ils passent (39 cas). Contrôle de présentation, avant le point 6 qui ne touche ni les acteurs ni l'horloge : minage qualifié (9 937 images, intervalle maximal 60,7 ms), abattage qualifié (8 192 images, 85,9 ms), machine chargée.

**Ce qui reste, mesuré pendant ce lot** (ms par application à ×1 / ×3 / ×6, sonde de nuit, avant les points 5 et 6) :

- plantes et rochers 0,6 / 1,3 / 3,0 : le coût suit les blocs réellement modifiés (≈ 115 µs par plante changée) ;
- faune 2,0 / 2,5 / 2,1 et colons 1,7 / 1,8 / 1,7 : tous les acteurs sont recalculés à chaque monde, 8 µs par animal et 60 µs par colon. Sauter un acteur demande une clé de tout ce que sa pose lit (position, santé, hauteur des surfaces, cibles du regard), dans des couches qui portent aussi le rejeu et les ressorts de pose : non tenté pour ≈ 1 ms. Le chemin par image de la faune pèse huit fois plus (3,9 % du fil d'affichage à ×6 contre 0,5 % dans l'application) : c'est là qu'est le gain ;
- réconciliation du compilateur statique 0,5 / 0,8 / 1,2 : tous les blocs sont reparcourus dès qu'un bloc de plantes change, donc à chaque application ;
- cultures ≈ 1,0, tas 0,4 / 0,9 / 0,9, saleté 0,3 / 0,5 / 0,5, portes 0,3 / 0,4 / 0,4 ;
- parcours fixes de toutes les structures : feux 0,27 (les 17 structures à carburant changent à chaque publication), tourelles 0,35, éoliennes 0,2 ; liaison du brouillard à la scène 0,26 ;
- dans une reconstruction partielle du mobilier : la sphère englobante du lot (1,7 à 3,4 ms ; `BoxMesh` sait reprendre le repli au premier emplacement écrit, mais seulement pour les tas) et la mise à jour des murs (1 à 6 ms) qui l'accompagne ;
- le chemin historique de la signature (`ConfirmedStructurePresentationSignature.read`, hors du vrai client) vide encore tout son relevé à une remise à zéro ;
- le nombre de publications complètes reste le premier levier : 2,4 par seconde à ×1, 2,1 à ×3, 1,5 à ×6 dans ces passages, chacune coûtant une adoption (6 à 13 ms) et une application.

### Septième lot, le 6 décembre : les images autour d'une publication

La suite du point 3 de l'axe A, prise par l'autre bout : non plus ce que coûte l'application, mais ce que le joueur voit pendant qu'elle a lieu. La question posée était de répartir l'application sur plusieurs images sans jamais montrer un monde à moitié appliqué.

**La bonne mesure.** Le compteur d'images du banc compte les rappels d'animation, pas les images dessinées : une image « retenue » (rappel sans rendu) lui échappe. Le relevé de ce lot est l'intervalle entre deux images réellement dessinées, et pour chaque application le « trou d'image » : le temps entre la dernière image d'avant et la première image du monde appliqué. `tmp/perf-radical/exp/imagegaps.cjs` le calcule depuis un rapport ordinaire du banc (sans sonde, donc aussi sur les rapports des lots précédents) ; `image-probe.js` le mesure dans la page et suit la préparation des surfaces.

**Ce que les sondes ont montré** (build du lot 6).

- Une publication complète fait trois images longues de suite : celle de l'adoption, celle de l'application (20 à 33 ms d'application), puis un premier rendu 2 à 3 fois plus cher que d'habitude (9,4 / 11,2 / 14,2 ms à ×1 / ×3 / ×6 contre 4,9 / 4,9 / 5,1 ms).
- **L'image de l'application était le plus souvent sautée.** Dès qu'un bloc de végétation est rebâti, qu'un atlas d'acteur ou une variante de tas change, le propriétaire redemande une préparation des surfaces partagées ; la boucle d'image s'arrête alors avant le rendu (`deferDirtySharedSurfaces`) et la préparation part en micro-tâche. Mesuré : 8 applications sur 48 à ×1, 21 sur 41 à ×3, 21 sur 29 à ×6 (et 5 à 6 sur 34, 18 à 20 sur 33, 16 à 17 sur 19 dans les paires ci-dessous). Or cette préparation n'a aucun travail graphique à faire dans le style par défaut : **toutes** se terminent dans la tâche même de l'image, en 1,2 à 1,9 ms en médiane. L'image était perdue pour rien : à ×6 l'écran gardait la même image pendant l'image de l'application (38 à 54 ms) puis pendant la suivante (29 à 33 ms, dont 16 à 20 ms de rendu).
- Effet de bord trouvé en lisant : une image retenue annonçait au jeu « pas de vue » (`setActualView301(null)`), et la vue suivante n'était renvoyée qu'après 100 ms (limite d'envoi). Le seul lecteur de cette vue est le rythme d'affichage du travail du mur en bois (`rateForPawn301`) : pendant ≈ 100 ms après une application retenue, le bâtisseur visible suivait le rythme « hors champ ».
- **Le premier rendu après une application renvoyait 2,1 / 2,4 / 5,1 Mo de tampons à la carte graphique** (55 à 77 Ko pour un rendu ordinaire). Quatre causes, toutes dans les envois par plage (Three.js n'envoie qu'une plage par appel, nos couches n'en gardaient qu'une par tampon) :
  - dans une page compilée de végétation, deux retouches éloignées (la croissance de deux arbres) étaient fusionnées en une seule plage couvrant tout l'intervalle (1,4 à 1,8 Mo de positions par application à ×6 pour ≈ 0,2 Mo changé) ;
  - la table d'indices de la page repartait en entier à chaque source ajoutée ou retirée (1 Mo) ;
  - les touffes envoyaient tout ce qui sépare la première de la dernière touffe modifiée (0,8 Mo), en effaçant au passage les plages pas encore envoyées ;
  - **une page neuve ou agrandie repartait une seconde fois en entier** : ses tampons sont envoyés entiers à leur création sur la carte graphique, mais les plages de leur remplissage restaient en attente et partaient avec la retouche suivante, ≈ 19 Mo en un seul rendu par page de végétation (quatre pages sur Yes, dans la première minute après un chargement, puis à chaque agrandissement). C'est ce qui faisait l'essentiel des « autres attributs » des relevés (2,5 Mo par application en moyenne à ×6).

**Les deux coupes.**

1. **L'image retenue est dessinée dans sa propre tâche** (`SceneRenderCore.frame` scindée en `frame` → `presentFrame` → `drawFrame`, `resumeHeldFrame`). Quand la préparation lancée par une image se termine avant l'image suivante, l'image interrompue reprend là où elle s'était arrêtée (présentation complète si l'arrêt venait de l'application, dessin seul s'il venait d'un écrivain de l'image), sur l'horloge qu'elle avait. Une préparation qui dure (cuisson d'atlas en Gouache) garde le comportement d'avant : rien n'est dessiné tant que les surfaces ne sont pas prêtes, donc jamais de monde à moitié préparé à l'écran. La reprise attend que la préparation ait libéré son créneau exclusif : l'image reprise peut elle-même en redemander une (le premier jet l'oubliait et figeait l'affichage au bout de dix secondes à ×6, attrapé par le relevé « images sans rendu » avant tout essai de jeu). Une image retenue dans sa tâche n'annonce plus « pas de vue ».
2. **Envois par plages séparées** (`addResidentAttributeRange`) : jusqu'à 16 plages disjointes par tampon ; deux plages distantes de moins de 2 048 composantes (8 Ko, le prix mesuré d'un appel d'envoi : ≈ 4 µs, contre ≈ 0,5 ms par Mo) sont fusionnées, et au-delà de 16 les deux plus proches fusionnent. Le compilateur statique marque chaque bloc retouché pour lui-même, sa table d'indices ne réécrit et n'envoie que les sources qui ont changé ou bougé, et une page qui vient d'être créée ou agrandie n'a plus rien en attente (`settleNewBuffers`). Les touffes envoient leurs suites de touffes modifiées et gardent les plages en attente (une touffe modifiée pendant que les touffes n'étaient pas dessinées pouvait garder son ancienne matrice sur la carte graphique).

Ce que le lot ne fait pas : l'application elle-même reste d'un seul tenant. La découper entre deux images dessinées montrerait un monde à moitié appliqué (ressources, tas, portage, structures et tâches se lisent les uns les autres, et une publication complète remplace les retouches de phase), sauf pour la végétation, qui se répartit déjà sur les images suivantes depuis novembre (`chunkRebuildBudgetMs`, 6 ms). La suite passe par des étapes proportionnelles (acteurs) et par une séparation préparer / valider dans les couches lourdes.

**Mesures.** Machine chargée tout l'après-midi (86 à 128 images/s, ×6 à 24–27 macro-ticks/s au lieu de 33–36) : seules les paires alternées comptent, et elles sont à refaire machine au calme. Cinq paires de 20 s par vitesse lot 6 → lot 7 (les trois premières sans la correction des pages neuves, qui ne touche pas la boucle d'image), puis trois paires de 30 s à ×6 seul.

| Trou d'image d'une application | ×1 | ×3 | ×6 |
|---|---|---|---|
| Médiane (ms) | 45,8 → 37,5 ; 37,5 → 29,2 ; 37,5 → 33,3 ; 41,7 → 33,4 ; 37,6 → 37,5 | 54,1 → 50,1 ; 50,0 → 41,7 ; 54,2 → 45,9 ; 46,0 → 49,9 ; 54,1 → 49,9 | 75,0 → 50,2 ; 70,9 → 54,1 ; 79,2 → 58,3 ; 79,2 → 66,7 ; 62,5 → 62,5 ; 83,3 → 58,3 ; 79,2 → 62,4 ; 83,3 → 62,5 |
| 9 sur 10 sous (ms) | 70,9 → 50,1 ; 62,5 → 50,1 ; 70,9 → 54,2 ; 58,5 → 58,4 ; 54,2 → 62,6 | 108,3 → 87,4 ; 87,6 → 75,0 ; 108,3 → 91,7 ; 87,5 → 79,3 ; 104,2 → 70,8 | 112,5 → 87,5 ; 120,8 → 104,2 ; 141,8 → 91,7 ; 120,7 → 116,8 ; 145,9 → 120,8 ; 154,1 → 83,5 ; 150,1 → 120,8 ; 154,1 → 108,4 |
| Trous de plus de 50 ms | 11 → 4 ; 7 → 4 ; 8 → 5 ; 7 → 4 ; 5 → 9 | 17 → 14 ; 16 → 10 ; 22 → 13 ; 14 → 11 ; 17 → 15 | 16 → 10 ; 19 → 11 ; 19 → 12 ; 17 → 13 ; 14 → 15 ; 25 → 23 ; 28 → 24 ; 27 → 24 |
| Applications sans image | 6 → 0 ; 5 → 0 ; 5 → 0 ; 5 → 0 ; 6 → 0 | 19 → 0 ; 19 → 0 ; 18 → 1 ; 18 → 0 ; 20 → 0 | 16 → 0 ; 17 → 0 ; 17 → 0 ; 16 → 0 ; 16 → 0 ; 25 → 0 ; 26 → 0 ; 26 → 1 |
| Images/s | 119 → 120 ; 128 → 128 ; 128 → 124 ; 124 → 124 ; 128 → 122 | 105 → 109 ; 111 → 109 ; 100 → 108 ; 108 → 115 ; 107 → 104 | 111 → 110 ; 116 → 118 ; 112 → 114 ; 115 → 114 ; 114 → 114 ; 109 → 108 ; 106 → 107 ; 107 → 106 |
| Macro-ticks publiés par seconde | 6,0 → 6,0 (cinq fois) | 17,6 → 17,2 ; 18,1 → 18,1 ; 17,6 → 18,0 ; 17,9 → 17,8 ; 17,5 → 18,0 | 26,2 → 23,8 ; 27,1 → 26,2 ; 26,6 → 26,8 ; 26,4 → 25,7 ; 27,0 → 26,4 ; 24,1 → 23,5 ; 23,7 → 24,1 ; 24,4 → 23,6 |

- **Il n'y a plus d'application sans image** (2 sur 534 applications, contre 280 sur 528).
- **Le trou d'image médian baisse** dans 15 comparaisons sur 18, est égal dans 2 et monte dans 1 (×3, +8 %) : 0 à −22 % à ×1, +8 à −17 % à ×3, 0 à −33 % à ×6 (7 paires sur 8 entre −16 et −33 %).
- Ce que cela change dans les images (médianes, ×6) : avant, une image de 38 à 54 ms sans rendu (30 ms d'application) puis une image de 29 à 33 ms (16 à 20 ms de rendu) ; après, une image de 58 à 67 ms qui contient l'application et son rendu (14 à 16 ms), puis une image de 21 à 29 ms (8 ms de rendu). **L'image qui porte l'application est donc plus longue qu'avant** (33 → 50 ms à ×3) : le lot raccourcit le temps pendant lequel l'écran garde la même image, pas la plus longue tâche du fil d'affichage.
- **Aucun gain d'images par seconde.** Les intervalles de plus de 33 ms sont même plus nombreux à ×6 (50–54 → 60–66 en 30 s) : là où une image sautée faisait un seul long intervalle, il y en a maintenant deux plus courts.
- **Débit de simulation à ×6 : plus bas dans 6 paires sur 8, de 0,7 macro-tick/s en moyenne (−2,6 %).** Non établi (entre deux passages du même build l'écart va jusqu'à 0,9) et sans mécanisme trouvé : la vue annoncée ne règle que le rythme d'affichage d'un chantier de mur en bois visible. À vérifier machine au calme, où ×6 est tenu.
- **La cible de l'axe A n'est pas atteinte** : chaque publication donne encore une image de 33 à 67 ms.
- Un trou de 479 ms à ×3 dans un passage du lot 7, hors de toute application et sans tâche longue du fil d'affichage (le navigateur n'a pas rappelé d'image) ; un passage du lot 6 en montre un de 283 ms, hors application lui aussi. Cause non établie, machine chargée.

**Envois à la carte graphique dans le premier rendu après une application** (sonde `render-probe.js`, `uploads.cjs`). Même fenêtre de jeu, ×6 seul, deux passages à quelques minutes : **6,2 Mo en 3,4 ms** (plus 0,56 Mo hors du rendu) **→ 0,84 Mo en 1,3 ms** (plus 0,05 Mo) ; positions des pages 1,4 → 0,16 Mo, indices 1,06 → 0,31 Mo, autres attributs 2,6 → 0,007 Mo, touffes 0,83 → 0,085 Mo ; premier rendu 18,8 → 16,0 ms (rendu ordinaire 6,0 et 6,6 ms). Aux trois vitesses enchaînées : 2,1 / 2,4 / 5,1 Mo au lot 6, 0,25 / 0,58 / 1,8 Mo au lot 7 (le relevé du lot 6 date du début d'après-midi, machine moins chargée : les durées ne se comparent pas).

**Rien n'est oublié par les plages** : `gpu-verify-probe.js` relit toutes les 1,5 s, hors de toute image, les tampons de la carte graphique des pages de végétation et des touffes, et les compare mot à mot aux tableaux en mémoire. Build final, aux trois vitesses : 36 relectures, 1 623 tampons, 1,62 milliard de mots, **aucun mot périmé** ; le mot faussé exprès à chaque relecture (dans la copie comparée, jamais dans le jeu) est retrouvé 33 fois sur 33.

**Ce qui reste dans le premier rendu après une application** (≈ 9 ms de plus qu'un rendu ordinaire à ×6), relevé par la sonde et non traité :

- l'interface redessine son cache (≈ 41 dessins, 1 à 1,5 ms) ;
- les textures de teinte du sol (`GroundFilthTint` : 241 × 237 et 1 023 × 90 en flottants, ≈ 2,4 Mo) repartent entières à 63–83 % des applications (≈ 0,7 ms), et la carte de l'herbe (250 × 250) à 67 % : Three.js r186 ne sait pas mettre à jour une partie d'une texture de données en WebGPU ;
- la table d'indices d'une page repart encore entière quand une source placée au début change de taille (0,3 Mo par application en moyenne, 1,1 Mo quand cela arrive) ;
- les ombres, et les dessins réenregistrés par le rejeu de commandes (6,7 par premier rendu contre 0,1).

Tests : typage vert. Nouveaux : `tests/held-frame-resume.test.ts` (6 cas : reprise dans la tâche sur l'horloge interrompue et créneau libéré ; l'image reprise peut relancer une préparation et son dessin suit ; une autre image a commencé, la boucle ordinaire présente ; préparation en échec, rien n'est présenté ; image en échec, signalée ; surfaces encore à préparer, on attend l'image suivante), `tests/resident-attribute-ranges.test.ts` (6 cas : deux écritures éloignées restent deux envois ; fusion des écritures proches ; liste bornée qui garde chaque écriture ; une page compilée envoie chaque bloc retouché ; après un mélange de sources remplacées, redimensionnées, retouchées, masquées, chaque mot changé de la page est couvert par une plage et la page égale une compilation neuve ; une page créée ou agrandie n'a rien en attente). Deux tests existants disaient l'ancien contrat et le disent maintenant : `gpu-landscape` (plages gardées après la première écriture complète), `static-scene-compiler-v435` (seule la source remplacée est réécrite dans la table d'indices). Suite des couches de rendu, de la boucle d'image et du compilateur statique : 171 fichiers verts sur 176 (1 048 cas, 1 035 verts). Les cinq autres sont les mêmes 13 cas qu'au sixième lot (comptes de sommets des masses, épées, lances, armures de forge et ceinture utilitaire). Un essai du mobilier (`furniture-resident-presentation`, fiche des Aulnes, minuteur de 240 s) a dépassé son minuteur dans le passage groupé et une fois seul (253 s), puis est passé seul (≈ 220 s) : il est à la limite de son minuteur sur la machine chargée et ne lit aucun fichier du lot.

**Contrôle de présentation.** Il a d'abord refusé le minage (« soumission sans image », « acteur discontinu ») : il observait chaque image au retour du rappel d'animation, alors que l'image reprise est dessinée juste après ce retour, dans la même tâche. Son point d'observation suit maintenant l'image réellement dessinée (`scripts/harvest-sync-bench.mjs` : une image retenue est observée à sa reprise, ou au début de l'image suivante si rien ne l'a reprise) ; les règles de qualification ne changent pas (une soumission par image, continuité prouvée sur les poses soumises). Minage qualifié (10 043 images, intervalle maximal 54,8 ms), abattage qualifié (9 983 images, 47,6 ms), machine chargée.

### Huitième lot, le 6 décembre : le rendu à ×1, ce qui est soumis pour rien

Après le septième lot, Saf constate que les à-coups des publications sont « plus ou moins réglés » et demande d'optimiser le rendu. C'est aussi ce que dit la mesure : à ×1, la vitesse où le joueur passe presque tout son temps, **le rendu occupe 79 % du temps de travail du fil d'affichage** (686 à 698 ms par seconde sur ≈ 870), la préparation de chaque image hors rendu ≈ 11 %, les publications ≈ 6 % (application 33 ms/s, adoption 16 ms/s), l'interface 2,5 %. Rendre les publications encore moins chères ne peut donc plus jouer que sur ces 6 %.

**Où part le rendu** (profil du fil d'affichage à ×1, build du lot 7, parts du temps de travail) : 42,6 % dans `_renderObjectDirect`, le chemin « objet » de Three.js, payé pour chaque dessin qui ne passe pas par le rejeu de commandes (liaisons 15,1 %, envoi du dessin 7,1 %, nœuds 5,3 %, géométries 4,3 %, recherche de l'objet de rendu 4,1 %, pipelines 1,7 %) ; passe d'ombres 9,9 % ; fond de la pièce 5,1 % ; tri des objets 4,3 % ; interface 4,0 % ; matrices 3,3 % ; sortie couleur 3,2 %. Hors rendu : poses de la faune 4,05 %, trajets des colons 1,57 %.

**Recensement des dessins** (sonde `draw-census-probe.js`, vue du banc) : 81,5 dessins par image passent par le chemin objet (passe principale, plus la passe d'ombres à 60 Hz), à ≈ 55 µs pièce ; le rejeu n'en rejoue que ≈ 14, à un coût par dessin ≈ 3,4 fois plus bas. Dans ces 81,5 :

- **les 24 lots d'espèces animales et les 2 lots de mécanoïdes étaient soumis aux deux passes à chaque image**, alors que 7 espèces seulement ont un animal dans la vue. Leurs corps sont placés par leur programme de sommets (arête de marche confirmée, pose) : Three.js ne sait pas les borner, ils étaient donc marqués « jamais triés » (`frustumCulled=false`) ;
- les quatre pages compilées de végétation (274 716 sommets) étaient refusées par le rejeu à chaque image (`program:resource-not-declared`, détail `texture-binding-value`) : leur matière lit la carte Pastel empruntée à la couche des ressources, que la surface préparée ne déclarait pas ;
- l'anneau de sélection des colons était soumis à chaque image, réduit à rien par son programme quand aucun colon n'est sélectionné (les anneaux de la faune et des mécanoïdes se masquent déjà).

**Les trois coupes.**

1. **Un lot d'acteurs n'est soumis à une passe que si l'un de ses individus peut la toucher** (`src/render/instance-view-culling.ts`). Three.js r186 demande `intersectsFrustum` à chaque maillage, une fois par passe, avec le volume de cette passe (la vue, puis la carte d'ombres) : `cullByInstanceBounds` y répond en lisant les flux d'instances que le programme lit lui-même. Pour un acteur (`actorEdgeBounds`), la sphère couvre le corps aux deux bouts de son arête (`aFrom`, `aTo`), aux deux ancres d'un corps porté quand `aCorpseHandoff` est posé, grossi de sa croissance (`aScale`) : deux fois le rayon du modèle au repos (une partie tournée autour d'un pivot intérieur au corps : tête baissée, corps couché ou porté sur l'épaule) plus 2 m de marge pour les gestes ajoutés par le programme (3 m pour les mécanoïdes). La géométrie est relue à chaque question (un lot agrandi la remplace), et une passe qui coupe le tri (compilation des programmes, préparation des ombres) soumet toujours tout : chaque espèce garde ses pipelines prêts. Le voile d'usure d'une espèce suit la même réponse. La passe d'ombres garde son propre volume, plus large que la vue : une bête hors champ dont l'ombre peut entrer dans l'image est encore dessinée dans la carte d'ombres.
2. **La carte Pastel empruntée est déclarée avec la banque de la surface préparée** (`PreparedTextureSurface.resources`). Les quatre pages de végétation sont acceptées par le rejeu, avec leurs uniformes d'objet restés vivants (`liveObjectInputs`). À ×1 seulement pour un dessin isolé dans la liste : le rejeu des dessins isolés est limité à ×1 depuis le 3 décembre.
3. **L'anneau de sélection des colons n'est soumis que si un colon de la carte est sélectionné** ; son programme reste préparé derrière l'écran de chargement (`withBodyPipelineVariants`).

**Ce que cela retire** (vue du banc, ×1) : 81,5 → 54,4 dessins par image sur le chemin objet avec la coupe 1 (espèces dans la passe principale 24 → 7, plus le raton laveur par moments ; 8 espèces ne passent plus que par la carte d'ombres ; 8 espèces et les deux lots de mécanoïdes ne sont plus soumis du tout) ; 49,8 avec les coupes 2 et 3 (les pages de végétation n'y passent plus que pour la carte d'ombres, l'anneau n'y est plus), et ≈ 14 → 17,9 dessins rejoués par image.

**Mesures.** Machine chargée pendant toute la séance (un jeu tournait à côté) : seules les paires alternées comptent, et les images par seconde d'un moment à l'autre ne se comparent pas. Trois paires de 20 s par vitesse, lot 7 → coupe 1.

| Lot 7 → coupe 1 | ×1 | ×3 | ×6 |
|---|---|---|---|
| Images/s | 125 → 163 ; 136 → 141 ; 134 → 159 | 105 → 114 ; 115 → 130 ; 111 → 138 | 113 → 121 ; 116 → 135 ; 117 → 146 |
| Rendu par image, moyenne (ms) | 5,58 → 4,02 ; 5,03 → 4,68 ; 5,13 → 4,09 | 6,25 → 5,56 ; 5,66 → 4,76 ; 5,61 → 4,54 | 5,90 → 5,30 ; 5,76 → 4,71 ; 5,63 → 4,31 |
| Travail par image, moyenne (ms) | 7,02 → 5,25 ; 6,43 → 6,13 ; 6,55 → 5,37 | 8,09 → 7,39 ; 7,37 → 6,42 ; 7,63 → 6,10 | 7,62 → 7,01 ; 7,44 → 6,26 ; 7,29 → 5,78 |
| Images ordinaires tenues en un rafraîchissement (240 Hz) | 37 → 73 % ; 50 → 55 % ; 48 → 69 % | 29 → 35 % ; 36 → 52 % ; 37 → 57 % | 30 → 37 % ; 30 → 48 % ; 34 → 59 % |
| Trou d'image médian d'une application (ms) | 37,6 → 33,3 ; 37,5 → 37,6 ; 37,4 → 29,3 | 45,8 → 45,9 ; 41,8 → 41,7 ; 41,7 → 41,7 | 50,0 → 58,3 ; 58,5 → 50,1 ; 70,9 → 66,5 |
| Macro-ticks publiés par seconde | 6,0 → 6,0 (trois fois) | 16,7 → 17,5 ; 17,8 → 18,0 ; 18,0 → 17,9 | 26,6 → 22,9 ; 26,9 → 24,8 ; 27,8 → 29,3 |

Puis trois paires coupe 1 → lot complet (coupes 2 et 3 ajoutées) :

| Coupe 1 → lot complet | ×1 | ×3 | ×6 |
|---|---|---|---|
| Images/s | 157 → 138 ; 141 → 150 ; 146 → 152 | 139 → 125 ; 109 → 125 ; 129 → 126 | 142 → 132 ; 130 → 133 ; 135 → 133 |
| Rendu par image, moyenne (ms) | 4,19 → 4,83 ; 4,67 → 4,34 ; 4,52 → 4,33 | 4,49 → 4,84 ; 5,76 → 5,00 ; 4,84 → 4,94 | 4,46 → 4,76 ; 4,89 → 4,71 ; 4,70 → 4,74 |
| Travail par image, moyenne (ms) | 5,48 → 6,30 ; 6,11 → 5,72 ; 5,91 → 5,66 | 6,04 → 6,62 ; 7,76 → 6,72 ; 6,55 → 6,68 | 5,98 → 6,38 ; 6,50 → 6,32 ; 6,27 → 6,36 |
| Macro-ticks publiés par seconde | 6,0 → 6,0 ; 6,0 → 6,0 ; 6,0 → 6,1 | 17,6 → 18,0 ; 17,3 → 17,8 ; 17,8 → 18,1 | 27,5 → 26,3 ; 26,3 → 26,4 ; 26,2 → 25,5 |

- **Coupe 1, à ×1 : le rendu d'une image coûte 7 à 28 % de moins** (les trois paires dans le même sens) et les images par seconde montent dans les trois paires (+4 %, +19 %, +30 %). Le fil d'affichage reste occupé à 86–88 % : le temps rendu sert à dessiner plus d'images, l'écran étant à 240 Hz.
- Coupe 1, même sens à ×3 (rendu −11 à −19 %) et à ×6 (−10 à −23 %).
- **Coupes 2 et 3 : aucun gain établi.** À ×1 deux paires sur trois vont dans le bon sens (rendu −4 et −7 %) et une dans l'autre (+15 %) ; le gain attendu (cinq dessins par image de moins sur le chemin objet, ≈ 0,2 ms) est sous le bruit de cette machine chargée. Elles sont gardées pour ce qu'elles retirent de façon certaine (compteurs ci-dessus), l'image étant identique.
- Les publications ne changent pas : le trou d'image d'une application reste de 29 à 38 ms à ×1.
- **Débit de simulation à ×6 : −14 %, −8 %, +5 % dans les paires de la coupe 1**, puis 26,2 à 27,5 macro-ticks/s pour ce même build une demi-heure plus tard (26,6 à 27,8 pour le lot 7). Le Worker de jeu est le même fichier, à l'octet près, dans les deux builds (`simulation.worker-CohSO6NR.js`) : l'écart vient de la machine (le Worker est saturé à ×6 et partage les cœurs avec le jeu qui tournait). Rien d'établi dans un sens ni dans l'autre ; à refaire machine au calme, comme l'écart du septième lot.
- **Le gain dépend de la vue.** Il vient des espèces qui ne sont pas à l'écran : une vue très éloignée qui montre toute la carte ne gagne rien, et la passe d'ombres dessine encore les espèces proches de la vue.

**Rien ne disparaît de l'image.**

- Tri par individu (`cull-verify-probe.js`, coupe 1, 12 s par vitesse) : à chaque « non » rendu à Three.js, les poses que la couche annonce elle-même pour cette espèce (les mêmes arêtes que le programme) sont testées contre les plans du volume de cette passe. 120 159 « non », 365 039 poses vérifiées, **aucune pose dans un volume refusé**. En pause, image de 1 440 × 1 000 lue avec le tri puis sans (`frustumCulled=false` sur chaque lot, ombres redessinées) : aucun pixel différent.
- Pages rejouées (`replay-verify-probe.js`, build final) : en pause, image lue rejeu actif, rejeu coupé, puis réactivé (les compteurs du rejeu prouvent le chemin de chaque capture : 16 dessins rejoués, puis 0, puis 16) : aucun pixel du monde ne diffère ; le seul écart est le compteur d'images en haut à droite (110 pixels dans un rectangle de 9 × 13). Une page retouchée (croissance, arbre abattu) est réenregistrée par le chemin objet, qui envoie ses tampons (`ownedProducer435.dirty`) : `gpu-verify-probe.js` relit les tampons des pages et des touffes aux trois vitesses, 45 relectures, 2 101 tampons, 2,1 milliards de mots, **aucun mot périmé**, mot faussé exprès retrouvé 44 fois sur 44.

**Ce qui reste sur le chemin objet** (≈ 50 dessins par image à ×1, vue du banc) : les espèces à l'écran (deux passes), les colons et leurs charges, les cultures (3), murs, portes, pales d'éolienne, une page statique non texturée, une vingtaine de dessins uniques de la passe principale (sol, nuages, herbe, touffes, saleté, zones, bordures de culture, fumée, particules, barres d'action, flammes, composite de l'interface), et la passe d'ombres (≈ 31 dessins par passe, 0,4 passe par image). Le rejeu ne sert que la passe principale et les trois familles déclarées.

Tests : typage vert. Nouveaux : `tests/instance-view-culling.test.ts` (5 cas : un lot n'est soumis qu'aux passes qu'un de ses individus peut toucher ; la sphère d'un acteur couvre les deux bouts de son arête, sa croissance, les ancres d'un corps porté seulement quand elles sont posées, et relit une géométrie remplacée ; rayon du modèle au repos ; tirage déterministe de 400 vues, tout ce qu'un corps peut dessiner dans une vue garde son lot ; vraie `WildlifeLayer` avec lièvres, cerfs, canard et écureuil : lots triés, gardés pour une vue sur chaque animal, écartés pour une vue dégagée de 25 m, poses annoncées par la couche à l'intérieur de ce que le lot demande, un animal en marche porte la demande), et un cas dans `tests/pawn-native-pipeline-v331.test.ts` (l'anneau n'est soumis que si un colon de la carte est sélectionné, son programme reste préparé, une sélection faite pendant la préparation est celle qui reste). Suite des couches de rendu, des acteurs, des surfaces préparées, du rejeu et du compilateur statique : 258 fichiers verts sur 266 (1 445 cas, 1 429 verts). Les huit autres : les mêmes 13 cas de comptes de sommets qu'aux lots précédents (masses, épées, lances, armures de forge, ceinture utilitaire, cinq fichiers) et trois dépassements du minuteur de 240 s sur la machine chargée (`furniture-resident-presentation`, déjà à la limite au septième lot ; `wildlife-root-tweener297` et `wildlife-root-body-boundary297`, hors minuteur sur cette machine depuis avant le cinquième lot, leurs portages 298 passent).

**Contrôle de présentation.** Abattage qualifié (10 012 images, intervalle maximal 34,6 ms). **Minage refusé, deux fois avec le lot et deux fois sans** (les quatre fichiers source du lot mis de côté le temps de deux passages sur le code du lot 7, puis remis), dans le même quart d'heure, machine chargée. Trois des quatre refus sont le même fait, au même instant du jeu (tick ≈ 2156, ≈ 0,9 s après le premier passage à ×6) : deux applications s'enchaînent (32 à 48 ms puis 21 à 28 ms) et l'horloge d'affichage rejoint son avance d'un coup, 5,0 à 6,5 ticks en une image, un colon se déplaçant alors de 0,6 à 1,3 m ; le quatrième est une image de 39 ms au même instant. C'est la règle de `MotionTimeline` : un excès est joué 20 % plus vite pendant au plus 600 ms (`FINE_BURST_MAX_MS297`), soit 4,3 ticks à ×6 (≈ 120 ms de retard) ; au-delà, l'affichage saute. Le passage refusé du quatrième lot montre le même saut (2156,0 → 2161,0), et les passages qualifiés un écart d'un tick au même endroit. Hypothèse, non vérifiée : depuis le septième lot, l'image qui porte une application contient aussi son rendu, donc une tâche plus longue pendant laquelle les messages du Worker s'accumulent ; la charge de la machine ferait le reste. Le lot n'entre pas dans ce chemin (ni le tri des lots d'acteurs ni le rejeu ne touchent l'horloge ou l'application). À refaire machine au calme ; si le saut y reste, la suite est du côté de ces deux applications enchaînées ou de la borne de 600 ms, pas du rendu.

### Neuvième lot, le 6 décembre : le rendu à ×1, ce que chaque image refait à l'identique

Après le huitième lot, le profil du fil d'affichage à ×1 (build du lot 8, vue du banc) se lit ainsi : passe principale 44,5 % dont 24,2 % sur le chemin « objet » de Three.js (liaisons 8,6 %, envoi du dessin 3,9 %, le reste 11,7 %), passe d'ombres 6,7 %, **fond de la pièce 6,0 %**, interface 5,8 %, hors rendu 35,9 %. Recensement (`live-census-probe.js`) : 53,5 dessins par image sur le chemin objet (35,6 dans la passe principale, 12,2 dans la passe d'ombres, soit ≈ 39 dessins par passe à 60 Hz, 5,7 pour les autres caméras), aucun dessin vide, et 25,2 dessins de la passe principale dont aucun flux ne change d'une image à l'autre.

Deux coupes, toutes deux sur du travail refait à chaque image pour le même résultat.

**1. Le fond de la pièce suit la lumière au rythme de la carte d'ombres.** La pièce autour de la table est dessinée dans une surface réduite, floutée, puis composée derrière la colonie (`RoomBackdrop`). Elle n'était redessinée que si la caméra, la taille de la surface ou sa « version » changeaient ; or la version suit l'éclairage, et la lumière du jour avance à chaque image dès que le jeu tourne : la pièce et son flou étaient donc refaits à chaque image, ≈ 190 fois par seconde, pour un déplacement des deux lanternes et de leur halo d'une fraction de pixel du fond. Une nouvelle version seule est maintenant dessinée au plus toutes les 16 ms (`ROOM_VERSION_REFRESH_MS`, la cadence de la carte d'ombres) ; la caméra, la taille de la surface et `invalidate()` (textures, décor, préparation) redessinent toujours la pièce dans l'image même, et une version retenue est dessinée dès que son délai est écoulé. Rien ne change en pause ni pendant que la caméra bouge.

**2. Un dessin déjà vu ne refait plus les contrôles dont la réponse n'a pas changé** (`src/render/DrawPreparationShortcut.ts`). Pour chaque objet dessiné, Three.js r186 repart de zéro à chaque image : il recherche l'objet de rendu (table à plusieurs niveaux, puis comparaison de la géométrie, de chaque flux nommé, de la clé des lumières et du contexte), fait passer chaque flux de sommets par sa table d'envoi, reconstruit la description de chaque groupe de liaisons (une clé de texte par image), puis met à jour et dessine. Pour un objet dessiné image après image, ces contrôles donnent la même réponse. Après un dessin natif, le raccourci retient l'objet de rendu et ce que les contrôles natifs ont comparé ; tant que les mêmes identités et versions sont relues, il appelle directement les mises à jour natives des nœuds, les mises à jour natives des tampons d'uniformes (porte de groupe, comparaison valeur par valeur, envoi), le contrôle natif du pipeline et le dessin natif.

- Un flux de sommets dont la version a bougé (ou déclaré dynamique) passe par l'envoi natif de la géométrie ; une texture changée, échangée ou détruite, un tampon de stockage écrit ou échangé, passent par la mise à jour native des liaisons ; un genre de liaison inconnu garde la mise à jour native à chaque dessin.
- Tout le reste renvoie le dessin au chemin natif entier, qui est retenu de nouveau : autre géométrie, flux remplacé, retiré ou ajouté sous son nom, version de la matière, réception des ombres, clé des lumières et de l'environnement, contexte du rendu, plans de coupe, objet de rendu libéré, programme ou groupes de liaisons reconstruits, **un tampon détruit n'importe où dans le rendu** (un flux qui garde sa version peut avoir perdu son tampon), pipeline encore en compilation, lot de rendu, fil de fer, caméra multiple.
- **Rien n'est figé et aucune poignée de la carte graphique n'est gardée** : chaque nœud est mis à jour, chaque uniforme est calculé et comparé, et le rendu résout ses tampons, ses groupes de liaisons et son pipeline à chaque dessin comme avant. Le raccourci ne s'installe que sur le rendu audité (Three.js r186, WebGPU, fonctions internes présentes, routage d'origine) : sinon tout reste natif. `setEnabled(false)` rend le chemin natif, `dispose()` remet les fonctions d'origine.
- Il sert les deux passes (une entrée par objet, matière, contexte, lumières et passe), donc aussi la passe d'ombres, que le rejeu de commandes ne sert pas.

Choix : étendre le rejeu de commandes aux lots vivants aurait demandé de certifier chaque matière une à une (le rejeu coûte déjà ≈ 3,3 % du fil d'affichage, plus 1 % d'acceptation, pour 17,9 dessins par image). Le raccourci est général : il ne connaît ni les couches ni les matières.

**Compteurs dans le vrai client** (`shortcut-verify-probe.js`) : à ×1, 51 à 52 dessins par image passent par le raccourci et 0,8 à 0,9 par le chemin natif entier (surtout des dessins de l'interface) ; l'envoi de la géométrie est sauté pour ≈ 34 dessins par image et fait pour ≈ 16 (les lots d'acteurs, dont les flux changent à chaque image), la description des liaisons est sautée pour ≈ 50 et refaite pour 0,3. À ×6 : 55 à 57 dessins par le raccourci, 1,6 par le chemin natif.

**Mesures.** Paires alternées de 20 s par vitesse ; un jeu tournait encore à côté par moments, les images par seconde d'un moment à l'autre ne se comparent pas (le débit à ×6, 31 à 35 macro-ticks/s, dit que la machine était moins chargée qu'au huitième lot).

| Lot 8 → fond de pièce à 60 Hz | ×1 | ×3 | ×6 |
|---|---|---|---|
| Images/s | 181 → 187 ; 165 → 175 ; 163 → 169 | 157 → 170 ; 174 → 174 ; 140 → 176 | 165 → 169 ; 148 → 138 ; 163 → 164 |
| Rendu par image, moyenne (ms) | 3,59 → 3,41 ; 3,82 → 3,67 ; 4,02 → 3,71 | 3,97 → 3,65 ; 3,49 → 3,51 ; 4,46 → 3,46 | 3,68 → 3,57 ; 4,13 → 4,53 ; 3,77 → 3,68 |
| Travail par image, moyenne (ms) | 4,73 → 4,54 ; 5,11 → 4,86 ; 5,27 → 5,02 | 5,35 → 4,94 ; 4,73 → 4,77 ; 6,03 → 4,70 | 5,03 → 4,94 ; 5,70 → 6,10 ; 5,12 → 5,06 |
| Images ordinaires tenues en un rafraîchissement (240 Hz) | 82 → 85 % ; 75 → 78 % ; 70 → 75 % | 70 → 79 % ; 81 → 80 % ; 56 → 82 % | 74 → 77 % ; 59 → 53 % ; 70 → 72 % |
| Macro-ticks publiés par seconde | 6,0 → 6,0 (trois fois) | 18,1 → 18,0 ; 17,9 → 18,0 ; 17,8 → 18,1 | 34,7 → 34,4 ; 31,1 → 26,0 ; 33,8 → 32,5 |

| Fond de pièce à 60 Hz → + raccourci | ×1 | ×3 | ×6 |
|---|---|---|---|
| Images/s | 184 → 196 ; 201 → 207 ; 197 → 205 | 149 → 161 ; 178 → 178 ; 179 → 167 | 174 → 160 ; 174 → 181 ; 167 → 182 |
| Rendu par image, moyenne (ms) | 3,41 → 2,96 ; 3,06 → 2,79 ; 3,11 → 2,90 | 3,95 → 3,72 ; 3,38 → 3,26 ; 3,40 → 3,44 | 3,47 → 3,62 ; 3,45 → 3,15 ; 3,62 → 3,16 |
| Travail par image, moyenne (ms) | 4,56 → 4,05 ; 4,11 → 3,83 ; 4,16 → 3,96 | 5,55 → 5,13 ; 4,62 → 4,57 ; 4,62 → 4,86 | 4,79 → 5,07 ; 4,76 → 4,44 ; 4,98 → 4,47 |
| Images ordinaires tenues en un rafraîchissement (240 Hz) | 84 → 91 % ; 91 → 93 % ; 89 → 93 % | 71 → 73 % ; 83 → 82 % ; 83 → 79 % | 78 → 76 % ; 79 → 86 % ; 75 → 84 % |
| Fil d'affichage occupé | 84 → 79 % ; 83 → 79 % ; 82 → 81 % | 82 → 83 % ; 82 → 81 % ; 83 → 81 % | 83 → 81 % ; 83 → 81 % ; 83 → 82 % |
| Macro-ticks publiés par seconde | 6,0 → 6,0 (trois fois) | 18,0 → 17,8 ; 18,0 → 17,9 ; 18,0 → 18,0 | 34,4 → 33,4 ; 33,9 → 34,9 ; 33,6 → 34,4 |

- **Fond de pièce, à ×1 : le rendu d'une image coûte 4 à 8 % de moins** (les trois paires dans le même sens), les images par seconde montent de 3 à 6 %. Dans le profil, le fond de la pièce passe de 5,99 % à 2,34 % du fil d'affichage. À ×3 deux paires sur trois vont dans ce sens et une est neutre ; à ×6 rien d'établi (une paire prise pendant un moment chargé : débit 31,1 → 26,0).
- **Raccourci, à ×1 : le rendu d'une image coûte 7 à 13 % de moins** (les trois paires dans le même sens), les images par seconde montent de 3 à 7 % et le fil d'affichage est moins occupé (79 à 81 % contre 82 à 84 %). **À ×3 et à ×6, rien d'établi** : à ×3 une paire meilleure, une neutre, une moins bonne ; à ×6 deux paires sur trois meilleures (rendu −9 et −13 %) et une moins bonne (+4 %).
- **Les deux coupes enchaînées à ×1 : de l'ordre de −11 à −20 % sur le rendu d'une image** (produit des deux séries de paires ; les passages bruts, 3,6–4,0 ms pour le lot 8 et 2,8–3,0 ms pour le build final, ne sont pas du même moment et ne se comparent pas directement). Dans la seconde série, machine moins chargée, le build final donne 196 à 207 images/s à ×1 : la cible de l'axe C (≥ 200 images/s à ×1 sur Yes) est touchée dans deux passages sur trois, pas tenue.
- **Le gain du raccourci est plus petit qu'espéré.** Le profil donne, par image, 1,85 → 1,55 ms pour les dessins du chemin objet (189 images/s sous profil contre 172). Ce qui reste est du vrai travail par dessin : mise à jour des liaisons 9,2 % du fil d'affichage (dont comparaison des uniformes 3,9 % et envois 1,5 %), envoi du dessin 5,8 %, nœuds 3,6 %, contrôle d'admission 2,5 % (dont la clé des lumières 1,3 %), flux 2,1 %, pipelines 1,5 %.
- Le fond de pièce ne gagne que jeu en marche et caméra immobile ; le raccourci gagne dans tous les cas, y compris en pause et caméra en mouvement.

**Rien ne change dans l'image.**

- Fond de pièce : la lumière du jour y arrive avec au plus 16 ms de retard, comme les ombres portées ; un changement de caméra, de taille, de textures ou de décor reste dessiné dans l'image même (cas de `tests/room-backdrop-v324.test.ts`).
- Raccourci, pixels (`shortcut-verify-probe.js`, quatre passages) : en pause, l'image de 1 440 × 1 000 est lue raccourci actif, actif, coupé, coupé, actif, actif, coupé, coupé, actif, actif, ombres redessinées à chaque lecture ; les compteurs prouvent le chemin de chaque lecture. **Neuf bascules sans aucun pixel du monde différent.** Les écarts relevés ne viennent pas du rendu : le compteur d'images, la carte « Conseils » et la bulle de journal d'un colon, qui expire sur l'horloge réelle (15 322 pixels dans un rectangle de 242 × 71 lors du premier passage ; identifiée sur des découpes de l'image avant et après). Ces écarts apparaissent aussi entre deux lectures sans bascule.
- Raccourci, tampons (`gpu-verify-all-probe.js`) : les tampons de la carte graphique de **tous** les maillages de la scène sont relus et comparés à la mémoire. À ×1 : 5 relectures, 4 105 tampons, 318,6 millions de mots, **aucun mot périmé**, mot faussé exprès retrouvé 4 fois sur 4. À ×6 : 4 relectures, 2 777 tampons, 253 millions de mots, aucun mot périmé, témoin retrouvé 3 fois sur 3.

Tests : typage vert. Nouveaux : `tests/draw-preparation-shortcut.test.ts` (12 cas sur un rendu factice qui suit `_renderObjectDirect` de r186 pas à pas et tient le journal de ses appels : un dessin revu garde les mises à jour et le dessin natifs, sans recherche, sans parcours des flux et sans description des liaisons ; tampons d'uniformes par les appels natifs, dans leur ordre ; flux écrit envoyé une fois, flux dynamique à chaque dessin ; texture changée, échangée ou détruite ; tampon de stockage écrit ou échangé ; genre de liaison inconnu ; quinze conditions de la recherche native qui renvoient chacune le dessin au chemin natif entier, puis se stabilisent de nouveau ; plans de coupe ; une entrée par passe et par cible ; rafraîchissements partagé et nul suivis ; pipeline en compilation, lot de rendu, fil de fer et coupure gardent le chemin natif ; installation refusée sur un rendu non audité, fonctions natives remises à la libération), et un cas dans `tests/room-backdrop-v324.test.ts` (la lumière du jour seule redessine la pièce à la cadence de la carte d'ombres ; caméra, taille et invalidation dans l'image même). Suite des couches de rendu, des acteurs, des surfaces préparées, du rejeu et du compilateur statique : 259 fichiers verts sur 267 (1 457 cas, 1 441 verts). Les huit autres : les mêmes 13 cas de comptes de sommets qu'aux lots précédents (cinq fichiers) et trois dépassements du minuteur de 240 s (`wildlife-root-tweener297`, `wildlife-root-body-boundary297` et son portage 298, à 244 s dans le passage groupé ; rejoué seul, le portage passe en 237 s). `furniture-resident-presentation`, hors minuteur au huitième lot, passe.

**Contrôle de présentation : qualifié, minage et abattage.** Minage : 10 527 images, intervalle maximal 57,5 ms, 22 changements de vitesse ≤ 41,7 ms, aucun saut inexpliqué, aucune roche, aucun gel. Abattage : 10 579 images, intervalle maximal 30,8 ms, 22 changements de vitesse ≤ 28,9 ms. Le minage, refusé quatre fois au huitième lot (avec et sans le lot, machine chargée), passe ici du premier coup : au tick 2157, là où l'horloge d'affichage sautait de 5 à 6,5 ticks, il ne reste qu'un départ de contact prouvé. Un seul passage, machine moins chargée qu'alors : cela ne dit pas que le saut a disparu.

**Pistes relevées pour la suite du rendu** (profil du build final, ×1) : les tampons d'uniformes d'objet renvoyés à chaque image (≈ 1,3 % : des horloges rangées dans le groupe de l'objet plutôt que dans un groupe partagé), la clé des lumières recalculée plusieurs fois par image (≈ 1,3 %), les poses de la faune hors champ (≈ 5 %), la passe de l'interface (≈ 5 %, dont le coût fixe de son propre appel de rendu et `animateAlerts` 1,1 %), le parcours de la scène et ses matrices (≈ 9 %), la passe d'ombres (≈ 6,5 %), et le passage des lots opaques stables au rejeu certifié.

### Dixième lot, le 7 décembre : le rendu à ×1, ce que la scène fait parcourir pour rien

Après le neuvième lot, deux postes du profil à ×1 ne dépendent pas de ce qui est dessiné : le parcours de la scène par le rendu (`_projectObject`, 6,1 % du fil d'affichage) et la mise à jour des matrices (`updateMatrixWorld`, 3,9 %). Recensement dans le vrai client (`scene-census-probe.js`, `scene-census2-probe.js`) : la scène principale compte 592 objets, dont 380 recomposent leur matrice locale à chaque mise à jour ; le rendu en visite 578 à chaque passe pour ≈ 150 maillages visibles, et une mise à jour des matrices de la scène coûte 52 µs.

**La couche de neige en fait à elle seule 258 visites et 41 µs sur 52.** Une carte de 250 × 250 y est découpée en 256 blocs de 16 × 16 cases, tous enfants directs d'un groupe visible. Sur Yes, hors chute de neige, aucun bloc ne contient de neige. Three.js r186 visite pourtant chaque enfant d'un parent visible à chaque passe avant de constater qu'il est masqué, et recompose sa matrice locale à chaque mise à jour de la scène, qu'il soit masqué ou non.

**Une coupe : les blocs de neige sont rangés par ligne de la carte, et une ligne sans neige n'est plus parcourue** (`src/render/SnowSurfaceLayer.ts`).

- Les blocs d'une même ligne partagent un conteneur (16 conteneurs pour 250 × 250). Un conteneur n'est visible que tant qu'un de ses blocs contient de la neige : la couche tient le compte par ligne et ne le touche que là où le nombre de cases enneigées d'un bloc passe par zéro.
- Dans le jeu, la couche et ses conteneurs sont des `WorldCoordinateGroup` : aucun bloc n'a de pose locale (les boîtes sont placées par instance), leurs matrices sont établies une fois et une mise à jour de la scène sans changement n'en parcourt aucun. Les hôtes publics (pages de développement) gardent des conteneurs ordinaires et la propagation de Three.js.
- La sentinelle de compilation montre sa ligne le temps de la compilation puis la rend ; une publication arrivée entre-temps garde son propre état.
- Rien d'autre ne change : mêmes blocs, mêmes capacités, mêmes boîtes aux mêmes cases, même matière.

**Compteurs dans le vrai client** (`snow-verify-probe.js`, `scene-census3-probe.js`) : 18 objets parcourus sous la couche de neige au lieu de 258, 337 objets visités par passe au lieu de 578 ; le groupe de la couche fait une seule propagation native de ses matrices puis réutilise le résultat à chaque image. Dans le profil à ×1, par image : matrices 0,21 → 0,08 ms, parcours de la scène 0,32 → 0,25 ms.

**Mesures.** Trois paires alternées de 20 s par vitesse, machine au calme (×6 tenu à 35 à 36 macro-ticks/s dans les six passages).

| Lot 9 → rangées de neige | ×1 | ×3 | ×6 |
|---|---|---|---|
| Images/s | 207 → 211 ; 215 → 215 ; 217 → 220 | 161 → 197 ; 198 → 204 ; 199 → 210 | 189 → 203 ; 207 → 210 ; 206 → 205 |
| Rendu par image, moyenne (ms) | 2,85 → 2,58 ; 2,68 → 2,44 ; 2,48 → 2,35 | 3,64 → 2,71 ; 2,84 → 2,53 ; 2,78 → 2,51 | 3,07 → 2,38 ; 2,65 → 2,36 ; 2,61 → 2,56 |
| Travail par image, moyenne (ms) | 3,84 → 3,62 ; 3,64 → 3,36 ; 3,39 → 3,24 | 5,09 → 3,90 ; 3,92 → 3,61 ; 3,85 → 3,50 | 4,30 → 3,44 ; 3,70 → 3,42 ; 3,68 → 3,66 |
| Images ordinaires tenues en un rafraîchissement (240 Hz) | 94 → 96 % ; 96 → 97 % ; 98 → 98 % | 75 → 93 % ; 93 → 96 % ; 93 → 97 % | 87 → 97 % ; 96 → 97 % ; 96 → 96 % |
| Fil d'affichage occupé | 79 → 77 % ; 78 → 72 % ; 74 → 71 % | 82 → 77 % ; 78 → 74 % ; 76 → 73 % | 81 → 70 % ; 77 → 72 % ; 76 → 75 % |
| Macro-ticks publiés par seconde | 6,0 → 6,0 (trois fois) | 17,9 → 18,0 ; 18,0 → 18,0 (deux fois) | 34,6 → 35,9 ; 35,1 → 35,9 ; 35,5 → 35,5 |

- **À ×1 : le rendu d'une image coûte 5 à 10 % de moins** (les trois paires dans le même sens), le fil d'affichage est moins occupé (71 à 77 % contre 74 à 79 %). Les images par seconde bougent peu (0 à +2 %) : à 207–220 images/s, l'affichage à 240 Hz est presque atteint et le gain se lit dans le temps laissé libre.
- **À ×3 : −10 et −11 % sur le rendu d'une image dans deux paires**, +3 et +6 % d'images par seconde ; la première paire (−26 %, 161 → 197 images/s) a son passage témoin pris dans un moment plus chargé et ne compte que pour le sens.
- **À ×6 : les trois paires dans le même sens, de −2 à −22 %** sur le rendu d'une image ; le débit ne recule dans aucune (34,6 → 35,9 ; 35,1 → 35,9 ; 35,5 → 35,5).
- **La cible de l'axe C (≥ 200 images/s à ×1 sur Yes) est tenue dans les six passages de cette série**, avec et sans le lot (207 à 220), machine au calme : c'est le neuvième lot qui l'atteint, celui-ci ajoute de la marge. Machine chargée, rien n'est établi.
- Le gain ne dépend pas de la vue (les blocs étaient parcourus où que soit la caméra). Il disparaît en proportion de la neige posée : une carte entièrement enneigée parcourt de nouveau tous ses blocs, comme avant.

**Rien ne change dans l'image.**

- Sans neige (`snow-verify-probe.js`, Yes tel quel) : sur 3 348 images à ×1, toute ligne est masquée et toutes les matrices des blocs et des lignes restent l'identité. En pause, l'image de 1 440 × 1 000 est lue lignes telles que la couche les tient, puis toutes les lignes montrées (ce que le rendu parcourait avant), en alternance : neuf bascules sans aucun pixel du monde différent (une lecture diffère de 218 pixels dans le rectangle du compteur d'images).
- **Avec de la neige** (`snow-verify2-probe.js`) : Yes n'en porte pas pendant la mesure, la sonde en pose donc elle-même. En pause, la couche reçoit une copie du monde appliqué dont 2 706 cases autour du centre de la vue sont enneigées (le monde du jeu n'est pas touché). Résultat : 6 lignes montrées sur 16 et 26 blocs enneigés, exactement ceux attendus, chaque bloc avec son nombre de boîtes, 114 objets parcourus (contre 258 avant le lot, quelle que soit la neige), aucune matrice déplacée. La neige est à l'écran (449 010 pixels diffèrent de l'image sans neige, 19 blocs dessinés dans la passe principale). **Neuf bascules lignes rangées / toutes montrées sans aucun pixel du monde différent**, 19 blocs dessinés dans les deux cas (une lecture diffère de 319 pixels dans le rectangle du compteur d'images). Le monde appliqué redonné, la couche se vide (aucune ligne montrée, 18 objets parcourus) et l'image sans neige revient.

**Ce qui a été recensé et laissé.** Les uniformes (`uniform-census-probe.js`, `uniform-owner-probe.js`) : 1 316 valeurs comparées par image ; les groupes d'objet sont mis à jour 58 fois et renvoyés 21 fois par image, les groupes de rendu 31,6 fois et renvoyés 25 fois (un par programme, 40 en tout). Ce qui change à chaque image vient de la lumière du jour (couleur et position du soleil) et des horloges d'animation. Ranger les horloges dans un groupe partagé et faire avancer la lumière à 60 Hz ne retirerait que les envois (≈ 0,7 % du fil d'affichage) : la comparaison valeur par valeur est dans Three.js et reste. Les appels de rendu par image (`scene-census-probe.js`, `camera-census-probe.js`) : scène principale, composition du fond de pièce, composition de l'interface, deux transformations de sortie, plus 0,28 passe d'ombres et 0,26 fond de pièce avec son flou ; fondre le fond de pièce ou l'interface dans la passe principale changerait l'ordre des mélanges (risque d'un écart d'un niveau par pixel) pour ≈ 1,5 à 2,5 %. Les poses de la faune (5 % du fil d'affichage à ×1) : la couche planifie déjà ses emplacements et endort les ressorts au repos, pas de travail refait à l'identique. Dans les 337 objets encore visités par passe, 126 sont masqués (arrêt au premier contrôle) et 42 maillages du paysage sont écartés par le test de vue de Three.js : rien de comparable à la neige.

Tests : typage vert. Nouveau : `tests/snow-surface-rows.test.ts` (5 cas : seules les lignes qui portent de la neige sont parcourues, une ligne se vide et se remplit avec ses blocs ; une carte sans autorité de neige masque la couche, une autre taille de carte refait lignes et comptes ; la sentinelle de compilation montre sa ligne puis la rend, et une publication plus récente garde son état ; matrices fixes : les conteneurs établissent leurs blocs une fois et une mise à jour de la scène sans changement n'en parcourt aucun ; une boîte par case enneigée, à sa case). Suite des couches de rendu, des acteurs, des surfaces préparées, du rejeu et du compilateur statique : 259 fichiers verts sur 268 (1 462 cas, 1 445 verts). Les neuf autres : les mêmes 13 cas de comptes de sommets qu'aux lots précédents (cinq fichiers) et quatre dépassements du minuteur de 240 s dans le passage groupé (`wildlife-root-tweener297`, `wildlife-root-body-boundary297` et leurs deux portages 298, de 247 à 301 s quand ils tournent ensemble) ; `wildlife-root-tweener298-port`, seul nouveau venu de cette liste, passe rejoué seul en 212 s.

**Contrôle de présentation : qualifié, minage et abattage, un passage chacun.** Minage : 10 664 images, intervalle maximal 62,3 ms, 22 changements de vitesse ≤ 25,4 ms, aucun saut inexpliqué (deux départs de contact prouvés), aucune roche, aucun gel. Abattage : 10 701 images, intervalle maximal 34,5 ms, 22 changements de vitesse ≤ 30,5 ms.

**Pistes relevées pour la suite du rendu** (profil du build de ce lot à ×1, 215 images/s sous profil, 11 % du fil d'affichage libre) : passe principale 41,6 %, interface 6,1 %, passe d'ombres 5,5 %, fond de pièce 2,1 %. Dans le rendu, les dessins du chemin objet font 28,6 % (dont la mise à jour des liaisons 8,5 %) : les ≈ 25 dessins de la passe principale dont aucun flux ne change sont candidats au rejeu certifié, matière par matière (jusqu'à ≈ 8 %, le gros morceau restant). Ensuite : la passe de l'interface dessinée sans cible intermédiaire (≈ 2,5 %, à vérifier au pixel), un test plus serré des acteurs dans la passe d'ombres (≈ 1 %), la carte d'ombres statique conservée (axe C, point 3), les poses de la faune des espèces hors champ (≈ 1,5 à 2 % sur les 5 % de la couche), la soixantaine d'objets qui recomposent encore leur matrice locale (≈ 1 %). Hors rendu : l'application des publications ≈ 3,8 %, leur admission 3,2 %, le déplacement des colons 1,9 %.

**Publication du 7 décembre, à la demande de Saf.** Le commit `9d2e36c03` (schéma 548) est en production sur Cloudflare Pages : déploiement `207dee5c` ([site](https://elsewhere-cq7.pages.dev/), [déploiement immuable](https://207dee5c.elsewhere-cq7.pages.dev/)), projet `elsewhere`, branche `main`, à la place de `9b14217a` (commit `fa28a2649` du 5 décembre). Les dix lots de ce chantier y arrivent ensemble, avec les 16 commits qui les précèdent depuis la publication du 5 décembre (import 63 et schémas 545 à 548, premier raid, pas, perception de la beauté, retouches visuelles). Construit depuis une copie propre du commit (`git archive`) : typage complet (38 s) et build Pages (12 s) verts, 2 619 fichiers et 202 Mo, 38 fichiers envoyés et 2 579 déjà présents. Vérification : 14 réponses sur 14 identiques octet pour octet au build, sur l'adresse de production et sur celle du déploiement (page d'accueil, code principal, Worker de jeu, feuille de style, catalogue des sauvegardes, et les pages des assets et du lore derrière leur redirection canonique). Aucune mesure de performance n'est déduite de la publication : les chiffres de ce chantier viennent d'un build de mesure local, sur Yes.

## 4. Plan du chantier

Trois axes, dans l'ordre du ressenti. Chaque étape se mesure sur Yes aux trois vitesses avec les deux bancs.

**Axe A — publier ce qui change, à qui le regarde** (à-coups, puis débit du Worker)

1. Fait : ne plus revalider côté affichage ce que notre propre Worker a écrit.
2. Publications proportionnelles aux changements : sections stables non renvoyées (fait à toutes les vitesses, second et troisième lots) ; dossiers des colons et animaux envoyés quand un champ visible change, le reste à la demande (sélection, panneau ouvert) ou en rotation lente.
3. Application graphique proportionnelle aux changements, couche par couche, puis par budget d'image (aucun bloc de 20 à 30 ms). Adoption et application sont déjà dans deux images différentes (quatrième lot) ; l'adoption est passée à 6 à 16 ms, l'application reste à 15 à 35 ms. Sixième lot : quatre parcours entiers retirés et deux reconstructions du mobilier ramenées à leur changement (application −3 à −9 % à ×1, −13 à −25 % à ×3, −8 à −20 % à ×6, pire application à ×3 90 → 47 ms, machine chargée) ; il reste les acteurs recalculés à chaque monde, la réconciliation du compilateur statique à chaque application et le découpage par budget d'image. Septième lot : l'image de l'application n'est plus sautée (elle l'était à 16 applications sur 19 à ×6) et le premier rendu qui la suit envoie 0,8 Mo au lieu de 6,2 Mo à la carte graphique ; le temps pendant lequel l'écran garde la même image autour d'une publication baisse de 16 à 33 % à ×6 dans 7 paires sur 8 (machine chargée), sans gain d'images par seconde, et l'image qui porte l'application reste de 33 à 67 ms. L'application elle-même reste d'un seul tenant : la suite est une séparation préparer / valider dans les couches lourdes, puis les textures de teinte du sol et le cache de l'interface dans le premier rendu.
4. Côté Worker : journaux d'écriture à la place des comparaisons profondes (structures 2,2 %, apparence naturelle 3,5 %, copie des sections qui reste après le second lot) et arrêt des contrôles défensifs de nos propres données (fait pour les sections). Côté affichage, le même arrêt pour les paquets d'acteurs : fait au cinquième lot pour les tables des paquets de phase et le scellement des acteurs, avec la barre des colons, le rythme du guide des premiers jours et les clés de texte des poses d'animaux ; il reste `enrollFreshClone`, `validData` et les objets reçus hors acteurs. Fait au quatrième lot : l'horloge ordinaire des plantes n'est plus publiée.
5. Fait (troisième lot) : loisir, tenue et cargaison d'animal portés par le flux léger des acteurs ; il reste 0,3 publication dure par seconde à ×6.

Cible : aucune image de plus de 16 ms due à une publication ; publication ≤ 8 % du Worker à ×6.

**Axe B — simuler au rythme de RimWorld** (débit à ×3 et ×6)

1. Faune : promenade (5,5 %), recherche de nourriture, santé ; individus endormis ou en attente non parcourus.
2. Travail : planification déclenchée par les événements (fin de tâche, nouveau travail) au lieu d'un parcours par macro-tick.
3. Cadences de Core système par système, les plus lourds d'abord : rare (250), long (2 000), intervalle par individu (besoins 150), comme le code de Ludeon. C'est plus fidèle et divise le coût de dizaines de systèmes.

Cible : ×6 tenu sur Yes avec 30 % de marge (≤ 19 ms par macro-tick).

**Axe C — soumettre moins au GPU** (images par seconde ; à ×1 le rendu fait 79 % du travail du fil d'affichage)

1. Ne pas soumettre ce qui ne se voit pas. Huitième lot : les lots d'acteurs (faune, mécanoïdes) ne sont soumis à une passe que si un individu peut la toucher, l'anneau de sélection des colons se masque sans sélection ; 81,5 → 49,8 dessins par image sur le chemin objet à ×1 dans la vue du banc, rendu d'une image −7 à −28 % à ×1 (trois paires, machine chargée). Il reste le test de la passe d'ombres (une bête hors champ n'y sert que si son ombre atteint la vue : ≈ 3 dessins par image) et les poses de la faune recalculées à chaque image pour des espèces hors champ (4 % du fil d'affichage).
2. Rendre moins cher chaque dessin qui reste sur le chemin objet de Three.js (≈ 50 par image). Huitième lot : les quatre pages de végétation passent par le rejeu de commandes (à ×1). Neuvième lot : un dessin déjà vu ne refait plus les contrôles dont la réponse n'a pas changé (`DrawPreparationShortcut`, les deux passes ; rendu d'une image −7 à −13 % à ×1, trois paires), et le fond de la pièce n'est plus redessiné à chaque image (−4 à −8 % à ×1, trois paires). Dixième lot : les blocs de neige sont rangés par ligne de la carte et une ligne sans neige n'est plus parcourue (258 visites par passe et les quatre cinquièmes de la mise à jour des matrices de la scène en moins ; rendu d'une image −5 à −10 % à ×1, trois paires, machine au calme). Restent, par poids dans le profil du build final à ×1 : les dessins du chemin objet eux-mêmes (≈ 29 % du fil d'affichage, dont la mise à jour des liaisons 8,5 % : seul le passage des ≈ 25 dessins stables de la passe principale au rejeu certifié les retire), la passe de l'interface (≈ 6 %, dont son propre appel de rendu), la passe d'ombres (≈ 5,5 %), le parcours de la scène (≈ 5,4 %, 337 objets par passe) et ses matrices (≈ 1,7 %, une soixantaine d'objets qui recomposent encore leur matrice locale).
3. Ombres : carte statique conservée, acteurs redessinés seuls.
4. Si nécessaire : passes instanciées soumises directement en WebGPU.

Cible : ≥ 200 images/s à ×1 sur Yes. Tenue machine au calme depuis le neuvième lot (207 à 220 images/s dans les six passages du dixième lot, l'affichage à 240 Hz presque atteint) ; machine chargée, rien n'est établi.

### Repères relevés le 5 décembre pour les prochains lots

- **Le rythme des publications calmes suit leur coût** (`calmFullIntervalMs` : dix fois le coût côté Worker, entre 250 et 1 000 ms, 1 000 ms quand le Worker est saturé), et chaque macro-tick en demande une. À ×1 sur Yes il y en a donc 2,1 à 2,4 par seconde : les rendre moins chères les rend plus fréquentes, le coût par seconde au fil d'affichage ne baisse que si la publication devient proportionnelle aux changements.
- **À ×6, trois publications sur quatre étaient « dures »** et venaient de `residentActorSection` (tenue, loisir avec siège ou patient, cargaison d'animal : 42 sur 53 en 25 s). Traité par le troisième lot : ×6 est à 1,3 publication complète par seconde.
- **Chaque publication coûte 40 à 60 ms au fil d'affichage, en trois blocs** (corrigé le 6 décembre : l'adoption dans une image, une tâche d'interface, puis l'application dans une image suivante, sans rendu jusqu'au septième lot ; ce n'est pas une seule tâche). L'application (25 à 28 ms à ×3) est plate : une vingtaine de couches de 1 à 4 ms (faune 4,4 ms, colons 4 ms, ressources 3,6 ms, tas 2,3 ms, intentions 2 ms, structures 1,9 ms). La découper sans autre précaution montrerait un monde à moitié appliqué.
- **Un nouveau `InstancedMesh` reconstruit son programme** dans Three.js r186, même avec une matière déjà compilée (identifiant du maillage dans la clé, `RenderObject.getMaterialCacheKey`) : 90 à 100 ms pour la matière peinte. Toute couche qui crée des maillages en cours de partie doit réutiliser des dessins préparés, comme `AnimalCargoLayer282` depuis le quatrième lot.
- **Rendu à ×1** (64 % du fil d'affichage) : 40 % dans `_renderObjectDirect` pour les objets non rejoués, dont 14,4 % de mise à jour des liaisons (comparaison uniforme par uniforme), 5 % de nœuds, 4,4 % de recherche de l'objet de rendu ; 10 % pour la passe d'ombres, lancée depuis le rejeu. Le rejeu (`SourceCommandBundles`) n'accepte que les familles déclarées à `OwnedOpaqueRevisions435` (`box`, `timber`, `static-page`) ; il sait déjà rejouer un objet dont les uniformes restent vivants (`liveObjectInputs`). Compteurs utiles : `opaque.rejectedPlans`, `commandDiagnostics.rejects` (28 refus `program:resource-not-declared` en 15 s à ×6).
- Outil : `tmp/perf-radical/exp/subtree.mjs <profil> <fonction[:ligne]> <profondeur> <seuil %>` donne l'arbre d'appels sous une fonction d'un profil.

Plus tard, seulement si les mesures le demandent : colonnes partagées en mémoire (`SharedArrayBuffer`) pour l'état chaud des acteurs, rendu dans un Worker, noyaux Rust/WASM pour un calcul devenu dominant (aucun ne l'est aujourd'hui).

### Simulation, 22 décembre : coûts de terrain, climatiseurs, comparaison des publications

- **Coûts de terrain** (`furniture-travel.ts`). Quand les recherches de chemin alternaient entre un marcheur, un canard et un canard en vol, chaque couche refaisait toute la carte à chaque changement de case. Chaque couche garde maintenant la liste des cases changées depuis sa dernière lecture (au plus 8 192, sinon relecture complète). Profil de Yes à ×1, 20 s de jeu : 669 ms avant, 3 ms après.
- **Climatiseurs** (`cooler.ts`). La case bloquée devant et derrière l’appareil se lit dans l’index des bâtiments au lieu de reconstruire toutes les emprises à chaque pas.
- **Comparaison des publications** (`snapshots.ts`). Les champs simples des piles et des bâtiments se comparent sur place, sans appel récursif ni contrôle de présence en double.
- **Chargement d’une partie** : Yes au schéma courant passe d’environ 3,6 s à 2,3 s (moteur seul, passages alternés, sauvegarde réécrite identique au bit près). Le gel en profondeur des 1,3 million d’objets de la planète reste dans les tests, où il attrape une écriture interdite ; en partie, seuls les conteneurs sont gelés. Les colonnes de la planète et l’étape d’origine d’une ancienne sauvegarde passent par la lecture réservée aux textes décodés, le parcours des chantiers n’est plus refait deux fois sur le même objet, et un couchage d’animal ne reconstruit plus l’emprise de tous les bâtiments.
- **Migration d’une ancienne sauvegarde** : le contrôle des cases (brouillard, minerais, murs et sols lissés) lit directement les tableaux décodés et n’alloue plus rien pour un champ absent. Une étape de migration de la colonie V88 passe d’environ 230 à 160 ms aux schémas récents ; la comparaison complète des migrations passe (9 sur 9).
- **Lectures répétées** : l’index de la maladie des cultures suit les plantes ajoutées et retirées au lieu de relire toute la carte ; la politique vestimentaire est vérifiée une fois par choix au lieu d’une fois par vêtement ; la qualité d’une pièce écarte d’abord les bâtiments éloignés ; les quotas d’abattage se comparent sans texte intermédiaire. Sur le dernier profil de Yes à ×1, ces quatre postes pesaient ensemble environ 450 ms pour 20 s de jeu ; le gain n’a pas encore été remesuré.
- **Message du Worker vers l’affichage** (`resident-auxiliary-sections.ts`, `resident-actors-section.ts`). Une phase partielle n’envoie plus les colonnes d’acteurs ni les sections annexes restées identiques : elles gardent leur révision et l’affichage réutilise les siennes. Sur Yes à ×1, le message de phase passe de 210 à 98 Ko et sa copie de 4,5 à 5 ms à 1,6 ms, environ 1,8 fois par seconde ; la part des acteurs passe de 91 à 103 Ko à 25 Ko. Mesure du message seul, pas du temps d’image par paires.
- Résultats identiques : ces changements ne touchent aucune règle. Le gain d’ensemble en jeu n’a pas encore été mesuré par paires sur une machine au repos.

## 5. Refaire les mesures

```
node_modules/.bin/esbuild scripts/perf-worker-run.ts --bundle --platform=node --format=esm --outfile=tmp/perf-radical/worker-run.mjs
node tmp/perf-radical/worker-run.mjs tmp/perf-radical/yes.json 6 20 5        # vitesse, secondes, chauffe ; PROFILE=fichier.cpuprofile

node scripts/perf-client-publication-config.mjs tmp/perf/vite.perfbuild.config.mjs tmp/perf-radical/vite.c2.config.mjs
PERF_ROOT=E:/Code/RimWorld PERF_OUT=E:/Code/RimWorld/tmp/perf-radical/build npx vite build --config tmp/perf-radical/vite.c2.config.mjs
PERF_LOCAL_BUILD=E:/Code/RimWorld/tmp/perf-radical/build node scripts/perf-client-publication.mjs 5391 /yes.json 15 1,3,6 tmp/perf-radical/client.json   # PROFILE=1 pour un profil
node scripts/perf-client-publication-summary.mjs tmp/perf-radical/client.json
# Sonde de page : PERF_PAGE_PROBE=<fichier.js> (script injecté ; le résultat de window.__probe() est rangé par vitesse dans le rapport) ; PERF_SCREENSHOT=<fichier.png> (capture après chaque vitesse)
# Sondes du sixième lot, sous tmp/perf-radical/exp/ : apply-probe.js (étapes de l'application), furn-probe.js (reconstructions du mobilier, lues par furnpairs.cjs), verify-probe.js (recalcul complet après chaque mise à jour) ; applydist.cjs donne la distribution des applications d'un rapport
# Septième lot : imagegaps.cjs <passages> (intervalles entre images dessinées et trou d'image par application, depuis un rapport ordinaire) ; image-probe.js lu par imageprobe.cjs (préparations des surfaces) ; render-probe.js lu par renderprobe.cjs et uploads.cjs (premier rendu après une application : envois par tampon, textures, dessins) ; gpu-verify-probe.js (relit les tampons de la carte graphique et les compare à la mémoire) ; source-change-probe.js (ce qui change dans les sources de végétation et les plages en attente des pages)
# Huitième lot : rendercost.cjs <passages> (images/s, travail et rendu par image, part des images ordinaires tenues en un rafraîchissement) ; draw-census-probe.js (dessins du chemin objet par passe, espèces dans la vue) ; cull-verify-probe.js (chaque refus d'un lot d'acteurs vérifié contre les poses de la couche, pixels avec et sans tri) ; replay-verify-probe.js (dessins restants du chemin objet, compteurs du rejeu, pixels rejeu actif / coupé) ; opaque-probe.js (refus du rejeu et leur motif)
# Neuvième lot : renderparts.cjs <profil> (part de chaque passe du rendu : principale, ombres, fond de pièce, interface, et dans chacune le chemin objet, le rejeu, la liste) ; live-census-probe.js (pour chaque dessin du chemin objet : sa passe, s'il est vide, si ses flux changent) ; shortcut-verify-probe.js (compteurs du raccourci par image, dessins restés sur le chemin natif, pixels raccourci actif / coupé avec découpes des zones différentes) ; gpu-verify-all-probe.js (tampons de la carte graphique de tous les maillages relus et comparés à la mémoire)
# Dixième lot : scene-census-probe.js (appels de rendu par image, objets par scène), scene-census2-probe.js (par sous-arbre de la scène : objets, matrices recomposées, coût mesuré de sa mise à jour), scene-census3-probe.js (objets visités par passe, par famille, et lesquels sont dessinés), uniform-census-probe.js et uniform-owner-probe.js (groupes d'uniformes comparés et renvoyés par image, et par quel dessin), camera-census-probe.js (dessins des autres caméras), snow-verify-probe.js (lignes de neige : invariants à chaque image, pixels lignes rangées / toutes montrées), snow-verify2-probe.js (la même chose avec de la neige posée dans la couche, en pause)
# Ramasse-miettes du fil d'affichage : PERF_GC=1 (phases, plus longs ramassages, piles d'allocation), PERF_GC_LIVE=1 (objets encore vivants)
PERF_GC=1 PERF_LOCAL_BUILD=E:/Code/RimWorld/tmp/perf-radical/build node scripts/perf-client-publication.mjs 5391 /yes.json 75 6 tmp/perf-radical/client-gc.json

# Barre des colons, pixels retenus contre dessin complet (quatre variantes)
npx playwright test tests/integration/native-colonist-raster-379.spec.ts

# Contrôle de présentation, une moitié à la fois (le serveur de développement doit tourner sur 5173)
HARVEST_BROWSER=chrome HARVEST_VERIFY=1 HARVEST_VERIFY_SPEED=1 HARVEST_SWITCHES=1 HARVEST_INITIAL_SPEED=1 HARVEST_SPEEDS=6,1,3 HARVEST_SECONDS=45 HARVEST_ACTIONS=mine node --experimental-transform-types scripts/harvest-sync-bench.mjs verification   # puis HARVEST_ACTIONS=chop
```

La sauvegarde convertie (`tmp/perf-radical/yes.json`, copiée à la racine du build de mesure) et les rapports restent sous `tmp/`, jamais dans le dépôt.
