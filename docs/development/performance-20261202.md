# Performance du client et de la simulation — 2 décembre 2026

## `codex-perf60` · Coût du Worker à ×6 aux Forges

Témoin `d529dcd78`, qui intègre les deux commits rebasés de perf59. Le seul contrôle préalable à l’alternance Chrome sur les trois builds gelés de Yes a trouvé 0,52 Gio libres pour un seuil de 4,25 Gio. Aucun navigateur de mesure n’a été ouvert. L’écart à ×1 après la reprise reste indéterminé.

Le profil préliminaire aux Forges à ×6 couvre deux blocs de 36 macro-tics après 96 demandés pour l’échauffement. Le Worker est empaqueté par esbuild sans `--keep-names`. Le CPU instrumenté donne 64,22 ms par macro-tic, dont 42,79 ms murales de simulation et 17,13 ms de préparation de publication hors clonage. Les temps de sous-systèmes s’imbriquent et ces mesures sous Node ne donnent pas un débit du client.

| Poste profilé, ms par macro-tic | Les Forges | Yes |
|---|---:|---:|
| Faune, promenades comprises | 6,45 | 8,58 |
| Planification | 4,04 | 1,91 |
| Champs pondérés, tous appelants | 2,49 | 2,07 |
| Lignes d’acteurs des phases | 3,41 | 1,49 |
| Encodage binaire des phases | 3,34 | 1,45 |
| Sections auxiliaires | 2,73 | 2,11 |
| Capture des dépendances des acteurs | 2,23 | 1,75 |
| Apparence naturelle | 1,99 | 0,45 |
| Préparation différentielle du prédécesseur | 1,32 | 2,39 |
| Clonage de transport | 1,14 | 1,08 |
| Acteurs des sections résidentes | 1,01 | 0,88 |

Les parcours d’alias et la reprise du prédécesseur prennent 0,52 et 0,42 ms. Dans le profil V8, la copie récursive `copyFrozenData297` occupe 104 ms sous la préparation des phases sur les 72 macro-tics. L’essai remplace l’ensemble des objets en cours par les ancêtres indexés selon la profondeur. Chaque appel ne consulte que les parents actifs. Les occurrences partagées entre branches sont copiées séparément, comme auparavant.

Sur Yes, les blocs homologues donnent 49,49 ms de CPU, 34,90 de simulation et 11,70 de préparation hors clonage. La recherche d’alias prend 0,65 ms dans la préparation du prédécesseur. Les promenades représentent 2,26 ms aux Forges et 1,83 sur Yes.

Le témoin A/A aux Forges compare huit paires de blocs de 36 macro-tics. Le CPU par macro-tic varie entre 57,72 et 71,61 ms selon le bloc. Son écart apparié va de −2,61 à +3,06 ms, avec une médiane à −0,64 ms. Les différences des moyennes des quatre blocs de chaque ordre sont de −0,32 et −0,53 ms. Le banc tient la même charge logique et compare les fronts, les types de paquet et les empreintes des sauvegardes. La garde exige 3,25 Gio libres avant chargement et 2 Gio pendant les blocs. Deux départs du profil ont été refusés à 2,39 et 0,65 Gio libres. Le troisième a abouti. L’A/A a repris avec les bras valides après un refus entre les deux ordres.

L’essai sur les copies d’acteurs passe 22 tests ciblés, dont `shallow-water-v403`, avec un seul worker. Les empreintes de sauvegarde correspondent dans le banc. La préparation change de +0,17 ms en A/B et de −0,41 en B/A, dans la variation de mesure. Le CPU total augmente dans les deux ordres. L’essai est retiré.

| Les Forges, écarts de CPU appariés en ms par macro-tic | A/B, médiane [étendue] | B/A, médiane [étendue] |
|---|---:|---:|
| Deux témoins A/A | 0,00 [−2,58 à +1,31] | −1,28 [−2,61 à +3,06] |
| Copie avec la pile d’ancêtres | +1,07 [−3,06 à +4,36] | +0,01 [−5,67 à +6,94] |

Dans l’encodeur, l’échantillonnage V8 relève 37 échantillons sur la construction des signatures textuelles et la recherche du numéro de forme. Le second essai essaie d’abord la dernière forme du même nombre de clés dans le paquet. Il compare toutes les clés dans l’ordre et repasse par le dictionnaire ordinaire lors d’un écart. La représentation et les contrôles des valeurs restent intacts, y compris le refus de deux signatures identiques contenant des clés distinctes à cause du séparateur NUL. Les 44 tests ciblés passent avec un seul worker, dont la preuve historique de capture et le nouveau cas de collision.

L’isolat reprend 96 phases déjà capturées aux Forges au lot 47, avec 2 625 572 octets dans les colonnes transférées. Les dictionnaires, le message et les buffers correspondent pour chaque phase. Sur huit paires par ordre, le CPU médian de l’encodage passe de 1,141 à 0,977 ms par phase en A/B et de 1,283 à 0,956 en B/A. Les écarts appariés donnent −0,184 [−0,242 à 0,000] et −0,284 [−0,490 à −0,078] ms. L’A/A donne +0,061 [−0,125 à +1,016] ms, et le B/B −0,040 [−0,125 à +0,083] ms. Cette mesure isole l’encodeur sur un corpus historique.

Le bras candidat du Worker complet est interrompu à 1,85 Gio libres après un bloc. Seul le bras témoin a abouti. Les sept contrôles de la confirmation fraîche trouvent 1,72 à 2,97 Gio libres pour un seuil de 3,25. Le gain de l’isolat reste donc à qualifier à l’échelle du Worker. L’essai est retiré, y compris le test et l’empreinte de sa version de l’encodeur. Les deux essais étant retirés, cet arbre de production est identique au témoin et aucun nouveau rejeu strict sur les deux colonies n’a été exécuté. Les profils, mesures, journaux de garde et patches sont conservés dans `tmp/perf-20261202/perf60/`. Les promenades et les lignes d’acteurs restent les premiers sous-postes mesurés dans la faune et la préparation de phases.

## `codex-perf59` · Reprise sur Yes et boucle humaine du Worker

La machine a redémarré vers 12 h 57 pendant la première surveillance. La reprise utilise le tip `ef87e90d1`. Les deux intégrations de rendu entre les deux départs ne modifient pas les sources du Worker. La question historique à ×1 reste mesurée sur les trois builds gelés de perf58, avec 14 s de première pause, 50 s après la reprise et les mêmes alternances. Le garde vérifie 4,25 Gio libres avant Chrome et 1 Gio pendant chacune des deux fenêtres. La file lance un seul banc lourd à la fois et donne priorité à Chrome lorsque sa marge est atteinte.

### Reprise à ×1 sur Yes

La surveillance se termine à 16 h 01. Les 183 relevés hors fenêtre vont de 0,29 à 6,07 Gio libres. Sur huit lancements Chrome, trois chargements et quatre reprises ont été refusés par le garde mémoire. Cinq fenêtres de pause se sont terminées. Les quatre reprises interrompues avaient entre 0,62 et 0,99 Gio libres au moment de l’arrêt. À la suite des refus du premier bloc, le banc a commencé le bloc B/C/A. Il en a qualifié le premier bras, sans modifier la durée des fenêtres.

| Build | Reprises valides | Cadence ×1 | p95 ×1 | Marge minimale ×1 |
|---|---:|---:|---:|---:|
| Avant perf56, `a76f1529c` | 0/3 | — | — | — |
| Perf56, `b0d09fcff` | 1/3 | 192,4 i/s | 10,3 ms | 1,09 Gio |
| Perf57 intégré, `296d7e179` | 0/3 | — | — | — |

La fenêtre valide fait avancer 301 macro-tics. La pause de ce même bras donne 201,6 i/s et un p95 de 14,1 ms. Les états au début et à la fin de la reprise donnent le même nombre de pièces préparées et de largeurs mémorisées, sans appel de préchauffage pendant la reprise. Il manque toujours les témoins contemporains pour mesurer une dispersion par build ou attribuer la baisse historique. Les refus, durées et relevés mémoire sont dans `tmp/perf-20261202/perf58/` et `tmp/perf-20261202/perf59/memory.log`.

### Profil initial du Worker sous Node

Deux blocs de 36 macro-tics aux Forges, après 96 demandés pour l’échauffement, attribuent 47,02 ms par macro-tic à la simulation instrumentée et 19,63 à la préparation. La boucle humaine représente 18,90 ms inclusives et 7,88 ms hors fonctions chronométrées. Dans ce total, cuisine 1,72 ms (1,37 exclusive), transport 1,42 (0,72), niveaux des besoins 1,38 (1,30) et recherche 0,91 (0,49). Le bloc météo, énergie et végétation représente 2,98 ms inclusives, dont la température et les surfaces 1,82 et l’énergie 0,66. L’échantillonnage V8 attribue à la flore spontanée 69 ms sur 72 macro-tics et à la capture des candidats de réservation sous la cuisine 22 ms sur la même durée.

Sur Yes, les deux blocs homologues donnent 37,09 ms de simulation instrumentée et 11,47 de préparation. La boucle humaine prend 9,59 ms inclusives et 2,56 hors fonctions chronométrées. Les niveaux des besoins prennent 1,13 ms, le transport 1,11, la cuisine 0,55 et la recherche 0,20. Le bloc météo, énergie et végétation prend 1,32 ms, dont la température et les surfaces 0,76 et l’énergie 0,30. Le premier profil de Yes a été écarté à 0,91 Gio libres en fin de bloc. Le contrôle avant la première tentative de profil des Forges avait expiré à 1,24 Gio avant le redémarrage.

Le calcul des régions de pièce déclenche une visite complète lors de sa première lecture. Un essai exploite les bornes exactes de 1 à 144 cases par région pour répondre sans visite lorsque le nombre de cases départage le seuil de 60 régions. Les 26 tests ciblés passent. Le profil n’attribue que 0,008 ms par macro-tic à ce calcul, cas déjà en mémoire compris. L’essai est retiré avant l’A/B et sa preuve locale est conservée dans `room-count-trial.patch`.

### Capture des candidats de réservation

Les tâches de replantation fournissent des lignes ordonnées. Le lecteur ne fait aucune insertion ou suppression dans cette liste lorsque l’acteur courant change. Le candidat conserve la capture dans le même ordre et les mêmes contrôles de source, de bornes et de vérification exhaustive. Il omet la `Map` d’ordinaux et le `Set` de présence dont seuls les acteurs ont besoin.

L’isolat Node utilise les listes des deux sauvegardes, 256 tâches aux Forges et 116 sur Yes. Les trois listes de candidats ont les mêmes identifiants dans le même ordre. En µs par reconstruction isolée, les écarts médians candidat moins témoin aux Forges sont de −10,2 en A/B et −12,5 en B/A, contre une étendue A/A de −4,8 à +10,9. Sur Yes, ils sont de −4,7 et −3,9, contre −4,7 à +4,7. Les résultats décrivent la reconstruction seule. Les 13 tests ciblés de réservation et cuisine passent avec un seul worker, y compris `shallow-water-v403`.

Le banc empaqueté aux Forges compare quatre blocs de 36 macro-tics dans chaque ordre, avec les mêmes fronts confirmés, types de paquet et empreinte de sauvegarde. Les écarts appariés par macro-tic sont présentés en médiane et en étendue.

| Les Forges, ms par macro-tic | A/A | A/B pour le candidat | B/A pour le candidat |
|---|---:|---:|---:|
| Capture des candidats | +0,019 [−0,032 à +0,166] | −0,008 [−0,041 à +0,024] | −0,015 [−0,027 à +0,146] |
| CPU total du Worker | +2,38 [−8,69 à +10,83] | +5,22 [−2,17 à +8,64] | −0,19 [−12,58 à +4,36] |
| Préparation des publications | +0,36 [−2,93 à +7,94] | +2,16 [−1,07 à +3,31] | −0,02 [−2,42 à +1,33] |

Le CPU montre le même écart médian de +5,21 ms dans l’ordre A/B entre deux bras du témoin qu’entre témoin et candidat (+5,22 ms). Le signal de l’isolat reste trop petit pour être séparé du bruit dans le Worker complet. La marge pendant les blocs valides n’est jamais descendue sous 2,26 Gio.

| Yes, ms par macro-tic | A/A | A/B pour le candidat | B/A pour le candidat |
|---|---:|---:|---:|
| Capture des candidats, premier passage | −0,005 [−0,039 à +0,012] | −0,053 [−0,084 à +0,010] | +0,022 [−0,001 à +0,099] |
| Capture des candidats, ordre de départ inversé | +0,018 [−0,009 à +0,055] | +0,014 [−0,020 à +0,032] | −0,013 [−0,136 à +0,009] |
| CPU total, premier passage | −1,06 [−4,78 à +2,58] | −7,38 [−19,97 à +0,42] | +1,75 [−4,36 à +5,19] |
| CPU total, ordre de départ inversé | +3,89 [−3,03 à +6,92] | +3,25 [−4,36 à +10,44] | −0,68 [−2,61 à +3,03] |

Sur Yes les deltas s’inversent, y compris dans la préparation des publications, qui suit les mêmes chemins. La médiane du CPU total ne montre pas de hausse reproductible dans les deux ordres. Les 32 paires de blocs de Yes ont gardé au moins 2,74 Gio libres. Les deux colonies ont donné les mêmes sauvegardes pour tous les bras du banc.

Le changement est retenu pour le coût retiré à la reconstruction aux Forges. L’effet reste indétectable à l’échelle du Worker. La version finale passe 11 tests ciblés avec `--maxWorkers=1`. Le rejeu strict compare les mondes confirmés, les messages, les sons, les paquets bruts et tous les octets de sauvegarde. Tout correspond sur Yes (204 macro-tics, 802 messages, 155 événements audio et 790 paquets bruts) et aux Forges (111 macro-tics, 689 messages, 457 événements audio et 419 paquets bruts). Aux Forges, les deux bras demandent 90 macro-tics pour profiter des créneaux mémoire courts. Le garde de 3,50 Gio et les vérifications exhaustives sont les mêmes dans chaque bras. Les relevés Node et les essais sont dans `tmp/perf-20261202/perf59/`.

## `codex-perf58` · Reprise à ×1 après la première pause de Yes

Trois builds figés à partir des états `a76f1529c` (A, avant perf56), `b0d09fcff` (B, perf56) et `296d7e179` (C, perf57 intégré). Les sources de `NativeStage.ts` incluses dans les cartes de source ont été comparées à chaque commit avant de copier les builds. Le reste de l’arbre produit est commun, y compris le Worker compilé (`72580fbb6894aaab…`). Le manifeste des empreintes est dans `tmp/perf-20261202/perf58/manifest.json`.

Le banc recharge le même Yes pour chaque bras, avec WebGPU natif, son et musique coupés, viewport 1 440 × 1 000 et cadrage d’ouverture vérifié au début et à la fin. Chaque bras mesure 14 s de première pause puis 50 s après la reprise à ×1. Les ordres prévus sont A/B/C, B/C/A et C/B/A. Le garde attend 4,25 Gio libres avant de lancer Chrome. Les chargements précédents ont parfois réduit la mémoire libre de plus de 3 Gio. Chaque fenêtre exige au moins 1 Gio libre, mesuré au début, à la fin et toutes les 750 ms. Les refus gardent leur motif et leurs relevés mémoire dans les JSON du banc.

La paire historique de 50 s donne 249,3 → 211,9 i/s et un p95 de 7,9 → 10,3 ms. Sa marge mémoire minimale passe de 2,67 à 0,70 Gio. Les compteurs de préchauffage restent stables après la reprise dans ces deux bras. Cette paire seule laisse ouverte la cause de l’écart. Le banc relève aussi les surfaces préparées, les tailles des caches, le tas JavaScript et les textures aux bornes des fenêtres pour vérifier une éventuelle rétention.

**État de la qualification.** Les 16 précontrôles ont expiré avec 0,39 à 2,23 Gio libres. Aucun navigateur de mesure n’a été lancé et aucune fenêtre chronométrée n’a été écartée. Les neuf reprises de 50 s restent en attente. Le résultat historique ne permet ni de retenir ni d’écarter un ralentissement. Le code produit est inchangé. Les sept tests de `native-prewarm-layout` et `shallow-water-v403` passent avec `--maxWorkers=1`.

Le lanceur `tmp/perf-20261202/perf58/run-rates.ps1` reprend au premier bras incomplet. `report.mjs`, dans le même dossier, affiche chaque refus et, pour les bras complets, la cadence, le p95, la marge mémoire et les compteurs relevés aux bornes des fenêtres.

## `codex-perf57` · Mise en page détachée et reprise à ×1 sur Yes

Le témoin intégré est `b0d09fcff`. Le bras historique reprend uniquement `NativeStage.ts` de `f72f0d3f0`, avant le cache de largeurs de perf56. Le candidat ajoute la conservation de la géométrie des panneaux détachés. Les trois builds sont figés, sur le reste des mêmes sources. Yes est converti en lecture seule avec `--ticks 0 --no-planet`. Le banc emploie Chrome WebGPU avec le cadrage d’ouverture, en 1 440 × 1 000, son et musique coupés. Il sert les fichiers locaux sans serveur.

Le plan de la page détachée est réutilisé tant que son objet, sa signature de tracé et l’état des polices correspondent. La signature tient compte de la taille, de l’échelle et du défilement. Les ancres de palette, dont la coordonnée verticale est recalée après la mise en page, passent par le calcul habituel. La peinture, les contrôles et les limites des tranches conservent le même parcours. La fin et l’annulation de la préparation retirent la référence au plan.

Les nouveaux tests reconnaissent la même géométrie entre deux tranches et forcent son recalcul quand le contenu, le viewport ou la disponibilité des polices change. Ils vérifient aussi le chemin de composition visible. Les 27 tests de huit fichiers passent avec `--maxWorkers=1`, dont `shallow-water-v403`. Les trois builds contiennent le même Worker, empreinte SHA-256 `72580fbb6894aaab…`.

### Qualification de la mise en page et des pixels

| Première pause, 14 s instrumentées | Témoin intégré → candidat |
|---|---:|
| Cadence / p95 | 224,6 i/s / 12,9 ms → 287,3 i/s / 9,7 ms |
| Préchauffage par image | 1,163 → 0,641 ms |
| Mise en page par image | 0,545 → 0,002 ms |
| Calculs de mise en page / tranches | 922 / 461 → 5 / 516 |
| Panneaux terminés pendant la fenêtre | 2 → 3 |

Au tic 1 230 575, avec le même cadrage et le compteur fixé à 200, les PNG de la carte en pause et des sept panneaux ont tous les mêmes octets. Le banc couvre Faune, Animaux, Travail, Planning, Assignations, Recherche et Architecte. La reprise du contrôle candidat a terminé la fenêtre avec au moins 2,15 Gio libres. La fenêtre candidate du premier passage de perf57 avait été écartée à 0,63 Gio. La marge mémoire avait alors aussi bloqué les autres tentatives avant lancement.

### Fenêtres sans profileur

Chaque bras recharge Yes et mesure 14 s en pause puis 50 s après la reprise à ×1. Le bras historique et le témoin intégré forment la première paire complète. La fenêtre active commence au tic 1 230 589 et avance de 301 macro-tics dans les deux bras.

| Bras | Pause, i/s / p95 | ×1, i/s / p95 | Marge mémoire minimale à ×1 |
|---|---:|---:|---:|
| Historique, avant perf56 | 213,6 / 20,5 ms | 249,3 / 7,9 ms | 2,67 Gio |
| Témoin intégré, perf56 | 283,6 / 15,4 ms | 211,9 / 10,3 ms | 0,70 Gio |
| Candidat perf57 | 314,8 / 8,0 ms | — | Fenêtre refusée à 0,58 Gio |

Une seconde pause de témoin a donné 273,2 i/s et un p95 de 15,8 ms, avant le refus de sa fenêtre active. La pause candidate valide termine ses sept panneaux pendant la fenêtre. Le témoin en termine deux dans les deux fenêtres. La direction témoin → candidat montre un gain en pause. L’ordre inverse sans profileur reste en attente.

Dans la paire historique → perf56, aucun appel de préchauffage ne survient pendant les 50 s à ×1. Le nombre de pièces préparées et les pixels de toile conservés restent fixes dans chaque bras. Les textures WebGPU mesurées passent de 196,53 à 196,09 Mio dans l’historique et de 200,20 à 199,75 Mio dans le témoin. Le tas JavaScript part de 169 et 908 Mio respectivement, puis converge autour de 385 Mio. Cette paire mesure une baisse à ×1 dans un bras proche du seuil mémoire. L’ordre inverse est nécessaire pour trancher.

Cette reprise a refusé quatre fenêtres sous 0,7 Gio libres, une en pause et trois à ×1. Deux chargements ont été refusés avant le chronomètre, à 0,61 et 0,16 Gio libres. Quinze précontrôles ont attendu leur délai sans ouvrir Chrome. La marge au dernier précontrôle était de 0,08 Gio. Les durées prévues ont été conservées à chaque reprise.

Le gain sur le travail de mise en page et l’identité des huit images sont acquis. Le candidat reste sur la branche. La dispersion de sa cadence en pause et la comparaison à ×1 restent à qualifier. Les 27 tests précédemment passés couvrent exactement le même code produit. Cette reprise modifie la note seule.

La branche principale a avancé par une note seule depuis le gel des builds. Les artefacts restent comparables et la branche de mesure garde sa base. Les builds figés, les mesures et les captures sont dans `tmp/perf-20261202/perf57/`.

## `codex-perf56` · Première pause après le chargement de Yes

Témoin `f72f0d3f0`. Yes est converti en lecture seule avec `--ticks 0 --no-planet`. Chrome 158.0.8127.89 utilise WebGPU natif sur AMD RDNA 1, en 1 440 × 1 000, son et musique coupés. Le client minifié et figé est servi par le routeur de fichiers du banc. Le cadrage orthographique du chargement est vérifié à chaque fenêtre. Les relevés RAF sans profileur et les traces CPU sont séparés. Les requêtes GPU échantillonnent un seul cadre à la fois après les mesures CPU.

| Témoin, quatre paires de 14 s sans profileur | Pause, images/s | ×1, images/s |
|---|---:|---:|
| Pause puis ×1, à l’ouverture | 243,5 | 255,6 |
| ×1 puis pause | 384,4 | 275,8 |
| ×1 puis pause | 302,3 | 225,9 |
| Pause puis ×1 | 421,1 | 236,6 |

Le rapport est inversé pendant la première fenêtre. Une fois la partie lancée et remise en pause, la pause tient un débit supérieur dans les trois autres paires. Le profil de 12 s reproduit cette distinction sous l’instrumentation (151,3 i/s en première pause, 195,1–222,1 à ×1, 282,5 en dernière pause).

| Diagnostic, coût moyen par image sauf GPU médian | Première pause | ×1 (deux fenêtres) | Dernière pause |
|---|---:|---:|---:|
| Vidage des admissions, dont adoption (ms) | 0,003 (0) | 0,291–0,327 (0,177–0,197) | 0,003 (0) |
| Corps de la scène, dont soumission (ms) | 3,35 (2,84) | 3,43–4,02 (2,79–3,20) | 2,52 (2,10) |
| Rafraîchissement du HUD par `renderState` (ms) | 0 | 0,093–0,094 | 0 |
| Acteurs hors soumission (ms) | 0,327 | 0,333–0,409 | 0,282 |
| Surfaces / effets / étiquettes (ms) | 0,015 / 0,027 / 0,002 | 0,015–0,017 / 0,030–0,041 / 0,003 | 0,013 / 0,018 / 0,003 |
| Préchauffage des panneaux, profil CPU (ms) | 2,63 | 0 | 0,60 |
| Dessins | 71,1 | 82,0–83,4 | 72,1 |
| Soumissions d’ombre | 0 | 0,255–0,293 | 0 |
| Écritures de tampons | 2,01 | 97,3–101,7 | 0,007 |
| Écritures de texture / copies d’image externe | 0 / 0,184 | 0,070–0,095 / 0,023 | 0 / 0,185 |
| GPU passage principal / autres (ms) | 2,38 / 0,35 | 1,36–1,72 / 0,26–0,29 | 1,13 / 0,21 |

Onze passages d’ombre sont mesurés par requête GPU à ×1. Leurs durées s’étendent de 0,165 à 0,380 ms. Le profil de soumission CPU et les compteurs d’upload ci-dessus couvrent les images hors requêtes GPU.

Les appels du préchauffage occupent 4,77 s dans le premier profil de 12 s. La mesure Canvas des textes et la préparation de ses arguments cumulent environ 1,42 ms par image en temps propre échantillonné. Chaque tranche rejoue la mise en page depuis le début et peut remesurer les mêmes textes avant le premier contrôle de délai. La reprise de la simulation suspend ce travail de la fenêtre détachée. Le cache d’ombres réutilise la carte dans toutes les images de pause mesurées.

### Réemploi des mesures de texte

Chaque fenêtre détachée réemploie les largeurs exactes déjà mesurées pour le même texte, le même corps et la même graisse. Le cache suit l’objet page, la révision de la police et la promesse de disponibilité des polices du navigateur. Une police en cours de chargement repasse par la mesure Canvas. Fin et annulation de la préparation libèrent le cache. Les fenêtres visibles suivent leur mise en page ordinaire.

| Première pause instrumentée, 14 s | Témoin → candidat |
|---|---:|
| Coût du préchauffage par image | 1,835 → 1,041 ms |
| Coût moyen d’une tranche de préchauffage | 13,55 → 7,24 ms |
| Appels Canvas à `measureText` dans le préchauffage, par image | 632,36 → 0,11 |
| Temps dans ces appels Canvas, par image | 0,493 → 0,001 ms |
| Fenêtres détachées terminées dans la fenêtre | 2 → 2 |
| Dessins visibles par image | 71,09 → 71,11 |
| Soumissions d’ombre par image | 0 → 0 |
| Cadence instrumentée | 206,2 → 234,5 i/s |

Au tic 1 230 575, deux captures à 1 440 × 1 000 ont les mêmes octets PNG entre bras. Le compteur FPS affiche 200 dans les deux bras pendant les captures de contrôle. Carte en pause `43b05e882c44a9f3…`, panneau Faune ouvert `b24f98f443119d85…`. Le paquet Worker compilé a la même empreinte SHA-256 `72580fbb6894aaab…`. Le typage et 25 tests sur sept fichiers passent, avec `--maxWorkers=1`, dont `shallow-water-v403`, les panneaux, les entrées et l’échelle de l’interface.

### Qualification sans profileur

Chaque bras recharge Yes, attend environ cinq secondes après l’admission puis mesure 14 s en pause et 14 s à ×1. Les flèches vont du témoin au candidat dans les deux ordres.

| Ordre | Pause, i/s | Pause, p95 / max (ms) | ×1, i/s | ×1, p95 / max (ms) |
|---|---:|---:|---:|---:|
| A/B | 234,7 → 256,8 | 15,5 / 54,6 → 11,9 / 58,1 | 272,9 → 231,7 | 6,6 / 25,5 → 8,0 / 41,7 |
| B/A | 223,2 → 235,0 | 16,1 / 41,0 → 13,1 / 55,4 | 225,8 → 215,5 | 9,3 / 31,0 → 9,0 / 41,6 |

En première pause, le candidat gagne **11,8 à 22,1 i/s** et le p95 baisse de **3,0 à 3,6 ms**. Les intervalles dépassant 50 ms évoluent de 2 à 1 et de 0 à 1 en pause. Aucun ne dépasse 100 ms. Les quatre fenêtres à ×1 après pause restent sous 50 ms et confirment 84 ou 85 macro-tics chacune. À ×1 après pause, le candidat a un débit inférieur dans ces deux paires.

Le contrôle complémentaire part directement à ×1. Dans le même chargement, le banc alterne la fonction de mesure du texte du témoin et celle du candidat, quatre fois 8 s. Il donne **244,4 → 265,1 i/s en A/B**, **266,7 → 255,6 en B/A**, avec **zéro appel aux deux fonctions** dans les quatre fenêtres. L’écart à ×1 après reprise reste à vérifier sur des fenêtres plus longues et aussi calmes. Le contrôle direct écarte un coût par image de la mesure de texte à ×1 avec la carte seule.

Un profil a été refusé avant ouverture de Chrome à 1,59 Gio libres. La première paire B/A a été reprise après la descente du témoin à 0,45 Gio pendant la fenêtre en pause. Le contrôle instrumenté à ×1 a été écarté à 0,51 Gio. Les compteurs et les captures de sa fenêtre en pause, encore à 1,53 Gio ou plus, restent valides. Un essai directement à ×1 a aussi été interrompu à 0,37 Gio et une reprise n’a pas atteint le seuil de lancement relevé à 6 Gio. Une marge accrue a permis la reprise B/A complète et le contrôle direct dans un seul chargement.

La trace écarte l’hypothèse des ombres redessinées à chaque image. La mise en page et les pièces de la fenêtre détachée sont encore parcourues à chaque tranche. Le coût restant du préchauffage dans le contrôle candidat est de 1,04 ms par image de première pause. Les profils et données brutes sont dans `tmp/perf-20261202/perf56/`.

## `codex-perf55` · Ventilation des allocations et survie dans le Worker

Témoin `066530569`, Worker empaqueté à ×6 sous Node 24.22.1. Deux blocs successifs de 72 macro-tics après 96 d’échauffement par colonie, allocation du tas JavaScript échantillonnée à 64 Kio en moyenne, objets récupérés inclus. La source et la pile d’appel attribuent chaque octet échantillonné à une seule ligne. Les chemins de simulation ont priorité sur les producteurs d’affichage qu’ils appellent. Le clonage du canal simulé est séparé du produit. Les tampons externes sont hors de ce total.

### Classement des allocations

Les postes nommés couvrent **87,6 à 87,9 % aux Forges et 91,3 à 91,9 % sur Yes**, même en excluant les lignes « Autres », le coût du banc non attribué et la frontière macro résiduelle. Les étendues des deux blocs sont en Mio par macro-tic.

| Système ou section | Les Forges | Yes |
|---|---:|---:|
| **Total échantillonné** | **17,07–19,31** | **11,63–11,73** |
| Encodage des phases | 1,79–1,85 | 0,58–0,62 |
| Faune | 1,13–1,90 | 1,49–1,55 |
| Captures et colonnes des acteurs | 1,37–1,44 | 0,51–0,57 |
| Mouvement et contacts physiques Core | 1,13–1,19 | 0,63–0,70 |
| Index de piles, ressources et stock | 0,98–1,02 | 0,37–0,46 |
| Prédécesseur et vérification des sections | 0,87–1,06 | 1,69–1,73 |
| Chantiers, toits, factures et cultures | 0,77–1,11 | 0,45–0,49 |
| Planification | 0,87–0,96 | 0,31–0,82 |
| Section de saleté | 0,69–0,89 | 0,37–0,38 |
| Dépendances des acteurs | 0,77–0,80 | 0,53–0,60 |
| Projection de campagne et propriétaires | 0,69–0,88 | 0,30–0,33 |
| Besoins, pensées, vêtements et entretien | 0,57–0,62 | 0,63–0,79 |
| Âge, repos et réconciliation animale | 0,45–0,57 | 0,67 |
| Propriétaires, social et prisonniers en simulation | 0,37–0,51 | 0,09–0,11 |
| Température, énergie et lumière | 0,41–0,45 | 0,47–0,52 |
| Pistes et section de mouvement | 0,41–0,43 | 0,18–0,19 |
| Champ et files de navigation | 0,20–0,28 | 0,12–0,14 |
| Collecte audio | 0,18–0,26 | 0,07 |
| Capture d’apparence naturelle | 0,17–0,22 | 0,04–0,07 |
| Clonage du canal simulé | 0,18–0,19 | 0,13–0,14 |
| Entretien des ressources et transport | 0,12–0,15 | 0,01–0,03 |
| Publication des structures | 0,10–0,16 | 0,05–0,06 |
| Cartes et campagne en simulation | 0,12–0,14 | 0,10 |
| Santé humaine | 0,08–0,09 | 0,19–0,23 |
| Sections ressources et piles | 0,07–0,09 | 0,03 |
| Travaux et températures des Fulls | 0,07 | 0,01 |
| Météo, incidents et raids | 0,01 | 0,01 |
| Frontières macro et réconciliations résiduelles | 1,51–1,53 | 0,45–0,56 |
| Autres lignes du snapshot | 0,37–0,57 | 0,20–0,21 |
| Autres sections du Full | 0,00 | 0,12–0,16 |
| Autres coûts du Worker | 0,21–0,23 | 0,10–0,12 |
| Banc, V8 et attribution absente | 0,00–0,02 | 0,00–0,02 |

### Promotions et objets retenus

Deux relevés séparés par colonie couvrent 144 macro-tics à partir du même tic d’échauffement. Le premier trace les collections V8 dans l’isolate du Worker et échantillonne les allocations en excluant les objets récupérés par une mineure. Une mineure forcée après la fenêtre écarte les temporaires qui n’avaient encore rencontré aucune mineure. Ce profil peut garder des objets récupérés par une majeure et des allocations directement placées en ancien espace. Le second commence avant le chargement, mesure le stock encore vivant après collecte complète au début et à la fin de la fenêtre, puis isole les nouveaux échantillons par leur ordinal. Les volumes échantillonnés donnent une attribution par lieu de création. La trace V8 mesure les promotions sans distinguer leur source objet par objet.

| Par macro-tic sur la fenêtre | Les Forges | Yes |
|---|---:|---:|
| Octets promus par les mineures, trace V8 | 0,80 Mio | 0,20 Mio |
| Octets recopiés dans la jeune génération par les mineures | 0,72 Mio | 0,29 Mio |
| Allocations du profil qui passent le filtre des mineures | 1,91 Mio | 0,61 Mio |
| Nouvelles allocations encore vivantes après la majeure forcée finale | 0,164 Mio | 0,066 Mio |

Aux Forges, les plus gros sites du profil de survie sont les captures d’acteurs (0,23 Mio par macro-tic), l’index des piles et les ressources (0,20), la faune (0,16) et les pistes de mouvement (0,12). Sur Yes, les captures d’acteurs (0,09), la faune (0,07), la planification (0,05) et les pistes (0,05) arrivent en tête. L’encodage des phases représente 1,79–1,85 Mio d’allocations aux Forges, dont environ 0,06 Mio passe le filtre des mineures. La majeure observée dans la trace profilée des Forges récupère environ 255 Mio d’objets en 93,6 ms. Elle est distincte du relevé A/A sans profileur.

Après collecte complète, le stock échantillonné des Forges passe de 271,5 à 276,3 Mio. Environ 181 Mio proviennent du chargement, dont 145 Mio des arbres et de la surface géographique hydratés. S’y ajoutent les copies du dernier snapshot (13 Mio), l’historique des mouvements (9 Mio) et les captures d’acteurs (6,5 Mio). Sur Yes, le stock passe de 63,7 à 68,4 Mio. Le chargement représente 16 Mio et l’historique des mouvements 9,6 Mio. La mesure directe de l’espace ancien V8 passe de 249,8 à 252,9 Mio aux Forges et de 51,8 à 53,9 Mio sur Yes. Les propriétaires principaux sont les données du monde chargé, les copies privées des encodeurs et les historiques bornés du mouvement. La comparaison de deux stocks sous horloge contrôlée ne caractérise pas leur croissance en partie longue.

Sur les premiers blocs A/A de 144 macro-tics hors profileur, les mineures coûtent 0,89–0,98 ms par macro-tic aux Forges et 0,34–0,38 ms sur Yes. Les majeures coûtent 0,47–0,59 ms aux Forges. Aucune majeure ne tombe dans les blocs chronométrés de Yes.

Le profil désigne la comparaison des lignes de saleté comme le plus gros site individuel encore éligible sur ces fenêtres. Le comparateur y alloue 0,28 à 0,37 Mio par macro-tic en descripteurs, au sein d’une section à 0,69–0,89 Mio. Les postes plus hauts sont soit déjà travaillés, soit répartis sur plusieurs producteurs physiques. L’essai ci-dessous vise les doubles lectures dans cette capture.

### Comparaison des lignes de saleté

Sur le World dont le Worker détient l’accès, la capture vérifie ensemble les champs stables et l’horloge de la ligne. Le premier passage a déjà validé la forme de la ligne et son identifiant. Le second examine la liste des clés dans leur ordre, relit chaque descripteur restant une fois et choisit entre ligne inchangée, horloge seule et copie intégrale. Le contrôle exhaustif sous `VERIFY_TERRAIN_CACHES` compare les deux décisions. L’encodeur ne garde que ses copies détachées.

Blocs de 144 macro-tics après 96 d’échauffement. Les flèches vont du témoin au candidat dans les deux ordres. Les allocations sont échantillonnées dans des passes séparées des mesures CPU et GC. Les valeurs sont par macro-tic.

| Témoin et ordre | Saleté (Mio) | Tas JS total (Mio) | Capture (ms) | GC mineures / majeures (ms) | CPU Worker (ms) |
|---|---:|---:|---:|---:|---:|
| Les Forges A/B | 0,833 → 0,719 | 18,19 → 17,70 | 1,195 → 0,980 | 1,038 / 0,497 → 1,023 / 0,624 | 46,549 → 44,590 |
| Les Forges B/A | 0,828 → 0,744 | 17,83 → 18,02 | 0,934 → 0,914 | 0,917 / 0,650 → 1,043 / 0,586 | 42,861 → 46,438 |
| Yes A/B | 0,392 → 0,331 | 11,47 → 11,34 | 0,439 → 0,355 | 0,375 / 0 → 0,360 / 0 | 27,563 → 26,361 |
| Yes B/A | 0,391 → 0,326 | 11,48 → 11,32 | 0,435 → 0,363 | 0,396 / 0 → 0,394 / 0 | 27,889 → 28,208 |

Aux Forges, la section alloue **0,084–0,114 Mio de moins** par macro-tic dans les deux ordres. Le total du tas évolue dans les deux sens. Les GC totaux passent de 1,540 à 1,652 ms et de 1,572 à 1,634 ms. Les écarts de CPU des premières passes A/A s’étendent de −6,069 à +3,257 ms et ceux de GC de −0,641 à +0,235 ms. Sur Yes la section alloue **0,061–0,065 Mio de moins**. Le CPU A/A varie de −0,667 à +2,604 ms et les GC de 0 à +0,045 ms.

Le garde à 2 Gio en cours de bloc a interrompu le B/A de la première confirmation aux Forges à 1,97 Gio libres. L’A/B terminé sur 72 macro-tics est passé de 1,032 à 0,834 ms de capture, de 0,969 à 0,938 ms de GC mineure et de 47,097 à 44,056 ms de CPU. Il est resté au-dessus de 4,8 Gio libres. L’A/A de même longueur réalisé juste avant donne des écarts CPU de −4,986 et +1,097 ms.

La reprise mesure deux blocs de 72 macro-tics successifs par bras, avec une seule charge et 96 macro-tics d’échauffement au début de chaque bras. Les valeurs sont en ms par macro-tic. Seules des mineures sont tombées dans ces blocs.

| Les Forges, reprise | Capture A → B | GC A → B | CPU Worker A → B |
|---|---:|---:|---:|
| A/B, bloc 1 | 0,959 → 0,808 | 1,029 → 0,978 | 48,181 → 50,333 |
| B/A, bloc 1 | 0,991 → 0,816 | 0,944 → 0,804 | 42,750 → 38,847 |
| A/B, bloc 2 | 1,172 → 0,985 | 0,975 → 1,057 | 47,958 → 48,181 |
| B/A, bloc 2 | 1,050 → 0,992 | 0,900 → 0,976 | 42,111 → 44,931 |

Le dernier A/A au même format donne −5,000 à +1,944 ms d’écart CPU en brut. Moyennés à poids égal entre A/B et B/A, les écarts CPU du candidat donnent +0,809 ms sur 144 macro-tics, puis −0,875 et +1,521 ms dans les deux blocs de confirmation. Les A/A ont une étendue de −2,438 à +1,625 ms avec le même calcul. Le premier B/A de 144 macro-tics a atteint +3,576 ms seul, au-dessus du plus grand écart brut positif A/A (+3,257 ms). Le signal ne se confirme pas dans les deux ordres. La comparaison est retenue pour la baisse reproduite de ses allocations et de son chronomètre sur les deux témoins. Les mesures globales restent trop dispersées pour attribuer un gain CPU ou GC au Worker entier.

Le bloc B/A interrompu est écarté et la confirmation a repris avec les mêmes gardes. Les passes concernent le Worker Node. Les descripteurs du codec de phase et les sections auxiliaires de Yes restent hors de l’essai. Les observations des dépendances des acteurs allouent encore 0,77–0,80 Mio par macro-tic aux Forges. Les captures d’acteurs restent le premier poste nommé du profil des objets qui survivent aux mineures.

### Exactitude

Rejeu strict mixte de 180 macro-tics demandés avec les contrôles exhaustifs actifs. Les révisions confirmées, les messages, les sons, les paquets bruts et les sauvegardes finales sont identiques octet pour octet.

| Témoin | Macro-tics exécutés | Mondes confirmés | Messages | Sons | Paquets bruts | SHA-256 de la sauvegarde, préfixe |
|---|---:|---:|---:|---:|---:|---|
| Yes | 204 | 65 | 802 | 155 | 790 | `dd953d4bc25d198c` |
| Les Forges | 193 | 54 | 1 020 | 895 | 753 | `410c61096ab99e51` |

Le typage passe. Les 64 tests ciblés passent avec `--maxWorkers=1` dans sept fichiers, dont `shallow-water-v403`, la capture et le transport de la saleté, les sections résidentes, le clonage natif et `fine-overfull-join297`. Le nouveau cas compare l’encodage du World détenu par le Worker à la lecture exhaustive pour une ligne stable, une horloge seule, le signe de zéro et une modification physique. Les mesures et les sorties de rejeu sont dans `tmp/perf-20261202/perf55/`.

## `codex-perf54` · Allocations des phases, de la faune et des sections auxiliaires

Témoin `8f15fe52b`, Worker empaqueté à ×6 sous Node 24.22.1. Un Worker est rechargé pour chaque bras et chaque comparaison isole le code de l’essai. Les profils V8 échantillonnent le tas JavaScript à 64 Kio en moyenne, y compris les objets récupérés. Ils sont séparés des blocs de chronométrage. La collecte qui stabilise le tas après l’échauffement est hors chronomètre. Le CPU mesure le fil Worker et le GC mesure la durée des pauses pendant les blocs. Les bornes de tic, les types de publication et les empreintes des sauvegardes sont comparés dans chaque banc.

### Codec de phases aux Forges

Un comptage séparé relève 525 689 puis 496 285 lectures de descripteurs sur deux blocs de 72 macro-tics. Les coordonnées au niveau des segments représentent environ 92 000 à 98 000 lectures par bloc. Viennent ensuite les champs des acteurs, les segments eux-mêmes et les éléments de tableaux.

Le premier essai lit les déplacements et leurs points à partir de la preuve d’identité des objets gelés du journal de mouvement. Le second reprend aussi la preuve des champs d’acteurs dont le producteur a construit et gelé chaque propriété propre. Les chemins génériques conservent leurs contrôles de descripteurs.

| Les Forges, moyenne par bloc ou paire | A/B, témoin → candidat | B/A, témoin → candidat |
|---|---:|---:|
| Segments seuls, allocations du codec (Mio/macro-tic, deux blocs successifs) | 1,85 et 1,72 → 1,85 et 1,73 | 1,91 et 1,78 → 1,84 et 1,77 |
| Segments et champs d’acteurs, allocations du codec (Mio/macro-tic) | 1,76 → 1,71 | 1,79 → 1,64 |
| Segments et champs d’acteurs, allocations des descripteurs du codec seules (Mio/macro-tic) | 0,65 → 0,54 | 0,69 → 0,53 |

| Les Forges, écarts candidat − témoin sur 144 macro-tics | A/B | B/A |
|---|---:|---:|
| Segments seuls, encodage (ms/macro-tic) | −0,15 | +0,12 |
| Segments seuls, GC total | +0,27 | −0,04 |
| Segments seuls, CPU du Worker | −2,83 | +0,97 |
| Segments et champs d’acteurs, encodage | +0,04 | +0,11 |
| Segments et champs d’acteurs, GC total | +0,02 | +0,13 |
| Segments et champs d’acteurs, CPU du Worker | 0,00 | +2,17 |

Le GC du premier essai passe de 1,37 à 1,65 ms en A/B et de 1,57 à 1,52 ms en B/A. Celui du second passe de 1,56 à 1,58 et de 1,50 à 1,63 ms. Les A/A contemporains donnent −3,36 et −0,12 ms de CPU, −0,15 et −0,003 ms d’encodage, et −0,25 et +0,66 ms de GC. La baisse d’allocation des segments seuls reste incertaine. Le second essai alloue moins de descripteurs. Son chronomètre d’encodage monte dans les deux ordres et le CPU total monte en B/A. Les deux essais sont retirés.

### Contacts alimentaires de la faune aux Forges

Le bloc ciblé de 72 macro-tics commence au tic Core 5 101 après 168 macro-tics d’échauffement. Il construit 103 705 occurrences de contacts par bras. Le premier essai réutilise les cellules de contact entre les passes de faune. Le second réutilise aussi le tableau des objectifs et parcourt les cinq offsets par indice. La même cellule peut figurer plusieurs fois dans la recherche à des ordinaux distincts. Les deux essais conservent cet ordre, les coordonnées, le classement des sources et le chemin reconstruit.

| Cellules seules, par macro-tic | A/B, témoin → candidat | B/A, témoin → candidat |
|---|---:|---:|
| Allocation des contacts (Mio) | 0,341 → 0,373 | 0,318 → 0,412 |
| Allocation de la passe de faune (Mio) | 2,006 → 2,055 | 2,059 → 2,069 |
| Compilation des contacts (ms) | 0,174 → 0,203 | 0,293 → 0,286 |
| Passe de faune (ms) | 5,04 → 4,94 | 4,75 → 4,55 |
| GC total (ms) | 1,185 → 1,160 | 1,024 → 1,015 |
| CPU du Worker (ms) | 44,28 → 44,50 | 41,89 → 41,88 |

Les A/A du même bloc bougent de −1,72 à +2,38 ms de CPU, de −0,25 à +0,003 ms de GC et de −0,010 à +0,090 ms sur la compilation des contacts. Le réemploi des seules cellules est retiré. Le poste ciblé alloue davantage dans les deux ordres.

| Cellules et tableau des objectifs, Mio par macro-tic | A/B, témoin → candidat | B/A, témoin → candidat |
|---|---:|---:|
| Allocation des contacts | 0,329 → 0,252 | 0,331 → 0,256 |
| Allocation de la passe de faune | 2,076 → 1,942 | 2,064 → 1,942 |
| Allocation du Worker entier | 19,609 → 18,867 | 19,385 → 19,407 |

Le tampon appartient à la passe synchrone. Une réentrée emprunte un autre tampon. Les cellules ne contiennent que des coordonnées. La passe réécrit celles qu’elle utilise avant chaque recherche. La reconstruction du trajet crée ses cellules à partir des indices du champ et le repas ne conserve que l’identité et les données de l’aliment. Les deux tableaux de travail sont limités à 8 192 cellules au repos.

| Cellules et tableau des objectifs, ms par macro-tic | A/B, témoin → candidat | B/A, témoin → candidat |
|---|---:|---:|
| Compilation des contacts | 0,183 → 0,237 | 0,178 → 0,187 |
| Passe de faune | 5,026 → 4,825 | 5,262 → 4,662 |
| GC total | 1,207 → 1,020 | 1,259 → 1,004 |
| CPU du Worker | 43,83 → 44,49 | 44,92 → 42,96 |

Le réemploi des deux tableaux réduit les allocations de compilation de 23 % dans chaque ordre. Le chronomètre de la compilation reste dans la variation A/A. La passe de faune et le GC baissent dans les deux paires. Sur cette fenêtre, toutes les pauses GC observées sont mineures. Le CPU total présente des signes opposés, avec des écarts de l’ordre de la variation A/A. Le lot conserve ce changement pour la baisse locale d’allocation.

### Prédécesseur et sections auxiliaires sur Yes

Le premier essai remplace l’ensemble des objets de chaque section par le répertoire commun des alias et un tableau d’objets visités. Il marque les nœuds provisoires le temps de valider la section puis leur attribue leur propriétaire. Le second écrit directement le propriétaire, identifié par l’ordinal de la tentative. Il conserve l’ancien propriétaire uniquement en cas de partage. Dans les deux essais, une section refusée restaure le répertoire avant la vérification des références extérieures.

| Yes, allocations des sections auxiliaires, Mio par macro-tic | A/B, témoin → candidat | B/A, témoin → candidat |
|---|---:|---:|
| Répertoire commun à deux écritures, 72 macro-tics | 1,746 → 1,728 | 1,820 → 1,712 |
| Répertoire par ordinal, 144 macro-tics | 1,802 → 1,761 | 1,820 → 1,783 |

| Yes, chronomètre et GC par macro-tic, blocs de 144 macro-tics | A/B, témoin → candidat | B/A, témoin → candidat |
|---|---:|---:|
| Deux écritures, préparation des édits (ms) | 1,422 → 1,326 | 1,348 → 1,334 |
| Deux écritures, recherche des alias (ms, incluse) | 0,401 → 0,375 | 0,375 → 0,371 |
| Deux écritures, GC total (ms) | 0,407 → 0,360 | 0,356 → 0,359 |
| Deux écritures, CPU Worker (ms) | 29,08 → 25,83 | 25,93 → 26,15 |
| Par ordinal, préparation des édits (ms) | 1,322 → 1,352 | 1,336 → 1,424 |
| Par ordinal, recherche des alias (ms, incluse) | 0,378 → 0,388 | 0,375 → 0,406 |
| Par ordinal, GC total (ms) | 0,369 → 0,366 | 0,376 → 0,383 |
| Par ordinal, CPU Worker (ms) | 26,15 → 26,58 | 26,58 → 29,19 |

Les écarts A/A de CPU sont de −0,76 et −0,22 ms, ceux de GC de −0,21 et −0,01 ms et ceux de préparation des édits de −0,010 et −0,033 ms par macro-tic. La baisse de préparation du premier essai dépasse la variation A/A dans un seul ordre. Les gains échantillonnés d’allocation sont faibles. Le second essai allonge la préparation dans les deux ordres et le CPU total monte jusqu’à +2,61 ms. Les deux répertoires sont retirés. Sur la base, les descripteurs des vérifications d’arbres et des parcours d’alias continuent de représenter autour de 0,7 Mio par macro-tic sur Yes.

La garde du banc reste à 3,25 Gio libres avant chargement et 2 Gio pendant les blocs. Les 61 bras enregistrés sans refus gardent au minimum 2,30 Gio. Les données, profils, cartes de sources et patches retirés restent dans `tmp/perf-20261202/perf54/`.

Le groupe qui incluait les longues continuations de `animal-idle-wander-304` a été interrompu avec 1,17 Gio de RAM libre, avant le rejeu strict. La reprise privilégie les tests de l’alimentation et les vérifications ciblées du fichier de promenade, avec les mêmes assertions et `--maxWorkers=1`.

### Exactitude du changement retenu

Le rejeu strict du tampon de contacts passe avec les oracles complets d’adoption, de flore, de terrain, de ressources, de piles et de porteurs humains. Les mondes confirmés, les messages, les sons et les octets de sauvegarde sont identiques. La comparaison brute inclut les en-têtes et les octets des colonnes du protocole.

| Colonie | Macro-tics | Messages | Événements audio | Paquets bruts identiques |
|---|---:|---:|---:|---:|
| Yes | 204 | 802 | 155 | 790 |
| Les Forges | 193 | 1 015 | 895 | 753 |

Le typage et 82 tests ciblés passent dans neuf fichiers, dont `shallow-water-v403`, les tests d’alimentation et le contrôle de réemploi avec une liste plus courte et des ex æquo. Quatre tests de `animal-idle-wander-304` restent hors de la reprise ciblée après l’interruption. Le rejeu a chargé ses quatre bras au seuil inchangé de 3,5 Gio. Les prochains postes restent la création de descripteurs dans le codec de phases et la double visite des graphes de sections sur Yes.

## `codex-perf53` · Allocations et ramasse-miettes du Worker à ×6

Témoin `6f58c2244`, Node 24.22.1, Worker empaqueté à ×6 sous horloge virtuelle. Un seul Worker chargé à la fois, même état initial par bras, sens A/B puis B/A. La collecte qui stabilise le tas après les 96 macro-tics d’échauffement est hors chronomètre. Le CPU est celui du fil Worker. Les durées de GC proviennent des événements V8 pendant les blocs, en temps mural.

### GC du témoin

Aux Forges, les huit paires A/A de perf52 de 144 macro-tics s’appliquent au même code produit et au même banc CPU. Sur Yes, deux nouvelles paires A/A ont la même longueur. La table donne les médianes et les étendues par bras, en ms par macro-tic.

| Colonie | GC mineur | GC majeur | GC total | Écarts GC appariés A/A |
|---|---:|---:|---:|---:|
| Les Forges | 0,973 [0,925–1,036] | 0,604 [0–0,812] | 1,584 [0,981–1,756] | −0,361 à +0,359 |
| Yes | 0,393 [0,374–0,419] | 0 | 0,393 [0,374–0,419] | −0,017 à −0,010 |

Aux Forges, un bloc compte 40 à 41 collectes mineures et zéro ou une majeure, avec 250,5 Mio de tas ancien au départ. Sur Yes, chaque bloc compte 25 mineures et aucune majeure, avec 51,6 Mio au départ. Les mineures et majeures sont des familles d’événements. Le temps de GC ne se soustrait pas directement au CPU du fil. Le total CPU A/A vaut 44,43 [42,21–45,47] ms aux Forges et 27,29 [26,58–30,17] sur Yes. Aux Forges, les différences brutes A/A vont de −3,15 à +0,65 ms et l’intervalle à 95 % sur la moyenne des cycles est [−2,27 à −0,23] ms.

### Allocations par système et section

Deux blocs successifs de 72 macro-tics par colonie, profilés séparément des blocs CPU. V8 échantillonne le tas tous les 64 Kio alloués en moyenne et inclut les objets récupérés par les GC mineurs et majeurs. Les piles d’appels du bundle sont ramenées aux sources par leurs cartes. Chaque allocation est attribuée une seule fois. Les intervalles en Mio par macro-tic couvrent les deux blocs. Les valeurs sont des estimations du tas JavaScript. Les réservations externes des tampons et la mémoire hors tas n’y figurent pas.

| Système ou section de publication | Les Forges | Yes |
|---|---:|---:|
| **Total échantillonné** | **17,75–20,43** | **11,67–11,83** |
| Simulation, frontières macro et autres réconciliations | 1,96–2,06 | 0,77–0,98 |
| Encodage des phases | 1,79–1,87 | 0,60–0,66 |
| Simulation, faune | 1,16–1,98 | 1,41–1,57 |
| Captures des acteurs et des pistes | 1,37–1,52 | 0,52–0,65 |
| Mouvement et saleté résidents | 1,16–1,32 | 0,55–0,59 |
| Prédécesseur et sections auxiliaires | 0,96–1,21 | 1,82–1,94 |
| Simulation, mouvement physique et contacts | 1,12–1,17 | 0,69 |
| Simulation, index des piles, ressources et stock | 1,04–1,05 | 0,34–0,46 |
| Simulation, chantiers, toits, factures et cultures | 0,75–1,11 | 0,48–0,53 |
| Apparence naturelle et structures | 0,63–1,39 | 0,09–0,11 |
| Simulation, planification | 0,85–0,97 | 0,26–0,78 |
| Dépendances d’acteurs | 0,72–0,81 | 0,50–0,58 |
| Simulation, besoins, pensées, vêtements et entretien | 0,60–0,68 | 0,71–0,86 |
| Snapshot des ressources et piles | 0,45–0,65 | 0,26 |
| Simulation, âge, repos et réconciliation animale | 0,46–0,55 | 0,63–0,68 |
| Simulation, propriétaires, social et prisonniers | 0,42–0,48 | 0,09–0,10 |
| Simulation, température, énergie et lumière | 0,29–0,35 | 0,39 |
| Simulation, champ et files de navigation | 0,23–0,27 | 0,11–0,12 |
| Clonage du canal simulé | 0,18–0,19 | 0,12 |
| Collecte audio | 0,17–0,27 | 0,07 |
| Autres allocations du Worker et du banc | 0,90–1,09 | 0,45–0,49 |

Aux Forges, les seuls descripteurs du parcours d’encodage pèsent 0,67–0,69 Mio. La comparaison de la saleté en alloue 0,30–0,40 Mio. Les murs, clôtures et conduites déjà classés reviennent en masse dans le second bloc de préparation des structures. Les recherches de propriétaires enfermés représentent 0,56–0,69 Mio dans les autres allocations du Worker, principalement lors de la projection de la carte. Sur Yes, les descripteurs des deux parcours qui vérifient les arbres auxiliaires et repèrent leurs alias pèsent ensemble 0,70–0,75 Mio. Le champ pondéré alloue peu sur ces fenêtres.

### Classement des structures après un changement de liste

Le Worker reprend la preuve des structures statiques déjà contrôlées quand le même objet subsiste dans le même monde et la même génération de publication. Les positions dans la liste sont recalculées dans son nouvel ordre. La valeur de dégâts est relue. Les nouvelles structures, les structures déjà suivies comme dynamiques et les transactions qui invalident le journal repassent par le classement complet. Chaque point de reprise refait le classement complet. L’oracle indépendant compare la publication à l’encodeur exhaustif.

| Allocations estimées aux Forges, Mio par macro-tic | A/B, témoin → candidat | B/A, témoin → candidat |
|---|---:|---:|
| Apparence et structures | 1,351 → 0,339 | 1,424 → 0,395 |
| Worker entier | 20,544 → 18,976 | 20,474 → 19,588 |

Les quatre bras sont alignés sur les mêmes 72 macro-tics à partir du tic Core 5 101. Le classement redondant des lignes résidentes explique l’essentiel du recul local. Les comparaisons CPU sans profileur couvrent cette fenêtre et, séparément, les 144 macro-tics qui l’incluent.

| Les Forges, écarts candidat − témoin, ms par macro-tic | A/B, médiane [étendue] | B/A, médiane [étendue] |
|---|---:|---:|
| 72 macro-tics ciblés, CPU total | −0,65 [−0,67 à −0,64] | −2,27 [−3,25 à −1,29] |
| 72 macro-tics ciblés, préparation | −0,90 [−1,04 à −0,76] | −1,07 [−1,43 à −0,71] |
| 72 macro-tics ciblés, GC | −0,15 [−0,18 à −0,12] | −0,12 [−0,34 à +0,11] |
| 144 macro-tics, CPU total | +1,03 [−0,11 à +2,17] | +0,76 [+0,22 à +1,30] |
| 144 macro-tics, préparation | −0,23 [−0,49 à +0,03] | +0,06 [−0,12 à +0,24] |
| 144 macro-tics, GC | +0,28 [+0,01 à +0,54] | −0,33 [−0,55 à −0,11] |

Quatre paires A/A sur la fenêtre ciblée encadrent les paires A/B et B/A. Les écarts bruts vont de −5,43 à +6,08 ms de CPU, de −0,86 à +1,42 ms de préparation et de −0,25 à +0,19 ms de GC. Les blocs ne contiennent que des collectes mineures sur cette fenêtre. Sur 144 macro-tics, les médianes de GC mineur et majeur passent respectivement de 0,967 à 0,968 et de 0,561 à 0,520 ms par macro-tic. La variation de GC majeur dépend de l’ordre.

Deux paires A/A contemporaines sur 144 macro-tics donnent −1,30 et +1,84 ms de CPU, −0,10 et +1,15 ms de préparation, et −0,47 et +0,08 ms de GC. Elles décrivent une variation à code constant plus large que celle de l’étalonnage perf52 pour l’ordre B/A.

La reprise sur 144 macro-tics inverse le signe du CPU dans les deux ordres (−1,95 et −0,43 ms), avec +0,02 et +0,05 ms de GC. Sur les six paires, l’écart CPU médian vaut +0,06 ms, avec une étendue de −1,95 à +2,17 ms. Le GC médian apparié varie de +0,01 ms. Le gain d’allocation de ce changement est reproductible et concentré sur les reconstructions de la liste des structures. Le banc n’établit ni hausse du CPU global ni baisse du GC global.

| Yes, écarts candidat − témoin sur 144 macro-tics | A/B, ms par macro-tic | B/A, ms par macro-tic |
|---|---:|---:|
| CPU total | −0,54 | +0,87 |
| Préparation | −0,19 | +0,11 |
| GC total | −0,17 | +0,01 |

Sur Yes, les deux paires se partagent sur le CPU. L’écart de GC en A/B correspond à une collecte majeure dans le témoin. Le CPU de simulation est presque au même niveau dans les deux bras, avec des écarts de −0,32 et +0,31 ms.

### Essais retirés

- La copie des champs d’acteurs dans un tableau local réutilisé à chaque profondeur change le volume de capture de 1,476 à 1,500 Mio en A/B et de 1,483 à 1,386 Mio en B/A. La baisse locale dépend de l’ordre.
- Le pré-dimensionnement du tableau témoin de l’index des piles réduit les allocations rattachées à sa reconstruction de 0,218 à 0,143 Mio en A/B et de 0,208 à 0,152 Mio en B/A. Les deux bras candidats allouent davantage au total dans le profil, de 0,09 et 0,30 Mio par macro-tic. Ces écarts de tas total sont petits et n’établissent pas une hausse causale. Le profil établit la baisse du seul index, sans bénéfice de GC ou de CPU qualifié pour cet essai.

Les mesures du lot gardent les seuils de 3,25 Gio au chargement et 2 Gio pendant les blocs. Les 54 bras capturés ont conservé au moins 2,34 Gio. Le rejeu strict a une garde distincte de 3,5 Gio avant chaque bras. Elle a refusé deux départs du témoin des Forges à 2,40 et 2,16 Gio. Les données brutes, les cartes de sources et les patches retirés restent sous `tmp/perf-20261202/perf53/`. Les prochains postes sont les descripteurs du codec de phases aux Forges et les parcours des graphes auxiliaires sur Yes.

### Exactitude

Le rejeu strict passe avec les oracles complets d’adoption, de flore, de terrain, de ressources, de piles et de porteurs humains. Les mondes confirmés, les messages, les sons et les octets de sauvegarde coïncident. Le contrôle brut compare aussi les en-têtes et les octets des colonnes du protocole.

| Colonie | Macro-tics | Messages | Événements audio | Paquets bruts identiques |
|---|---:|---:|---:|---:|
| Yes | 204 | 802 | 155 | 790 |
| Les Forges | 193 | 1 015 | 895 | 753 |

Le typage et les 70 tests ciblés passent. Les huit fichiers sont exécutés par groupes à `--maxWorkers=1`. Ils incluent `shallow-water-v403`, le chemin indépendant d’encodage des structures et les preuves des phases natives. La qualification s’est déroulée sous Node.

## `codex-perf52` · Précision du banc et champ pondéré

Témoin `bd40dd33c`, Node 24.22.1 sur Ryzen 5 3600, Worker à ×6 sous horloge virtuelle. Le banc apparié recharge la même sauvegarde pour chaque bras, avec un seul Worker résident. Il vérifie les bornes Core, les types de publication et l’empreinte de sauvegarde. Le total est le CPU du fil. Les sous-postes mesurent du temps mural. Chaque cycle combine une paire A/B et une paire B/A. L’intervalle à 95 % porte sur la moyenne des écarts de ces cycles, avec un cycle pour unité statistique. L’étendue des paires brutes est donnée séparément.

### Première série A/A, GC naturel

Douze paires de 72 macro-tics aux Forges après 72 d’échauffement. Le CPU total médian est de 42,97 ms par macro-tic. Les paires s’étendent de −10,42 à +10,00 ms et l’intervalle à 95 % de la moyenne des cycles est [−4,54 à +2,40] ms. La marge mémoire minimale pendant les blocs est de 2,11 Gio. Le champ pondéré est plus stable. Ses écarts bruts vont de −0,17 à +0,37 ms par macro-tic.

La préparation, avec le même code dans tous les bras, varie de 10,90 à 14,25 ms et de −2,93 à +1,80 ms entre bras appariés. Les pauses GC pendant les blocs représentent 0,89 à 2,48 ms par macro-tic, dont 0,13 à 1,56 ms chevauchent la préparation hors clonage. Le tas ancien passe de 304–333 Mio au début à 262–387 Mio à la fin selon le bloc. Le temps GC est plus corrélé à l’écart de CPU total (r = 0,84) qu’à l’écart de préparation (r = 0,40 pour le chevauchement). L’écart de préparation reste compris entre −2,89 et +2,11 ms après déduction descriptive des pauses qui la chevauchent. Cette déduction murale ne corrige pas le compteur CPU du fil.

### A/A avec tas stabilisé avant le chronomètre

Huit paires de 144 macro-tics après 96 d’échauffement. L’ordre des cycles alterne A/B puis B/A et B/A puis A/B. Une collecte explicite hors chronomètre cale le tas ancien à 250,50–250,81 Mio au début. Les GC naturels restent dans le coût mesuré pendant les blocs. La garde refuse un départ à 2,26 Gio avant chargement. La reprise conserve les seuils de 3,25 Gio au chargement et 2 Gio pendant les blocs. Le service d’empaquetage du banc est désormais arrêté avant de charger le premier bras, ce qui libère ses allocations sans changer le Worker mesuré.

| Mesure A/A aux Forges, ms par macro-tic | Étendue des écarts bruts | Moyenne des cycles et intervalle à 95 % |
|---|---:|---:|
| CPU total | −3,15 à +0,65 | −1,25 [−2,27 à −0,23] |
| Préparation | −1,66 à +0,58 | −0,37 [−1,52 à +0,77] |
| Champ pondéré | −0,078 à +0,088 | −0,017 [−0,060 à +0,025] |

La demi-largeur de l’intervalle CPU descend de 3,47 à 1,02 ms. Cette précision concerne la moyenne des cycles dans les conditions contrôlées. Le biais empirique de −1,25 ms subsiste avec deux bras identiques. Une paire isolée peut encore varier de plus de 1 ms. Les pauses GC pendant les blocs contrôlés varient de 0,98 à 1,76 ms/macro-tic et leur chevauchement avec la préparation de 0,29 à 1,09 ms.

### Contrôle de la hausse de préparation de perf51

La variante alimentaire retirée est chargée depuis son patch archivé, dans le banc seul. Quatre paires de 18 macro-tics, après 32 d’échauffement, reprennent les petites fenêtres avec GC naturel. Un bras est interrompu en fin de bloc à 1,68 Gio, puis rejoué après remontée de la marge. Les paires complètes gardent au moins 3,81 Gio pendant les blocs. Le bras repris est espacé de 45 s du précédent.

| Écart candidat − témoin, ms par macro-tic | A/B | B/A |
|---|---:|---:|
| Préparation | +0,46 [−0,69 à +1,61] | −0,76 [−1,20 à −0,32] |
| GC pendant la préparation | −0,17 [−0,33 à 0,00] | −0,25 [−0,44 à −0,05] |
| Préparation hors pauses GC observées | +0,63 [−0,36 à +1,61] | −0,52 [−0,75 à −0,28] |
| CPU total | +1,75 [−0,83 à +4,33] | −1,72 [−4,33 à +0,89] |

La hausse de +2,45 à +2,96 ms de préparation de perf51 ne se reproduit pas. Les A/A montrent déjà de tels écarts avec le même code. Le GC explique une part des fluctuations, sans permettre d’attribuer l’écart historique à une collecte précise. Dans la reprise de l’ordre inverse, le candidat dispose en moyenne de 1,03 Gio libres de plus pendant le bloc. Cette différence de conditions empêche d’isoler un effet de la mémoire disponible.

### Lectures de colonnes et boucle du champ pondéré, essai retiré

L’essai réutilise la page et l’offset déjà lus quand la case de coût est froide. L’index, le coût calculé et son état restent les mêmes. Une case sans groupe de destinations évite aussi de construire le tableau vide de repli. La relaxation, l’ordre des directions et les lecteurs de vérification gardent leur fonctionnement initial. Le test de reprise compare en plus la séquence des visites au lecteur indépendant.

| Écart médian candidat − témoin, ms par macro-tic aux Forges | A/B | B/A |
|---|---:|---:|
| Champ pondéré | +0,022 [+0,003 à +0,041] | +0,011 [−0,068 à +0,049] |
| CPU total | +0,98 [−1,51 à +2,72] | +0,87 [−3,35 à +2,82] |

Six paires de 144 macro-tics avec tas stabilisé. Les types de publication, les bornes et les empreintes finales coïncident. Le premier départ du candidat est refusé à 2,69 Gio. La première paire aboutit avec 118 s entre ses deux bras. Les écarts ne montrent aucune baisse locale dans les deux ordres, même en lisant séparément cette paire. L’essai est retiré. Les 29 tests ciblés passent avec `--maxWorkers=1` sur cet essai, dont `shallow-water-v403`, la navigation possédée et les assertions de `fine-overfull-join297`.

### Borne de coût pour les couches additives, essai retiré

Le second essai conserve le signe des couches additives pendant le calcul existant de leur maximum. Le maximum de l’obstacle et du terrain non signé ne peut pas abaisser le coût. Si une couche peut donner un nombre négatif, le champ garde la lecture complète. La vérification de navigation conserve ses lectures et vérifie la borne. Les quatre paires des Forges rejouent 144 macro-tics par bras, avec le même tas initial contrôlé et au moins 2,52 Gio libres pendant les blocs. Les bornes, types de paquet et empreintes de sauvegarde coïncident.

| Écart médian candidat − témoin, ms par macro-tic aux Forges | A/B | B/A |
|---|---:|---:|
| Champ pondéré | +0,009 [−0,045 à +0,064] | +0,017 [+0,004 à +0,029] |
| CPU total | −0,76 [−3,04 à +1,52] | −0,11 [−0,33 à +0,11] |

Les huit bras comptent chacun 314 avances admises avec la borne et 687 avances ordinaires. La preuve supplémentaire n’ouvre aucun chemin rapide dans ces fenêtres. Le chronomètre local ne baisse dans aucun ordre et l’essai est retiré.

Les mêmes 29 tests ciblés passent avec `--maxWorkers=1` sur le second essai. Son rejeu strict retrouve les mêmes mondes confirmés, messages, sons et octets de sauvegarde sur 81 macro-tics de Yes (316 messages) et 80 aux Forges (566 messages). Les 304 paquets bruts par colonie concordent, en-têtes compris. Le lot livre la note de mesure. Le code produit est revenu au témoin.

Les résultats bruts, le banc et les deux patches retirés restent dans `tmp/perf-20261202/perf52/`. Il reste à qualifier les lectures de coût des 687 avances qui restent hors de la borne. Les lignes d’acteurs des phases restent le prochain poste de publication.

## `codex-perf51` · Répartition exclusive du Worker à ×6

Témoin `9c38cfc23`. Quatre paires A/A de 18 macro-tics par bras et par colonie, après 32 macro-tics d’échauffement demandés. Un seul Worker chargé à la fois. Les bornes Core, les types de paquets et l’empreinte de sauvegarde sont comparés entre bras. Les moyennes des temps muraux exclusifs par bloc s’additionnent. Les parents inclusifs sont indiqués séparément. Le compteur CPU du fil n’est utilisé que pour les totaux et les écarts appariés.

### Simulation

| Poste exclusif, ms par macro-tic | Les Forges | Yes |
|---|---:|---:|
| Faune hors promenades et champ pondéré | 7,25 | 4,18 |
| Boucle humaine hors fonctions isolées | 5,88 | 1,73 |
| Mouvement physique | 3,95 | 2,32 |
| Champ pondéré, tous appelants | 3,31 | 0,66 |
| Planification du travail hors champ pondéré | 2,96 | 0,00 |
| Promenades animales hors champ pondéré | 1,73 | 0,98 |
| Combat physique, contacts, toils, expirations et reçus Core | 1,54 | 1,80 |
| Thermique, plantes, météo, énergie, pourriture et saleté | 3,88 | 2,04 |
| Réconciliations de carte, métiers, soins et stocks | 2,40 | 5,96 |
| Besoins, beauté, santé humaine et loisirs | 2,67 | 2,79 |
| Préambule de faune, âges, incidents et production animale | 1,35 | 1,58 |
| Cuisine, transport, navigation et services de décision | 1,04 | 0,71 |
| Admission de carte, départs, raids, quêtes et vie sociale | 0,82 | 0,19 |
| Reste des parents moteur et campagne | 1,73 | 0,70 |
| **Total chronométré** | **40,51** | **25,62** |
| **Attribué hors résidu** | **95,7 %** | **97,3 %** |

Les réconciliations sur Yes comprennent notamment la reprise des tâches et soins après la faune (1,66 ms), les réparations (1,38 ms), la réconciliation construction et transport (0,83 ms) et le passage stocks, confort et soins (0,76 ms). Les fenêtres de Yes ne déclenchent pas `planWork`. Les parents inclusifs Forges / Yes donnent 9,54 / 5,82 ms pour la faune, 14,44 / 4,99 pour la boucle humaine, 5,64 / 4,21 pour l’avance physique, 4,58 / 0,00 pour la planification et 2,20 / 1,37 pour la promenade. Le champ pondéré est extrait de ces parents dans le tableau exclusif.

### Préparation de publications

| Poste exclusif, ms par macro-tic | Les Forges | Yes |
|---|---:|---:|
| Lignes d’acteurs des phases | 3,48 | 1,14 |
| Encodage binaire | 2,75 | 0,69 |
| Apparence naturelle | 1,96 | 0,42 |
| Capture d’acteurs résidents, poses et dépendances des ancrages | 1,86 | 0,87 |
| Différentiels, alias, prédécesseur, tâches, thermique et auxiliaires comparés | 1,67 | 2,16 |
| Saleté résidente | 1,41 | 0,47 |
| En-têtes, géographie, exploration, assemblage du snapshot et mise à jour des journaux | 1,23 | 0,08 |
| Structures | 1,20 | 1,29 |
| Tri, autres captures, assemblage et validation d’envoi | 0,79 | 0,32 |
| Ressources, journal et lignes | 0,74 | 0,01 |
| Piles | 0,62 | 0,45 |
| Mouvement résident | 0,42 | 0,13 |
| Cases de terrain | < 0,01 | < 0,01 |
| Reste des parents de publication | 0,23 | 0,20 |
| **Total hors clonage** | **18,36** | **8,23** |
| **Attribué hors résidu** | **98,7 %** | **97,6 %** |

Les inclusifs Forges / Yes donnent 5,26 / 1,98 ms pour le snapshot, 4,93 / 1,45 pour la capture des phases d’acteurs et 3,39 / 1,49 pour le paquet auxiliaire. En dehors de la préparation, le clonage simulant `postMessage` coûte 1,18 / 0,75 ms et l’observation des dépendances 2,02 / 1,34 ms. Les collectes de mouvement coûtent 1,42 / 0,74 ms et celles du son 0,93 / 0,38 ms. Les totaux CPU sont 62,94 ms aux Forges [51,22 à 72,94] et 35,64 ms sur Yes [25,17 à 47,72]. Le bruit A/A apparié va de −7,83 à −0,89 ms aux Forges et de −0,89 à +2,56 ms sur Yes. Les bras des Forges ont été terminés après reprise. Ces mesures Node ne constituent pas une mesure de cadence dans le client.

### Recherche animale et isolat du champ pondéré

La faune est le premier poste individuel exclusif sur les deux colonies. Deux nouveaux blocs de 18 macro-tics des Forges reprennent exactement les mêmes bornes. Les recherches alimentaires ordinaires et leur préparation contrastent entre les deux blocs. Les recherches elles-mêmes prennent 3,41 ms/macro-tic dans le premier, aucune n’est appelée dans le second. La sélection des aliments et la construction des contacts ajoutent respectivement 2,15 et 1,06 ms au premier bloc. Les soins animaux exclusifs varient de 0,50 à 0,58 ms. L’initialisation de **tous** les champs pondérés coûte 0,16 à 0,23 ms et leur finalisation hors relaxation 0,03 à 0,05 ms. Réutiliser leurs allocations ne peut à lui seul dégager 2 ms.

Le champ pondéré coûte 2,87 puis 3,57 ms par macro-tic sur ces deux blocs. L’échantillonnage V8 au sein de `WeightedSearch.advance` retrouve 106,4 ms sur les 36 macro-tics. En moyenne par macro-tic, 1,40 ms restent dans la boucle et ses appels intégrés, 0,94 ms sont attribuées au lecteur de colonnes de coûts, 0,20 ms à la file et 0,15 ms à l’admission ou à la lecture des masques de voisins. Les autres accesseurs et les sondes représentent 0,26 ms. Le profil échantillonné ne sépare pas les instructions intégrées par V8 du reste de la boucle.

### Contacts alimentaires dédupliqués, essai retiré

À partir de 32 aliments dans une décision du Worker, l’essai construit une seule destination par cellule de contact. Il garde l’ordre de première apparition, le meilleur score de toutes les sources qui touchent cette cellule et le même ordre de priorité entre aliments. Le champ pondéré reçoit le même ensemble de destinations. Les lecteurs ordinaires conservent leurs listes littérales. Dans chaque ordre, le premier bloc des Forges passe de 96 040 à 38 016 contacts construits (−60,4 %). Le second bloc et les fenêtres de Yes ne construisent aucun contact alimentaire. Les quatre paires par colonie conservent les mêmes bornes, types de paquet et empreintes de sauvegarde.

| Écart candidat − témoin, ms par macro-tic | A/B | B/A |
|---|---:|---:|
| Les Forges, recherches alimentaires dans le bloc actif | −0,57 | −0,94 |
| Les Forges, compilation des contacts dans le bloc actif | −0,83 | +0,55 |
| Les Forges, CPU total sur les deux blocs | +6,47 [−2,67 à +15,61] | +4,75 [+2,61 à +6,89] |
| Yes, CPU total | −0,86 [−2,61 à +0,89] | −1,28 [−7,72 à +5,17] |

Le travail évité lors des recherches actives ne représente pas les 2 ms visées sur le Worker entier. Aux Forges, la préparation des publications, qui utilise le même code dans les deux bras, monte elle aussi de +2,45 puis +2,96 ms. Les chiffres du CPU total ne permettent donc pas d’attribuer cette hausse à l’essai. Il est retiré. La garde mémoire refuse deux démarrages du classement à 0,37 et 1,86 Gio puis un bras de l’ordre inverse à 1,65 Gio. Les blocs repris respectent les seuils de 3,25 Gio au chargement et 2 Gio pendant la mesure. La marge la plus basse aux bornes des blocs valides est de 2,24 Gio aux Forges et 2,65 sur Yes.

Les 27 tests de cinq fichiers passent avec `--maxWorkers=1` sur l’essai, dont `shallow-water-v403`, les propriétaires animaux, les zones animales et les assertions de `fine-overfull-join297`. Le rejeu strict retrouve les mêmes mondes confirmés, messages, sons et octets de sauvegarde sur 81 macro-tics de Yes (316 messages) et 80 aux Forges (559 messages). Les 304 paquets bruts par colonie concordent, en-têtes compris. Toutes les mesures sont sous Node. Le code livré est celui du témoin.

Les mesures et relevés sont conservés dans `tmp/perf-20261202/perf51/`. Il reste à séparer les opérations intégrées de relaxation dans la boucle et à isoler les lectures de coût redondantes. Les appels visibles de la file et l’initialisation des champs pèsent chacun moins de 0,25 ms par macro-tic sur ces fenêtres.

## `codex-perf50` · Classement du Worker à ×6

Le témoin est `68aac1d86`. Le banc Node recharge un seul Worker à la fois et compare les mêmes bornes Core, quantités de paquets par type et empreintes de sauvegarde. Le classement utilise quatre paires témoin/témoin de 36 macro-tics réels par bras et par colonie, après le même échauffement. Les premiers départs ont été refusés à 3,12 Gio aux Forges et 0,35 Gio sur Yes, sous le seuil de 3,25 Gio. Les blocs conservés respectent le seuil de 2 Gio pendant la mesure. La mémoire relevée aux bornes est descendue à 2,33 Gio aux Forges et 4,63 sur Yes.

Les médianes sont en ms par macro-tic. Le total est le CPU du fil. Les sous-postes mesurent du temps mural. Les lignes « dont » se recouvrent avec leur parent. Le champ pondéré traverse plusieurs systèmes et ne s’ajoute pas à leur somme. Le clonage simule le `postMessage` avec les mêmes transferts et reste hors préparation.

| Poste | Les Forges | Yes |
|---|---:|---:|
| CPU total du fil | 57,07 | 43,64 |
| Simulation | 37,07 | 29,17 |
| Faune | 6,99 | 6,89 |
| dont promenades | 2,16 | 1,85 |
| Planification du travail | 5,43 | 0,00 |
| Avancée physique, mouvement et contacts | 5,11 | 4,63 |
| Champ pondéré, transversal | 3,12 | 1,35 |
| Thermique, plantes et pourriture | 2,96 | 1,62 |
| Besoins | 1,23 | 1,14 |
| Vie sociale | 0,74 | 0,09 |
| Exécution cuisine | 0,68 | 0,41 |
| Énergie | 0,52 | 0,30 |
| Transport des piles et occasions | 0,38 | 0,23 |
| Préparation des publications | 17,16 | 11,50 |
| Lignes d’acteurs | 3,08 | 1,28 |
| Ressources, plantes et apparence | 2,66 | 0,32 |
| dont apparence naturelle | 2,11 | 0,31 |
| Encodage binaire | 2,57 | 0,86 |
| Autres captures d’acteurs | 2,41 | 1,86 |
| Mouvement résident et saleté | 1,52 | 0,87 |
| Comparaison et reprise du prédécesseur | 1,51 | 2,99 |
| Structures | 1,05 | 2,03 |
| Piles | 0,54 | 0,87 |
| Journal des cases de terrain | < 0,01 | < 0,01 |
| Observation des dépendances d’acteurs | 2,11 | 1,64 |
| Clonage et transfert simulé | 1,03 | 1,06 |

Les fenêtres de Yes n’appellent pas `planWork`. Le chiffre de planification décrit ces fenêtres, avec des travaux déjà engagés. Le reste de la simulation regroupe notamment la boucle humaine, les réconciliations de fin de macro-tic et les incidents. L’échantillonnage V8 aux Forges couvre deux blocs de 36 macro-tics, échauffement compris. Dans les 3 194 ms échantillonnées sous l’avance du moteur, 671 ms passent sous la faune, dont 329 sous les promenades. Le champ pondéré est le poste transversal retenu pour l’essai structurel, à 3,12 ms aux Forges. L’A/A du CPU total va de −6,53 à +3,44 ms aux Forges et de −6,50 à +8,72 sur Yes, ce qui oblige à vérifier aussi le travail retiré localement.

### Index des seaux occupés, essai retiré

La file pondérée possédait déjà un index de seaux pour les coûts additifs. L’essai l’étend aux recherches ordinaires du Worker. La recherche saute des seaux vides tout en gardant la position circulaire et la tête de chaque seau, donc le même ordre de départage. Le microbanc retrouve les mêmes parents, coûts et cases finalisées sur 80 418 visites aux Forges et 19 061 sur Yes. Les blocs du Worker conservent les mêmes échéances, publications et empreintes de sauvegarde.

| Écart candidat − témoin, champ pondéré | A/B | B/A |
|---|---:|---:|
| Les Forges, ms/macro-tic | +0,16 [−0,35 à +0,66] | +0,27 [+0,11 à +0,42] |
| Yes, ms/macro-tic | +0,01 [−0,04 à +0,07] | −0,13 [−0,29 à +0,03] |
| Les Forges, µs/recherche isolée | +175,57 | +68,42 |
| Yes, µs/recherche isolée | −7,98 | +147,59 |

Le coût de tenir l’index s’ajoute aux insertions. Les deux ordres des Forges donnent un champ plus lent. L’index étendu est retiré. Le poste garde une taille suffisante pour une refonte qui réduirait le coût des relaxations elles-mêmes.

### Répertoires d’acteurs et comparaison d’historique, essais retirés

La capture des poses et des dépendances refaisait des répertoires pour retrouver un colon ou une tâche lors d’un contact. Le prototype diffère la construction dans le producteur à sources possédées. Il garde le même ordre de lecture des contacts et les mêmes entrées du répertoire au premier accès. Les quatre paires par colonie couvrent 18 macro-tics par bras, avec au moins 2,47 Gio libres aux Forges et 3,72 sur Yes. Les bornes Core, types de publication et empreintes finales coïncident.

| Écart candidat − témoin, ms/macro-tic | A/B | B/A |
|---|---:|---:|
| Les Forges, capture des dépendances | +0,29 [+0,12 à +0,46] | +0,17 [−0,07 à +0,40] |
| Les Forges, préparation | +4,20 [+3,99 à +4,40] | +1,24 [−1,86 à +4,34] |
| Les Forges, CPU total | +15,19 [+13,06 à +17,33] | −0,92 [−8,67 à +6,83] |
| Yes, capture des dépendances | −0,18 [−0,19 à −0,16] | +0,79 [−0,17 à +1,75] |
| Yes, préparation | −0,15 [−0,51 à +0,21] | +0,77 [−0,30 à +1,84] |
| Yes, CPU total | −2,17 [−3,50 à −0,83] | +3,03 [−1,78 à +7,83] |

Le décalage du CPU total ne se reproduit pas en ordre inverse. Le poste visé ne baisse dans aucun des deux ordres aux Forges. L’essai est retiré.

Sur Yes, un second essai compare les valeurs égales d’un tableau ou d’un objet dans la boucle parente avant de descendre récursivement. La validation de la forme, la recherche d’alias et la distinction entre `−0` et `0` restent les mêmes. Les différentiels des huit publications réelles de perf49 concordent au niveau des valeurs et des octets. En six paires par ordre, le coût de produire un différentiel varie de +0,51 ms [−2,94 à +1,18] en A/B et +0,03 ms [−4,69 à +6,54] en B/A. La dispersion témoin/témoin va de −1,29 à +1,92 ms. Aucun gain mesuré, essai retiré.

Les mesures et les essais retirés sont conservés dans `tmp/perf-20261202/perf50/`. Ce lot livre le classement et les mesures dans Node. Aux Forges, il reste à décomposer les relaxations du champ pondéré entre lecture des coûts, admission des voisins et file. Sur Yes, une preuve de révision fournie par les auteurs de l’historique permettrait de viser le parcours de validation et de comparaison. Le contrôle des références externes demeure nécessaire tant que le paquet auxiliaire transporte des références vivantes.

Le code produit et les tests reviennent au témoin. Les 75 tests ciblés de dix fichiers passent avec `--maxWorkers=1`, dont `shallow-water-v403`, les phases de sections, les dépendances d’acteurs et les deux assertions de `fine-overfull-join297`. La campagne des promenades sur Les Éclaircies puis son essai abrégé sont interrompus à 1,33 et 0,58 Gio libres. Les données de ces deux lancements ne servent pas à conclure.

Le rejeu strict sur le code livré confirme les mondes, les messages, les sons et les octets de sauvegarde sur 81 macro-tics sur Yes et 80 aux Forges. Il compare respectivement 316 et 559 messages, ainsi que 304 paquets bruts par colonie, en-têtes compris. La remontée au-dessus de 3,5 Gio a permis de démarrer le dernier bras du rejeu après l’attente mémoire. Les mesures se limitent à Node.

## `codex-perf49` · Comparaison des sections et lignes d’acteurs modifiées

Le témoin est `9076bd6a2`. Le banc Node rejoue le Worker empaqueté à ×6 depuis les mêmes sauvegardes. Les bras sont chargés un à un, avec les mêmes bornes Core et un comptage par type de publication. Les blocs demandent 18 macro-tics après 32 d’échauffement. Le contrôle exige toujours 3,25 Gio libres avant de charger un bras et 2 Gio pendant les blocs. Les résultats valides et les traces sont conservés dans `tmp/perf-20261202/perf49/`.

### Comparaison et recherche de références partagées sur Yes

Les huit entrées de publication capturées sur Yes montrent 2 171 objets sous l’historique et 672 sous les lettres dans le premier paquet. Le paquet auxiliaire des acteurs compte à lui seul 2 661 objets dans cette capture. La validation d’un candidat à la phase recensait chaque objet dans un ensemble local, puis parcourait de nouveau cet ensemble pour attribuer ses propriétaires au répertoire de recherche d’alias. Les graphes du paquet auxiliaire contiennent aussi des valeurs vivantes, ce qui impose de conserver le contrôle des références qui sortent des sections.

Les deux variantes inscrivent directement les candidats dans le répertoire d’alias pendant la validation. En cas de refus, elles rétablissent les propriétaires précédents. La première conserve une liste des nouveaux objets, la seconde parcourt le répertoire pour les retirer uniquement en cas de refus. Sur les huit entrées réelles, les deux variantes produisent les mêmes différentiels. Les écarts appariés par entrée valent −0,20 ms en A/B et +0,06 en B/A pour la première. La seconde donne +0,02 et +0,48 ms sur les cinq paires complètes de chaque ordre, avec un A/A de −0,23 à +2,54 ms avant l’arrêt sous 2 Gio. Le banc du Worker a refusé les bras de départ de Yes à 1,34 puis 2,54 Gio. Les deux variantes sont retirées faute de baisse reproductible.

Après reprise, quatre blocs Worker de 18 macro-tics sur la seconde variante ont terminé avec au moins 5,33 Gio aux points de contrôle. La construction du différentiel augmente de +0,06 ms par macro-tic en A/B [+0,05 à +0,06] et de +0,03 en B/A [+0,02 à +0,04]. La recherche d’alias varie de 0,00 [−0,01 à +0,01] et de +0,05 [−0,09 à +0,20]. Le retour au répertoire initial est confirmé par cette alternance.

### Lignes d’acteurs modifiées aux Forges

Sur les 96 phases enregistrées aux Forges par perf47, 6 289 des 8 094 lignes d’acteurs transportent un chemin que le lecteur conserve. Le producteur fabriquait la ligne compacte du paquet, puis reconstruisait une seconde ligne avec les mêmes champs pour y remettre le chemin confirmé avant la comparaison suivante. Il conserve désormais la ligne compacte et son chemin logique dans une entrée privée commune, avec la référence servant à prouver le suffixe. Les champs et leurs positions dans le paquet proviennent de la capture ordinaire. Une pose imposée ou un chemin de longueur différente ne nécessite aucune comparaison profonde après la capture.

Le microbanc réapplique les 96 phases au répertoire du producteur et vérifie que les lignes avec leur chemin logique concordent à chaque phase. Il isole la tenue du répertoire et la construction du second objet, hors capture des champs et encodage. En µs CPU par ligne, deux paires par ordre terminent avant le seuil mémoire à 1,95 Gio. L’écart médian est de −1,39 µs en A/B [−1,77 à −1,01] et de −1,14 en B/A [−1,21 à −1,08]. L’A/A va de +0,04 à +0,44 µs.

Les quatre blocs appariés par colonie ont joué 18 macro-tics chacun, avec au moins 5,13 Gio aux points de contrôle aux Forges et 5,33 sur Yes. Les bornes, types de paquet et empreintes finales concordent. Les écarts appariés ci-dessous sont en ms par macro-tic. Les sous-postes mesurent le temps mural et le total CPU provient du compteur du fil.

| Colonie et poste | A/B | B/A |
|---|---:|---:|
| Les Forges, lignes d’acteurs | −0,66 [−0,99 à −0,33] | −0,01 [−0,02 à −0,01] |
| Les Forges, préparation | −2,96 [−4,43 à −1,50] | +0,76 [+0,30 à +1,22] |
| Les Forges, CPU total | −10,00 [−16,50 à −3,50] | +5,22 [+0,89 à +9,56] |
| Yes, lignes d’acteurs | −0,14 [−0,25 à −0,03] | −0,12 [−0,19 à −0,05] |
| Yes, préparation | +0,28 [−0,34 à +0,90] | −0,15 [−0,34 à +0,04] |
| Yes, CPU total | +1,75 [0,00 à +3,50] | −0,47 [−2,61 à +1,67] |

Aux Forges, le poste des lignes passe de 3,35 à 2,69 ms par macro-tic en A/B et de 2,63 à 2,61 en B/A. La simulation seule varie de −7,06 puis +3,56 ms. L’A/A du même banc va de −3,49 à +0,46 ms pour les lignes d’acteurs, de −4,80 à −0,05 pour la préparation et de −6,94 à −0,83 pour le CPU total, avec au moins 3,63 Gio aux points de contrôle. Le microbanc isole le gain de répertoire. Les blocs du Worker ne donnent aucune baisse globale reproductible.

Le contrôle TypeScript ciblé et 67 tests des huit fichiers voisins passent. Les groupes Vitest utilisent `--maxWorkers=1` et couvrent notamment `shallow-water-v403`, les sources de chemins et de mouvements, la copie figée, la capture native et le transport. Le nouveau cas vérifie qu’un chemin retenu puis recréé à contenu égal reste comparé au chemin logique complet. Un changement de destination est ensuite publié.

Le banc complet des Forges a d’abord été refusé avant chargement à 1,45 puis 2,16 Gio. Deux attentes pour le rejeu strict se sont terminées à 0,48 et 0,61 Gio avant empaquetage. Après reprise, le bras Yes témoin a abouti, puis le candidat a été refusé à 1,14 Gio. Une nouvelle remontée de la marge a permis de terminer les bras manquants avec les mêmes seuils.

Le rejeu strict mixte compare 134 macro-tics sur Yes et 135 aux Forges. Les mondes confirmés, les 554 et 802 messages, les sons et les octets de sauvegarde sont identiques. Les 542 et 547 paquets bruts concordent, en-têtes compris. Toutes les mesures de ce lot sont faites dans Node.

Les parcours de l’historique et du graphe auxiliaire restent les postes à réduire dans la comparaison de sections sur Yes. Aux Forges, la capture et la validation des champs physiques effectivement modifiés restent à mesurer séparément des copies de chemin supprimées ici.


## `codex-perf48` · Prédécesseur des sections et lignes d’acteurs

Le témoin est `4fb0c3eca`, avec les deux commits de perf47. Le banc empaquette le Worker de `publication-replay-record.ts` et recharge le même état avant chaque bras à ×6. Pour limiter la mémoire, un seul Worker est chargé à la fois et l’échauffement ainsi que les deux blocs demandent chacun 32 macro-tics. La boucle du Worker termine son lot courant, ce qui donne 36 macro-tics réels par bloc. Le banc contrôle les bornes Core, les types de publication et l’empreinte de la sauvegarde. Le CPU total vient du compteur du fil. Les sous-postes sont chronométrés en temps mural, sans double comptage.

Le banc de simulation seule de perf47, à deux fils, s’est interrompu aux Forges sous 2 Gio pendant les blocs. La reprise n’a pas franchi le contrôle de départ de 3,25 Gio et a fini l’attente à 0,12 Gio. Avec les blocs courts, le témoin des Forges a terminé ses deux blocs après un départ à 4,08 Gio. Son bras candidat a été refusé à 2,72 Gio. La fenêtre courte compare bien les mêmes bornes lorsqu’elle aboutit. Elle ne supprime pas le coût de charger le témoin.

### Reprise du prédécesseur

Sur le premier ordre témoin/témoin de Yes, construire les différentiels de sections prend 1,59 ms par macro-tic. La recherche de références partagées en prend 0,69, la copie du prédécesseur 0,23 et la reprise par les edits 0,08. La fusion des parcours de validation et de comparaison donne −0,01 ms par macro-tic en A/B [−0,10 à +0,07] pour la construction du différentiel. Le microbanc des sections inchangées de Yes donne +0,39 et +0,74 ms par appel dans les deux ordres. Cet essai est retiré. Le parcours des références partagées garde son contrôle sur tout le paquet.

Après la construction du différentiel, le Worker clonait et rouvrait même les edits qui ne contiennent aucune ligne ni aucun champ modifié. Il reprend directement la rubrique du prédécesseur pour ces edits. Une longueur modifiée, une ligne, un champ ou une liste historique repassent par la restauration ordinaire. Les marqueurs d’edit vide restent dans le paquet. Le lecteur les contrôle toujours avec les mêmes bornes, le même prédécesseur et la même validation.

Le microbanc reprend les edits vides des sections des deux témoins et vérifie que chaque restauration rend exactement la référence précédente. Il répète les mêmes cas en séries assez longues pour le compteur CPU de Windows. Écarts appariés en µs par edit, avec huit paires par ordre.

| Colonie | A/A, étendue | A/B, médiane et étendue | B/A, médiane et étendue |
|---|---:|---:|---:|
| Yes, 8 sections | −1,45 à +0,49 | −5,37 [−7,16 à −5,02] | −5,48 [−7,16 à −5,25] |
| Les Forges, 11 sections | −1,55 à +0,36 | −5,71 [−7,28 à −5,03] | −6,07 [−7,99 à −5,22] |

Sur Yes, les quatre blocs de la reprise seule donnent +0,01 ms par macro-tic [0,00 à +0,02] en A/B et −0,03 [−0,03 à −0,02] en B/A pour la reprise du prédécesseur. La préparation totale varie de +3,53 puis −2,88 ms et le CPU total de +5,22 puis −8,25 ms. Cette alternance ne montre aucune baisse stable de la préparation complète.

Aux Forges, le banc du changement seul a été refusé à 1,00 Gio avant chargement, puis interrompu à 1,97 Gio en fin de bloc. Le dernier essai, réduit à 18 macro-tics par bras, a été refusé à 0,63 Gio avant chargement. Le gain de la restauration vide y est mesuré dans le microbanc. L’alternance du Worker du changement seul reste à compléter.

### Captures d’acteurs

Le producteur compare déjà les champs physiques à la dernière ligne envoyée et passe les acteurs inchangés. Après une ancre, il doit quand même émettre de nouveau les lignes attendues par le destinataire. Sur les 96 phases du corpus des Forges de perf47, 434 des 1 625 premières lignes ont les mêmes champs que leur précédente première ligne. Les autres captures de perf47 totalisent 1,84 ms par macro-tic aux Forges et 1,47 sur Yes. La capture des acteurs dans le paquet auxiliaire en représente respectivement 0,67 et 0,81 ms inclusifs.

Le prototype conserve une capture immuable par acteur et réutilise la ligne complète après une ancre si les champs, les sources possédées et les références partagées concordent. Les lignes restent envoyées au même moment. Aux Forges, 734 reprises sur 2 275 premières captures sont confirmées dans chaque ordre. Sur quatre blocs appariés de 36 macro-tics, avec au moins 3,30 Gio aux points de contrôle, le poste coûte cependant davantage. Les écarts appariés ci-dessous sont en ms par macro-tic.

| Les Forges, prototype acteurs et prédécesseur | A/B | B/A |
|---|---:|---:|
| Lignes d’acteurs | +0,59 [+0,51 à +0,68] | +0,51 [+0,27 à +0,76] |
| Autres captures d’acteurs | −0,07 [−0,11 à −0,03] | +0,21 [+0,08 à +0,34] |
| Préparation totale | +0,43 [+0,23 à +0,63] | +1,34 [+0,34 à +2,34] |

La comparaison des sources et la gestion du cache sont payées aussi quand la première ligne doit être reconstruite. Le gain de copies ne compense pas ces coûts dans le Worker. Le cache est retiré. Le rejeu strict du prototype combiné avait donné les mêmes mondes confirmés, messages, sons et sauvegardes, avec 542 paquets bruts identiques sur Yes et 547 aux Forges.

Les mesures du lot sont faites dans Node. Les relevés et les patches écartés sont sous `tmp/perf-20261202/perf48/`. La comparaison et la recherche d’alias restent le plus gros coût du différentiel sur Yes. Aux Forges, la capture des lignes modifiées reste le premier poste des phases d’acteurs.

Le rejeu strict du changement conservé compare 134 macro-tics sur Yes et 135 aux Forges sur le scénario de vitesses mixtes. Les mondes confirmés, les 554 et 795 messages, les événements audio et les octets de sauvegarde sont identiques. Les 542 et 547 paquets bruts sont identiques, en-têtes compris. Les 50 tests des quatre fichiers `shallow-water-v403`, `resident-section-phase`, `resident-structures-section-379` et `native-phase-capture297` passent avec `--maxWorkers=1`.

## `codex-perf47` · Préparation des publications à ×6

Le témoin est `2f3ac639b`, à sources identiques à la fusion `2667a2bcb`. Le banc par blocs de perf46 pilote ici le vrai Worker empaqueté de `publication-replay-record.ts` sous la même horloge virtuelle dans les deux bras. Les blocages mémoire ont imposé un Worker chargé à la fois. Les quatre passages repartent de la même sauvegarde et du même échauffement, dans les ordres A/B puis B/A. Chaque bloc apparié vérifie ses bornes Core, ses nombres de publications par type et l’empreinte finale de sauvegarde. Les fenêtres du profil couvrent 54 macro-tics réels par bloc. Aux Forges six blocs appariés sont retenus, sur Yes cinq. Le dernier bloc de Yes est écarté après un relevé de 1,16 Gio libres à sa sortie.

Le CPU total est relevé au compteur du fil. Les sous-postes indiquent les médianes de temps mural attribué aux fonctions, sans double comptage, en ms par macro-tic. Le clonage simule `postMessage` dans Node avec les mêmes tableaux transférés. Il ne fait pas partie du total de préparation.

| Poste | Les Forges | Yes |
|---|---:|---:|
| Préparation hors clonage et observation | 12,73 | 9,84 |
| Lignes d’acteurs des phases | 2,51 | 1,22 |
| Autres captures d’acteurs, Fulls compris | 1,84 | 1,47 |
| Encodage binaire des phases | 2,16 | 0,81 |
| Ressources, plantes et apparence | 1,99 | 0,36 |
| Piles et leurs journaux | 0,49 | 0,61 |
| Structures | 0,60 | 1,66 |
| Journal des cases de terrain | < 0,01 | < 0,01 |
| Comparaison et reprise du prédécesseur | 1,12 | 2,62 |
| Mouvement résident et saleté | 1,22 | 0,78 |
| Autre préparation | 0,76 | 0,26 |
| Clonage et transfert simulé | 0,80 | 0,92 |
| Observation des acteurs, hors préparation | 1,48 | 1,38 |
| Simulation, temps mural | 25,65 | 25,61 |
| CPU total du fil | 42,54 | 36,61 |

Aux Forges, l’apparence seule représente 1,46 ms et la lecture du journal des ressources 0,07 ms. Sur Yes le différentiel des sections représente environ 2,4 ms, dont environ 0,6 ms consacré aux références partagées. Le total de préparation varie en A/A de −3,45 à +1,21 ms aux Forges et de −4,42 à +4,17 ms sur Yes. Pour le binaire seul, les plages sont de −0,56 à +0,22 et de −0,37 à +0,40 ms.

### Essais sur les acteurs

Deux versions reprennent les conteneurs privés du producteur d’acteurs au lieu de les recréer. Le microbanc vérifie les lignes et l’ordre des clés pour 325 acteurs des Forges et 165 de Yes. Les sauvegardes finales concordent aussi dans le rejeu apparié du Worker aux Forges. Les temps des lignes passent à +0,26 ms en A/B et −0,11 ms en B/A. La préparation totale passe à +0,51 et −0,62 ms. Cette dispersion et l’absence de baisse reproductible dans le microbanc conduisent à retirer les deux versions.

### Essai d’encodage binaire

L’essai réserve la récursion aux conteneurs et encode les feuilles scalaires avec les mêmes contrôles de descripteur dans le parent, le même budget et le même ordre de parcours. Le corpus contient 96 phases réelles des Forges, où les deux encodeurs produisent les mêmes graphes et octets, dont 2 625 572 octets transférés. Le microbanc donne un écart médian de +0,048 et −0,022 ms par paquet, dans la dispersion de son A/A [−0,087 à +0,235 ms]. Le Worker aux Forges donne +0,14 ms d’encodage par macro-tic en A/B et +0,20 ms en B/A, et −0,03 puis −0,29 ms de préparation totale. La sauvegarde finale concorde. Le départ de Yes est refusé avec 0,29 Gio libres. L’essai est retiré faute de gain.

### Recherche pondérée

La file n’a besoin des liens précédent et suivant qu’à partir de l’inscription d’une case. L’inscription écrit déjà les deux liens avant toute lecture. La remise à zéro conserve les sentinelles des coûts, des parents, des cases finalisées et de l’appartenance aux seaux. Elle évite deux écritures de lien par case touchée, ainsi que l’initialisation explicite des deux colonnes à la création de l’espace de travail.

Les mêmes destinations que dans perf46 exercent la fin des recherches partielles. Les parents, coûts et cases finalisées correspondent sur 80 418 visites aux Forges et 19 061 sur Yes. Les flèches vont du témoin au candidat, même en ordre B/A. Les médianes de remise à zéro sont en µs par recherche.

| Colonie | A/A | A/B | B/A |
|---|---:|---:|---:|
| Les Forges | 91,24 → 89,64 | 93,65 → 66,97 | 92,66 → 71,95 |
| Yes | 25,24 → 27,34 | 26,56 → 17,77 | 28,57 → 20,19 |

Les médianes des écarts appariés sont de −31,27 et −27,03 µs aux Forges, contre un A/A de −9,59 à +24,19 µs. Sur Yes elles valent −7,64 et −11,42 µs, contre un A/A de −0,55 à +12,91 µs. Le gain mesuré porte sur la remise à zéro.

Sur Yes, quatre blocs appariés de 48 macro-tics de simulation seule donnent +0,66 ms CPU par macro-tic en A/B et +0,49 en B/A. L’étendue [−0,65 à +1,63 ms] reste dans le bruit A/A de perf46. L’empreinte de la sauvegarde finale concorde entre les deux bras.

Aux Forges le banc de simulation seule à deux fils a été interrompu sous 2 Gio. La reprise à un seul Worker est restée à 0,12 Gio au précontrôle après attente. La comparaison du CPU de simulation globale y reste donc à faire. Le coût local et le rejeu strict sont qualifiés.

Les 41 tests de cinq fichiers passent avec `--maxWorkers=1`, dont `shallow-water-v403` et la garde `native-phase-capture297`. Cette dernière a refusé la source du prototype binaire et repasse après son retrait. Le rejeu strict conserve les mondes confirmés, les sons, les messages et tous les octets de sauvegarde sur Yes (134 macro-tics, 554 messages) et aux Forges (135 macro-tics, 795 messages). Les 542 et 547 paquets bruts comparés sont identiques, en-têtes compris. Les relevés et les patches écartés sont sous `tmp/perf-20261202/perf47/`.

### Chrome WebGPU

Le contrôle de fin de lot donne 1,74, 4,12, 4,80, 3,63 et 3,57 Gio libres à cinq secondes d’intervalle. La marge fluctue déjà sous les 3 Gio avant de charger Yes. Le lot n’ouvre pas Chrome. Les deux paires ×1 de `96cc20b43` / `11c978047` sur Yes et la paire ×6 de `27ce8620d` / `2f3ac639b` restent en attente.

## `codex-perf46` · Mesure appariée de la simulation

Le banc `scripts/perf-save-compare.mjs` empaquette le moteur des deux révisions avec la même entrée. Chaque bras charge et valide le même témoin dans son propre fil Node. Après 64 macro-tics d’échauffement, il joue huit blocs appariés de 64 macro-tics en alternant A/B et B/A. Un seul bras avance à la fois. Les deux bras jouent exactement les mêmes bornes Core. Le compteur CPU du fil est relevé une fois par bloc. La mesure murale et la mémoire libre aux bornes sont aussi gardées. Les publications, le rendu et l’écriture finale de la sauvegarde restent hors de ce chronomètre.

Les mesures ci-dessous sont en ms CPU par macro-tic. Les écarts appariés valent toujours B − A. La médiane de ces écarts peut différer de la différence des deux médianes de bras.

| Colonie | A/A, médianes des bras [min ; max] | Écart CPU médian [min ; max] | Écart mural médian [min ; max] |
|---|---|---|---|
| Les Forges | 46,75 [40,53 ; 53,23] / 46,13 [40,52 ; 53,72] | −0,62 [−4,41 ; +3,91] | +1,67 [−7,51 ; +15,76] |
| Yes | 27,84 [24,42 ; 37,13] / 28,07 [22,95 ; 41,02] | −0,36 [−2,69 ; +3,89] | +0,81 [−6,10 ; +12,06] |

Dans le précédent banc du Worker, les quatre médianes murales de simulation des Forges s’étendaient de 58,55 à 81,56 ms. Le nouveau contrôle compare le même bloc du jeu dans les deux bras et réduit l’étendue des écarts. La précision reste de l’ordre de quelques ms par macro-tic dans cette session. La mémoire libre minimale relevée aux bornes A/A était de 0,52 Gio aux Forges et 0,35 Gio sur Yes.

Le rejeu empaqueté mesure aussi deux passages du Worker complet à ×6 sous horloge virtuelle, sur 126 macro-tics réels par bras après 49 d’échauffement. Le total est le CPU du fil. Les sous-postes sont des temps muraux mesurés dans les fonctions, en ms par macro-tic. La préparation couvre les Fulls et les phases, hors envoi et hors observation. Le tas Node est plafonné à 1 200 Mio pour ce contrôle sous surveillance mémoire.

| Colonie | CPU total du fil | Simulation | Préparation | Observation | Envoi |
|---|---:|---:|---:|---:|---:|
| Les Forges | 52,58 / 51,10 | 33,82 / 32,80 | 14,88 / 14,57 | 2,00 / 1,79 | 0,98 / 0,95 |
| Yes | 33,48 / 32,12 | 21,73 / 21,83 | 8,95 / 8,66 | 1,17 / 1,14 | 0,85 / 0,85 |

Les deux passages plus calmes reproduisent bien le coût de préparation aux Forges. Leur écart de 0,31 ms est inférieur à l’écart mural de simulation de 1,02 ms. La forte dispersion du banc précédent ne peut donc pas être attribuée à la préparation seule. Sur ces passages, le champ pondéré prend 2,50 à 2,55 ms aux Forges et 1,08 à 1,13 ms sur Yes. Les durées de ce rejeu Node ne donnent pas un débit Chrome.

### Effet des lots perf43 à perf45

`9ebe73eea` contient déjà l’intégration de perf43. La comparaison demandée avec `275190a13` couvre donc perf44 et perf45. `27ce8620d`, le parent d’intégration de perf43, donne la comparaison cumulée des trois lots. Ces trois révisions utilisent le schéma 498.

| Colonie | Témoin A | Médianes des bras A → B | Δ médian A/B | Δ médian B/A | Δ combiné [min ; max] |
|---|---|---|---:|---:|---|
| Les Forges | `9ebe73eea` | 46,26 → 47,35 | −0,86 | −2,93 | −0,86 [−7,59 ; +6,38] |
| Les Forges | `27ce8620d` | 41,50 → 42,11 | +2,45 | −0,73 | +0,01 [−3,89 ; +7,81] |
| Yes | `9ebe73eea` | 28,08 → 27,84 | −0,48 | −2,08 | −1,84 [−3,64 ; +1,22] |
| Yes | `27ce8620d` | 31,13 → 28,69 | −2,45 | −1,71 | −2,45 [−5,84 ; +1,23] |

Sur Yes, les deux ordres penchent en faveur des trois lots cumulés. Cinq blocs sur huit vont dans ce sens et l’écart médian reste dans l’étendue A/A. Aux Forges, les ordres divergent pour le cumul et la médiane se situe à +0,01 ms. Ces données ne suffisent pas à établir un gain global. Dans chaque comparaison, les octets de la sauvegarde finale donnent la même empreinte SHA-256 dans les deux bras, après 576 macro-tics joués. L’empreinte du fichier RimWorld privé de Yes est identique avant et après conversion. Les JSON bruts sont sous `tmp/perf-20261202/perf46/`.

### Libération des champs pondérés partiels

Le profil des Forges attribuait 406 ms à l’avancée du champ pondéré sous `planWork`. À la fin d’une décision, une recherche partielle avec espace de travail réutilisable libérait d’abord sa file, puis parcourait de nouveau toutes les cases touchées en deux passes. La remise à zéro consomme désormais une seule passe, qui vide aussi les seaux de la file. Les champs indépendants et la finalisation des résultats publics suivent leur chemin habituel.

Le microbanc reprend les destinations de 12 trajets actifs aux Forges et de 8 sur Yes après échauffement. Les tableaux de parents, de coûts et de cases finalisées sont identiques, avec 80 418 et 19 061 visites. Les valeurs sont des médianes en µs par libération. Les flèches vont toujours de A vers B.

| Colonie | A/A | A/B | B/A | Simulation entière, Δ médian A/B ; B/A | Δ combiné [min ; max], ms CPU/macro-tic |
|---|---:|---:|---:|---:|---|
| Les Forges | 137,22 → 155,38 | 168,85 → 107,85 | 140,94 → 120,87 | −0,74 ; +0,36 | +0,24 [−4,39 ; +2,47] |
| Yes | 26,29 → 27,47 | 28,40 → 21,29 | 27,38 → 22,09 | +0,62 ; −1,09 | −0,50 [−2,45 ; +1,50] |

Le gain local justifie la suppression du parcours. Les deux ordres ne dégagent aucun gain global au-dessus du bruit A/A. Les deux bras produisent les mêmes sauvegardes après les blocs de simulation. Les mémoires libres minimales aux bornes étaient de 1,71 Gio aux Forges et 2,08 Gio sur Yes.

Le typage et les 30 tests de six fichiers passent avec `--maxWorkers=1`, dont `shallow-water-v403`, `owned-navigation-kernel-379`, `candidate-decision-scratch-379` et `fine-overfull-join297`. Le rejeu strict conserve les mondes confirmés, événements audio, messages et octets de sauvegarde sur 204 macro-tics sur Yes et 193 aux Forges. Les 790 et 753 paquets bruts sont identiques, en-têtes compris.

### Chrome WebGPU

La première tentative sur Yes à ×1 reprend le témoin `96cc20b43` des builds conservés de perf41. Le départ dépasse le seuil de 3 Gio, avec un précontrôle à 3,62 Gio. Le chargement atteint un minimum de 0,01 Gio. La fenêtre est refusée avant le chronomètre à 0,46 Gio, sous le seuil de 0,7 Gio. Le banc ferme son Chrome. Les six mesures suivantes hors banc varient de 0,32 à 4,51 Gio en 45 secondes, lors des travaux d’assets. La trace du refus est dans `tmp/perf-20261202/perf42/perf41-repris46-p1-x1-yes-a1-pressure.json`.

Une tentative est écartée, sans fenêtre mesurée. Les deux paires de perf41 sur Yes à ×1 et la paire `9ebe73eea` / `275190a13` aux Forges à ×6 restent en attente d’une marge stable. Les Vite sur 5173 et 5191 sont restés en service.

## `codex-perf45` · Calcul du champ pondéré à ×6

Témoin `1981430ba`, schéma 498. Les deux builds du banc A/A ont la même empreinte. Le Worker est empaqueté avec esbuild et recharge la sauvegarde à chaque bras. Les relevés couvrent 126 macro-tics à ×6 après 45 d’échauffement. Le contrôle SHA-256 du fichier RimWorld de Yes est identique avant et après conversion. Le profil de référence des Forges attribuait 406 ms à l’avancée du champ sous `planWork`, dont 190 ms dans la lecture des coûts.

| Colonie | Première paire A/A, médiane | Seconde paire A/A, médiane | Étendue des moyennes de préparation |
|---|---:|---:|---:|
| Yes | 46,42 → 45,13 | 45,28 → 46,76 | 19,14–25,75 |
| Les Forges | 81,56 → 58,55 | 70,79 → 58,57 | 27,78–47,24 |

Les chiffres sont en ms murales par macro-tic. La préparation rapporte les publications hors envoi à tous les macro-tics. L’étendue A/A porte sur les quatre médianes de chaque colonie. Les extrêmes de chaque bras sont conservés dans les relevés bruts.

### Essais de borne du terrain

Le prototype du champ pondéré part du minimum de terrain commun aux deux programmes de déplacement humain. Ce minimum reste valide quand une case répète le coût d’un meuble. Les couches additives admises sont positives ou nulles et la conversion en unités Core est monotone. Le champ peut écarter un pas quand ce minimum exclut déjà toute amélioration stricte. La lecture de chaque pas est inchangée pour la faune, les programmes publics, les coûts additifs sans preuve et les surcouches d’évitement des raids. L’ordre de relaxation et les couches d’égalités sont conservés.

Le premier essai arrondit la borne dans la boucle. Il garde exactement 158 740 cases pondérées visitées sur Yes et 469 356 aux Forges. Les lectures de coûts passent de 392 636 à 309 276 sur Yes et de 1 035 706 à 712 801 aux Forges dans les deux ordres. Pendant la fenêtre, les contrôles de signe des perceptions humides passent de 60 048 et 128 428 lectures à zéro après échauffement. Le temps global sur Yes monte dans les deux paires du premier essai (38,86 → 47,95 et 39,68 → 43,14 ms). Aux Forges il donne 66,09 → 66,60 et 71,50 → 61,45 ms. Le champ pondéré des Forges passe de 7,226 à 6,453 et de 5,502 à 5,525 ms. Le second essai prépare une fois le barème des valeurs de terrain non signées avec le même arrondi Core.

La variante au barème donne 6,261 → 4,231 ms de champ pondéré aux Forges en A/B. Un relevé de 0,23 Gio pendant le bras témoin du B/A fait écarter cette seconde paire. La reprise avec les mêmes builds donne 3,423 → 4,593 ms de champ et 37,38 → 59,49 ms de simulation en B/A. La préparation, inchangée dans le code, varie de 20,85 à 28,53 ms sur cette reprise. Un contrôle direct sur douze trajets présents dans la sauvegarde des Forges retrouve des champs identiques sur 80 418 cases. Le contrôle avec les mêmes programmes chauds et les tableaux réutilisés donne lui aussi des écarts CPU dans les deux sens. La borne par case et sa table d’arrondi sont retirées faute de gain de temps reproductible.

### Preuve de signe reprise à chaque capture

Le calcul des coûts reprend la preuve de signe de la carte des perceptions humides déjà capturée. La carte n’est parcourue qu’au premier usage de la couche. Une écriture qui recrée la couche recrée aussi sa preuve, y compris si une perception devient négative.

| Colonie | Ordre | Simulation, médiane [min–max], ms par macro-tic | Préparation moyenne, ms par macro-tic | Contrôle du signe, ms sur 126 macro-tics |
|---|---|---|---:|---:|
| Yes | A/B | 66,56 [31,23–264,53] → 66,59 [32,12–274,56] | 26,37 → 26,18 | 4,010 → 0,337 |
| Yes | B/A | 56,58 [34,67–273,92] → 52,83 [30,22–197,44] | 23,95 → 21,70 | 3,323 → 0,274 |
| Les Forges | A/B | 87,16 [40,72–503,81] → 57,18 [31,27–357,84] | 40,83 → 29,05 | 5,965 → 0,350 |
| Les Forges | B/A | 51,16 [21,91–300,71] → 48,35 [31,23–124,79] | 24,74 → 22,98 | 3,152 → 0,805 |

Les flèches vont du témoin au candidat. Les 60 048 et 128 428 lectures sont supprimées après échauffement, avec les mêmes lectures de coûts d’arêtes et visites du champ dans chaque bras. Le gain local est de 0,024 à 0,029 ms par macro-tic sur Yes et de 0,019 à 0,045 ms aux Forges. La préparation des publications, inchangée, est trop dispersée pour attribuer la baisse de la simulation entière à cette seule opération. Le coût dominant reste le champ pondéré lui-même, puis le reste de la planification.

### Exactitude

Le typage passe, ainsi que les 28 tests ciblés de huit fichiers lancés avec `--maxWorkers=1`. Le nouveau cas vérifie le passage à un coût négatif après une écriture du terrain, puis le retour à un coût positif, sans modifier l’ancienne capture. Le rejeu strict retrouve les mêmes messages, mondes confirmés, événements audio et octets de sauvegarde sur 204 macro-tics sur Yes et 193 aux Forges. Les 790 et 753 paquets bruts comparés sont identiques, en-têtes compris. Les relevés, patches écartés et comparaisons sont sous `tmp/perf-20261202/perf45/`.

### Chrome WebGPU

Le relevé après le typage donnait 4,04–4,38 Gio disponibles. Le bras témoin sur Yes à ×1 utilisait le build conservé de `96cc20b43` (comparaison prévue avec `11c978047`). Il a ouvert Chrome à 3,25 Gio et commencé la fenêtre à 1,13 Gio. La fenêtre a été interrompue à 0,69 Gio. Les deux paires de perf41 restent à mesurer. La trace d’interruption est conservée sous `tmp/perf-20261202/perf42/perf41-repris45-x1-yes-a1-pressure.json`.

La paire ×6 des Forges compare `27ce8620d`, avant les deux lots, au code de `1981430ba`, perf43 et perf44 intégrés. Le candidat reprend le build de perf44 dont les sources et les fichiers publics correspondent à ce tip. Le témoin a ouvert Chrome à 3,14 Gio. La mémoire est descendue à 0,02 Gio pendant le chargement, puis le départ a été refusé à 0,31 Gio en pause, avant le chronomètre. Après fermeture, les relevés ont diminué de 3,13 à 2,84 Gio. La paire reste à mesurer. Le build du témoin et la trace sont sous `tmp/perf-20261202/perf42/`, avec le préfixe `perf43-et44-repris45`. Le serveur de Saf est resté en service.

## `codex-perf44` · Joignabilité des promenades et planification du travail

Témoin `5c4a5812e`, schéma 498. Le banc empaquette le Worker avec esbuild et recharge la sauvegarde à chaque bras. Il chauffe pendant 45 macro-tics à ×6, puis en mesure 126 pour une demande de 120. Le fichier RimWorld de Yes est resté intact. Le calendrier du banc donne 268 phases d’acteurs et 22 publications d’état sur Yes, 279 et 13 aux Forges. Les temps ci-dessous sont muraux. La préparation rapporte le coût des publications hors envoi à tous les macro-tics.

| Colonie | Première paire A/A, médianes de simulation | Seconde paire A/A, médianes de simulation | Étendue des moyennes de préparation |
|---|---:|---:|---:|
| Yes | 58,49 → 40,39 | 37,12 → 41,45 | 15,34–23,37 |
| Les Forges | 63,46 → 60,32 | 58,97 → 48,13 | 25,19–30,70 |

### Promenade

Une question de joignabilité peut parcourir le graphe cardinal de la grille de navigation du Worker, avec les portes et les autres obstacles de la décision. Tout pas diagonal admis a un détour cardinal. Le graphe répond à la question de l’existence du trajet. Le champ pondéré continue de fournir le chemin, ses parents et l’ordre des égalités. Les contrôles de destination, de zone et de température et l’ordre des tirages restent en place. La file du graphe est allouée au premier besoin et réutilisée par carte. Elle représente 244 Kio pour une carte de 250 × 250, en plus des pages construites à la demande.

Le premier essai utilise le graphe pour toutes les questions admissibles. Sur Yes, ses 314 recherches descendent de 91 228 à 32 155 cases pondérées visitées. Le temps de promenade passe de 4,01 à 3,17 ms par macro-tic en A/B et de 5,14 à 2,65 ms en B/A. Aux Forges, les 613 recherches visitent 44 220 cases dans les deux bras, avec 28 régions de pages explorées en plus. Le premier témoin des Forges démarre avec 0,65 Gio libres et atteint 1 436 ms sur un seul macro-tic. Cette paire est écartée pour le chronométrage. La série suivante réserve le graphe aux demandes d’au moins 16 cases en distance de Manhattan. Les demandes proches continuent d’avancer le champ pondéré que le prochain trajet pourra reprendre.

### Comparaison du candidat

Le planificateur du Worker garde le dernier ordre des familles de travail d’un colon. Chaque décision relit toutes ses priorités effectives pour valider cet ordre, y compris les restrictions et le mode de l’onglet Travail. Le filtre des familles disponibles reste local à la décision. Le comparateur et l’ordre de départage sont ceux du calcul d’origine.

Les flèches vont du témoin au candidat. Les crochets donnent les extrêmes par macro-tic pour la simulation. Les durées de simulation, de préparation et de promenade sont en ms par macro-tic. L’ordre des familles est chronométré en ms cumulées sur les 126 macro-tics.

| Colonie | Ordre | Simulation, médiane [min–max] | Préparation, moyenne | Promenade, moyenne | Ordre des familles |
|---|---|---|---:|---:|---:|
| Yes | A/B | 63,93 [24,34–315,37] → 53,83 [28,32–232,68] | 26,15 → 24,10 | 5,98 → 3,91 | 3,78 → 1,07 |
| Yes | B/A | 64,50 [32,36–278,99] → 61,36 [34,15–339,75] | 28,07 → 26,88 | 6,63 → 4,71 | 1,90 → 1,08 |
| Les Forges | A/B | 101,19 [51,20–244,94] → 86,93 [42,48–410,45] | 47,06 → 41,32 | 6,23 → 5,94 | 23,60 → 16,90 |
| Les Forges | B/A | 47,81 [25,05–138,20] → 66,22 [36,38–382,07] | 24,19 → 36,54 | 3,10 → 4,71 | 11,24 → 7,22 |

Sur Yes, les visites pondérées tombent à 32 449 (−64,4 %) dans les deux ordres, avec 1 094 régions de pages parcourues. Aux Forges, elles restent à 44 220 et le graphe ajoute 12 régions. Les temps de promenade des Forges varient selon l’ordre. Le calcul de l’ordre des familles baisse dans les deux ordres sur les 106 appels aux Forges, de 0,032 à 0,053 ms par macro-tic. Les trois appels sur Yes sont trop peu nombreux pour conclure sur ce poste. Les médianes de Yes varient déjà de 37,12 à 58,49 ms en A/A. Aux Forges, elles vont de 48,13 à 63,46 ms en A/A et s’inversent dans la comparaison du candidat. La préparation, inchangée dans le code, suit la dispersion du banc. Aucun gain du temps total de simulation n’est établi.

### Exactitude

Le typage passe, ainsi que les 38 tests ciblés de huit fichiers lancés avec `--maxWorkers=1`. Le nouveau test confronte les chemins à ceux du champ pondéré avec une porte ouverte ou fermée, une origine bloquée et des cibles proches puis lointaines. Le rejeu strict sur le parcours de production retrouve les mêmes messages, mondes confirmés, événements audio et octets de sauvegarde. Il compare 204 macro-tics sur Yes (802 messages, 790 paquets bruts) et 193 aux Forges (1 001 messages, 753 paquets bruts). Les paquets bruts coïncident, en-têtes graphiques compris.

Les relevés, les reçus du rejeu et les scripts de mesure sont sous `tmp/perf-20261202/perf44/`. Les plus gros postes restants sont le calcul des chemins eux-mêmes aux Forges et le reste de la planification.

### Chrome WebGPU

Le contre-contrôle de perf41 a repris les builds `96cc20b43` et `11c978047`. Le premier bras témoin sur Yes à ×1 s’est ouvert avec 3,89 Gio libres. La fenêtre a démarré à 0,96 Gio et a été interrompue à 0,68 Gio. Les relevés après fermeture sont remontés à 4,80–5,11 Gio. Le deuxième départ a vu un minimum de 0,09 Gio pendant le chargement, puis 0,58 Gio avant la fenêtre. Une fenêtre est écartée et un départ refusé avant le chronomètre. Les deux paires de perf41 restent à mesurer. Les traces d’interruption sont sous `tmp/perf-20261202/perf42/`, avec les préfixes `perf41-repris44` et `perf41-repris44-r2`.

Les deux builds ×6 de perf44 sont prêts sous `tmp/perf-20261202/perf42/worker-client-perf44-candidat-{a,b}/`. Aux Forges, le témoin a été refusé avant sa fenêtre à 0,41 Gio, puis à 0,54 Gio avec les mêmes builds. La paire reste à mesurer. Les relevés de mémoire à la fermeture du dernier Chrome du banc sont descendus de 3,04 à 2,93 Gio. Aucune fenêtre Chrome complète ne permet de comparer le débit, les temps de Worker ou les images longues de ces paires.

## `codex-perf43` · Simulation du Worker sous Node

Témoin `9e7a7b096`, schéma 495. Le banc empaquette le Worker avec esbuild et recharge la sauvegarde pour chaque bras. À ×6, il chauffe pendant 45 macro-tics et en mesure 126 pour une demande de 120, avec le même calendrier de publications par colonie. Yes produit 268 phases d’acteurs et 22 publications d’état, Les Forges 279 et 13. Les mesures de simulation sont des durées murales par macro-tic. La préparation est la moyenne des captures et de la préparation des publications, hors envoi, rapportée à tous les macro-tics. La mesure CPU de fil sous Windows a une résolution d’environ 15,6 ms. Elle sert de contrôle sur une fenêtre entière.

### Profil et bruit du témoin

| Poste inclusif dans le profil CPU, en secondes | Yes | Les Forges |
|---|---:|---:|
| Passe faune | 2,66 | 2,37 |
| Dont promenade | 0,98 | 1,01 |
| Planification du travail | 0,21 | 1,50 |
| Dont avancée du champ pondéré | 0,01 | 0,41 |

La recherche du point de départ d’une promenade domestique coûte 223 ms sur Yes, dont 197 ms pour les demandes de joignabilité. Aux Forges, préparer les coûts de navigation paresseux coûte 325 ms et vérifier les soins et l’âge dans la passe faune compte aussi parmi les postes visibles. Les durées inclusives se recouvrent. Le profil couvre aussi la chauffe.

| Colonie | Première paire A/A | Seconde paire A/A | Étendue des quatre médianes de simulation | Étendue des moyennes de préparation |
|---|---:|---:|---:|---:|
| Yes | 46,07 → 46,88 | 44,80 → 38,35 | 38,35–46,88 | 12,75–13,77 |
| Les Forges | 71,76 → 66,37 | 63,65 → 65,19 | 63,65–71,76 | 19,94–23,69 |

Le temps CPU moyen de simulation varie de 33,37 à 36,98 ms sur Yes et de 50,36 à 52,63 ms aux Forges dans ces mêmes bras A/A. La série A/A précède l’ajout du chronomètre du champ pondéré. Dans chaque comparaison A/B, les deux bras portent la même instrumentation.

### Essais alternés

Les flèches vont du témoin vers le candidat, même quand le candidat passe en premier. Les crochets donnent le minimum et le maximum par macro-tic dans chaque bras. Toutes les valeurs sont en ms.

| Essai | Colonie | Ordre | Simulation, médiane [min–max] | Préparation, moyenne |
|---|---|---|---|---:|
| File et choix du travail | Yes | A/B | 29,66 [17,26–133,28] → 44,15 [27,81–182,34] | 11,12 → 11,77 |
| File et choix du travail | Yes | B/A | 40,04 [23,60–165,70] → 39,48 [26,66–166,99] | 11,90 → 10,90 |
| File et choix du travail | Les Forges | A/B | 58,32 [26,70–181,33] → 58,59 [28,54–173,77] | 23,23 → 21,92 |
| File et choix du travail | Les Forges | B/A | 46,77 [25,98–176,33] → 64,00 [39,09–153,27] | 20,02 → 22,70 |
| Couche de coût minimale | Yes | A/B | 37,26 [24,87–161,93] → 33,88 [24,47–132,99] | 12,40 → 10,93 |
| Couche de coût minimale | Yes | B/A | 44,39 [23,79–181,29] → 38,66 [20,19–150,67] | 12,56 → 12,06 |
| Couche de coût minimale | Les Forges | A/B | 49,98 [29,54–253,26] → 72,63 [32,45–389,42] | 19,86 → 22,52 |
| Couche de coût minimale | Les Forges | B/A | 73,36 [36,65–225,60] → 48,19 [26,41–126,31] | 24,46 → 19,09 |

Le premier essai lit par quatre les têtes de la file circulaire et remplace un tri stable par une sélection directe du premier travail. Le coût CPU moyen du champ pondéré augmente dans les quatre comparaisons. Les deux modifications sont retirées. La note de perf21 signalait déjà une sélection directe du premier travail dans un essai qui remaniait aussi les indices de piles.

Le second essai résout ensemble les cases où le colon peut s’arrêter et termine la couche de coût minimale. Il garde le départage par longueur de chemin, puis par ordre des candidats. Sur Yes, le compteur de contrôle trouve deux lectures et zéro case pondérée visitée dans les deux bras. Les écarts de temps total sur Yes ne peuvent donc pas être attribués à une réduction du parcours pondéré.

Aux Forges, les 65 appels du chemin ciblé passent de 23 142 à 6 381 cases visitées (−72,4 %) dans les deux ordres. Leur durée cumulée passe de 42,24 à 19,02 ms en A/B et de 48,99 à 15,59 ms en B/A, soit une économie locale de 0,18 à 0,27 ms par macro-tic. La simulation entière s’inverse selon l’ordre et la préparation suit la même dispersion. Le gain mesuré se limite au calcul des trajets à plusieurs cases de contact. Le champ vide la couche entière au premier coût atteint et conserve sa frontière. Les demandes ultérieures reprennent le même ordre de parcours et retrouvent les mêmes parents.

### Exactitude

Le typage passe, ainsi que les 13 tests ciblés de quatre fichiers lancés avec `--maxWorkers=1`. Ils couvrent le départage par nombre de pas et la reprise vers une case plus éloignée. Le rejeu strict sur le parcours de recherche de production retrouve les mêmes messages, mondes confirmés, événements audio et octets de sauvegarde finale. Sur Yes, il compare 310 macro-tics, 1 221 messages et 1 209 paquets bruts. Aux Forges, il compare 316 macro-tics, 1 501 messages et 1 256 paquets bruts. Tous les paquets bruts comparés sont identiques, en-têtes graphiques compris.

Les profils, mesures, compteurs de visites, preuves de rejeu et le diff du premier essai sont sous `tmp/perf-20261202/perf43/`.

### Chrome WebGPU

Le contre-contrôle de perf41 reprend les builds `96cc20b43` et `11c978047`. Le premier bras sur Yes à ×1 démarre avec 3,90 Gio libres et commence sa fenêtre à 0,75 Gio. La fenêtre est interrompue à 0,69 Gio. Après fermeture du Chrome du banc, quatre relevés donnent de 1,87 à 2,21 Gio, sous le seuil de lancement de 3 Gio. Une fenêtre est écartée. Les deux paires de perf41 et la paire ×6 du candidat restent à mesurer. La trace d’interruption est `tmp/perf-20261202/perf42/perf41-repris43-x1-yes-a1-pressure.json`.

La réduction des visites du champ est conservée sur la preuve Node et le rejeu strict. Le débit dans le client à ×6 et la régularité à ×1 restent à mesurer. Dans la simulation, les recherches de promenade et le reste de la planification concentrent encore les postes dominants.

## `codex-perf42` · Contre-mesure de perf41 et préparation du Worker

Le contre-contrôle utilise le schéma 495. Le témoin A est `96cc20b43` et le candidat B `11c978047`. Chaque bras ouvre un Chrome WebGPU frais sur Yes, audio et musique coupés, avec cinq secondes de chauffe et une fenêtre prévue de 50 s. Le banc vérifie les processus Chrome et Node et exige 0,7 Gio disponibles avant la fenêtre et à chaque sondage. Les compteurs Windows signalent la pagination soutenue à partir de trois sondages consécutifs à au moins 32 Mio/s en lecture de pages ou 16 Mio/s en écriture. Le serveur de Saf sur le port 5173 reste en service.

| Yes ×1, essai du bras A | Gio libres avant la fenêtre | Gio au rejet | Étape du rejet |
|---|---:|---:|---|
| Import direct, essai 1 | 1,016 | 0,662 | Pendant la fenêtre |
| Import direct, essai 2 | 0,693 | 0,693 | Avant le chronomètre |
| Import direct, essai 3 | 1,309 | 0,659 | Pendant la fenêtre |
| Rechargement de la conversion vérifiée | 0,737 | 0,620 | Pendant la fenêtre |
| Rechargement, compteur natif de pagination | 0,55 | 0,55 | Avant le chronomètre |
| Rechargement, tas V8 ordinaire | 0,908 | 0,664 | Pendant la fenêtre |

Le rechargement utilise les octets de la conversion produite par le client. Le banc exige le même SHA-256 du monde et les mêmes pixels d’ouverture que l’import direct. Le dernier essai retire le plafond V8 surélevé de l’ancien banc. Quatre fenêtres à ×1 sont interrompues et deux départs sont refusés avant le chronomètre. Aucune paire ne permet de confronter les comptes aux écarts A/A de perf38b (0 à 3 images au-delà de 50 ms, 2 au-delà de 100 ms et 0 au-delà de 250 ms, maxima distants de 124,9 à 320,7 ms). Le Worker empaqueté de perf41 a la même empreinte sur les deux révisions. Le relevé final hors banc va de 2,87 à 3,82 Gio disponibles sur 45 s, dans la plage déjà essayée.

### Banc Worker

Le premier candidat cumule deux essais. Le producteur des lignes d’acteurs reprend la preuve d’une différence scalaire sur un acteur dont il possède la source, et évite la comparaison de la copie gelée dans ce cas. Le candidat snapshot marque directement les captures d’apparence existantes à relire avec le numéro de visite, à la place du Set temporaire de ressources touchées.

Le banc Node empaqueté traite 180 macro-tics après 45 d’échauffement. Les calendriers restent identiques par colonie, avec 398 phases d’acteurs et 20 publications d’état aux Forges, 387 et 30 sur Yes. Les durées murales sont en ms par macro-tic, A → B.

| Colonie | Ordre | Simulation | Préparation | Lignes d’acteurs | Snapshot, dont apparence |
|---|---|---:|---:|---:|---:|
| Les Forges | A/B | 72,00 → 95,65 | 33,61 → 42,38 | 7,19 → 9,45 | 7,91 → 11,17 |
| Les Forges | B/A | 64,45 → 131,28 | 27,63 → 55,14 | 5,79 → 11,86 | 7,00 → 16,71 |
| Yes | A/B | 47,54 → 48,91 | 15,81 → 18,24 | 2,27 → 2,62 | 3,63 → 4,40 |
| Yes | B/A | 57,42 → 52,07 | 19,69 → 17,88 | 2,60 → 2,59 | 4,33 → 3,87 |

La simulation commune varie de +23,65 et +66,83 ms aux Forges dans les bras candidats. La préparation, les lignes et le snapshot y montent dans les deux ordres. Le changement de charge interdit une attribution de cette hausse à un seul des deux essais. Le résultat sur Yes change de signe selon l’ordre. À ×6 dans Chrome, deux départs sont écartés avant chronomètre, à 0,562 Gio aux Forges et 0,561 Gio sur Yes. Le débit confirmé et le temps actif du Worker restent sans comparaison valide.

L’essai acteurs seul reprend les Forges au temps CPU du thread Node. Chaque fenêtre couvre 126 macro-tics, 279 phases d’acteurs et 13 publications d’état. Les colonnes sont en ms CPU par macro-tic, A → B.

| Ordre | Lignes d’acteurs | Préparation | Encodage | Simulation |
|---|---:|---:|---:|---:|
| A/B | 5,825 → 5,468 | 26,087 → 27,659 | 2,849 → 5,103 | 54,540 → 62,373 |
| B/A | 5,230 → 4,341 | 21,619 → 22,857 | 3,341 → 5,325 | 46,873 → 45,508 |

Le temps CPU des lignes baisse de 0,36 et 0,89 ms. La préparation augmente de 1,57 et 1,24 ms dans les mêmes paires, avec une hausse de l’encodage dont le code est commun aux deux bras. La préparation complète ne montre aucun gain répétable.

Les 51 tests ciblés de six fichiers passent. Le rejeu strict des deux essais exerce le chemin d’acteurs de production. Il donne les mêmes messages, états confirmés, événements audio et octets de sauvegarde sur Yes (134 macro-tics, 554 messages) et aux Forges (135 macro-tics, 792 messages). Les 542 et 547 messages contrôlés sur le fil sont également identiques. Les essais sont retirés faute de gain de préparation qualifié. Les diff des essais, les relevés bruts et les builds du contre-contrôle perf41 sont sous `tmp/perf-20261202/perf42/`.

## `codex-perf41` · Rattrapage continu de la présentation

Témoin `d18b9568d`, schéma 493. Lorsqu’une réception groupée laisse plus de 100 ms d’historique au-delà de la réserve de 36 ms, le client compte le temps normal déjà écoulé depuis son dernier RAF. Il résorbe ensuite l’excès en lisant l’historique confirmé jusqu’à 1,2 fois la cadence nominale. L’accélération commence à la réception, s’arrête à la réserve et finit au plus tard à 600 ms. Un excès incompatible avec le temps restant conserve le raccord immédiat à la réserve. Un nouveau reçu ne repousse pas l’échéance. Le plafond existant de 250 ms, les changements de vitesse, la pause, le démarrage et les vrais retards de réception conservent leurs chemins.

Le seuil de 100 ms demande déjà 500 ms de rattrapage à +20 % si le producteur continue au nominal. La fenêtre de 600 ms couvre les 575 ms qu’exigeraient les 4,141 tics d’excès du minage à ×6 avant prise en compte du temps normal écoulé. La sonde reprend le curseur 2 157,063, la borne 2 162,5 et l’intervalle de réception conservés dans la trace des deux applications de 62 et 25 ms. Elle rejoue ensuite un flux nominal de reçus toutes les 20 ms et des RAF toutes les 5 ms.

| Reprise de la trace | Avance instantanée à la réception | Cadence maximale après réception | Retour à la réserve |
|---|---:|---:|---:|
| Témoin | 4,141 tics | 1,00× nominal | immédiat |
| Candidat | 0 tic | 1,20× nominal | 375 ms |

Le scénario récupérable vérifie l’absence de déplacement à chaque réception, une lecture entre le nominal et 1,2× pendant le rattrapage, un retour à la réserve avant l’échéance et le respect de la borne confirmée. Le scénario hors budget exige l’égalité à la réserve dès la réception. Pour les preuves de trajectoire et de départ de contact du minage, le plafond de vitesse tient compte exclusivement de la durée effectivement accélérée entre deux poses. Il exige une vitesse identique aux deux poses, aucun raccord et deux positions dans l’historique confirmé.

| Chrome WebGPU natif | Images soumises | Raccords d’excès | Rattrapages | Alertes soumises prouvées comme départs de contact | Retard maximal au dernier World reçu, tics locaux | Max RAF |
|---|---:|---:|---:|---:|---:|---:|
| Minage | 9 079 | 0 | 2 | 2 | 4,42 | 74,0 ms |
| Abattage | 8 346 | 0 | 0 | 8 | 2,89 | 48,3 ms |

Les deux passages natifs qualifient les 44 changements de vitesse, avec une réponse maximale de 68,6 ms. Les rapports sont sous `tmp/test-runs/perf41-native41-{mine,chop}/artifacts/`. Le typage final et 49 tests de huit fichiers voisins passent. Le rejeu strict produit les mêmes messages, états confirmés, événements audio et octets de sauvegarde sur Yes (310 macro-tics, 1 221 messages, 330 événements audio) et aux Forges (316 macro-tics, 1 499 messages, 1 934 événements audio). Les 1 209 et 1 256 messages mesurés sur le fil sont également identiques. La source RimWorld de Yes conserve son SHA-256.

Dans le minage stressé, le témoin saute de 2 154,565 à 2 160,504 après l’application de 62,8 ms. Le saut passe par-dessus le déclencheur du second blocage. Sur le candidat, les deux applications sont effectivement retardées de 62,3 et 25,2 ms. La preuve enregistrée au premier départ de contact du colon 12409 entre 2 156,932 et 2 158,384 montre une lecture continue à 1,20× pendant 33,6 ms. L’ancien plafond nominal de cette preuve refusait le départ. La preuve finale qualifie les trois départs enregistrés du candidat et laisse les 13 discontinuités inexpliquées du témoin en échec. La réception suivante dépasse le budget restant du rattrapage commencé au premier blocage, ce qui exerce le raccord de secours de 2 159,308 à 2 163,704. Les captures d’origine sont sous `tmp/test-runs/perf41-stress41-{a,b}-mine/artifacts/`.

### Fenêtres de jeu sans profileur

Chaque bras utilise un seul client Chrome WebGPU, une sauvegarde rechargée, le son et la musique coupés et cinq secondes de chauffe à la vitesse mesurée. Le banc relève la mémoire disponible et les processus Chrome et Node avant le lancement et avant la fenêtre, puis échantillonne la mémoire chaque seconde. Il écarte les fenêtres avec moins de 1 Gio disponible avant ou pendant la mesure.

| Bras écarté avant la mesure | Disponible après chauffe | Minimum au chargement |
|---|---:|---:|
| Yes ×1, premier départ A | 0,51 Gio | 0,13 Gio |
| Yes ×1, reprise A | 0,59 Gio | 0,36 Gio |
| Les Forges ×6, premier départ A | 0,58 Gio | 0,36 Gio |

Un Chrome déjà ouvert est passé de 571 à 1 852 Mio de mémoire résidente entre le lancement et la première fenêtre. Après les vérifications, la mémoire disponible varie encore de 0,15 à 1,02 Gio sur 50 s sans client du banc. Les relevés de processus et de mémoire sont sous `tmp/perf-20261202/perf41/`. Ces départs ne produisent aucune paire comparable au bruit A/A historique. Les intervalles RAF, la fréquence des raccords et le retard maximal en jeu libre restent à qualifier. Les deux builds de mesure sont conservés pour la reprise.

#### Reprise avant intégration

Les deux builds gelés sont servis avec le même banc. Le seuil demandé est de 1,5 Gio disponibles avant la fenêtre et pendant la mesure, avec un relevé des autres processus Chrome et Node. Le banc laisse d’abord le jeu en pause jusqu’à 45 ou 60 s lorsque la mémoire est insuffisante. Le serveur de Saf sur le port 5173 reste en service.

| Chargement écarté | Disponible au lancement | Minimum au chargement | Disponible à la fin de l’attente en pause |
|---|---:|---:|---:|
| Yes ×1, A, essai 1 | 1,73 Gio | 0,15 Gio | 0,76 Gio |
| Yes ×1, A, essai 2 | 3,02 Gio | 0,13 Gio | 0,47 Gio |
| Yes ×1, A, essai 3 | 4,22 Gio | 0,42 Gio | 0,87 Gio |
| Les Forges ×6, A | 4,32 Gio | 0,31 Gio | 0,53 Gio |

Quatre chargements sont écartés avant la chauffe. Les deux paires à ×1 sur Yes et celle à ×6 aux Forges n’ont aucune fenêtre exploitable. Le chargement de Yes échoue au contrôle avant même le choix de vitesse, donc la paire à ×6 sur cette colonie reste en attente. Le bruit A/A de perf38b est de 0 et 3 images au-delà de 50 ms, de 2 au-delà de 100 ms et de 0 au-delà de 250 ms. Les maxima diffèrent de 124,9 à 320,7 ms. Le fichier du Worker de simulation a le même SHA-256 dans les deux builds.

Le dernier relevé de 60 s hors banc varie de 0,51 à 1,59 Gio et se termine à 0,51 Gio. Les débits confirmés et le temps actif du Worker restent à mesurer. La recommandation est d’attendre les paires valides, en particulier les deux à ×1, avant l’intégration.

## `codex-perf40` · Préparation des publications du Worker à ×6

Témoin `92ddff196`. Le même Worker empaqueté est échantillonné sous Node à ×6 après cinq secondes de chauffe, d’abord aux Forges puis sur Yes. Aux Forges, le profil couvre 25,4 s et 477 macro-tics exécutés dans la fenêtre instrumentée. Le banc à horloge contrôlée rejoue quant à lui 243 macro-tics après 45 d’échauffement et impose les mêmes publications aux deux bras. Les écarts de temps entre ces outils mêlent charge de publication, envoi simulé et charge de la machine.

| Poste Les Forges | Profil libre, ms par macro-tic | Banc fixe, ms par macro-tic |
|---|---:|---:|
| Simulation | 36,47 | 42,24 |
| Préparation des publications hors envoi | 10,83 | 21,73 |
| Préparation des lignes d’acteurs et du suivi dans les phases | 3,55 (échantillonné) | 6,98 |
| Encodage binaire des phases | 1,85 | 3,51 |
| Snapshot, dont apparence naturelle | 2,56 | 5,28 dont 2,07 |
| Capture des auxiliaires | — | 3,71 |
| Préparation du prédécesseur et des écarts de sections | 0,82 | 1,67 |
| Observation des dépendances des acteurs | 1,98 | 2,48 |
| Collecte des mouvements | 1,31 | 1,76 |
| Collecte audio | 0,90 | 1,27 |

L’observation, la collecte des mouvements et celle de l’audio se font en dehors de la préparation indiquée. Certains sous-postes s’imbriquent, notamment l’apparence naturelle dans le snapshot. Le profil de préparation des phases relève 573 ms inclusives pour la capture des lignes, 403 ms pour la copie gelée et 234 ms pour les poses. En simulation, la faune représente 2 705 ms échantillonnées, dont 932 ms de promenade. Les trajets de promenade dépensent 303 ms dans `pathTo` et 283 ms dans la progression du champ. La recherche d’une destination de promenade prend 265 ms.

La planification des Forges représente 2 073 ms inclusives, dont 760 ms de progression du champ et 94 ms dans la sélection des cases d’interaction. Sur Yes le même profil relève 3 965 ms de faune, dont 1 249 ms de promenade, et 2 112 ms de planification.

Le banc fixe envoie 556 phases d’acteurs et 27 publications d’état en 243 macro-tics aux Forges. Le profil libre en compte respectivement 454 et 24 en 477 macro-tics. La charge fixe exécute donc plus de deux fois autant de publications d’état et de phases d’acteurs par macro-tic. Cela explique une bonne part de l’écart entre les 21,73 ms du banc et les 10,83 ms du profil libre. Les comparaisons A/B conservent le même calendrier à l’intérieur de chaque outil.

### Essais retirés

- La comparaison des sections complètes au prédécesseur avant recopie garde les valeurs exactes, mais le coût de préparation des sections passe de 1,660 à 1,753 puis de 1,750 à 1,768 ms par macro-tic aux Forges. Les deux bras du témoin ont le même nombre de publications. La comparaison supplémentaire est retirée.
- Le champ pondéré a essayé de différer le parcours des parents pour les cases d’interaction plus chères, avec les mêmes résolutions de cibles et le même ordre de départage. Le poste ciblé passe de 0,192 à 0,167 puis de 0,208 à 0,161 ms aux Forges. L’encodeur inchangé varie simultanément de 4,096 à 2,935 puis de 3,479 à 2,476 ms. Le profil et l’alternance ne justifient pas de conserver un chemin spécialisé pour ce poste. Les essais historiques de partage de colonnes de promenade n’ont pas été repris.
- Garder le trajet déjà lu pendant le contrôle de danger a été essayé. La sonde `final40` ne compte aucune réutilisation aux Forges sur 180 macro-tics par passage, et seulement quelques-unes sur Yes. Cet essai est retiré. Le candidat suivant supprime la reprise d’une recherche déjà réglée au niveau du champ, indépendamment du contrôle de danger.

### Candidat et banc à charge fixe

- L’apparence naturelle retrouve la capture privée du même ID au même ordinal. Une permutation ou un nouvel ID reprend la lecture par répertoire. La visite, les doublons, les retraits, les échéances et l’ordre des écritures restent contrôlés.
- Le producteur des phases vérifie et copie chaque cellule ordinaire d’un trajet en une passe, puis déduit la taille normalisée exacte du nombre de cellules et sa profondeur de leur forme. Une autre forme conserve le copieur complet et l’ordre littéral de ses clés.
- La lecture des dépendances prend le repas dans les annuaires résidents déjà disponibles de ressources et de piles, pendant la capture de sa ligne. Sans annuaire, elle conserve le recensement des identifiants puis la lecture exhaustive dans l’ordre source.
- Une question de promenade dont la case est déjà réglée reprend le champ existant. La recherche a déjà fini cette couche de coût et ne porte aucun groupe d’objectifs. Les autres questions utilisent le même parcours pondéré et les mêmes critères de départage.

Le banc `qualified40` compare 180 macro-tics après 45 d’échauffement avec des calendriers de publications identiques par paire. Toutes les valeurs sont en ms par macro-tic, témoin A → candidat B.

| Colonie | Ordre | Simulation | Préparation | Apparence naturelle | Copie des trajets | Observation | Promenade |
|---|---|---:|---:|---:|---:|---:|---:|
| Les Forges | A/B | 35,337 → 35,051 | 17,982 → 17,166 | 2,081 → 1,754 | 0,132 → 0,067 | 2,112 → 2,004 | 1,967 → 1,947 |
| Les Forges | B/A | 38,081 → 34,954 | 19,198 → 17,326 | 2,124 → 1,945 | 0,196 → 0,067 | 2,196 → 2,004 | 2,096 → 1,984 |
| Yes | A/B | 28,190 → 28,138 | 11,948 → 11,311 | 0,341 → 0,329 | 0,056 → 0,035 | 1,505 → 1,460 | 2,279 → 2,142 |
| Yes | B/A | 26,398 → 28,425 | 10,441 → 10,578 | 0,290 → 0,280 | 0,052 → 0,031 | 1,324 → 1,381 | 2,061 → 2,159 |

Aux Forges, la préparation baisse de 0,82 et 1,87 ms par macro-tic. La copie des trajets et la lecture d’apparence baissent dans les deux ordres sur les deux colonies. Le coût total et celui des promenades sur Yes varient selon l’ordre.

### Client Chrome WebGPU

Un seul client recharge la même sauvegarde avant chaque bras, avec le son et la musique coupés. La fenêtre ×6 suit cinq secondes de chauffe et dure 16 s. Le débit est celui des derniers tics confirmés par le client. Les temps Worker sont en ms par macro-tic exécuté.

| Colonie | Ordre | Simulation | Préparation et encodage | Observation | Actif | Macro-tics/s confirmés |
|---|---|---:|---:|---:|---:|---:|
| Les Forges | A/B | 44,30 → 45,73 | 14,04 → 16,24 | 2,12 → 2,32 | 64,81 → 68,88 | 14,98 → 14,31 |
| Les Forges | B/A | 28,97 → 44,97 | 8,08 → 15,45 | 1,40 → 2,31 | 41,27 → 67,35 | 23,53 → 14,53 |
| Yes | A/B | 81,76 → 42,33 | 36,73 → 17,54 | 8,74 → 1,65 | 136,44 → 64,97 | 7,16 → 15,35 |
| Yes | B/A | 26,18 → 37,49 | 9,06 → 14,02 | 1,19 → 1,69 | 38,53 → 56,30 | 25,32 → 17,24 |

Dans la session initiale, les deux fenêtres du témoin aux Forges diffèrent de 23,55 ms actifs et de 8,55 macro-tics/s. La simulation seule varie de 44,30 à 28,97 ms et l’encodeur inchangé de 2,11 à 1,41 ms. Ces fenêtres sont conservées et ne suffisent pas à attribuer au candidat le ralentissement observé dans les deux comparaisons.

La session Yes présente une dispersion encore supérieure, avec 38,53 à 136,44 ms actifs sur le même témoin. Pendant cette série, la mémoire physique disponible descend entre 0,17 et 0,47 Gio sur 15,95 Gio. Elle remonte à 4,77 Gio à la fermeture de l’instance de mesure. Le relevé n’identifie pas la cause de toutes les variations de charge. Les reprises gèlent les mêmes builds et consignent aussi la mémoire disponible de chaque côté de la fenêtre.

| Les Forges ×6, reprises du candidat cumulé | Actif, ms A → B | Confirmés/s A → B | Mémoire libre après la fenêtre, Gio A → B |
|---|---:|---:|---:|
| A/B | 57,65 → 63,90 | 16,70 → 15,39 | 2,54 → 0,71 |
| B/A | 54,92 → 99,20 | 17,92 → 10,28 | 0,51 → 0,48 |

Le débit confirmé baisse dans chacune des quatre paires des Forges du candidat cumulé. La reprise du champ de promenade réglé est retirée faute de qualification Chrome. Le profil de simulation seul ne permet pas de lui imputer les ralentissements. Les trois changements de préparation sont ensuite comparés séparément du raccourci de promenade.

| Yes ×1, 50 s sans profileur | Max RAF, ms A → B | RAF > 50 / 100 / 250 ms, A → B |
|---|---:|---:|
| A/B initial | 91,6 → 179,2 | 20 / 0 / 0 → 96 / 4 / 0 |
| B/A interrompu au témoin | — → 1 041,8 | — → 82 / 19 / 5 |

Le premier écart de 76 images au-delà de 50 ms dépasse les trois images des anciennes paires A/A. La mémoire disponible avant le chargement est de 2,34 → 0,98 Gio. Dans l’ordre inverse, le bras témoin rencontre une faute graphique avant la première image. Le lecteur de mesures rencontre alors une vue absente et perd le message de la faute dans ce premier relevé. La reprise du banc conserve le diagnostic natif avant de lire la vue. Les fenêtres complètes concordent sur l’état initial et les pixels d’ouverture.

#### Préparation seule dans Chrome

Le banc `prep40` conserve seulement les trois changements du bridge et relance Chrome entre les bras pour libérer les ressources du processus. Chaque fenêtre conserve la sauvegarde, le viewport et les réglages précédents. Le code de la simulation est alors identique dans A et B.

| Colonie | Ordre | Simulation, ms | Préparation, ms | Actif, ms | Confirmés/s |
|---|---|---:|---:|---:|---:|
| Les Forges | A/B | 33,52 → 36,99 | 9,84 → 10,43 | 48,11 → 52,51 | 20,20 → 19,34 |
| Les Forges | B/A | 26,06 → 41,45 | 7,86 → 12,31 | 37,73 → 60,67 | 25,78 → 16,08 |
| Yes | A/B | 107,75 → 24,78 | 44,87 → 8,38 | 164,16 → 36,28 | 5,98 → 27,03 |
| Yes | B/A | 32,89 → 30,76 | 13,33 → 9,43 | 50,60 → 43,80 | 19,47 → 22,18 |

Aux Forges la simulation inchangée ajoute 3,47 et 15,39 ms au candidat. Le temps de préparation monte aussi dans les deux ordres. Retirer le changement de promenade ne rétablit pas le débit, et la dispersion du témoin reste importante.

Sur Yes, les deux fenêtres du témoin vont de 50,60 à 164,16 ms actifs. La première descend à 5,98 macro-tics/s. La reprise du navigateur entre les bras évite de garder son contexte précédent et ne rétablit pas une charge constante. Les empreintes des pixels et de l’état initial coïncident dans chaque paire complète.

À ×1 sur Yes, la préparation seule donne en B/A **175,0 → 108,3 ms** de RAF maximale et **69 / 8 / 0 → 38 / 1 / 0** images au-delà de 50 / 100 / 250 ms. La mémoire disponible avant chaque lancement est de 4,85 → 4,80 Gio et descend à 0,47 → 0,37 Gio. La simulation inchangée passe de 45,63 à 32,23 ms par macro-tic. Cette reprise ne reproduit pas l’augmentation des images longues du candidat cumulé, et une seule paire ne fixe pas une taille d’effet.

La reprise Node `prep-fixed40` traite les mêmes 180 macro-tics et les mêmes publications par bras. Le coût de la simulation inchangée varie jusqu’à 48,77 ms aux Forges. Elle ne permet pas de chiffrer un gain global de la préparation seule.

| Colonie | Ordre | Simulation, ms A → B | Préparation, ms A → B |
|---|---|---:|---:|
| Les Forges | A/B | 92,20 → 62,07 | 40,78 → 26,13 |
| Les Forges | B/A | 95,14 → 46,37 | 40,36 → 21,51 |
| Yes | A/B | 54,38 → 36,68 | 18,31 → 12,87 |
| Yes | B/A | 34,23 → 35,92 | 12,41 → 13,27 |

### Rejeu exact

| Colonie | Macro-tics avec amorce | Messages | Paquets bruts | Mondes confirmés | Événements audio | SHA-256 de sauvegarde, préfixe |
|---|---:|---:|---:|---:|---:|---|
| Les Forges | 316 | 1 496 | 1 256 | 88 | 1 934 | `4546c2a15c64356b` |
| Yes | 310 | 1 221 | 1 209 | 100 | 330 | `1ec2e81783eea12c` |

Messages canoniques et paquets bruts coïncident, y compris les en-têtes graphiques. Les mondes confirmés, les événements audio et les octets des sauvegardes finales sont identiques dans les deux bras. Les 129 premiers tests ciblés et le typage passent. Le groupe de promenade sur la colonie entière des Éclaircies est interrompu après environ onze minutes, sans résultat de campagne. Les tests de navigation courts sont relancés à part. Les deux assertions de `fine-overfull-join297` passent avec la preuve historique des phases.

Le rejeu indépendant de la préparation seule (`strict40prep`) retrouve l’identité complète après 161 macro-tics aux Forges et 163 sur Yes. Il compare respectivement 643 et 647 paquets bruts, 47 et 53 mondes confirmés, et 712 et 125 événements audio. Les sauvegardes finales ont les préfixes SHA-256 `dd904dc007c3577a` et `d339afad79ee99fe` dans les deux bras.

### Décision

Le lot conserve les mesures et les preuves. Les changements de production sont retirés. Les Forges perdent du débit dans toutes les paires Chrome du candidat cumulé et dans les deux paires de la préparation seule. La dispersion de la simulation inchangée empêche d’attribuer cette perte à un des changements. Les coûts ciblés de copie et de lecture d’apparence baissent dans un banc Node, ce qui ne suffit pas pour qualifier le client.

Les mesures et patches indépendants sont sous `tmp/perf-20261202/perf40/`, notamment `preparation-only.patch`, `settled-wander.patch` et `weighted-parents.patch`. Les postes encore ouverts sont la capture des lignes d’acteurs et du snapshot, puis le champ pondéré de la planification et les recherches de promenade. Les observations de collecte audio et de mouvement restent séparées de la préparation. Aucun réglage d’horloge ni assertion de présentation ne change.

## `codex-perf39` · Calcul et publication du Worker à ×6

Témoin `1994f5125`, schéma 490. Le Worker de production est empaqueté sous Node. Les profils échantillonnent Yes puis Les Forges pendant 25,5 et 25,0 s après cinq secondes de chauffe. Les coûts ci-dessous sont inclusifs, sauf le parcours propre de l’encodeur. Les sous-postes se recouvrent.

| Poste | Yes, ms échantillonnées | Les Forges, ms échantillonnées |
|---|---:|---:|
| Passe faune | 4 027 | 2 728 |
| dont promenade | 1 218 | 895 |
| Planification | 2 298 | 1 818 |
| Observation des acteurs | 936 | 872 |
| Encodage binaire des phases | 495 | 839 |
| dont parcours propre du graphe | 475 | 808 |

Le banc Node déterministe recharge le même état, amorce 45 macro-tics à ×6 puis suit le même calendrier de tâches et de publications dans les deux bras. Les mesures instrumentent la simulation et l’encodage sur un chronomètre indépendant de l’horloge du scénario. Le coût d’envoi est retiré de la colonne préparation. Les premières mesures cumulées, avant isolation des essais, accélèrent presque tous les postes sur Yes et ralentissent presque tous les postes aux Forges. Elles ne départagent pas les changements.

### Parcours des phases et choix de stockage

L’encodeur alloue un répertoire ordinaire des objets pour la durée du paquet. Une colonne de travail réutilisable porte la taille normalisée et la profondeur de chaque sous-arbre. Son zéro signale toujours un ancêtre actif, donc un cycle, et le tampon reste borné entre deux paquets. Les contrôles de descripteurs et de prototypes, les limites normalisées et l’ordre des références restent ceux du même format. Seuls les octets du paquet courant sont transférés.

Le banc `wire-only39` reprend 160 phases réelles par colonie, capturées sur le témoin. En millisecondes par phase, les trois passages donnent sur Yes 0,272 → 0,246, 0,261 → 0,243 et 0,273 → 0,365. Sur Les Forges, ils donnent 1,026 → 1,049, 1,181 → 1,009 et 1,110 → 1,008. Toutes les empreintes des paquets encodés coïncident. Dans le banc Worker `wire39`, l’encodage par macro-tic passe sur Yes de 0,963 à 0,900 ms en A/B et de 0,959 à 0,895 ms en B/A. Aux Forges, il passe de 3,523 à 3,085 puis de 3,030 à 2,925 ms. La première capture du témoin alimente aussi le banc des phases, et les passages suivants donnent l’autre lecture du coût.

Dans la planification du transport, les destinations apparaissent déjà dans l’ordre de leurs indices. Le candidat résout leur zone une fois par décision, répartit les destinations acceptées directement par priorité et trie seulement les priorités. Dans les passages isolant les changements de simulation (`lean39`), le classement des destinations passe de 0,366 à 0,314 ms et de 0,396 à 0,284 ms par macro-tic sur Yes, puis de 0,057 à 0,047 ms et de 0,071 à 0,046 ms aux Forges. Les différences de simulation entière de ce banc suivent aussi des postes inchangés. Pour le stockage, l’ordre de visite des destinations de même priorité et les contrôles d’admission, de capacité et d’accès sont conservés.

### Essais retirés

- Un cache plus large des politiques de stockage rallongeait la simulation de Yes de 2,54 puis de 1,29 ms par macro-tic. Aux Forges, elle prenait 1,07 ms en A/B et en gagnait 4,64 en B/A, avec une dérive aussi visible sur l’encodeur inchangé. Le classement direct par priorité suffit pour le coût que l’on peut isoler.
- Le répertoire des repas végétaux concurrents réduit le temps de simulation sur Yes de 1,01 et 1,35 ms par macro-tic. Aux Forges, les deux paires donnent −0,77 et +7,50 ms, avec +2,8 ms de préparation et +0,39 ms d’encodeur inchangé dans la seconde. La variante limitée aux rapprochements avec au moins quatre repas ne réduit pas durablement le temps de ce rapprochement. Le profil de départ n’échantillonne que 6 ms dans la recherche de repas de la faune des Forges sur 25 s. Les deux variantes sont retirées.

### Banc Node des deux changements ensemble

Les mêmes 252 macro-tics sur Yes et 243 aux Forges sont parcourus dans chaque bras, avec la même répartition de publications. Les valeurs sont des millisecondes par macro-tic mesuré. Les colonnes indiquent toujours témoin A → candidat B, indépendamment de l’ordre de passage.

| Colonie | Ordre | Simulation | Préparation et encodage | Encodeur de phases seul | Classement du stockage seul |
|---|---|---:|---:|---:|---:|
| Yes | A/B | 23,531 → 22,764 | 9,726 → 9,481 | 0,815 → 0,833 | 0,403 → 0,259 |
| Yes | B/A | 20,025 → 20,332 | 7,956 → 8,333 | 0,715 → 0,722 | 0,367 → 0,269 |
| Les Forges | A/B | 29,040 → 28,081 | 14,830 → 15,441 | 2,332 → 2,296 | 0,083 → 0,043 |
| Les Forges | B/A | 34,236 → 39,603 | 16,236 → 20,630 | 2,728 → 3,047 | 0,071 → 0,062 |

Le classement du stockage est plus court dans les quatre comparaisons. Le coût total ne confirme pas de gain : en B/A aux Forges, même la faune, qui est identique dans les deux bras, passe de 5,06 à 6,02 ms. Les Forges restent dominées par les décisions de la faune et le champ de trajet pondéré de la planification (580 ms dans le profil, dont 300 ms propres). Sur Yes, le classement de stockage pesait 617 ms inclusifs dans la même période.

### Client Chrome WebGPU

Chaque bras recharge la même sauvegarde, avec le son et la musique coupés et un seul client. Les deux paires par colonie à ×6 suivent Yes puis Les Forges, sans profileur d’échantillonnage, pendant 16 s après cinq secondes de chauffe. Les mesures du Worker sont en ms par macro-tic. La colonne active couvre aussi le travail hors des sous-postes chronométrés et le débit est celui que le client confirme.

| Colonie | Ordre | Simulation | Préparation et encodage | Observation | Actif | Macro-tics/s confirmés |
|---|---|---:|---:|---:|---:|---:|
| Yes | A/B | 22,13 → 21,49 | 7,26 → 7,09 | 1,02 → 1,02 | 32,09 → 31,25 | 30,42 → 31,08 |
| Yes | B/A | 24,59 → 20,52 | 9,19 → 7,05 | 1,03 → 0,99 | 36,78 → 30,12 | 25,41 → 32,10 |
| Les Forges | A/B | 27,48 → 28,59 | 7,53 → 6,83 | 1,37 → 1,31 | 38,86 → 39,11 | 25,16 → 25,96 |
| Les Forges | B/A | 27,57 → 27,06 | 7,50 → 7,36 | 1,34 → 1,35 | 38,96 → 38,25 | 25,10 → 25,73 |

La préparation gagne 0,70 puis 0,13 ms aux Forges, où l’actif varie de +0,24 et −0,70 ms. Le débit confirmé y progresse de 0,79 et 0,62 macro-tic/s sur ces quatre fenêtres. L’encodeur isolé varie de 1,372 à 1,281 puis de 1,343 à 1,397 ms par macro-tic dans le client. Sur Yes le débit monte dans les deux ordres, avec près de cinq macro-tics/s d’écart entre les deux passages du témoin. La qualification ne donne pas une taille d’effet fiable pour les gains cumulés. Le candidat reste à 30,12–31,25 ms actifs sur Yes et 38,25–39,11 ms aux Forges, au-dessus du budget de 27,8 ms. Les images d’ouverture et les états chargés ont les mêmes empreintes par paire.

| Yes ×1, 50 s sans profileur | Max RAF, ms A → B | RAF > 50 ms | RAF > 100 ms | RAF > 250 ms |
|---|---:|---:|---:|---:|
| A/B | 116,7 → 129,2 | 21 → 18 | 2 → 1 | 0 → 0 |

Le maximum augmente de 12,5 ms et les comptes diminuent de trois et d’une image. Les écarts restent dans la dispersion observée en A/A au lot précédent. Les empreintes de l’état chargé et de l’image d’ouverture coïncident aussi à ×1.

### Rejeu et tests voisins

Le typage et 159 tests en 17 fichiers passent avec un seul worker Vitest. Le test historique vérifie l’empreinte du nouvel encodeur et charge les mêmes références historiques. Les assertions d’admission, de transport, de conservation des phases et de l’horloge de présentation sont inchangées.

| Colonie | Macro-tics avec amorce | Messages | Paquets bruts | Mondes confirmés | Événements audio | SHA-256 de sauvegarde, préfixe |
|---|---:|---:|---:|---:|---:|---|
| Yes | 310 | 1 221 | 1 209 | 100 | 330 | `1ec2e81783eea12c` |
| Les Forges | 316 | 1 496 | 1 256 | 88 | 1 934 | `4546c2a15c64356b` |

Le rejeu compare exactement les messages, les paquets bruts et leurs en-têtes graphiques, les mondes confirmés, les événements audio et les octets de la sauvegarde finale. Les profils et relevés sont conservés dans `tmp/perf-20261202/perf39/`.

Le premier `test:presentation` s’arrête au minage sur les deux builds. Sur B, l’oracle refuse une discontinuité de 1,000 case sur 43,7 ms après une application graphique de 35 ms. Le curseur avance de 2 154,954 à 2 156,525, au rythme nominal de ×6. Le déplacement supplémentaire observé vers 2 249 satisfait l’oracle. Sur A, il refuse six discontinuités, dont la première suit un passage du curseur de 2 156,861 à 2 161,643 en 33,7 ms. Les captures sont sous `tmp/test-runs/perf39-presentation39/` et `tmp/test-runs/perf39-presentation39-baseline/`. Le premier échec existe dans les deux bras et la trace candidate ne montre pas le même saut du curseur que le témoin.

La reprise du minage seul sur B retrouve six discontinuités et un saut du curseur de 2 156,749 à 2 161,960 en 29,1 ms, au même endroit que le saut du témoin. L’abattage seul sur B passe les mêmes assertions avec 10 340 soumissions, 22 changements de vitesse et cinq départs de contact prouvés. Le contrat de présentation et ses assertions restent inchangés. Les deux captures sont dans `tmp/test-runs/perf39-candidate39-reprise-mine/` et `tmp/test-runs/perf39-candidate39-reprise-chop/`.

Le lot conserve la colonne des sous-arbres (`92422fdd1`) et le classement direct du stockage (`5d47c9509`). Les trajets de promenade et le champ pondéré de la planification restent les principaux postes de simulation accessibles dans les profils. Le budget ×6 n’est atteint sur aucun des deux témoins.

## `codex-perf38` · Les pointes de la barre des colons et de l’adoption

Témoin `92301ecc1`. Une nouvelle trace de 50 s sur Yes à ×1 relève 19 intervalles RAF au-delà de 50 ms, un au-delà de 100 ms et un maximum de 101,8 ms. La fenêtre compte 106 collections mineures et aucune majeure. La barre prend 265,9 ms échantillonnées dans ces images, l’adoption 242,7 ms et la soumission Three.js 132,3 ms après retrait du GC et de l’application graphique.

### Barre des colons

Les douze cartes tiennent sur une seule planche. La trace distingue 39 peintures partielles (82,8 ms de peinture et 48,7 ms de recopie) et quatre peintures complètes déclenchées par le seuil de surface (205,4 ms de peinture). Aucune de ces quatre ne vient d’un nouveau placement. Huit à onze zones sont invalidées par passage, avec zéro ou un nouveau portrait. Le changement de disponibilité du portrait décale aussi le flux de bruit du dessin. Les feuilles Canvas échantillonnées sont `save` de `drawHandRect` (205,1 ms dans les images longues) et `drawImage` (51,6 ms). Les quatre images concernées ont des intervalles RAF de 101,8, 78,7, 99,7 et 75,6 ms, dont respectivement 48,3, 52,3, 48,4 et 56,4 ms dans la peinture.

Le premier essai regroupe les rectangles alignés ou inclus et conserve les peintures partielles des longues bandes lorsqu’un portrait chargé reste en dehors. Il passe de 4 à 0 puis de 8 à 0 peintures entières dans les deux ordres, et de 69 à 51 puis de 115 à 71 portraits repeints. Les temps cumulés dans la planche passent de 371,6 à 328,2 ms puis de 559,9 à 411,6 ms. Les paires comptent 17 → 14 puis 17 → 12 images au-delà de 50 ms, avec des maxima 480,9 → 162,9 et 410,8 → 111,4 ms. L’oracle enrichi de douze cartes trouve toutefois 18 canaux différents dans un changement de portrait sur le Canvas par défaut. Cette variante est écartée.

Le garde suivant limite le chemin au Canvas logiciel et aux noms qui tiennent sans ajustement. Les oracles passent. Sur Yes le garde laisse six repeints complets dans chacun des deux bras A/B, et en compte 4 → 6 en B/A. La peinture cumulée passe de 553 à 513 ms puis de 423 à 535 ms. Les deux paires comptent 54 → 31 puis 38 → 36 images de plus de 50 ms, avec des maxima de 145,9 → 137,6 et 241,7 → 175,0 ms. Le passage B/A ajoute quatre images de plus de 100 ms. Ce garde est écarté car il laisse intacte la cause visée.

La version retenue conserve le mode logiciel explicite et applique, sur le support de recopie des longues bandes, le même ajustement du texte que sur la planche principale. La reprise du peintre ne touche aucune écoute d’image. Le test à douze cartes vérifie une bande après chargement de portrait, y compris avec un nom long ajusté par le véritable peintre. Les deux modes comparent tous les octets à la peinture littérale.

Les fenêtres `hud38-text` isolent ce changement. Chrome WebGPU recharge Yes avant chaque fenêtre de 50 s, avec un seul client et le son et la musique coupés. A reste le témoin et B le candidat.

| Ordre | Peinture cumulée, ms A → B | Plus long repeint, ms A → B | Repeints complets / portraits, A → B | Max RAF, ms A → B | RAF > 50/100/250 ms, A → B |
|---|---:|---:|---:|---:|---:|
| A/B | 524,9 → 400,9 | 69,0 → 65,7 | 6 / 92 → 0 / 69 | 120,8 → 133,2 | 28/4/0 → 26/2/0 |
| B/A | 477,1 → 345,9 | 66,4 → 54,1 | 6 / 92 → 0 / 57 | 479,2 → 137,6 | 18/3/1 → 30/6/0 |

La peinture ciblée baisse dans les deux ordres. En B/A, le candidat ajoute douze intervalles au-delà de 50 ms et trois au-delà de 100 ms. Le plus grand intervalle de cette paire raccourcit et le gain global de régularité reste indéterminé.

### Adoption et soumission

Les 118 ancrages graphiques et 24 phases de la trace coûtent respectivement 15,58 et 14,93 ms d’adoption par publication. Le plus long appel dure 81,1 ms dans une image de 93,3 ms (macro-tic précédent 1 230 753). La reconstruction et les validations prennent 75,0 ms et aucune application graphique ne recouvre ce pic. L’ancrage graphique est un delta du protocole avec validation complète, comme la pointe de 108,1 ms de perf37. Le client fait déjà cette validation par échéance de 30 s. Les piles ne dominent aucun des 19 intervalles.

La validation de dressage réexamine les animaux domestiques lorsqu’un colon dresse une bête. Dans ces deux pointes, les échantillons retrouvent `validDomesticOwner` et les vérifications firefoam. Une relation de lit ou d’enclos peut parcourir toutes les structures. Le répertoire natif des structures déjà préparé donne une borne par relation si le tableau reconstitué est exactement celui de la preuve et si les identités sont uniques. On réutilise cet ordinal et on relit la vraie structure à chaque contrôle. Le répertoire a au plus quatre niveaux de corrections d’ordinal. La validation publique et les paquets sans preuve gardent leur parcours. Le reste de la validation dépend encore du monde, des tâches, de l’horloge et des propriétaires.

Les fenêtres `adopt38` isolent l’usage de ce répertoire sans le changement de la barre. Chaque bras rencontre une validation complète sur un delta avec un dresseur, 150 animaux et 2 187 structures. Les quatre admissions concernent 2 279 ou 2 280 piles. Le compteur confirme que le répertoire est disponible dans les deux bras candidats.

| Ordre | Garde historique et validation du dressage, ms A → B | RAF de cette adoption, ms A → B | Adoption moyenne, ms/pub. A → B | Max RAF, ms A → B | RAF > 50/100/250 ms, A → B |
|---|---:|---:|---:|---:|---:|
| A/B | 17,0 → 3,7 | 104,1 → 100,1 | 14,84 → 16,26 | 104,1 → 120,8 | 11/1/0 → 18/3/0 |
| B/A | 22,8 → 4,2 | 120,9 → 95,8 | 18,09 → 18,22 | 562,5 → 120,8 | 23/5/1 → 25/2/0 |

Le garde ciblé et l’image qui le contient raccourcissent dans les deux ordres. La moyenne d’adoption augmente de 1,43 et 0,13 ms. Les fenêtres du candidat comptent sept puis deux images supplémentaires au-delà de 50 ms, hors de l’image de validation elle-même. La qualification borne le coût des recherches de propriétaires et ne démontre aucun gain de fréquence sur le client entier.

La sonde Three.js ne relève aucune construction TSL ni création de pipeline pendant cette fenêtre. L’ancien échantillon de 289 ms comprenait le premier usage des cargaisons, corrigé en perf37. Sur la nouvelle base, `_projectObject`, `_renderObjectDirect` et les bindings occupent encore le rendu ordinaire. Le premier témoin de la qualification suivante relève 41 245 relectures de commandes et 153 enregistrements (99,63 % de relectures), sans reprise tardive. Il reste 25 313 envois de buffers partagés dans ces relectures et des appels natifs hors du mécanisme. Le profil échantillonne environ 3,16 s inclusives de passes d’ombre sur 50 s.

La trace complémentaire `binding-ranges38` compare par mots de 32 bits chaque plage écrite de `GPUQueue.writeBuffer` sur les uniformes, au même emplacement et dans le même buffer GPU. Sur 640 205 écritures déjà observées, 13 179 reprennent les mêmes octets (2,06 % des appels, 0,13 % des octets). Sur les 18 intervalles RAF de plus de 50 ms, le relevé en trouve 10 sur 1 721, pour 40 octets sur 105 852. Les deux plus longs intervalles ne contiennent aucune répétition d’uniforme. La sonde observe les écritures et ne modifie aucun envoi. Ce poste n’apporte pas de piste chiffrée pour les pointes, et aucune modification du rendu Three.js ou des ombres n’est retenue.

### Oracle des cargaisons

Le nombre historique 46 est remplacé par la projection du catalogue de simulation sur les rigs de présentation, après les deux alias d’oiseaux et hors onze références protégées. Les 48 modèles actuels vérifient chacun les huit nombres finis, leurs références de torse, leur plancher au repos et leur pivot réel. Les 16 tests des deux fichiers cargaison passent.

### Rejeu et suites voisines

Le typage, 111 tests en 17 fichiers avec un Worker de test, et les deux oracles Chromium Canvas passent. Les tests incluent la validation du véritable lit de dressage après retrait de sa structure, les sections résidentes, les acteurs, les pipelines, l’horloge de présentation et le HUD.

| Témoin | Macro-tics avec amorce | Messages | Paquets bruts | Mondes confirmés | Événements audio | SHA-256 de sauvegarde, préfixe |
|---|---:|---:|---:|---:|---:|---|
| Yes | 310 | 1 221 | 1 209 | 100 | 330 | `becbadfd848d244f` |
| Les Forges | 316 | 1 493 | 1 256 | 88 | 1 934 | `5073460b5438a1ef` |

Le rejeu strict donne les mêmes messages, paquets bruts, mondes, événements audio et sauvegardes. Aucun en-tête graphique ne diffère. L’empreinte de Yes d’origine est inchangée. Les traces, extractions et fenêtres brutes sont conservées sous `tmp/perf-20261202/perf38/`. Le Worker à ×6 reste ouvert.

### Contre-qualification du bruit à ×1

La branche reste sur le schéma 487. A est le build de `92301ecc1`. B réunit la peinture de la barre et le répertoire des propriétaires domestiques au tip `9d1ec7ecd`. Les huit fenêtres sans profileur se suivent dans la même instance Chrome WebGPU, avec un seul client, le son et la musique coupés, une réimportation de Yes et cinq secondes de chauffe avant chaque fenêtre de 50 s. Les bras d’une paire rechargent le même état, avec la même image de départ. Le relevé `counter38` conserve le build servi à chaque bras.

| Paires A/A, premier → second passage | Max RAF, ms | RAF > 50 / 100 / 250 ms |
|---|---:|---:|
| 1 | 445,9 → 766,6 | 16 / 3 / 1 → 16 / 5 / 1 |
| 2 | 479,2 → 604,1 | 18 / 4 / 1 → 15 / 2 / 1 |

Avec le même build, les écarts absolus sont de 0 et 3 images au-delà de 50 ms, de 2 dans les deux paires au-delà de 100 ms et de 0 au-delà de 250 ms. Le maximum varie de 320,7 et 124,9 ms entre bras. Deux paires mesurent une dispersion locale, sans fixer une borne générale du bruit.

| Changements dans B | Ordre | Max RAF, ms A → B | RAF > 50 / 100 / 250 ms A → B |
|---|---|---:|---:|
| Barre, qualification initiale | A/B | 120,8 → 133,2 | 28 / 4 / 0 → 26 / 2 / 0 |
| Barre, qualification initiale | B/A | 479,2 → 137,6 | 18 / 3 / 1 → 30 / 6 / 0 |
| Adoption, qualification initiale | A/B | 104,1 → 120,8 | 11 / 1 / 0 → 18 / 3 / 0 |
| Adoption, qualification initiale | B/A | 562,5 → 120,8 | 23 / 5 / 1 → 25 / 2 / 0 |
| Barre et adoption | A/B | 320,8 → 408,4 | 13 / 4 / 1 → 13 / 4 / 1 |
| Barre et adoption | B/A | 391,7 → 600,0 | 15 / 3 / 1 → 18 / 2 / 1 |

Le cumul donne 28 → 31 images au-delà de 50 ms sur ses deux paires et 7 → 6 au-delà de 100 ms. La hausse de trois images est concentrée dans une paire et a la même amplitude que le plus grand écart à build constant. Les maxima candidats augmentent de 87,6 et 208,3 ms, en deçà de la plus grande variation A/A. Les deux bras ont un intervalle au-delà de 250 ms à chaque passage. Ainsi le passage à zéro de ces intervalles dans les essais isolés ne se reproduit pas avec le cumul.

**Décision.** Conserver les deux optimisations. La baisse de peinture et la borne des recherches de propriétaires ont chacune été mesurées dans les deux ordres, avec les preuves de pixels et de rejeu ci-dessus. La nouvelle comparaison à même session ne reproduit pas de hausse du cumul au-delà de la dispersion A/A observée. La qualification ne démontre ni gain global de régularité ni attribution causale du surplus initial. Faute de surplus reproductible en dehors de cette dispersion, aucun nouveau correctif d’images longues n’est déduit de ces paires.

### Relevé du Worker à ×6

Une paire diagnostique de 16 s par colonie, avec les mêmes builds et rechargement avant chaque bras, actualise le partage du temps du Worker. A et B ont le même code de simulation. Le temps actif comprend aussi les coûts de préparation hors des trois colonnes détaillées.

| Colonie | Simulation, ms/macro-tic A → B | Encodage et préparation, ms A → B | Observation, ms A → B | Actif, ms A → B | Macro-tics confirmés/s A → B |
|---|---:|---:|---:|---:|---:|
| Yes | 20,96 → 22,03 | 6,97 → 7,25 | 1,02 → 1,05 | 30,54 → 32,00 | 31,50 → 30,66 |
| Les Forges | 27,44 → 27,07 | 7,52 → 7,28 | 1,38 → 1,31 | 38,86 → 38,11 | 25,23 → 25,71 |

Le débit évolue en sens opposés selon la colonie. Le temps actif dépasse 27,8 ms dans les quatre fenêtres. Ce relevé unique par colonie sert au diagnostic du budget Worker.

Le profil du Worker isolé se prend sur environ 25 s après cinq secondes de chauffe. La faune compte 4 146 ms inclusives sur Yes et 2 705 aux Forges, dont 1 129 et 882 ms de promenade. La planification compte 2 451 et 1 901 ms. L’observation des acteurs donne 699 et 952 ms. Aux Forges, l’encodeur binaire des phases donne 824 ms, dont 799 ms propres dans la marche des objets. Ce dernier parcours relit les clés et descripteurs de données déjà capturées. Supprimer cette seconde lecture demande une preuve d’appartenance des copies, qui couvre les alias et les entrées publiques. Ce relevé n’ajoute aucun changement au Worker. Données `counter38-*` et `worker38b-*` sous `tmp/perf-20261202/perf38/`.

## `codex-perf37` · Travail du fil principal dans les images longues

Témoin `8cbe5351a`, schéma 487. Le client Chrome WebGPU recharge Yes avant chaque passage de 50 s à ×1, avec un seul client et le son et la musique coupés. La première ouverture du profileur CPU a suspendu son échantillonnage pendant 2,17 s. Ce passage de mise au point (`base37`) est écarté. La trace `cpu37` active le profileur et attend son démarrage avant de relever la première image. Elle arrête le relevé des images avant de fermer le profil.

Les horodatages du profil CDP et ceux des événements du fil principal sont raccordés aux intervalles RAF par les deux repères de la trace. Les temps échantillonnés sont affectés à des fonctions avec leurs positions d’origine, grâce aux sourcemaps. Le poids d’un échantillon est plafonné à 3 ms pour borner les lacunes du profil. Le relevé par intervalle retire les durées emboîtées du GC, des piles et de l’application graphique avant de détailler la part « autre ». Les temps inclusifs décrivent un appel et ses descendants, et les familles du tableau se partagent les échantillons sans superposition.

Le profil de référence contient 14 intervalles RAF de plus de 50 ms, dont quatre de plus de 100 ms et aucun de plus de 250 ms. Le maximum est de 130,8 ms. Une collection majeure de 79,3 ms domine un intervalle. Dans un autre, le GC occupe le fil par tranches d’environ 5 ms de marquage incrémental. Les douze autres intervalles ont pour première classe le travail du fil hors GC, piles et application graphique. Le tableau par image, avec trois familles et trois fonctions propres par intervalle, est conservé dans `tmp/perf-20261202/perf37/cpu37-images-longues.md`.

| Famille dans la part « autre » des 14 images | Temps CPU échantillonné |
|---|---:|
| Soumission des objets dans `_renderObjectDirect` | 288,6 ms |
| `NativeColonistBarRaster379.raster` | 235,9 ms |
| Autres appels ou symboles absents | 164,9 ms |
| Adoption du monde, dont `acceptSnapshot379` | 148,1 ms |
| Reste du rendu de la scène | 61,3 ms |
| `annualPrefix` | 52,7 ms |
| `readFirstDayGuide` | 30,0 ms |
| Autres lectures et peintures du HUD | 25,7 ms |
| Réception et décodage | 10,6 ms |

Le profil se lit avec la trace native. La soumission Three.js est chargée autour de 0,85, 4,21 et 41,05 s. La peinture de la barre domine quatre autres intervalles. Une adoption atteint 101,8 ms échantillonnées dans l’intervalle de 127,8 ms à 22,61 s. À 30,75 s, la première table annuelle de lumière occupe 52,7 ms dans un intervalle de 99,9 ms. Aucun intervalle n’a les piles pour cause dominante.

| Depuis le début, s | RAF, ms | Travail dominant et fonctions |
|---:|---:|---|
| 0,05 | 57,3 | Adoption 13,6 ms, puis rendu 10,8 ms. `inspectTransport`, `constructionTransport379` |
| 0,85 | 95,1 | Soumission 74,6 ms. `build`, `_getChildren` |
| 1,41 | 69,9 | GC incrémental. Sur le reste du fil, `_updateBindings`, `updateAfter`, `_draw` |
| 1,50 | 99,7 | GC majeur 79,3 ms. Sur le reste du fil, `updateSlot`, `_projectObject` |
| 4,21 | 108,7 | Soumission 88,1 ms. `build` |
| 12,43 | 50,8 | Adoption 15,5 ms, puis rendu 9,7 ms et réception 9,5 ms. `enrollFreshClone`, `copyExternalImageToTexture` |
| 19,47 | 105,5 | Barre des colons 53,5 ms. `save`, `drawImage`, `makeSvg` |
| 20,48 | 69,0 | Barre des colons 57,9 ms. `save`, `drawImage`, `translate` |
| 22,61 | 127,8 | Adoption 101,8 ms. `acceptSnapshot379`, `validDomesticOwner`, `visit` |
| 30,02 | 130,8 | Barre des colons 65,9 ms. `save`, `drawImage` |
| 30,75 | 99,9 | Lumière annuelle 52,7 ms. `seasonalNaturalLight`, `annualPrefix` |
| 31,04 | 73,3 | Barre des colons 58,6 ms. `save`, `drawImage`, `painterSortStable` |
| 41,05 | 77,7 | Soumission 69,7 ms. `_getChildren`, `build` |
| 45,06 | 59,8 | 25,9 ms sans attribution et 12,5 ms dans Conseils. `readFirstDayGuide`, `footprintCells`, `writeBuffer` |

### Calcul annuel de lumière et peinture des portraits

Pour la première lecture annuelle de lumière, la table réutilise le cosinus par heure et les coordonnées célestes par jour. Les additions continuent dans l’ordre exact des tics. Le banc Node a alterné A/B puis B/A, dans quatre processus neufs. Les 7 920 022 valeurs des deux tables, pour onze latitudes de −90° à +90°, ont la même empreinte SHA-256 `c3a19ff76d8cb326…` dans les quatre bras.

| Ordre | Construction médiane d’une table A → B | Première table A → B |
|---|---:|---:|
| A/B | 20,69 → 6,54 ms | 20,22 → 11,41 ms |
| B/A | 21,38 → 6,49 ms | 21,87 → 11,60 ms |

Dans la paire instrumentée `variants37`, le calcul annuel cumule 48,6 ms échantillonnées sur toute la fenêtre du témoin et 16,6 ms chez le candidat. Cette mesure reprend le poste isolé par le banc Node.

Le candidat Canvas essayait de restaurer le style de remplissage des rectangles sans un save/restore supplémentaire sous le contexte déjà protégé de la barre. L’oracle Canvas a comparé chaque octet au peintre littéral, en rasterisation logicielle et par défaut, sur trois largeurs. Les deux modes passent. Dans la paire instrumentée, la barre passe de 345 à 363 ms échantillonnées sur toute la fenêtre. La dépense passe essentiellement de `save` (209 → 1 ms) à `fill` (221 ms côté candidat). Le changement Canvas est retiré.

### Mesures sans profileur

Le premier essai `candidate37` réunissait le calcul annuel de lumière et le changement Canvas. Le témoin figure à gauche de chaque flèche, y compris dans le passage B/A. Les pixels d’ouverture et les états importés concordent dans les deux paires.

| Ordre | Adoption ms/pub. A → B | Application ms/pub. A → B | Max RAF ms A → B | RAF > 50/100/250 ms A → B |
|---|---:|---:|---:|---:|
| A/B | 16,05 → 15,71 | 14,84 → 14,16 | 646,3 → 536,8 | 18/8/1 → 19/5/1 |
| B/A | 15,81 → 16,25 | 14,89 → 15,06 | 675,6 → 554,4 | 25/8/1 → 18/6/1 |

La première paire ajoute une image au-delà de 50 ms, la seconde en retire sept. Les images au-delà de 100 ms baissent de trois puis de deux. Les quatre fenêtres gardent une image au-delà de 250 ms. La qualification agrégée ne mesure pas un gain séparé pour le Canvas.

Le calcul annuel seul (`retained37`) donne 22 → 24 images de plus de 50 ms en A/B et 19 → 21 en B/A. Les maxima sont 654,3 → 150,0 ms et 395,8 → 358,3 ms. Les résultats du banc de lumière quantifient le calcul optimisé. Les deux fenêtres n’établissent pas un gain de fréquence sur les images longues du client entier.

### Composition des programmes de cargaison animale

La paire diagnostique `variants37` associe les appels de construction à leur maillage Three.js. Le témoin reconstruit les programmes couleur de la cargaison d’acier, de calcaire et de bois, en 81,2, 93,0 et 76,5 ms. Le candidat lumière et Canvas donne 92,2, 84,7 et 80,9 ms sur les mêmes objets. Les deux bras exécutent aussi trois petites constructions d’ombre. La création des six pipelines WebGPU elle-même ne cumule que 0,4 et 0,7 ms. La compilation TSL du nouveau maillage explique les pointes.

Three r186 inclut l’identifiant du maillage instancié dans la clé du programme. Une réserve de quatre maillages garde les identités préparées pendant le chargement. Elle affecte les géométries d’inventaire aux maillages dans l’ordre de création, avec une comparaison du format de vertex pris avant que le moteur WebGPU n’élargisse l’index. Un format différent ou une croissance de capacité reprend le chemin ordinaire et libère la réserve inutilisée pour conserver l’ordre de dessin. Les poses, attributs et matériaux de la vraie cargaison passent par le calcul d’origine.

La restauration de la préparation respecte l’affectation du maillage et l’identité de ses membres. Si une publication réattribue un maillage ou remplace ses membres pendant la préparation, son compte et sa visibilité restent ceux de la nouvelle publication. Le test ciblé couvre l’élargissement de l’index, la publication intercalée et le retrait des réserves avant une croissance.

L’oracle WebGPU local compare sept captures avant et après dans chaque style graphique, sur acquisition, changement de cargaison, retrait et croissance. Les 14 images sont identiques. Les trois premières cargaisons passent de six constructions à zéro pendant le dessin. La croissance garde deux constructions dans le candidat. Cette réserve porte les préparations du banc à huit au chargement, contre deux chez le témoin. Le premier essai de réserve gardait six constructions au jeu parce que le format d’index avait déjà été élargi au moment de la comparaison. Il est remplacé par la lecture du format source.

### Qualification de la lumière et de la cargaison

Ces deux paires sans profileur (`final37`) comparent le témoin au premier candidat avec la lumière et les maillages de cargaison, avant la protection de la restauration contre une publication intercalée. L’état importé et les pixels d’ouverture concordent avant chaque fenêtre.

| Ordre | Lancement, s A → B | Max RAF, ms A → B | RAF > 50/100/250 ms A → B |
|---|---:|---:|---:|
| A/B | 52,194 → 52,373 | 450,1 → 125,0 | 17/7/1 → 19/2/0 |
| B/A | 51,344 → 51,232 | 187,4 → 341,6 | 13/4/0 → 14/4/1 |

Le candidat ajoute deux puis une image de plus de 50 ms. Il compte cinq images de moins de plus de 100 ms dans la première paire et autant dans la seconde. Les deux ordres donnent des directions opposées pour le maximum. Les temps de lancement varient de +0,179 et −0,112 s entre les bras.

La paire `warm-cargo37`, avec la sonde de programmes sur les mêmes builds, confirme qu’il s’agit d’un gain sur Yes dans le client complet. Le témoin construit six programmes de cargaison après chargement et y passe 284,8 ms. Le candidat ne construit aucun programme pendant la fenêtre. La sonde relève 17 → 13 images au-delà de 50 ms sur cette paire instrumentée. Ce résultat localise les pointes supprimées. Les paires sans profileur restent la mesure de la fréquence globale.

La qualification finale `verified37` inclut la protection de la restauration et reprend le même protocole. Les quatre fenêtres durent entre 50,02 et 50,03 s. Les pixels à l’ouverture concordent.

| Ordre | Lancement, s A → B | Adoption, ms/pub. A → B | Application, ms/pub. A → B | Max RAF, ms A → B | RAF > 50/100/250 ms A → B |
|---|---:|---:|---:|---:|---:|
| A/B | 51,138 → 51,340 | 15,64 → 15,10 | 14,38 → 14,69 | 128,2 → 348,7 | 15/4/0 → 15/4/1 |
| B/A | 50,757 → 50,732 | 15,74 → 15,62 | 14,26 → 14,65 | 679,1 → 346,2 | 21/6/1 → 17/4/1 |

Dans les paires finales, le candidat compte autant puis quatre images de moins au-delà de 50 ms, autant puis deux de moins au-delà de 100 ms. Le premier passage ajoute une image au-delà de 250 ms, le second donne le même décompte. Les maxima changent en sens opposés. Les trois images de plus de 250 ms de ces quatre fenêtres ne recouvrent aucune lecture de pile instrumentée. L’application moyenne augmente de 0,31 et 0,39 ms. La qualification confirme les gains sur les postes ciblés et laisse ouverte la fréquence globale des pointes.

La paire finale avec trace V8 et sonde de programmes (`verified-cargo37`) confirme six → zéro constructions TSL au jeu, soit 266,7 → 0 ms pour les trois cargaisons. La paire donne 12 → 20 images au-delà de 50 ms, 5 → 5 au-delà de 100 ms et un maximum de 134,5 → 693,4 ms. Une collection majeure de 556,5 ms domine ce maximum côté candidat. La trace en compte zéro côté témoin. Les espaces anciens diffèrent déjà au départ, 228 et 834 Mio, puis terminent à 643 et 255 Mio. Cette paire ne permet pas de relier le déclenchement de la collection au changement de cargaison. L’oracle final confirme les 14 captures identiques et le compte six → zéro pour les premières cargaisons.

La peinture de la barre des colons, l’adoption coûteuse de certains mondes et les pauses V8 restent à traiter. Le Worker à ×6 reste ouvert. Profils, traces, oracles et fenêtres brutes sont sous `tmp/perf-20261202/perf37/`.

### Contrôles d’exactitude

Le typage et 136 tests ciblés passent dans 19 fichiers, avec un Worker de test. L’assertion voisine de `origami-animal-cargo-back.test.ts` attend 46 espèces au lieu des 48 du schéma 487. Elle échoue aussi sur le témoin et reste intacte. La longue campagne historique `habitat-apparel-natural` a été interrompue au profit des contrôles ciblés.

Le rejeu `strict37-final` compare chaque message, monde confirmé et événement audio, ainsi que l’empreinte complète de la sauvegarde. Les 300 macro-tics du scénario s’ajoutent aux gestes d’amorce du banc. Le contrôle binaire compare aussi les paquets bruts et leurs en-têtes graphiques.

| Colonie | Macro-tics totaux | Messages | Paquets bruts | Mondes confirmés | Événements audio | SHA-256 de sauvegarde, préfixe |
|---|---:|---:|---:|---:|---:|---|
| Yes | 310 | 1 221 | 1 209 | 100 | 330 | `becbadfd848d244f` |
| Les Forges | 316 | 1 493 | 1 256 | 88 | 1 934 | `5073460b5438a1ef` |

Les deux bras donnent les mêmes valeurs dans toutes ces preuves et zéro différence de paquet brut.

## `codex-perf36` · Durée de vie des preuves et des mondes affichés

Témoin `150fa0f2e`, schéma 481. Les fenêtres Chrome WebGPU rejouent Yes à ×1 pendant 50 s, avec rechargement avant chaque bras, un client et le son et la musique coupés. La trace V8 et le relevé des tables faibles se font dans des passages séparés de la qualification sans profileur.

### Ce que garde le tas

Le relevé initial passe de 843 à 1 057 Mio d’espace ancien au milieu de la fenêtre. Une collection majeure de 525 ms ramène cet espace à 282 Mio. Le marquage des éphémérons y prend 183 ms, dont 176 ms pour le parcours linéaire de V8. Le pic RAF de cette fenêtre instrumentée est de 621 ms. Les effectifs avant la collection forcée incluent les entrées que V8 n’a pas encore balayées. La dernière colonne compte les entrées encore visibles après la collection de diagnostic, hors fenêtre.

| Table faible sur Yes | Départ | 84 publications | 156 publications | Après collection |
|---|---:|---:|---:|---:|
| Identités des objets ordinaires | 32 846 | 184 164 | 101 100 | 47 536 |
| Preuves de scellement des acteurs | 22 824 | 123 620 | 73 888 | 38 324 |
| Ressources validées | 25 306 | 42 875 | 62 192 | 62 188 |
| Identités des tableaux ordinaires | 8 112 | 56 824 | 27 876 | 9 746 |
| Preuves des compteurs végétaux | 3 264 | 19 724 | 37 818 | 37 818 |
| Projections d’acteurs, rôles 0 et 1 | 2 162 / 2 470 | 18 182 / 18 354 | 8 856 / 9 015 | 3 428 / 3 579 |
| Étendues de mouvement | 2 529 | 13 890 | 12 883 | 9 518 |
| Historiques de présentation d’acteurs | 1 497 | 9 338 | 5 230 | 1 974 |
| Préparations auxiliaires, ressources, structures | 14 / 14 / 13 | 103 / 103 / 101 | 42 / 42 / 42 | 11 / 11 / 11 |
| Entrées de clonage natives | 20 | 105 | 45 | 12 |

Le graphe pris après collection contient 18 objets de forme `World`. Des écouteurs d’image de la barre des colons retiennent sept anciens mondes via le contexte de peinture des portraits. Le rappel de sélection du moteur graphique retient aussi le monde d’ouverture par le contexte de préparation. Une publication encore référencée garde sept autres chemins vers des mondes intermédiaires via les préparations des sections auxiliaires, des ressources et des structures. Ces préparations sont à usage synchrone. La trace V8 ne ventile pas le marquage par table.

Le candidat isolé crée les rappels d’image et de sélection de la barre hors de la lecture du `World`. Les premiers accèdent à la carte et à l’image, les seconds à l’identifiant du colon. La préparation du monde d’ouverture s’exécute dans sa propre portée, hors des rappels d’interaction du moteur graphique.

L’essai sur le pont de publication libère les préparations du paquet après l’adoption, compacte les preuves scellées des acteurs et place le premier résultat de transport directement dans l’entrée. Cet ensemble ne passe pas la comparaison ×1. Sans le changement des rappels du HUD, les maxima RAF passent de 142 à 208 ms puis de 121 à 292 ms, dans les ordres A/B puis B/A. Avec la première isolation des rappels, les images de plus de 50 ms passent de 17 à 26 puis de 21 à 30, et l’application par publication de 14,17 à 16,64 ms puis de 15,47 à 17,38 ms. Les changements du pont restent écartés. Ces essais combinés ne départagent pas la compaction et la libération.

La paire tracée de l’essai combiné relève une collection majeure de 457 ms côté témoin et zéro côté candidat. Le candidat compte pourtant 41 images de plus de 50 ms, contre 16 pour le témoin. Il atteint 1 014 Mio d’espace ancien en fin de fenêtre. L’absence de collection dans cette fenêtre ne démontre ni une allocation moindre ni un gain de fluidité.

### Qualification de la correction des rappels

Les mesures sans profileur donnent toujours le témoin A (`150fa0f2e`) puis le candidat B (`76ee0834b`) dans les colonnes, avec l’ordre de passage indiqué. Le client et la vue sont rechargés avant chaque bras. La contre-qualification se déroule sur les mêmes révisions du schéma 481.

| Ordre | Adoption ms/pub. A → B | Application ms/pub. A → B | Max RAF ms A → B | RAF > 50/100/250 ms A → B |
|---|---:|---:|---:|---:|
| Initial A/B | 17,64 → 21,36 | 15,55 → 20,12 | 120,8 → 575,0 | 23/4/0 → 37/10/1 |
| Initial B/A | 13,62 → 18,84 | 15,90 → 15,94 | 566,7 → 379,2 | 13/2/1 → 20/5/1 |
| Confirmation A/B | 12,94 → 14,27 | 12,47 → 13,82 | 104,8 → 118,4 | 10/1/0 → 14/2/0 |
| Confirmation B/A | 12,63 → 13,77 | 11,83 → 13,24 | 93,4 → 203,9 | 10/0/0 → 13/2/0 |

Sur les quatre paires de 50 s, les images de plus de 50 ms passent de 56 à 84, celles de plus de 100 ms de 7 à 19 et celles de plus de 250 ms de 1 à 2. La hausse au seuil de 50 ms se répète dans les deux ordres, sans image au-delà de 250 ms dans les deux nouvelles paires. L’adoption et l’application moyennes sont également plus longues sur B dans chaque paire. Les quatre couples donnent les mêmes pixels d’ouverture et les mêmes états importés dans les deux bras. Les relevés des deux nouvelles paires sont préfixés `confirm36-x1-yes-`.

La première trace indépendante, sans échantillonnage des allocations, donne les résultats suivants. Les tailles d’espace ancien sont relevées à 0, 25 et 50 s. Le témoin déclenche sa collection à 47,09 s, avec 217 ms de marquage des éphémérons. Les deux bras ont une croissance nette proche à mi-fenêtre, de 213 et 208 Mio. Le relevé final du témoin suit sa collection. L’absence de collection dans la fenêtre B n’établit pas une fréquence plus basse.

| Bras tracé | Espace ancien à 0/25/50 s, Mio | Collections majeures | Max collection ms | Max RAF ms | RAF > 50/100/250 ms |
|---|---:|---:|---:|---:|---:|
| A | 842 / 1 055 / 260 | 1 | 437,1 | 579,2 | 12/2/1 |
| B | 836 / 1 045 / 1 244 | 0 | — | 108,4 | 12/2/0 |

Le relevé des tables faibles, dans un autre passage, compte 156 publications sur A et 153 sur B, à deux macro-tics d’écart. Après la collection forcée hors fenêtre, les 48 tables passent de 217 342 à 101 359 entrées, soit −53 %. Une même clé peut figurer dans plusieurs tables. À mi-fenêtre, avant le balayage, on compte encore 496 422 et 481 489 entrées. Le correctif réduit les références qui survivent à la collection.

| Entrées encore présentes après collection | Témoin | Candidat |
|---|---:|---:|
| Identités des objets ordinaires | 47 536 | 16 246 |
| Identités des tableaux ordinaires | 9 746 | 2 851 |
| Preuves de scellement des acteurs | 38 324 | 10 618 |
| Ressources validées | 62 188 | 44 060 |
| Preuves des compteurs végétaux | 37 818 | 20 868 |
| Préparations auxiliaires, ressources, structures | 11 / 11 / 11 | 3 / 3 / 3 |
| Entrées de clonage natives | 12 | 4 |

Le graphe pris après collection passe de 18 à 10 objets de forme `World`. Les sept chemins depuis les écouteurs d’image et le chemin depuis le rappel de sélection vers le monde d’ouverture ont disparu. Il reste sept chemins conditionnels par les préparations d’un paquet, et des références utilisées par les lecteurs du monde, des roches et des arbres. La somme des tailles propres déclarées dans les deux graphes baisse de 26,6 Mio. Dans les fenêtres plus instrumentées de ce relevé, V8 déclenche une collection naturelle par bras, de 525 à 488 ms, avec un marquage des éphémérons de 183 à 255 ms. La baisse de rétention est mesurée. La durée du marquage et des blocages ×1 reste variable, donc le correctif ne qualifie pas un gain de fluidité.

### Attribution des images longues de la contre-qualification

La paire tracée de confirmation recharge Yes avec les deux builds de confirmation. Les bornes de chaque intervalle proviennent des horodatages fournis par RAF, que Chrome peut livrer en retard. Deux repères alignent ces bornes sur le fil principal de la trace avec un écart inférieur à 0,1 ms entre repères. Dans chaque intervalle, les durées emboîtées sont décomptées une seule fois, d’abord le GC, puis les lectures de piles, puis le reste de l’application graphique. La plus grande part détermine la classe. Les 45 lignes conservent aussi les autres parts, les tâches du fil et les sous-phases observées dans `tmp/perf-20261202/perf36/confirm36-trace-attribution.json` et sa table Markdown.

| Bras tracé | RAF > 50 / 100 / 250 ms | Max RAF | GC majeur dominant | Scavenge dominant | Application dominante | Piles dominantes | Autres |
|---|---:|---:|---:|---:|---:|---:|---:|
| A | 28 / 5 / 0 | 140,4 ms | 1 | 0 | 2 | 0 | 25 |
| B | 17 / 3 / 1 | 469,4 ms | 1 | 0 | 1 | 0 | 15 |

Le témoin déclenche deux collections majeures de 60,35 et 79,48 ms. Le candidat en déclenche une de 286,3 ms dans le rappel de réception du message natif. Elle occupe 286,3 des 469,4 ms de son plus long intervalle RAF. La première collection du témoin tombe dans son intervalle de 140,4 ms, dont la plus grande part reste classée en « autres ». Le nombre de scavenges sur toute la fenêtre passe de 107 à 109, leur durée cumulée de 490 à 502 ms et leur maximum de 7,5 à 6,3 ms. Le marquage des éphémérons totalise 18,0 → 87,1 ms. L’espace ancien passe de 850 à 301 puis 492 Mio chez A, et de 627 à 831 puis 342 Mio chez B. Cette paire observe une collection majeure plus longue et moins fréquente côté candidat. Les relevés précédents et les niveaux de départ différents laissent ouverte la politique de déclenchement de V8.

Pour les intervalles classés en « autres », le fil principal est occupé pendant 1 621 ms sur 1 666 chez A et 984 ms sur 1 023 chez B. La trace relève notamment la tâche différée de `SnapshotHud` comme plus long rappel de cinq de ces intervalles chez A et de trois chez B. Au même tic 1 230 754, une adoption prend 100,6 ms dans un intervalle de 127,8 ms chez A et 83,3 ms dans un intervalle de 99,8 ms chez B. Les lectures de piles prennent au plus 1,0 ms et 0,3 ms de temps exclusif dans les images longues. La trace localise le pic du candidat et plusieurs autres tâches. Elle laisse sans attribution causale le surplus du candidat dans les fenêtres sans profileur.

Dans la collection de 286,3 ms du candidat, V8 passe 230,6 ms au marquage. La fermeture transitive sérielle en représente 155,0 ms, dont 86,2 ms pour le parcours linéaire des éphémérons. La vidange des tables faibles prend 14,8 ms. Les deux collections du témoin passent respectivement 4,3 et 10,9 ms au parcours linéaire. Les durées de sous-phases sont emboîtées. Pour le prochain essai, la cible de la pause reste le marquage avant la vidange.

**Décision d’intégration.** Garder `76ee0834b` sur `codex-perf36` pour référence et écarter son intégration en l’état. Le gain de rétention reste mesuré. Les quatre paires sans profileur répètent la hausse des images longues, tandis que la paire instrumentée donne des comptages inversés. Le marquage et le Worker à ×6 restent à traiter.

### Exactitude et suite

Le typage et 223 tests dans 27 fichiers ciblés passent avec un seul worker Vitest. Les pixels de la vue initiale et le monde importé concordent dans chaque paire Chrome du correctif isolé. Les deux builds ont des paquets Worker de simulation et de présentation identiques à l’octet près.

Le rejeu strict programme 300 macro-tics après les gestes d’amorce. Il compare chaque message, monde confirmé et événement audio, ainsi que l’empreinte complète de la sauvegarde finale. Les deux vérifications binaires comptent zéro différence brute.

| Colonie | Macro-tics totaux | Messages | Paquets bruts | Mondes confirmés | Événements audio | SHA-256 de sauvegarde, préfixe |
|---|---:|---:|---:|---:|---:|---|
| Yes | 310 | 1 221 | 1 209 | 100 | 330 | `243b83fa3e3637d3` |
| Les Forges | 316 | 1 487 | 1 256 | 88 | 1 934 | `8e417659e29d86d4` |

Le lanceur de présentation atteint sa limite globale de 180 s après la qualification du minage. La reprise isolée de l’abattage utilise le même build, les mêmes 45 s, les mêmes changements de vitesse et les mêmes assertions. L’oracle des images soumises valide les 8 374 images du minage et les 7 612 de l’abattage. Les rapports sont sous `tmp/test-runs/perf36-presentation-final36/` et `tmp/test-runs/perf36-presentation-chop/`.

Le correctif répond à la rétention observée. La pression transitoire avant la collection, le marquage et le Worker à ×6 restent ouverts. Les relevés bruts se trouvent sous `tmp/perf-20261202/perf36/`. Les préfixes `retained36-` et `trace-retained36-` désignent la qualification, `inventory36-` et `inventory-retained36-` le relevé des tables et les graphes, `normal36-` et `final36-` les essais écartés. Le rejeu est préfixé `strict36-`.

## `codex-perf35` · Allocations du fil principal et promenades

Témoin `0beb48348`, schéma 479. Dans la voie native des raids, la preuve de coût positif appartient aux programmes capturés avant l’évitement. La couche des tourelles remplace les deux lectures par des objets ordinaires sans cette preuve. La recherche relit donc le coût complet pour ces raids. Les trois fichiers ciblés passent, avec 23 tests.

### Tas du fil principal sur Yes à ×1

Une première fenêtre Chrome de 50 s échantillonne les allocations du fil principal, y compris les objets déjà collectés, et trace V8. Le premier relevé compte 146 publications pour 3,26 Go estimés, soit 22,34 Mo par publication si on rapporte toute la fenêtre à ce nombre. Le compteur inclut ainsi les allocations des images. Le volume occupé dans `old_space` passe de 837 à 241 Mio entre les deux relevés. À 46,10 s, une collection majeure dure 536,86 ms et fait passer le tas V8 total de 1 562 à 330 Mo. Le maximum RAF de la fenêtre est de 555,4 ms.

Sur les deux fenêtres témoins suivantes, la vérification des ordres et propriétaires représente 258 et 282 Mo échantillonnés. La vérification des permissions de construction représente 192 et 199 Mo. Les piles de trace montrent des parcours répétés de tableaux, la lecture de descripteurs et le suivi de la visite. La désérialisation native du message et les allocations du rendu restent d’autres postes. La taille après collection est proche entre les premières fenêtres. Ces relevés établissent un renouvellement rapide des objets, sans identifier une fuite de mondes retenus entre publications.

Les contrôles des ordres parcourent les suites contiguës de feuilles dont la représentation est prouvée, avec une seule lecture du prototype commun par suite. Les cas qui nécessitent les descripteurs individuels gardent le parcours complet. Les deux validations réunissent le suivi des objets en cours et les résultats de la visite dans une table faible par appel. La construction garde un résultat distinct par rôle. Les alias déjà vus et les cycles gardent leur traitement.

La qualification du premier candidat échantillonne les allocations à un intervalle moyen de 256 Kio et compte les `MajorGC` du fil principal entre les repères de la fenêtre. Chaque taille de `old_space` donne les octets occupés, en Mio. Le second relevé est demandé après l’arrêt de l’échantillonnage et peut suivre une collection déclenchée par le profileur hors fenêtre.

| Paire | `old_space` au début, Mio | `old_space` à la fin, Mio | Alloué sur 50 s, Mo | Mo/publication | Collections majeures | Max collection ms | Max RAF ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A/B | 223 → 555 | 244 → 242 | 3 426 → 3 278 | 22,10 → 21,15 | 0 → 1 | — → 380,4 | 107,3 → 514,9 |
| B/A | 630 → 1 167 | 241 → 238 | 3 365 → 3 352 | 21,71 → 21,77 | 1 → 1 | 530,5 → 73,9 | 642,0 → 168,0 |

Les contrôles des ordres passent de 268,4 à 181,1 Mo puis de 271,0 à 197,5 Mo échantillonnés. Ceux de construction passent de 192,1 à 197,5 Mo puis de 208,0 à 197,4 Mo. Ensemble, ces deux postes allouent 17,8 % et 17,5 % de moins. L’économie est localisée. Les fenêtres commencent avec des générations anciennes de tailles très différentes, et les collections ne diminuent pas dans les deux paires.

### Simulation seule et charge du Worker

Le profil du Worker empaqueté à ×6 échantillonne 25 s après 5 s d’échauffement. Les durées inclusives se recouvrent.

| Colonie | Faune ms | Promenade ms | Planification ms | Recherche pondérée, tous usages ms |
| --- | ---: | ---: | ---: | ---: |
| Yes | 3 906 | 1 186 | 2 427 | 2 772 |
| Les Forges | 2 598 | 887 | 2 328 | 3 224 |

Le premier candidat réutilise les colonnes du programme de coûts déjà capturé et transmet directement à la recherche pondérée la preuve existante du coût minimal. Il partage également les coûts de sol mis à l’échelle entre les décisions de même variante de navigation, de même tic et de même géométrie. Les destinations, leur ordre et les tirages restent ceux de la même passe.

Le banc Node à propriétaire fermé mesure 150 macro-tics après 45 d’échauffement, en A/B puis B/A. En ms par macro-tic.

| Colonie | Paire | Simulation | Faune | Promenade | SHA-256 de la sauvegarde, préfixe |
| --- | ---: | ---: | ---: | ---: | --- |
| Yes | 1 | 18,964 → 18,662 | 4,957 → 4,744 | 1,691 → 1,497 | `3784a006c81a3f05` |
| Yes | 2 | 19,040 → 19,528 | 4,964 → 5,077 | 1,709 → 1,646 | `3784a006c81a3f05` |
| Les Forges | 1 | 30,234 → 30,277 | 5,490 → 5,173 | 2,042 → 1,781 | `897cf60efc5f47de` |
| Les Forges | 2 | 33,162 → 28,030 | 5,495 → 4,679 | 1,823 → 1,593 | `897cf60efc5f47de` |

La promenade coûte moins dans les quatre paires, avec 709 appels sur Yes et 1 458 aux Forges dans chaque bras. Le total de simulation varie selon la paire.

### Exactitude

Le typage et 168 tests ciblés passent dans 24 fichiers, dont les deux assertions de `fine-overfull-join297`. Le premier groupe qui incluait toute la campagne de promenade est interrompu après vingt minutes. La reprise vérifie deux cas de ce fichier, l’échéance de l’attente et les coûts de navigation sur chaque case, avec quatre cas laissés de côté.

Le rejeu mixte à horloge virtuelle demande 300 macro-tics sur chaque colonie. Une série emprunte les chemins du produit. L’autre ajoute les oracles du terrain et de l’index de piles. Dans les deux séries, les paquets bruts et les messages sont identiques, avec zéro en-tête graphique différent. Les mondes confirmés, les événements audio et les sauvegardes finales sont égaux.

| Colonie | Macro-tics rejoués | Messages | Paquets bruts | Événements audio | SHA-256 de la sauvegarde, préfixe |
| --- | ---: | ---: | ---: | ---: | --- |
| Yes | 310 | 1 221 | 1 209 | 330 | `f2ea5071353d0fd7` |
| Les Forges | 316 | 1 485 | 1 256 | 1 934 | `3051ab57239b32f7` |

Le lanceur `test:presentation` atteint son plafond de 180 s après avoir enregistré les deux passages minage et abattage. L’oracle inchangé `qualifySubmittedHarvestPhase` accepte les deux captures enregistrées, avec les vérifications de changement de vitesse actives. Les intervalles RAF maximaux y sont de 35,7 et 34,0 ms.

### Qualification Chrome WebGPU du premier candidat

Un seul client en 1 440 × 1 000, son et musique coupés, avec rechargement et 5 s d’échauffement avant chaque fenêtre. Les paires suivent l’ordre A/B puis B/A, et A/B pour la troisième à ×6. Les fenêtres sans profileur durent 50 s à ×1 sur Yes, 20 s à ×3 et 16 s à ×6 sur les deux colonies. Les traces du tas proviennent de fenêtres séparées.

L’adoption et l’application sont les moyennes par publication d’état. La colonne Pixels compare la capture centrale à l’ouverture.

| Colonie | Vitesse | Paire | Adoption ms/pub. | Application ms/pub. | Max RAF ms | RAF > 50/100/250 ms | Lectures de piles > 50 ms | Max lecture ms | Visites complètes | Affichage ms/s | Confirmés/s | Pixels |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Yes | ×1 | 1 | 18,56 → 14,89 | 19,26 → 14,12 | 120,00 → 120,00 | 16/4/0 → 16/3/0 | 0 → 0 | 11,50 → 1,00 | 1 040 → 1 067 | 110,80 → 87,30 | 5,92 → 6,00 | identiques |
| Yes | ×1 | 2 | 17,79 → 16,20 | 13,87 → 15,13 | 462,00 → 125,90 | 17/4/1 → 18/6/0 | 0 → 0 | 1,10 → 1,20 | 1 045 → 1 041 | 95,60 → 93,27 | 6,00 → 6,00 | identiques |
| Yes | ×3 | 1 | 20,04 → 17,28 | 19,12 → 18,53 | 125,30 → 108,00 | 16/3/0 → 15/1/0 | 0 → 0 | 1,50 → 1,30 | 728 → 775 | 123,25 → 119,88 | 17,99 → 18,00 | identiques |
| Yes | ×3 | 2 | 20,65 → 18,20 | 19,52 → 20,11 | 130,50 → 108,00 | 20/2/0 → 13/3/0 | 0 → 0 | 3,80 → 1,40 | 760 → 728 | 133,43 → 124,34 | 17,99 → 18,08 | identiques |
| Yes | ×6 | 1 | 32,81 → 28,78 | 22,42 → 21,59 | 155,00 → 120,10 | 52/3/0 → 41/2/0 | 0 → 0 | 6,40 → 1,50 | 866 → 840 | 204,83 → 182,40 | 32,52 → 33,46 | identiques |
| Yes | ×6 | 2 | 30,67 → 35,13 | 21,29 → 21,65 | 137,30 → 490,00 | 44/3/0 → 44/5/1 | 0 → 0 | 1,70 → 1,50 | 819 → 875 | 188,15 → 214,15 | 33,04 → 32,79 | identiques |
| Yes | ×6 | 3 | 32,61 → 30,67 | 21,96 → 23,60 | 162,10 → 119,50 | 53/4/0 → 49/5/0 | 0 → 0 | 2,10 → 4,40 | 855 → 827 | 197,69 → 191,72 | 31,98 → 32,11 | identiques |
| Les Forges | ×3 | 1 | 36,15 → 30,75 | 34,55 → 35,49 | 219,50 → 198,00 | 57/17/0 → 51/16/0 | 0 → 0 | 7,00 → 1,30 | 5 345 → 6 180 | 109,52 → 109,24 | 17,56 → 18,01 | identiques |
| Les Forges | ×3 | 2 | 34,74 → 33,16 | 34,35 → 36,53 | 186,00 → 203,30 | 63/9/0 → 49/15/0 | 0 → 0 | 2,30 → 4,30 | 6 153 → 5 992 | 117,33 → 111,40 | 18,00 → 17,97 | identiques |
| Les Forges | ×6 | 1 | 54,01 → 54,30 | 39,33 → 44,67 | 210,00 → 393,50 | 36/16/0 → 32/15/1 | 0 → 0 | 6,70 → 1,70 | 10 606 → 11 046 | 93,30 → 95,00 | 29,05 → 28,46 | identiques |
| Les Forges | ×6 | 2 | 53,23 → 50,89 | 42,41 → 43,32 | 221,80 → 220,80 | 36/17/0 → 35/18/0 | 0 → 0 | 1,60 → 7,60 | 10 537 → 10 174 | 95,60 → 94,14 | 28,66 → 27,79 | identiques |
| Les Forges | ×6 | 3 | 55,18 → 52,31 | 41,87 → 41,44 | 221,00 → 221,80 | 33/17/0 → 35/16/0 | 0 → 0 | 1,60 → 1,60 | 11 006 → 10 258 | 94,24 → 93,63 | 28,07 → 27,71 | identiques |

L’actif du Worker comprend aussi la part de boucle hors des quatre postes nommés. La file et l’attente sont comptées entre les réveils. Les temps sont en ms par macro-tic, sauf le débit confirmé par seconde.

| Colonie | Vitesse | Paire | Simulation | Préparation | Envoi | Observation | Actif | File | Attente | Confirmés/s |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Yes | ×3 | 1 | 20,23 → 19,47 | 6,99 → 7,22 | 0,64 → 0,67 | 0,85 → 0,85 | 30,06 → 29,54 | 0,43 → 0,42 | 25,04 → 25,53 | 17,99 → 18,00 |
| Yes | ×3 | 2 | 20,31 → 20,02 | 7,24 → 7,35 | 0,67 → 0,68 | 0,87 → 0,86 | 30,48 → 30,28 | 0,51 → 0,40 | 24,52 → 24,93 | 17,99 → 18,08 |
| Yes | ×6 | 1 | 19,78 → 19,01 | 7,08 → 6,51 | 0,32 → 0,29 | 0,93 → 0,90 | 29,33 → 27,88 | 1,10 → 1,04 | 0,49 → 0,95 | 32,52 → 33,46 |
| Yes | ×6 | 2 | 19,35 → 19,80 | 6,77 → 6,73 | 0,30 → 0,31 | 0,92 → 0,93 | 28,49 → 28,96 | 1,01 → 1,10 | 0,89 → 0,79 | 33,04 → 32,79 |
| Yes | ×6 | 3 | 20,17 → 20,50 | 6,74 → 6,81 | 0,29 → 0,30 | 0,96 → 0,95 | 29,39 → 29,83 | 1,28 → 0,51 | 0,70 → 0,70 | 31,98 → 32,11 |
| Les Forges | ×3 | 1 | 25,92 → 22,98 | 9,16 → 8,64 | 0,39 → 0,38 | 1,31 → 1,19 | 39,29 → 35,46 | 2,26 → 0,61 | 15,34 → 19,41 | 17,56 → 18,01 |
| Les Forges | ×3 | 2 | 24,07 → 24,30 | 8,80 → 9,03 | 0,38 → 0,39 | 1,23 → 1,25 | 36,85 → 37,34 | 0,69 → 0,63 | 17,95 → 17,94 | 18,00 → 17,97 |
| Les Forges | ×6 | 1 | 23,78 → 23,76 | 6,31 → 6,21 | 0,20 → 0,20 | 1,20 → 1,18 | 33,40 → 33,19 | 1,00 → 1,53 | 0,00 → 0,00 | 29,05 → 28,46 |
| Les Forges | ×6 | 2 | 23,80 → 24,31 | 6,25 → 7,44 | 0,21 → 0,21 | 1,21 → 1,25 | 33,41 → 35,17 | 1,45 → 0,73 | 0,00 → 0,00 | 28,66 → 27,79 |
| Les Forges | ×6 | 3 | 24,01 → 24,33 | 6,36 → 6,34 | 0,22 → 0,20 | 1,21 → 1,23 | 33,70 → 34,08 | 1,66 → 1,89 | 0,00 → 0,00 | 28,07 → 27,71 |

Sur Yes à ×6, l’écart de débit par paire va de −0,25 à +0,94 macro-tic/s et l’écart d’actif de −1,46 à +0,48 ms. Aux Forges, le débit recule dans les trois paires, de 0,36 à 0,87 macro-tic/s. L’actif varie de −0,21 à +1,76 ms, avec notamment 1,19 ms de préparation supplémentaire dans la deuxième paire. Le candidat reste au-dessus du budget de 27,8 ms par macro-tic sur les deux colonies à ×6.

Deux paires supplémentaires aux Forges à ×6 isolent la promenade. La correction des validations est présente dans les deux bras. Seul le fichier de navigation de la faune revient au témoin dans le bras A. Le chronomètre enveloppe la décision de promenade, y compris les attentes et les reprises de trajet.

| Paire | Promenade ms/macro-tic | Appels/macro-tic | Simulation ms/macro-tic | Préparation ms/macro-tic | Actif ms/macro-tic | Confirmés/s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A/B | 1,404 → 1,436 | 9,587 → 9,623 | 23,66 → 24,23 | 6,21 → 6,27 | 33,15 → 33,86 | 28,83 → 28,14 |
| B/A | 1,446 → 1,622 | 9,612 → 9,592 | 24,43 → 27,67 | 6,76 → 10,44 | 34,61 → 42,27 | 27,00 → 23,24 |

Le gain Node de la promenade ne se retrouve pas aux Forges dans Chrome. La préparation des publications, qui ne change pas dans ce candidat isolé, varie fortement dans la seconde paire. Le changement de voie de lecture est écarté.

| Essai isolé au banc Node | Yes, A/B | Yes, B/A | Les Forges, A/B | Les Forges, B/A |
| --- | ---: | ---: | ---: | ---: |
| Coûts de sol partagés, promenade ms/macro-tic | 1,976 → 2,004 | 1,678 → 1,867 | 1,717 → 1,831 | 1,478 → 1,818 |
| Lecture d’un but déjà résolu, promenade ms/macro-tic | 1,547 → 1,866 | 1,520 → 1,843 | 1,450 → 1,559 | 1,745 → 1,559 |

Le second essai récupère la réponse d’une recherche lorsque le dernier coût d’un but a déjà été entièrement traité. Les deux essais gardent les empreintes exactes du banc. Aucun des trois candidats Worker n’est retenu. Le diff produit final garde uniquement la réduction d’allocations des validations.

### Qualification de la version retenue

Le rejeu strict sur la version retenue reproduit les preuves du tableau d’exactitude sur les deux colonies, avec les oracles supplémentaires du terrain et de l’index de piles. Les 1 209 et 1 256 paquets bruts sont identiques.

La paire d’allocations de la version retenue estime 3 288 → 3 289 Mo sur 50 s et 21,92 → 21,22 Mo par publication, avec 150 → 155 publications. Les deux contrôles passent de 448,1 à 361,1 Mo échantillonnés, soit −19,4 %. Le tas ancien commence à 635 → 831 Mio. Le total inclut aussi les allocations du rendu.

| Paire | Collections majeures dans la fenêtre | Max collection ms | Max RAF ms | RAF > 50/100/250 ms |
| --- | ---: | ---: | ---: | ---: |
| A/B, allocations échantillonnées | 1 → 0 | 288,5 → — | 432,0 → 138,0 | 20/5/1 → 11/3/0 |

L’arrêt de l’échantillonnage déclenche une collection après 50,1 s dans les deux bras, de 348,4 et 550,9 ms. Ces collections du profileur sont hors fenêtre. Le relevé suivant mesure environ 239 et 242 Mio occupés dans la génération ancienne.

Une seconde paire trace le tas sans échantillonner les allocations. Les relevés à 0, 25 et 50 s donnent 838/1 050/460 Mio chez le témoin et 835/1 052/261 Mio chez le candidat. Chaque bras déclenche une collection majeure, de 116,8 puis 575,0 ms. Les maxima RAF sont de 220,0 et 688,7 ms, pour 15/5/0 et 16/4/1 images au-delà de 50/100/250 ms.

La collection de 575,0 ms survient à 47,51 s pendant l’application graphique du tic Core 12 308 898. La section de marquage prend 495,7 ms, dont 209,8 ms de fermeture linéaire des éphémérons, au sein d’une application de 675,3 ms. Le maximum de lecture des piles dans la fenêtre est de 1,2 ms. La collection témoin est hors application. Ces deux fenêtres et la paire échantillonnée donnent des directions opposées pour la plus longue pause.

Deux paires sans profileur à chaque vitesse mesurée et une troisième paire à ×6 dans une reprise du même protocole avec les mêmes builds. Le tableau donne toujours témoin → version retenue.

| Colonie | Vitesse | Paire | Adoption ms/pub. | Application ms/pub. | Max RAF ms | RAF > 50/100/250 ms | Lectures de piles > 50 ms | Affichage ms/s | Confirmés/s | Pixels |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Yes | ×1 | 1 | 17,95 → 15,43 | 14,92 → 14,81 | 162,00 → 580,10 | 22/6/0 → 16/7/1 | 0 → 0 | 98,24 → 92,50 | 6,01 → 6,00 | identiques |
| Yes | ×1 | 2 | 18,41 → 13,22 | 14,39 → 11,97 | 127,00 → 131,50 | 26/3/0 → 13/1/0 | 0 → 0 | 97,04 → 81,12 | 6,00 → 6,01 | identiques |
| Yes | ×3 | 1 | 21,76 → 18,69 | 18,29 → 18,51 | 455,00 → 132,00 | 26/2/1 → 14/5/0 | 0 → 0 | 128,28 → 120,76 | 17,94 → 18,01 | identiques |
| Yes | ×3 | 2 | 20,43 → 17,61 | 17,68 → 17,57 | 105,10 → 120,00 | 21/1/0 → 9/1/0 | 0 → 0 | 126,62 → 113,36 | 18,01 → 17,99 | identiques |
| Yes | ×6 | 1 | 31,78 → 31,88 | 24,95 → 22,45 | 245,60 → 145,00 | 48/6/0 → 60/3/0 | 0 → 0 | 212,53 → 177,95 | 34,09 → 30,32 | identiques |
| Yes | ×6 | 2 | 31,75 → 29,08 | 21,80 → 21,24 | 125,40 → 114,00 | 47/4/0 → 41/3/0 | 0 → 0 | 203,51 → 187,19 | 33,39 → 32,76 | identiques |
| Yes | ×6 | 3 | 34,70 → 31,29 | 22,59 → 23,15 | 203,60 → 143,00 | 57/3/0 → 46/5/0 | 0 → 0 | 208,27 → 200,58 | 32,04 → 33,29 | identiques |
| Les Forges | ×3 | 1 | 30,46 → 32,79 | 31,58 → 39,16 | 150,10 → 246,10 | 49/13/0 → 63/14/0 | 0 → 0 | 111,53 → 117,00 | 17,98 → 17,62 | identiques |
| Les Forges | ×3 | 2 | 33,81 → 32,56 | 36,44 → 35,85 | 180,60 → 198,00 | 63/15/0 → 51/18/0 | 0 → 0 | 119,32 → 105,96 | 17,98 → 17,84 | identiques |
| Les Forges | ×6 | 1 | 54,54 → 50,83 | 42,73 → 41,91 | 222,10 → 215,60 | 33/17/0 → 33/16/0 | 0 → 0 | 94,38 → 91,80 | 29,37 → 27,59 | identiques |
| Les Forges | ×6 | 2 | 52,80 → 52,28 | 42,21 → 41,37 | 220,90 → 222,00 | 33/15/0 → 34/17/0 | 0 → 0 | 92,33 → 87,77 | 27,36 → 28,18 | identiques |
| Les Forges | ×6 | 3 | 59,87 → 53,51 | 38,95 → 41,04 | 222,00 → 227,90 | 34/17/0 → 35/18/0 | 0 → 0 | 96,25 → 94,36 | 27,78 → 27,76 | identiques |

| Colonie | Vitesse | Paire | Simulation | Préparation | Envoi | Observation | Actif | File | Attente | Confirmés/s |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Yes | ×3 | 1 | 20,60 → 20,71 | 7,22 → 7,03 | 0,63 → 0,64 | 0,89 → 0,88 | 30,75 → 30,64 | 0,45 → 0,46 | 24,35 → 24,39 | 17,94 → 18,01 |
| Yes | ×3 | 2 | 20,84 → 19,36 | 7,22 → 6,60 | 0,64 → 0,60 | 0,85 → 0,85 | 30,96 → 28,71 | 0,49 → 0,46 | 24,08 → 26,36 | 18,01 → 17,99 |
| Yes | ×6 | 1 | 18,53 → 22,37 | 5,97 → 7,10 | 0,26 → 0,33 | 0,87 → 1,04 | 26,73 → 32,17 | 0,99 → 0,57 | 1,64 → 0,20 | 34,09 → 30,32 |
| Yes | ×6 | 2 | 19,49 → 19,64 | 6,86 → 7,04 | 0,30 → 0,32 | 0,93 → 0,93 | 28,77 → 29,12 | 0,47 → 1,17 | 0,75 → 0,57 | 33,39 → 32,76 |
| Yes | ×6 | 3 | 20,76 → 19,99 | 6,93 → 6,51 | 0,31 → 0,29 | 0,92 → 0,91 | 30,12 → 28,91 | 0,55 → 0,46 | 0,58 → 0,74 | 32,04 → 33,29 |
| Les Forges | ×3 | 1 | 22,20 → 23,98 | 8,27 → 10,55 | 0,35 → 0,36 | 1,13 → 1,24 | 34,13 → 38,51 | 0,65 → 0,74 | 20,78 → 17,70 | 17,98 → 17,62 |
| Les Forges | ×3 | 2 | 23,23 → 23,38 | 8,87 → 10,18 | 0,39 → 0,37 | 1,21 → 1,20 | 36,03 → 37,46 | 0,70 → 0,68 | 18,80 → 18,46 | 17,98 → 17,84 |
| Les Forges | ×6 | 1 | 23,13 → 25,20 | 6,31 → 6,50 | 0,21 → 0,23 | 1,16 → 1,22 | 32,65 → 35,05 | 1,14 → 0,75 | 0,00 → 0,00 | 29,37 → 27,59 |
| Les Forges | ×6 | 2 | 25,73 → 24,04 | 6,75 → 6,58 | 0,22 → 0,23 | 1,23 → 1,22 | 35,92 → 33,99 | 0,75 → 1,64 | 0,00 → 0,00 | 27,36 → 28,18 |
| Les Forges | ×6 | 3 | 24,03 → 25,43 | 6,66 → 6,57 | 0,23 → 0,23 | 1,24 → 1,19 | 34,14 → 35,33 | 1,99 → 0,70 | 0,00 → 0,00 | 27,78 → 27,76 |

Sur Yes à ×1, l’adoption baisse dans les deux paires, de 2,52 puis 5,19 ms par publication. Les RAF au-delà de 50 ms passent de 22 à 16 puis de 26 à 13. Le maximum monte à 580,1 ms dans un bras candidat sans trace de ce pic précis.

À ×6, l’écart de débit par paire va de −3,77 à +1,25 macro-tic/s sur Yes et de −1,78 à +0,82 aux Forges. L’actif varie de −1,21 à +5,45 ms sur Yes et de −1,93 à +2,40 ms aux Forges. Le diff du paquet Worker compilé contient uniquement le changement du contrôle de construction partagé, absent des appels de simulation par tic.

Une contre-épreuve sert exactement le même exécutable Worker aux deux bras sur Yes à ×6 et conserve la différence du fil principal. La simulation donne 20,49 → 20,48 ms par macro-tic, la préparation 6,99 → 6,65 ms, l’actif 29,96 → 29,55 ms et le débit 32,42 → 32,61 macro-tics/s. L’adoption donne 33,38 → 29,64 ms par publication. Cette paire ne reproduit pas le recul des deux premières fenêtres de qualification.

Les relevés bruts sont conservés dans `tmp/perf-20261202/perf35/`. Les relevés du client retenu sont préfixés `retained35-`, les traces de tas `heap-retained35-` et `spaces35-`. Les trois essais du Worker sont dans les traces `client35-`, `wander35-`, `bench-floor35-` et `bench-settled35-`. Le contrôle du paquet Worker commun est préfixé `common-worker35-`.

## `codex-perf34` · Lectures de piles et simulation

Témoin `615abe89a`. La sonde `pileRows` enveloppe toute la projection résidente des piles, du contrôle du journal jusqu’à la signature des lots. La trace distingue ces étapes, les visites de lignes et les événements de ramasse-miettes du fil principal. Cinq fenêtres Chrome WebGPU de 50 s sur Yes à ×1, avec rechargement et préchauffage à chaque passage. Seuil de pointe de lecture strictement supérieur à 50 ms.

| Fenêtre | Lectures dans les applications | Visites cumulées | Maximum de lecture ms | Pointes de lecture | Maximum RAF ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 158 | 3 932 | 1,2 | 0 | 251,6 |
| 2 | 155 | 3 857 | 4,9 | 0 | 489,9 |
| 3 | 148 | 3 688 | 1,4 | 0 | 449,4 |
| 4 | 158 | 3 931 | 1,4 | 0 | 311,6 |
| 5 | 149 | 3 712 | 1,4 | 0 | 394,7 |

Les 768 lectures empruntent un journal continu. La plus longue visite 24 lignes sur 2 284, puis recouvre un ramasse-miettes mineur de 3,59 ms. Dans cette même fenêtre, le ramasse-miettes majeur de 465,04 ms participe à l’intervalle RAF de 489,9 ms en dehors d’une application. Les deux pics historiques de lecture au-delà de 200 ms ne se reproduisent pas spontanément dans cette première série.

La fenêtre sous pression mémoire (génération ancienne de V8 plafonnée à 768 Mio, distincte de la qualification) reproduit une lecture de 45,4 ms au tic 1 230 632. Elle visite 27 lignes sur 2 283, avec une arête de journal valide et un seul lot modifié. Un ramasse-miettes majeur couvre 43,83 ms, pendant l’assemblage du lot. La contre-épreuve force une collection synchrone dans le lecteur au tic 1 230 797, au réglage de mémoire habituel. Le journal reste valide et la lecture visite 24 lignes sur 2 282. La trace donne 461,4 ms de lecture dont 459,91 ms de collection, pour un maximum RAF de 486 ms. Cette injection reproduit une pointe à l’intérieur du chronomètre. Elle reste hors des mesures A/B. Les traces historiques situent le lecteur sans dater les collections.

Les piles ordinaires dont le lot est uniquement scalaire gèlent directement leur nouvelle capture. Les lots qui contiennent des données imbriquées restent détachés et gelés comme auparavant. Après une transition prouvée du journal, les cadavres sans autre changement relisent leur âge sur le paquet cible, y compris si une horloge de pourrissement se réancre au même tic. Seuls ceux qui changent de stade recalculent leur lot. Les changements de quantité masquée, de support et de chantier restent appliqués dans la même lecture.

Le profil du Worker empaqueté à ×6 classe les fonctions sur 25 s après 5 s d’échauffement, d’abord Yes puis Les Forges. Les durées échantillonnées sont inclusives et se recouvrent. La passe de faune, la planification et la recherche pondérée totalisent respectivement 3 960, 2 519 et 1 149 ms sur Yes, puis 2 596, 2 292 et 1 868 ms aux Forges. Aux Forges, l’avancement de la recherche pondérée représente à lui seul 843 ms en propre. Les fonctions de cuisine et de transport totalisent 741 et 619 ms inclusives.

La recherche conserve l’ordre des directions et des égalités. Avec les coûts additionnels du programme fermé prouvés positifs ou nuls, elle écarte un pas lorsque le déplacement seul atteint déjà le coût inscrit. Les perceptions signées ou les programmes sans preuve gardent la lecture complète. La vérification de terrain compare la borne au vrai coût. Le banc de simulation à propriétaire fermé mesure 150 macro-tics après 45 d’échauffement, en A/B puis B/A. Les deux colonies conservent leurs empreintes de sauvegarde.

| Colonie | Paire | Simulation ms/macro-tic | Recherche pondérée ms/macro-tic |
| --- | ---: | ---: | ---: |
| Yes | 1 | 19,604 → 18,903 | 1,657 → 1,417 |
| Yes | 2 | 20,355 → 18,650 | 1,685 → 1,386 |
| Les Forges | 1 | 26,577 → 25,791 | 2,525 → 2,252 |
| Les Forges | 2 | 27,433 → 26,981 | 2,651 → 2,497 |

Le typage et 129 tests ciblés passent dans 27 fichiers, dont les assertions de `fine-overfull-join297`. Le nouveau cas de piles vérifie un stade franchi au même tic par un tuple de pourriture, le maintien du cadavre voisin et l’égalité avec la reconstruction complète. Le cas de recherche vérifie que le raccourci réduit les consultations et conserve exactement les coûts et les parents.

Le rejeu mixte à horloge virtuelle demande 300 macro-tics sur chaque colonie. Une série active les oracles supplémentaires de terrain, d’index de piles, d’apparence naturelle, d’adoption, de ressources et de porteurs. Une autre garde les chemins de recherche du produit et les contrôles d’adoption, d’apparence, de ressources et de porteurs. Les deux séries donnent les mêmes résultats A/B, avec les mêmes mondes confirmés, en-têtes graphiques, colonnes binaires et sauvegardes finales.

| Colonie | Macro-tics rejoués | Messages égaux | Paquets bruts égaux | Événements audio égaux | SHA-256 de la sauvegarde, préfixe |
| --- | ---: | ---: | ---: | ---: | --- |
| Yes | 310 | 1 221 | 1 209 | 330 | `b65932a07c544795` |
| Les Forges | 316 | 1 482 | 1 256 | 1 934 | `41237734a3506e08` |

### Qualification Chrome WebGPU

Un seul client en 1 440 × 1 000, sons et musique coupés, avec rechargement avant chaque bras. Les paires suivent l’ordre A/B puis B/A. La troisième paire à ×6 suit A/B. Après 5 s d’échauffement, les fenêtres durent 50 s à ×1 sur Yes, 20 s à ×3 et 16 s à ×6 sur les deux colonies. Le profilage CPU, la trace GC et les réglages de diagnostic mémoire sont désactivés. Les visites comptent les passages par le lecteur complet d’une ligne de pile. Le contrôle scalaire du stade examine les cadavres résidents avant ce lecteur. La colonne Pixels compare la capture centrale de 708 × 590 à l’ouverture.

Sur Yes à ×1, les lectures de piles totalisent 116,1 → 44,1 ms puis 141,6 → 53,1 ms par fenêtre, pour 183 → 186 et 186 → 186 lectures. Aucun bras ne présente une lecture au-delà de 50 ms ni un recensement intégral. Le pic RAF de 514,6 ms du témoin recouvre une tâche de 513 ms hors application. La qualification ne tranche pas la cause de cette tâche.

| Colonie | Vitesse | Paire | Adoption ms/pub. | Application ms/pub. | Max RAF ms | RAF > 50/100/250 ms | Lectures de piles > 50 ms | Max lecture ms | Visites complètes | Affichage ms/s | Confirmés/s | Pixels |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Yes | ×1 | 1 | 16,12 → 15,70 | 14,07 → 12,99 | 192,00 → 120,00 | 16/5/0 → 12/2/0 | 0 → 0 | 2,50 → 0,90 | 4 404 → 1 068 | 93,87 → 91,44 | 6,01 → 6,01 | identiques |
| Yes | ×1 | 2 | 17,42 → 15,86 | 14,66 → 12,99 | 514,60 → 96,10 | 19/4/1 → 14/0/0 | 0 → 0 | 6,40 → 5,10 | 4 458 → 1 073 | 98,77 → 89,99 | 6,01 → 6,00 | identiques |
| Yes | ×3 | 1 | 20,89 → 22,21 | 19,32 → 20,20 | 130,50 → 270,00 | 17/4/0 → 27/4/1 | 0 → 0 | 1,10 → 1,70 | 2 688 → 730 | 130,54 → 136,70 | 18,02 → 17,98 | identiques |
| Yes | ×3 | 2 | 20,59 → 21,63 | 20,58 → 19,97 | 126,10 → 102,60 | 18/3/0 → 21/2/0 | 0 → 0 | 1,50 → 1,60 | 2 764 → 753 | 130,55 → 129,84 | 17,93 → 17,70 | identiques |
| Yes | ×6 | 1 | 31,28 → 31,47 | 21,68 → 20,90 | 156,00 → 155,40 | 40/3/0 → 42/6/0 | 0 → 0 | 7,20 → 1,20 | 2 944 → 837 | 192,18 → 188,47 | 32,87 → 33,04 | identiques |
| Yes | ×6 | 2 | 33,28 → 32,60 | 22,14 → 22,18 | 257,40 → 160,70 | 59/8/1 → 53/6/0 | 0 → 0 | 6,20 → 2,60 | 2 969 → 818 | 207,51 → 196,95 | 33,38 → 31,82 | identiques |
| Yes | ×6 | 3 | 32,13 → 32,75 | 21,31 → 21,11 | 125,70 → 143,60 | 54/3/0 → 54/4/0 | 0 → 0 | 1,60 → 1,30 | 3 003 → 848 | 200,20 → 205,45 | 33,22 → 32,27 | identiques |
| Les Forges | ×3 | 1 | 33,18 → 31,88 | 33,66 → 30,68 | 287,00 → 186,00 | 56/15/1 → 49/14/0 | 0 → 0 | 12,20 → 4,70 | 5 685 → 5 879 | 110,24 → 110,96 | 17,90 → 17,88 | identiques |
| Les Forges | ×3 | 2 | 31,18 → 32,01 | 30,59 → 31,31 | 150,00 → 184,30 | 49/12/0 → 49/13/0 | 0 → 0 | 2,00 → 1,40 | 5 808 → 5 880 | 109,60 → 109,13 | 17,94 → 17,90 | identiques |
| Les Forges | ×6 | 1 | 56,47 → 59,24 | 40,76 → 41,19 | 228,00 → 215,20 | 35/18/0 → 35/15/0 | 0 → 0 | 7,00 → 6,10 | 10 450 → 11 127 | 97,09 → 100,31 | 27,84 → 29,24 | identiques |
| Les Forges | ×6 | 2 | 56,01 → 54,07 | 38,87 → 41,38 | 215,90 → 215,20 | 32/15/0 → 36/18/0 | 0 → 0 | 5,50 → 5,60 | 10 955 → 10 862 | 92,34 → 95,38 | 28,72 → 29,41 | identiques |
| Les Forges | ×6 | 3 | 52,76 → 56,32 | 42,39 → 43,94 | 209,50 → 221,80 | 34/15/0 → 33/16/0 | 0 → 0 | 2,80 → 12,10 | 11 063 → 11 336 | 94,68 → 87,66 | 29,29 → 28,86 | identiques |

L’actif du Worker comprend aussi la petite part de boucle hors des quatre postes nommés. La file et l’attente sont comptées entre les réveils. Les temps sont en ms par macro-tic, sauf le débit confirmé par seconde.

| Colonie | Vitesse | Paire | Simulation | Préparation | Envoi | Observation | Actif | File | Attente | Confirmés/s |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Yes | ×3 | 1 | 19,55 → 20,88 | 6,89 → 7,11 | 0,65 → 0,63 | 0,87 → 0,87 | 29,29 → 30,88 | 0,46 → 0,42 | 25,72 → 24,22 | 18,02 → 17,98 |
| Yes | ×3 | 2 | 19,88 → 20,64 | 7,15 → 7,24 | 0,67 → 0,67 | 0,86 → 0,90 | 29,89 → 30,87 | 0,42 → 0,52 | 25,12 → 24,18 | 17,93 → 17,70 |
| Yes | ×6 | 1 | 19,03 → 19,65 | 7,38 → 7,08 | 0,30 → 0,30 | 0,90 → 0,91 | 28,80 → 29,11 | 0,50 → 0,52 | 1,20 → 0,74 | 32,87 → 33,04 |
| Yes | ×6 | 2 | 19,68 → 20,70 | 6,72 → 6,82 | 0,27 → 0,31 | 0,92 → 0,95 | 28,78 → 30,03 | 0,52 → 0,62 | 0,64 → 1,30 | 33,38 → 31,82 |
| Yes | ×6 | 3 | 19,98 → 19,81 | 6,49 → 6,73 | 0,30 → 0,29 | 0,95 → 0,91 | 28,94 → 28,93 | 0,63 → 0,90 | 0,74 → 1,20 | 33,22 → 32,27 |
| Les Forges | ×3 | 1 | 23,19 → 22,29 | 8,41 → 9,17 | 0,36 → 0,36 | 1,18 → 1,15 | 35,37 → 35,17 | 0,62 → 0,65 | 20,33 → 20,25 | 17,90 → 17,88 |
| Les Forges | ×3 | 2 | 22,22 → 22,32 | 8,32 → 8,02 | 0,34 → 0,35 | 1,12 → 1,13 | 34,19 → 34,03 | 1,42 → 1,54 | 20,04 → 20,36 | 17,94 → 17,90 |
| Les Forges | ×6 | 1 | 24,63 → 24,30 | 6,60 → 6,17 | 0,21 → 0,20 | 1,24 → 1,19 | 34,69 → 33,73 | 1,14 → 0,67 | 0,00 → 0,00 | 27,84 → 29,24 |
| Les Forges | ×6 | 2 | 23,86 → 23,58 | 6,10 → 6,07 | 0,20 → 0,19 | 1,20 → 1,19 | 33,23 → 32,89 | 1,51 → 1,00 | 0,00 → 0,00 | 28,72 → 29,41 |
| Les Forges | ×6 | 3 | 23,38 → 23,68 | 5,97 → 6,14 | 0,20 → 0,20 | 1,18 → 1,20 | 32,50 → 33,09 | 1,03 → 1,71 | 0,00 → 0,00 | 29,29 → 28,86 |

Sur Yes à ×6, l’écart de débit par paire va de −1,56 à +0,17 macro-tic/s et l’écart d’actif de −0,01 à +1,25 ms. Aux Forges, ces écarts vont de −0,44 à +1,41 macro-tic/s et de −0,96 à +0,59 ms. Le débit global varie selon la paire. Le candidat reste au-dessus du budget de 27,8 ms par macro-tic sur les deux colonies à ×6.

### Recherche pondérée isolée dans le Worker Chrome à ×6

Deux paires supplémentaires de 16 s par colonie, avec la correction des piles dans les deux bras. Seules les trois sources de navigation reviennent au témoin dans le bras A. Le chronomètre enveloppe l’avancement de chaque recherche pondérée, appels écourtés compris.

| Colonie | Paire | Recherche ms/macro-tic | Appels/macro-tic | Actif ms/macro-tic | Confirmés/s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Yes | 1 | 1,066 → 1,013 | 6,191 → 6,103 | 27,83 → 26,21 | 33,15 → 34,15 |
| Yes | 2 | 1,042 → 1,061 | 6,449 → 6,220 | 28,78 → 29,45 | 32,20 → 32,05 |
| Les Forges | 1 | 3,974 → 2,772 | 8,296 → 8,220 | 34,35 → 34,30 | 28,67 → 27,47 |
| Les Forges | 2 | 3,045 → 2,859 | 8,312 → 8,275 | 33,17 → 33,96 | 28,84 → 27,66 |

Aux Forges, le poste mesuré baisse dans les deux paires, avec un nombre de recherches proche. Le débit confirmé recule dans les deux paires instrumentées et reste variable dans la qualification ordinaire. Sur Yes, la variation de la recherche va de −0,053 à +0,019 ms par macro-tic dans Chrome. Le gain isolé du banc ne se traduit pas par un gain global établi sur cette colonie.

Les relevés bruts sont dans `tmp/perf-20261202/perf34/`. La série ordinaire porte le préfixe `client34-` et le chronométrage isolé `path34-`. La trace de la collection en lecture est conservée dans `pile-explicit34-x1-yes-a1-gc.json.gz`, et la reproduction sous pression dans `pile-pressure34-x1-yes-a1-gc.json.gz`.

## `codex-perf33` · Rythme du Worker à ×6

Témoin `a3cacd751`. Deux fenêtres Chrome WebGPU de 16 s par colonie, après 5 s d’échauffement et un rechargement par fenêtre, sons et musique coupés. Les temps sont exprimés en ms par macro-tic. La préparation comprend la capture et l’encodage des publications. L’envoi mesure le coût synchrone de `postMessage`. La file et l’attente sont mesurées entre les réveils du Worker. Le plafond est exprimé en ms de retard retranché par seconde réelle.

| Colonie | Simulation | Préparation | Envoi | Observation | Autre actif | Actif total | File | Attente | Plafond | Produits/s | Confirmés/s | Affichage ms/s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Yes 1 | 21,43 | 8,56 | 0,34 | 0,97 | 1,30 | 32,58 | 0,50 | 0,14 | 163,93 | 30,08 | 30,08 | 193,39 |
| Yes 2 | 21,24 | 8,38 | 0,32 | 0,93 | 1,28 | 32,12 | 0,51 | 0,32 | 159,83 | 30,34 | 30,39 | 189,27 |
| Les Forges 1 | 23,75 | 6,53 | 0,23 | 1,18 | 1,92 | 33,59 | 2,73 | 0,00 | 231,70 | 27,52 | 27,10 | 94,10 |
| Les Forges 2 | 23,43 | 6,26 | 0,21 | 1,22 | 1,87 | 32,97 | 1,85 | 0,00 | 205,56 | 28,70 | 28,66 | 93,03 |

Le Worker dépasse à lui seul le budget de 27,78 ms. Aucun acquittement graphique ne conditionne la réservation ou la consommation des crédits de simulation. Les débits d’envoi suivent les débits de production à moins de 0,05 macro-tic/s, et la réception suit à 0,31 près. Les écarts aux extrémités de fenêtre comprennent les publications en vol. Aux Forges, la file du Worker ajoute 1,85 à 2,73 ms par macro-tic. Le plafond de rattrapage de 250 ms retranche le retard accumulé. Appliquer le taux de retard retranché à la cible de 36 donne 30,10–30,25 macro-tics/s sur Yes et 27,66–28,60 aux Forges, près des cadences effectivement observées.

Dans la préparation, la capture du snapshot et celle de sa section coûtent respectivement 2,55–2,64 et 1,79–1,81 ms par macro-tic sur Yes, puis 1,37–1,53 et 0,38–0,43 ms aux Forges. L’encodage binaire des phases d’acteurs coûte environ 0,41 ms sur Yes et 1,18–1,19 ms aux Forges. Les autres traitements actifs comprennent la collecte audio, 0,30 et 0,54–0,56 ms, et celle des mouvements, 0,40–0,42 et 0,80–0,81 ms.

Le profil du Worker empaqueté sous Node sert à classer les fonctions. Sur 22 s après échauffement, faune, planification et recherches pondérées cumulent respectivement 3 365, 1 962 et 975 ms inclusifs sur Yes, puis 2 417, 1 997 et 1 596 ms aux Forges. Les recherches sont aussi comptées dans les deux premiers postes. Sur Yes, la réconciliation des réparations cumule 614 ms, les quotas d’abattage 409 ms et la comparaison des sections auxiliaires 699 ms au sein de leur capture. Aux Forges, le relevé des dépendances des acteurs cumule 783 ms et l’encodage des phases 742 ms.

Le banc de simulation seule joue 45 macro-tics d’échauffement et 150 macro-tics mesurés. Les variantes sont cumulatives et l’ordre des bras s’inverse au deuxième passage. Toutes les empreintes des sauvegardes sont identiques par colonie.

| Colonie | Passage | Témoin | File de navigation | + Réparations | + Quotas d’abattage |
| --- | ---: | ---: | ---: | ---: | ---: |
| Yes | 1 | 20,175 | 18,096 | 17,910 | 19,250 |
| Yes | 2 | 21,067 | 17,669 | 19,156 | 18,823 |
| Les Forges | 1 | 27,257 | 27,833 | 28,154 | 27,829 |
| Les Forges | 2 | 29,721 | 29,674 | 30,181 | 29,025 |

La file conserve sa position circulaire et ne recherche un autre seau que lorsque le seau courant se vide. L’ordre des priorités et des ex æquo est conservé. Le banc isole un écart favorable à la file sur Yes. La variante de réparations regroupait les recherches de démontages. Celle des quotas calculait les cibles au premier besoin dans la passe. Les deux variantes et l’essai de comparaison des scalaires dans les tableaux sont écartés. Le candidat cumulé de cette première série Chrome perd 0,05 à 2,30 macro-tics/s sur Yes et varie de −0,99 à +0,07 aux Forges à ×6. Les relevés `client33-x{1,3,6}-*` conservent aussi les fenêtres de ce premier essai.

Le candidat retenu pour la seconde série garde la file de navigation et rattache la capture des réserves au sol à la révision de leurs lignes. Les commandes qui ajoutent, retirent ou éditent une ligne signalent leur écriture. Les retraits qui remplacent le tableau donnent une autre identité. Le Worker doit détenir la source exacte du paquet et la même révision que lors de la capture précédente. À la première observation de chaque révision, le producteur compare toujours les valeurs et leur ordre. Le contrôle exhaustif compare aussi les valeurs quand il vérifie un emprunt. La réception conserve ses validations ordinaires.

Le typage et les 137 tests ciblés du candidat final passent, dont les tests de navigation, de réserves, de sections résidentes et les deux assertions de `fine-overfull-join297`. Le nouveau test exerce les écritures de politique, de désignation et de cellule, et vérifie que le contrôle exhaustif refuse une écriture hors journal. Le rejeu mixte à horloge virtuelle demande 300 macro-tics par colonie et exécute aussi ses gestes scriptés. Les contrôles d’adoption, d’apparence naturelle, de terrain, de ressources, de piles et de porteurs sont actifs.

| Colonie | Macro-tics rejoués | Messages égaux | Paquets bruts égaux | Événements audio égaux | SHA-256 de la sauvegarde, préfixe |
| --- | ---: | ---: | ---: | ---: | --- |
| Yes | 310 | 1 221 | 1 209 | 330 | `b65932a07c544795` |
| Les Forges | 316 | 1 482 | 1 256 | 1 934 | `41237734a3506e08` |

Chaque monde confirmé concorde. Les en-têtes graphiques, les colonnes binaires et les empreintes des sauvegardes finales concordent aussi.

### Qualification Chrome WebGPU

Un seul client en 1 440 × 1 000, avec les sons et la musique coupés et la sauvegarde rechargée avant chaque bras. Les paires suivent l’ordre A/B puis B/A, avec une troisième paire A/B à ×6. Après 5 s d’échauffement, les fenêtres durent 50 s à ×1, 20 s à ×3 et 16 s à ×6. Le profileur CPU est désactivé. Les sondes horodatent les publications et les images. Les maxima et seuils sont calculés à partir des intervalles RAF bruts. Le débit suit la dernière borne confirmée par la scène.

Sur Yes à ×1, le témoin passe 11,14 et 11,28 ms à comparer les réserves par publication d’état. Le candidat emprunte la capture dans 156 sur 156 puis 158 sur 158 publications. La comparaison devient trop courte pour la résolution de la sonde. Le Worker actif baisse de 45,83 à 43,28 ms puis de 45,36 à 43,70 ms par macro-tic. Les applications complètes passent de 105 à 134 puis de 100 à 135 en 50 s. La cadence adaptative existante espace les publications calmes selon leur coût lissé. Le temps d’affichage par seconde monte dans les deux paires.

Les deux bras de la seconde paire à ×1 ont un intervalle RAF supérieur à 250 ms. Côté témoin, les 269,0 ms recouvrent une tâche de 245 ms suivie d’une application de 14,1 ms. Côté candidat, les 348,1 ms recouvrent une application de 333,5 ms, dont 243,5 ms dans la lecture des lignes de piles. La sonde situe le poste de la pointe sans échantillonner la pile JavaScript ni le ramasse-miettes.

Résultats du témoin A vers le candidat B. Les colonnes d’adoption et d’application regroupent ancrages et sections, pondérés par leur nombre. L’affichage en ms/s additionne leurs deux temps. Les excès d’historique comptent les passages par la branche de rattrapage de `MotionTimeline.adopt`. Les empreintes de pixels portent sur la zone de jeu à l’ouverture.

| Colonie | Vitesse | Paire | Adoption ms/pub. | Application ms/pub. | RAF max. ms | RAF > 50/100/250 ms | Confirmés/s | Affichage ms/s | Excès d’historique | Pixels d’ouverture |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Yes | ×1 | 1 | 17,23 → 16,13 | 14,56 → 13,27 | 119,40 → 113,40 | 16/4/0 → 11/3/0 | 6,01 → 6,00 | 81,34 → 91,99 | 50 → 38 | identiques |
| Yes | ×1 | 2 | 16,67 → 15,55 | 14,58 → 15,34 | 269,00 → 348,10 | 18/4/1 → 14/4/1 | 6,01 → 6,01 | 76,57 → 96,99 | 53 → 33 | identiques |
| Yes | ×3 | 1 | 20,94 → 20,50 | 19,23 → 18,76 | 96,00 → 114,00 | 16/0/0 → 11/1/0 | 18,13 → 17,96 | 126,47 → 123,47 | 29 → 21 | identiques |
| Yes | ×3 | 2 | 20,88 → 20,28 | 19,29 → 18,77 | 101,00 → 142,80 | 11/1/0 → 16/3/0 | 18,04 → 17,98 | 123,50 → 120,95 | 32 → 27 | identiques |
| Yes | ×6 | 1 | 32,74 → 30,83 | 21,58 → 22,91 | 293,60 → 120,00 | 55/4/1 → 46/2/0 | 32,34 → 33,99 | 195,41 → 204,76 | 31 → 30 | identiques |
| Yes | ×6 | 2 | 31,41 → 32,14 | 21,13 → 22,51 | 132,00 → 138,00 | 40/5/0 → 54/3/0 | 33,22 → 32,91 | 194,88 → 201,21 | 28 → 28 | identiques |
| Yes | ×6 | 3 | 32,63 → 30,91 | 22,31 → 22,31 | 131,90 → 143,50 | 39/2/0 → 49/5/0 | 33,29 → 34,10 | 200,40 → 198,02 | 30 → 29 | identiques |
| Les Forges | ×1 | 1 | 20,80 → 20,93 | 23,53 → 23,54 | 114,00 → 126,80 | 35/5/0 → 39/6/0 | 6,00 → 5,99 | 100,15 → 105,77 | 39 → 51 | identiques |
| Les Forges | ×1 | 2 | 22,89 → 21,33 | 26,31 → 24,62 | 130,50 → 136,50 | 63/13/0 → 47/4/0 | 5,99 → 6,00 | 107,24 → 106,58 | 50 → 39 | identiques |
| Les Forges | ×3 | 1 | 38,62 → 34,89 | 37,11 → 34,98 | 191,90 → 179,50 | 61/15/0 → 54/13/0 | 17,93 → 17,74 | 117,26 → 113,41 | 43 → 38 | identiques |
| Les Forges | ×3 | 2 | 33,25 → 33,84 | 34,66 → 34,68 | 174,00 → 168,00 | 56/16/0 → 55/16/0 | 17,96 → 17,67 | 111,93 → 109,59 | 41 → 38 | identiques |
| Les Forges | ×6 | 1 | 57,78 → 55,83 | 42,98 → 43,34 | 228,00 → 221,60 | 32/17/0 → 32/18/0 | 28,34 → 28,48 | 94,35 → 92,90 | 19 → 20 | identiques |
| Les Forges | ×6 | 2 | 56,10 → 52,59 | 43,01 → 44,21 | 220,90 → 233,50 | 33/18/0 → 32/17/0 | 29,03 → 28,17 | 92,84 → 90,69 | 21 → 21 | identiques |
| Les Forges | ×6 | 3 | 53,94 → 57,26 | 39,49 → 43,75 | 238,90 → 215,90 | 34/20/0 → 35/17/0 | 27,97 → 28,48 | 93,32 → 94,63 | 19 → 17 | identiques |

### Décomposition du Worker à ×6

Temps en ms par macro-tic, sauf les colonnes de débit et le retard retranché par le plafond. Les relevés du Worker et de la scène passent par deux appels distincts et les bords de leurs fenêtres peuvent différer.

| Colonie | Paire | Simulation | Préparation | Envoi | Dépendances | Autre actif | Actif total | File | Attente | Plafond ms/s | Produits/s | Envoyés/s | Confirmés/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Yes | 1 | 19,00 → 18,12 | 7,80 → 6,40 | 0,29 → 0,29 | 0,87 → 0,85 | 1,19 → 1,12 | 29,14 → 26,77 | 1,04 → 1,07 | 0,79 → 1,70 | 112,28 → 49,51 | 32,27 → 33,82 | 32,28 → 33,82 | 32,34 → 33,99 |
| Yes | 2 | 19,09 → 18,68 | 7,66 → 7,11 | 0,27 → 0,29 | 0,89 → 0,89 | 1,18 → 1,15 | 29,07 → 28,11 | 0,90 → 0,53 | 0,71 → 1,53 | 96,16 → 80,53 | 32,57 → 33,12 | 32,57 → 33,08 | 33,22 → 32,91 |
| Yes | 3 | 19,68 → 18,90 | 7,67 → 6,28 | 0,29 → 0,27 | 0,91 → 0,90 | 1,20 → 1,15 | 29,73 → 27,50 | 0,50 → 0,98 | 0,55 → 1,00 | 94,25 → 53,97 | 32,48 → 33,90 | 32,48 → 33,91 | 33,29 → 34,10 |
| Les Forges | 1 | 23,83 → 23,78 | 6,36 → 6,36 | 0,22 → 0,21 | 1,17 → 1,22 | 1,95 → 1,89 | 33,51 → 33,44 | 1,82 → 1,59 | 0,00 → 0,00 | 212,65 → 208,26 | 28,29 → 28,53 | 28,29 → 28,54 | 28,34 → 28,48 |
| Les Forges | 2 | 23,50 → 23,92 | 6,16 → 6,50 | 0,21 → 0,24 | 1,18 → 1,20 | 1,87 → 1,94 | 32,89 → 33,78 | 1,61 → 1,85 | 0,00 → 0,00 | 192,87 → 211,23 | 28,97 → 28,05 | 29,04 → 28,06 | 29,03 → 28,17 |
| Les Forges | 3 | 24,09 → 23,84 | 6,49 → 6,17 | 0,22 → 0,22 | 1,20 → 1,20 | 1,94 → 1,88 | 33,92 → 33,29 | 1,71 → 1,77 | 0,00 → 0,00 | 213,03 → 206,74 | 28,05 → 28,51 | 28,03 → 28,52 | 27,97 → 28,48 |

La comparaison des réserves est mesurée séparément. `0,00` indique une durée sous la résolution de la sonde.

| Colonie | Paire | ms par publication d’état | ms par macro-tic | Captures réutilisées côté candidat |
| --- | --- | --- | --- | --- |
| Yes | 1 | 12,04 → 0,00 | 1,34 → 0,00 | 62/62 |
| Yes | 2 | 11,36 → 0,00 | 1,28 → 0,00 | 60/60 |
| Yes | 3 | 11,64 → 0,00 | 1,26 → 0,00 | 60/60 |
| Les Forges | 1 | 2,13 → 0,00 | 0,07 → 0,00 | 15/15 |
| Les Forges | 2 | 1,97 → 0,00 | 0,06 → 0,00 | 16/16 |
| Les Forges | 3 | 1,91 → 0,00 | 0,07 → 0,00 | 15/15 |

Sur Yes, le Worker actif baisse de 0,96–2,37 ms par macro-tic dans les trois paires. Le gain de préparation est de 0,55–1,40 ms. Le débit produit augmente dans les trois paires. Le débit confirmé passe de 32,34–33,29 à 32,91–34,10 macro-tics/s, avec des écarts appariés de −0,31 à +1,64. Le total d’affichage à ×6 varie de −2,38 à +9,35 ms/s selon la paire.

Aux Forges, la comparaison des réserves retire 0,06–0,07 ms par macro-tic. Le temps actif total varie de −0,63 à +0,89 ms par macro-tic selon la paire. Le débit confirmé passe de 27,97–29,03 à 28,17–28,48 macro-tics/s, avec des écarts appariés de −0,86 à +0,51. Les mesures ne dégagent pas de gain de débit reproductible aux Forges. Leur simulation coûte encore 23,78–23,92 ms et la préparation 6,17–6,50 ms par macro-tic avec le candidat. Le budget de 27,78 ms reste dépassé.

Relevés bruts sous `tmp/perf-20261202/perf33/`. `base33-x6-*` pour le diagnostic avant modification, `worker33-*` pour le classement CPU, `bench33-*` pour le banc déterministe, `journal33-x*-*` pour les quatorze paires finales et `strict33-*` pour le rejeu.

## `codex-perf32` · Application graphique des sections résidentes

Témoin `b1876f115`. Profils CPU du fil principal sur 16 s après échauffement, client normal Chrome WebGPU à ×6, un chargement par fenêtre, sons et musique coupés. Temps instrumentés en ms par application. Les postes inclusifs se recouvrent, notamment les lots de végétation dans les ressources et la préparation dans le contexte de surface.

| Application | Yes, section | Yes, ancrage | Les Forges, section | Les Forges, ancrage |
| --- | ---: | ---: | ---: | ---: |
| Nombre | 38 | 20 | 12 | 6 |
| Total | 36,22 | 32,83 | 41,63 | 34,58 |
| Ressources végétales | 13,74 | 12,58 | 5,85 | 3,87 |
| Dont lots de ressources | 12,42 | 10,85 | 4,24 | — |
| Pions humains | 2,94 | 2,79 | 4,45 | 3,88 |
| Faune | 3,07 | 3,83 | 2,45 | 1,85 |
| Piles | 2,34 | 2,29 | 3,95 | 3,55 |
| Réconciliation statique | 1,88 | 1,56 | 2,97 | 2,38 |
| Contexte de surface | 0,45 | 0,32 | 2,94 | 2,20 |

Sur Yes, les échantillons des lots de ressources cumulent 192 ms dans le redimensionnement et 182 ms dans la copie des positions de repos des arbres. Dans une seconde fenêtre, les 31 refus observés du redimensionnement ciblé proviennent tous du contrôle global des zones hydroponiques et des structures. Ces refus couvrent 355 écritures candidates réparties dans 90 demandes de lots. Cette autre fenêtre donne 23,26 ms par section et 24,43 ms par ancrage. La hausse de 43 à 67 ms du relevé perf31 varie donc largement selon la fenêtre.

L’adoption moyenne est de 31,23 ms sur Yes et 49,32 ms aux Forges. La reconstruction et les validations du World en représentent 12,55 et 17,54 ms. Les auxiliaires en représentent 9,80 et 25,94 ms, dont la préparation des ressources 3,33 et 12,12 ms. Sur Yes, la capture du prochain prédécesseur prend 6,80 ms par ancrage et 6,14 ms par section. Les profils bruts et la sonde de refus se trouvent sous `tmp/perf-20261202/perf32/`.

Le redimensionnement ciblé vérifie l’ordre et les cellules des zones liées aux bassins, ainsi que l’absence d’édition du bassin dans le journal des structures. Une preuve absente ou une écriture sur un bassin garde le chemin complet. Les arbres redimensionnés gardent un repos par plage et le compilateur de lots ne relit les indices que des sources qui en ont changé. Dans la première paire de mise au point, 0 puis 46 lots de végétation passent directement par leurs plages sur Yes. Les ressources d’une section prennent 4,69 puis 3,10 ms.

Les horloges de pourrissement restent dans le journal complet. Le journal de base des piles transporte leurs changements de géométrie et d’appartenance. Les cadavres sont encore relus pour leur état visuel, et les ressources au sol ne changent de répertoire de support que si elles changent de case. Dans la première paire aux Forges, les piles passent de 3,97 à 2,27 ms par section et de 4,93 à 1,92 ms par ancrage.

Le prochain prédécesseur conserve les copies privées et gelées dont il possède déjà la preuve. Les validateurs de transport réutilisent les résultats d’une section détachée pour la même identité, le même schéma, le même rôle et les mêmes prototypes. Les validations des liens entre sections et les validations de sauvegarde continuent à lire le World courant.

### Qualification dans le client

Même session Chrome WebGPU à 1 440 × 1 000, un seul client ouvert, sauvegarde rechargée avant chaque bras. Les paires suivent l’ordre A/B puis B/A, avec une troisième paire A/B à ×6. Après 5 s d’échauffement, les fenêtres durent 50 s à ×1, 20 s à ×3 et 16 s à ×6. Les comptages d’images utilisent les intervalles RAF. Le débit suit la dernière borne confirmée par la scène. La sonde de mesure compte chaque passage dans la branche d’excès d’historique de `MotionTimeline.adopt`.

| Colonie, vitesse, paire | Adoption par publication (ms) | Application par publication (ms) | RAF > 50 ms | RAF > 100 ms | Macro-tics confirmés/s | Excès d’historique | Fil d’affichage (ms/s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Yes ×1, 1 | 15,05 → 15,46 | 14,56 → 16,40 | 10 → 17 | 1 → 2 | 6,01 → 6,00 | 42 → 44 | 79,95 → 85,38 |
| Yes ×1, 2 | 18,87 → 17,08 | 16,79 → 18,62 | 16 → 19 | 4 → 6 | 6,00 → 6,00 | 61 → 50 | 84,06 → 92,42 |
| Yes ×3, 1 | 21,23 → 21,05 | 18,64 → 17,63 | 10 → 15 | 2 → 3 | 17,99 → 17,94 | 26 → 26 | 127,53 → 125,54 |
| Yes ×3, 2 | 20,78 → 20,99 | 18,50 → 17,77 | 11 → 10 | 2 → 0 | 18,04 → 18,06 | 26 → 28 | 121,83 → 120,03 |
| Yes ×6, 1 | 33,34 → 33,22 | 23,99 → 21,43 | 58 → 48 | 5 → 2 | 31,61 → 31,54 | 28 → 27 | 200,57 → 188,69 |
| Yes ×6, 2 | 31,45 → 32,11 | 23,68 → 21,26 | 45 → 49 | 5 → 2 | 32,35 → 32,22 | 30 → 25 | 197,35 → 191,26 |
| Yes ×6, 3 | 32,33 → 31,72 | 23,58 → 22,02 | 50 → 44 | 4 → 4 | 32,49 → 31,55 | 28 → 28 | 202,21 → 187,99 |
| Les Forges ×1, 1 | 23,53 → 23,81 | 27,92 → 27,55 | 64 → 54 | 12 → 15 | 6,00 → 6,00 | 57 → 59 | 113,18 → 106,36 |
| Les Forges ×1, 2 | 23,15 → 23,32 | 27,67 → 27,36 | 58 → 47 | 9 → 11 | 6,00 → 5,99 | 63 → 56 | 107,70 → 105,26 |
| Les Forges ×3, 1 | 34,19 → 33,19 | 36,18 → 35,60 | 61 → 56 | 15 → 15 | 17,81 → 17,99 | 40 → 39 | 119,48 → 116,86 |
| Les Forges ×3, 2 | 34,19 → 32,81 | 36,51 → 34,68 | 56 → 53 | 17 → 14 | 17,95 → 18,02 | 42 → 40 | 120,06 → 114,65 |
| Les Forges ×6, 1 | 55,55 → 53,76 | 44,50 → 42,53 | 33 → 32 | 17 → 15 | 28,96 → 28,34 | 20 → 20 | 90,90 → 93,51 |
| Les Forges ×6, 2 | 57,30 → 53,41 | 44,71 → 42,45 | 31 → 30 | 20 → 18 | 28,72 → 28,83 | 22 → 19 | 89,16 → 89,75 |
| Les Forges ×6, 3 | 54,94 → 53,91 | 46,80 → 43,93 | 37 → 34 | 18 → 16 | 28,47 → 28,47 | 24 → 20 | 101,61 → 97,72 |

Sur Yes à ×6, les ressources d’une section passent de 4,41–4,61 à 3,25–3,65 ms. Le chemin ciblé traite 47–53 lots par fenêtre au lieu de zéro. Les piles sont relues à hauteur de 88–93 lignes par section au témoin et 27–28 avec le candidat. La capture des sections passe de 7,34/6,58/6,54 à 6,77/6,15/6,49 ms. Celle des ancrages passe de 6,59/6,66/7,27 à 7,63/7,57/7,24 ms. Les moyennes globales de capture ne montrent pas de gain dans les paires.

Aux Forges à ×6, les piles passent de 3,78–4,59 à 1,87–2,20 ms par section, et de 416–421 à 51–52 lignes visitées. Les ressources d’une section occupent 5,95–7,50 ms au témoin et 6,72–7,48 ms au candidat. Le contexte de surface passe de 3,21–4,09 à 2,58–3,93 ms et la réconciliation de 2,48–3,45 à 2,97–3,46 ms. La reconstruction et les validations du World par publication donnent 19,02/19,64/19,19 puis 19,00/18,08/19,39 ms. La baisse de l’adoption totale se retrouve dans les trois paires, sans baisse reproductible du seul bloc de validation. Deux fenêtres candidates appliquent une publication de plus. Le temps par seconde du fil d’affichage varie dans les deux sens.

À ×6, l’application baisse de 1,6 à 2,6 ms par publication sur Yes et de 2,0 à 2,9 ms aux Forges. Le débit confirmé reste sous 36 macro-tics/s. Sur Yes, il est légèrement inférieur dans les trois paires, avec une baisse de 0,07 à 0,94 macro-tic/s. Aux Forges, l’écart va de −0,63 à +0,11. Les captures d’ouverture concordent dans les 14 paires. Chaque fenêtre utilise WebGPU et aucune perte de périphérique n’est signalée.

À ×1 sur Yes, les deux fenêtres candidates de qualification ont un maximum RAF de 539,6 et 593,5 ms. L’instrumentation place les plus gros retards dans la mise à jour des pions puis dans les lots de piles. Dans la seconde fenêtre, la lecture des lignes de piles prend 21,6 ms en tout sur 22 sections, à l’intérieur des 524 ms mesurées pour la mise à jour complète des piles. Deux nouvelles paires avec le profileur CPU donnent des écarts de sens opposé pour les images au-delà de 100 ms. Après exclusion du démarrage du profileur, les comptages au-delà de 50/100 ms donnent 25/1 → 21/2 et 31/9 → 20/1. Dans la première fenêtre candidate tracée, 91 des 94 échantillons d’une mise à jour des pions de 148 ms sont dans le ramasse-miettes V8. Le pic initial des lots de piles à plus de 500 ms ne se reproduit pas. Les fenêtres profilées servent au diagnostic et les chiffres du tableau viennent des fenêtres de qualification.

### Rejeu strict

| Colonie | Macro-tics | Messages | Paquets comparés au niveau binaire | Worlds confirmés | Événements audio | SHA-256 de la sauvegarde, préfixe |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Yes | 310 | 1 221 | 1 209 | 100 | 330 | `b65932a07c544795` |
| Les Forges | 316 | 1 482 | 1 256 | 88 | 1 934 | `41237734a3506e08` |

Les deux bras donnent les mêmes graphes de messages et de Worlds confirmés, les mêmes suites audio et les mêmes octets de sauvegarde. Les empreintes des paquets binaires concordent et aucun en-tête graphique ne diffère. L’horloge de présentation et ses assertions restent inchangées.

Typage vert et 221 tests ciblés dans 28 fichiers. Les tests comparent notamment les plages, indices, positions, normales et bornes de végétation, le repos d’un arbre redimensionné, les niveaux graphiques des piles et les transactions de surface. Les traces restent sous `tmp/perf-20261202/perf32/`. Les builds de qualification et la conversion locale de Yes ont été retirés. L’empreinte du RWS d’origine est inchangée et C: dispose de 12,99 Gio libres au dernier contrôle.

### Contre-épreuve non profilée sur Yes à ×1

Le témoin A est `b1876f115` et le candidat B contient les trois commits de code de perf32. Chaque fenêtre dure 50 s après 5 s d’échauffement. Le client Chrome WebGPU recharge Yes avant chaque bras, avec les sons et la musique coupés. La série `client32` est la qualification initiale et `recheck32` la reprise. Dans chaque série, l’ordre est A/B puis B/A. Les maxima et les seuils utilisent les intervalles RAF bruts.

| Série et paire | Bras | Application, ms par publication | Maximum RAF, ms | RAF > 50 ms | RAF > 100 ms | RAF > 250 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Initiale 1 | A | 14,56 | 227,9 | 10 | 1 | 0 |
| Initiale 1 | B | 16,40 | 539,6 | 17 | 2 | 1 |
| Initiale 2 | B | 18,62 | 593,5 | 19 | 6 | 1 |
| Initiale 2 | A | 16,79 | 114,0 | 16 | 4 | 0 |
| Reprise 1 | A | 13,36 | 126,1 | 13 | 2 | 0 |
| Reprise 1 | B | 12,48 | 90,0 | 12 | 0 | 0 |
| Reprise 2 | B | 14,03 | 119,0 | 13 | 3 | 0 |
| Reprise 2 | A | 14,51 | 125,0 | 15 | 5 | 0 |

La hausse de l’application et les pics au-delà de 500 ms de la qualification initiale ne se reproduisent pas. L’application baisse de 0,88 et 0,48 ms dans les deux nouvelles paires, et aucun bras ne dépasse 250 ms. Les quatre fenêtres mesurent chacune 50,02 s sans profileur CPU. Les pixels d’ouverture concordent dans chaque paire. Les sources de production sont celles de la qualification stricte ci-dessus. Les relevés sont dans `tmp/perf-20261202/perf32/recheck32-x1-yes-*.json`.

## `codex-perf31` · Reprise du minage et adoption des publications

Témoin main `113173abc`, schéma 476. Le fichier `MotionTimeline.ts` est identique au témoin du lot 30, dont le minage échoue après les applications de 62 et 25 ms. Au tic 2 157, la branche d'excès d'historique ramène le curseur de 2 157,063 à 2 161,204 dès la réception. Dans la première reprise sur main, une seule injection de 25 ms atteint l'application visée et le minage passe. La sonde a ensuite été calée sur les tics des Worlds appliqués pour déclencher les deux retards.

Le prototype lit le segment à la cadence nominale sur les RAF. Avec les deux injections, le minage passe les assertions dans Chrome et soumet 10 620 images. Le curseur est à 2 157,235 quand la borne 2 162,3 arrive. Il traverse 2 161,004, le point de recalage de l'ancienne branche, en 79,5 ms de temps mural. La borne confirmée a entre-temps avancé à 2 165,2. Le délai alloué au rattrapage reste de 250 ms. Sur la première exécution sans blocage ajouté, un passage de ×3 à ×6 manque toutefois le seuil de 100 ms pour sa première image soumise (154,2 ms). L'abattage lancé séparément passe avec 7 938 soumissions. Traces `tmp/test-runs/perf31-{base-stress,candidate-stress,candidate-normal,candidate-felling}/artifacts/harvest-sync-verification.json`.

Deux assertions existantes de `tests/fine-overfull-join297.test.ts` imposent une position immédiatement après `adopt`, avant tout RAF. L'une exige au plus la réserve plus 100 ms après une réception groupée, l'autre la réserve exacte de 36 ms. Elles échouent sur un curseur continu. Les 32 autres tests d'horloge de la sélection passent. Le plafond de 250 ms et les assertions restent intacts. Le candidat d'horloge reste dans `tmp/perf-20261202/perf31/clock-candidate.patch`, hors des commits de production. À ×6, l'assertion de continuité du minage limite la lecture à 36 tics locaux/s. Une lecture à cette cadence peut parcourir l'historique déjà livré en 250 ms mais ne peut pas retrouver une réserve de 36 ms si la borne continue elle aussi d'avancer à 36 tics locaux/s.

### Profil Chrome WebGPU à ×6

Après 5 s d'échauffement, le profil CPU du fil principal et les chronomètres couvrent 16 s par colonie, d'abord Les Forges et ensuite Yes. Le coût d'encodage du Worker est suivi séparément. Les postes du tableau sont des millisecondes par publication d'état. La préparation auxiliaire inclut son sous-poste ressources. La reconstruction du World inclut les validations et exclut le propriétaire de la scène d'acteurs et la préparation naturelle. La capture native et le premier accès au clone précèdent `adopt`. Avec l'échantillonnage et les chronomètres activés, les niveaux absolus sont propres à ce profil.

| Poste | Les Forges | Yes |
| --- | ---: | ---: |
| Publications d'état adoptées | 17 | 63 |
| Premier accès au clone natif | 5,98 | 5,10 |
| Enregistrement des objets natifs | 5,92 | 2,88 |
| Capture pour remise différée | 2,49 | 0,35 |
| Adoption totale | 64,14 | 40,79 |
| Préparation auxiliaire | 38,56 | 13,87 |
| dont ressources | 20,83 | 6,06 |
| Journal des sections | 4,54 | 18,73 |
| Reconstruction et validations World | 19,19 | 15,48 |
| Propriétaire de la scène d'acteurs | 0,80 | 0,33 |
| Préparation naturelle | 1,47 | 0,90 |
| Application graphique d'un ancrage | 49,98 | 43,30 |
| Application graphique d'une section | 50,26 | 67,00 |

Aux Forges, le profil CPU ramène la préparation des ressources aux écritures des colonnes de plantes, à la copie du tableau de références et aux recherches d'ordinaux. Le scellement des acteurs et les gardes de transport des ordres et de la construction sont les autres fonctions d'adoption les plus échantillonnées. L'application d'une section passe environ 7,17 ms dans les ressources, 4,87 ms dans les piles, 3,53 ms dans la réconciliation géométrique et 3,05 ms dans le contexte de surface. Sur Yes, le compactage des indices des ressources représente à lui seul 828 ms échantillonnées sur 16 s. Profils et compteurs `tmp/perf-20261202/perf31/profile-main-x6-*`.

Le lecteur résout la position des ressources pendant l'admission des lignes modifiées. Les mêmes positions pilotent ensuite l'écriture et le journal. Pour les retraits, la position finale est décalée du nombre de retraits qui la précèdent. Les nouvelles lignes restent ajoutées dans l'ordre reçu. Les tableaux denses déjà admis utilisent la copie de références par l'itérateur natif quand les méthodes natives sont intactes. L'assemblage conserve les positions et l'ordre du tableau complet.

La capture différée du canal natif détache et gèle déjà les champs du journal de section. Le lecteur peut reprendre ces valeurs pour le même prédécesseur après les contrôles de forme, de profondeur et de nombre de nœuds. Les entrées ordinaires conservent leur copie. Le rejeu adopte les sections par la capture différée en plus de sa reconstruction canonique indépendante.

Les indices graphiques conservent leur préfixe lorsque la visibilité des sources correspond à celle du tampon courant. Le reste est écrit par plages contiguës, dans l'ordre original des triangles. Un masque qui raccourcit seulement la plage de dessin conserve la version du tampon. Les tests comparent les triangles actifs après retrait et restauration de leurs ressources.

### Paires Chrome WebGPU

Les Forges précèdent Yes. Chaque bras recharge la même sauvegarde, avec une seule partie, le son et la musique coupés. La première série alterne A/B puis B/A. Une troisième paire à ×6 par colonie reprend A/B et mesure aussi le compactage des indices. Les fenêtres durent 50 s à ×1, 20 s à ×3 et 16 s à ×6 après 5 s d'échauffement. Le débit est celui de la dernière borne confirmée par le lecteur de présentation au début et à la fin de chaque fenêtre. L'adoption, l'application, les ressources et le journal sont en ms par publication d'état. Le temps Main par seconde additionne l'adoption et l'application de ces publications. Les seuils de 50 et 100 ms portent sur les intervalles RAF. Les pixels à l'ouverture coïncident dans les 14 paires. Sources `tmp/perf-20261202/perf31/client31-x*` et `client31-recheck-x*`.

| Colonie, vitesse et paire | Adoption | Application | RAF > 50 ms | RAF > 100 ms | Macro-tics/s confirmés | Main, ms/s | Lecteur des ressources | Journal des sections |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Les Forges ×1, 1 | 25,99 → 23,74 | 28,27 → 27,41 | 73 → 59 | 9 → 10 | 6,00 → 6,00 | 118,22 → 113,53 | 3,65 → 1,96 | 0,00 → 0,00 |
| Les Forges ×1, 2 | 25,00 → 23,15 | 27,25 → 27,44 | 65 → 57 | 12 → 9 | 6,01 → 6,01 | 121,66 → 114,86 | 3,63 → 1,91 | 0,00 → 0,00 |
| Les Forges ×3, 1 | 36,14 → 34,97 | 37,24 → 37,68 | 63 → 55 | 17 → 16 | 17,72 → 17,74 | 120,96 → 116,19 | 8,31 → 6,50 | 0,00 → 0,00 |
| Les Forges ×3, 2 | 37,68 → 34,93 | 38,99 → 38,17 | 59 → 63 | 17 → 19 | 17,69 → 17,91 | 122,50 → 125,74 | 9,38 → 6,91 | 0,00 → 0,00 |
| Les Forges ×6, 1 | 59,61 → 54,78 | 45,97 → 44,12 | 32 → 36 | 20 → 18 | 27,10 → 28,49 | 98,88 → 92,68 | 18,68 → 15,03 | 4,79 → 2,77 |
| Les Forges ×6, 2 | 58,29 → 54,11 | 45,96 → 43,61 | 36 → 36 | 19 → 16 | 28,79 → 27,92 | 97,67 → 97,67 | 19,39 → 15,10 | 4,50 → 2,69 |
| Les Forges ×6, 3 | 57,97 → 54,69 | 45,56 → 43,14 | 36 → 32 | 18 → 20 | 28,27 → 27,86 | 102,49 → 88,96 | 17,83 → 15,48 | 4,35 → 3,05 |
| Yes ×1, 1 | 20,66 → 19,31 | 16,97 → 17,39 | 22 → 26 | 4 → 5 | 6,00 → 6,01 | 90,29 → 86,58 | 2,76 → 1,35 | 0,00 → 0,00 |
| Yes ×1, 2 | 23,26 → 19,29 | 18,03 → 17,01 | 29 → 17 | 10 → 2 | 6,00 → 6,00 | 97,53 → 84,92 | 2,79 → 1,29 | 0,00 → 0,00 |
| Yes ×3, 1 | 24,52 → 21,68 | 22,26 → 21,48 | 36 → 22 | 3 → 4 | 18,06 → 18,04 | 141,48 → 132,68 | 4,17 → 2,33 | 0,00 → 0,00 |
| Yes ×3, 2 | 23,39 → 21,19 | 20,91 → 20,53 | 32 → 21 | 2 → 5 | 18,09 → 18,00 | 140,59 → 130,03 | 4,07 → 2,33 | 0,00 → 0,00 |
| Yes ×6, 1 | 34,76 → 32,35 | 23,38 → 23,17 | 57 → 50 | 3 → 2 | 32,60 → 32,41 | 212,04 → 200,71 | 4,79 → 3,52 | 8,68 → 8,23 |
| Yes ×6, 2 | 35,50 → 33,42 | 23,49 → 23,55 | 58 → 51 | 4 → 4 | 32,62 → 31,97 | 217,24 → 194,17 | 5,01 → 3,45 | 8,65 → 8,72 |
| Yes ×6, 3 | 35,22 → 33,55 | 23,47 → 23,23 | 57 → 56 | 5 → 3 | 31,10 → 32,55 | 201,59 → 210,34 | 4,82 → 3,40 | 8,70 → 8,58 |

Le seul rétablissement du journal de section passe de 3,87–3,90 à 2,22–2,40 ms aux Forges, et de 1,34–1,67 à 1,29–1,42 ms sur Yes. Dans les deux premières paires, la capture littérale des sections pour le prochain prédécesseur prend encore 6,91–7,30 ms sur Yes. À ×6, le Worker varie de 6,06–6,55 à 6,32–6,38 ms d'encodage et de préparation par macro-tic aux Forges et de 7,82–8,08 à 7,95–8,22 sur Yes.

Le compactage mesuré directement dans la troisième paire coûte 0,091 → 0,056 ms par appel aux Forges et 0,090 → 0,061 ms sur Yes. Sur la fenêtre, le total passe de 4,1 à 2,3 ms aux Forges et de 5,7 à 4,3 ms sur Yes. Le pic sur Yes du profil initial reste isolé.

À ×6, l'adoption baisse dans les trois paires, de 3,28 à 4,83 ms aux Forges et de 1,67 à 2,41 ms sur Yes. L'application aux Forges baisse de 1,85 à 2,42 ms. Sur Yes, elle varie de −0,24 à +0,06 ms. Le débit varie de −0,87 à +1,39 macro-tic/s aux Forges et de −0,64 à +1,46 sur Yes. Les trois fenêtres ×6 de Yes comptent 172 → 157 intervalles au-dessus de 50 ms et 12 → 9 au-dessus de 100 ms. Aux Forges elles comptent 104 → 104 et 57 → 54. Le coût par publication baisse. Le débit et le nombre d'images longues restent sensibles à la dispersion des fenêtres.

### Qualification

Le rejeu strict demande 300 macro-tics avec ×6, ×1, pause et ×3. Sur Yes, les deux bras parcourent 310 macro-tics et rendent les mêmes 1 221 messages, 100 états confirmés et 330 événements audio. Aux Forges, 316 macro-tics donnent les mêmes 1 482 messages, 88 états confirmés et 1 934 événements audio. Les sauvegardes finales sont identiques octet pour octet. Les relevés des enveloppes brutes coïncident pour les 1 209 paquets de Yes et les 1 256 paquets des Forges. Relevés `tmp/perf-20261202/perf31/strict31-*`.

Le typage et 163 tests dans 21 fichiers passent. L'empreinte courante de `native-message-capture.ts` dans la preuve de capture a été actualisée, avec les mêmes références historiques et les mêmes assertions.

L'abattage du candidat de production passe dans Chrome avec 7 481 soumissions. Les deux premiers minages sans injection sont refusés. Dans le premier, aux tics 2 155 et 2 521, les intervalles de 48,4 et 55 ms couvrent une arête de trajet entière à la cadence nominale. Dans le second, au tic 2 157, la branche d'excès d'historique avance le curseur de 2 156,677 à 2 160,404 après trois applications de 33, 25 et 17 ms. La dernière reprise sur le candidat passe avec 7 472 soumissions. Les deux minages sans injection de main passent dans cette série. La fréquence des discontinuités reste à établir. Les assertions sont conservées. Relevés `tmp/test-runs/perf31-{reader-final,reader-mine-recheck,reader-mine-pair,reader-felling-recheck,main-mine,main-mine-pair}/artifacts/harvest-sync-verification.json`.

## `codex-perf30` · Deltas résidents des acteurs et applications graphiques

Témoin main `f2ca3f451`, schéma 476. Le relevé à horloge contrôlée confirme 22 ancrages forcés et 8 envois calmes sur Yes dans les 3 000 premiers tics Core à ×6. Les Forges ont 16 envois calmes, dont 2 ancrages graphiques et 14 sections résidentes. Chargement et commande de vitesse sont exclus.

| Dépendance | Témoin Yes | Refus du paquet d'acteurs |
| --- | ---: | --- |
| Portage animal | 10 | Le lecteur de pose anime les animaux présents. L'attache graphique du chargement utilise l'inventaire et le choix de pile du World. Trois refus correspondent uniquement à des passages de l'arrêt à la marche. Les sept autres changent au moins une pile représentée, dont un en même temps qu'un départ. |
| Tenue | 9 | L'atlas, les couleurs du rig et les ceintures lisent les piles portées. La phase de pose réutilise la préparation des tenues de l'ancrage. |
| Loisir | 2 | Les deux départs sont une lecture sur siège et une partie de poker. L'assise, la rotation du corps et les effets relisent la structure ou l'acteur référencé. |
| Effectif animal | 1 | Les lignes physiques et la lecture du mouvement sont indexées dans une liste d'identifiants figée par l'ancrage. Retirer un animal invalide cette liste. |

Les trois premières familles utilisent le delta résident et ses colonnes existantes. L'envoi confirme le même World au même tic, avec ses piles, acteurs et références. Le lecteur garde l'ancrage graphique quand le prédécesseur, la vitesse, le propriétaire de carte, le terrain et l'ordre des acteurs le permettent. Cet envoi reprend le chemin d'application par section et ses réutilisations de pages et de groupes. La limite existante de 3 s pour le réancrage graphique s'applique aussi à ces sections. Un changement d'effectif, de terrain ou une autre cause dure concomitante garde le chemin complet. Le calendrier des envois d'état et les tics de décision restent ceux du témoin.

| Motif sur 300 macro-tics à ×6 | Yes, ancrages complets | Yes, sections résidentes | Les Forges, ancrages complets | Les Forges, sections résidentes |
| --- | ---: | ---: | ---: | ---: |
| Portage animal | 10 → 0 | 0 → 10 | 0 → 0 | 0 → 0 |
| Tenue | 9 → 0 | 0 → 9 | 0 → 0 | 0 → 0 |
| Loisir | 2 → 0 | 0 → 2 | 0 → 0 | 0 → 0 |
| Effectif animal | 1 → 1 | 0 → 0 | 0 → 0 | 0 → 0 |
| Échéance calme | 0 → 2 | 8 → 6 | 2 → 2 | 14 → 14 |
| Total | 22 → 3 | 8 → 27 | 2 → 2 | 14 → 14 |

Yes conserve 30 révisions confirmées et Les Forges 16 dans le décompte à horloge contrôlée. Sur Yes, deux échéances calmes reprennent le réancrage périodique désormais sauté par les sections d'acteurs. Le Worker effectue encore sa capture d'état à ces révisions et joint les deltas requis pour que le Main reconstruise le World. Le gain structurel porte sur le nombre de reconstructions graphiques. Relevés par révision `tmp/perf-20261202/perf30/{trace,candidate}-{yes,forges}.json.fulls.json`.

Le rejeu avec oracles indépendants compare 735 messages, 53 états et 315 événements audio sur Yes, puis 949 messages, 36 états et 1 803 événements audio aux Forges. Les messages reconstruits, les états confirmés, les sons et les sauvegardes finales sont identiques octet pour octet. La comparaison brute de Yes trouve 699 enveloppes binaires identiques et 27 différences aux révisions qui changent de voie graphique. Ces révisions sont contrôlées après expansion indépendante. Les 726 enveloppes brutes des Forges sont identiques. Rapports `candidate-300-*-compare.json` et relevés avant expansion `candidate-300-*-replay.json.wire.json`.

### Chrome WebGPU

Chaque bras repart de la sauvegarde, avec une seule partie, son et musique coupés. La première série alterne A/B puis B/A dans une même instance de Chrome. Les troisièmes paires de Yes à ×1 et ×6 reprennent les mêmes builds dans une seconde instance et tracent aussi les tâches longues et les applications graphiques d'au moins 10 ms. Après 5 s d'échauffement, les fenêtres durent 50 s à ×1, 20 s à ×3 et 16 s à ×6. La fenêtre ×1 couvre ainsi environ 300 macro-tics et atteint les changements de tenue et de loisir. L'encodage et la préparation sont mesurés en ms par macro-tic, l'adoption et l'application en ms par publication d'état. Les deux seuils comptent les intervalles entre callbacks RAF consécutifs.

| Colonie, vitesse et paire | Worker, encodage et préparation | Main, adoption | Main, application | RAF > 50 ms | RAF > 100 ms | Macro-tics/s confirmés |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Yes ×1, 1 | 18,57 → 18,51 | 16,05 → 16,83 | 12,52 → 12,65 | 13 → 16 | 0 → 1 | 6,00 → 6,01 |
| Yes ×1, 2 | 18,25 → 17,91 | 15,66 → 14,76 | 12,25 → 11,58 | 13 → 12 | 0 → 1 | 6,01 → 6,00 |
| Yes ×1, 3 | 19,03 → 20,02 | 21,35 → 22,82 | 17,96 → 18,56 | 29 → 44 | 8 → 7 | 6,00 → 6,00 |
| Yes ×3, 1 | 8,10 → 7,60 | 20,26 → 18,48 | 17,40 → 16,23 | 18 → 13 | 0 → 0 | 17,99 → 18,02 |
| Yes ×3, 2 | 7,93 → 7,72 | 19,83 → 19,44 | 17,13 → 16,69 | 11 → 14 | 2 → 2 | 17,96 → 17,99 |
| Yes ×6, 1 | 6,36 → 7,96 | 28,70 → 33,57 | 24,67 → 20,69 | 34 → 41 | 3 → 6 | 35,25 → 32,78 |
| Yes ×6, 2 | 6,59 → 6,64 | 29,31 → 28,57 | 20,23 → 21,14 | 36 → 33 | 2 → 1 | 34,89 → 34,77 |
| Yes ×6, 3 | 11,20 → 8,16 | 35,91 → 35,32 | 23,33 → 24,01 | 74 → 59 | 9 → 4 | 27,92 → 30,66 |
| Les Forges ×1, 1 | 18,99 → 18,98 | 19,70 → 20,18 | 20,44 → 19,84 | 40 → 32 | 1 → 1 | 6,00 → 6,00 |
| Les Forges ×1, 2 | 19,23 → 19,32 | 19,61 → 20,91 | 20,77 → 21,40 | 39 → 43 | 1 → 3 | 5,99 → 5,96 |
| Les Forges ×3, 1 | 7,64 → 7,92 | 29,75 → 30,75 | 28,24 → 29,22 | 35 → 46 | 8 → 13 | 17,76 → 17,97 |
| Les Forges ×3, 2 | 7,55 → 8,00 | 31,75 → 32,45 | 28,37 → 29,83 | 41 → 49 | 9 → 12 | 17,97 → 17,57 |
| Les Forges ×6, 1 | 5,43 → 5,20 | 47,18 → 60,54 | 33,49 → 39,35 | 40 → 34 | 14 → 16 | 35,02 → 32,66 |
| Les Forges ×6, 2 | 5,87 → 4,92 | 59,06 → 49,51 | 41,09 → 35,23 | 36 → 35 | 15 → 13 | 31,61 → 35,29 |

Les deux paires Yes ×3 baissent de 0,39 à 1,78 ms en adoption et de 0,44 à 1,17 ms en application. Les intervalles longs restent dispersés aux trois vitesses. À ×6, les écarts appariés de débit vont de −2,47 à +2,73 macro-tics/s sur Yes et de −2,36 à +3,68 aux Forges. Aux Forges à ×1 et ×3, la nouvelle voie est inactive dans les fenêtres mesurées et les longs intervalles varient d'une paire à l'autre. Les pixels à l'ouverture coïncident dans les 14 paires. Données `client30-x*.json`.

Dans la reprise Yes ×1, 6 des 8 intervalles du témoin au-dessus de 100 ms et 5 des 7 du candidat ne recouvrent aucune application d'au moins 10 ms. Les quatre applications relevées durent de 14 à 30 ms. Dans la reprise ×6, le candidat compte 4 intervalles au-dessus de 100 ms, dont un recouvre une application de 83 ms. Les traces distinguent donc le coût des applications et les autres tâches du fil principal.

### Qualification

Le typage et 186 tests dans 20 fichiers passent, dont les contrôles de pause, de changement de vitesse, de capture native, de préparation de surface et de cycle de vie du rendu. Le rejeu mixte à ×1, ×3 et ×6 ajoute 554 messages sur Yes et 773 aux Forges, avec les mêmes états, sons et sauvegardes. Avant expansion, 10 en-têtes graphiques changent sur Yes et les 532 autres enveloppes coïncident. Les 547 enveloppes brutes des Forges coïncident. Rapports `candidate-mixed-*-compare.json`.

Le lanceur `test:presentation` atteint sa limite de 180 s avant la fin de l'abattage. L'exécution directe des mêmes séquences et assertions dans Chrome qualifie le candidat, avec 10 565 soumissions en minage et 10 518 en abattage. Au tic 2 157, le curseur de présentation avance de 0,853 tic local en 23,7 ms, soit 36 tics locaux/s, sans recalage. Rapport `tmp/test-runs/perf30-clock-direct/artifacts/harvest-sync-verification.json`.

La trace historique de perf28 montre deux applications graphiques de 62 et 25 ms. Au tic 2 157, le curseur passe de 2 154,447 à 2 158,712 entre deux callbacks espacés de 4 ms. Sur le témoin main, la sonde ajoute ces deux durées aux applications dans cette fenêtre. Elle reproduit au même tic une discontinuité refusée par le test. La réception groupée fait avancer la borne confirmée à 2 162,5. La branche d'excès d'historique de `MotionTimeline.adopt` replace alors le curseur de 2 157,063 à 2 161,204, soit 36 ms derrière cette borne à ×6. Le changement de vitesse date de plusieurs centaines de millisecondes et le seuil du rattrapage après silence ne se déclenche pas dans ce passage. Le saut vient du recalage graphique à la réception. Le plafond de rattrapage de 250 ms est conservé. La sonde instrumentée est locale et aucune modification de l'horloge n'est livrée. Relevés `tmp/test-runs/{perf28-presentation-watchdog,perf30-clock-stress}/artifacts/harvest-sync-verification.json`.

## `codex-perf29` · Déclenchement des Fulls et horloges de pourriture

Témoin `40b6ec5d`, schéma 476. La sonde du Worker suit les 3 000 premiers tics Core après le passage à ×6 depuis chaque sauvegarde. Elle relève le motif de chaque envoi, les écritures depuis l'envoi précédent et les lignes ou colonnes réellement produites par chaque section. Le chargement et le changement de vitesse sont exclus du compte. Les relevés par révision sont dans `tmp/perf-20261202/perf29/trace-{forges,yes}.json.fulls.json`.

| Colonie | Fulls complets | Fulls différés | Motifs |
| --- | ---: | ---: | --- |
| Les Forges | 2 | 14 | 16 échéances calmes, dont les réancrages graphiques de 3 s aux tics Core 4 467 et 5 592 |
| Yes | 22 | 8 | 10 changements de portage animal, 9 de tenue, 2 de référence de loisir, 1 d'effectif animal, 8 échéances calmes |

| Contenu par Full, minimum–maximum | Les Forges | Yes |
| --- | ---: | ---: |
| Pions humains entiers / champs numériques humains | 1–80 / 0–686 | 0–12 / 0–106 |
| Animaux entiers / champs numériques animaux | 3–37 / 895–1 083 | 0–40 / 137–682 |
| Piles entières modifiées / horloges de pourriture | 11–40 / 316–370 | 3–9 / 0–110 |
| Températures de région | 55–133 | 53–55 |
| Travaux, en journal ou en section littérale | 121–234 | 0–243 |
| Croissance / compteurs de vie végétale | 1 600–2 076 / 1 706–1 831 | 0 / 0 |
| Structures modifiées / cultures de la couche naturelle | 69–87 / 1 677–1 678 | 35–44 / 0 |
| Horloges de saleté / segments de mouvement ajoutés | 852–982 / 843–1 073 | 12–368 / 12–425 |
| Enveloppe sérialisée par la sonde, en ko décimaux | 644–795 | 169–373 |

Chaque colonie passe par 25 échanges thermiques passifs. La sonde relève 18 881 réancrages d'horloge de pile aux Forges et 25 294 sur Yes, 1 599 et 240 passages de besoins humains, et aucune disparition de nourriture au contrôle Rare. Le réancrage local de la pourriture lors d'un changement de taux et le contrôle de disparition Rare à 250 tics sont deux écritures distinctes. Les échanges thermiques sollicitent un report que le Worker regroupe jusqu'à l'échéance calme. Les Fulls complets de ces fenêtres ont tous un déclencheur d'ancrage ou de dépendance d'acteur. Les valeurs scalaires sont déjà coalescées par acteur, région ou pile depuis le même prédécesseur. Les motifs de Yes viennent des contrôles de dépendances d'acteurs et précèdent l'encodage des sections. Le nombre d'envois du client Chrome dépend aussi des échéances du Worker et de l'avancée réelle de la partie.

Aux Forges, l'envoi moyen de 698 ko contient environ 11 ko d'horloges de pourriture et 1,5 ko de températures de région, sans compter les en-têtes. Chaque horloge utilise l'identifiant et trois valeurs, chaque température un index et une valeur. Les autres sections avancent au même prédécesseur, notamment les travaux, la végétation, la saleté et les trajectoires. Les valeurs de pourriture restent nécessaires à l'inspection et à la reconstruction de l'état confirmé.

Le même rejeu causal aux Forges sur `56892c3a`, avant les cadences Core, donne déjà 2 complets et 14 différés, aux mêmes échéances. La taille moyenne du paquet passe de 697 177 à 697 698 octets (+0,075 %). Le nombre moyen de températures passe de 57 à 95. Les colonnes d'horloges de pourriture restent à 341 piles en moyenne, les travaux à 184 lignes, la croissance à 1 803 lignes et les compteurs de vie à 1 784. Les visites de besoins passent de 23 920 à 1 599. La hausse de 82,7 à 118,3 ms par envoi observée dans un passage Chrome de perf28 reste un écart de temps d'exécution. La hausse de volume mesurée est de 521 octets par paquet. Relevé par révision `before-cadences-forges.json.fulls.json`.

Le profil V8 du Worker isolé compte 632 macro-tics aux Forges. Il donne 37,86 ms actives par macro-tic, dont 26,45 ms de simulation, 1,41 ms d'observation et 3,62 ms de préparation et d'envoi des publications d'état. Les coûts inclusifs de simulation sont de 4,17 ms pour la faune, dont 1,37 de promenade, 3,37 ms pour la planification, 0,80 ms pour les températures de surface et 0,38 ms pour la mise à jour des horloges des denrées. La préparation des phases d'acteurs prend 2,59 ms et leur encodage binaire 1,32 ms par macro-tic. Sur Yes, 852 macro-tics donnent 25,87 ms actives, dont 18,37 ms de simulation, 0,89 ms d'observation et 4,23 ms de préparation et d'envoi des publications d'état. Profils et compteurs `worker-*.cpuprofile` et `worker-*.json`.

### Changements exacts

- L'encodeur des Fulls vérifie les deux descripteurs de chaque région directement et réemploie le tableau résident lorsque les températures sont identiques. Une colonne d'horloge de pile réutilise la preuve de base ordinaire du même prédécesseur. Les clés de la pile, la forme de son horloge et l'admission exhaustive en cas de preuve manquante restent vérifiées.
- La simulation calcule le taux de pourriture une fois par région pour les piles au sol. Elle consulte toujours la position courante de chaque pile. Le test d'échéance Rare des piles au sol est nécessaire seulement avant un changement de taux. Le dernier réancrage avant expiration est conservé.

Quatre paires isolées par colonie, depuis la sauvegarde, sur 180 macro-tics demandés par bras. Le tableau donne les moyennes par appel de chaque bras et la dispersion des écarts appariés. Les gains portent sur ces fonctions, dont la durée représente une petite fraction du macro-tic. Données `clocks29-*.jsonl`.

| Colonie | Capture thermique par publication d'état | Écart apparié | Actualisation des horloges par macro-tic | Écart apparié |
| --- | ---: | ---: | ---: | ---: |
| Yes | 153–159 → 116–148 µs | −39 à −5 µs | 150–157 → 102–110 µs | −52 à −44 µs |
| Les Forges | 388–429 → 328–352 µs | −101 à −37 µs | 169–348 → 124–144 µs | −204 à −45 µs |

La réutilisation expérimentale de l'ordre des champs déjà figé par la capture des acteurs a été retirée. Sur Yes, les quatre paires isolées de la sonde `postes-*.jsonl` augmentent le coût de l'encodeur binaire de 21 à 122 µs par appel. La recherche d'une preuve d'ordre dans chaque objet s'ajoute à la visite des petites feuilles qui n'en ont pas.

### Chrome WebGPU à ×6

Témoin `40b6ec5d`. La sonde rouvre la sauvegarde à chaque bras, avec une seule partie, son et musique coupés. La première série utilise une instance de Chrome, dans l'ordre A/B, B/A puis A/B pour chaque colonie. Une deuxième instance rejoue les paires Yes 4 et 5, en B/A puis A/B, avec les mêmes builds. Chaque mesure dure 16 s après 5 s d'échauffement. Les quatre colonnes de temps sont en millisecondes par macro-tic produit par le Worker. Les comptes d'envoi sont ramenés à 300 macro-tics produits. Le backend WebGPU et l'identité des pixels de l'ouverture sont vérifiés dans les huit paires.

| Colonie et paire | Simulation | Encodage et préparation | Observation | Worker actif | Macro-tics/s confirmés | Fulls complets / 300 | Fulls différés / 300 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Yes 1 | 16,58 → 16,55 | 7,03 → 6,53 | 0,79 → 0,75 | 25,68 → 25,07 | 34,91 → 35,23 | 30,38 → 30,11 | 1,07 → 3,17 |
| Yes 2 | 17,17 → 16,54 | 6,78 → 6,95 | 0,83 → 0,76 | 26,11 → 25,49 | 34,62 → 35,32 | 29,15 → 31,12 | 3,24 → 1,58 |
| Yes 3 | 16,83 → 24,62 | 6,56 → 10,13 | 0,79 → 1,10 | 25,46 → 37,68 | 35,38 → 26,22 | 31,00 → 35,72 | 1,05 → 0,71 |
| Yes 4 | 16,73 → 17,64 | 6,34 → 6,64 | 0,80 → 0,82 | 25,12 → 26,41 | 35,76 → 34,43 | 29,23 → 30,39 | 2,09 → 1,63 |
| Yes 5 | 16,82 → 16,86 | 6,22 → 6,61 | 0,79 → 0,78 | 25,09 → 25,51 | 35,35 → 35,33 | 29,55 → 30,70 | 1,06 → 2,65 |
| Les Forges 1 | 21,36 → 20,43 | 5,16 → 5,91 | 1,04 → 1,00 | 29,34 → 29,12 | 32,46 → 33,46 | 2,88 → 2,79 | 5,75 → 5,58 |
| Les Forges 2 | 18,97 → 20,26 | 4,83 → 5,01 | 0,93 → 0,98 | 26,40 → 27,98 | 35,78 → 34,40 | 3,66 → 2,72 | 6,80 → 5,98 |
| Les Forges 3 | 22,18 → 21,23 | 5,66 → 5,45 | 1,07 → 1,04 | 30,87 → 29,59 | 30,92 → 32,35 | 3,62 → 3,47 | 6,63 → 5,78 |

Les écarts appariés de temps actif vont de −0,62 à +12,22 ms sur Yes et de −1,28 à +1,59 ms aux Forges. Ceux de débit vont de −9,16 à +0,69 et de −1,38 à +1,43 macro-tic/s. La baisse de 9,16 macro-tics/s sur Yes 3 est conservée. Le ralentissement touche les trois postes du Worker. Les processus Node relevés ont démarré environ 50 s après la fenêtre concernée. Sur les deux reprises, l'écart de débit revient à −1,33 puis −0,02 macro-tic/s. La médiane appariée du débit est de −0,02 macro-tic/s sur Yes, +1,00 aux Forges. Les gains sont qualifiés à l'échelle des fonctions isolées. Les mesures globales restent dispersées. Les Forges restent à 27,98–29,59 ms actives et 32,35–34,40 macro-tics/s dans les bras candidats. Les variations du nombre de Fulls par 300 macro-tics dans Chrome restent liées à des temps muraux et à des fronts différents. La sonde à horloge contrôlée confirme la même suite de messages. Données `final29-*.json`.

### Exactitude et présentation

Le typage et 139 tests dans 18 fichiers passent, dont la preuve de capture native et les transactions de surface. Le rejeu strict de 300 macro-tics à ×6 franchit 301 macro-tics en comptant la pause de clôture. Il compare 735 messages, 53 états et 315 événements audio sur Yes, puis 949 messages, 36 états et 1 803 événements audio aux Forges. Les paquets bruts avant expansion, les états confirmés, les sons et les sauvegardes finales concordent octet pour octet. Rapports `final-300-*-compare.json` et empreintes des colonnes et des graphes dans `final-300-*-replay.json.wire.json`.

Au minage, le témoin perf19 et les traces perf23 et perf28 montrent le même départ au tic 2 157, après plusieurs applications graphiques, sans compilation enregistrée. Dans la trace perf28 la plus chargée, deux applications durent 62 et 25 ms. Entre les deux soumissions concernées, l'horloge de lecture passe de 2 154,45 à 2 159,48, dont 4,27 tics séparés par un seul intervalle de frame de 4 ms. Le premier segment prend fin à 2 158,50 et le second à 2 158,04. La première image soumise du nouveau trajet montre donc déjà son arrivée et le contrôle relève des déplacements de 1 et 1,19 case. Sur le témoin perf28, une soumission intercepte l'intérieur de ce même segment vers 2 157,65. Le rejeu contrôlé de perf28 avait déjà établi l'identité des trajets et des messages. Les corrections de réserve dans `MotionTimeline.adopt` savent avancer l'horloge d'un coup après une livraison tardive ou un afflux de publications. La trace situe l'accroc dans ce rattrapage de présentation sous charge. La branche de correction déclenchée dans les passages en échec reste à établir.

Le `test:presentation` du candidat réussit sur le minage et l'abattage, avec 10 601 et 10 623 soumissions qualifiées et 44 changements de vitesse. Au tic 2 157, une soumission du minage montre l'intérieur du segment avant son extrémité. Rapport `tmp/test-runs/perf29-final29-presentation-watchdog/artifacts/harvest-sync-verification.json`.

## `codex-perf28` · Cadences Core et publications à ×6

Le lot part de `aa831595`, qui rejoue perf27 sur `19f582ba` (imports 43 et 44, schéma 476). Le témoin demandé pour Chrome est `56892c3a`. Cette comparaison mesure l’intégration entière, perf27 compris. La requalification à schéma constant isole perf27 face à `19f582ba`.

Le typage et les 85 tests voisins de la qualification perf27 passent. Le rejeu mixte de Yes compare 554 messages, 44 états confirmés et 105 événements audio après 134 macro-tics. Celui des Forges compare 773 messages, 39 états et 577 événements après 135 macro-tics. Les deux sauvegardes finales et les paquets avant expansion coïncident pour chaque colonie. La comparaison canonique inclut les valeurs, les références partagées et les octets des colonnes binaires.

Le premier `test:presentation` à schéma 476 s’arrête sur des discontinuités au minage, notamment autour du tic 2 157 déjà documenté par l’import 44. Sur `19f582ba`, le minage se qualifie dans la fenêtre suivante et le surveillant atteint sa limite de 180 s pendant l’abattage. En reprenant la carte et les désignations du lanceur natif, le rejeu à horloge contrôlée depuis le tic 2 000 compare 765 messages identiques après 190 macro-tics, avec les mêmes états, sons, colonnes et sauvegarde. Les traces navigateur et le rejeu de ce cas sont conservés.

### De `56892c3a` à `aa831595` dans Chrome WebGPU

Trois paires A/B, B/A, A/B dans une même instance, sauvegarde rouverte à chaque bras, son et musique coupés. La fenêtre mesure 16 s après 5 s d’échauffement à ×6. Les temps sont en ms par macro-tic produit par le Worker. Le débit compte les macro-tics confirmés par le client. Les deux dernières colonnes comptent les ancrages graphiques et les publications qui conservent cet ancrage, ramenés à 300 macro-tics produits. Elles comptent des envois. Le compteur distinct des demandes de report émises par le moteur est dans les données brutes.

| Colonie et paire | Simulation | Encodage et préparation | Observation | Worker actif | Macro-tics/s confirmés | Fulls complets / 300 | Fulls différés / 300 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Yes 1 | 30,19 → 23,62 | 13,05 → 10,31 | 1,17 → 1,05 | 46,58 → 36,81 | 21,21 → 26,66 | 45,03 → 37,77 | 1,77 → 0,70 |
| Yes 2 | 35,01 → 23,56 | 16,64 → 9,40 | 1,23 → 1,03 | 55,58 → 35,72 | 17,73 → 27,43 | 53,55 → 34,58 | 1,05 → 1,36 |
| Yes 3 | 23,88 → 20,32 | 7,92 → 7,81 | 1,02 → 0,97 | 34,38 → 30,62 | 28,79 → 31,67 | 29,88 → 30,71 | 1,95 → 1,18 |
| Les Forges 1 | 27,34 → 29,57 | 7,71 → 8,41 | 1,32 → 1,47 | 38,84 → 42,22 | 25,17 → 23,16 | 4,46 → 4,84 | 6,68 → 7,26 |
| Les Forges 2 | 23,32 → 32,53 | 7,18 → 10,86 | 1,11 → 1,62 | 33,67 → 48,24 | 29,04 → 20,14 | 3,86 → 4,59 | 6,44 → 9,18 |
| Les Forges 3 | 24,60 → 24,18 | 7,33 → 7,78 | 1,17 → 1,20 | 35,32 → 35,35 | 27,65 → 27,68 | 4,06 → 4,05 | 6,76 → 6,76 |

Yes gagne 3,56 à 11,45 ms de simulation et 2,88 à 9,70 macro-tics/s dans les trois paires. Aux Forges, les écarts appariés vont de −0,42 à +9,21 ms de simulation et de −8,90 à +0,03 macro-tic/s. L’encodage et la préparation augmentent dans les trois paires aux Forges, de 0,45 à 3,69 ms par macro-tic. Dans la dernière paire, le Worker émet exactement 16 publications d’état dans chaque bras, dont dix gardent l’ancrage, et leur coût moyen envoi compris passe de 82,7 à 118,3 ms. Cette paire gagne 0,82 ms de préparation et d’envoi des phases d’acteurs par macro-tic. Les demandes de report passent de 143–146 à 161–169 par 300 macro-tics sur Yes, et de 114–120 à 139–147 aux Forges. Deux processus Node extérieurs à la sonde étaient actifs pendant les mesures. Les pixels de la zone centrale à l’ouverture coïncident dans les six paires. Données `cadences-*.json`.

En simulation seule, sur 150 macro-tics après 60 d’échauffement aux Forges, les trois paires donnent 29,09 → 27,15, 29,52 → 29,76 et 28,01 → 25,10 ms par macro-tic. Les empreintes de sauvegarde sont stables à l’intérieur de chaque version. Les règles Core du schéma 476 produisent un état différent du schéma 466. Cette seconde mesure situe l’écart de simulation entre −2,91 et +0,24 ms, avec une seule paire en légère hausse. Données `sim-cadences-forges-*.json`.

### Profil avant optimisation, schéma 476

Le Worker isolé et échantillonné aux Forges produit 648 macro-tics, neuf ancrages complets et dix-sept différés en 28 s. Il consacre 30,25 ms par macro-tic à la simulation, 8,47 à l’encodage et la préparation et 1,58 à l’observation. La préparation des phases d’acteurs représente 3,02 ms. Pour les publications d’état, les principaux postes inclusifs sont l’encodeur du monde et de la nature (1,81 ms), l’auxiliaire résident (1,08 ms) et le journal des sections (0,56 ms). L’observation des acteurs ne force aucun Full aux Forges dans la sonde des causes. Les demandes différées sont regroupées par le moteur de publication existant.

La simulation consacre 4,46 ms par macro-tic à la faune, dont 1,55 aux promenades, et 3,80 à la planification, dont 1,71 au champ pondéré. La cuisine prend 1,30 ms, le transport 1,20 ms et la validation des travaux de culture 0,61 ms. Le profil de Yes et les compteurs d’émission sont conservés avec ceux des Forges dans `worker-*.cpuprofile` et `worker-*.json`.

### Optimisations et essais à charge fixe

Le parcours qui vérifie les références partagées du paquet réunit la recherche du propriétaire et la marque de visite dans le répertoire déjà construit pour les sections. Il compte toujours chaque objet distinct et contrôle chaque propriété. Les valeurs scalaires sont écartées avant l’appel récursif. Dans le lecteur naturel, une ressource déjà capturée porte la marque de visite du paquet courant. Seuls les identifiants absents de cette capture consultent le répertoire des écritures en attente. L’oracle de l’apparence et le refus d’un identifiant en double restent exercés.

Quatre paires alternées à charge fixe, 180 macro-tics à ×6 depuis chaque sauvegarde. Les temps sont en millisecondes par appel. Le candidat chronométré incluait aussi la réutilisation de l’index des acteurs, mesurée séparément. Chaque bras visite cinq sections différées sur Yes et neuf aux Forges, par paire.

| Colonie et paire | Journal, ancrage complet | Journal, ancrage différé | Capture d’apparence |
| --- | ---: | ---: | ---: |
| Yes 1 | 11,113 → 9,855 | 12,270 → 11,653 | 2,119 → 2,226 |
| Yes 2 | 10,619 → 9,802 | 12,752 → 13,212 | 1,977 → 2,037 |
| Yes 3 | 11,161 → 10,082 | 12,604 → 14,489 | 2,207 → 2,076 |
| Yes 4 | 10,197 → 9,669 | 12,692 → 13,333 | 2,042 → 2,082 |
| Les Forges 1 | 3,859 → 3,483 | 14,060 → 11,900 | 20,034 → 18,699 |
| Les Forges 2 | 3,576 → 3,480 | 13,289 → 13,867 | 18,817 → 19,716 |
| Les Forges 3 | 3,759 → 3,475 | 13,025 → 11,888 | 19,025 → 18,578 |
| Les Forges 4 | 3,678 → 3,814 | 13,067 → 13,476 | 20,637 → 17,583 |

Le journal gagne de 0,53 à 1,26 ms sur les ancrages complets de Yes dans les quatre paires. Aux Forges, la variation sur les différés va de −2,16 à +0,58 ms. La capture d’apparence aux Forges gagne trois paires, avec des écarts allant de −3,05 à +0,90 ms. Sur Yes le même poste varie de −0,13 à +0,11 ms. Données `ancres-six-*.jsonl`.

L’essai de réutilisation des emplacements d’acteurs donne −0,55 à −0,01 ms par publication sur Yes et −0,55 à +0,28 ms aux Forges. Ses résultats aux Forges sont mixtes et l’essai a été retiré. La validation des travaux de culture a été essayée avec une recherche directe de l’obstacle pour une seule case et la lecture des réservations de semis à la demande. Sur quatre paires de simulation seule, 150 macro-tics après 60 d’échauffement, son coût varie de −0,004 à +0,005 ms par macro-tic sur Yes et de −0,084 à +0,102 ms aux Forges. Les sauvegardes sont identiques dans les deux colonies et les écarts changent de signe. Cet essai a aussi été retiré. Données `sim-farming-*.json`.

Les deux changements retenus passent le typage et 41 tests ciblés, dont le refus d’un identifiant de ressource dupliqué après une écriture mise en attente. Face à `aa831595`, le rejeu strict conserve les 1 327 messages, les 83 états confirmés et les 682 événements audio. Les deux sauvegardes finales, les paquets avant expansion et les octets des colonnes sont identiques. Données `optimisation-*-replay.json` et les empreintes des paquets dans les fichiers `*.wire.json`.

### Qualification Chrome des deux changements retenus

Même protocole, à schéma 476 dans les deux bras. Les pixels de la zone centrale à l’ouverture, les mondes initiaux et les sorties de conversion de Yes coïncident dans chaque paire.

| Colonie et paire | Simulation | Encodage et préparation | Observation | Worker actif | Macro-tics/s confirmés | Fulls complets / 300 | Fulls différés / 300 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Yes 1 | 17,53 → 16,71 | 6,86 → 7,25 | 0,87 → 0,81 | 26,61 → 26,05 | 34,90 → 35,08 | 30,48 → 30,38 | 1,07 → 2,66 |
| Yes 2 | 18,65 → 25,63 | 7,45 → 11,48 | 0,88 → 1,08 | 28,40 → 40,24 | 32,71 → 24,28 | 31,44 → 37,81 | 1,71 → 0,77 |
| Yes 3 | 17,14 → 16,37 | 7,39 → 6,59 | 0,83 → 0,77 | 26,66 → 24,98 | 34,46 → 35,02 | 29,84 → 29,75 | 2,17 → 3,19 |
| Les Forges 1 | 21,50 → 20,41 | 5,58 → 5,22 | 1,05 → 1,02 | 30,00 → 28,44 | 31,52 → 32,99 | 3,54 → 3,35 | 5,91 → 5,58 |
| Les Forges 2 | 23,63 → 22,44 | 7,07 → 5,64 | 1,16 → 1,10 | 33,91 → 31,11 | 28,97 → 29,97 | 3,87 → 3,12 | 6,46 → 6,23 |
| Les Forges 3 | 20,72 → 23,11 | 5,08 → 6,01 | 1,02 → 1,14 | 28,58 → 32,33 | 33,62 → 29,33 | 3,34 → 3,82 | 5,01 → 5,73 |

Sur Yes les écarts appariés de Worker actif vont de −1,69 à +11,84 ms et ceux de débit de −8,44 à +0,56 macro-tic/s. Aux Forges les plages sont de −2,80 à +3,76 ms et de −4,29 à +1,47 macro-tic/s. Les écarts d’encodage et de préparation aux Forges vont de −1,42 à +0,93 ms. La préparation des sections par publication d’état y donne 11,64 → 10,46, 11,72 → 11,10 et 11,10 → 11,91 ms. La dispersion recouvre zéro pour le débit et l’actif des deux colonies. Le meilleur bras candidat aux Forges donne 32,99 macro-tics/s à 28,44 ms actifs par macro-tic. Données `optimisation-*.json`.

Le `test:presentation` final qualifie le minage et atteint le délai global de 180 s pendant l’abattage. L’abattage, relancé seul dans le même build avec 45 s, les mêmes changements de vitesse et les mêmes assertions, se qualifie. Les deux traces soumises passent l’oracle sur 20 854 images et 44 changements de vitesse. Elles sont conservées sous `tmp/test-runs/perf28-presentation-finale-watchdog/` et `tmp/test-runs/perf28-presentation-abattage/`. Le résultat en deux passages laisse ouverte l’intermittence du premier minage.

## `codex-perf27` · Publication du Worker et recherche de trajet

Le témoin est `9253143b`. Le profil V8 du Worker et les fenêtres Chrome servent à deux mesures distinctes. Le profil sous Node attribue les coûts à débit variable. Le banc à charge fixe rejoue les mêmes tics et les mêmes publications après chaque rechargement. Chrome mesure le client normal à ×6, avec son et musique coupés, une seule instance et une sauvegarde rouverte avant chaque bras.

### Préparation et observation

Le journal du Recorder désigne les seuls historiques qui ont changé depuis le paquet précédent. La préparation produit leurs écritures détachées et les applique au dictionnaire après contrôle du prédécesseur et envoi. Les historiques dont les pièces sont scellées gardent leur tableau gelé. Une perte de continuité reprend la vérification exhaustive de l’appartenance des acteurs. La lecture des dépendances incorpore les lignes au résultat au moment de leur comparaison et conserve les lignes et les groupes égaux. Les absences graphiques utilisent le répertoire du modèle anatomique immuable et relisent les membres manquants ou consommés à chaque capture. Le propriétaire des sections reprend la copie détachée des travaux produite par l’encodeur auxiliaire pour le même paquet et la même source.

Quatre paires A/B puis B/A. Les deux bras parcourent 161 macro-tics sur Yes et 163 aux Forges, avec les mêmes nombres de messages par type. Les colonnes sont en ms/macro-tic. La troisième colonne chronomètre la préparation du prédécesseur et des écarts de sections avant l’envoi.

| Colonie et paire | Préparation des phases d’acteurs | Observation des dépendances | Préparation des sections |
| --- | --- | --- | --- |
| Yes 1 | 1,532 → 1,487 | 1,042 → 0,972 | 0,429 → 0,477 |
| Yes 2 | 1,480 → 1,550 | 0,990 → 1,013 | 0,440 → 0,411 |
| Yes 3 | 1,464 → 1,465 | 1,008 → 0,942 | 0,415 → 0,382 |
| Yes 4 | 1,576 → 1,626 | 1,119 → 1,045 | 0,462 → 0,426 |
| Les Forges 1 | 4,684 → 4,391 | 1,468 → 1,487 | 0,269 → 0,274 |
| Les Forges 2 | 4,660 → 4,333 | 1,481 → 1,435 | 0,337 → 0,272 |
| Les Forges 3 | 4,655 → 4,376 | 1,407 → 1,459 | 0,341 → 0,266 |
| Les Forges 4 | 4,861 → 4,495 | 1,538 → 1,508 | 0,311 → 0,296 |

Aux Forges la préparation des phases gagne **0,28 à 0,37 ms** dans les quatre paires. L’effet sur l’observation des dépendances va de −0,046 à +0,052 ms. Sur Yes le signal le plus régulier vient de l’observation, avec trois paires plus rapides et des écarts de −0,074 à +0,023 ms. Données `publication-*.jsonl`.

Le profil V8 du témoin aux Forges couvre 477 macro-tics. La préparation des phases d’acteurs représente 3,12 ms par macro-tic, dont 0,98 ms dans la capture des acteurs et 0,32 ms dans la capture des trajets. La lecture des dépendances représente 1,64 ms. Le profil de simulation attribue 4,72 ms à la faune, dont 1,63 ms aux promenades, et 3,73 ms à la planification, dont 1,47 ms dans la progression du champ pondéré. Ces coûts inclusifs viennent du Worker isolé et instrumenté. Les profils bruts Yes et Forges sont dans `worker-*.cpuprofile`.

### Essais retirés après alternance

L’encodeur binaire a été essayé avec la lecture directe des champs déjà admis. Cette variante a conservé le paquet attendu au test ciblé mais a augmenté le coût de l’encodage dans les six paires. Sur Yes les temps par macro-tic sont 0,935 → 1,100, 0,963 → 1,030 et 0,963 → 1,087 ms. Aux Forges ils sont 3,393 → 3,623, 3,369 → 3,555 et 3,599 → 3,804 ms. Les familles inchangées continuent à utiliser les deltas existants. Les travaux évitent désormais une seconde copie de leur prédécesseur, comme mesuré dans le tableau de préparation des sections. Données `encodage-*.jsonl`.

La promenade a été essayée avec partage des pages de coût admises. Le champ pondéré a été essayé avec remise à zéro de ses tableaux dans une seule boucle. Quatre paires de simulation seule, 180 macro-tics après 60 d’échauffement, ont produit des sauvegardes identiques dans les deux colonies. Le tableau donne les écarts candidat moins témoin, en ms par macro-tic. La dispersion recouvre le gain sur chaque poste. Les deux essais ont été retirés. Données `sim-*.json` et `navigation-*.jsonl`.

| Colonie | Simulation | Passe faune | Planification | Progression du champ pondéré |
| --- | --- | --- | --- | --- |
| Yes | −0,289 à +0,500 | −0,156 à +0,177 | −0,030 à +0,076 | −0,027 à +0,073 |
| Les Forges | −0,778 à +0,525 | −0,196 à +0,022 | −0,021 à +0,105 | −0,102 à +0,040 |

### Worker dans Chrome WebGPU à ×6

Trois paires A/B, B/A, A/B par colonie, dans la même instance Chrome, après 5 s d’échauffement et sur 16 s par bras. Les temps sont en ms par macro-tic produit par le Worker. Le débit est mesuré au dernier tic confirmé par le client. L’actif inclut aussi le temps d’envoi et le reste de la boucle du Worker.

| Colonie et paire | Simulation | Encodage et préparation | Observation | Worker actif | Macro-tics/s confirmés |
| --- | --- | --- | --- | --- | --- |
| Yes 1 | 22,40 → 23,27 | 7,45 → 7,89 | 0,97 → 0,95 | 32,34 → 33,65 | 30,21 → 29,21 |
| Yes 2 | 22,09 → 22,26 | 7,29 → 7,77 | 0,95 → 0,93 | 31,77 → 32,47 | 30,73 → 29,97 |
| Yes 3 | 20,29 → 18,99 | 6,47 → 6,40 | 0,89 → 0,79 | 29,00 → 27,46 | 32,93 → 34,16 |
| Les Forges 1 | 23,73 → 24,20 | 6,39 → 6,46 | 1,14 → 1,19 | 33,33 → 34,04 | 28,06 → 27,21 |
| Les Forges 2 | 25,62 → 23,24 | 6,56 → 6,14 | 1,16 → 1,15 | 35,51 → 32,61 | 27,49 → 28,36 |
| Les Forges 3 | 20,83 → 20,06 | 5,41 → 5,14 | 1,01 → 0,97 | 29,06 → 27,91 | 32,67 → 34,21 |

Sur Yes, l’observation gagne 0,02 à 0,10 ms dans les trois paires. L’actif varie de −1,55 à +1,31 ms et le débit de −1,00 à +1,23 macro-tic/s. Aux Forges, l’encodage et la préparation varient de −0,42 à +0,06 ms, l’actif de −2,90 à +0,71 ms et le débit de −0,85 à +1,54 macro-tic/s. La simulation, identique dans les deux bras, varie à elle seule jusqu’à 2,38 ms au sein d’une paire des Forges. Deux autres processus Node actifs ont été observés pendant les premières paires, puis l’un des deux s’est terminé avant la dernière paire sur Yes. Toutes les fenêtres sont conservées. Elles ne démontrent pas de gain global reproductible. Les Forges reste au-dessus du budget de 27,8 ms par macro-tic dans les trois bras candidats. Données `final-*.json`.

### Exactitude

Le rejeu mixte valide les journaux de terrain et de ressources, les index de piles, le transport des humains, l’apparence naturelle et l’adoption résidente. Les 554 messages, 45 mondes confirmés et 105 événements audio de Yes coïncident. Aux Forges, les 763 messages, 39 mondes et 577 événements coïncident. Les sauvegardes finales sont identiques octet pour octet après 134 et 135 macro-tics respectivement. Avant expansion des messages, la comparaison canonique inclut aussi l’ordre des champs, le graphe des références, les bits des nombres et les octets des colonnes binaires dans 542 et 547 paquets.

La sonde exploratoire de sérialisation V8 donnait trois différences sur les ancres de Yes. Le premier paquet divergent contenait les mêmes valeurs numériques, sérialisées comme petits entiers dans un bras et comme doubles dans l’autre. La comparaison canonique avant expansion utilise une représentation commune des nombres et compare directement les octets des colonnes binaires. Les six paires Chrome donnent aussi les mêmes pixels dans la zone centrale de l’image d’ouverture en pause et le même monde initial. La conversion de Yes est identique dans les trois paires qui la rejouent.

Le typage et les 85 tests des 13 fichiers de qualification finale passent, avec un seul worker Vitest. Les groupes initiaux de publication, d’admission, de faune et de rendu avaient validé 102 tests. Le contrôle `test:presentation` passe pour le minage et l’abattage avec 44 changements de vitesse et cinq départs de contact prouvés. Le rapport est dans `tmp/test-runs/perf27-presentation-watchdog/artifacts/harvest-sync-verification.json`. Les essais retirés ont 35 tests ciblés verts, plus le cas d’expiration d’attente. La suite intégrale des anciens scénarios de promenade a été interrompue.

## `codex-perf26` · Chargement et Worker

Le témoin est `fee13fe6`, schéma 466. Chaque bras ouvre à nouveau le fichier depuis le menu de Chrome WebGPU, en pause pour le chargement et les gestes, avec le son et la musique coupés. Les paires alternent A/B et B/A dans la même instance de Chrome. Les mesures comparées n’échantillonnent pas le CPU. Les traces V8 séparées servent à attribuer les coûts.

### Préparation du rendu

Le premier profil mesure 7,9 s de préparation couleur sur Yes et 7,4 s aux Forges. Les variantes humaines et leurs ombres ajoutent respectivement 10,4 et 10,9 s. Les attentes de cession du fil pendant la compilation ne représentent que 0,18 et 0,22 s. Les variantes humaines supplémentaires rejoignent les deux traversées couleur déjà nécessaires. Les parcours restent successifs, car Three réutilise le contexte de compilation et les listes de rendu entre les deux projections. Les promesses de création des pipelines restent groupées.

La passe masquée garde la caméra, le contexte et les matériaux d’ombre natifs de Three. Elle prépare les programmes et leurs bindings sans émettre les commandes de dessin. La vraie passe suivante remplit les cartes d’ombre et enregistre les commandes résidentes. Les espèces absentes rejoignent la préparation, ombres comprises, puis sont détachées avant la vraie passe. Chaque programme de corps partage son matériau d’usure. Les géométries, les textures d’animation et les attributs d’instances restent propres à chaque espèce. Le dernier utilisateur libère le matériau.

Les quatre paires de chargement en secondes donnent **45,68 → 41,35, 45,68 → 42,45, 45,03 → 44,29 et 43,27 → 46,81** sur Yes. Aux Forges elles donnent **33,44 → 30,86, 33,33 → 38,87, 35,61 → 34,90 et 33,82 → 34,08**. L’écart médian apparié vaut −1,99 s sur Yes et −0,23 s aux Forges. Il varie de −4,33 à +3,54 s sur Yes et de −2,58 à +5,55 s aux Forges. Le gain total est variable aux Forges.

| Étape, en secondes | Yes, témoin → candidat | Les Forges, témoin → candidat |
| --- | --- | --- |
| Lecture du fichier | 0,05–0,07 → 0,04–0,10 | 0,02–0,03 → 0,02–0,03 |
| Conversion RWS | 12,34–13,54 → 12,52–14,25 | |
| Acheminement de la demande au Worker déjà lancé | 0,01–0,02 → 0,01 | 0,005–0,006 → 0,005–0,006 |
| Restauration jusqu’à l’encodage de la première publication | 2,85–3,90 → 2,56–3,21 | 6,18–6,42 → 5,46–6,86 |
| Dont validation finale | 1,19–2,10 → 1,15–1,46 | 1,16–1,67 → 1,01–1,36 |
| Encodage et envoi de la première publication | 0,37–0,58 → 0,35–0,41 | 0,37–0,46 → 0,36–0,49 |
| De l’envoi à la réception de cette publication | 0,51–1,10 → 0,61–0,74 | 0,12–0,15 → 0,12–0,13 |
| De la première publication au début de la préparation | 6,18–7,36 → 6,26–7,01 | 6,75–7,12 → 6,26–7,61 |
| Préparation de surface avant la couleur | 0,63–0,95 → 0,52–0,73 | 1,40–1,57 → 1,27–1,61 |
| Couleur dans les deux projections | 7,06–7,66 → 11,59–13,01 | 6,76–7,70 → 11,38–14,69 |
| Variantes humaines supplémentaires séparées et ombres masquées | 10,76–11,45 → 5,06–6,00 | 9,29–11,51 → 4,92–5,95 |
| Dont passe d’ombre masquée | 5,31–5,91 → 5,06–5,99 | 4,80–5,74 → 4,91–5,94 |
| Passe d’ombre finale et fin de préparation | 0,67–0,78 → 0,64–0,93 | 0,68–0,87 → 0,69–0,79 |
| Préparation du globe | 0,65–0,75 → 0,63–0,91 | 0,66–0,84 → 0,67–0,77 |
| Du globe à la première image jouable | 0,11–0,13 → 0,10–0,13 | 0,03–0,05 → 0,03–0,06 |

Le profil du témoin aux Forges attribue 3,45 s de CPU de la passe masquée à la construction des graphes de nœuds d’ombre. La suppression du dessin ne supprime pas ce travail. La couleur inclut maintenant les variantes humaines supplémentaires et les espèces absentes. Le premier affichage d’une nouvelle espèce aux Forges reste sous 30 ms de RAF dans les quatre bras candidats, après un maximum de 283,4 ms dans un bras témoin.

### Sept premiers gestes

Plages des maxima de chaque bras, en millisecondes. La tâche est le plus long `RunTask` du fil principal et le RAF est le plus long intervalle qui recouvre le geste. Les paires individuelles et les appels synchrones sont dans `chargement-*.json`.

| Geste | Yes, tâche | Yes, RAF | Les Forges, tâche | Les Forges, RAF |
| --- | --- | --- | --- | --- |
| Vue d’ensemble | 10,6–18,2 → 9,7–12,4 | 20,9–33,4 → 16,6–20,8 | 8,5–9,4 → 9,8–13,3 | 12,5–16,7 → 20,8–24,9 |
| Projection | 9,4–15,3 → 8,8–11,0 | 8,3–16,9 → 8,3–12,5 | 8,9–10,3 → 9,8–14,9 | 8,4–12,5 → 12,5 |
| Feu | 39,2–57,2 → 37,4–42,5 | 45,8–62,5 → 41,7–50,0 | 41,3–68,6 → 41,2–140,3 | 45,8–91,6 → 45,8–145,7 |
| Pluie | 28,3–35,2 → 23,9–30,5 | 33,4–79,0 → 25,0–50,0 | 35,4–42,6 → 33,8–60,8 | 41,6–58,4 → 41,6–83,3 |
| Particules d’action | 25,0–103,6 → 24,9–32,4 | 29,1–41,5 → 29,1–50,0 | 30,0–37,1 → 24,9–41,4 | 29,2–41,5 → 29,1–46,1 |
| Vêtement | 21,0–26,4 → 19,8–23,9 | 24,9–112,5 → 24,9–29,1 | 53,0–75,9 → 52,6–77,1 | 54,1–79,3 → 58,3–79,1 |
| Espèce absente | 21,0–95,1 → 19,9–23,6 | 25,1–104,1 → 20,8–29,2 | 21,4–269,7 → 22,6–26,8 | 24,9–283,4 → 24,9–29,2 |

Le feu aux Forges dans la deuxième paire est l’unique geste candidat au-dessus de 100 ms. Les deux appels synchrones de ce geste durent 0,1 ms au total. Dans les trois autres bras candidats le feu donne 41,2–45,0 ms de tâche. La météo de Yes atteint encore un intervalle de 50 ms de RAF dans deux bras candidats. La mesure inclut les lectures et la confirmation de la commande sur le fil principal.

### Conversion de Yes

Le profil de la conversion complète attribue 8,97 s à la création du monde de départ, dont 2,01 s au peuplement initial en plantes sauvages. Ses choix de regroupement occupent 1,87 s, dont 1,29 s dans le corps du choix. Le premier index en blocs, utilisé dans les quatre paires de chargement ci-dessus, conserve une recherche dans la table des plantes à chaque lecture. La conversion complète isolée donne 15,84 → 15,61, 15,55 → 15,72, 15,39 → 16,29 et 15,43 → 16,27 s. Ce premier essai est remplacé.

La version finale prépare les coordonnées et le type de chaque plante dans son bloc de 16 × 16 à l’enregistrement. La sélection examine les blocs qui croisent le voisinage utile, inclut les mêmes souches, vérifie le même rayon et trie les mêmes distances avant le tirage. Le renouvellement en partie conserve son lecteur. La validation de la carte et les contrôles du résultat de l’import restent intégraux.

Sur la carte utilisée par la conversion réelle de Yes, six paires alternées dans un seul processus après échauffement donnent **2,175 → 0,948, 2,376 → 0,910, 2,219 → 1,056, 2,331 → 0,950, 2,184 → 0,895 et 2,413 → 0,912 s** pour le peuplement initial. Le gain apparié varie de 1,16 à 1,50 s. Les positions, espèces et âges tirés et les sorties des deux générateurs pseudo-aléatoires ont le même SHA-256 dans les douze passages. La conversion complète qui a fourni ces entrées donne 15,13 → 14,78 s et produit le même texte de sauvegarde. Données `conversion-flore-c-*`.

Dans deux nouvelles paires Chrome avec cet index, la conversion seule passe de **12,550 → 11,461 s et de 12,276 → 11,472 s**. Le chargement complet passe de **42,042 → 40,352 s et de 41,263 → 41,266 s**. Les deux bras gardent l’empreinte du texte importé, du monde et des pixels d’ouverture. Le chargement natif des Forges ne fait pas appel au peuplement initial. Données `charge-final-*`.

### Worker à ×6

Le profil séparé du Worker aux Forges couvre environ 549 macro-tics. La faune compte pour 4,33 ms par macro-tic, dont 1,57 ms pour la promenade. La planification compte pour 4,00 ms, dont 1,81 ms dans le champ pondéré. La préparation des phases d’acteurs compte pour 3,03 ms, l’observation des dépendances 1,42 ms, le transport des piles dans la simulation 1,30 ms et la cuisine 1,25 ms. Les besoins pèsent 0,98 ms et la température 0,96 ms. Ces mesures incluent l’échantillonnage et servent au classement des postes.

Le prototype de calcul commun du masque de voisins, essayé sur trois paires de 240 macro-tics après 60 d’échauffement, donne des écarts de +0,79, −0,46 et −2,80 ms aux Forges, et +0,26, +0,54 et +0,27 ms sur Yes. Les deux sauvegardes sont identiques dans les six paires. Le prototype est retiré.

Les mesures suivantes isolent le candidat du stockage dans Chrome. Les deux bras ont le même rendu et la même conversion. Une fenêtre dure 16 s après 5 s d’échauffement, avec retour à la sauvegarde avant chaque bras. Les quatre colonnes du Worker sont en ms par macro-tic. L’encodage inclut la préparation de la publication et exclut le transfert. Le total actif comprend le transfert et la gestion du cycle de travail.

| Colonie et paire | Simulation | Encodage et préparation | Observation | Worker actif | Macro-tics/s confirmés |
| --- | --- | --- | --- | --- | --- |
| Yes 1 | 19,39 → 18,99 | 6,75 → 6,49 | 0,86 → 0,88 | 28,34 → 27,72 | 33,42 → 33,76 |
| Yes 2 | 20,68 → 18,25 | 6,59 → 6,20 | 0,92 → 0,85 | 29,59 → 26,61 | 32,25 → 34,49 |
| Yes 3 | 18,44 → 26,76 | 6,08 → 10,61 | 0,82 → 1,09 | 26,57 → 40,63 | 34,33 → 24,04 |
| Les Forges 1 | 20,55 → 21,28 | 6,37 → 5,34 | 0,99 → 1,03 | 29,70 → 29,47 | 32,86 → 32,83 |
| Les Forges 2 | 21,55 → 20,94 | 6,31 → 5,30 | 1,05 → 1,01 | 30,78 → 29,03 | 31,42 → 33,78 |
| Les Forges 3 | 20,80 → 21,72 | 5,27 → 5,62 | 1,00 → 1,03 | 28,84 → 30,28 | 33,59 → 31,83 |

Le débit global reste partagé entre les bras sur les deux cartes. La troisième paire de Yes ralentit à la fois sur la simulation, l’encodage et l’observation. Aux Forges les trois fenêtres candidates dépassent le budget de 27,8 ms par macro-tic. Données `worker-qual-*`.

Le candidat prétrie les destinations de stockage pour tous les articles et partage les listes d’admission entre états de piles quand les filtres le permettent. Avec 240 macro-tics mesurés après 60 d’échauffement, le temps de `planWork` en ms par macro-tic donne **1,995 → 1,858, 2,056 → 1,774 et 1,996 → 1,781** sur Yes. Aux Forges il donne **2,900 → 3,052, 2,965 → 3,097 et 2,947 → 2,936**. Les sauvegardes sont identiques dans les six paires. Le gain isolé sur Yes ne se confirme pas aux Forges. Le candidat est retiré. Données `stockage-*`.

### Première pluie sur Yes

Dans les deux traces V8 supplémentaires, les plus longues tâches du témoin durent 33,9 et 32,8 ms. `syncNativeGuidance` en occupe 27,1 et 26,2 ms. Dans la première, la lecture de Conseils occupe 17,0 ms, dont 5,4 pour les places civiles et 4,6 pour la recherche. Dans les bras avec le rendu et l’import retenus, les plus longues tâches durent 27,9 et 28,3 ms. L’admission du monde avant le rendu en occupe 21,4 et 21,2 ms. Les intervalles RAF passent de 50,0 et 45,8 à 33,3 et 33,4 ms dans cette série instrumentée. Les bras sans échantillonnage atteignent encore 50 ms.

Un essai rend paresseuse la lecture des places civiles, en gardant le même calcul de cardinalité et les mêmes sections de Conseils. Dans le banc isolé de huit paires, les places civiles prennent 1,26–1,55 → 1,16–1,39 ms sur Yes et 6,81–7,33 → 5,99–7,08 ms aux Forges. Dans les deux paires Chrome de Yes avec une lecture de Conseils explicitement déclenchée pendant la pluie, le RAF donne 62,5 → 37,5 et 41,8 → 37,5 ms. La tâche maximale donne 36,5 → 23,7 et 25,0 → 34,1 ms. La lecture complète à ce geste passe de 7,1 à 16,2 et de 8,4 à 15,9 ms. Les lectures répétées du même monde donnent des médianes de 4,20 → 4,10 et 4,20 → 4,40 ms. Le gain visé sur la lecture de Conseils de Yes ne se reproduit pas. L’essai est retiré. Données `pluie-*` et `conseils-places-paires.json`.

### Contrôles

Le rejeu strict sur Yes compare 45 mondes confirmés, 554 messages et 105 événements audio sur 134 macro-tics. Aux Forges il compare 39 mondes, 763 messages et 577 événements audio sur 135 macro-tics. Les mondes, les messages, l’audio et les sauvegardes finales concordent. Les paires Chrome gardent la même empreinte du monde d’ouverture, du monde après les sept gestes, et des captures centrales, du vêtement et de la nouvelle espèce quand capturés. Données `qualification-*`, `chargement-*` et `charge-final-*`.

Le typage et les groupes Vitest voisins à un seul Worker passent pour le rendu, la faune, les acteurs, les surfaces, la flore, les phases, le clone natif, les ressources et Conseils. Le fichier `rws-import.test.ts` a deux échecs identiques sur `fee13fe6` et le candidat. Les attentes sont encore le pantalon en laine de muffalo et la ligne de rapport « adapté » pour `WoolSheep`. Le résultat actuel importe le pantalon en laine de mouton. Données `tests26-*`, `voisins26-*`, `rws-base.log` et `typecheck-retained.log`.

Les mesures et preuves brutes sont dans `tmp/perf-20261202/perf26/`. Le SHA-256 du fichier `Yes.rws` de départ concorde avant et après qualification. Les builds et l’import de travail ont été retirés. C: dispose de 17,34 Gio libres après nettoyage.

## `codex-perf25` · Vêtements, premiers effets et surfaces

Le témoin est `145345f6`. Chaque bras repart du fichier choisi dans le client Chrome WebGPU, en pause, sans son ni musique. Les paires alternent A/B puis B/A. Les gestes déclenchent de vraies commandes du Worker depuis le mode développeur de la partie. Le maximum de tâche provient des événements `RunTask` du fil principal et le maximum d’image des intervalles RAF qui recouvrent le geste. Les profils V8 servent à l’attribution des coûts. Les fenêtres comparées désactivent l’échantillonnage V8.

### Premier vêtement

L’ajout du premier chapeau aux Forges passe 248,92 ms dans l’extension du modèle humain lors du profil V8. La construction du modèle prend 161,92 ms, dont 120,52 ms pour les traits des faces. Le rattachement du corps prend 87,01 ms, dont 67,43 ms pour la géométrie d’usure. Aucun appel synchrone à `createRenderPipeline` n’apparaît pendant ce geste.

Le chargement prépare un seul modèle de chapeaux, détaché, et sa géométrie d’usure si l’effet est actif. La première utilisation promeut ce modèle avec les mêmes flux d’instances, les mêmes indices et les mêmes traits. Une autre extension libère le modèle préparé avant de demander son propre budget.

| Colonie | Tâche maximale témoin → candidat, ms | RAF maximale témoin → candidat, ms | Chargement témoin → candidat, s |
| --- | --- | --- | --- |
| Yes | 34,4 → 34,2 et 21,7 → 28,0 | 41,7 → 37,5 et 25,0 → 33,3 | 46,44 → 44,93 et 44,04 → 43,34 |
| Les Forges | 211,4 → 56,9 et 221,6 → 57,7 | 212,5 → 58,4 et 220,9 → 58,1 | 36,94 → 34,81 et 33,66 → 34,18 |

Ces deux paires par colonie comprennent aussi la lecture de la croissance résidente dans Conseils. Le code du vêtement se déclenche aux Forges et le profil isole le coût de la construction du modèle. La dispersion des chargements ne permet pas de chiffrer isolément le surcoût de sa préparation. Les quatre paires conservent le monde d’ouverture et les pixels de la zone centrale. Données `tmp/perf-20261202/perf25/profil-*` et `gestes-*`.

### Premier feu

Dans les profils V8, le feu déclenche surtout la confirmation d’une publication. Elle occupe 37,4 ms sur Yes et 45,0 ms aux Forges dans des tâches de 47,5 et 72,6 ms. L’application graphique compte pour 19,4 et 28,4 ms. Les postes incluent l’admission des propriétaires, l’application des acteurs et les effets des structures. Les compilations synchrones observées durent au plus 0,1 ms par appel.

La compilation initiale inclut désormais le feu au sol, même lorsqu’il est absent. L’application des effets utilise les structures et axes de porte déjà préparés par le contexte de surface. La liste inclut la fermentation, la géothermie et les mèches explosives. Une comparaison dont les clés suivent l’ordre des effets d’origine évite les reconstructions déclenchées par un ordre différent. Les entrées publiques conservent le parcours exhaustif.

| Colonie | Tâche maximale témoin → candidat, ms | RAF maximale témoin → candidat, ms | Appels synchrones au geste |
| --- | --- | --- | --- |
| Yes | 75,4 → 39,1 et 77,7 → 36,9 | 87,4 → 45,8 et 91,6 → 41,6 | 2 → 0 et 2 → 0 |
| Les Forges | 101,0 → 54,3 et 67,3 → 42,9 | 125,1 → 58,4 et 70,7 → 45,9 | 4 → 1 et 2 → 1 |

Ces mesures incluent les autres changements du candidat. La série précédente, avec la seule lecture résidente de Conseils et la préparation du vêtement, ramenait déjà le premier feu à 41,7–43,7 ms sur Yes et à 52,1–52,6 ms aux Forges. La préparation du feu réduit le nombre d’appels synchrones au geste, tandis que le gain CPU propre aux effets reste confondu avec la dispersion entre séries. Données `gestes-complets-*`.

### Première pluie et autres gestes

Le profil de la première pluie attribue 41,6 ms sur Yes et 55,0 ms aux Forges au calcul annuel de la lumière des cultures par la fiche Conseils. Le calcul se produit lorsque le jeu attire pour la première fois l’attention sur une notion. Il peut aussi tomber lors d’un autre premier geste. Le calcul des places de couchage compte encore 21,6 ms dans cette lecture aux Forges. Conseils lit désormais l’observation résidente exacte de croissance, même valeur Float64 que le calcul de la plante au tic confirmé. Il conserve les autres conditions de récolte et utilise le lecteur historique si l’observation manque.

Pour chaque geste, les deux plages agrègent les deux bras d’une même série. Les paires individuelles restent dans les traces.

| Geste | Yes, tâche puis RAF témoin → candidat, ms | Les Forges, tâche puis RAF témoin → candidat, ms |
| --- | --- | --- |
| Vue d’ensemble | 9,6–11,3 → 10,4–13,7 et 20,8–20,9 → 12,4–20,9 | 10,9–16,3 → 9,4–10,6 et 20,8–29,1 → 16,7–20,9 |
| Projection | 9,8–10,8 → 8,5–13,7 et 8,4 → 8,4–12,4 | 14,6–15,6 → 10,0–11,0 et 16,7–16,8 → 12,5 |
| Feu | 75,4–77,7 → 36,9–39,1 et 87,4–91,6 → 41,6–45,8 | 67,3–101,0 → 42,9–54,3 et 70,7–125,1 → 45,9–58,4 |
| Pluie | 26,6–27,3 → 24,4–35,8 et 29,1–33,3 → 37,5–49,9 | 38,5–87,8 → 29,2–40,2 et 41,6–108,3 → 58,2–58,3 |
| Particules d’action | 32,3–32,6 → 27,7–31,0 et 37,4–37,6 → 33,2–37,4 | 27,6–29,9 → 27,9–34,5 et 29,1–33,3 → 29,2–37,4 |
| Chapeau | 21,0–22,1 → 22,4–24,8 et 25,0 → 29,2–29,3 | 202,2–212,1 → 61,0–61,8 et 204,2–212,6 → 62,5–62,7 |
| Espèce absente | 26,6–86,7 → 22,1–27,2 et 33,4–95,7 → 24,9–29,2 | 176,9–184,9 → 25,8–28,0 et 25,0 → 25,1–29,2 |

Sur Yes, les deux RAF de pluie augmentent dans cette série. Les plus longues tâches de pluie baissent dans les deux paires des Forges. Certains appels de pipeline de moins de 0,1 ms apparaissent au relevé de pluie plutôt que de feu sur Yes. Les maxima de tâche du témoin au début du geste de faune aux Forges ont été relevés après une capture intermédiaire. Les RAF de faune restent comparables. Le gain qualifié pour le vêtement concerne le modèle de chapeaux mesuré aux Forges. Les deux paires complètes gardent les mêmes pixels à l’ouverture et autour du colon après le chapeau, le même texte de Conseils et le même monde après les gestes. Le chargement complet passe de 41,42–44,19 à 39,97–42,41 s sur Yes et de 33,60–33,85 à 34,69–34,80 s aux Forges.

La lecture isolée de Conseils juste après chargement, avant les gestes ou la reprise du jeu, passe de 54,1 à 14,3 et de 55,9 à 14,0 ms sur Yes. Aux Forges, elle passe de 68,9 à 22,8 et de 70,0 à 27,6 ms. Le contenu intégral de la fiche concorde dans chaque paire. Le gain porte sur le calcul déclenché à froid.

### Teintes de l’herbe sous les traces à ×6

Le répertoire des teintes garde les plages de chaque cellule tant que leurs données restent valides. Une modification recalcule les cellules couvertes par l’ancien et le nouveau bloc de trace. Les cellules touchées gardent l’ordre des traces et les douze valeurs Float32 par occurrence. Un changement de limites, un changement d’ordre des blocs survivants ou un excès de plages inutilisées déclenche le compactage complet. Le répertoire GPU est marqué seulement si une cellule change de plage. Les textures marquées sont encore transférées en entier par Three.js. Le nombre de blocs est parcouru pour comparer leurs identités, puis seules les cellules touchées sont réécrites.

Les mesures suivantes portent sur des fenêtres de 16 s après 5 s à ×6, avec rechargement à chaque bras. Le total inclut l’admission et l’application des ancrages et des phases, y compris les tentatives d’admission. La colonne « phase » mesure l’application graphique seule.

| Colonie et paire | Teintes par phase, ms | Application d’une phase, ms | Fil d’affichage, ms/s | Macro-tics/s |
| --- | --- | --- | --- | --- |
| Yes 1 | 3,30 → 0,28 | 34,37 → 38,90 | 182,15 → 171,75 | 30,13 → 30,46 |
| Yes 2 | 4,17 → 1,52 | 33,50 → 38,82 | 177,53 → 170,77 | 29,78 → 31,34 |
| Les Forges 1 | 4,72 → 0,67 | 46,53 → 42,61 | 96,79 → 85,73 | 28,72 → 28,57 |
| Les Forges 2 | 2,61 → 0,63 | 44,60 → 38,92 | 92,96 → 93,34 | 31,83 → 30,30 |
| Les Forges 3 | 2,44 → 0,70 | 40,67 → 37,68 | 93,88 → 89,72 | 32,05 → 32,21 |

Les plages directes prennent en charge les 9 modifications mesurées sur Yes et les 26 des Forges. L’application d’une phase baisse de 3,0 à 5,7 ms aux Forges. Sur Yes le temps des ressources varie de 6,9–8,9 à 11,9–12,8 ms par phase et l’application totale d’une phase augmente dans les deux paires. Le fil d’affichage cumulé baisse de 6,8 à 10,4 ms/s sur Yes et donne des écarts de −11,1, +0,4 et −4,2 ms/s aux Forges. Le débit aux Forges reste dans la dispersion et n’atteint pas 36 macro-tics/s. Données `phases-*`.

Aux Forges, l’admission d’une phase passe de 55,0–59,2 à 52,0–53,8 ms. L’application d’un ancrage passe de 47,4–50,3 à 39,0–44,4 ms. L’admission d’un ancrage fluctue de 52,1–54,7 à 47,0–65,6 ms. Les six scripts Worker ont les mêmes empreintes dans les deux builds. L’admission des ancrages reste le plus gros coût individuel aux Forges.

Sur les deux colonies en pause, Chrome WebGPU affiche la même capture autour d’une trace dont la teinte vient de changer, après écriture par plages puis après compactage intégral à partir des mêmes pièces. La sonde vérifie que la première écriture garde le répertoire résident et que le second passage le reconstruit. Le test compare aussi tous les enregistrements et l’ordre des mélanges pour des insertions, suppressions, déplacements et changements de limites. Données `pixels-filth-*`.

### Ancrages supplémentaires sur Yes dans perf24

La reprise de `19fcb035` face à `145345f6` retrace les décisions du Worker et le type réellement envoyé, avant le comptage graphique. Les six scripts Worker concordent octet pour octet. Les deux nouvelles paires passent de 47 à 49 puis de 46 à 49 émissions d’ancrages imposés. Les échéances calmes de ces fenêtres passent toutes sous forme de phases qui gardent l’ancrage graphique. Sur le même intervalle de tics Core, les ancrages imposés passent de 46 à 46 et de 46 à 48. Dans la seconde paire, le voisinage des tics 12 307 700 à 12 307 720 montre un envoi au milieu côté témoin et deux envois autour côté candidat. Les demandes rapprochées peuvent se rejoindre dans le budget mural de 20 ms du Worker.

Les applications graphiques passent de 49 à 48, puis de 44 à 49. Dans la seconde paire, les appels d’admission augmentent de trois. Les deux autres applications correspondent à la variation de l’écart entre compteurs d’admission et d’application aux bords des fenêtres. La première paire avance de 33,74 à 34,83 macro-tics/s et applique un ancrage de moins. Dans la seconde, elle avance de 32,47 à 32,76. La progression, le regroupement des demandes imposées et le décalage entre émission, admission et application expliquent les écarts observés. Données `ancrages-*` et `workers-contexte.json`.

### Contrôles

Le rejeu strict a vérifié 45 mondes confirmés, 554 messages et 105 événements audio sur 134 macro-tics de Yes. Aux Forges, il en a vérifié 39, 763 et 577 sur 135 macro-tics. Les sauvegardes finales concordent octet pour octet et le fichier `Yes.rws` garde le même SHA-256 avant et après l’import. Données `qualification-*` et `yes-rws-hash.json`.

Le typage final passe. Les groupes Vitest à un seul Worker couvrent le modèle humain, l’usure, l’animation et les effets, les Conseils, la faune, les acteurs, les phases, le clone natif, les ressources, les traces et le cycle de vie du rendu. La transaction de surface, la préparation coordonnée et ses remplacements sont également vérifiés. Journaux `tests-*`, `verification-tests-*`, `texture-final.log` et `typecheck-final.log`.

## Schéma 466 · `codex-perf24` · Chargement et premiers gestes

Le témoin est `af6f4d4f`. Les deux bras chargent une seule carte dans Chrome WebGPU en mode normal, son et musique coupés. Chaque bras repart du fichier choisi dans le menu. Yes emprunte le véritable parcours d’import RimWorld et Les Forges celui d’une sauvegarde normale.

### Préparation de la première carte

Le profil V8 du témoin a retrouvé deux compilations générales. La première transaction de surfaces préparait déjà la scène aux deux projections. La préparation de démarrage repassait aussitôt sur les deux projections et y ajoutait les variantes de distance, les corps, les ombres et les producteurs masqués. Le candidat garde la publication, la validation et la mise en GPU des surfaces de la transaction puis confie la compilation à la préparation complète, derrière l’écran de chargement. Les cargaisons préparées restent en place entre ces passes et le menu natif évite de reconstruire son équivalent HTML masqué.

| Du choix du fichier à la première image jouable | Témoin | Candidat | Écarts appariés |
|---|---:|---:|---:|
| Yes, trois paires | 48,37–49,94 s | 44,86–47,27 s | −2,68 / −4,71 / −2,04 s |
| Les Forges, trois paires | 36,28–39,62 s | 33,40–36,97 s | −2,65 / −3,17 / −2,89 s |

| Étapes en secondes, médiane des trois passages | Yes A → B | Les Forges A → B |
|---|---:|---:|
| Lecture du fichier | 0,05 → 0,05 | 0,03 → 0,02 |
| Conversion de Yes | 13,91 → 13,70 | |
| Démarrage du Worker | 1,01 → 1,00 | 0,81 → 0,85 |
| Lecture JSON | 0,07 → 0,06 | 0,06 → 0,07 |
| Validation finale | 0,96 → 0,92 | 1,19 → 1,31 |
| Requête Worker à la publication, validation comprise | 2,85 → 2,92 | 6,39 → 6,61 |
| Publication à la réception par l’affichage | 1,28 → 1,28 | 0,53 → 0,56 |
| Réception au début de l’application | 2,49 → 2,12 | 3,59 → 2,87 |
| Application initiale avant la préparation | 5,23 → 5,23 | 4,43 → 4,31 |
| Surfaces avant le passage couleur | 8,86 → 0,61 | 8,64 → 1,30 |
| Couleurs aux deux projections | 1,71 → 7,47 | 1,68 → 7,43 |
| Variantes d’acteurs et ombres | 11,61 → 11,37 | 10,89 → 10,57 |
| Fin des ombres à la première image | 0,87 → 0,81 | 0,81 → 0,77 |

L’attente des compilations WebGPU, comprise dans les étapes ci-dessus, passe de 4,24 à 1,88 s sur Yes et de 4,01 à 1,71 s aux Forges. Une paire exploratoire prise avant la série donne +1,80 s sur Yes et −11,09 s aux Forges. Les trois paires de qualification ont chacune la même empreinte du monde et les mêmes pixels dans la zone centrale d’ouverture. Les six conversions de Yes ont la même empreinte intégrale. Données `tmp/perf-20261202/perf24/debut-*`, `plein-*` et `usages-*`.

### Premiers gestes après ouverture

Une paire instrumentée supplémentaire exécute les gestes en pause après chaque rechargement. Les actions de test passent par le Worker de simulation et le client attend la soumission graphique du résultat. La trace Chrome donne la tâche maximale du fil principal entre le geste et la stabilisation du dessin. Les intervalles `requestAnimationFrame` donnent la durée maximale entre deux images.

| Premier geste | Yes, tâche A → B | Yes, intervalle A → B | Les Forges, tâche A → B | Les Forges, intervalle A → B |
|---|---:|---:|---:|---:|
| Zoom vers la vue d’ensemble | 10,8 → 9,3 ms | 16,6 → 16,7 ms | 13,4 → 10,3 ms | 12,5 → 12,5 ms |
| Changement de projection | 9,7 → 9,1 ms | 8,3 → 8,4 ms | 12,2 → 11,4 ms | 12,5 → 8,4 ms |
| Feu au sol | 57,1 → 40,5 ms | 62,6 → 45,9 ms | 98,4 → 80,9 ms | 70,8 → 58,3 ms |
| Pluie | 67,8 → 67,9 ms | 83,2 → 87,5 ms | 29,3 → 26,8 ms | 33,3 → 29,2 ms |
| Particules d’action | 29,1 → 26,6 ms | 33,3 → 33,3 ms | 32,1 → 26,4 ms | 33,3 → 25,0 ms |
| Nouveau vêtement | 20,7 → 24,7 ms | 25,0 → 29,2 ms | 201,2 → 198,1 ms | 204,2 → 200,2 ms |
| Première espèce absente au chargement | 20,9 → 21,7 ms | 29,0 → 29,2 ms | 25,5 → 26,4 ms | 25,0 → 29,2 ms |

Sur les sept gestes, les deux bras font chacun trois appels synchrones à `createRenderPipeline`, pendant le feu ou la pluie. Les appels eux-mêmes durent au plus 0,1 ms sur Yes. Le changement de vêtement aux Forges occupe environ 200 ms, sans appel synchrone à `createRenderPipeline` dans les deux bras. Les traces complètes sont dans `tmp/perf-20261202/perf24/gestes-*`. La série qui mesure le chargement seul a exécuté les mêmes gestes, mais sa sélection initiale des catégories Chrome ne capturait pas les tâches principales.

La faune absente conserve le préchauffage hors scène du témoin. Le cas instrumenté fait apparaître un yak absent à l’ouverture.

### Fabriques épinglées du projet daylight-night

Le premier HEAD de ce lot contient déjà `fe65932b`. Ce commit réépingle le corps courant de `createCoreMovement297` après les modifications `f4121dc5` et `915a22c1` réunies dans l’historique par `e4592123`. Il met aussi à jour l’empreinte du corps précédent en fins de ligne LF. Les corps historiques complet et sélectionné ont leurs empreintes antérieures. Le projet `daylight-night` exécute les quatre cas de `tests/daylight-speed-engine-v492.test.ts` avec `--maxWorkers=1` et réussit. Relevé `tmp/perf-20261202/perf24/daylight.log`.

### Exactitude des témoins

Le rejeu strict sur le témoin et le candidat compare 45 mondes confirmés, 554 messages et 105 événements audio sur 134 macro-tics de Yes. Aux Forges, il compare 39 mondes, 763 messages et 577 événements audio sur 135 macro-tics. Les deux sauvegardes finales concordent octet pour octet avec leur témoin. Le SHA-256 du fichier `Yes.rws` était identique avant et après l’import en ligne de commande. Données `tmp/perf-20261202/perf24/qualification-*`.

### Application des phases à ×6

Le témoin des phases contient le nouveau chargement. Sur deux paires par colonie, le premier essai demandait que toute la phase se réduise à des changements de taille. Le raccourci a été refusé pour les 26 phases examinées. Aux Forges, le poste Ressources prenait 8,88 et 9,50 ms par application dans le témoin, puis 10,07 et 9,75 ms dans le candidat. Cette première version a été écartée. Données `tmp/perf-20261202/perf24/ressources-*`.

Le candidat retenu décide par groupe spatial. Le journal d’apparence et l’index de scène doivent certifier le même prédécesseur. Un groupe peut alors réécrire seulement les plages des ressources qui changent de taille quand ses membres, leurs identités et leurs plages affichées restent identiques. Une naissance, un départ ou un changement de support fait reprendre le chemin complet pour les groupes concernés. L’ordre de soumission des plages et les bornes restent identiques, y compris dans un même message qui fait grandir un arbre et retire une plante d’un autre groupe. Le test compare les sommets, les indices et les bornes aux résultats du parcours complet.

| Colonie et paire à ×6 | Ressources par phase | Application par phase | Affichage cumulé | Macro-tics/s |
|---|---:|---:|---:|---:|
| Yes 1 | 8,33 → 7,43 ms | 38,90 → 37,23 ms | 190,32 → 198,73 ms/s | 29,35 → 29,98 |
| Yes 2 | 12,32 → 6,97 ms | 43,67 → 34,53 ms | 191,94 → 194,96 ms/s | 29,12 → 29,56 |
| Les Forges 1 | 8,96 → 7,00 ms | 55,32 → 54,95 ms | 110,03 → 107,82 ms/s | 28,10 → 27,90 |
| Les Forges 2 | 8,58 → 5,51 ms | 52,96 → 47,10 ms | 110,29 → 96,58 ms/s | 24,71 → 28,10 |

Les mesures d’affichage additionnent admission et application des ancrages et des phases. Aux Forges, 24 puis 28 groupes passent par les plages directes au cours de neuf phases dans chaque bras candidat. Sur Yes le raccourci ne se déclenche pas dans ces fenêtres. Le temps d’affichage cumulé y augmente de 3,02 à 8,41 ms/s, avec davantage d’ancrages appliqués et 0,44 à 0,63 macro-tic/s supplémentaire. La série établit un gain dans l’application des ressources aux Forges. La mesure du débit global reste dispersée. Les quatre paires conservent les mêmes pixels d’ouverture. Données `tmp/perf-20261202/perf24/plages-*`.

Les mesures suivantes isolent l’encodage des teintes d’herbe sous les traces. La réutilisation des valeurs flottantes des blocs réduit ce poste sur Yes (4,50 → 3,60 et 5,47 → 3,45 ms par phase), tandis que l’affichage cumulé y augmente de 18,97 et 27,55 ms/s et le débit perd 1,89 et 6,37 macro-tics/s. Aux Forges, l’encodage prend 4,13 → 4,17 et 3,07 → 3,31 ms. Le répertoire des cellules et la texture des enregistrements restaient reconstruits à chaque modification. L’essai a été retiré malgré ses textures et cellules strictement identiques dans les tests. Données `tmp/perf-20261202/perf24/teintes-*`.

### Contexte des surfaces

Le contexte repartait d’une lecture complète dès que le journal d’ordinaux stables ne suffisait plus. Sur une liste scellée par le propriétaire natif, la préparation relit les propriétaires mutables, puis prend les écritures, retraits et ajouts du journal de la collection. Les captures des survivants immuables gardent leur ordre. Le parcours exhaustif reste le chemin de lecture des listes publiques et des changements d’ordre sans preuve. Le test vérifie les ordinaux du propriétaire mutable, le retrait d’une ligne au milieu de la liste et l’ajout à la fin, ainsi que l’ordre transmis à la préparation des supports.

| Colonie et paire à ×6 | Lignes de structures lues dans la fenêtre | Contexte par phase | Affichage cumulé | Macro-tics/s |
|---|---:|---:|---:|---:|
| Yes 1 | 1 980 → 1 986 | 0,38 → 0,33 ms | 182,64 → 186,83 ms/s | 29,14 → 30,29 |
| Yes 2 | 1 920 → 2 057 | 0,50 → 0,37 ms | 181,80 → 192,39 ms/s | 30,11 → 30,34 |
| Les Forges 1 | 105 945 → 1 208 | 4,22 → 2,32 ms | 114,50 → 103,68 ms/s | 24,75 → 26,13 |
| Les Forges 2 | 98 341 → 1 209 | 3,84 → 2,63 ms | 96,13 → 96,90 ms/s | 27,27 → 28,35 |

Le témoin de ces deux paires par colonie contient déjà le redimensionnement des ressources. Le coût local du contexte baisse de 1,21 à 1,90 ms par phase aux Forges. Pour le fil d’affichage entier, les écarts appariés de −10,82 et +0,77 ms/s aux Forges et de +4,19 et +10,59 sur Yes ne démontrent pas un gain commun. Les deux fenêtres candidates de Yes appliquent davantage d’ancrages, avec respectivement 3,06 et 3,18 ancrages/s contre 2,98 et 2,87. Les six scripts Worker ont des SHA-256 identiques dans les deux builds. Les quatre paires conservent les mondes et les pixels d’ouverture. Le typage et les 37 tests du groupe contexte, structures et transactions de surface passent, ainsi que les groupes de préparation du rendu, faune, acteurs, ressources et phases. Données `tmp/perf-20261202/perf24/contexte-*` et `validation-*.log`.

La vérification native de présentation a consommé plus de 180 s. Le lanceur a expiré après le minage. La relance directe du même banc a conservé les durées, les changements de vitesse et les assertions. Le minage et la coupe sont qualifiés, avec 21 199 intervalles d’image, 44 changements de vitesse et aucune occupation solide. Données `tmp/perf-20261202/perf24/presentation.log`, `presentation-direct.log` et `presentation-direct.json`.

## Schéma 466 · `codex-perf23` · Première image jouable et phases graphiques

**Intégration (3 décembre) :** seuls les deux changements à ×6 sont intégrés : pages statiques conservées et niveaux d’étagère par cases modifiées. Le ciblage de la caméra d’ouverture, qui gagnait 4 à 8 s de chargement, n’est pas intégré. Il ne préparait plus l’autre projection, la vue d’ensemble ni les effets encore cachés, comme le feu, les particules, les bulles ou la pluie. Leur compilation tomberait alors en pleine partie, au premier usage. Le lot suivant doit garder ce gain sans reporter de compilation sur une image de jeu.

Témoin `85bf74d1`. Les profils de départ dans `tmp/perf-20261202/perf23/debut-*` utilisent le chargement normal de la sauvegarde des Forges et le parcours d’import de Yes. Chrome utilise WebGPU avec les réglages graphiques usuels et le son coupé. Les profils V8 servent à attribuer les coûts. Les séries alternées rechargent la sauvegarde à chaque bras, avec une seule carte ouverte et les mêmes ressources publiques servies aux deux bras.

| Profil de départ | Yes | Les Forges |
|---|---:|---:|
| Choix du fichier → première image jouable | 46,18 s | 40,78 s |
| Réception → début de l’application de la carte | 2,29 s | 3,53 s |
| Application initiale avant la préparation | 4,52 s | 4,60 s |
| Préparation après l’application | 22,58 s | 25,37 s |

La réception mobilise notamment l’admission résidente (environ 1,39 s sur Yes et 1,71 s aux Forges) et la restauration de la géographie (0,96 et 1,06 s). L’application initiale construit notamment les acteurs et leurs cargaisons (1,23 à 1,30 s), les ressources (0,76 à 0,98 s) et la peinture du terrain (0,40 à 0,42 s). La préparation derrière le chargement lance une première compilation à la transaction de surfaces, puis la préparation de la scène, des variantes humaines et des ombres. Sur les Forges, la période des variantes humaines et de leurs ombres occupe 12,20 s sur le passage profilé, dont environ 4 s dans un dessin d’ombre masqué.

Le lancement natif conserve la transaction des surfaces. Il cible la caméra d’ouverture pour la compilation générale de couleur et laisse les variantes de couleur supplémentaires à la compilation ordinaire au premier usage. L’essai qui retirait aussi le préchauffage des ombres humaines modifiait deux pixels sur le bord d’un colon de Yes. Deux chargements témoins ont donné les mêmes pixels. La soumission d’ombre canonique rétablit le SHA-256 du témoin. Le lancement écarte le préchauffage spéculatif des espèces absentes. Le globe est préparé pendant la pause, après l’ouverture de la carte. Une ouverture immédiate utilise le même globe, préparé à la demande. L’interface native saute la construction du panneau monde historique masqué à l’acceptation.

### Chargement, trois paires alternées

| Choix du fichier → première image jouable | Paire 1 A → B | Paire 2 A → B | Paire 3 A → B |
|---|---:|---:|---:|
| Yes, import RWS | 53,48 → 48,93 s | 55,48 → 48,12 s | 50,19 → 41,60 s |
| Les Forges, chargement natif | 41,46 → 36,58 s | 43,83 → 38,81 s | 38,84 → 34,58 s |

| Étape, médiane [étendue], en secondes | Yes A → B | Les Forges A → B |
|---|---:|---:|
| Lecture du fichier | 0,07 [0,05–0,07] → 0,08 [0,07–0,08] | 0,03 [0,03–0,03] → 0,03 [0,03–0,04] |
| Conversion RWS après lecture | 15,06 [14,99–15,41] → 14,15 [13,04–15,48] | — |
| Worker simulation prêt, depuis le choix du fichier | 0,17 [−0,44–0,28] → 0,18 [−0,29–0,19] | −0,31 [−0,32–−0,26] → −0,24 [−0,34–0,17] |
| Parsing JSON de la dernière save | 0,08 [0,06–0,08] → 0,08 [0,07–0,08] | 0,08 [0,07–0,08] → 0,07 [0,06–0,08] |
| Validation finale | 1,41 [1,38–1,53] → 1,33 [1,26–1,51] | 1,33 [1,18–1,58] → 1,65 [1,35–2,02] |
| Encodage et première publication côté Worker | 0,46 [0,39–0,60] → 0,43 [0,39–0,54] | 0,44 [0,40–0,59] → 0,51 [0,44–0,74] |
| Choix → réception de la première publication | 20,57 [20,24–21,05] → 19,97 [17,60–20,63] | 8,20 [7,31–8,85] → 8,82 [8,22–9,42] |
| Réception → début d’application | 2,81 [2,58–3,01] → 2,17 [2,07–2,30] | 3,88 [3,87–3,94] → 3,04 [2,85–3,08] |
| Application de la carte | 5,65 [4,72–5,85] → 5,57 [4,82–6,04] | 4,59 [4,46–4,88] → 5,17 [4,53–5,44] |
| Préparation après application | 23,40 [21,43–25,09] → 19,70 [16,87–20,45] | 23,91 [22,39–25,36] → 20,01 [18,31–20,82] |
| Dont attentes des pipelines GPU | 4,49 [4,00–4,90] → 2,49 [2,08–2,49] | 4,71 [4,36–4,95] → 2,45 [2,01–2,66] |
| Globe derrière le chargement | 0,81 [0,72–0,85] → 0 | 0,77 [0,75–0,81] → 0 |
| Fin de préparation et de préchauffage → première image | 0,13 [0,11–0,14] → 0,16 [0,15–0,17] | 0,04 [0,04–0,05] → 0,09 [0,07–0,10] |

Les étapes se recouvrent. Un Worker prêt avant le choix du fichier donne un temps négatif. Le délai entre la réception et la préparation recule de 0,32 à 0,79 s sur Yes et de 0,28 à 0,95 s aux Forges. La préparation des ombres et la construction des objets de la première carte restent les principaux postes graphiques. Les images d’ouverture comparées font 708 × 590 pixels, hors interface. Les six paires donnent les mêmes octets PNG, la même empreinte du World affiché et, sur Yes, la même empreinte du texte converti. Série brute `tmp/perf-20261202/perf23/visible-*`.

Dans le candidat, la partie variantes humaines et ombres dure encore 10,71 à 12,79 s sur Yes et 10,89 à 13,04 s aux Forges. Le suivi du temps par étape commence plus tôt dans B puisque la compilation générale quitte la transaction de surfaces. Les attentes GPU sont incluses dans le temps de préparation. Les variantes différées peuvent compiler au premier changement de projection ou d’apparence.

### Essais écartés sur les phases

Le cache des mots de pigmentation a produit les mêmes textures. Sur cinq paires Node avec les pièces issues de 1 409 traces de Yes et de 4 173 traces des Forges, il fait passer le coût médian de 2,45 à 2,74 ms par mise à jour sur Yes et de 3,74 à 3,72 ms aux Forges. Le banc modifie l’épaisseur d’une trace à la fois et reconstruit les mêmes textures dans les deux bras. La disposition compacte des texels reste à refaire quand un dépôt change la répartition des pièces. Le cache a été retiré.

Le filtrage des changements de cargaisons par le journal a également été retiré. Aux Forges, son poste varie de 0,22 à 0,33 ms dans le témoin et de 0,31 à 0,42 ms dans le candidat. Trois paires du candidat qui combinait ces deux essais avec les supports et les pages statiques figurent dans `tmp/perf-20261202/perf23/sections-*`. Le coût d’affichage des Forges y baisse de 7,49 à 30,79 ms/s selon la paire, avec des écarts de débit de −3,99 à +4,00 macro-tics/s. La cadence et le travail constaté varient assez pour justifier une nouvelle série sur les deux changements conservés.

### Application graphique à ×6

Quand la géométrie confirme l’absence d’étagère, le contexte de surface des piles passe directement aux supports de sol. Aux Forges, la carte chargée compte 1 778 piles et zéro étagère. Avec des étagères, le journal des piles limite le calcul des niveaux aux cases dont les membres changent. La projection des piles reçoit les seuls identifiants dont le support a changé si sa révision précédente correspond. Une lecture sans cette preuve recalculera les supports à partir du monde confirmé.

La réconciliation des groupes statiques contrôle les versions des matériaux, indices et attributs, ainsi que l’ordre, les masques et les bornes de chaque page. Une page identique garde ses plages et ses liens d’upload. La réconciliation continue de reconstruire les pages dont les sources changent. Un contrôle de portée partielle continue de forcer la copie des écritures non couvertes.

Sur les sept pages statiques des Forges en pause, deux paires alternées isolent les appels à géométrie identique. Huit blocs de 80 appels par bras donnent 0,569 → 0,226 ms puis 0,338 → 0,214 ms par appel. Les étendues par bras sont respectivement 0,329–0,660 → 0,191–0,329 ms et 0,299–0,405 → 0,190–0,283 ms. Ce contrôle mesure le cas stable, hors fenêtre de jeu à ×6. Données `noyaux-forges-*`.

La série `sections-retenues-*` isole ces deux modifications dans le client, avec le même chargement dans les deux bras, en fenêtres de 18 s, avec rechargement entre les bras. Les 18 comparaisons de rendu du monde entier concordent à tick et caméra identiques, soit 25,92 millions de pixels. Les temps d’affichage ci-dessous additionnent l’adoption et l’application des ancrages et des phases.

| Carte, paire | Affichage, ms/s A → B | Macro-tics/s A → B | Adoption de phase, ms A → B | Application de phase, ms A → B |
|---|---:|---:|---:|---:|
| Yes 1 | 103,63 → 107,02 | 35,22 → 35,28 | 20,83 → 22,89 | 16,72 → 19,19 |
| Yes 2 | 112,91 → 107,23 | 32,70 → 34,80 | 29,17 → 22,40 | 16,78 → 15,54 |
| Yes 3 | 125,35 → 114,94 | 33,14 → 30,47 | 26,60 → 29,84 | 16,57 → 18,80 |
| Les Forges 1 | 112,90 → 121,25 | 31,77 → 30,79 | 61,53 → 59,64 | 54,42 → 58,70 |
| Les Forges 2 | 140,10 → 129,71 | 24,37 → 25,77 | 65,25 → 68,43 | 69,34 → 65,07 |
| Les Forges 3 | 135,65 → 135,67 | 25,21 → 23,59 | 65,75 → 65,41 | 62,83 → 62,82 |

Le total et le débit à ×6 restent dans la dispersion de la série. Une partie de la baisse de temps par seconde provient de la baisse de débit dans certains passages, notamment Yes 3. Aux Forges, le contexte de surface mesure 3,22–5,60 ms par phase dans A et 3,55–4,46 dans B. Les mises à jour graphiques des piles prennent 3,45–3,98 ms et 3,33–4,68 ms. Le coût dominant dans les scopes mesurés reste l’application des ressources, puis la saleté et les autres traitements de surface.

### Contrôles d’identité

Typage réussi. Les groupes à un Worker couvrent 37 fichiers voisins et 305 tests du code retenu. Le test du quota des deux emplacements de sauvegarde attend une capture native absente de ce poste. Les groupes incluent l’admission des arbres fixes, la préparation et les transactions de surfaces, le cycle de vie du rendu, les acteurs, les phases, les ressources et la faune. Le rejeu mixte strict compare les messages dans l’ordre, chaque monde confirmé, le texte final de sauvegarde et les événements audio. Le SHA-256 du fichier RWS a été vérifié avant et après l’import en ligne de commande.

| Témoin | Macro-tics | Messages | Phases de sections | Événements audio |
|---|---:|---:|---:|---:|
| Yes | 134 | 554 | 6 | 105 |
| Les Forges | 135 | 763 | 5 | 577 |

Les contrôles approfondis des journaux, de la flore, des piles et des porteurs étaient actifs. Le texte final de sauvegarde est identique octet pour octet sur chaque témoin. Le code livré a repassé le typage, 66 tests ciblés en deux groupes et le rejeu strict. Rapports `tmp/perf-20261202/perf23/livraison-*-compare.json`.

Le contrôle de présentation du minage a signalé une discontinuité de pose sur 10 551 soumissions du candidat. Le témoin en signale 30 sur 10 438 soumissions, dont le même trajet du colon 12409 au tic 2157. Une reprise du candidat a signalé une suppression de tâche au tic 2799 lorsque la lecture était au tic 2796,67. La seconde paire de minage a qualifié 10 603 soumissions sur le candidat et 10 598 sur le témoin. L’abattage a qualifié 10 334 soumissions sur le candidat avec les mêmes assertions du lanceur. Rapports sous `tmp/test-runs/perf23-*/artifacts/harvest-sync-verification.json`.

## Schéma 460 · `codex-perf22`

Témoin `ae0cc9fa`. Chrome WebGPU normal, une instance, effets sonores et musique coupés. La première série sert à attribuer les coûts et suit l’ordre Les Forges puis Yes. Les fenêtres de 18 s cumulent les adoptions et applications des ancrages et des phases de sections. Données `tmp/perf-20261202/perf22/baseline-*`. Le routage de ces premiers builds de mesure omettait certaines ressources publiques, dont la police du jeu et deux textures du diorama. Les séries initiales restent des mesures de diagnostic. La série native finale sert les ressources locales aux deux bras.

| Première fenêtre à ×6 | Les Forges | Yes |
|---|---:|---:|
| Affichage, ms/s | 109,45 | 102,22 |
| Macro-tics publiés/s | 19,87 | 31,43 |
| Adoption / application d’une phase, ms | 64,91 / 62,32 | 32,40 / 17,15 |
| Adoption / application d’un ancrage, ms | 60,33 / 56,23 | 21,74 / 18,36 |

Aux Forges, l’admission des ressources prend 16,69 ms par phase et la préparation des sections 5,13 ms. À l’application, les ressources prennent 9,28 ms, la réconciliation des groupes statiques 6,46 ms, la saleté 5,77 ms, le contexte de surface 4,64 ms et les piles 4,55 ms. Ces lectures sont inclusives. La même fenêtre donne 49,04 ms de Worker actif par macro-tic. Les paires de qualification repartiront du même état au chargement.

### Deux prototypes écartés à ×6

Le premier prototype conservait le répertoire des acteurs quand leur ordre et leurs identités restaient stables. Le second conservait les pages statiques dont les sources, révisions et bornes étaient identiques. Leur essai commun en trois paires de 16 s, avec rechargement de chaque côté, a donné neuf empreintes de pixels identiques par colonie. Le temps de l’affichage a augmenté dans les trois paires des Forges. Les deux prototypes ont été retirés. Données `sections-*-*.json` et `sections-windows.json`.

| Témoin | Affichage A → B, ms/s par paire | Macro-tics/s A → B par paire |
|---|---|---|
| Les Forges | 100,15 → 103,14 · 96,65 → 98,13 · 91,53 → 104,73 | 31,29 → 28,74 · 29,82 → 31,86 · 31,82 → 30,35 |
| Yes | 102,79 → 94,72 · 96,02 → 98,63 · 90,43 → 97,03 | 34,38 → 35,66 · 35,77 → 33,88 · 34,54 → 34,86 |

### Décodage des ressources dans les lignes résidentes

Chaque colonne validée écrit directement dans sa ligne privée, dans l’ordre des clés transmis. L’admissibilité d’une forme imbriquée comme horloge ou comme flétrissure se calcule une fois par forme. Les contrôles d’identité, de valeur, de propriétés propres et d’allocateur gardent leurs conditions. A est `ae0cc9fa`, B ne change que ce décodeur. Trois paires de 16 s, ordres AB, BA, AB, rechargées. Données `colonnes-*-*.json` et `colonnes-windows.json`.

| Témoin | Affichage A → B, ms/s par paire | Macro-tics/s A → B par paire |
|---|---|---|
| Les Forges | 93,58 → 90,05 · 100,17 → 89,72 · 89,60 → 93,58 | 33,86 → 34,51 · 27,32 → 33,07 · 34,28 → 34,73 |
| Yes | 110,46 → 100,31 · 94,92 → 95,30 · 107,91 → 98,39 | 34,44 → 35,39 · 36,24 → 34,68 · 33,92 → 34,96 |

Aux Forges, l’adoption d’une phase coûte 46,79–52,33 → 50,07–51,32 ms et son application 43,39–51,01 → 44,27–46,08 ms. Sur Yes, ces plages sont 18,36–23,40 → 18,93–21,86 ms et 13,57–17,38 → 14,16–19,04 ms. La portée du seul décodeur de ressources aux Forges donne 16,70 → 16,17 ms, 14,97 → 16,07 ms et 15,27 → 16,63 ms, avec des volumes d’écritures différents. La mesure isole l’allocation retirée dans le code, mais le coût unitaire reste dans la dispersion de Chrome. Le débit progresse dans les trois paires des Forges et neuf empreintes de pixels sont identiques par colonie.

### Décomposition du chargement

En mode normal, le départ est le changement de fichier dans le sélecteur. L’arrivée est le premier retour du rendu de la carte, une fois la préparation et l’écran de chargement fermés. Dans Yes, le parcours clique sur « Jouer » dès que la conversion le permet. Le Worker de simulation est créé avant le choix du fichier dans les deux cas. Les instants sont relatifs au choix, en secondes. Les étapes du Worker et de l’affichage se recouvrent.

| Premier passage, s | Les Forges, JSON | Yes, import RWS |
|---|---:|---:|
| Lecture du fichier, durée | 0,047 | 0,083 |
| Conversion terminée, validation et relecture comprises | — | 14,185 |
| Requête reçue par le Worker de simulation | 0,264 | 14,36 |
| Validation finale dans le Worker de simulation | 4,877–5,985 | 16,041–17,174 |
| Encodage et émission du premier état | 5,988–6,350 | 17,176–17,524 |
| Première publication reçue à l’affichage | 6,465 | 18,239 |
| Début de la préparation du rendu, après application initiale | 13,578 | 24,988 |
| Fin de cette préparation | 36,826 | 45,201 |
| Préchauffage de la planète, durée | 0,755 | 0,760 |
| Première image jouable | 37,619 | 46,107 |

Yes effectue une première validation à 11,0 s et termine sa sérialisation à 11,95 s avant la relecture stricte de la conversion. Ce passage initial est chargé. Les valeurs absolues servent à localiser les étapes et seront vérifiées en alternance.

La trace de chargement suivante compte 827 appels de cession de la main sur Les Forges et 830 sur Yes, pour 0,05 à 0,10 s cumulée. L’attente des pipelines GPU représente 4,43 à 6,31 s. Sur les fenêtres témoins des Forges, la préparation des variantes d’acteurs et de leurs ombres occupe environ 10,4 à 10,7 s entre les jalons « acteurs » et « ombres ».

Le premier essai regroupait uniquement les deux caméras. Les durées du choix au premier rendu sur Les Forges ont été 35,80 → 33,91 s, 33,88 → 33,77 s et 33,38 → 42,76 s. Sur Yes elles ont été 42,09 → 42,53 s, 41,46 → 42,05 s et 41,94 → 49,03 s. Les images et les mondes du premier rendu sont identiques dans les trois paires, ainsi que la conversion de Yes. Cette variante est écartée. Données `chargement-*-*.json`.

### Préparation GPU groupée et mesures avec toutes les ressources

Pendant le premier chargement WebGPU, les deux préparations couleur gardent leur ordre. Le préchauffage asynchrone des ombres des acteurs peut soumettre ses propres pipelines pendant la compilation des pipelines couleur. La préparation attend leur achèvement avant le rendu final des ombres qui réenregistre les lots résidents. Le premier rendu utilisable conserve la même préparation d’entrée et les mêmes modèles.

La série `natif-*-*.json` repart de `ae0cc9fa` dans A. B regroupe les lignes de ressources, les observations d’apparence immuables par palier exact et le préchauffage. Chaque bras recharge la colonie. Le JSON des Forges passe par le chargement ordinaire et Yes par le véritable import RimWorld avec sa planète. La présence de cette dernière explique la distinction avec les fenêtres Yes des séries `baseline` et `colonnes`, qui partaient du témoin sans planète. La fenêtre à ×6 commence 5 s après le choix de la vitesse, dure 16 s et cumule l’adoption et l’application des deux types de publication sur le fil d’affichage.

| Témoin | Affichage à ×6, ms/s A → B par paire | Macro-tics/s A → B par paire |
|---|---|---|
| Les Forges | 88,31 → 90,86 · 89,62 → 87,26 · 92,00 → 84,32 | 34,45 → 32,42 · 32,17 → 32,48 · 32,78 → 32,28 |
| Yes | 190,05 → 176,63 · 180,98 → 173,04 · 181,52 → 167,94 | 32,14 → 33,58 · 31,04 → 33,60 · 33,14 → 31,67 |

| Témoin | Adoption d’un ancrage, ms | Adoption d’une phase, ms | Application d’une phase, ms |
|---|---:|---:|---:|
| Les Forges | 49,53–51,25 → 49,23–54,14 | 50,64–52,86 → 47,63–51,99 | 42,76–46,82 → 44,13–46,00 |
| Yes | 28,67–32,24 → 27,56–29,20 | 34,66–38,43 → 31,73–50,00 | 33,40–34,24 → 32,52–39,15 |

Les observations préparées partagent les objets figés pour les tailles exactes des paliers, sans allocation par consultation. Les tailles littérales gardent leur précision. Cette modification fait partie de B. Aux Forges, la portée graphique des ressources donne 7,60–8,92 → 8,09–9,40 ms par phase et l’effet propre de cette modification reste indéterminé. La baisse du temps d’affichage est établie sur Yes. Aux Forges, le gain médian est de 2,36 ms/s, avec une paire en hausse, et le débit médian varie de 32,78 à 32,42 macro-tics/s. La phase coûte encore environ autant qu’un ancrage aux Forges. L’admission des écritures de ressources et l’application graphique des ressources restent les plus gros postes suivis de cette chaîne.

| Témoin | Choix du fichier jusqu’au premier rendu, s | Préparation couleur et acteurs, s | Attente cumulée des pipelines GPU, s |
|---|---|---:|---:|
| Les Forges | 35,32 → 34,27 · 35,81 → 34,05 · 35,55 → 34,30 | 11,76–12,48 → 11,20–11,54 | 4,88–5,23 → 3,32–3,62 |
| Yes | 41,90 → 40,94 · 44,69 → 42,35 · 43,47 → 43,92 | 11,65–13,30 → 10,89–11,65 | 4,65–5,14 → 3,48–3,82 |

| Étapes du bras B | Les Forges | Yes |
|---|---:|---:|
| Lecture du fichier | 20–30 ms | 40–50 ms |
| Conversion RWS terminée, validation et relecture comprises | — | 11,99–12,80 s après le choix |
| Worker de simulation prêt à recevoir une requête | −0,23 à +0,14 s autour du choix | −0,22 à +0,18 s autour du choix |
| Démarrage du Worker de simulation, mesuré depuis sa création | 0,73–0,81 s | 0,72–0,81 s |
| Analyse du JSON par le Worker de simulation | 0,06 s | 0,07–0,11 s |
| Validation finale dans le Worker de simulation | 1,01–1,13 s | 1,03–1,14 s |
| Encodage et émission du premier état | 0,36–0,38 s | 0,35–0,36 s |
| Première publication reçue | 6,66–6,75 s après le choix | 15,50–16,80 s après le choix |
| Préparation du rendu après application initiale | 18,97–19,42 s | 18,27–19,48 s |

Aux Forges, le gain jusqu’au premier rendu va de 1,05 à 1,76 s dans les trois paires. Sur Yes, les écarts sont −0,96 s, −2,34 s et +0,45 s. L’étape de préparation GPU raccourcit dans les six paires. La conversion de Yes reste dans la même plage et produit exactement les mêmes octets. Les douze bras ont reçu tous leurs fichiers statiques. Les six paires donnent les mêmes mondes chargés et les mêmes pixels dans la capture centrale de 708 × 590. Aucune piste de rendu ou de HUD à ×1 n’a été qualifiée dans ce lot.

Le rejeu strict compare 39 mondes, 757 messages et 577 événements audio aux Forges, puis 45 mondes, 554 messages et 105 événements audio sur Yes. Les deux sauvegardes finales sont identiques octet pour octet et les séquences d’événements sont identiques dans leur ordre d’émission. Données `final-*-compare.json`. Le typage et 199 tests sur 25 fichiers voisins passent. Le contrôle optionnel du quota de stockage utilise une capture historique absente du poste et reste ignoré.

Le premier contrôle de présentation du candidat signale 11 discontinuités au minage. Le témoin réussit les deux gestes. À la reprise, le minage du candidat qualifie ses 10 425 soumissions. Le lanceur interrompt ensuite le parcours à sa limite globale de 180 s. L’abattage exécuté seul avec les mêmes durées, commandes et assertions qualifie ses 10 463 soumissions. Rapports `tmp/test-runs/perf22-presentation-*/artifacts/harvest-sync-verification.json`.

## Schéma 460 · `codex-perf21` · 3 décembre

Témoin `08037738`, après import 41. Yes est réimportée à zéro tic, sans planète. Les Forges reprend le témoin v432 avec migration par le client. Le premier passage de 36 s à ×6 aux Forges donne 31,43 macro-tics publiés/s et 30,26 ms de Worker actif par macro-tic, dont 21,67 de simulation, 5,66 de préparation et d’encodage, 1,05 d’observation et 0,20 de transfert. Données `tmp/perf-20261202/perf21/`.

Le profil de 36 s du Worker empaqueté sous Node isole les fonctions. Aux Forges, en parts inclusives des échantillons, la faune représente 10,94 % (promenade 3,51 %), la planification 8,36 %, la préparation des phases d’acteurs 6,62 %, leur mise en binaire 3,33 %, la cuisine 2,78 %, la passe température et flore 2,33 % et le transport 2,22 %. Sur Yes, la faune et la planification représentent 14,34 % et 10,43 %, devant les décisions de besoins (5,42 %). Ces parts s’imbriquent et les durées Node ne servent pas à conclure sur le débit Chrome.

Sur Yes, la première fenêtre Chrome donne 35,24 macro-tics publiés/s, 22,79 ms de Worker actif par macro-tic, dont 16,70 de simulation, 4,31 d’encodage et de préparation, 0,72 d’observation et 0,17 de transfert. La limite de rattrapage de 250 ms reste celle du produit.

### Première série d’alternance à ×6

Une instance Chrome WebGPU en mode normal, trois paires de 14 s par témoin, dans l’ordre A/B, B/A, A/B. Chaque bras recharge sa sauvegarde, avec son et musique coupés. A est `08037738`. B essaye ensemble la cible unique des recherches animales, le recours aux index et la sélection directe du premier travail, et le calcul des bornes d’une arborescence d’acteur pendant sa copie.

| Mesure, trois paires A → B | Yes | Les Forges |
|---|---:|---:|
| Simulation, ms/macro-tic | 17,73 → 24,19 / 16,03 → 16,57 / 18,28 → 16,37 | 21,50 → 22,47 / 20,79 → 21,62 / 20,53 → 19,98 |
| Encodage et préparation, ms/macro-tic | 4,93 → 6,42 / 4,71 → 4,46 / 4,80 → 4,70 | 5,64 → 6,02 / 5,23 → 5,49 / 5,22 → 5,91 |
| Observation des acteurs, ms/macro-tic | 0,81 → 1,20 / 0,70 → 0,72 / 0,79 → 0,72 | 1,02 → 1,09 / 0,97 → 1,02 / 1,00 → 0,96 |
| Worker actif, ms/macro-tic | 24,67 → 33,38 / 22,50 → 22,80 / 25,05 → 22,89 | 30,06 → 31,54 / 28,77 → 29,98 / 28,51 → 28,61 |
| Macro-tics publiés/s | 35,19 → 29,27 / 35,76 → 35,74 / 35,38 → 35,67 | 31,13 → 30,61 / 32,76 → 31,56 / 33,28 → 34,11 |

Le candidat groupé dépasse son témoin aux Forges de 0,10 à 1,48 ms/macro-tic et son écart de débit va de −1,20 à +0,83 macro-tic/s. Sur Yes, l’écart de Worker va de −2,16 à +8,71 ms et celui de débit de −5,92 à +0,29 macro-tic/s. La première fenêtre candidate de Yes compte 19 réservations atteignant la limite de rattrapage, contre quatre pour le témoin. Les 18 comparaisons de pixels fixes sont identiques. Les traces `qualification-*.json` couvrent aussi les encodages binaires seuls et les différents types de publication.

En simulation seule, 16 paires de neuf macro-tics après 56 d’échauffement séparent les deux changements de simulation. Le parcours des piles via l’index et la sélection du premier travail donnent un écart médian de +0,06 ms dans `planWork` aux Forges (−0,62 à +1,13). La cible unique numérique donne +0,03 ms dans la recherche aux Forges (−0,04 à +2,05) et +0,08 ms sur Yes (−1,04 à +2,53). Les sauvegardes sont identiques après 200 macro-tics sur les deux cartes. Ces variantes et le calcul des bornes pendant la copie des acteurs sont retirés. Données `resident-*.json`.

Une seconde variante de navigation conserve les ensembles de cibles et les règles de départage. Une reprise dont la couche de coût est déjà terminée saute la préparation de ses colonnes. Une recherche de travail construit directement les indices des cases d’interaction, dans l’ordre d’origine. Un trajet relu dans un champ déjà calculé évite d’allouer un ensemble pour sa destination. Au banc de 16 paires, le calcul du champ aux Forges gagne 0,077 ms/macro-tic en médiane (−2,442 à +0,110, 14 paires plus rapides). Sur Yes, l’écart médian donne +0,010 ms (−0,853 à +0,702). La simulation entière donne −0,033 ms aux Forges et +0,499 ms sur Yes, à l’intérieur de l’étendue des paires. Sauvegardes identiques à 200 macro-tics. Données `requetes-*.json`.

L’ajout de tableaux réutilisables aux requêtes de repas et de refuge conserve ces sauvegardes. Une recherche qui échoue conserve deux copies détachées pour le refuge suivant. L’écart médian de la passe faune donne +0,24 ms aux Forges (−1,71 à +0,78) et +0,10 ms sur Yes (−0,50 à +1,16). Cette réutilisation est retirée. Données `tampons-*.json`.

### Encodage des phases d’acteurs

L’encodeur écrit dans deux colonnes typées réutilisables. Seuls des buffers transférables de taille exacte sortent du producteur. Un appel imbriqué possède ses colonnes et un paquet exceptionnel ne laisse pas de gros buffer résident. Le parcours des descripteurs, les limites du graphe, l’ordre des dictionnaires, les références et les doubles restent identiques.

Sur les paquets du vrai Worker à ×6, le banc isole l’encodeur et compare les messages et buffers octet par octet. Douze paires alternées sous Node et V8, en ms par paquet après échauffement.

| Témoin | Paquets | Médiane A → B | Écart apparié médian et étendue | Paires plus rapides |
|---|---:|---:|---:|---:|
| Yes | 96 | 0,231 → 0,224 | −0,0065 (−0,0146 à −0,0012) | 12/12 |
| Les Forges | 97 | 0,761 → 0,740 | −0,0174 (−0,0439 à −0,0112) | 12/12 |

Ce coût isolé représente seulement une partie de la préparation des publications. Les données `wire-micro-*.json` ne mesurent pas le transfert ni le débit du client.

Les mêmes paquets ont ensuite été encodés en alternance dans Chrome 158.0.8127.89. La médiane passe de 0,180 à 0,159 ms sur Yes et de 0,570 à 0,515 ms aux Forges. Les écarts appariés donnent −0,019 ms (−0,024 à +0,007, 11/12 paires plus rapides) sur Yes et −0,052 ms (−0,065 à +0,099, 10/12) aux Forges. Dictionnaires et buffers identiques. Données `wire-chrome-*.json`.

### Qualification dans le client à ×6

Trois séries par carte dans une instance Chrome WebGPU normale, avec rechargement et fenêtres de 14 s. A est `08037738`, M ajoute l’encodeur et B ajoute aussi les trajets. Les ordres tournent A/M/B, M/B/A puis B/A/M. Toutes les fenêtres sont conservées dans `verification-*.json`. Les 54 comparaisons de pixels fixes (A/M, M/B et A/B) concordent.

| Mesure, trois paires A → B | Yes | Les Forges |
|---|---:|---:|
| Simulation, ms/macro-tic | 17,39 → 17,12 / 17,40 → 17,84 / 15,85 → 16,36 | 20,48 → 22,53 / 22,52 → 22,49 / 22,41 → 22,17 |
| Encodage et préparation, ms/macro-tic | 4,67 → 4,59 / 4,68 → 4,82 / 4,46 → 4,60 | 5,28 → 6,66 / 6,08 → 6,07 / 6,08 → 5,37 |
| Dont encodage binaire seul, ms/macro-tic | 0,40 → 0,35 / 0,39 → 0,37 / 0,36 → 0,33 | 1,04 → 1,83 / 1,15 → 1,01 / 1,12 → 0,99 |
| Observation des acteurs, ms/macro-tic | 0,78 → 0,73 / 0,76 → 0,78 / 0,69 → 0,72 | 0,96 → 1,07 / 1,12 → 1,07 / 1,06 → 1,07 |
| Worker actif, ms/macro-tic | 23,97 → 23,52 / 24,00 → 24,62 / 22,04 → 22,73 | 28,47 → 32,22 / 31,75 → 31,63 / 31,57 → 30,54 |
| Macro-tics publiés/s | 35,73 → 35,64 / 35,32 → 35,55 / 35,74 → 35,86 | 33,76 → 30,49 / 30,44 → 30,45 / 29,49 → 31,21 |

| Mesure, trois paires A → M | Yes | Les Forges |
|---|---:|---:|
| Simulation, ms/macro-tic | 17,39 → 18,31 / 17,40 → 18,38 / 15,85 → 17,88 | 20,48 → 31,96 / 22,52 → 21,95 / 22,41 → 22,02 |
| Encodage et préparation, ms/macro-tic | 4,67 → 5,30 / 4,68 → 4,88 / 4,46 → 4,71 | 5,28 → 9,75 / 6,08 → 5,54 / 6,08 → 5,44 |
| Dont encodage binaire seul, ms/macro-tic | 0,40 → 0,39 / 0,39 → 0,37 / 0,36 → 0,36 | 1,04 → 1,72 / 1,15 → 1,05 / 1,12 → 0,96 |
| Observation des acteurs, ms/macro-tic | 0,78 → 0,82 / 0,76 → 0,80 / 0,69 → 0,76 | 0,96 → 1,47 / 1,12 → 1,02 / 1,06 → 1,02 |
| Worker actif, ms/macro-tic | 23,97 → 25,64 / 24,00 → 25,23 / 22,04 → 24,49 | 28,47 → 46,36 / 31,75 → 30,45 / 31,57 → 30,36 |
| Macro-tics publiés/s | 35,73 → 35,40 / 35,32 → 34,93 / 35,74 → 34,48 | 33,76 → 20,18 / 30,44 → 30,90 / 29,49 → 30,92 |

Le code retenu réunit les deux réductions ciblées. Sur Yes le débit varie de −0,09 à +0,23 macro-tic/s face au témoin, avec 22,73 à 24,62 ms de Worker actif. Aux Forges, les écarts vont de −1,03 à +3,75 ms et de −3,27 à +1,72 macro-tics/s. La médiane du Worker donne 31,57 → 31,63 ms et celle du débit 30,44 → 30,49. Le budget de 27,8 ms n’est atteint dans aucune fenêtre des Forges. Le bras M ralentit dans les trois paires de Yes, jusque dans la simulation. Les mesures du client ne permettent pas d’attribuer ce ralentissement à l’encodage ni d’annoncer un gain global. Les gains reproductibles portent sur l’encodeur isolé et sur la préparation du champ de chemin aux Forges.

### Écarts de cadence à transmettre au lot projet

Référence primaire, l’assemblage Core installé **1.6.4871 rev590** identifié dans [l’étude du tic par tic](etude-tic-par-tic-20261202.md), et les arbres de décision du XML installé. L’annonce officielle décrit le principe de répartition de la charge. [Ludeon, mise à jour 1.6](https://ludeon.com/blog/2025/06/announcing-odyssey-and-update-1-6/)

| Famille | Elsewhere | Core 1.6.4871 |
|---|---|---|
| Baisse de faim et repos humains et animaux | Toutes les 10 unités Core dans `updateNeeds` et la passe faune | `Pawn_NeedsTracker.NeedsTrackerTick` lance les `NeedInterval` à 150 tics hachés par personnage. Voir `Need_Food.NeedInterval` et `Need_Rest.NeedInterval`. |
| Baisse des loisirs et tolérances humaines | Tous les 10 tics Core dans `updateNeeds` et `recreation-rules.ts` | `Need_Joy.NeedInterval`, dans la même passe à 150 tics. Les gains pendant une activité relèvent du pilote de cette activité. |
| Offres de nourriture et de repos pendant un travail humain | Proposition réexaminée par `processNeedsDecision300` avant la poursuite du travail, à chaque tic local, puis gardes propres à la recherche | `JobGiver_GetFood` et `JobGiver_GetRest` appartiennent à l’arbre principal. `Pawn_JobTracker.DetermineNextJob` le consulte selon la fin, l’expiration ou l’interruption d’une tâche. Le coucher a aussi sa propre vérification dans `Toils_LayDown`. |
| Admission d’un secours pendant une promenade d’animal dressé | `tryStartPetRescue415` peut examiner les patients entre deux arêtes d’une promenade en cours, une fois `nextDecision` passé | `JobGiver_RescueNearby` figure dans l’arbre principal Animal. La promenade conserve son pilote jusqu’à sa fin ou son interruption. |
| Échanges passifs des pièces avec les pièces voisines et l’extérieur | `temperature.ts` calcule l’échange toutes les 10 unités Core | `Verse.MapTemperature.MapTemperatureTick` appelle `RoomTempTracker.EqualizeTemperature` toutes les 120 unités Core. Rapport 12 pour cet échange, hors sources, refroidisseurs, aérations et portes. |
| Expiration des aliments avec ticker Rare | Examen des expirations alimentaires toutes les 10 unités Core, avec des lectures thermiques lors de la passe et des contacts pertinents | `Verse.TickList` espace Rare de 250 et `CompRottable.CompTickRare` avance le composant par 250. Rapport 25 sur les examens systématiques comparables. Les œufs fécondés utilisent Normal. |

Core appelle le traitement par intervalle d’un animal à 15 tics et consulte l’arbre constant des ordres par échéances de 30. Les offres de nourriture, de repos et de secours ci-dessus appartiennent à l’arbre principal. L’attente des promenades Elsewhere possède déjà une échéance native calculée. Le facteur 15 concerne les calculs des jauges et tolérances, sans préjuger du coût total des besoins ni des changements de seuil et d’ordre de décision. Le lot conserve ces cadences.

La vie et la température des plantes suivent déjà 200 tics locaux, soit les 2 000 tics de `Plant.TickLong`. La croissance analytique à la lecture constitue une différence de modèle. Pour le pourrissement, l’âge suit des ancres thermiques, tandis que Core applique la température lue à son échéance. Il faut distinguer le passage d’expiration des lectures d’admission dans les tâches.

### Familles import 41 dans les témoins

Au chargement des deux témoins, aucun dossier de chirurgie courante ni de dégradation d’organe n’est actif, et aucun bovin ou ovin n’est présent. La production animale toutes espèces confondues représente 0,08 % aux Forges et 0,10 % sur Yes. Aux Forges, les propositions de récolte des animaux représentent 0,18 %, dont 0,15 point dans la recherche de chemin. `reconcileSurgery` représente 0,02 % aux Forges et 0,01 % sur Yes. L’exécution des soins, la dégradation d’organe et l’écriture des souvenirs alimentaires sont sous la résolution du profil sur les deux cartes. Cette séance mesure principalement les gardes de ces familles. Le coût d’une colonie qui exploite ces règles à grande échelle reste à qualifier.

`CompHasGatherableBodyResource.CompTick` progresse chaque tic dans Core. `advanceAnimalProducts` progresse une fois par tic local, soit une cadence dix fois moindre, vaches et moutons compris. Les lectures qui proposent la traite et la tonte relèvent de la planification.

### Contrôles

Le typage et 276 tests ciblés passent avec un seul Worker Vitest. Le groupe de faune laisse un échec hérité à `wildlife-lazy-readers.test.ts:46`, reproduit avec le code de navigation de `08037738`. L’assertion observe un appel à `animalBody`. Le premier passage de la campagne longue de promenade a été interrompu pendant l’essai du candidat retiré. Les tests de navigation, de faune, d’acteurs, de ressources, de cycle de rendu et de préparation de surface ont été exécutés pour le code retenu.

La preuve `native-phase-capture297` s’arrêtait à l’empreinte de `native-message-capture.ts`, commun au témoin et au candidat. Les quatre empreintes des modules candidats sont recalées sur les sources vérifiées, avec les mêmes comparaisons d’empreintes et les mêmes témoins historiques. Ses 26 tests passent.

Le rejeu strict mixte compare chaque message, le monde confirmé et l’audio avec les vérifications d’adoption, de ressources, de terrain, de piles et de porteurs actives. Yes donne 554 messages après 134 macro-tics et Les Forges 757 après 135. Les sauvegardes finales restent identiques octet pour octet, empreintes abrégées `a0fa703b2c623d2c` et `69309adc237b2670`. Données `retenu-*-compare.json` et journaux de rejeu.

Le contrôle de présentation du dépôt passe dans Chrome pour le minage et l’abattage avec changements de vitesse. Il couvre 21 263 images et ne relève aucune occupation d’une case solide. Données `presentation.log`.

## Schéma 452 · `codex-perf20` · 3 décembre

Témoin `2ba56395`, après import 40. Yes a été réimportée à zéro tic, sans planète. Les Forges est la sauvegarde de charge v432, migrée par le client. Les premières fenêtres de 36 s chargent la partie en Chrome WebGPU normal, une instance, son et musique coupés. Elles servent à choisir les postes à mesurer en alternance.

| Chrome à ×6, premier relevé | Yes | Les Forges |
|---|---:|---:|
| Simulation, ms/macro-tic | 18,52 | 28,47 |
| Encodage et préparation, ms/macro-tic | 4,63 | 8,02 |
| Dont encodage binaire des acteurs, ms/macro-tic | 0,34 | 1,49 |
| Observation des dépendances des acteurs, ms/macro-tic | 0,88 | 1,36 |
| Transfert `postMessage`, ms/macro-tic | 0,18 | 0,26 |
| Worker actif, ms/macro-tic | 25,18 | 40,90 |
| Macro-tics publiés/s | 34,54 | 23,23 |

Dans le profil échantillonné du même Worker sous Node, la faune représente 4,84 ms/macro-tic aux Forges et 4,83 à Yes, la planification 3,91 et 3,25. Aux Forges, cuisine et transport totalisent environ 2,7 ms/macro-tic, et la préparation des phases d’acteurs environ 2,98 ms, hors encodage par le canal. Aux Forges, les appels échantillonnés de la scaria et du besoin chimique totalisent environ 4 ms sur près de 800 macro-tics. La lecture, les quêtes de sauvetage et la folie collective ne ressortent pas comme postes distincts sur ces deux trajectoires. Ces données ne permettent pas d’attribuer l’écart avec le relevé de perf19 à ces règles. Traces brutes sous `tmp/perf-20261202/perf20/`.

### Débit de Yes à ×6

Sur trois fenêtres rechargées du témoin, le Worker calcule 33,41 à 35,44 macro-tics/s et en envoie 33,44 à 35,52 dans les mêmes fenêtres. L’écart entre les deux fronts est de zéro à un macro-tic à la fin. Le compteur de réservations dépasse le plafond de rattrapage de 250 ms dans 3 à 10 lots par fenêtre. Ces écrêtements retirent l’équivalent de 0,52 à 1,78 macro-tic/s sur Yes et de 5,08 à 12,52 aux Forges. Entre la fin d’un lot et un nouveau réveil, Yes attend aussi 0,52 à 2,44 s cumulées sur une fenêtre d’environ 15 s. Le calcul du crédit inclut ces attentes au réveil suivant, dans la limite du plafond. Les Forges attendent de 0 à 21 ms au total à ces mêmes fins de lot. Les publications forcées occupent une partie des pointes à Yes. Sur la première fenêtre de 36 s, 37 émissions sont liées au fret animal, avec 43 ms d’encodage en moyenne par émission. Les données de ces compteurs sont dans `postes-*.json`.

Une relance immédiate en fin de lot, limitée à une par réveil et au cas où un tic Core entier est déjà dû, a été écartée. Au rejeu mixte de Yes, elle change le front du 14ᵉ message de 12305764 à 12305768 et change le nombre de macro-tics joués avant les commandes de vitesse suivantes. La règle des crédits et le passage des commandes entre les tics restent ceux du témoin. Rejeu du prototype dans `clock-compare.json`.

### Première série de candidats

Trois paires Chrome de 14 s par colonie, A/B puis B/A puis A/B, avec rechargement dans la même instance. Le premier candidat regroupe le coût des arêtes de chemin, les lectures de piles pour la cuisine et le transport, le modèle anatomique et le codec d’acteurs. Temps actif en ms/macro-tic.

| Témoin | Worker actif A → B | Macro-tics publiés/s A → B |
|---|---|---|
| Yes | 28,22 → 27,57 / 26,24 → 24,52 / 23,16 → 25,60 | 33,97 → 33,51 / 34,11 → 35,41 / 35,60 → 34,18 |
| Les Forges | 31,79 → 35,69 / 41,76 → 35,74 / 31,62 → 31,41 | 29,15 → 27,15 / 23,55 → 27,83 / 30,94 → 30,44 |

L’écart apparié du Worker va de −1,72 à +2,44 ms sur Yes et de −6,02 à +3,90 ms aux Forges. Les 18 échantillons de pixels fixes sont identiques. La série ne dégage pas de gain global reproductible.

### Encodage binaire des acteurs

L’encodeur reprend la liste de clés déjà vérifiée au lieu d’en allouer une deuxième. Les références du graphe pointent sur des colonnes numériques de tailles et de profondeurs. La détection des cycles, le contrôle des descripteurs et les limites de nœuds et de profondeur sont maintenus.

Un banc séparé reprend 70 paquets d’acteurs de Yes et 69 des Forges produits par le Worker réel à ×6 sous horloge contrôlée. Les dictionnaires et les buffers sont identiques octet pour octet. Douze paires Node/V8 après échauffement, en ms par paquet.

| Témoin | Médiane A → B | Écart apparié médian et étendue | Paires plus rapides |
|---|---:|---:|---:|
| Yes | 0,360 → 0,360 | +0,0002 (−0,015 à +0,051) | 6/12 |
| Les Forges | 1,071 → 1,049 | −0,019 (−0,146 à +0,225) | 9/12 |

Ce gain local des Forges est trop petit pour expliquer la dispersion du débit de la première série Chrome. Données `wire-micro-*.json`.

### Simulation et observation des acteurs

L’index des piles fournit les aliments et les cadavres au sol dans l’ordre des piles. La faune calcule les deux admissibilités végétales une fois par décision. Elle continue à relire une plante broutée depuis la capture, ainsi que les réservations et les quantités. Pour le transport opportuniste, le même index fournit les piles portées et les cases au sol du rayon de huit cases. Le tri d’origine reste la distance puis l’identifiant, avec l’ordre des piles en cas d’égalité. La cuisine reprend les identités de piles déjà indexées. La planification applique ses sorties anticipées avant de préparer la recherche. Le calcul du masque d’un cadavre et celui du sang partagent le modèle clinique de la même lecture. La taille dessinée reste recalculée dès que l’espèce, l’âge ou la croissance qui la déterminent changent.

Le banc instrumenté de 40 + 100 macro-tics alterne le témoin, la variante de cuisine, transport et faune, et une variante séparée du lecteur de coûts des chemins. Les sauvegardes sont identiques dans les trois bras. Les mesures suivent les appels de simulation, sans publication.

| Poste, ms/macro-tic, trois paires | Yes | Les Forges |
|---|---|---|
| Faune | 4,025 → 3,994 / 4,907 → 4,657 / 4,191 → 4,182 | 4,468 → 4,356 / 5,080 → 4,948 / 4,795 → 4,771 |
| Planification | 0,618 → 0,599 / 0,643 → 0,711 / 0,627 → 0,639 | 3,354 → 3,414 / 3,806 → 3,615 / 3,446 → 3,508 |
| Cuisine et transport | 0,670 → 0,667 / 0,808 → 0,735 / 0,690 → 0,688 | 1,273 → 1,241 / 1,567 → 1,511 / 1,368 → 1,393 |
| Simulation totale | 15,908 → 15,734 / 18,614 → 18,609 / 16,403 → 16,313 | 24,371 → 23,892 / 27,414 → 26,215 / 24,612 → 25,320 |

Dans un second banc avec deux mondes isolés et 16 paires courtes alternées dans un seul processus, la simulation totale varie de −5,11 à +1,19 ms/macro-tic sur Yes (médiane +0,13) et de −19,70 à +25,65 aux Forges (médiane −0,28). Les sauvegardes sont identiques après 200 macro-tics sur Yes et 344 aux Forges. Pour Yes, la tentative à 344 tics a été arrêtée par le validateur de la sauvegarde du témoin A avec `Invalid or future cremation station, filter or original owner`. La comparaison validée porte sur le passage plus court.

Le lecteur de coûts des chemins à une colonne numérique ne montre pas de gain. Dans ces 16 paires, il coûte +0,35 ms/macro-tic en médiane sur Yes (−8,22 à +13,17) et +0,76 aux Forges (−21,16 à +12,75). Il est retiré. Le poste faune présente un petit gain ciblé dans les trois paires instrumentées sur chaque colonie. Les résultats de planification, de cuisine et de transport restent proches de la dispersion du banc. Données `sub-*.json` et `resident-*.json`.

### Qualification Chrome du code retenu à ×6

Trois nouvelles paires de 14 s par colonie, rechargées dans une seule instance. A est le schéma 452 de départ. B réunit les changements ci-dessus et la réutilisation, côté Worker, des sections confirmées. Pour le prochain prédécesseur, l’encodeur reprend les lignes déjà admises et détache les lignes modifiées depuis les edits validés. Ce chemin est réservé aux sections dont la valeur encodée provient du même original. Les autres sont capturées intégralement.

| Mesure, trois paires A → B | Yes | Les Forges |
|---|---|---|
| Simulation, ms/macro-tic | 20,39 → 21,93 / 19,45 → 18,80 / 18,43 → 18,74 | 24,68 → 22,33 / 23,51 → 22,96 / 22,92 → 22,67 |
| Encodage et préparation, ms/macro-tic | 5,03 → 5,63 / 5,13 → 4,69 / 4,73 → 5,06 | 6,67 → 5,72 / 7,02 → 6,21 / 6,29 → 6,72 |
| Observation des acteurs, ms/macro-tic | 0,96 → 0,96 / 0,93 → 0,83 / 0,88 → 0,84 | 1,20 → 1,06 / 1,15 → 1,08 / 1,13 → 1,08 |
| Encodage binaire seul, ms/macro-tic | 0,45 → 0,47 / 0,44 → 0,42 / 0,41 → 0,42 | 1,28 → 1,15 / 1,17 → 1,15 / 1,17 → 1,13 |
| Préparation du prédécesseur des sections, ms/publication d’état | 10,02 → 11,51 / 10,23 → 9,72 / 9,94 → 9,49 | 12,46 → 10,68 / 12,36 → 11,21 / 13,06 → 11,94 |
| Worker actif, ms/macro-tic | 27,66 → 30,04 / 26,77 → 25,48 / 25,24 → 25,84 | 34,67 → 31,10 / 33,74 → 32,31 / 32,34 → 32,48 |
| Macro-tics publiés/s | 33,40 → 31,26 / 33,97 → 34,90 / 33,91 → 33,93 | 27,90 → 30,10 / 28,47 → 28,82 / 30,05 → 30,49 |

Aux Forges, l’écart apparié du Worker va de −3,57 à +0,14 ms/macro-tic et le débit gagne de 0,35 à 2,20 macro-tics/s. Le budget de 27,8 ms reste hors d’atteinte dans ces fenêtres. Sur Yes, l’écart du Worker va de −1,29 à +2,38 ms et celui du débit de −2,14 à +0,93 macro-tic/s. Deux fenêtres du candidat passent sous le budget. La première le dépasse et le débit reste inférieur à 36 en régime tenu. Les 18 comparaisons de pixels fixes sont identiques. Les traces `qualification-*.json` contiennent les mesures par fenêtre et les compteurs d’horloge.

Quatre paires supplémentaires du rejeu mixte chronométré sous Node gardent le même nombre d’appels par poste dans chaque bras. Les écarts appariés par appel sont les suivants.

| Poste, en ms par appel | Yes | Les Forges |
|---|---|---|
| Prédécesseur des sections | −0,320 (−0,478 à +0,221) | −0,287 (−0,766 à +0,421) |
| Observation des acteurs | −0,092 (−0,131 à −0,057) | −0,091 (−0,262 à +0,466) |
| Préparation de la phase d’acteurs | +0,023 (+0,003 à +0,032) | −0,048 (−0,424 à +0,361) |

Cette dernière préparation conserve son code d’origine. La mesure porte donc sur l’effet du lot entier dans cette boucle. Données `timed-*.log`.

### Exactitude

Le rejeu strict du code retenu couvre 134 macro-tics sur Yes et 135 aux Forges, avec les vérifications des journaux, de l’adoption, des piles et des porteurs activées. Il retrouve respectivement 554 et 749 messages, 45 et 39 mondes confirmés, et 105 et 577 événements audio identiques. Les sauvegardes sérialisées ont les mêmes empreintes par témoin. Les voisins de simulation et de présentation passent en neuf groupes Vitest à un seul Worker, 352 tests dans 45 fichiers. Le typage est vert. Traces `retenu-*-compare.json` et `tests-final-*.log`.

Le lanceur de présentation a interrompu le premier passage au bout de 180 s. Un passage direct avec les mêmes assertions a ensuite signalé 30 discontinuités de mine. Lors des reprises isolées, ces assertions passent sur le témoin mine (10 243 soumissions), le candidat mine (10 496) et le candidat coupe (10 333). Le dossier `tmp/test-runs/perf20-presentation-*` conserve ces preuves. Le premier lancement avait repris par erreur le nom de dossier temporaire `perf19-presentation` et remplacé le JSON et la capture de sa première tentative mine. Les preuves du témoin et du passage retenu de perf19 sont dans leurs dossiers propres.

Le scénario de mine a aussi été rejoué sous horloge contrôlée. Ses 1 113 messages, ses états confirmés, ses événements audio et sa sauvegarde après 279 macro-tics sont identiques. L’empreinte du fichier RimWorld source de Yes correspond à celle relevée avant l’import. Données `retenu-mine-compare.json` et `yes-source.sha256`.

## Schéma 446 · `codex-perf19` · 3 décembre

Le témoin est `c5b1c02b`. Une instance de Chrome WebGPU en mode normal recharge la sauvegarde avant chaque fenêtre, avec le son et la musique désactivés et le compositeur standard. Les trois paires de 12 s à ×6 alternent A/B, B/A puis A/B. A conserve l’ancrage graphique pendant les phases de sections compatibles. B reprend la cadence graphique d’avant perf16 avec les mêmes journaux et lecteurs que A. Le temps par seconde additionne l’adoption et l’application des ancrages et des phases de sections. Le débit compte le front physique effectivement publié.

| Trois paires A → B | Yes | Les Forges |
|---|---|---|
| Fil d’affichage, ms/s | 95,75 / 91,99 / 99,50 → 93,17 / 94,06 / 103,47 | 91,35 / 92,10 / 92,73 → 89,06 / 88,94 / 101,36 |
| Macro-tics publiés/s | 34,61 / 34,40 / 34,93 → 34,95 / 34,47 / 35,30 | 32,31 / 29,62 / 31,31 → 30,54 / 29,82 / 29,86 |
| Ancrages graphiques appliqués/s | 2,42–2,57 → 3,00–3,25 | 0,42 → 0,90–0,99 |
| Adoption par ancrage, ms | 15,87–17,06 → 16,47–18,09 | 42,34–49,74 → 48,72–52,24 |

Le changement de cadence donne un écart apparié de −2,58 à +3,97 ms/s sur Yes et de −3,16 à +8,63 ms/s aux Forges. Le front des Forges perd 1,77 et 1,45 macro-tic/s dans deux paires et en gagne 0,20 dans l’autre. Yes gagne 0,07 à 0,37 macro-tic/s. Les données ne justifient pas de revenir aux ancrages systématiques ni de prévoir une règle différente selon la colonie. Le Worker de présentation conserve un intervalle graphique de 3 s. Une valeur zéro rétablit l’ancrage à chaque publication d’état et laisse les sections journalisées actives. Les 18 comparaisons de pixels à état et caméra fixes sont identiques. Données `tmp/perf-20261202/perf19/cadence-*`.

### Profil du Worker à ×6

Le chronométrage entoure le calcul des dix pas Core par macro-tic, puis la préparation des publications, phases d’acteurs comprises. Le transfert est mesuré dans `postMessage` et séparé de l’encodage. Le temps actif du Worker inclut aussi l’observation des acteurs, la préparation audio et les lectures entre calcul et publication. Deux fenêtres Chrome de 36 s sur séries rechargées, Les Forges puis Yes.

| Mesure dans Chrome | Yes | Les Forges |
|---|---:|---:|
| Simulation, ms/macro-tic | 17,10 | 21,46 |
| Encodage et préparation des publications, ms/macro-tic | 4,46 | 5,92 |
| `postMessage`, ms/macro-tic | 0,16 | 0,18 |
| Temps actif total du Worker, ms/macro-tic | 23,37 | 30,25 |
| Macro-tics publiés/s | 34,98 | 32,02 |

Le profil V8 du même Worker, empaqueté et exécuté sous Node, sert à attribuer les coûts. Le profil de 36 s couvre 878,2 macro-tics aux Forges et 1 212,7 sur Yes. Les durées inclusives ci-dessous peuvent s’imbriquer. La simulation chronométrée sous Node donne 28,48 ms aux Forges et 20,82 ms sur Yes. Le débit de référence reste celui de Chrome.

| Profil V8, ms/macro-tic | Yes | Les Forges |
|---|---:|---:|
| Passe faune | 4,09 | 4,32 |
| Planification du travail | 3,58 | 3,44 |
| Mise à jour des besoins | 0,55 | 0,87 |
| Exécution des besoins, dont le sommeil | 1,71 | 0,17 |
| Cuisine et transport | 0,49 | 2,30 |
| Fin des travaux | 0,02 | 0,67 |
| Température et flore | 0,49 | 0,92 |
| Observation des dépendances des acteurs avant publication | 1,16 | 1,53 |
| Encodage binaire des phases d’acteurs | 0,41 | 1,35 |

Les mesures sont dans `tmp/perf-20261202/perf19/worker-browser-*` et les profils dans `worker-*.cpuprofile`.

### Essai d’encodage des phases

Le candidat réutilise la liste des champs d’acteurs validée par leur coproducteur pour éviter de redécouvrir la même forme lors de l’encodage binaire. Les trois paires de 16 s avec rechargement donnent les résultats suivants.

| Témoin → candidat | Yes | Les Forges |
|---|---|---|
| Encodage et préparation, ms/macro-tic | 4,67 / 6,08 / 5,30 → 4,79 / 5,15 / 4,86 | 8,32 / 9,35 / 5,71 → 7,55 / 12,95 / 5,59 |
| Macro-tics publiés/s | 35,54 / 28,53 / 32,40 → 35,25 / 33,85 / 34,20 | 26,81 / 23,36 / 30,91 → 24,99 / 16,90 / 31,42 |

La durée de la simulation seule varie de 22,09 à 39,92 ms par macro-tic aux Forges dans cette série, alors que le candidat modifie uniquement le code exécuté après le calcul. Les 18 comparaisons de pixels concordent. L’essai est retiré faute de gain reproductible dans le client. Données `tmp/perf-20261202/perf19/wire-*`.

### Piles de chantier et occupation du stockage

La livraison relisait toutes les piles pour connaître la quantité déjà déposée à un chantier. Chaque validation d’un transport groupé reparcourait aussi le tableau pour compter les piles du porteur. L’index existant range ces deux familles par propriétaire, dans l’ordre des piles. Les transferts suivent les mêmes écritures d’appartenance que le reste de l’index. Les quantités sont lues en direct. Le lecteur public fait le parcours exhaustif et retire le témoin d’indexation lorsqu’il rend le monde mutable à nouveau observable.

Dans la planification du transport, la capacité dépend de l’objet et de son état. Le blocage par un chantier est commun à toutes les demandes sur la même case. La décision relit ce blocage une fois par case et jette le résultat avant l’affectation du travail. Le test d’occupation garde son rôle exact pour les structures et les chantiers.

| Quatre paires Node à charge fixe, 45 + 240 macro-tics | Yes | Les Forges |
|---|---|---|
| Simulation, ms/macro-tic | 16,82 / 16,00 / 17,66 / 15,44 → 17,55 / 15,25 / 16,99 / 15,50 | 25,71 / 26,07 / 27,97 / 23,09 → 22,80 / 23,62 / 24,86 / 23,79 |
| Lectures de matériaux livrés, nombre | 4 → 4 | 2 615 → 2 615 |
| Temps cumulé de ces lectures, ms | 0,38–0,49 → 0,05–0,06 | 42,62–49,64 → 2,10–2,19 |
| Calculs d’occupation du stockage, nombre | 2 469 → 477 | 305 → 305 |
| Temps cumulé de ces calculs, ms | 29,44–33,27 → 6,82–11,62 | 4,51–5,49 → 4,62–5,27 |

Les quatre paires de chaque témoin retrouvent la même empreinte de sauvegarde après 285 macro-tics. La lecture des livraisons économise 40–47 ms sur 240 macro-tics aux Forges dans les quatre paires. Le stockage de Yes évite 1 992 vérifications d’occupation et économise 21,64–26,30 ms sur la même charge. Le temps global varie selon la paire, de −0,75 à +0,73 ms par macro-tic sur Yes et de −3,11 à +0,71 aux Forges. Données `tmp/perf-20261202/perf19/construction-*.json`.

### Qualification finale dans Chrome à ×6

Le témoin est le main du départ avec la cadence à phases conservée. Le candidat ajoute les deux réductions dans la simulation. Les fenêtres durent 12 s après rechargement. Deux paires supplémentaires aux Forges reprennent les mêmes builds dans l’ordre inverse, puis direct, pour vérifier la hausse de coût d’affichage des deux premières paires.

| Témoin → candidat | Yes, trois paires | Les Forges, cinq paires |
|---|---|---|
| Fil d’affichage, ms/s | 89,77 / 95,85 / 104,10 → 99,09 / 96,40 / 94,37 | 89,99 / 102,83 / 106,57 / 101,46 / 105,00 → 101,37 / 113,87 / 106,36 / 101,68 / 93,49 |
| Macro-tics publiés/s | 34,05 / 31,57 / 34,10 → 34,85 / 34,14 / 33,08 | 30,63 / 27,74 / 27,95 / 29,99 / 28,05 → 31,29 / 25,94 / 28,18 / 30,08 / 31,42 |
| Simulation, ms/macro-tic | 18,03 / 21,28 / 19,37 → 18,22 / 19,85 / 19,23 | 22,41 / 24,45 / 23,77 / 23,04 / 23,70 → 21,78 / 25,85 / 23,53 / 22,56 / 21,62 |
| Encodage et préparation, ms/macro-tic | 4,53 / 5,21 / 4,97 → 4,87 / 5,13 / 4,94 | 5,91 / 7,75 / 6,80 / 6,32 / 6,60 → 5,77 / 7,61 / 6,58 / 6,11 / 5,62 |
| Temps actif total du Worker, ms/macro-tic | 24,46 / 28,73 / 26,44 → 25,14 / 27,16 / 26,33 | 31,41 / 35,71 / 33,84 / 32,46 / 33,59 → 30,48 / 37,13 / 33,42 / 31,85 / 30,19 |
| Adoption par ancrage, ms | 15,78–19,29 → 16,68–18,88 | 49,04–54,12 → 46,30–54,86 |

Aux Forges, la simulation baisse dans quatre paires sur cinq, avec un écart médian de −0,48 ms et une plage de −2,08 à +1,40 ms. Le débit monte dans quatre paires, avec un écart médian de +0,23 macro-tic/s et une plage de −1,80 à +3,37. Le temps d’affichage varie de −11,51 à +11,38 ms/s, avec une médiane appariée de +0,22 ms/s. Sur Yes, le débit va de −1,02 à +2,57 macro-tics/s entre bras appariés et le temps d’affichage de −9,73 à +9,32 ms/s. Le budget de 27,78 ms par macro-tic du Worker reste dépassé aux Forges. Les 24 comparaisons de pixels à état et caméra fixes concordent. Données `client-final-*`.

À ×1 sur Yes, les fenêtres de perf18 restent la référence. La mesure actuelle isole le Worker à ×6 et ne fournit pas de nouvelle piste de rendu à qualifier.

### Exactitude

Le rejeu strict compare le témoin à ancrages systématiques au candidat final à phases. Il vérifie l’adoption, l’apparence naturelle et les caches et journaux de terrain et de ressources, les piles et les porteurs. Yes retrouve les mêmes 45 mondes confirmés, 554 messages et 105 événements audio dans le même ordre après 134 macro-tics. Les Forges retrouvent 39 mondes, 743 messages et 577 événements après 135 macro-tics. Les quatre phases sans ancrage de chaque candidat donnent le même état confirmé que leur ancrage témoin. Les sauvegardes sont identiques octet pour octet. Données `final-perf19-*-compare.json`.

Le typage et les 261 tests ciblés en six groupes passent, avec un seul worker Vitest. Le contrôle comprend l’admission des sections, le clonage natif, les phases d’acteurs, la faune, la saleté, les ressources, le cycle de vie du rendu, la préparation et la transaction de surface, les chantiers et le transport. Le nouveau cas de transport fait changer les propriétaires pendant une même passe, puis vérifie la reprise après une lecture publique.

Le contrôle de présentation dans Chrome a signalé des discontinuités au premier passage de minage du candidat, avec une image de 122,9 ms et un rattrapage de l’horloge après des applications graphiques de 43 et 22 ms. Le minage passe à la reprise, avec 10 579 soumissions, 22 changements de vitesse et un intervalle maximal de 34,7 ms. L’abattage passe avec 10 475 soumissions et 22 changements. Le témoin `c5b1c02b` passe les deux passages de minage et son passage d’abattage. Les assertions sont restées actives et le premier échec demeure dans les données `tmp/test-runs/perf19-presentation*`.

Le rejeu à durée fixe du scénario de minage compare en plus 106 mondes, 1 113 messages et 182 événements audio après 279 macro-tics. La sauvegarde et toutes les empreintes concordent. Donnée `presentation-mine-compare.json`.

Le SHA-256 du RWS original de Yes est inchangé. Les copies de travail importées et les compilations temporaires ont été retirées. Les mesures et leurs scripts restent sous `tmp/perf-20261202/perf19/`. C: dispose de 19,42 Gio libres après nettoyage.

## Schéma 446 · `codex-perf18` · 3 décembre

La mesure principale à ×6 additionne les temps d’adoption résidente et d’application graphique des ancrages complets et des phases de sections sans ancrage, puis divise la somme par la durée de la fenêtre. Elle exclut le rendu RAF et les phases de mouvement seules. Le débit est celui du front publié, en macro-tics par seconde. Chaque bras recharge le même témoin dans Chrome WebGPU en mode normal, avec le son et la musique coupés. La série ×6 utilise des fenêtres de 12 s dans l’ordre A/B, B/A puis A/B avec le compositeur standard. Les fenêtres à ×1 utilisent le compositeur sans limite de fréquence. Les traces restent sous `tmp/perf-20261202/perf18/`.

### Référence avant perf16 et départ du lot

| Colonie à ×6 | Fil d’affichage, ms/s `08c74431` → `d738d173` | Macro-tics/s `08c74431` → `d738d173` |
|---|---|---|
| Yes | 86,5 / 87,4 / 86,4 → 92,6 / 103,4 / 94,9 | 34,34 / 35,87 / 34,11 → 34,96 / 35,11 / 33,75 |
| Les Forges | 100,4 / 104,1 / 89,5 → 92,2 / 90,3 / 93,5 | 30,14 / 24,14 / 30,54 → 31,90 / 33,97 / 30,80 |

Sur Yes, les ancrages prennent 13,0–15,4 ms à l’adoption avant perf16 et 16,2–19,3 ms au départ du lot. Les phases coûtent 18,4–20,7 ms à l’adoption et 12,3–16,4 ms à l’application. Aux Forges, les ancrages appliqués tombent de 0,92–1,08 à 0,33–0,42 par seconde et les phases appliquées atteignent 0,50–0,67 par seconde. Leur adoption prend 50,5–55,8 ms et leur application 42,7–47,8 ms. Le temps par seconde augmente dans les trois paires de Yes et baisse dans deux paires sur trois aux Forges. Les 18 comparaisons de pixels aux mêmes angles et tics concordent. Données `reference-*`.

### Compteurs végétaux et journal des ressources

Le Worker envoyait déjà les compteurs d’âge, d’obscurité et de prochaine vérification en tuples numériques. La voie d’apparence suit ses propres écritures et les échéances qui peuvent changer le dessin. Le World confirmé conserve chaque compteur. Aux Forges, on relève environ 3 000 à 3 200 écritures de vie par phase en moyenne selon la fenêtre.

L’essai spécialisé par forme d’objet rend l’admission des ressources d’une phase plus chère aux Forges dans deux paires sur trois, avec **16,28 / 18,63 / 21,74 → 23,53 / 22,27 / 21,55 ms**. Le temps par seconde y monte de **92,8 / 95,6 / 101,2 à 95,7 / 100,4 / 106,2 ms/s**, et le débit passe de **31,37 / 31,05 / 30,47 à 31,06 / 30,39 / 30,27 macro-tics/s**. Cette reconstruction par forme a été retirée. Données `plant-*`.

Le premier journal compact ne couvrait que les deltas sans ajout ni retrait. Il n’a capté aucune écriture aux Forges dans la première paire, malgré environ 20 000 écritures de vie pendant les phases de la fenêtre. Une fois les changements d’effectif pris en charge, les 76 189 écritures du journal complet étaient encore toutes converties en objets. L’index graphique des ressources et le lecteur du mildiou consultaient le journal complet pour vérifier la révision, puis travaillaient sur le journal de base. Le catalogue des modèles d’arbres ouvrait aussi le journal complet pour vérifier la présence des espèces. Ces lecteurs reprennent le journal de base après vérification de la même chaîne de révisions. Le journal complet reste disponible aux lecteurs qui consomment les compteurs. Le lecteur d’apparence reprend également la liste des ID admis quand il joue deux révisions adjacentes. Données intermédiaires `resident-forges-m1.json`, `journal-forges-m1.json` et `base-reads-forges-m1.json`.

### Qualification à ×6 face au main du départ

| Trois paires de 12 s | Yes A → B | Les Forges A → B |
|---|---|---|
| Fil d’affichage, ms/s | 97,7 / 94,1 / 97,8 → 94,1 / 98,4 / 90,2 | 99,1 / 101,4 / 97,1 → 96,9 / 89,9 / 92,4 |
| Macro-tics publiés/s | 34,95 / 35,49 / 35,31 → 34,93 / 35,28 / 35,33 | 31,12 / 30,95 / 31,45 → 30,98 / 31,31 / 31,08 |
| Ancrages appliqués/s | 2,41–2,50 → 2,50–2,58 | 0,41–0,42 → 0,42 |
| Adoption / application d’un ancrage, ms | 17,1–18,5 / 13,5–14,5 → 15,8–18,0 / 13,4–14,1 | 44,5–48,3 / 45,7–46,2 → 45,3–50,4 / 43,7–46,6 |
| Phases appliquées/s | 0,50–0,58 → 0,50–0,58 | 0,58–0,66 → 0,58 |
| Adoption / application d’une phase, ms | 17,9–21,5 / 11,8–14,2 → 17,6–19,4 / 12,1–12,6 | 51,4–56,6 / 45,9–47,0 → 48,2–52,3 / 41,0–50,3 |

Aux Forges, 73 619, 74 736 et 76 804 écritures restent en colonnes pendant les trois fenêtres candidates. L’admission des ressources d’une phase prend **20,96 / 18,06 / 17,13 → 14,56 / 15,84 / 17,41 ms**. Le poste graphique correspondant prend **9,10 / 7,00 / 8,19 → 10,94 / 8,29 / 6,31 ms** et varie dans les deux sens. Le coût total baisse de 2,2 à 11,5 ms/s aux Forges dans les trois paires, avec un écart de débit de −0,37 à +0,36 macro-tic/s. Sur Yes, le coût baisse dans deux paires et augmente de 4,3 ms/s dans la troisième. Le meilleur ancrage reste à 15,8 ms. Les 18 comparaisons de pixels à état et angle identiques concordent. Données `final-resident-*`.

Aux Forges, l’adoption et l’application d’une phase totalisent encore 90–99 ms, pour 90–94 ms par ancrage. La série avec `08c74431`, menée au départ du lot, reste la référence pour la décision de cadence. Le candidat coûte 90–98 ms/s sur Yes dans sa session, contre 86–87 ms/s pour le témoin d’avant perf16 dans la première série. Les économies sont établies face au main actuel aux Forges. Je recommande de reprendre la cadence antérieure, avec les lecteurs de ressources optimisés, si la priorité est de réduire le travail d’affichage sur les deux colonies.

### Ancrages de Yes à ×6

La capture du prédécesseur détachait et scellait encore les lettres à chaque ancrage. Elles reprennent désormais la même révision que l’historique, avec les seules lignes modifiées dans la pile, l’archive et les épingles. Les tâches ordinaires réutilisent le tableau et les réserves déjà copiés, contrôlés et scellés par leur propriétaire. Les formes imbriquées continuent par la copie intégrale.

Avec les lecteurs de ressources fixés dans les deux bras, la capture du prédécesseur passe de **2,93 / 2,85 / 3,08 à 1,95 / 1,93 / 2,02 ms**. L’adoption totale d’un ancrage passe de **16,75 / 16,76 / 19,60 à 16,56 / 15,58 / 17,81 ms**. Le temps par seconde descend de **99,90 / 98,98 / 106,91 à 96,77 / 92,73 / 94,95 ms/s**. Le débit donne **35,26 / 35,69 / 34,91 → 35,49 / 35,36 / 35,35 macro-tics/s**. Les neuf comparaisons de pixels concordent. Les ancrages restent au-dessus de la cible d’environ 14,3 ms. Données `anchor-check-*`.

Le rejeu strict sur le candidat avec colonnes et lettres compare 45 mondes et 554 messages sur Yes, 39 mondes et 743 messages aux Forges. Les sauvegardes finales sont identiques octet pour octet. Les 105 et 577 événements audio sont identiques dans leur ordre d’émission. Une fenêtre Chrome séparée aux Forges compare le décodeur natif au décodeur exhaustif sur 6 548 objets dans trois phases et un ancrage. Les quatre admissions réussissent. Les groupes ciblés comptent 219 tests verts, dont les transactions de surface, les lecteurs natifs, le cycle de vie du rendu, la faune, les acteurs, les ressources et la saleté. Quatre échecs de scène se reproduisent file par file sur `d738d173`, trois dans `fixed-tree-world-admission.test.ts` et un dans `scene-resource-index-v228.test.ts`. Données `final-resident-*-compare.json`, `native-oracle-forges-b1.json`, `tests-final-resident-*.log` et `tests-baseline-scene-resource.log`.

### Préparation native des dessins sur Yes à ×1

Le profil du lot précédent place `_renderObjectDirect` à 62,5 % du temps inclusif de `renderScene` et `updateForRender` à 39,0 %. L’atlas de peinture de la végétation est déjà emprunté par le programme Source. Le propriétaire du matériau déclarait sa copie préparée et le masque, et l’atlas original déclenchait encore le refus de réutilisation. Déclarer cette texture permet à environ deux dessins de plus par image de reprendre leur préparation. Leurs entrées par objet restent actives et demandent encore environ 24 visites de nœuds par image.

| Atlas seul, cinq paires de 30 s avec rechargement | Témoin → candidat |
|---|---|
| p95 RAF, ms | 6,5 / 6,2 / 6,2 / 5,9 / 6,7 → 7,0 / 6,5 / 5,6 / 5,4 / 5,8 |
| CPU moyen de `renderScene`, ms/RAF | 2,42 / 2,38 / 2,40 / 2,32 / 2,42 → 2,53 / 2,52 / 2,29 / 2,26 / 2,37 |
| Images/s | 264,6 / 266,1 / 267,6 / 271,7 / 263,6 → 247,9 / 251,1 / 278,0 / 281,5 / 269,2 |

Les 15 comparaisons de pixels concordent. Les écarts changent de signe selon la paire. La marge de sécurité du masque a la même valeur pour tous les dessins d’un contexte de peinture. L’essai suivant la place dans le groupe partagé pour éviter qu’un réglage commun maintienne les entrées par objet actives. Données `draw-*`.

| Atlas et marge partagée, cinq paires de 30 s avec rechargement | Témoin → candidat |
|---|---|
| p95 RAF, ms | 6,3 / 6,8 / 7,0 / 6,8 / 7,3 → 6,2 / 6,0 / 6,2 / 5,7 / 6,6 |
| CPU moyen de `renderScene`, ms/RAF | 2,41 / 2,47 / 2,56 / 2,56 / 2,61 → 2,31 / 2,33 / 2,34 / 2,35 / 2,57 |
| Images/s | 262,8 / 253,8 / 249,1 / 248,0 / 244,1 → 271,7 / 272,1 / 267,7 / 272,1 / 247,4 |

La préparation réutilisée passe de 11,10–11,27 à 13,23–13,32 dessins par image. Les visites des entrées par objet mesurées avec l’atlas seul disparaissent et les 15 comparaisons de pixels concordent. Le p95 baisse de 0,1 à 1,1 ms dans les cinq paires. Le budget de 5 ms reste ouvert. Le typage et les 42 tests repris après le changement de groupe passent. Le test du masque polygonal couvre désormais son lecteur de métadonnées exact et le refus d’un lecteur étranger. Son ancienne attente de refus pour le lecteur exact échouait déjà au départ. Données `draw-shared-*`, `draw-repair-profile-yes-b1.json` et `tests-draw-repair.log`.

La déclaration de l’atlas à toutes les vitesses donne sur Yes à ×6 **94,19 / 90,65 / 93,40 → 97,27 / 98,00 / 97,64 ms/s** et **34,82 / 35,23 / 34,92 → 34,50 / 35,39 / 35,34 macro-tics/s**. Selon la paire, le candidat applique davantage d’ancrages ou de phases et le coût par ancrage varie de −0,23 à +0,28 ms. Aux Forges, le fil d’affichage passe de **94,83 / 92,70 / 95,43 à 90,39 / 92,41 / 88,76 ms/s**, avec **30,17 / 31,88 / 30,14 → 30,50 / 30,65 / 31,88 macro-tics/s**. La variante suivante limite la déclaration au mode de préparation directe déjà employé à ×1. Le propriétaire la republie au changement de mode. Données `draw-x6-*`.

| Contrôle de la variante limitée à ×6, trois paires | Fil d’affichage, ms/s | Macro-tics/s |
|---|---|---|
| Yes | 99,99 / 97,64 / 90,05 → 93,67 / 90,47 / 98,47 | 35,39 / 35,38 / 34,13 → 35,19 / 35,35 / 35,65 |
| Les Forges | 96,21 / 93,26 / 94,67 → 88,86 / 87,85 / 97,21 | 31,72 / 32,65 / 31,96 → 32,61 / 31,79 / 31,54 |

En vitesse six, Yes conserve environ 8,9 dessins par image sur la voie réutilisée et Les Forges 5,2. Les écarts de temps total et de débit changent de signe dans les paires. Les 18 comparaisons de pixels concordent. Données `draw-scope-fast-*`.

| Variante limitée, Yes à ×1, cinq paires de 30 s avec rechargement | Témoin → candidat |
|---|---|
| p95 RAF, ms | 6,5 / 5,5 / 5,9 / 7,0 / 6,8 → 6,2 / 6,7 / 6,1 / 6,5 / 7,0 |
| CPU moyen de `renderScene`, ms/RAF | 2,44 / 2,31 / 2,38 / 2,66 / 2,62 → 2,48 / 2,62 / 2,41 / 2,55 / 2,64 |
| Images/s | 259,0 / 274,2 / 268,0 / 240,7 / 242,7 → 257,1 / 243,1 / 265,8 / 249,7 / 239,2 |

La variante limitée réutilise toujours la préparation d’environ deux dessins de plus par image et les 15 comparaisons de pixels concordent. Le CPU de rendu monte dans quatre paires sur cinq. L’essai à toutes les vitesses augmente le travail d’affichage de Yes à ×6 dans les trois paires. Les essais de rendu sont écartés. Le test du masque polygonal conserve ses contrôles du lecteur exact, de la texture non déclarée et du lecteur étranger. Données `draw-scope-*` et diff d’essai `draw-scope-prototype.patch`.

Aucune des traces GPU du lot ne signale de perte de périphérique. Après retrait des essais, le typage et les 32 tests de surface et de préparation native repris passent. Le SHA-256 du `Yes.rws` de départ concorde après les mesures. Les compilations temporaires et l’import de travail ont été retirés. Les deux optimisations retenues sont celles des journaux de ressources et de la capture des ancrages. Leurs mesures sont celles de `final-resident-*` et `anchor-check-*`.

## Schéma 446 · `codex-perf17` · 3 décembre

### Nouvelle mesure de perf16 à ×6

Le relevé ci-dessous remplace les chiffres à ×6 de la section perf16. Le lancement d’une autre partie entre 01 h 35 et 01 h 45 avait pu perturber le premier relevé. Trois nouvelles paires de 12 s par colonie, dans l’ordre A/B, B/A puis A/B, comparent `08c74431` à `e60d47a2` dans le même Chrome, en client normal WebGPU, son et musique coupés. Yes est réimporté à zéro tic et sans planète. Les traces sont dans `tmp/perf-20261202/perf17/fresh-*`.

| À ×6 | Yes A → B | Les Forges A → B |
|---|---|---|
| Ancrages complets appliqués/s | 3,16 / 3,25 / 3,16 → 2,48 / 2,58 / 2,16 | 1,00 / 1,00 / 1,00 → 0,33 / 0,41 / 0,42 |
| Phases appliquées sans ancrage/s | 0 → 0,58 / 0,58 / 0,50 | 0 → 0,50 / 0,58 / 0,67 |
| Adoption par ancrage, ms | 14,39 / 14,16 / 14,43 → 22,91 / 21,69 / 25,67 | 47,75 / 48,65 / 45,78 → 55,75 / 51,42 / 49,30 |
| Application par ancrage, ms | 13,58 / 13,81 / 14,02 → 14,29 / 13,99 / 16,23 | 46,51 / 46,59 / 50,65 → 54,03 / 53,02 / 43,42 |
| Adoption par phase, ms | — → 32,63 / 29,06 / 34,00 | — → 59,32 / 63,91 / 56,69 |
| Application par phase, ms | — → 12,59 / 11,04 / 16,43 | — → 53,63 / 55,41 / 48,89 |
| Macro-tics publiés/s | 35,87 / 35,39 / 35,37 → 34,00 / 34,85 / 33,32 | 30,31 / 30,45 / 29,21 → 29,54 / 28,09 / 31,07 |

Yes perd entre 0,54 et 2,05 macro-tics/s par paire. L’adoption d’un ancrage y augmente de 7,53 à 11,24 ms. Les Forges gagnent 1,86 macro-tic/s dans une paire et en perdent 0,77 et 2,36 dans les deux autres. Les ancrages y diminuent de 58 à 67 %. Les 18 comparaisons de pixels à état et angle égaux concordent. Aucune perte de périphérique WebGPU n’est apparue dans les journaux.

### Réutilisation des sections au même prédécesseur

Le lecteur garde les sections immuables de la dernière révision admise. Une phase vide reprend leur identité. Une phase avec écritures détache le journal entrant, remplace les lignes écrites et conserve les données des autres lignes. Les limites de taille et de profondeur continuent de compter les sous-arbres conservés. Une transaction refusée laisse le prédécesseur utilisable pour la reprise.

| Chrome à ×6, trois paires de 12 s avec le lecteur seul | Yes A → B | Les Forges A → B |
|---|---|---|
| Adoption par phase, ms | 30,63 / 30,87 / 33,61 → 22,39 / 21,71 / 22,37 | 55,10 / 56,46 / 54,74 → 54,93 / 54,37 / 54,00 |
| Application par phase, ms | 12,42 / 12,63 / 13,10 → 11,81 / 13,26 / 12,60 | 47,84 / 48,74 / 49,00 → 47,36 / 48,69 / 48,10 |
| Adoption par ancrage, ms | 22,82 / 21,80 / 22,42 → 25,41 / 26,38 / 24,08 | 59,36 / 45,10 / 48,98 → 53,44 / 49,90 / 51,96 |
| Macro-tics publiés/s | 33,82 / 34,76 / 34,63 → 34,69 / 34,76 / 34,91 | 30,39 / 31,30 / 31,34 → 31,53 / 31,78 / 32,10 |

Ce relevé intermédiaire isole le lecteur. Dans le rejeu strict, la préparation et la conservation des sections passent de 14,28 à 4,63 ms par phase sur Yes et de 6,55 à 4,22 ms aux Forges. L’adoption des phases baisse dans chaque paire Chrome. Quand un ancrage complet publie encore l’historique littéral, le lecteur doit en sceller les copies. Le premier relevé Chrome de Yes donne 9,02 ms de capture par ancrage avec le lecteur d’origine et 11,74 ms avec le lecteur candidat. Le détail du rejeu attribue 8,54 ms de la capture d’origine à l’historique. Données `phase-*.json` et `phase-*-replay.log`.

### Historique journalisé même lors d’un nouvel ancrage graphique

L’historique de Yes contient notamment 372 récits, 150 interactions, 11 séries et 168 dossiers de compteurs. Depuis perf16, le lecteur le détache à chaque réception d’un ancrage littéral à ×6 pour préparer le prédécesseur suivant. Un delta qui renouvelle l’ancrage peut maintenant reprendre cet historique par sa révision précédente. Il transmet en ordre les lignes réellement modifiées. Le Worker reprend la même copie détachée de l’historique. Un changement de forme, un partage de références ou un point de reprise sans prédécesseur garde la représentation littérale.

| Chrome à ×6, trois paires de 12 s, `e60d47a2` → lecteur, historique et saleté | Yes A → B | Les Forges A → B |
|---|---|
| Ancrages complets appliqués/s | 2,32 / 2,41 / 2,41 → 2,50 / 2,25 / 2,42 | 0,42 / 0,42 / 0,42 → 0,42 / 0,42 / 0,42 |
| Adoption par ancrage, ms | 24,52 / 22,29 / 22,51 → 16,81 / 17,55 / 17,81 | 42,62 / 51,66 / 49,48 → 53,48 / 46,52 / 44,68 |
| Application par ancrage, ms | 15,17 / 13,89 / 14,47 → 12,96 / 14,56 / 14,09 | 44,34 / 46,04 / 44,94 → 44,78 / 45,56 / 43,80 |
| Adoption par phase, ms | 30,57 / 28,43 / 28,77 → 18,49 / 21,33 / 17,76 | 57,98 / 52,93 / 54,80 → 52,38 / 56,53 / 55,57 |
| Application par phase, ms | 12,91 / 12,35 / 11,41 → 12,40 / 14,09 / 13,20 | 45,15 / 48,79 / 47,55 → 49,80 / 49,03 / 45,33 |
| Macro-tics publiés/s | 33,85 / 35,52 / 35,12 → 35,04 / 33,81 / 33,98 | 31,51 / 30,47 / 31,49 → 31,12 / 31,50 / 32,21 |

Sur Yes, les trois ancrages moyens économisent entre 4,70 et 7,71 ms face au main perf16. Le relevé antérieur à perf16, refait en début de lot, était de 14,16 à 14,43 ms. Le débit varie de −1,71 à +1,19 macro-tic/s par paire sur Yes et de −0,39 à +1,03 aux Forges. Le coût total des phases aux Forges varie encore entre les paires. Les 18 comparaisons de pixels à état et angle égaux concordent. Données `anchor-*.json`.

Le rejeu strict compare 45 mondes et 554 messages sur Yes, 39 mondes et 743 messages aux Forges. Les sauvegardes et les 105 et 577 événements audio, dans l’ordre, sont identiques. Les 141 tests voisins du lecteur passent, avec un seul worker Vitest. Le groupe de 46 tests repris après la modification de l’historique et le typage passent aussi. Données `phase-*-compare.json`, `anchor-*-compare.json` et les journaux de tests.

L’essai étendant le journal des ancrages à toutes les sections compatibles passe aussi le rejeu strict. Sur Yes, l’adoption d’un ancrage passe de **17,15 / 17,64 à 18,74 / 15,86 ms**. Aux Forges, elle passe de **54,64 / 52,82 à 43,14 / 44,82 ms** et le débit de **31,40 / 32,40 à 30,00 / 31,30 macro-tics/s**. Ces deux paires laissent l’écart d’adoption ouvert sur Yes et le débit baisse dans les deux paires des Forges. La branche conserve le journal ciblé de l’historique. Données `all-*.json`.

Un dernier essai diffère le scellement des copies littérales au moment où une phase les emprunte. Sur Yes à ×6, l’adoption d’un ancrage donne **17,80 / 21,55 / 15,90 → 18,49 / 14,97 / 16,12 ms** et le débit **34,65 / 36,02 / 35,32 → 36,04 / 36,18 / 29,05 macro-tics/s**. L’écart d’adoption change de signe et le débit s’inverse dans la dernière paire. Le lecteur garde le scellement à la capture. Données `cold-*.json`.

### Support des taches au sol

Le lecteur de saleté compare la hauteur des seules cases écrites dans le journal des cases. Une écriture laissant le support à la même hauteur ne déclenche plus de lecture des taches si la révision visuelle de la saleté est aussi identique. Un changement de plancher sous une tache reste visible dès la révision confirmée. Les lectures publiques continuent de prendre en charge les cartes mutables.

Aux Forges à ×6, la sonde attribue 17,0 ms à l’admission des ressources d’une phase, puis 7,7 ms à leur application graphique, 4,0 ms à la saleté, 3,7 ms aux piles et 3,4 ms au compilateur statique. Dans les deux paires de 12 s qui contiennent des phases dans les deux bras, la saleté prend **7,74 / 5,97 → 6,41 / 3,86 ms** par phase. L’application entière prend **51,54 / 43,40 → 52,74 / 32,74 ms**. Le contrôle de la deuxième paire a traité 56 ancrages en 12 s et aucune phase conservant l’ancrage. La dispersion de l’application entière ne permet pas de déduire un gain global. Les 37 tests du groupe saleté, surface et herbe passent, dont la comparaison des pièces avec la voie littérale après pose d’un plancher. Données `application-forges-*.json`.

### Préparation native des dessins

Le profil de Yes à ×1 attribue 62,5 % du temps inclusif de `renderScene` à `_renderObjectDirect` et 39,0 % à `updateForRender`. Le candidat identifie un groupe de dessins par son premier objet. L’apparition d’un groupe plus haut dans la liste triée laisse donc intacte la préparation des groupes suivants. Il conserve aussi une seule vérification de la plage spatiale au moment où Three la soumet, après les éventuels passages d’ombre qui modifient puis rétablissent la plage. Les tests de commandes natives couvrent ces deux cas.

| Cinq paires de 30 s, A/B puis B/A en alternance | Témoin → candidat |
|---|---|
| Yes ×1, p95 RAF, ms | 6,4 / 8,1 / 6,4 / 6,5 / 6,9 → 6,6 / 6,1 / 7,6 / 5,7 / 7,0 |
| Yes ×1, CPU moyen de `renderScene`, ms | 2,37 / 2,70 / 2,52 / 2,65 / 2,44 → 2,43 / 2,41 / 2,63 / 2,45 / 2,78 |
| Yes ×1, images/s | 265,4 / 235,0 / 254,6 / 248,5 / 255,7 → 263,3 / 262,3 / 243,2 / 269,5 / 235,0 |
| Les Forges ×6, p95 RAF, ms | 10,6 / 23,4 / 13,8 / 35,0 / 22,7 → 40,2 / 16,8 / 57,9 / 35,0 / 51,6 |
| Les Forges ×6, CPU moyen de `renderScene`, ms | 3,18 / 3,36 / 3,22 / 3,66 / 3,56 → 3,91 / 3,29 / 3,79 / 3,61 / 4,08 |

Sur Yes, l’écart du p95 par paire est compris entre −2,0 et +1,2 ms. La cible de 5 ms reste ouverte. Les premières fenêtres des Forges dans une partie continue prennent des trajectoires différentes. Les changements de table ou de siège pendant un repas provoquent des ancrages urgents, identifiés par la dépendance `human-14` du Worker. Dans les paires 1, 3 et 5, le relevé indique respectivement **0 / 25 / 4 → 112 / 93 / 92** publications imputées à cette dépendance entre les relevés. Les deux fenêtres les plus lentes de perf16 en comptaient 44 et 45. Cette différence de charge empêche d’attribuer l’écart de p95 au rendu seul. Une série distincte recharge la sauvegarde avant chaque bras. Les pixels des deux chemins concordent à état et angle égaux sur les deux témoins. Données `draws-*.json` et `draws-*.cpuprofile`.

| Les Forges ×6, trois paires de 12 s avec rechargement | Témoin → candidat |
|---|---|
| Ancrages complets appliqués/s | 0,42 / 0,42 / 0,42 → 0,42 / 0,33 / 0,42 |
| CPU moyen de `renderScene`, ms | 3,19 / 3,01 / 3,23 → 4,26 / 2,94 / 3,43 |
| p95 RAF, ms | 11,3 / 10,7 / 11,9 → 14,7 / 10,5 / 12,2 |
| Macro-tics publiés/s | 31,78 / 34,14 / 31,36 → 23,57 / 33,36 / 30,41 |

Dans le premier contrôle opposant les deux caches actifs à ×6, le passage par objet réduit les réenregistrements de 19,63 à 11,26 pour 100 images, avec un CPU de rendu de 3,28 à 3,21 ms. Le second contrôle recoupe une rafale de publications et donne 4,67 à 11,25 réenregistrements pour 100 images. L’alternance après rechargement confirme que la suppression des changements de rang ne suffit pas à qualifier l’activation à ×6. Les 78 tests de commandes, surfaces, cycle de vie, acteurs et chasse du candidat passent. Données `draws-direct-*.json` et `draws-fixed-*.json`.

L’alternance image par image aux Forges vérifie l’effet propre du rendu en gardant les paires au même monde confirmé, au même nombre de dessins et de triangles. Sur 471 paires, le rendu actuel et le candidat prennent **3,42 et 3,41 ms** en moyenne. La différence médiane est nulle et les 5e et 95e centiles de l’écart sont −1,7 et +1,7 ms. Sur 637 paires opposant les deux caches actifs à ×6, leurs moyennes sont **3,06 et 3,11 ms**, avec un écart médian nul et des centiles de −1,3 et +1,5 ms. Le cache reste actif à ×1. Le candidat de rendu est retiré. Données `frames-{ab,cb}-forges.json`.

Les nouveaux relevés des phases aux Forges contiennent en moyenne 1 548 à 3 552 écritures de compteurs de vie des plantes par phase selon la fenêtre observée. Le décodage de ces écritures et la mise à jour des lots graphiques de ressources restent des postes importants. Aucun relevé de perf17 n’a signalé de perte de périphérique WebGPU.

## Schéma 446 · `codex-perf16` · 3 décembre

Départ `08c74431`. Yes est réimporté à zéro tic et sans planète. Les Forges gardent le témoin public de 80 colons. Les données de la session sont sous `tmp/perf-20261202/perf16/`.

### État résident et ancrage graphique

Les phases conservent le même prédécesseur pour l’allocateur, les acteurs, les tâches, les personnages du monde, la flore et les sections de campagne. Les tableaux transportent les lignes modifiées dans l’ordre exact. Les objets transportent les champs modifiés. Les besoins restent dans les lignes d’acteurs et la végétation visible garde son journal de ressources et son lecteur d’apparence existants. Les formes non prises en charge (clés nouvelles, objets partagés avec un autre champ) suivent la voie littérale dans la même transaction.

À ×6, une phase calme peut conserver l’ancrage graphique si le plan de slots des acteurs et le propriétaire de la carte concordent. Les acteurs doivent désormais citer la nouvelle révision du monde, même quand l’ancrage graphique est le même. Les changements urgents et les changements de carte continuent de créer leur ancrage. L’ancrage calme complet revient à la première publication due après trois secondes. Les mises à jour d’état et de mouvement gardent leur cadence d’origine.

Dans le rendu, une phase appliquée sur le même ancrage consulte le journal des structures avant de relire les feux et le vent. Le compilateur statique ne repasse que si le relief, les cases ou la révision des ressources visuelles ont changé. Une discontinuité de présentation retombe sur l’application complète. Les autres consommateurs, notamment les acteurs et les ressources visuelles qui changent, sont encore appelés sur chaque état confirmé.

Le rejeu indépendant reconstitue 45 mondes et 554 messages après 134 macro-tics sur Yes, 39 mondes et 743 messages après 135 macro-tics aux Forges. Les deux sauvegardes et les 105 et 577 événements audio, dans l’ordre, sont identiques. Quatre des cinq phases calmes gardent l’ancrage précédent sur chaque témoin. Sur Les Forges, quatre phases transportent 471 lignes de travaux et 28 écritures du domaine des personnages du monde. Les cinq phases portent 20 écritures de flore et cinq écritures de la carte de campagne. Données `strict-*-compare.json` et `strict-*-b.json`.

Les tableaux à ×6 qui suivent restent le relevé historique. Le nouveau relevé perf17 ci-dessus reprend la comparaison après l’interférence signalée.

| Yes ×6, trois paires Chrome de 12 s | A → B |
|---|---|
| Ancrages complets appliqués/s | 2,66 / 2,58 / 3,08 → 2,41 / 2,41 / 2,50 |
| Phases appliquées sans nouvel ancrage/s | 0 → 0,50 / 0,58 / 0,50 |
| Adoption par ancrage complet, ms | 17,80 / 20,35 / 14,52 → 24,57 / 20,97 / 23,71 |
| Application par ancrage complet, ms | 18,03 / 22,94 / 13,37 → 17,28 / 13,65 / 15,55 |
| Macro-tics publiés/s | 30,29 / 22,89 / 35,46 → 32,57 / 34,95 / 34,49 |

L’adoption par ancrage augmente sur Yes. Les phases conservant l’ancrage coûtent 28,81–33,73 ms à adopter et 11,96–12,58 ms à appliquer. L’écart de débit par paire va de −0,97 à +12,06 macro-tics/s. La plage du candidat est plus serrée dans ces trois relevés.

| Les Forges ×6, trois paires Chrome de 12 s | A → B |
|---|---|
| Ancrages complets appliqués/s | 1,00 / 1,00 / 0,92 → 0,42 / 0,33 / 0,42 |
| Phases appliquées sans nouvel ancrage/s | 0 → 0,58 / 0,58 / 0,58 |
| Adoption par ancrage complet, ms | 64,45 / 57,23 / 51,43 → 43,98 / 54,17 / 47,84 |
| Application par ancrage complet, ms | 60,13 / 58,07 / 51,00 → 45,68 / 56,00 / 46,14 |
| Macro-tics publiés/s | 21,88 / 24,90 / 30,72 → 30,87 / 25,62 / 30,88 |

Les ancrages complets diminuent dans chaque paire. Les phases conservant l’ancrage coûtent 60,41–64,59 ms à adopter et 49,31–53,24 ms à appliquer. Le gain de débit par paire s’étend de +0,16 à +8,99 macro-tics/s. Le volume d’états confirmés appliqués reste proche d’un par seconde. L’adoption totale garde donc un poids important même quand les ancrages se raréfient.

Ordre A/B, B/A puis A/B pour chaque colonie. Les deux bras d’une paire utilisent le même Chrome, en client normal WebGPU, son et musique coupés. La première série a atteint le délai de chargement des ombres dans le témoin des Forges. Une reprise a enregistré le débit sans la ventilation des compteurs d’application. Ces traces restent archivées à part. Les paires reprises en entier avec cette ventilation ont servi au tableau. Le passage sans témoin a notamment enregistré 6,65 macro-tics/s dans le candidat sous forte charge. Aucune perte de périphérique WebGPU n’apparaît dans les journaux. Les dix-huit comparaisons de pixels à état égal concordent. Données `state-windows.json`, `state-{yes,forges}-*.json` et les traces `premier-passage-*` et `sans-attribution-*`.

### Dessins directs déjà préparés

Sur Yes à ×1, l’échantillon Chrome de trois secondes attribue 64,4 % du temps inclusif de `renderScene` à `_renderObjectDirect` et 39,7 % à `updateForRender`. Le nouveau chemin conserve les objets natifs, le pipeline et les groupes de liaison des dessins isolés déjà certifiés. Il rejoue les écritures partagées et soumet le dessin dans le passage actif. La liaison courante reste disponible pour le dessin suivant. Une révision de producteur, de ressource ou de contexte invalide la préparation.

| Yes ×1, cinq paires de 30 s, A/B puis B/A en alternance | A → B |
|---|---|
| Dessins dispensés de préparation par image | 8,98 / 9,21 / 9,50 / 9,15 / 9,09 → 11,25 / 11,18 / 11,27 / 11,29 / 11,28 |
| CPU moyen de `renderScene`, ms | 4,34 / 4,31 / 3,55 / 4,32 / 4,16 → 4,32 / 4,12 / 4,03 / 3,23 / 4,02 |
| p95 RAF, ms | 13,1 / 12,5 / 9,5 / 13,2 / 14,5 → 11,9 / 11,7 / 13,4 / 8,0 / 10,4 |
| Images/s | 145,2 / 149,3 / 177,8 / 149,1 / 136,6 → 149,4 / 153,5 / 157,1 / 203,1 / 164,0 |

Le p95 baisse dans quatre des cinq paires, avec un écart de −5,2 à +3,9 ms. Le CPU moyen de rendu varie de −1,09 à +0,48 ms. La cible de 5 ms reste ouverte. Les mesures de ce tableau permutent les chemins dans une seule partie, sur le même build. Le profil du candidat attribue 60,2 % de `renderScene` à `_renderObjectDirect`. Les échantillons de profilage restent séparés des mesures de cadence. Données `render-windows.json` et `render-*.cpuprofile`.

L’essai aux Forges à ×6 donne des p95 de **22,0 / 27,2 / 31,7 / 31,0 / 47,6 → 25,2 / 18,1 / 61,9 / 94,4 / 38,0 ms**. Le CPU de rendu augmente dans quatre paires. Le chemin direct est donc activé à ×1. Les pixels des deux chemins concordent à trois angles sur chacune des colonies. Un second contrôle aux Forges compare les pixels après la révision 300, qui conserve l’ancrage 298, puis après exécution des lecteurs graphiques de la voie complète au même instant. Les empreintes sont identiques. Donnée `render-forges-retained-pixels.json`.

Le typage final, les 134 tests ciblés en quatre groupes et le dernier groupe de 31 tests passent avec un seul worker Vitest. Le dernier groupe couvre à nouveau la phase, les acteurs et les deux tests de faune voisins. Le rejeu final confirme aussi les champs de recherche et d’historique ajoutés au journal de campagne. Les prochains postes sont le coût d’adoption des phases sur Yes, les lecteurs graphiques encore communs aux deux chemins aux Forges, et les écritures de nœuds et de liaisons que la préparation native conserve sur Yes.

## Schéma 446 · `codex-perf15`

Départ `b4ede5d8`. Yes est réimporté à zéro tic et sans planète. Les Forges gardent le témoin public de 80 colons. Les données de cette session sont sous `tmp/perf-20261202/perf15/`.

### Révision commune aux sections résidentes

Les publications calmes à ×6 peuvent porter une phase d’état. Son en-tête désigne la révision confirmée précédente, la révision suivante et leurs tics Core. L’allocateur est la première famille portée sous forme de delta propre à la phase. Une phase sans allocation reprend le compteur confirmé. Les ressources, les tâches et les données des acteurs empruntent leurs lecteurs existants dans la même transaction. Une tâche qui introduit un identifiant ne devient lisible qu’après validation de l’allocateur, du reste du monde et de l’ancrage physique.

Le rejeu compare l’empreinte de chaque `World` admis, les messages reconstruits, l’ordre des événements audio et les octets de la sauvegarde. Sur Yes, après 134 macro-tics, les 45 mondes confirmés, 554 messages et 105 événements audio sont identiques. Aux Forges, après 135 macro-tics, les 39 mondes, 743 messages et 577 événements audio sont identiques. Cinq phases portent une écriture de l’allocateur dans chacun des deux rejeux. Un test rejette une tâche dont le nouvel identifiant n’est pas couvert, une section décalée et un refus tardif, puis vérifie la même révision réémise et ses pistes de mouvement. Données `strict-*-compare.json`.

Cette tranche conserve la cadence et le réancrage actuels. Les besoins et les travaux empruntent encore les lignes d’acteurs et de tâches. Les variantes de tâche à champs imbriqués ainsi que les personnages du monde restent en données littérales. Pour espacer l’application graphique complète, il faut encore faire lire ces sections dans la phase sans relancer tous les consommateurs de l’ancrage physique. Le front de mouvement conserve aussi ses propres contraintes de disposition des acteurs et de monotonicité.

| Chrome WebGPU à ×6, trois paires de 12 s | A → B |
|---|---|
| Yes, ancrages complets adoptés/s | 2,66 / 2,74 / 3,16 → 2,66 / 2,75 / 2,66 |
| Yes, phases d’état reçues/s | 0 → 0,33 / 0,33 / 0,42 |
| Yes, adoption, ms/ancrage | 18,53 / 19,05 / 15,07 → 19,46 / 18,85 / 17,08 |
| Yes, application, ms/ancrage | 19,12 / 20,40 / 16,97 → 20,92 / 20,24 / 15,89 |
| Yes, macro-tics/s | 30,71 / 28,49 / 35,39 → 30,91 / 31,57 / 34,14 |
| Les Forges, ancrages complets adoptés/s | 0,92 / 1,00 / 0,99 → 1,00 / 0,91 / 1,00 |
| Les Forges, phases d’état reçues/s | 0 → 0,83 / 0,83 / 0,83 |
| Les Forges, adoption, ms/ancrage | 59,95 / 59,38 / 55,93 → 58,53 / 54,75 / 53,07 |
| Les Forges, application, ms/ancrage | 67,32 / 76,35 / 56,26 → 57,07 / 62,17 / 57,88 |
| Les Forges, macro-tics/s | 22,98 / 22,05 / 24,10 → 23,57 / 23,12 / 24,81 |

Ordre A/B, B/A puis A/B dans le même Chrome, client normal, son et musique coupés. A est le départ et B associe la phase d’état aux signatures graphiques ci-dessous. Les ancrages complets incluent les phases d’état puisqu’elles empruntent encore le même chemin d’adoption et d’application. L’écart par paire d’application aux Forges va de −14,18 à +1,62 ms. La plage de débit des deux bras se recoupe et les mesures globales ne séparent pas les deux changements. Les dix-huit comparaisons de pixels à état et angle égaux concordent. Données `state-windows.json` et `state-{yes,forges}-*.json`.

### Application graphique des sections inchangées

La signature des désignations de toit est réutilisée quand le jeton de la section admise est identique. Pour les travaux, l’identité du lot privé scellé permet de garder toute la signature. Un lot modifié conserve la contribution de chaque ligne scellée réutilisée. Les travaux littéraux refont le calcul en un parcours, y compris les variantes dont la progression dépend d’autres données du monde.

Douze paires en alternance sur les mêmes mondes confirmés donnent **112,1 → 80,6 µs** par signature de travaux sur Yes (écart par paire de −43,2 à −8,3 µs) et **149,2 → 103,6 µs** aux Forges (−70,1 à −37,6 µs). Aux Forges, trois des 39 révisions ont un lot privé de travaux. Sur Yes, le parcours littéral explique tout le gain mesuré. Ce banc mesure la signature seule. Données `strict-*-b.log`.

Douze paires rejouent aussi la signature des toits à partir des états admis, avec la couverture déjà préparée comme dans le client. Yes passe de **59,4 à 25,6 µs** (−38,1 à −25,8 µs par paire, 25 réemplois sur 44 états). Les Forges passent de **21,85 à 0,67 µs** (−22,34 à −18,00 µs, 37 réemplois sur 38 états). Chaque chaîne produite est comparée à celle de départ. Le gain qualifié couvre ces deux signatures. L’ampleur du gain d’application complète reste indéterminée dans Chrome. Données `roof-*.log`.

### Préparation des dessins visibles sur Yes

L’échantillonnage Chrome est effectué à part des fenêtres de débit. À ×1, sur le bras de départ, `_renderObjectDirect` occupe 63,9 % du temps inclusif échantillonné dans `renderScene`, dont `updateForRender` représente 38,8 % de `renderScene`. La mise à jour des ombres représente 10,2 % et le parcours `_projectObject` 3,1 % du temps exclusif. Les durées inclusives se recouvrent.

Le candidat laisse les dessins opaques déjà certifiés réutiliser un bundle WebGPU même quand le lot n’a qu’un dessin. Les cinq paires de Yes durent 30 s chacune et alternent A/B, B/A, A/B, B/A et A/B dans une même partie. La période de mesure commence après cinq secondes à vitesse stabilisée.

| Yes ×1 | A → B |
|---|---|
| Dessins dispensés de préparation native par rendu | 8,93 / 9,17 / 9,39 / 9,19 / 9,08 → 11,23 / 11,23 / 11,26 / 11,25 / 11,21 |
| CPU moyen de `renderScene`, ms | 2,88 / 3,17 / 2,86 / 2,89 / 3,02 → 2,75 / 2,88 / 2,83 / 3,00 / 3,23 |
| p95 RAF, ms | 8,0 / 8,6 / 9,1 / 7,0 / 8,0 → 7,1 / 8,5 / 6,9 / 9,3 / 9,9 |
| Images/s | 220,7 / 207,3 / 214,2 / 229,4 / 213,5 → 233,4 / 214,4 / 232,8 / 210,3 / 198,4 |

L’écart par paire du p95 va de −2,2 à +2,3 ms. Le CPU de rendu varie de −0,29 à +0,21 ms par paire. Le candidat est écarté faute de gain reproductible sur Yes. L’objectif de 5 ms au p95 reste ouvert. Données `render-windows.json`, `render-*.cpuprofile` et `singleton-bundles-candidate.patch`.

Aux Forges, cinq paires de 12 s donnent **16,0 / 42,8 / 34,9 / 24,1 / 22,4 → 11,8 / 17,0 / 15,5 / 34,7 / 8,6 ms** au p95. Le débit va de **26,72 / 22,13 / 25,12 / 19,11 / 23,37 → 33,57 / 26,47 / 26,72 / 22,64 / 36,19 macro-tics/s**. Ces fenêtres suivent une partie en cours. Leur cadence d’application varie entre 1,00 et 4,66 ancrages/s selon la fenêtre. Les pixels restent identiques aux trois angles de chaque colonie lors de la comparaison des deux chemins en pause. Aucune perte de périphérique WebGPU n’apparaît dans les journaux `*.gpu.jsonl`.

Le typage et les 131 tests de 18 fichiers passent avec un seul worker Vitest. Le contrôle couvre les phases, les sections résidentes, les acteurs, les ressources et le cycle de vie du rendu. Le reste du temps d’application des Forges tient encore aux sections dont les consommateurs s’appuient sur le tic, les pistes et l’ancrage complet.

## Schéma 446 · `codex-perf14`

Départ `54565ed1`. Témoin Yes réimporté à zéro tic et sans planète. Les Forges gardent le témoin public de 80 colons. Les données de la session sont sous `tmp/perf-20261202/perf14/`.

### Publications calmes aux Forges

Le transport des publications résidentes encode déjà les ressources, les tâches et les acteurs par lignes. Il prescrit un prédécesseur commun à toutes ces sections. À l’inverse, la phase physique référence la disposition des acteurs et le `World` du dernier ancrage. Son lecteur peut faire avancer les pistes, les contacts de travail, les portes, les piles et les repas. Il laisse les champs dont dépendent les validations croisées et les panneaux sur ce dernier `World`.

Une tâche peut introduire un identifiant et référencer à la fois un acteur, un objet ou une plante. L’état d’une carte et les transferts de personnes affectent l’ancrage lui-même. Émettre ou adopter ces sections indépendamment du même prédécesseur permettrait à un lecteur de voir une référence avant son propriétaire ou après son retrait. La durée maximale actuelle du Full calme est conservée. Le passage des besoins, tâches, végétation et données de campagne aux phases reste ouvert. Le prochain changement doit faire avancer ensemble les sections résidentes et leurs lecteurs, puis démontrer au rejeu que chaque révision reconstitue exactement le `World` confirmé.

Le rejeu courant des Forges compare 29 publications successives dans le scénario mixte. Les besoins, tâches et personnages du monde changent chacun dans 25 publications, et 25 envoient un delta de ressources. L’allocateur change dans 21. Espacer les Fulls avec le transport actuel laisserait donc des données absentes du front physique. Données `audit-forges-fields.json`.

### Compteurs de vie des plantes

Le candidat de perf12 est repris sur le Worker fixe. Le triplet de vie contient uniquement l’âge, le compteur d’obscurité et la prochaine vérification. Il n’oblige plus à relire l’aspect, dont l’échéance et les vraies écritures restent prises en compte. Le nouveau test exerce un triplet sur la frontière exacte de changement des feuilles, puis une modification effective de cette frontière.

| Trois paires Chrome de 12 s, ordre A/B, B/A puis A/B | A → B |
|---|---|
| Les Forges ×6, Fulls adoptés/s | 1,00 / 0,91 / 1,00 → 0,91 / 0,91 / 1,00 |
| Les Forges ×6, adoption par Full, ms | 56,34 / 54,89 / 57,63 → 58,30 / 61,90 / 54,07 |
| Les Forges ×6, application par Full, ms | 60,66 / 62,79 / 63,43 → 63,33 / 63,28 / 60,55 |
| Les Forges ×6, macro-tics/s | 25,05 / 22,77 / 24,75 → 19,19 / 20,00 / 24,18 |
| Yes ×1, p95 RAF, ms | 12,5 / 12,7 / 8,4 → 12,5 / 8,3 / 8,4 |

Deux paires complémentaires de 12 s sur Yes à ×6 donnent **30,04 / 31,73 → 31,90 / 32,32 macro-tics/s**. Les Fulls adoptés/s passent de 2,66 / 2,75 à 2,83 / 2,83. L’adoption passe de 18,49 / 18,86 à 17,39 / 18,58 ms par Full et l’application de 19,42 / 18,49 à 18,91 / 18,67 ms.

Les 24 comparaisons à trois angles et même état donnent des pixels identiques. Les fenêtres aux Forges perdent 0,57 à 5,86 macro-tics/s. La politique de publication et le calcul des règles sont identiques dans les deux builds. Cette série ne montre aucun gain du front aux Forges. Données `plants-windows.json`, `plants-fast-windows.json` et `plants-*.json`.

À charge fixe, les trois paires rejouent les mêmes cinq Fulls à ×6 aux Forges par bras. Le lecteur d’aspect passe de 18,90 / 19,39 / 19,90 à 18,69 / 16,80 / 19,82 ms par Full, soit −2,59 à −0,08 ms. Sur les 17 Fulls à ×1 sur Yes par bras, l’écart va de −0,50 à +0,34 ms. Le changement est retenu pour cette préparation et sa preuve d’exactitude. Le coût total du client doit encore être qualifié séparément. Données `scope-summary.json` et `natural-*.log`.

### Application des travaux physiques

La passe physique ne calcule plus les plans, les silhouettes de démolition et les teintes qui appartiennent à la passe des intentions confirmées. Elle produit les marques de cadres, leur progression et les identifiants actifs en un parcours. Le lecteur public `buildJobMarkers` conserve sa passe complète.

Les mêmes publications adoptées sont rejouées en A/B/B/A. La préparation des marques passe de 143,5 à 8,4 µs en médiane sur 42 publications Yes, avec un écart par état de −154,3 à −42,2 µs. Aux Forges, 38 publications donnent 154,3 → 16,2 µs et des écarts de −171,3 à −87,7 µs. Ce sont les coûts de cette passe quand la scène la déclenche. Le banc ne mesure pas un gain de même ampleur sur l’application complète. Le test des marqueurs confirmés compare les lots écrits au lecteur complet. Données `scope-summary.json`.

### Exactitude des publications

Les rejeux stricts relisent les mêmes 554 messages et 105 événements audio sur Yes après 134 macro-tics, et les mêmes 743 messages et 577 événements audio aux Forges après 135 macro-tics. Les sauvegardes sont identiques octet pour octet. Les vérifications d’adoption, des apparences naturelles, des journaux terrain et ressources, de l’index des piles et des porteurs humains sont actives. Données `strict-*-compare.json`.

### Rendu des lots spatiaux

Le candidat conserve le produit projection × vue × monde lorsque les trois matrices d’entrée sont inchangées. Les offsets des commandes indirectes restent identiques. Le banc permute les deux chemins dans une colonie déjà chargée, sur la même incidence de caméra, en A/B, B/A puis A/B, avec la limite logicielle de cadence désactivée. Les tics continuent à avancer entre les fenêtres. La preuve pixel compare les deux chemins dans le même état en pause à trois angles, avant les mesures.

| Yes ×1, trois paires de 30 s | A → B |
|---|---|
| Produits matriciels par rendu | 5,35 / 5,23 / 5,24 → 0,58 / 0,57 / 0,62 |
| CPU moyen de `renderScene`, ms | 3,36 / 2,97 / 3,10 → 3,30 / 3,18 / 3,50 |
| p95 RAF, ms | 10,1 / 8,5 / 7,7 → 8,3 / 8,5 / 13,2 |

Le p95 de Yes varie de −1,8 à +5,5 ms et le CPU moyen de rendu de −0,06 à +0,40 ms par paire. Aux Forges à ×6, trois paires de 12 s retirent aussi environ quatre produits matriciels sur cinq. Leur p95 va de 22,9 / 37,3 / 46,8 à 15,7 / 16,0 / 37,0 ms et leur CPU de rendu varie de −0,42 à +0,46 ms par paire. Les six comparaisons de pixels à état et angle égaux sont exactes. Le candidat est écarté faute de gain reproductible sur Yes. Données `render-windows.json`, `render-{yes,forges}-*.json` et `spatial-matrices-candidate.patch`.

Le contrôle TypeScript et 84 tests ciblés passent en petits groupes avec un seul worker. Aucune perte de périphérique WebGPU n’est apparue dans les fenêtres de perf14. La sonde conserve chaque seconde les tailles déclarées des tampons, textures et ombres, et le nombre de bundles créés, dans les journaux `*.gpu.jsonl`.

## Schéma 446 · `codex-perf13`

Départ `263e49cd`. Le calendrier de simulation, les bancs Worker et WASM et la comparaison avec RimWorld sont consignés dans [l’étude du tic par tic](etude-tic-par-tic-20261202.md). Le prototype est isolé sur `codex-tick-study`. Les données brutes de cette session sont sous `tmp/perf-20261202/perf13/`.

### Pertes de périphérique WebGPU

Les journaux de perf12 signalent `DXGI_ERROR_DEVICE_HUNG` (`0x887A0006`) à la lecture de la raison du retrait D3D12, puis `DXGI_ERROR_DEVICE_REMOVED` (`0x887A0005`) lors d’une allocation. La reprise utilise le client normal, Chrome 158.0.8127.89, AMD RX 5700 XT (pilote 32.0.21045.29003), 1 440 × 1 000, une instance Chrome et une carte ouverte à la fois, cadence de rafraîchissement par défaut. Les fenêtres des Forges à ×6 suivent l’ordre A/B sur 12 s puis B/A sur 36 s. A observe `GPUDevice.lost`, B compte aussi les créations et destructions de ressources. Les quatre fenêtres arrivent à leur terme sans perte. Les deux fenêtres de 36 s progressent chacune d’environ 980 tics locaux.

| Relevé en jeu, sur les fenêtres de 36 s | Mesure |
|---|---:|
| Mémoire dédiée du processus GPU Chrome, A puis B | 892–977 / 938–979 Mio |
| Mémoire partagée du même processus, A puis B | 72–86 / 78–85 Mio |
| Tampons WebGPU, B, début → fin | 306,3 → 311,3 Mio |
| Textures hors ombres, B, début → fin | 244,9 → 246,7 Mio |
| Textures d’ombres, B | 64,0 Mio |
| Bundles créés depuis le chargement, B, début → fin | 841 → 1 295 |

Les tailles WebGPU proviennent des descripteurs des objets créés moins les destructions explicites. Le pilote peut recycler ces ressources, et le comptage inclut les périphériques de l’interface et de la scène. Les bundles n’exposent pas de taille GPU. Leurs créations augmentent pendant la fenêtre alors que le compteur Windows oscille. La perte historique reste inexpliquée. Cette série ne permet ni d’isoler une fuite ni d’attribuer l’incident au seul banc, et aucun correctif de rendu n’a été retenu. Données `gpu-loss.jsonl`, `gpu-process-memory.jsonl` et `gpu-summary.json`.

### Reprise des publications calmes

La phase physique et la publication du `World` ont encore deux chemins d’adoption. `deliverCorePhase297` applique la projection physique et émet ses sons. `deliverSnapshot` actualise le `World` validé, utilisé aussi par la sélection et les panneaux. Le codec résident sait déjà transporter les lignes d’acteurs et de ressources par identifiant. Les tâches sont encore un champ auxiliaire repris comme un bloc après comparaison de la valeur. Le calcul de l’aspect des plantes doit combiner le journal des écritures avec les échéances qui peuvent changer une plante intacte. Les compteurs de vie demeurent une colonne distincte de l’apparence.

La migration doit faire avancer ces révisions dans la transaction d’adoption qui possède le `World`, puis adresser les lecteurs du rendu et de l’interface avec les mêmes changements. Les deux chemins doivent partager un ordre d’admission et un réancrage par Full quand une révision manque. Une phase physique plus riche qui laisse les panneaux sur le dernier `World` n’autorise pas d’allongement de cadence. Le chemin actuel ne contient pas encore ce raccordement et la cadence de cette branche reste celle de `263e49cd`.

### Yes à ×1, images lentes sur 30 secondes

Trois fenêtres de 30 s après cinq secondes de chauffe, dans la même instance Chrome, trois chargements de la même sauvegarde et même pose de caméra. Mode normal, WebGPU, 1 440 × 1 000, son et musique coupés, limite logicielle de cadence désactivée. Le banc associe à chaque intervalle RAF le travail exécuté depuis le rappel précédent. Les mesures suivantes utilisent une seule version du client.

| Mesure | Fenêtre 1 | Fenêtre 2 | Fenêtre 3 |
|---|---:|---:|---:|
| Images/s | 221,1 | 181,9 | 201,3 |
| p95 / p99 RAF, ms | 7,9 / 21,4 | 10,2 / 26,2 | 9,3 / 25,7 |
| p95 hors adoption d’un Full, ms | 7,2 | 9,1 | 8,5 |
| Intervalles de plus de 50 ms | 8 | 13 | 9 |
| `renderScene` / callback RAF, moyennes en ms | 2,84 / 3,78 | 3,43 / 4,59 | 3,07 / 4,12 |
| `renderScene` parmi les 5 % d’intervalles les plus longs, ms | 4,23 | 5,98 | 5,22 |
| Adoption / application parmi ces mêmes intervalles, moyennes en ms | 2,99 / 1,29 | 3,71 / 1,87 | 3,25 / 1,48 |
| Part de ces intervalles avec Full | 23,7 % | 22,8 % | 18,8 % |

Le rendu occupe environ 75 % du callback moyen. Les Fulls coûtent davantage au voisinage des rappels lents et leur suppression seule laisserait le p95 observé hors Full au-dessus de 5 ms. Le banc mesure le travail attribué sur le fil principal et le délai entre rappels. Attribuer le délai restant exige une trace du planificateur et du GPU. Données `yes30-*.json` et `summary-yes30.json`.

## Schéma 446 · `codex-perf12`

Départ `ed24ec89`. Sauvegarde Yes importée à zéro tick, sans planète. Les Forges utilisent le témoin public de 80 colons sur 250 × 250. Mesures dans une instance Chrome WebGPU en mode normal à 1 440 × 1 000, son et musique coupés. La première trace dure 36 s par carte et inclut le coût du profileur. Les fichiers bruts sont sous `tmp/perf-20261202/perf12/`.

### Publications calmes aux Forges à ×6

La trace compte 32 Fulls calmes et quatre Fulls déclenchés par un événement, soit 0,89 Full calme/s et 1,00 Full/s sur la fenêtre. Le fil principal adopte 35 Fulls à 59,35 ms en moyenne et applique graphiquement 36 publications à 64,08 ms. Le débit du front physique est de 24,85 macro-ticks/s et la médiane des durées Worker rapportées est de 33,33 ms. Les compteurs de sous-étapes attribuent chacun environ 362 ms au calque des ressources et au lecteur d’acteurs, sur 37 appels. Leur périmètre est celui des lectures des compteurs aux bornes de la fenêtre.

Le front physique référence la disposition des acteurs et le `World` du dernier Full. Les champs de pose, les portes, les piles, les cibles de repas, les contacts de travail et les sons sont appliqués à cette projection. Les besoins non physiques, les autres tâches, l’aspect des plantes et les données de campagne restent lus sur le `World` validé. Des sections résidentes envoient déjà des colonnes de changements pour les acteurs, les tâches, les températures et les ressources au sein des Fulls. Leurs révisions sont chaînées à celles du décodeur de `World`. Le calque de végétation dispose aussi d’une échéance prouvée avant laquelle une plante inchangée conserve le même aspect.

Pour étirer la cadence, il faut faire parvenir les révisions de ces sections au décodeur de `World` et à ses lecteurs au même front confirmé. Une nouvelle enveloppe qui conserve le même décodage et la même application ferait payer les mêmes coûts. Une projection limitée aux champs visuels laisserait notamment les besoins et les travaux en retard dans les interfaces de jeu.

Le premier essai indexe les échéances de végétation par position dans la liste des ressources. Les trois paires Chrome de 12 s ont les mêmes pixels à trois angles. Sur Yes le nombre médian de lignes visitées passe de 1 074 à 1 070 et le coût médian par Full monte de 0,9 / 1,1 / 1,0 à 1,3 / 1,2 / 1,3 ms. Aux Forges les changements de membres rendent l’index inutilisable à chaque Full. Le coût monte de 17,6 / 15,8 / 15,7 à 20,5 / 18,9 / 19,2 ms. Le nombre de Fulls/s varie de 1,08 à 1,00–1,08. Les baisses observées en adoption et en application aux Forges ne correspondent à aucun travail retiré dans ces deux étapes. L’essai par positions est écarté. Données dans `summary-natural.json`.

Le deuxième essai s’appuie sur le répertoire des identités du journal et retrouve les positions pour les lignes émises. La première paire des Forges passe de 21 094 à 8 475 lignes visitées en médiane par Full, avec des pixels identiques. La préparation coûte 18,1 → 23,9 ms. Le pilote D3D12 a perdu le périphérique WebGPU pendant la deuxième paire des Forges (`DXGI_ERROR_DEVICE_HUNG`, puis `DXGI_ERROR_DEVICE_REMOVED`). Cette paire est exclue et le prototype est écarté. Données dans `directory-*.json`.

Le troisième essai exploite la preuve du codec des ressources que les triplets de vie modifient seulement l’âge, le compteur d’obscurité et la prochaine vérification. La croissance, le début de la période sans feuilles et la borne de changement d’aspect sont évalués selon leurs lecteurs habituels. Le test ciblé fait coïncider cette dernière borne avec une écriture du compteur, puis vérifie un vrai changement de feuillage au tick suivant.

Les quatre paires CPU à charge fixe isolent la préparation de l’aspect. Aux Forges elles lisent cinq Fulls à ×6 par bras et donnent 19,78 / 19,57 / 17,51 / 18,80 → 18,87 / 16,84 / 16,45 / 17,02 ms en moyenne par Full, soit −2,73 à −0,91 ms. Sur Yes elles lisent 17 Fulls à ×1 par bras et donnent 2,00 / 1,99 / 1,68 / 1,69 → 1,75 / 1,79 / 1,75 / 1,64 ms, soit −0,25 à +0,07 ms. Chrome a reproduit la perte du périphérique sur le bras témoin de la tentative sans limite de rafraîchissement. Données dans `summary-life-replay.json` et `life-vsync.log`.

La reprise au rythme de rafraîchissement par défaut a également perdu le périphérique sur le témoin. Le patch des compteurs est archivé dans `natural-life-candidate.patch` et retiré de la branche. La migration des besoins, tâches, végétation et données de campagne vers des phases révisées reste ouverte. Les mesures de ce lot ne qualifient aucun allongement de la cadence des Fulls.

### Profil de la faune aux Forges

Le banc empaqueté mesure 800 macro-ticks après 70 ticks de chauffe. La passe de faune totalise 4 306 ms, dont 1 153 ms sous les fonctions de recherche de chemin identifiées. Les temps ci-dessous sont inclusifs. Le choix de promenade est compris dans la ligne promenade. Le reste comprend notamment le corps de la boucle, la navigation et ses jointures, ainsi que les fonctions sans attribution spécialisée.

| Sous-étape | Temps échantillonné sur 800 macro-ticks | ms par macro-tick |
|---|---:|---:|
| Planification et réconciliation des décisions | 76 ms | 0,10 |
| Besoins et repas | 431 ms | 0,54 |
| Promenade, avec recherches | 1 537 ms | 1,92 |
| Choix de la destination de promenade | 417 ms | 0,52 |
| Danger et fuite | 68 ms | 0,08 |
| Repos | 34 ms | 0,04 |
| Reproduction, ponte et cycle de vie | 106 ms | 0,13 |
| Santé, corps et exposition | 394 ms | 0,49 |
| Échantillons hors des sous-étapes nommées | 1 363 ms | 1,70 |

Le profil du banc complet donne 35,32 ms par macro-tick en moyenne, une médiane de 28,14 ms au suffixe macro et un p95 de 60,13 ms. Données dans `sim-forges.json`, `sim-forges.cpuprofile` et `wildlife-profile.json`.

Le choix de promenade atteint souvent une région par plusieurs cases de sa frontière. Pour une région déjà construite, le parcours utilise directement son identifiant et vérifie une seule fois les bornes de la région. Les entrées encore inconnues gardent le filtre du bloc et l’ordre de construction d’origine. Les portes restent lues dans leur état courant. Les régions candidates, leur poids, l’ordre des tirages et les recherches de chemin restent identiques.

Six séries de 100 macro-ticks après 40 ticks de chauffe permutent trois variantes. A est le départ, B essaie de sortir la lecture du régime avant le parcours des plantes et C ajoute la simplification des frontières. La comparaison B → C isole les frontières. Les trois variantes ont la même sauvegarde sur chaque témoin.

| Temps cumulé dans le parcours des régions | B → C, ms par série | Écart apparié |
|---|---:|---:|
| Yes, 301 parcours | 21,41 / 22,34 / 23,28 / 23,22 / 27,50 / 23,19 → 18,14 / 17,30 / 17,93 / 19,71 / 15,06 / 18,53 | médiane −4,85 ms, de −12,45 à −3,27 |
| Les Forges, 543 parcours | 25,39 / 25,85 / 23,51 / 25,69 / 23,31 / 27,83 → 20,00 / 20,64 / 24,83 / 23,56 / 22,24 / 21,67 | médiane −3,67 ms, de −6,17 à +1,32 |

Le gain mesuré porte sur le parcours des régions. Le coût total du macro-tick varie de −11,07 à +1,68 ms sur Yes et de −1,62 à +11,55 ms aux Forges. L’essai des repas est retiré. Il n’observe qu’une recherche aux Forges par fenêtre et trois sur Yes. Les écarts sur Yes vont de −2,55 à +2,91 ms, avec une médiane de +1,07 ms pour les trois appels cumulés. Données dans `wildlife-{yes,forges}-{a,b,c}*.json`.

### Rendu de Yes à ×1

Sous profileur, `renderScene` prend 4,19 ms sur 5,58 ms par callback RAF. Les échantillons de préparation et de soumission directe des objets totalisent 14 809 ms, dont environ 5 071 ms dans l’entrée de mise à jour des bindings. Les écritures `writeBuffer` prennent 1 180 ms en propre, pour l’ensemble des écritures GPU. Les intervalles RAF sous profileur ont un p95 de 13,7 ms. Les fenêtres sans profileur servent à la comparaison avec le budget de 5 ms.

L’essai regroupe les écritures disjointes d’un tampon d’uniformes lorsque leur étendue tient dans 256 octets. L’intervalle entre deux écritures provient du même miroir CPU et contient les octets déjà soumis. Chaque dessin conserve ses valeurs, ses liaisons et son ordre. Le relevé des appels WebGPU porte sur 120 images par bras après la fenêtre de débit.

| Yes ×1, quatre paires de 30 s A/B, B/A, A/B, B/A | A → B | Écart apparié |
|---|---:|---:|
| Écritures d’uniformes par image | 153,8 / 156,8 / 161,1 / 159,5 → 72,6 / 90,8 / 73,3 / 73,3 | −87,8 à −66,0 appels |
| Octets d’uniformes par image | 1 986 / 1 893 / 1 978 / 1 993 → 3 925 / 3 517 / 4 023 / 4 008 | +1 624 à +2 045 octets |
| Images/s | 181,1 / 190,6 / 188,4 / 184,8 → 191,2 / 183,0 / 188,7 / 189,5 | −7,6 à +10,1 |
| p95 RAF | 10,4 / 9,3 / 9,6 / 9,7 → 9,1 / 9,9 / 9,5 / 9,4 ms | −1,3 à +0,6 ms |
| Rendu CPU par callback | 3,48 / 3,34 / 3,38 / 3,45 → 3,34 / 3,47 / 3,38 / 3,38 ms | −0,15 à +0,13 ms |

Les douze prises à trois angles sur Yes sont identiques pixel à pixel. La dispersion du p95 et du débit empêche d’attribuer un gain global à la réduction des appels. Le p95 de cette session se situe entre 9,1 et 10,4 ms sur les deux bras. Données dans `summary-uniforms.json` et les huit fenêtres `uniforms-yes-*.json`.

Aux Forges à ×6, trois paires de 12 s donnent 154,5 / 150,9 / 137,4 → 77,6 / 73,8 / 75,3 écritures par image. Le débit donne 98,8 / 97,6 / 93,2 → 89,2 / 100,3 / 97,8 i/s, le p95 15,1 / 15,0 / 15,9 → 17,2 / 14,6 / 14,7 ms, et le débit du front 25,38 / 25,47 / 24,55 → 24,64 / 25,82 / 24,01 macro-ticks/s. Les écarts appariés sont de −9,7 à +4,5 i/s, −1,2 à +2,1 ms au p95, et −0,73 à +0,35 macro-tick/s. Les neuf prises des Forges ont les mêmes pixels. Données dans `summary-uniforms-forges.json`.

### Vérifications d’identité

Le rejeu strict de la branche finale retrouve les mêmes 554 messages et 105 événements audio sur Yes après 134 macro-ticks. Aux Forges, il retrouve les mêmes 743 messages et 577 événements audio après 135 macro-ticks. Il adopte 45 Fulls et 497 phases sur Yes, 39 Fulls et 508 phases aux Forges. Les deux sauvegardes sont identiques octet pour octet. Les vérifications exhaustives de la végétation, des journaux de terrain et de ressources, de l’index des piles et des porteurs humains sont actives dans ces rejeux. Données dans `replay-final-{yes,forges}-strict.json`.

Quatre petits groupes Vitest avec un worker donnent 80 tests verts, dont le cas supplémentaire du prototype de végétation. Ils couvrent les cultures, le transport des ressources, les marqueurs de chasse, la faune, les acteurs et leurs phases. Le passage complet du fichier historique des promenades a été interrompu pendant ses migrations répétées. Le cas ciblé sur le calcul de l’attente passe. Le typage est vert.

### Dernières fenêtres Chrome exploitables

Ces plages portent sur le bras avec regroupement des écritures, seul changement produit dans ces builds. La perte du périphérique empêche la mesure Chrome de la branche combinée. Les 21 vues de ce bras correspondent à celles du témoin. Le regroupement est retenu pour la réduction directe des appels WebGPU et la dispersion des résultats globaux.

| Mesure | Yes ×1 | Les Forges ×6 |
|---|---:|---:|
| Débit graphique | 183,0–191,2 i/s | 89,2–100,3 i/s |
| RAF p95 | 9,1–9,9 ms | 14,6–17,2 ms |
| RAF p99 | 22,2–22,8 ms | 91,3–104,7 ms |
| Intervalles RAF de plus de 50 ms | 8–9 en 30 s | 26–29 en 12 s |
| Front livré | 6,00–6,03 macro-ticks/s | 24,01–25,82 macro-ticks/s |
| Calcul Worker par macro-tick, médianes de fenêtre | 5,0–6,0 ms | 30,59–39,13 ms |
| Fulls émis par seconde | 2,80–2,87 | 1,08–1,15 |
| Adoption par Full | 13,51–14,67 ms | 53,58–58,22 ms |
| Application par Full | 10,27–10,99 ms | 54,47–61,52 ms |

Les plus gros coûts ouverts restent l’admission et l’application des Fulls aux Forges, la planification et les décisions de faune dans le Worker, puis la préparation des objets dans Three sur Yes. La soumission directe reste le premier poste visible du profil sur Yes.

L’empreinte du RWS privé est identique avant et après le lot. Les builds temporaires, l’import local et le rapport privé ont été retirés. Les mesures brutes et les scripts de qualification restent sous `tmp/perf-20261202/perf12/`. La marge finale sur C: est de 17,50 Gio.

## Schéma 446 · `codex-perf11`

Départ `9e0314db`. Yes est importée à zéro tick, sans planète. Les Forges utilisent le témoin public. Les mesures jouent dans une seule instance Chrome WebGPU en mode normal à 1 440 × 1 000, son et musique coupés. La trace CPU initiale dure 36 s après chauffe par témoin. Les comparaisons de cadence utilisent ensuite des fenêtres sans profileur.

### Ce que publient les Fulls de cadence calme

Les phases sont ancrées dans la population du dernier Full. Elles font avancer les acteurs, les segments de déplacement et les projectiles. Elles transportent les portes, les piles touchées, les contacts de travail ou de repas et les événements audio, selon les reçus de leurs producteurs. Les Fulls rapprochent l’état complet du front. Ils publient les dossiers non physiques des acteurs, dont les besoins, les comptes et les tâches, les mises à jour des plantes et des traces au sol, les structures et zones, le climat et l’état de campagne. Ils installent aussi l’ancrage suivant. Un changement de population, une rupture de dépendance ou un événement discret peut demander un Full indépendamment de la cadence.

Aux Forges à ×6, la trace compte 34 Fulls de cadence calme sur 38 émissions. Le fil principal adopte 37 Fulls à 65,81 ms en moyenne et en applique 36 à 61,56 ms. Le Worker est à 25,94 ms par macro-tick en médiane et la fenêtre reçoit 29,2 macro-ticks/s. Sur Yes à ×1, le rendu prend 3,37 ms sur 4,42 ms par callback RAF. Les chiffres de la trace incluent le coût du profileur. Les reçus, événements et cadence de publication restent actifs pendant les essais.

La lecture indépendante des 38 deltas du rejeu des Forges voit 34 changements des dossiers de faune et de colons, de la saleté, des travaux, des températures et de la météo, ainsi que 34 deltas de ressources et de piles. Le toit, la zone de maison, les zones de stockage et les objets emballés restent identiques dans cette séquence. La colonne des compteurs cible une section où les lignes changent réellement tandis que leur dessin peut rester identique. Ce lot conserve les Fulls de cadence et leurs ancrages.

La trace des Forges attribue 179 ms à la préparation des traces au sol, dont 69 ms à la copie de leurs enregistrements et 26 ms à la lecture des valeurs avant copie. Beaucoup de lignes ne changent que `nextCheckCore`. Ce compteur ne contribue pas au dessin. L’essai transporte l’identité et le compteur seul lorsque la forme, l’ordre des clés et toutes les autres valeurs du record scalaire sont prouvés identiques. Le Main reconstruit la ligne complète dans le monde admis. Le jeton de dessin est conservé si l’ordre, les identités et les cinq valeurs visibles restent identiques. Le calque peut alors réutiliser ses pièces lorsque le journal des cases prouve aussi l’absence de changements de support. Le lecteur public et les cas mixtes conservent leurs vérifications.

Trois paires Chrome de 12 s après chauffe, dans l’ordre A/B, B/A, A/B. A est `9e0314db`, B contient la colonne des compteurs et le jeton de dessin. Les autres candidats sont absents de ces builds. Les écarts donnés sont B moins A.

| Mesure | Yes ×1, A → B | Les Forges ×6, A → B |
|---|---:|---:|
| Préparation de la saleté par Full, ms | 0,25 / 0,19 / 0,28 → 0,17 / 0,15 / 0,15 | 5,30 / 5,91 / 6,16 → 1,91 / 1,88 / 1,93 |
| Préparation de la saleté par Full calme, ms | 0,27 / 0,21 / 0,31 → 0,17 / 0,16 / 0,16 | 6,17 / 6,46 / 6,68 → 2,03 / 2,03 / 2,09 |
| Rélectures des pièces de saleté | 33 / 35 / 32 → 21 / 18 / 19 | 12 / 11 / 11 → 11 / 11 / 12 |
| Coût de toute l’adoption par Full, écart apparié | −1,57 à +0,56 ms | −4,11 à +0,64 ms |
| Coût de toute l’application par Full, écart apparié | −1,57 à +0,17 ms | −1,92 à +11,63 ms |
| Images/s | 209,8–346,5 → 251,1–306,6 | 105,7–128,1 → 106,1–126,0 |
| P95 RAF, ms | 4,9–8,0 → 5,6–6,6 | 13,2–15,0 → 12,8–14,0 |
| Front, macro-ticks/s | 5,99–6,03 → 5,99–6,01 | 25,40–26,69 → 26,39–26,72 |

Les Forges envoient 7 340 à 8 046 compteurs et 33 à 34 lignes complètes par fenêtre candidate, contre 7 417 à 8 256 lignes complètes pour A. Le gain de préparation est de 3,39 à 4,23 ms par Full et de 4,14 à 4,59 ms par Full calme. Les surfaces ou les traces changent encore à chaque application des Forges dans ces fenêtres. Le temps global d’application ne baisse pas de manière constante. Sur Yes le calque réemploie ses pièces 13, 15 et 17 fois selon la fenêtre. La cadence est inchangée. Les 18 prises à trois angles ont des pixels identiques. Données dans `summary-calm-filth.json` et `summary-calm.json`.

### Profil long du Worker des Forges

800 macro-ticks après 70 d’échauffement avec le banc empaqueté et le propriétaire fermé. Le banc instrumenté donne 33,76 ms en moyenne, 25,78 ms en médiane de frontière et 58,93 ms au p95. Les inclusifs ci-dessous soustraient les échantillons de recherche de chemin identifiés dans l’arbre. Les familles peuvent s’imbriquer.

| Famille | Temps CPU inclusif | Échantillons hors recherche de chemin |
|---|---:|---:|
| Décisions de la faune | 4 043 ms | 2 942 ms |
| Familles de planification | 1 472 ms | 1 237 ms |
| Besoins | 1 013 ms | 1 013 ms |
| Exécution des travaux | 966 ms | 966 ms |
| Thermique et flore | 874 ms | 874 ms |

Le comportement de la faune occupe 500 ms en propre, les évaluations médicales animales 85 ms et la préparation de la reproduction 120 ms inclusifs. La récolte des ressources prend 544 ms inclusifs et 251 ms en propre. Données dans `sim-forges.cpuprofile`, `sim-forges-scopes.json` et `sim-forges.json`.

L’entretien de la faune garde le préfixe initial de population pendant les naissances, prépare les seules continuations et décisions de reproduction de la phase courante et ne construit l’annuaire des partenaires qu’en cas de continuation. Les animaux sans état de vol évitent la préparation de la réception d’un vol. La décision animale reprend le bilan médical déjà établi au point où le dossier d’un animal mobile vient d’être réconcilié. Les actes eux-mêmes et leur ordre restent identiques.

La récolte utilise l’annuaire des identités déjà admis lorsqu’il désigne l’unique ligne exacte. La suppression remplace la collection dans le même ordre par copie native et conserve le même reçu de journal. Un appel public ou un répertoire inconnu retrouve le parcours exhaustif.

Six répétitions des trois bras, avec inversion et rotation de l’ordre, par témoin. Les mesures portent sur 150 macro-ticks après 45 d’échauffement. Les deux optimisations sont isolées l’une de l’autre. Toutes les empreintes des sauvegardes sont identiques par témoin.

| Poste isolé | Les Forges, médianes A → B | Les Forges, écarts appariés | Yes, médianes A → B | Yes, écarts appariés |
|---|---:|---:|---:|---:|
| Faune par macro-tick | 5,455 → 5,285 ms | −0,793 à +0,124 ms | 5,804 → 5,425 ms | −0,857 à +0,116 ms |
| Préparation de la reproduction par macro-tick | 0,170 → 0,097 ms | −0,088 à −0,063 ms | 0,182 → 0,109 ms | −0,082 à −0,063 ms |
| Récolte par appel | 2,337 → 1,458 ms | −1,195 à −0,451 ms | 1,330 → 1,467 ms | −0,219 à +0,679 ms |

Le gain du chemin de récolte est observé sur les six fenêtres des Forges, avec 26 suppressions prises en charge par fenêtre. Yes ne réalise qu’une récolte par fenêtre. La médiane des écarts sur le temps global par macro-tick est de −0,218 ms pour la faune aux Forges (−4,473 à +0,851) et −0,858 ms sur Yes (−2,224 à +0,893). Pour la récolte, ces médianes sont de −0,563 ms aux Forges (−1,288 à +0,744) et −0,825 ms sur Yes (−4,071 à +2,055). Les amplitudes excluent une attribution stable des écarts globaux. Données dans `summary-sim-pairs.json` et `sim-pairs.json`.

### Travail du graphe Three sur Yes

Sur les 6 824 RAF de la trace initiale, `_projectObject` cumule environ 994 ms dans le rendu du monde, dont 256 ms de tests de frustum. La mise à jour des matrices d’objets cumule 630 ms (0,092 ms par RAF), le tri des listes 85 ms et les appels `updateNode` 116 ms. La préparation des liaisons, distincte du tri et des matrices, en prend 5 183 ms. Les conteneurs résidents des ressources, des piles et des acteurs disposent déjà d’un chemin de matrices qui conserve les sous-arbres prêts. Les mesures et comptes du test suivant portent sur les groupes de sols, traces, toits et portes.

Le premier essai retient les matrices locales de six producteurs. Sur Yes, à chaque parcours monde, les compositions passent de 80 à 74 et les écritures monde de 82 à 75. Il reste 122 visites de matrices, 216 visites de la projection principale et 43 tests du frustum principal par parcours. Sur douze paires de 100 RAF, l’écart médian apparié du rendu CPU est de −0,050 ms (−0,600 à +0,450). Aux Forges il est de −0,075 ms (−0,550 à +0,700). Les six vues sont identiques. Données dans `summary-final-matrices.json`.

Le second essai couvre 23 objets à transformée locale fixe. Les conteneurs restent à leur position de fabrication, et seuls leurs descendants changent de pose quand les producteurs l’exigent. Le candidat utilise le mécanisme existant de rétention locale et d’invalidation lors d’un rattachement. Sur Yes il fait passer les compositions locales de 79 à 56 et les écritures monde de 81 à 56 par image. La passe principale garde environ 215 objets visités et 43 tests de frustum. La base offre environ 81 objets au traitement des nœuds, dont 80 avec la même version de matériau que lors du traitement précédent. Cette version ne certifie pas la constance des uniformes eux-mêmes. La sonde compte environ 70 envois de liaisons par parcours en incluant les passes auxiliaires.

Sur seize paires de 100 RAF, la médiane de l’écart CPU est de −0,100 ms sur Yes (−0,700 à +0,750, 11 baisses) et de −0,025 ms aux Forges (−1,300 à +1,300, 8 baisses). Aux Forges, les compositions locales passent de 329 à 306 et les écritures monde de 333 à 306. Les six vues sont identiques. Le travail de matrices effectivement retiré est mesuré. Les temps CPU restent dispersés. Données dans `summary-graph-matrices.json`.

Le premier contrôle des builds confirme 79,67 → 56,37 compositions et 81,67 → 56,37 écritures monde sur Yes. Aux Forges les comptes sont 329 → 306 et 333 → 306. Les six vues ont les mêmes pixels. Les six binaires Worker sont identiques octet pour octet. Ce contrôle donne un p95 de 7,1 → 8,7 ms sur Yes à 210,9 → 211,1 images/s. Le p95 des Forges donne 15,5 → 15,3 ms. Données dans `matrix-*.json` et `matrix-worker.sha256`.

Trois paires supplémentaires sur Yes donnent un p95 de 7,1 / 8,2 / 9,8 → 8,0 / 7,4 / 8,2 ms, avec une dispersion appariée de −1,6 à +0,9 ms. Le rendu CPU par callback varie de −0,521 à +0,365 ms. Les neuf vues comparées sont identiques. La hausse de p95 du premier contrôle ne se répète pas systématiquement. La rétention est conservée pour la réduction vérifiée des compositions et écritures de matrices. Données dans `summary-matrix-yes.json`.

### Qualification finale dans le client

Trois paires de 10 s sans profileur après chauffe, dans l’ordre A/B, B/A, A/B. A est `9e0314db`, B contient les trois optimisations de publication et simulation `bd7a4e3e`, `40ac613d` et `fe6dd41d`. Les diagnostics de matrices sont exécutés après les fenêtres de cadence. Les 18 prises à trois angles gardent les mêmes pixels à vue et tick identiques.

| Mesure | A | B | Écart apparié B − A |
|---|---:|---:|---:|
| Yes ×1, images/s | 218,3 / 256,7 / 288,1 | 269,9 / 273,8 / 224,1 | −63,9 à +51,5 |
| Yes ×1, p95 RAF (ms) | 7,3 / 6,4 / 5,6 | 6,3 / 5,9 / 7,5 | −1,0 à +1,9 |
| Les Forges ×6, images/s | 100,4 / 110,3 / 97,4 | 121,5 / 118,0 / 121,1 | +7,7 à +23,7 |
| Les Forges ×6, p95 RAF (ms) | 15,9 / 14,6 / 15,1 | 14,1 / 14,6 / 14,0 | −1,8 à 0,0 |
| Les Forges ×6, p99 RAF (ms) | 92,2 / 84,4 / 95,8 | 68,6 / 71,0 / 71,6 | −24,2 à −13,4 |
| Les Forges ×6, adoption par Full (ms) | 63,4 / 60,3 / 63,4 | 58,3 / 53,3 / 55,4 | −8,0 à −5,1 |
| Les Forges ×6, application par Full (ms) | 60,6 / 58,4 / 55,8 | 57,6 / 53,8 / 58,0 | −4,7 à +2,2 |
| Les Forges ×6, médiane Worker par macro-tick (ms) | 36,29 / 32,70 / 30,37 | 30,70 / 26,24 / 29,19 | −6,47 à −1,18 |
| Les Forges ×6, front (macro-ticks/s) | 26,57 / 27,45 / 25,54 | 27,93 / 28,14 / 28,48 | +0,69 à +2,94 |

Le front, l’adoption et le p99 des Forges s’améliorent dans les trois paires. Ces écarts portent sur le lot complet. Les sondes isolées mesurent les coûts réellement retirés dans chaque poste. Les cibles de 36 macro-ticks/s aux Forges et 5 ms de p95 sur Yes restent ouvertes. Données dans `summary-final.json` et `final-*.json`.

### Contrats

Les quatre petits groupes Vitest donnent 119 cas verts dans 16 fichiers, avec un Worker. Ils couvrent la saleté et ses supports, les ressources, la faune, les acteurs, les marqueurs et les phases. Les deux anciennes suites de reproduction v121 figurent dans `tests/retired-tests.txt` et sont écartées par la configuration standard. Le groupe complémentaire de 24 cas de saleté et reproduction passe, ainsi que les 36 cas de la reprise du groupe matrices, faune, acteurs et phases. Le typage et le build Pages passent.

Le rejeu strict adopte les deux variantes sur la même horloge. L’oracle indépendant reconstruit chacun des mondes et développe les compteurs en lignes littérales avant comparaison. Yes retrouve 554 messages et 105 événements audio après 134 macro-ticks, Les Forges 743 messages et 577 événements après 135. Les sauvegardes sont identiques octet pour octet par témoin. Les vérifications d’adoption, des apparences naturelles, des journaux terrain et ressources, de l’index des piles et des porteurs humains sont actives. Données dans `replay-*-strict.json` et `replay-*-a/b.json`.

L’empreinte SHA-256 du RWS privé est inchangée. Les builds temporaires, l’import local et le rapport privé ont été retirés. Les mesures et leurs scripts restent dans `tmp/perf-20261202/perf11/`. C: dispose de 17,90 Gio libres après nettoyage.

## Schéma 446 · `codex-perf10`

### Contrôle de perf9 sur Yes à ×1

Quatre paires de 10 s après chauffe, à caméra fixe, dans une seule session Chrome WebGPU en mode normal à 1 440 × 1 000, son et musique coupés. A correspond à `d6ca49e5`, B à `c577c2db`. Le sens alterne A/B, B/A, A/B, B/A. Les deux versions chargent le même import Yes à zéro tick.

| Mesure | Perf8 A | Perf9 B | Écart apparié B − A |
|---|---:|---:|---:|
| Images/s | 210,3 / 207,0 / 210,4 / 246,3 | 241,1 / 217,2 / 227,1 / 239,4 | −6,9 à +30,8 |
| P95 RAF, ms | 7,7 / 7,6 / 7,9 / 6,6 | 6,8 / 7,2 / 7,1 / 6,7 | −0,9 à +0,1 |
| Rendu CPU par RAF, ms | 2,62–3,11 | 2,68–2,98 | −0,39 à +0,07 |
| Présentation des phases, ms/s | 5,7–6,1 | 5,1–5,5 | −0,9 à −0,4 |

Perf9 gagne dans trois paires sur quatre. Perf8 lui-même descend à 207–246 images/s dans cette session et son p95 dépasse la plage historique de 5,6–6,4 ms dans les quatre fenêtres. L’écart entre les qualifications se retrouve donc aussi sur le témoin. La comparaison alternée ne reproduit pas de régression de perf9. Le contact alimentaire déclenche un Full dans chaque fenêtre A et aucun dans B. Les 12 vues fixes appariées ont des pixels identiques. Données dans `tmp/perf-20261202/perf10/summary-regression.json` et `summary-regression-fulls.json`.

### Attribution GPU de la passe principale de Yes

La sonde intercale des images normales et des images où elle retire une seule famille dans la passe principale, avec timestamps du même passage WebGPU. Les écarts mesurent la contribution marginale dans cette scène et dépendent aussi de la profondeur et des surfaces rendues visibles par le retrait. L’herbe produit le plus grand écart, malgré un seul objet soumis par Three. Le masque propose 65 227 instances sur 80 275, mais le seuil d’activation de 20 % laisse le dessin direct traiter les 80 275 dans ce cadrage. Les médianes de baisse GPU sont de 1,21 ms pour l’herbe (−0,78 à +1,44), 0,46 ms pour les sols et piles, 0,37 ms pour les autres végétaux, 0,35 ms pour les acteurs et 0,31 ms pour les structures. La saleté et les autres transparences n’ont pas d’effet stable dans ce cadrage. La trace brute et son annuaire des objets sont dans `gpu-yes-b1.json` et `gpu-yes-b1-summary.json`.

Un premier shader écourtait le calcul pour les brins déjà dégénérés par le masque. Trois paires Chrome de 8 s par témoin gardent les 18 vues fixes identiques. Sur Yes le temps médian de la passe principale varie de −0,32 à +0,24 ms selon la paire, avec deux hausses. Son p95 reste entre 2,36 et 2,39 ms sur les deux versions. Aux Forges les médianes restent entre 2,78 et 2,80 ms. L’écart apparié de p95 RAF va de −1,1 à +0,7 ms sur Yes et de −0,1 à +1,3 ms aux Forges. L’essai a été retiré.

Le deuxième essai lit directement le texel de couverture qui contient la racine du brin et ne calcule que la transition de densité de sa bande. Sur Yes, 40 paires de timestamps natifs donnent 1,117 → 1,145 ms en médiane par bras et +0,002 ms en médiane des écarts appariés (−1,255 à +2,568). Aux Forges, 39 paires donnent 2,809 → 2,787 ms, avec un écart médian de −0,003 ms (−1,558 à +1,572). Les trois vues fixes de chaque témoin sont identiques. Ce shader reste hors du produit. Le deuxième relevé d’attribution confirme que l’herbe et les autres végétaux dominent les contributions positives, avec respectivement 0,50 et 0,81 ms dans cette série. Aucune eau n’est soumise dans ce cadrage. L’identification automatique ne sait pas isoler le relief de cette version compilée. Données dans `summary-grass-gpu.json`, `summary-resource-trials.json` et `resource-yes-b1-summary.json`.

Dessiner l’herbe plus tard dans la liste opaque donne un écart GPU médian apparié de +0,001 ms sur 40 paires de Yes et +0,042 ms sur 37 paires des Forges. Deux des trois angles de Yes changent des pixels. L’ordre reste celui du témoin. Données dans `summary-chunks-order-trials.json`.

Le relevé dans les listes de soumission de Three inclut aussi les pages rejouées par commandes natives. Il compte deux pages de terrain, sept dessins de sols et piles, cinq de végétation hors herbe, cinq de structures, deux de roches, un dessin d’herbe et aucun d’eau dans le cadrage de Yes. Les retraits appariés donnent les plus grandes contributions médianes aux sols et piles (0,93 ms), à la végétation (0,73 ms) et aux structures (0,64 ms) sur cette série. L’herbe (0,20 ms) et le terrain (0,18 ms) restent dispersés. Chaque retrait découvre une partie de la scène, donc ces contributions varient avec la charge et la profondeur et ne s’additionnent pas. Données dans `coverage-yes-b1-summary.json`.

Le relevé répété par famille sépare un dessin de sol de six dessins de piles. Leurs retraits donnent 0,04 et 0,27 ms en médiane avec des écarts qui changent de signe. La végétation hors herbe retrouve 0,71 ms, l’herbe 0,44 ms et le terrain 0,35 ms. La contribution de la végétation est celle qui se retrouve sur les deux relevés des listes de soumission. Données dans `final-yes-a1-summary.json`.

L’essai du seuil indirect écarte 15 048 brins sur Yes et 15 124 aux Forges, en passant d’un dessin à douze. Les six vues fixes restent identiques. Les 40 paires GPU de Yes donnent un écart médian de −0,028 ms (−1,276 à +1,067), avec 25 paires en baisse et une médiane par bras de 1,339 → 1,399 ms. Les Forges donnent −0,095 ms en médiane sur 39 paires (−1,050 à +1,322). Le seuil reste celui du témoin vu la dispersion et son effet sur la référence prioritaire. Données dans `summary-coverage-trials.json`.

### Application des ressources et simulation des Forges

Dans la trace CPU de référence, `updateWorldChunks` prend 176 ms sur 24 Fulls. La préparation des listes de ressources des chunks en prend 21 ms, la remise à jour des bases de recul des arbres 14 ms, la génération des identités 13 ms et le redimensionnement 11 ms. Limiter la remise à jour des bases au journal de croissance et de recul réduit les visites médianes de 143 à 95 aux Forges sur six paires de Fulls. Le gain de temps reste incertain, avec un écart médian de +1,65 ms pour l’appel complet (−9,9 à +3,6). Sur 14 paires du même geste de croissance contrôlé aux Forges, les pixels sont identiques et l’application des ressources passe de 1,20 à 1,15 ms (écarts −0,30 à +0,30 ms). Aucun redimensionnement correspondant n’a été observé pendant la fenêtre Yes. L’essai a été retiré.

Pour préparer les lots de ressources, l’annuaire résident lit les mêmes ordinaux du monde admis. Il réunit validation et collecte dans une seule passe, puis trie uniquement les lots dont les ordinaux ne sont plus croissants, notamment après un déplacement ou une réinsertion. Les membres, références, lots vides et ordre des lots restent identiques. Dans le client des Forges à ×6, 35 paires portant sur les mêmes appels et 78 781 lignes donnent 29,0 → 25,5 ms cumulés. Les quatre blocs donnent 3,8 → 3,1, 5,8 → 5,3, 9,1 → 8,0 et 10,3 → 9,1 ms. L’écart par paire va de −0,6 à +0,4 ms. Le contrôle vérifie directement toutes les références et leur ordre. La fenêtre normale de Yes n’a pas traversé ce chemin. Données dans `summary-chunks-order-trials.json`.

Le profil de 240 macro-ticks des Forges attribue 306 ms au bloc thermique et végétal. La flore sauvage en prend 139 ms, le cycle des plantes 47 ms, les geysers naturels 45 ms. Les voisinages de la flore coûtent 31 ms, et la reconstruction des empreintes pleines pour les geysers 32 ms. Borner l’invalidation des voisinages aux chunks touchés et à leurs quatre voisins laisse les 2 203 demandes et 622 recalculs des Forges inchangés sur 240 macro-ticks mesurés. Dans quatre paires de 130 macro-ticks après 40 d’échauffement, le temps moyen du banc bouge de −0,49 à +0,27 ms aux Forges et de −0,90 à +0,75 ms sur Yes. Toutes les sauvegardes sont identiques par témoin. L’essai a été retiré. Données dans `flora-ab.json` et `flora-count-*.log`.

Les geysers naturels et les générateurs géothermiques reprennent les empreintes déjà calculées par l’annuaire partagé des bâtiments. Une construction qui laisse les empreintes pleines inchangées conserve exactement le même ensemble de cellules exclues. Une destruction, une nouvelle empreinte pleine ou une perte du témoin d’appartenance reprend les empreintes courantes. Les 183 lectures des Forges reconstruisent l’ensemble 30 → 1 fois et prennent 43,53 → 1,75 ms au total sur le passage instrumenté. Le banc intégré en quatre paires varie de −0,27 à +4,66 ms par macro-tick aux Forges et de −4,03 à +1,68 ms sur Yes, à sauvegarde identique. Ce banc ne montre pas de gain global. Données dans `heat-ab.json` et `heat-count-*.log`.

Le contrôle sur les mêmes appels confirme exactement les cellules et leur ordre. Les quatre blocs alternés des Forges donnent 11,36 → 2,19, 9,49 → 0,10, 16,92 → 0,16 et 17,56 → 0,12 ms. Yes ne demande aucune empreinte de geyser dans cette séquence. Données dans `heat-dual-*.log`.

Le rejeu strict sur la même horloge virtuelle compare les messages et sauvegardes des deux versions. Yes retrouve 554 messages et 105 événements audio dans le même ordre après 134 macro-ticks. Les Forges retrouvent 743 messages et 577 événements audio après 135 macro-ticks. Chaque sauvegarde a la même empreinte octet pour octet. Les vérifications de l’adoption, des apparences naturelles, des journaux terrain et ressources, de l’index des piles et des porteurs humains sont actives. Données dans `replay-*-strict.json` et `replay-*-a/b.json`.

Les petits groupes Vitest à un Worker donnent 107 cas verts, dont les 31 cas des groupes faune, acteurs, marqueurs de chasse et phases. Deux échecs sont reproduits sur `c577c2db` même. Le lot de traits attendu par `origami-resource-zero-wear` est vide à la ligne 52. `resident-resource-base-v431` relève une différence des versions d’attributs GPU de la culture entre les chemins résident et de référence à la ligne 166. Les assertions sont conservées. Données dans `tests-*.log` et `baseline-*.log`.

Le typage `tsc --noEmit` et le build Pages passent avec les deux optimisations.

### Qualification finale dans le client

Trois paires de 8 s après chauffe dans une seule session Chrome WebGPU en mode normal. A est `c577c2db`. B contient `f0018069` et `fc958581`. La caméra, le format et les réglages audio sont identiques au contrôle perf8/perf9. Les écarts appariés sont donnés en B moins A.

| Mesure | A | B | Écart apparié |
|---|---:|---:|---:|
| Yes ×1, images/s | 236,4 / 302,5 / 227,1 | 200,8 / 288,5 / 242,9 | −35,6 à +15,8 |
| Yes ×1, p95 RAF (ms) | 7,2 / 6,2 / 7,4 | 8,4 / 5,9 / 6,9 | −0,5 à +1,2 |
| Yes ×1, p99 RAF (ms) | 24,0 / 17,9 / 24,0 | 25,8 / 20,2 / 22,2 | −1,8 à +2,3 |
| Les Forges ×6, images/s | 101,4 / 110,2 / 104,4 | 121,3 / 104,8 / 100,9 | −5,4 à +19,9 |
| Les Forges ×6, p95 RAF (ms) | 14,4 / 16,5 / 16,6 | 12,8 / 16,4 / 14,1 | −2,5 à −0,1 |
| Les Forges ×6, p99 RAF (ms) | 91,4 / 91,2 / 85,3 | 87,1 / 89,8 / 91,0 | −4,3 à +5,7 |
| Les Forges ×6, application graphique par Full (ms) | 60,7 / 60,6 / 60,9 | 56,8 / 59,3 / 58,2 | −3,9 à −1,4 |
| Les Forges ×6, adoption par Full (ms) | 64,8 / 63,7 / 63,5 | 60,5 / 58,8 / 66,7 | −4,9 à +3,2 |
| Les Forges ×6, front (macro-ticks/s) | 27,35 / 27,70 / 29,47 | 27,72 / 28,31 / 25,97 | −3,50 à +0,61 |

Le p95 de Yes reste au-dessus de la cible de 5 ms, avec deux longues images de plus de 50 ms par fenêtre dans les deux bras. Aux Forges le p95 RAF et le coût complet de l’application baissent dans les trois paires. Ces écarts portent sur le lot complet. Les gains isolés du tri et des empreintes sont établis par les sondes au même état. Le front et la médiane des durées Worker dans le client restent dispersés. Les 18 prises à trois angles sur les deux témoins ont les mêmes pixels à vue et tick identiques. Données dans `summary-final.json` et `final-*.json`.

L’empreinte SHA-256 du RWS privé est inchangée. Les builds temporaires, l’import local et le rapport privé ont été retirés après qualification. Les mesures et leurs scripts restent dans `tmp/perf-20261202/perf10/`. La marge finale de C: est de 18,16 Gio.

## Schéma 446 · `codex-perf9`

Départ `d6ca49e5`. Yes est réimportée à zéro tick, sans planète. Les Forges utilisent le témoin public. Les mesures de cadence passent dans une seule session Chrome WebGPU en mode normal à 1 440 × 1 000, avec son et musique coupés. Les fenêtres de 10 s suivent 5 s d’échauffement et alternent A/B, B/A, A/B. Les écarts appariés sont donnés en B moins A.

### Contacts alimentaires dans les phases

La première trace des Forges compte 14 Fulls en 10 s à ×6. Le contact alimentaire en déclenche sept, la cadence calme six et l’observation des événements discrets un. L’application graphique prend 57,5 ms par Full dans cette fenêtre. Les ressources en prennent 7,4 ms quand leur calque est appelé, les colons 4,8 ms, les piles 3,3 ms et la faune 2,6 ms.

La phase transporte le repas complet au changement de contact, avec la cellule résolue côté Worker ou une absence de cible explicite. Le lecteur vérifie l’identité et le rang sous l’ancrage, les valeurs et l’ordre des lignes. Le calque animal invalide la pose du rang concerné. Le calque des particules peut renouveler les émetteurs animaux sans rejouer les événements humains. Le prochain Full publie l’état complet comme auparavant. Les autres barrières causales conservent leur chemin.

| Mesure | Yes ×1, A → B | Les Forges ×6, A → B |
|---|---:|---:|
| Fulls déclenchés par le repas, par fenêtre | 1 / 1 / 1 → 0 / 0 / 0 | 7 / 7 / 4 → 0 / 0 / 0 |
| Applications complètes par fenêtre | 30 / 30 / 29 → 28 / 29 / 27 | 14 / 14 / 11 → 11 / 10 / 10 |
| Temps cumulé d’application, ms par fenêtre | 310 / 366 / 339 → 298 / 343 / 340 | 722 / 729 / 737 → 662 / 555 / 589 |
| Images/s | 226,7–272,1 → 236,4–251,4 | 92,3–109,0 → 108,9–127,4 |
| Écart apparié, images/s | −35,6 à +17,8 | −0,1 à +27,6 |
| P95 RAF, ms | 6,0–7,4 → 6,1–7,1 | 15,5–17,2 → 13,3–14,3 |
| Écart apparié de p95, ms | −0,8 à +1,1 | −3,9 à −1,3 |
| Front reçu, macro-ticks/s | 6,01–6,05 → 6,00–6,03 | 22,46–26,75 → 26,27–28,29 |
| Écart apparié de front, macro-ticks/s | −0,05 à +0,01 | −0,49 à +4,95 |

Aux Forges le temps cumulé d’application baisse dans les trois paires, de 60 à 173 ms sur 10 s. Le temps par Full varie de −8,2 à +8,5 ms selon la paire. La cadence calme émet neuf ou dix Fulls par fenêtre du candidat et l’observateur discret en impose encore un ou deux. Sur Yes le nombre de Fulls baisse et la dispersion du rendu recouvre les deux variantes. Les 18 prises à trois angles et à tick identique ont les mêmes pixels.

Le rejeu du candidat retrouve strictement les 600 messages sur Yes et les 802 aux Forges, dans l’ordre et avec les mêmes empreintes. L’oracle indépendant vérifie neuf lignes de repas sur huit phases de Yes et deux lignes sur deux phases des Forges, de la source vivante jusqu’à la scène adoptée. Le passage A/B fixe les changements de vitesse aux mêmes valeurs Core et compare les sauvegardes octet pour octet après 135 macro-ticks sur Yes (Core 12 307 100) et 138 aux Forges (Core 4 730). Il retrouve aussi dans l’ordre les mêmes 105 et 592 événements audio. Le rejeu mixte historique changeait de vitesse selon le dernier Full, ce qui décale la frontière d’arrêt entre les variantes quand le transport change.

### Application graphique des Fulls

Sur 24 Fulls des Forges, la sonde attribue 8,23 ms aux ressources et 7,63 ms aux sols et à la saleté, devant les colons (3,88 ms), la préparation de la scène (3,52 ms), les piles (3,44 ms) et les pages statiques (3,02 ms). Le profil V8 attribue 113 ms en propre à la reconstruction de l’annuaire de saleté sur la fenêtre. La tentative de rétention des pages a réemployé 70 pages sur 96 aux Forges. Pour le compilateur seul, les 12 paires donnent un écart médian de +0,1 ms (−3,9 à +11,5 ms). L’essai a été retiré.

L’annuaire de saleté prépare maintenant les douze mots de chaque tache en Float32 et écrit les références dans la texture finale sans construire un tableau intermédiaire de valeurs dispersées. L’ordre dans chaque case, les dimensions, le rembourrage et tous les octets des deux textures coïncident sur les entrées réelles rejouées. Les six vues fixes coïncident aussi. La compaction est encore complète lorsque l’ensemble des taches au sol change.

| Mesure locale du calque, médianes A → B | Yes ×1 | Les Forges ×6 |
|---|---:|---:|
| Entrées réelles rejouées par paire, ms | 5,55 → 2,50 | 5,60 → 4,20 |
| Écart apparié, ms | −2,70 (−5,70 à +4,20), 30 baisses sur 32 | −1,40 (−7,90 à +1,00), 29 baisses sur 31 |
| Appels alternés en jeu, ms | 4,70 → 2,75 | 5,30 → 4,10 |
| Écart en jeu, ms | −1,80 (−13,80 à +1,30), 21 baisses sur 22 | −1,50 (−6,50 à +1,60), 14 baisses sur 15 |

### Soumission et ombres à ×1 sur Yes

Fenêtre diagnostique de 24 s, avec comptage des appels r186 et lectures de timestamps GPU. Le rendu occupe 3,50 ms par callback sur 4,58 ms CPU. La préparation des liaisons hors ombres cumule 0,734 ms par RAF, les contrôles de pipeline 0,101 ms et le rafraîchissement du HUD 0,102 ms. Sur les dessins hors ombres réellement soumis par le backend, on mesure en moyenne 61,2 dessins, 41,6 changements de pipeline et 100,9 changements de bind group par RAF. Une passe d’ombre prend 1,19 ms CPU et revient environ 0,30 fois par RAF dans cette fenêtre. Ces coûts sont imbriqués dans le rendu.

| Passe GPU échantillonnée | Yes, médiane / p95 | Les Forges, médiane / p95 |
|---|---:|---:|
| Monde principal | 2,35 / 2,39 ms | 2,79 / 3,25 ms |
| Ombre | 0,38 / 0,39 ms | 0,58 / 0,64 ms |
| Transformation de couleur | 0,10 / 0,11 ms | 0,10 / 0,11 ms |

La projection et la matrice de vue d’ombre transmises au GPU coïncident bit à bit entre 6 paires de passes consécutives sur 1 359 sur Yes et entre 83 sur 1 101 aux Forges. Cela donne une borne haute aux cas réutilisables, avant les changements des casters eux-mêmes. Changer la cadence lorsque les matrices diffèrent peut déplacer une ombre, y compris celle d’un mur immobile. Le lot conserve la cadence et le filtre d’origine.

L’essai de réemploi du dernier état de version de groupe garde le même lecteur natif lorsqu’un groupe change. Seize paires dans chaque partie alternent des fenêtres de 700 ms. Sur Yes le rendu CPU varie de −0,40 à +0,88 ms par RAF, avec un écart médian de +0,09 ms et quatre baisses. Aux Forges il varie de −0,39 à +0,94 ms, avec +0,11 ms en médiane et sept baisses. Le p95 RAF médian de Yes passe de 7,5 à 8,4 ms dans cet essai. Le changement de liaisons est écarté.

### Simulation des Forges à ×6

Sur le banc empaqueté à propriétaire fermé, après 60 macro-ticks de chauffe puis 240 mesurés avec profilage, Les Forges prennent 30,96 ms par macro-tick et Yes 21,41 ms. La frontière macro représente 90,1 % et 89,4 % du temps. Aux Forges, la faune représente 1 159 ms inclusives et la planification 866 ms. La promenade cumule 404 ms et les requêtes de champ dans la planification 229 ms. Hors recherche de chemin, le bloc température et surface cumule 306 ms, dont 140 ms pour la flore spontanée, 47 ms pour la vie des plantes et 45 ms pour les geysers. Une lecture entière des ressources au retrait de semis après une naissance apparaît aussi dans le profil du suffixe macro.

Un essai utilise le journal de ressources pour isoler les naissances encore présentes lors du retrait des semis. Cinq paires à ordre alterné, 45 macro-ticks de chauffe et 150 mesurés, donnent la même sauvegarde intégrale dans les dix passages de chaque témoin. Aux Forges, l’écart médian apparié est de +0,35 ms par macro-tick (−3,31 à +1,34, deux baisses sur cinq). Sur Yes il est de −0,51 ms (−0,94 à +0,55, trois baisses sur cinq). L’essai a été retiré.

### Relevé final et qualification

Une fenêtre finale de 10 s par témoin mesure les deux changements retenus en mode natif, avant les bascules de la sonde de liaisons. Ces deux fenêtres donnent un point de mesure du client livré, sans estimation supplémentaire de gain global.

| Témoin | Images/s | P95 / P99 RAF | Intervalles > 50 ms | Front physique reçu | Adoption / application par Full |
|---|---:|---:|---:|---:|---:|
| Yes ×1 | 238,7 | 7,4 / 23,3 ms | 3 | 6,01 macro-ticks/s | 13,6 / 11,2 ms |
| Les Forges ×6 | 105,7 | 15,4 / 95,1 ms | 22 | 26,15 macro-ticks/s | 64,6 / 60,6 ms |

Le p95 de 5 ms sur Yes et le front de 36 macro-ticks/s aux Forges restent ouverts. La soumission visible et les liaisons restent en tête sur Yes. Aux Forges, la validation et l’application des ressources sur les Fulls restants, puis le bloc thermique et la flore hors recherches de chemin, restent à réduire. Les six scripts Worker des distributions avant et après le compactage de saleté sont identiques octet pour octet.

Les données brutes sont dans `tmp/perf-20261202/perf9/`. Les tableaux proviennent de `summary-meal.json`, `summary-meal-fulls.json`, `summary-filth.json`, `summary-diagnostic.json`, `summary-bindings.json` et `sim-ab.json`. Les fichiers `fixed-*.json` et `replay-*-strict.json` conservent les preuves d’identité.

Les 113 tests ciblés passent en trois groupes avec un seul worker, dont les tests voisins de faune et de pose des acteurs. Le typage et le build Pages local réussissent. L’empreinte du RWS original de Yes coïncide après qualification. Les builds et les imports de travail sont retirés et C: dispose de 18,16 Gio libres après nettoyage.

## Schéma 446 · `codex-perf8`

Départ `886897fc`. Yes réimportée à zéro tick, sans planète. Les Forges chargent le même témoin public. Les mesures Chrome emploient une seule instance WebGPU, en mode normal à 1 440 × 1 000, avec son et musique coupés. Chaque comparaison conserve les objets GPU, leurs matériaux, leurs attributs et leur ordre relatif.

### Montage de la faune et objets sans dessin

La première paire de la reprise du montage passe de 685 à 445 visites par image sur Yes, et de 6,8 à 5,4 ms au p95. Aux Forges le p95 passe de 15,3 à 13,8 ms. Les quatorze paires dans une même partie confirment un fait plus précis. La liste des espèces ne change dans aucune fenêtre sur les deux cartes. Hors bascule du banc, aucun objet de faune n’est remonté ou retiré. L’hypothèse d’un remontage répété aux Forges n’explique donc pas la dispersion observée. Le `renderScene` des fenêtres en jeu bouge de −0,87 à +0,83 ms sur Yes et de −0,58 à +1,69 ms aux Forges. Les fenêtres reçoivent des nombres différents de publications complètes et de phases, et leur cadence globale reste variable.

Le montage natif ne retire que les espèces sorties du groupe et n’ajoute que les nouvelles. Les marqueurs de chasse, de sélection et les flammes suivent le producteur de leur visibilité. L’horloge des corps actifs est mise à jour en jeu, celle des espèces en réserve lors de leur préparation. Le curseur de construction, les fantômes posés et le diorama gardent leurs objets en réserve et ne montent que ceux qui dessinent. La préparation temporaire retrouve les objets nécessaires à la compilation et conserve les montages intervenus entre-temps.

Une sonde reprend le vrai `_projectObject` dans une soumission native, à caméra et état identiques. Les listes ordonnées d’objets, géométries, matériaux et profondeurs coïncident (64 dessins sur Yes, 72 aux Forges). Vingt paires de 128 parcours isolent le coût de projection de la variabilité du Worker. Le signe négatif favorise le candidat.

| Périmètre | Yes | Les Forges |
|---|---:|---:|
| Faune, médiane par parcours | 43 → 38 µs | 60 → 54 µs |
| Faune, écarts appariés | −10,2 à +7,8 µs, 19 baisses sur 20 | −15,6 à −1,6 µs, 20 baisses sur 20 |
| Fantômes et diorama, médiane par parcours | 37,5 → 36,7 µs | 53,9 → 51,6 µs |
| Fantômes et diorama, écarts appariés | −10,2 à +7,0 µs, 13 baisses sur 20 | −18,8 à +2,3 µs, 10 baisses sur 20 |

Sur Yes, la passe principale visite 464 → 260 → 227 objets par image, avec 65 dessins dans les trois relevés de cette série. La passe de couleur reste à quatre visites et quatre dessins. Les ombres appellent leur propre parcours avec le même montage. Sur les fenêtres en jeu de l’essai séparant les deux optimisations, le p95 de Yes passe de 7,05 à 5,70 ms avec les fantômes et le diorama après la faune. L’écart apparié va de −9,4 à +0,7 ms. Aux Forges il va de −51,7 à +26,0 ms et les médianes de rendu CPU restent autour de 3,25 ms. La baisse de travail dans la projection et le gain de cadence ne se mesurent pas avec la même stabilité.

Le relevé normalisé par passe sur Yes donne 455 → 252 → 219 visites par passe d’ombre, avec 45 dessins. La passe de couleur effectue une visite par appel dans les trois cas. Les seize paires finales en jeu comparent le montage complet aux deux optimisations réunies dans la même partie.

| Mesure médiane | Yes à ×1 | Les Forges à ×6 |
|---|---:|---:|
| Rendu CPU par RAF | 2,392 → 2,312 ms | 3,463 → 3,331 ms |
| Écart apparié de rendu | −0,119 ms (−0,672 à +0,817), 12 baisses sur 16 | −0,184 ms (−0,994 à +0,484), 12 baisses sur 16 |
| P95 RAF | 6,35 → 6,30 ms | 15,60 → 12,35 ms |
| Écart apparié de p95 | −0,25 ms (−14,90 à +2,50) | −1,70 ms (−43,40 à +31,00) |
| Débit graphique | 268,85 → 278,37 i/s | 128,72 → 139,88 i/s |

### Publications complètes à ×6

Le premier relevé natif des Forges compte 13 Fulls sur huit secondes, tous des deltas d’un ancrage existant. Six suivent la cadence calme, six viennent d’une dépendance non transportable par une phase et un autre déclencheur est observé. La cadence calme varie déjà de 250 à 1 000 ms et prend sa borne haute en saturation. Les barrières du terrain, des dépendances, des acteurs et des événements restent immédiates.

Dans ce passage, une application graphique moyenne prend 49,1 ms et la préparation auxiliaire 27,6 ms. Les sous-sections du rejeu de 44 Fulls attribuent en moyenne 8,96 ms aux ressources, 7,51 ms aux acteurs, 3,28 ms au mouvement et 2,83 ms à la saleté. Ce périmètre de rejeu inclut le checkpoint initial. Le prototype d’annuaire d’acteurs conserve toutes les lignes et l’ordre exacts. Sur quatorze paires, il donne un écart médian de +0,011 ms (−0,632 à +1,277) sur Yes et de +0,523 ms (−1,036 à +2,405) aux Forges. Il est retiré.

La sonde plus fine identifie `animalGroups` aux Forges et `animalCargo` sur Yes parmi les dépendances qui imposent un Full. Dans un passage complémentaire des Forges, cinq Fulls sur douze ont pour premier motif le seul champ de contact alimentaire (nature du repas, identifiant et cellule cible). Six sont calmes et un vient de l’observateur des changements discrets. Ces contacts peuvent changer avec un montage d’espèces stable. Les phases physiques animales ne portent actuellement aucun contact alimentaire. La règle de publication conserve sa cadence et ses barrières causales.

En jeu, trois paires isolent un essai de réemploi des identités et signatures des ressources voisines d’une modification. Aux Forges `ResourceLayer.update` prend 4,60 / 4,52 / 5,84 → 4,95 / 5,44 / 4,38 ms par appel. Le débit graphique des Forges varie de −7,38 à −0,31 i/s. Sur Yes le calque ressources est appelé zéro fois dans ces fenêtres et le débit varie de −23,93 à −0,63 i/s. Le coût total d’application baisse aux Forges sur cette série, mais le calque ciblé donne des résultats contradictoires. Ces chiffres ne suffisent pas à retenir le candidat.

Le contrôle complémentaire répète quatorze fois exactement le même changement de croissance dans une même partie en pause, en alternant les lecteurs du calque. La tinctoria de Yes et l’herbe médicinale des Forges produisent les mêmes pixels par geste. L’écart médian apparié du calque est nul sur les deux cartes, avec des extrêmes de −1,00 à +1,10 ms sur Yes et de −0,60 à +0,50 ms aux Forges. Le prototype est retiré.

L’adoption réemploie le répertoire des positions de piles déjà validé pour vérifier les quantités portées et réservées. Une référence absente ou incohérente repasse par la recherche ordinaire. Les validateurs de sauvegarde et les autres lecteurs utilisent leur chemin habituel. Avec les 43 Fulls réels de Yes et les 44 des Forges rejoués, le contrôle des quantités donne les mêmes résultats sur chaque entrée et gagne dans les seize paires de chaque témoin.

| Contrôle des quantités par Full, banc isolé | Yes | Les Forges |
|---|---:|---:|
| Médiane | 0,174 → 0,004 ms | 0,787 → 0,027 ms |
| Écart apparié | −0,171 ms (−0,208 à −0,123) | −0,759 ms (−0,781 à −0,581) |

La version des deux montages rend 252–278 i/s sur Yes dans les fenêtres de 6 s précédant l’indexation du contrôle des quantités. Le p95 est de 5,6–6,4 ms, le p99 de 20,6–23,2 ms et le front d’environ 6 macro-ticks/s. Il y a un ou deux intervalles supérieurs à 50 ms par fenêtre. Aux Forges, elle rend 118–132 i/s, avec un p95 de 12,7–13,5 ms, un p99 de 63,1–88,6 ms et 27,43–29,50 macro-ticks/s reçus sur 36. On compte 11 à 15 intervalles de plus de 50 ms. Les cibles de 5 ms sur Yes et du front ×6 restent ouvertes. Les publications complètes et la phase qui exige une dépendance animale restent les postes à reprendre.

### Qualification finale

Le rejeu strict retrouve les mêmes 596 messages dans le même ordre après 142 macro-ticks sur Yes et les mêmes 801 messages après 152 macro-ticks aux Forges. Les sauvegardes sont identiques octet pour octet. Les 18 prises à vue fixe comparent les deux montages retenus au départ et gardent les mêmes pixels. Les 85 tests ciblés réussissent avec un seul worker. Le cas « indexed tree lookup and expired pending fallback preserve reserved chopping recoil » échoue également sur le fichier de référence avec `Unknown actual named tree species`. Le typage et le build Pages local réussissent.

Les mesures brutes sont dans `tmp/perf-20261202/perf8/`. Les comparaisons principales sont `summary-roster.json`, `summary-flora-windows.json`, `summary-flora-fulls.json`, `summary-pixels-final.json`, `summary-carry.json`, `summary-resource-actions.json` et `replay-final-*-compare.json`. L’empreinte du RWS original de Yes est identique après qualification. Les builds, captures privées de travail et imports temporaires sont retirés. C: dispose de 20,26 Gio libres après nettoyage.

## Schéma 446 · `codex-perf7`

Le relevé repart de `90e5b92d`. Yes est réimportée à zéro tick, sans planète. Deux captures dans une seule instance Chrome WebGPU en mode normal, en pause, avec le toit affiché, à 1 440 × 1 000 et audio coupé. Les tâches du fil principal et le profil CPU à 1 ms sont alignés sur les bornes RAF et les marques de l’action. Les traces étroites déclarent zéro perte. Les deux premières captures larges dépassaient le plafond fixé et servent uniquement à documenter la reprise de la sonde.

| Événement | Plus grand intervalle RAF observé | Travail dans l’intervalle |
|---|---:|---|
| Annulation de minage | 222,8–321,2 ms sur les occurrences longues | 218,9–315,4 ms dans un timer de préchauffage de panneaux. Jusqu’à 114,6 ms échantillonnées dans `copyExternalImageToTexture`, plus peinture du carton et construction du tableau Animaux. Le rendu de carte prend 2,6–3,9 ms. |
| Plan de mur | 54,2–67,1 ms dans les traces | 20,4–26,5 ms échantillonnées dans la validation récursive des sections auxiliaires. Le producteur des plans prend 2,2–2,7 ms. Un passage complémentaire à 191,1 ms coïncide avec 189,2 ms de préchauffage du panneau Planning. |
| Toit physique | 96,0 et 142,5 ms pour les deux images de calcul | Le calque prend 17,3 et 27,3 ms, dont 3,5 et 4,3 ms pour les contours régionaux. La préparation affine complète ajoute environ 47 à 50 ms échantillonnées. Le GC prend jusqu’à 19,6 ms. Une autre image à 275,8 ms contient surtout le timer du tableau Travail. |

Sur la dépose et la pose du toit, la sonde directe attribue 54,4 et 51,0 ms à la préparation des coefficients. Elle reconstruit 13 326 et 13 248 faces, car retirer une région invalidait toute la table affine. Le census hors fenêtre chronométrée observe 714 visites d’objets et 71 soumissions par RAF sur Yes en pause. Le groupe de faune porte 171 enfants de corps et marqueurs et 57 enfants de flammes, avec 57 espèces préparées au total.

### Corrections des gestes

Trois paires A/B, B/A, A/B par colonie, dans une instance Chrome. Chaque fenêtre exécute deux annulations, deux poses de plan dans des cellules de stockage et une dépose suivie d’une pose de toit. Les mesures de geste ci-dessous sont les moyennes des deux occurrences de la paire, sauf le préchauffage qui donne son appel le plus long. L’état reçu, les pixels finaux et les attributs du toit sont identiques dans les six paires.

| Mesure, en ms | Yes A → B | Les Forges A → B |
|---|---|---|
| Préchauffage de panneau, pire appel | 269,70 / 233,50 / 271,00 → 11,60 / 10,40 / 10,90 | 411,50 / 406,60 / 413,20 → 13,80 / 13,50 / 16,70 |
| Annulation minière, maximum RAF | 166,35 / 23,80 / 159,75 → 25,55 / 22,50 / 40,40 | 253,55 / 203,30 / 174,20 → 32,25 / 33,30 / 33,20 |
| Toit, préparation affine | 49,15 / 47,50 / 43,55 → 5,45 / 3,20 / 5,55 | 161,45 / 169,35 / 164,65 → 10,95 / 11,75 / 12,65 |
| Toit, maximum RAF | 204,80 / 136,50 / 168,05 → 38,55 / 32,05 / 56,80 | 317,30 / 331,00 / 319,25 → 62,05 / 74,55 / 81,75 |
| Plan, validation auxiliaire | 29,35 / 24,15 / 31,05 → 21,95 / 14,85 / 17,95 | 10,40 / 10,85 / 9,50 → 6,45 / 6,50 / 6,55 |
| Plan, maximum RAF | 136,60 / 158,55 / 153,10 → 61,55 / 29,20 / 43,10 | 65,35 / 84,20 / 92,10 → 55,60 / 48,80 / 61,35 |

- Le préchauffage peint et envoie les textures par tranches sur une fenêtre détachée, hors des confirmations en cours. Les fonds qui dépassent la limite de conservation participent à la mise en page préparée sans être peints puis jetés. Le pire appel gagne 223,1 à 260,1 ms sur Yes et 393,1 à 397,7 ms aux Forges.
- Retirer une région de contours retire ses adresses de la préparation. Les coefficients déjà résidents des autres régions restent prêts. Remplacer la région prépare en moyenne 1 909 faces au lieu de 13 287 sur Yes et 3 712 au lieu de 51 098 aux Forges. Les plages mises à jour passent de 98 682 à 8 723 lignes et de 354 448 à 25 280. La préparation affine gagne 38,0 à 44,3 ms et 150,5 à 157,6 ms respectivement. Les changements de réglage gardent la préparation complète.
- La validation des sections auxiliaires réemploie le répertoire des clés une fois contrôlé, avec un seul descripteur lu par clé. Elle garde le contrôle récursif des mêmes valeurs et dans le même ordre. La confirmation des plans gagne 7,4 à 13,1 ms dans cette étape sur Yes et 2,95 à 4,35 ms aux Forges.

Sur Yes en mode normal, l’ouverture par clic de Travail, Planning, Assignations, Animaux et Faune donne les mêmes dimensions et octets de pixels pour les 1 311 éléments peints dans les deux versions.

### Parcours des objets de scène

La sonde compte séparément les visites de `_projectObject`, les soumissions et les dessins WebGPU. Les chiffres incluent les passes vers une cible, les ombres et la transformation de couleur. En jeu, la version de référence visite 622 à 662 objets par image sur Yes pour 84 à 88 dessins, et 1 357 à 1 528 aux Forges pour 110 à 123 dessins. Sur Yes, on observe 71 à 84 objets dessinés distincts et 24 à 33 objets dont le matériel, la matrice ou les attributs évoluent pendant le relevé. Les lots de terrain, les bâtiments et les plantes sont déjà résidents. Le groupe de paysage enregistre ses commandes en vue éloignée. En vue rapprochée, Three filtre les objets par caméra, y compris pour les ombres.

Le candidat détache les objets des espèces absentes tout en conservant les ressources prêtes. Il réduit les enfants de la faune de 228 à 96 sur Yes et à 84 aux Forges. Les visites passent à 410–446 et à 1 050–1 127. La première paire sur Yes garde 84,67 dessins par image des deux côtés. Les autres relevés de dessins s’effectuent à des instants différents du jeu. Les 18 prises à vue fixe concordent pixel pour pixel.

Trois paires sur des chargements neufs de 8 s donnent pour Yes un p95 de 4,8–6,7 → 4,8–5,5 ms (écart apparié de −1,9 à +0,7 ms) et 248–356 → 308–335 i/s (−48,8 à +86,2). Aux Forges, le rendu CPU prend 3,29–3,62 → 3,35–4,15 ms par RAF (−0,19 à +0,53 ms). Huit paires de 2 s alternées au sein d’une même partie confirment la variabilité. Sur Yes le temps médian de `renderScene` passe de 2,155 à 1,982 ms (−0,83 à +0,92 ms, 6 baisses sur 8). Aux Forges il passe de 3,617 à 3,724 ms (−0,31 à +0,53 ms, 4 baisses sur 8). Le débit médian y passe de 125,5 à 118,4 i/s. La réduction des visites est avérée. Le candidat est retiré faute de gain reproductible aux Forges. Les 5 ms au p95 sur Yes restent à tenir sur toute la série.

### Recherches de chemin

Sur 60 + 240 macro-ticks, la file de Dial parcourt 9,40 millions de cases vides aux Forges et 8,22 millions sur Yes dans ses grandes files. Les demandes de portée de la promenade visitent 59 483 cellules pondérées aux Forges et 254 147 sur Yes. Les chemins effectivement demandés visitent 97 247 et 64 783 cellules supplémentaires. Dans le profil des Forges, les appels à `advance` sous `routeToJob` dans la planification cumulent environ 148 ms, les trajets de promenade 119 ms et les requêtes de déplacement en cuisine, transport et tâches locales environ 104 ms.

Deux candidats activent l’index des cases occupées de la file ou remplacent la portée des promenades par le graphe cardinal existant, avec un Dijkstra différé jusqu’à la demande de chemin. Les quatre variantes A, B (file), C (portée) et D (les deux) passent dans un processus par colonie, en 12 fenêtres permutées. Les quatre sauvegardes sont identiques pour chaque carte. La colonne donne l’écart médian apparié puis les extrêmes, en ms par macro-tick.

| Candidat par rapport à A | Yes | Les Forges |
|---|---:|---:|
| B, file indexée | +0,33 (−4,65 à +3,54) | +1,94 (−9,35 à +20,02) |
| C, portée cardinale | +0,04 (−2,95 à +5,79) | +3,48 (−9,05 à +38,19) |
| D, les deux | +0,75 (−2,37 à +6,64) | +4,04 (−7,95 à +14,95) |

Les deux candidats sont retirés. Dans les deux cartes, la même décision de promenade peut avancer la recherche pendant la sélection ou avancer plus tard pendant le calcul du chemin. La baisse des visites pendant la seule sélection ne prédit donc pas le gain total.

Le troisième candidat emprunte des buffers existants pour recalculer la route d’un déplacement, reconstruit le même chemin avant de libérer le champ et évite la copie de grille lorsqu’aucun obstacle ne change. Deux séries alternées donnent les écarts suivants. Les sauvegardes sont identiques après 310 macro-ticks sur Yes et 484 aux Forges.

| Série | Mesure | Yes | Les Forges |
|---|---|---:|---:|
| Banc sans sonde | Écart apparié par macro-tick | +0,83 ms (−2,25 à +1,77), 4 gains sur 12 | +0,74 ms (−11,73 à +13,31), 7 gains sur 16 |
| Banc avec sonde | Écart apparié par macro-tick | +0,13 ms (−3,09 à +1,64), 6 gains sur 12 | +2,61 ms (−8,67 à +18,54), 5 gains sur 16 |
| Banc avec sonde | Écart apparié par recherche de déplacement | −0,175 ms (−0,277 à +0,750), 10 gains sur 11 fenêtres avec recherches | −0,075 ms (−7,967 à +3,822), 10 gains sur 16 |

Cette recherche intervient 19 fois sur Yes et 358 fois aux Forges dans les fenêtres chronométrées. Le candidat est retiré. Le travail évité lors d’une recherche est mesurable sur certaines fenêtres et le macro-tick complet ne présente aucun gain reproductible.

### Client final et postes encore ouverts

Les mesures A de la série de parcours utilisent les trois corrections retenues. Sur Yes à ×1, elles rendent 248–356 i/s et livrent 5,99–6,01 macro-ticks/s. Le p95 RAF va de 4,8 à 6,7 ms, le p99 de 18,7 à 24,9 ms, avec deux intervalles de plus de 50 ms dans chacune des trois fenêtres. `renderScene` prend 76–78 % du callback CPU pour 1,86 à 2,60 ms par RAF. Les traversées de scène et la préparation des dessins visibles restent les premiers postes courants. Le budget de 5 ms au p95 reste ouvert.

Aux Forges à ×6, le client rend 117–124 i/s et reçoit 26,66–27,55 macro-ticks/s sur 36. Le p95 RAF est de 13,9–14,4 ms et le p99 de 66,8–76,7 ms. Les médianes de calcul Worker varient de 24,75 à 35,71 ms entre fenêtres. Sur les publications complètes, l’adoption prend 53,74–55,72 ms et l’application graphique 51,89–55,22 ms en moyenne par fenêtre. Ces deux coûts et le calcul des chemins pondérés restent les principaux postes du ×6. Le budget de 27,8 ms par macro-tick reste à tenir dans la durée.

### Qualification finale

Le rejeu strict compare `90e5b92d` aux trois corrections avec la vérification d’adoption, des caches de terrain et des journaux activée. Yes livre les mêmes 596 messages dans le même ordre après 142 macro-ticks. Les Forges livrent les mêmes 801 messages après 152 macro-ticks. Les sauvegardes sont identiques octet pour octet. Les 51 tests ciblés passent en quatre groupes avec un seul worker. Le typage et le build Pages local réussissent.

Les mesures et empreintes brutes sont dans `tmp/perf-20261202/perf7/`. Les comparaisons principales sont `summary-gestures-qual.json`, `summary-ui-paint.json`, `render-census.json`, `summary-roster.json`, `path-options-*.json`, `travel-*.json` et `replay-final-*-compare.json`. L’empreinte du RWS original de Yes est identique après qualification. Les builds et les imports de travail sont retirés. C: dispose de 20,49 Gio libres après nettoyage.

## Schéma 446 · `codex-perf6`

Le relevé repart de `5ed1798d`, avec Import 38 intégré. Yes a été réimportée à zéro tick, sans planète. Les Forges utilisent le même témoin public. Deux fenêtres de référence à version identique A/A, huit secondes après chauffe, dans une instance Chrome WebGPU RDNA-1 à 1 440 × 1 000, audio coupé. Les six vues fixes de chaque carte sont identiques.

| Témoin | Images/s | RAF p95 / p99 | Frames > 50 ms | Rendu CPU par RAF | Adoption / application par Full | Front reçu |
|---|---:|---|---:|---:|---:|---:|
| Yes, pause | 379,96 / 409,93 | 4,3 / 3,5 ms au p95 | — | 1,860 / 1,733 ms | — | — |
| Yes, ×1 | 229,07 / 258,09 | 7,2 / 6,2 ms et 26,5 / 23,3 ms | 2 / 2 | 2,837 / 2,532 ms | 14,78 / 13,95 et 12,03 / 12,18 ms | 6,010 / 6,000 |
| Les Forges, pause | 358,28 / 376,02 | 4,1 / 3,6 ms au p95 | — | 1,831 / 1,760 ms | — | — |
| Les Forges, ×6 | 124,33 / 118,32 | 13,0 / 15,1 ms et 84,7 / 79,0 ms | 20 / 19 | 3,302 / 3,451 ms | 52,70 / 50,46 et 53,10 / 53,51 ms | 28,376 / 29,362 |

Le rendu prend 76,0–76,3 % du CPU des callbacks sur Yes à ×1. Le rejeu des commandes visite environ 9,27 liaisons partagées par RAF, dont 4,11–4,12 demandent une mise à jour. Aux Forges, le Worker médian prend 28,65–30,74 ms par macro-tick. L’application des seuls groupes de ressources prend 4,71–6,11 ms par appel. Les deux fenêtres A/A établissent la dispersion de cette session.

### Essai des liaisons de surface WebGPU

Seize uniformes graphiques de style et de peinture sont regroupés sous une version que les producteurs avancent à chaque changement effectif. Sur Yes le nombre de visites passe de 9,21–9,32 à 16,44–16,65 par RAF. Les mises à jour effectives restent entre 4,09 et 4,15, car WebGPU les dédupliquait déjà. Trois paires A/B, B/A, A/B de huit secondes par témoin.

| Témoin | Images/s A → B | RAF p95 A → B | Écart apparié du débit |
|---|---|---|---|
| Yes, ×1 | 261,91 / 248,75 / 231,78 → 248,42 / 258,88 / 245,53 | 6,1 / 6,9 / 7,2 → 6,1 / 6,4 / 6,7 ms | −13,49 à +13,75 images/s |
| Les Forges, ×6 | 125,60 / 121,99 / 106,33 → 117,12 / 119,17 / 113,37 | 14,0 / 13,9 / 19,4 → 14,2 / 15,0 / 15,9 ms | −8,49 à +7,04 images/s |

Le front des Forges passe de 27,375 / 27,911 / 26,989 à 27,205 / 28,185 / 27,564, avec des écarts de −0,169 à +0,575. L’adoption y coûte de 1,11 à 5,37 ms de plus par passage complet et l’application de 0,28 à 2,83 ms de plus. Les 18 comparaisons de pixels sont exactes. Prototype retiré.

### Gestes sur Yes avant modification

Quatre observations par geste, sur deux ouvertures du client normal. Le temps de confirmation couvre l’envoi de la commande et l’arrivée de son état dans le client. Le plus grand intervalle RAF observé pendant le geste couvre aussi les autres tâches qui s’y exécutent. Les scopes du rendu sont mesurés séparément. Yes ne contient ni arbre à désigner ni état de neige dans cet import. La sonde désigne donc de la roche et charge une copie temporaire de Yes, passée dans le validateur, avec l’en-tête de neige initialisé au tick du témoin.

- Peindre et effacer 16 cases de la zone de foyer prend 648–741 ms jusqu’à confirmation. Le traitement graphique du monde coûte 8,7–12,2 ms. Le scellant récursif retrouve chaque clé avec une recherche linéaire dans le tableau de clés, notamment dans les zones qui restent intactes.
- Poser une désignation minière donne 24,0–32,7 ms de maximum RAF, dont 0,2–0,5 ms dans son producteur. L’annulation a un passage isolé à 217,3 ms. Poser un plan de mur donne 42,6–64,0 ms de maximum RAF, dont 2,0–2,8 ms dans le producteur des chantiers. Son annulation donne 24,8–28,6 ms.
- Changer le toit physique donne 84,1–149,3 ms de maximum RAF, dont 13,1–29,2 ms dans le calcul du toit. Un toit déjà plat ou absent ne mesure pas ce chemin. La qualification affiche le vrai toit et compare ses attributs de géométrie.
- La neige donne 20,3–31,2 ms de maximum RAF, le feu 23,0–26,7 ms, la croissance 22,1–63,3 ms et l’empilement 20,8–27,7 ms. Le calque de feu prend 0,2–0,6 ms. Les ressources prennent 1,3–2,1 ms à la croissance. La première tentative de saleté sur sol extérieur est refusée par le jeu. La qualification utilise une case de plancher valide.

### Scellement de la zone de foyer

Le scellant compare l’ordre des clés propres puis lit les descripteurs des objets intacts à leurs rangs capturés. Il vérifie encore toutes les valeurs, les drapeaux et l’ordre des clés. Les chemins avec écritures déclarées gardent leurs attestations.

| Événement | Confirmation A → B, moyenne de deux gestes par paire | Écart apparié |
|---|---|---|
| Tracer 16 cases | 691,65 / 701,25 / 643,25 → 215,05 / 204,35 / 215,55 ms | −496,90 à −427,70 ms |
| Effacer 16 cases | 653,25 / 639,15 / 694,15 → 300,00 / 280,70 / 301,75 ms | −392,40 à −353,25 ms |

Le maximum RAF moyen baisse de 116,0 à 147,2 ms au tracé. À l’effacement il augmente de 8,35 à 33,85 ms sur cette série. L’ordre A/M/B, M/B/A, B/A/M compare successivement le témoin, le scellant linéaire et un essai du calcul de distance des toits. Les neuf ouvertures produisent la même empreinte d’état et les mêmes pixels finaux. Les attributs géométriques du toit sont identiques lors de la dépose et de la pose.

L’essai du calcul de distance préordonne les offsets des demi-cases. Il augmente le scope du toit de 0,8 à 8,3 ms à la dépose et de 1,1 à 3,1 ms à la pose dans les trois paires. Il est retiré.

### Saleté sur plancher et toit physique

Le producteur fournit à l’herbe la même liste ordonnée de taches au sol tant que ses pièces restent identiques. Une tache qui couvre seulement des surfaces surélevées actualise ses décalques. Le répertoire GPU d’herbe reste résident.

| Événement, trois paires | Temps mesuré A → B | Écart apparié |
|---|---|---|
| Saleté sur plancher, répertoire d’herbe | 16,05 / 11,85 / 14,00 → 0,00 / 0,00 / 0,00 ms | −16,05 à −11,85 ms |
| Saleté sur plancher, maximum RAF moyen | 277,65 / 40,15 / 284,80 → 164,10 / 154,40 / 161,55 ms | −123,25 à +114,25 ms |
| Dépose du toit, calcul des contours par région | 3,70 / 4,00 / 4,10 → 3,60 / 3,90 / 3,70 ms | −0,40 à −0,10 ms |
| Dépose du toit, calque complet | 21,50 / 22,30 / 22,00 → 24,10 / 23,10 / 26,10 ms | +0,80 à +4,10 ms |
| Pose du toit, calque complet | 12,40 / 14,40 / 16,50 → 13,10 / 15,00 / 13,00 ms | −3,50 à +0,70 ms |

Les versions des deux textures de saleté restent stables pendant les six gestes et leurs octets correspondent au témoin à chaque étape. Les neuf ouvertures produisent le même état, les mêmes pixels finaux et les mêmes attributs de toit. Le second prototype de toit remplace les tableaux par arête par des listes compactes et ordonnées. Le gain local à la dépose reste trop petit et la durée du calque monte dans les trois paires. Prototype retiré. Le poste principal est en amont du compilateur de contours.

Les six passages du témoin avec toit affiché donnent les maxima RAF suivants pour les autres gestes. La désignation minière prend 18,8–25,9 ms, son annulation 23,7–229,3 ms. Le plan de mur prend 51,6–201,0 ms et son annulation 22,1–29,1 ms. Leur production graphique isolée prend respectivement 0,1–0,4 ms pour les marqueurs et 1,9–6,6 ms pour les plans. La neige prend 18,7–37,7 ms, la saleté 24,4–54,0 ms, le feu 25,3–63,3 ms, la croissance 20,7–79,1 ms et l’empilement 23,9–34,7 ms. Ces maxima englobent la confirmation et les tâches qui la suivent. Un gain de calque et la disparition d’un pic RAF sont deux résultats mesurés séparément.

### Groupes de ressources et client en régime ordinaire

Trois séries A/M/B, M/B/A et B/A/M de huit secondes par témoin. A est le schéma 446 initial, M les deux corrections de gestes retenues, B le candidat qui réutilise le répertoire d’identités du frame résident et ne construit sa table de secours qu’au premier redimensionnement qui la demande.

Aux Forges le calque de ressources passe de 6,69 / 5,67 / 5,57 à 5,32 / 4,83 / 4,66 ms par appel entre M et B, soit −1,37 à −0,84 ms. La comparaison porte sur 9–12 appels par fenêtre. L’application graphique complète monte de 51,49 / 51,82 / 51,84 à 54,64 / 53,31 / 53,32 ms par passage, soit +1,48 à +3,15 ms. Chaque fenêtre B donne 1 à 3 images de plus au-delà de 50 ms. Le front reçu gagne 0,03 à 1,46 macro-tick/s dans cette série. Le prototype est retiré au vu de l’application complète et des images longues.

Sur Yes, le calque de ressources a zéro appel dans ces fenêtres. Le débit M → B varie de −6,26 à +14,24 images/s et le p95 de −0,6 à +0,2 ms. Les Forges varient de −8,52 à +5,79 images/s. Les 18 comparaisons de pixels M → B sont exactes.

| Témoin, corrections de gestes A → M | Images/s | RAF p95 | Front reçu |
|---|---|---|---|
| Yes, ×1 | 229,87 / 256,00 / 258,52 → 254,71 / 255,26 / 250,59 | 7,9 / 6,1 / 6,1 → 6,3 / 6,4 / 6,4 ms | 6,056 / 5,989 / 5,979 → 5,984 / 5,995 / 6,018 |
| Les Forges, ×6 | 109,67 / 118,87 / 121,45 → 122,41 / 121,05 / 118,11 | 16,9 / 15,2 / 14,8 → 14,6 / 15,6 / 16,3 ms | 27,448 / 29,467 / 29,023 → 28,860 / 29,546 / 27,579 |

Les écarts appariés A → M couvrent −7,93 à +24,84 images/s sur Yes et −3,34 à +12,74 aux Forges. Pour le front des Forges ils vont de −1,44 à +1,41 macro-tick/s. Le p99 final vaut 23,6–25,1 ms sur Yes et 62,8–92,1 ms aux Forges. Les images de plus de 50 ms passent de 2/2/2 à 2/3/2 sur Yes et de 16/21/21 à 17/19/18 aux Forges. Les 18 vues fixes A → M sont identiques pixel à pixel.

### Faune et planification aux Forges

Le banc de simulation empaqueté mesure 30,352 ms par macro-tick sur 240 macro-ticks après 60 de chauffe. La frontière macro en prend 90,01 % et son p95 vaut 49,19 ms. Le profil échantillonné attribue 1 065 ms à la passe faune, dont 401 ms aux promenades, et 867 ms à la planification humaine, dont 461 ms aux familles de travaux. Ces durées sont inclusives. Les chemins pondérés restent en tête à l’intérieur de la planification. La construction du masque de navigation représente 40 ms dans cette fenêtre. Deux essais portent sur la compilation à la visite des seuls voisinages modifiés réellement parcourus et sur la lecture par case des quantités de piles déjà indexées.

Le masque paresseux calcule seulement 3 des 270 963 voisinages préparés aux Forges et 744 des 54 427 sur Yes. Aux Forges l’écart médian apparié vaut +2,542 ms par macro-tick (−11,155 à +16,026, 6 gains sur 16). Sur Yes il vaut +0,731 ms (−2,096 à +6,516, 3 gains sur 12). Les deux sauvegardes par témoin sont identiques octet pour octet après 484 et 310 macro-ticks respectivement. Prototype retiré.

Le planificateur récupère les piles au sol dans l’index de la simulation et les additionne par case sur demande. Aux Forges, les médianes de bras passent de 36,956 à 38,886 ms et l’écart médian apparié vaut +2,938 ms (−14,876 à +11,062, 6 gains sur 16). Sur Yes elles passent de 22,722 à 23,483 ms et l’écart médian apparié vaut +0,851 ms (−1,821 à +4,517, 3 gains sur 12). Les sauvegardes de chaque paire d’horizons sont identiques. Prototype retiré.

### Exactitude et postes restants

- Rejeu strict à partir de `5ed1798d`, avec vérifications d’adoption, d’apparence naturelle, de terrain, du journal des ressources, des piles et des porteurs humains. Yes reproduit 596 messages, 53 publications complètes et 531 phases adoptées sur 142 macro-ticks, puis la sauvegarde `5e437c1744280644…`. Les Forges reproduisent 801 messages, 44 publications complètes et 561 phases adoptées sur 152 macro-ticks, puis la sauvegarde `83d778bdcd3a5a1b…`. Empreintes complètes et ordre des messages égaux.
- Les 48 tests finaux des deux corrections passent, avec un worker par groupe. Typage TypeScript et build Pages réussis. L’unique échec des groupes exploratoires est reproduit avec le calque de ressources revenu à la version témoin. Le cas de recul d’abattage dans `scene-resource-index-v228.test.ts` soumet un arbre synthétique d’espèce `grass`, refusé par `FixedTreeCohorts`.
- Sur Yes, la soumission et les liaisons restent en tête, avec un p95 de 6,3–6,4 ms pour une cible de 5 ms. Parmi les gestes, le toit physique et les pics RAF d’annulation de désignation et de pose de plan restent à expliquer. Aux Forges, le front final reste à 27,58–29,55 sur 36. L’application graphique complète prend 51,49–51,84 ms. La recherche de chemin reste le plus gros sous-poste de la planification, devant les agrégats de piles essayés ici.

Les mesures brutes, les profils, les comparaisons et les diffs des prototypes retirés sont dans `tmp/perf-20261202/perf6/`. Les copies d’import et les builds de banc ont été retirés. L’empreinte du RWS original de Yes est identique après qualification. C: dispose de 20,68 Gio libres après nettoyage.

## Schéma 445 · attribution du lot Import 37 sur `codex-perf5`

Le relevé repart de `c9bdcccd`. Les références sont `2cd681ab` pour 435 et `ae24c050` pour 445. Les deux imports natifs de Yes ont le même effectif et le même contenu hors numéro de schéma et remplacement d’un couchage par une boîte de couchage. La comparaison de code fournit le même JSON 435 aux deux clients et moteurs, puis 445 l’ouvre par sa migration réelle. Les Forges utilisent le même fichier public. Pour entrer dans la carte sur 445, le build applique le correctif d’atlas déjà intégré dans `6720ce32`.

Les relevés historiques, faits séparément, baissaient aussi en pause de 378,71 à 304,24 images/s sur Yes et de 328,72 à 260,44 sur Les Forges. Aux Forges, le rapport entre le débit de rendu à ×6 et celui en pause était pratiquement identique (0,410 et 0,414). Ces fenêtres historiques seules ne permettent pas d’attribuer l’écart à Import 37.

### Simulation seule, mêmes entrées

Quatre paires A/B, B/A, A/B, B/A. Esbuild et le banc fermé existant, 60 macro-ticks de chauffe puis 240 mesurés. Chaque bras reproduit son état complet dans les quatre passages.

| Témoin | 435 → 445, ms par macro-tick | Écart apparié |
|---|---|---:|
| Yes | 22,941 / 18,516 / 18,656 / 18,776 → 19,106 / 23,582 / 18,226 / 20,581 | −3,835 à +5,066 ms |
| Les Forges | 28,254 / 26,919 / 28,417 / 28,580 → 29,858 / 32,593 / 26,776 / 28,386 | −1,641 à +5,674 ms |

Cette première série alterne des gains et des pertes sur les deux cartes. L’écart de cadence historique est à distinguer du coût de simulation seul.

Le relevé complémentaire alterne les moteurs dans un même processus après chauffe, à états et horizons appariés. Yes donne 21,319 → 21,779 ms en médiane sur 12 fenêtres de 20 macro-ticks, avec un écart apparié médian de +1,893 ms (−1,425 à +3,601). Les Forges donnent 33,497 → 39,363 ms sur 20 fenêtres de 30 macro-ticks, avec un écart apparié médian de +3,545 ms (−7,739 à +11,342). Les états sérialisés sont égaux après retrait des numéros de schéma, respectivement après 300 et 720 macro-ticks.

Le banc du vrai Worker avec clonage et sans interface donne 22,084 → 20,621 et 21,147 → 20,647 macro-ticks/s aux Forges à ×6, soit −1,463 et −0,500. Cet écart sous Worker isolé dépend de la méthode de mesure et reste bien inférieur à la baisse historique de 6,0 macro-ticks/s observée entre deux passages Chrome séparés.

### Client Chrome, même session

Trois paires A/B, B/A, A/B. Une instance de Chrome WebGPU RDNA-1, contexte neuf entre passages, 1 440 × 1 000, audio coupé. La pause isole le rendu. Chaque fenêtre dure 8 s après échauffement. Les 18 vues fixes ont des empreintes de pixels identiques. Dans la première paire en pause les deux versions soumettent 70 appels et 707 424 triangles sur Yes, 69 appels et 1 476 641 triangles sur Les Forges.

| Témoin | Images/s 435 → 445 | Écart apparié | RAF p95 435 → 445 | Front reçu 435 → 445 |
|---|---|---:|---|---|
| Yes, pause | 266,37 / 306,08 / 303,49 → 308,93 / 297,67 / 302,47 | −8,40 à +42,56 i/s | 4,8 / 3,7 / 3,9 → 3,7 / 4,2 / 4,0 ms | — |
| Yes, ×1 | 180,03 / 191,12 / 192,51 → 181,36 / 195,75 / 196,22 | +1,34 à +4,63 i/s | 10,5 / 10,1 / 9,2 → 12,0 / 8,4 / 9,0 ms | 6,001 / 6,025 / 5,993 → 5,991 / 5,992 / 6,004 |
| Les Forges, pause | 260,34 / 247,28 / 254,81 → 269,93 / 267,38 / 262,40 | +7,58 à +20,10 i/s | 4,5 / 4,6 / 4,8 → 4,2 / 4,2 / 4,4 ms | — |
| Les Forges, ×6 | 103,50 / 97,14 / 103,29 → 105,91 / 100,35 / 104,87 | +1,58 à +3,20 i/s | 14,2 / 15,1 / 14,1 → 14,7 / 14,7 / 14,8 ms | 27,308 / 26,936 / 27,345 → 27,726 / 26,925 / 27,059 |

Le front des Forges varie seulement de −0,286 à +0,418 macro-tick/s dans les paires. Le témoin 435 tourne lui aussi autour de 27 macro-ticks/s dans cette session. Les baisses historiques de 209 à 189 images/s sur Yes et de 33,4 à 27,4 macro-ticks/s aux Forges ne se reproduisent pas quand les versions partagent la session. Les causes précises de la variation entre sessions restent ouvertes. Les écarts appariés du p95 et les fenêtres de simulation seule sont conservés.

### Séquence d’Import 37 et coût d’une peinture

Les 18 commits de `4246e44d` à `033851c3` sont appliqués par cherry-pick individuel sur `2cd681ab`. Le résultat a exactement le même arbre que `ae24c050`. Le dépistage de tous les paliers, 35 + 100 macro-ticks par carte, est conservé dans les fichiers `step-*.json`. Sur Les Forges il va de 29,407 à 32,811 ms par macro-tick. Le dernier commit, limité à la documentation, donne 32,380 → 32,321 ms dans cette série. Ces passages uniques servent à choisir les paliers à rejouer.

| Palier rejoué aux Forges | Écart apparié médian | Étendue | Paires plus rapides |
|---|---:|---:|---:|
| Deux copies du même moteur 445 | +1,911 ms | −5,284 à +9,680 ms | 5/20 |
| Mégascreen, `452a1249` | +0,756 ms | −5,949 à +21,383 ms | 4/12 |
| Consolidation des registres, `c1debbdc` | +5,358 ms | −19,057 à +14,959 ms | 3/12 |
| Précalcul du coût des fraisiers, `bd1312c8` | +3,361 ms | −11,876 à +21,540 ms | 5/12 |

Les paliers rejoués utilisent le même état en entrée, 60 macro-ticks de chauffe puis 12 fenêtres alternées de 20. Le contrôle 445/445 utilise 120 + 20 × 30 macro-ticks dans les mêmes conditions. Les états finaux des trois paliers sont égaux après le seul retrait du numéro de schéma. Les écarts changent de signe et recouvrent ceux du contrôle. La consolidation des registres mérite une vérification sous une charge plus régulière. Son écart ne suffit pas à lui attribuer le recul historique.

Le couchage réimporté a aussi été isolé avec le même build 445, dans deux nouvelles paires Chrome à ×1. Le FPS évolue de 278,77 et 286,86 à 291,05 et 265,58 (−21,28 à +12,27 i/s), le RAF p95 de 6,7 et 6,2 à 6,0 et 6,8 ms. Les vues changent, comme prévu pour les deux meubles, et le débit reste dans la dispersion de cette série.

Le build navigateur des deux paliers adjacents à la peinture retire, dans le banc seul, une déclaration en double du module de conversion. Le palier 438 reçoit le même correctif d’atlas de secours que le 445 de référence. Sur Yes sans écriture de peinture, deux paires du palier précédent et de `504cdb77` donnent 217,75 / 225,58 → 246,69 / 256,31 i/s. Les RAF p95 passent de 7,4 / 7,3 à 7,3 / 6,3 ms et les six vues sont identiques. Ce palier ne reproduit donc pas le recul historique. Le banc dédié ci-dessous mesure le coût quand la couleur change réellement.

La peinture du sol de `504cdb77` réobservait la couleur dans le journal de cases puis relançait le générateur de sommets, la table de contours et les intervalles spatiaux. Le lot conserve désormais, avec la surface résidente, les plages de pigment produites par ses panneaux. Une peinture seule écrit les composantes de couleur concernées dans la géométrie et dans la copie résidente. La pose, le retrait ou le changement de type de sol reprend le générateur complet. Les panneaux gardent leur teinte alternée et le décapage relit leur teinte d’origine.

| Témoin | Quatre cases modifiées par application, médianes de chaque passage A → B | Écart apparié |
|---|---|---:|
| Yes, 1 877 cases peinturables | 75,37 / 75,48 / 74,94 → 5,02 / 4,91 / 5,18 ms | −70,57 à −69,75 ms |
| Les Forges, 5 413 cases peinturables | 311,43 / 315,76 / 288,27 → 5,80 / 5,71 / 5,89 ms | −310,05 à −282,39 ms |

Trois paires alternées avec le vrai producteur de scène en Pastel, 12 applications mesurées après cinq d’échauffement par passage. Les tampons de positions, normales, couleurs et indices sont identiques octet pour octet. Avec `99331403`, les 23 tests ciblés et les 12 comparaisons de pixels après recoloration passent. Chrome WebGPU en mode normal a chargé les deux témoins et produit trois vues fixes par témoin en Pastel et en Gouache. Les fenêtres historiques mesuraient la cadence du jeu ordinaire. Le gain ci-dessus porte sur l’application d’une écriture de peinture.

### Soumission visible et liaisons WebGPU

Le prototype déclarait au registre la texture Pastel empruntée par le lot de ressources. Les refus « ressource non déclarée » passent de trois à zéro et environ deux appels par RAF passent à la réutilisation de commandes. Sur Yes, les envois de tampons partagés dans cette voie montent de 4,11 / 3,98 à 5,05 / 5,03 par RAF. Les douze vues fixes restent identiques.

| Témoin | Images/s A → B | Écart apparié | RAF p95 A → B | Rendu CPU par RAF A → B |
|---|---:|---:|---:|---:|
| Yes, ×1 | 321,65 / 202,91 → 223,71 / 210,41 | −97,95 à +7,50 i/s | 5,0 / 8,0 → 7,3 / 7,6 ms | 2,036 / 3,133 → 2,822 / 3,003 ms |
| Les Forges, ×6 | 108,77 / 107,12 → 102,61 / 99,17 | −7,96 à −6,16 i/s | 14,3 / 15,2 → 16,9 / 15,9 ms | 3,977 / 3,838 → 3,935 / 4,059 ms |

Deux paires A/B puis B/A, sept secondes mesurées après chauffe. Le prototype est retiré après les deux reculs aux Forges. Les liaisons des lots aujourd’hui rejoués restent le premier poste visible à réduire dans le scénario de jeu ordinaire. Le profil de référence de 445 attribue 73 à 74 % du CPU des callbacks au rendu sur Yes.

### Groupes de ressources à la publication

Le prototype de réconciliation utilise les écritures des producteurs terrain, roche et ressources pour éviter de redécouvrir les groupes statiques lors d’un Full. Il retire bien 21 puis 20 réconciliations sur Yes (3,9 et 4,7 ms cumulées sur sept secondes). Aux Forges, où les ressources changent encore à chaque application mesurée, 9 / 10 réconciliations deviennent 8 / 9 et leur temps cumulé passe de 26,4 / 26,3 à 27,0 / 27,2 ms. Les douze vues fixes sont exactes.

| Témoin | Images/s A → B | Écart apparié | RAF p95 A → B | Application d’un Full A → B |
|---|---:|---:|---:|---:|
| Yes, ×1 | 304,87 / 241,79 → 229,93 / 211,66 | −74,94 à −30,13 i/s | 5,3 / 7,5 → 7,5 / 8,2 ms | 9,675 / 13,168 → 13,288 / 13,368 ms |
| Les Forges, ×6 | 114,79 / 111,23 → 101,57 / 112,01 | −13,22 à +0,78 i/s | 14,1 / 17,0 → 17,6 / 15,6 ms | 58,314 / 52,689 → 59,771 / 50,367 ms |

Le prototype est retiré après les deux reculs sur Yes. Aux Forges, le poste de groupe est à traiter à l’intérieur des groupes effectivement touchés par le journal plutôt que sur le nombre de Fulls.

### Scellement des acteurs

L’essai de réemploi des preuves des suffixes de trajets natifs couvre 1 702 raccourcissements sur les 53 Fulls de Yes et 3 278 sur les 44 Fulls des Forges. Neuf paires à Fulls fixes reproduisent exactement les acteurs et donnent un écart médian apparié de +0,368 ms sur Yes (−19,906 à +3,143) et de −0,762 ms aux Forges (−26,988 à +9,469).

Dans Chrome normal, le décodage par Full passe de 3,080 / 3,125 à 2,755 / 3,190 ms sur Yes et de 8,800 / 8,933 à 8,800 / 8,544 ms aux Forges. Sur Yes le p95 vaut 7,0 / 8,1 ms dans les deux bras. Aux Forges le p95 monte de 19,7 / 13,4 à 21,3 / 16,1 ms et le front passe de 28,36 / 27,25 à 26,74 / 26,68 macro-ticks/s. Le prototype est retiré. Le diff et les deux séries restent dans les données brutes.

Le registre unifié place le témoin de provenance ordinaire avec le nombre d’occurrences et la profondeur du sous-arbre déjà vérifié. Chaque enfant rend ces trois faits ensemble. Le passage récursif évite le second accès faible par enfant et la seconde inscription par objet. Le contrôle des descripteurs, des prototypes, des limites, des cycles et du gel est commun avant/après.

| Témoin | Décodage médian par Full A → B | Écart apparié médian et étendue | Paires plus rapides |
|---|---:|---:|---:|
| Yes | 3,830 → 3,570 ms | −0,243 ms, −1,236 à +0,556 | 8/13 |
| Les Forges | 5,942 → 5,054 ms | −0,869 ms, −6,204 à +1,498 | 9/13 |

Treize paires alternées dans un seul processus, mêmes Fulls enregistrés par le rejeu strict et clones préparés avant mesure. Le ramasse-miettes est appelé avant chaque passage. Chaque acteur décodé est comparé à l’oracle littéral avant les passages chronométrés et les 16 tests du lecteur et de ses preuves passent. Ces chiffres mesurent le lecteur seul.

### Planification et faune

Le profil Forges du banc empaqueté cumule 978,8 ms en inclusif dans la passe principale de faune pour 240 macro-ticks, dont 375,3 ms dans la promenade. Sur ce dernier poste, la reprise du calcul de chemin prend 125,8 ms, le choix de destination 99,4 ms et la préparation de la recherche 89,0 ms. Le profil Yes donne 1 122,7 ms de faune et 373,9 ms de promenade. Les règles de recherche, le tirage et le départage des chemins sont les prochains points à couvrir par un rejeu lors de toute optimisation de ce poste.

Le prototype de classement des familles de travail conserve l’ordre par colon et relit les priorités effectives à chaque décision. Chaque carte donne cinq fenêtres plus rapides sur douze, avec sauvegardes intégrales identiques. Yes passe de 19,070 à 19,380 ms par macro-tick en médiane (écart apparié médian de +0,167, de −8,762 à +6,639). Les Forges passent de 28,066 à 28,973 ms (+1,605, de −6,759 à +14,959). Le prototype est retiré et son diff archivé dans les données brutes.

### Rejeu strict au schéma 445

Sur Yes, 596 messages, 53 Fulls et 531 phases sont identiques, jusqu’à la sauvegarde après 142 macro-ticks. Sur Les Forges, 800 messages, 44 Fulls et 561 phases sont identiques, jusqu’à la sauvegarde après 152 macro-ticks. Le rejeu utilise les vérifications d’adoption, de flore, de terrain, du journal des ressources, de l’index des piles et des porteurs. TypeScript et le build Pages passent. Les groupes Vitest sont exécutés avec un seul worker.

### Qualification Chrome du candidat combiné

Trois paires A/B, B/A, A/B de huit secondes après chauffe. A est `c9bdcccd` et B combine la peinture résidente et le registre de scellement unifié. Les 18 vues fixes sont exactes.

| Témoin | Images/s A → B | RAF p95 A → B | Front reçu A → B |
|---|---:|---:|---:|
| Yes, ×1 | 257,55 / 230,27 / 268,65 → 219,90 / 213,35 / 257,46 | 6,2 / 8,3 / 6,3 → 7,3 / 7,7 / 6,1 ms | 5,995 / 6,006 / 5,992 → 6,015 / 5,989 / 5,987 |
| Les Forges, ×6 | 109,42 / 117,35 / 113,73 → 106,49 / 110,17 / 113,95 | 15,0 / 14,2 / 15,7 → 16,9 / 15,8 / 14,6 ms | 28,130 / 26,754 / 29,057 → 26,930 / 26,596 / 27,628 |

Le décodage des acteurs aux Forges passe de 8,760 / 8,327 / 7,858 à 7,182 / 6,764 / 7,050 ms par Full. L’adoption entière augmente de 1,17 à 2,65 ms par paire. Le Worker compilé est identique octet pour octet dans les trois builds, y compris le build peinture seule. Son temps médian par macro-tick aux Forges oscille néanmoins de 30,67 / 27,19 / 32,26 à 38,83 / 36,67 / 32,38 ms. Les résultats d’ensemble motivent l’isolation des deux changements.

### Isolation et bilan livré

Une seconde session Chrome permute A (`c9bdcccd`), M (peinture seule, `99331403`) et B (peinture et scellement, `ce9816de`). Chaque variante passe une fois en première, deuxième et troisième position. Même carte, mêmes vues et huit secondes mesurées après chauffe. La peinture seule donne des écarts de débit global de −42,26 à +31,47 i/s sur Yes et de −2,54 à +2,51 i/s aux Forges. Ses écarts de p95 vont de −0,2 à +0,7 ms sur Yes et de −1,3 à +1,6 ms aux Forges. La baisse systématique de Yes de la série précédente ne se reproduit pas isolément.

| Témoin | Décodage des acteurs M → B par Full | Adoption complète M → B par Full | RAF p95 M → B |
|---|---:|---:|---:|
| Yes, ×1 | 3,044 / 2,900 / 2,388 → 2,520 / 2,552 / 2,384 ms | 13,687 / 12,073 / 11,479 → 11,361 / 12,161 / 12,835 ms | 7,7 / 6,8 / 5,9 → 6,6 / 6,8 / 7,1 ms |
| Les Forges, ×6 | 8,890 / 10,370 / 9,256 → 8,780 / 8,370 / 7,100 ms | 56,489 / 55,267 / 59,111 → 53,167 / 53,489 / 54,667 ms | 15,0 / 14,9 / 16,6 → 14,9 / 13,9 / 13,7 ms |

L’écart apparié du décodage est de −0,524 à −0,004 ms sur Yes et de −2,156 à −0,110 ms aux Forges. Celui de l’adoption complète aux Forges va de −4,444 à −1,778 ms, avec un p95 plus court dans les trois passages. Sur Yes le débit global M → B évolue de −44,03 à +20,43 i/s et le p95 de −1,1 à +1,2 ms. Le registre unifié est retenu pour le temps de décodage et d’adoption mesuré aux Forges.

| Témoin | Images/s finales (B) | RAF p95 final | Front reçu final | Écart apparié de débit A → B |
|---|---:|---:|---:|---:|
| Yes, ×1 | 232,48 à 261,37 | 6,6 à 7,1 ms | 5,987 à 6,019 / 6 | −86,29 à +51,90 i/s |
| Les Forges, ×6 | 110,67 à 129,32 | 13,7 à 14,9 ms | 26,712 à 27,418 / 36 | −3,02 à +11,81 i/s |

Les dix-huit comparaisons de pixels A → B sont exactes. L’objectif de 5 ms au p95 sur Yes et le front de 36 macro-ticks/s aux Forges restent ouverts. Le prochain gain sur Yes se situe dans la préparation des objets visibles et les liaisons partagées. Aux Forges, l’application des groupes de ressources et l’expansion des chemins de promenade restent les deux postes à reprendre. Les séries, les empreintes et les prototypes retirés sont conservés dans `tmp/perf-20261202/perf5/`. L’empreinte du RWS source de Yes est inchangée. Les copies de travail, builds et imports temporaires du banc sont retirés après qualification, avec 21,3 Gio libres sur C:.

## Schéma 445 · reprise sur `codex-perf4`

Le relevé repart de `ae24c050`. L’import de Yes au schéma 445 valide l’aller-retour, sans génération de planète ni tick joué. Le menu natif chargeait bien l’état des deux témoins, puis l’affichage s’arrêtait à la construction des atlas de pictogrammes. Le constructeur envoyait aussi les nouveaux marqueurs vectoriels vers l’atlas de l’Architecte. « Éjecter le combustible » a sa cellule dans l’atlas vectoriel et n’en a pas dans celui de l’Architecte.

Le générateur d’appoint de l’Architecte traite désormais les six marqueurs de son propre atlas. Les cellules vectorielles gardent leurs images et positions. Les 28 tests ciblés passent avec un worker et Yes comme Les Forges atteignent le rendu dans Chrome WebGPU normal. Les mesures suivantes utilisent cette correction commune aux versions comparées.

### Profil avant les changements de performance

Client normal, Chrome WebGPU AMD RDNA-1, 1 440 × 1 000, une instance, effets sonores et musique coupés. La fenêtre de 12 s suit 5 s d’échauffement et inclut les sondes V8 et GPU.

| Témoin | Images/s | RAF p95 / p99 | RAF > 50 ms | CPU callback / rendu | Passe GPU principale p50 / p95 | Worker p50 par macro-tick | Adoption / application par Full | Front reçu |
|---|---:|---|---:|---|---|---:|---|---:|
| Yes ×1 | 204,4 | 9,5 / 22,4 ms | 4 | 4,19 / 3,08 ms | 2,33 / 2,36 ms | 7,00 ms | 12,48 / 12,00 ms | 6,01/6 |
| Les Forges ×6 | 107,8 | 17,0 / 92,8 ms | 37 | 7,21 / 3,89 ms | 2,78 / 2,82 ms | 30,08 ms | 48,88 / 50,34 ms | 26,26/36 |

Sur Yes, `renderScene` prend 73,4 % du temps des callbacks et la préparation native `_renderObjectDirect` cumule environ 5 008 ms en inclusif. Le registre de rendu refuse environ deux appels par image à cause de la texture Pastel naturelle empruntée par des pages de ressources. Sur Les Forges, le scellement récursif des acteurs prend 86,7 ms en propre, sur 145,9 ms inclusives pour le décodage. La mise à jour des ressources cumule 113,7 ms en inclusif, dont 92,2 ms dans l’application des groupes spatiaux. La réconciliation des pages statiques cumule séparément 65,9 ms.

### Réemploi des placements de piles

Trois paires dans la même instance de Chrome, 5 s d’échauffement et 10 s de mesure par passage. A reprend seulement les deux fichiers de rendu du parent de `c0cbc195` et garde le schéma 445. B est la version intégrée à main. Les heures de jeu et les caméras sont identiques pour les captures. Les compteurs de cadence des fenêtres dynamiques peuvent diverger sous charge.

| Témoin | Images/s A → B | Variation par paire | RAF p95 A → B | Écriture d’un lot de piles A → B |
|---|---|---:|---|---|
| Yes ×1 | 214,04 / 241,41 / 234,56 → 216,19 / 251,88 / 241,11 | +2,15 à +10,48 i/s | 8,9 / 7,4 / 7,9 → 8,3 / 6,5 / 6,9 ms | 0,225 / 0,206 / 0,228 → 0,161 / 0,198 / 0,138 ms |
| Les Forges ×6 | 102,44 / 129,96 / 117,19 → 105,50 / 124,36 / 116,75 | −5,60 à +3,06 i/s | 18,0 / 14,1 / 14,8 → 16,8 / 14,2 / 15,2 ms | 0,197 / 0,176 / 0,166 → 0,079 / 0,079 / 0,075 ms |

Le recul global de Yes observé au schéma 435 ne se reproduit pas dans ces trois paires. Le profil de portée identifie une inscription par pièce dans un `WeakSet` à chaque défaut de cache et des recherches dans le registre lors de l’écriture de lots. Le chemin mesure environ 40 appels pour plus de 2 200 RAF sur Yes. Les petites captures de trafic n’isolent pas une hausse d’envoi récurrente. L’application complète de Yes augmente de 0,028 à 0,065 ms par paire, et les mesures ne relient pas cette hausse au recul de 435. L’implémentation intégrée est conservée au vu des trois paires du schéma 445 et du coût d’écriture réduit sur les deux cartes.

Les traces conservées de 435 comptent exactement 41 appels d’écriture des piles dans chacun des six passages de Yes. Le temps par écriture y baissait déjà de 0,066 à 0,068 ms. Le débit perdu coïncidait avec une hausse de 0,024 à 0,104 ms du rendu par RAF et de 0,079 à 1,441 ms de l’application complète. Les échantillons de soumission de ces six passages affichent zéro octet envoyé pour les piles. Cela localise le recul de 435 hors de la portée de l’écriture mesurée, avec une cause encore ouverte.

Un prototype remplace la preuve par pièce par une preuve par lot immuable. Les trois nouvelles paires alternent A/B, B/A, A/B. Sur Yes le temps d’écriture local passe de 0,237 / 0,212 / 0,207 à 0,159 / 0,134 / 0,151 ms, mais les images/s passent de 226,09 / 215,32 / 212,61 à 202,16 / 206,84 / 207,18, soit −23,93 à −5,43 i/s. Sur Les Forges le temps local passe de 0,184 / 0,175 / 0,191 à 0,083 / 0,070 / 0,075 ms et les images/s évoluent de −2,75 à +5,08 par paire. Les 18 comparaisons de captures pour chacune des deux expériences sont identiques pixel à pixel. Les 17 tests ciblés du prototype passent. Le prototype est retiré.

### Commandes des pages de ressources visibles

Le prototype déclare au propriétaire du matériau la texture Pastel Source qu’il emprunte déjà. Le refus initial disparaît et le chemin de commandes peut rejouer certaines pages, avec tous leurs uniformes d’objet encore actifs. Dans les deux fenêtres sur Yes, 5 022 et 4 354 contrôles négatifs mis en cache tombent à zéro, tandis que le chemin de mise à jour des objets compte 2 243 et 2 164 passages. La soumission rejouée avec ces liaisons coûte plus que le chemin natif qu’elle remplace.

| Témoin | Images/s A → B | Variation par paire | CPU rendu par RAF A → B | RAF p95 A → B |
|---|---|---:|---|---|
| Yes ×1 | 241,95 / 209,66 → 213,77 / 207,89 | −28,18 à −1,77 i/s | 2,66 / 3,05 → 2,98 / 3,09 ms | 7,0 / 8,5 → 8,6 / 9,0 ms |
| Les Forges ×6 | 106,07 / 113,16 → 95,95 / 109,16 | −10,13 à −4,00 i/s | 3,70 / 3,49 → 4,14 / 3,72 ms | 18,0 / 16,7 → 23,1 / 16,8 ms |

Les deux paires par témoin inversent le second ordre et utilisent une seule instance. Les 12 vues comparées sont identiques pixel à pixel, et les 11 tests ciblés passent. Le prototype est retiré. Le prochain essai sur ce chemin doit faire disparaître les écritures d’uniformes et les liaisons d’objet des pages résidentes.

### Scellement et adoption des acteurs

Le premier prototype retient l’ordre des propriétés d’un acteur déjà scellé et réserve le suivi des cycles aux valeurs qui en ont besoin. Dix relectures de chaque charge alimentent chaque passage, avec cinq paires A/B alternées. Le rejeu utilise les mêmes 53 et 44 Fulls, et les 9 tests ciblés passent.

| Témoin | Décodage par Full A → B, médianes de chaque passage | Variation par paire |
|---|---|---:|
| Yes | 4,34 / 3,89 / 4,02 / 3,73 / 3,69 → 3,86 / 3,86 / 3,86 / 3,95 / 3,84 ms | −0,47 à +0,22 ms |
| Les Forges | 6,67 / 6,38 / 6,49 / 6,50 / 6,64 → 7,26 / 6,95 / 6,39 / 6,37 / 6,52 ms | −0,13 à +0,59 ms |

Deux passages ralentissent aux Forges de plus d’une demi-milliseconde alors que les trois autres gagnent environ un dixième. Le prototype de scellement est retiré.

La variante suivante supprime seulement l’index ID → ordinal que le lecteur d’acteurs construisait après chaque décodage. Le lecteur ne consultait jamais cet index. La construction reste nécessaire dans le producteur. Les cinq nouvelles paires rejouent les mêmes publications et vérifient chaque état contre la forme littérale.

| Témoin | Décodage par Full A → B, médianes de chaque passage | Variation par paire |
|---|---|---:|
| Yes | 3,73 / 3,84 / 3,85 / 3,95 / 4,23 → 3,99 / 3,78 / 3,61 / 3,85 / 3,98 ms | −0,25 à +0,26 ms |
| Les Forges | 7,00 / 6,39 / 6,97 / 6,97 / 6,98 → 6,69 / 6,32 / 6,71 / 6,88 / 6,28 ms | −0,70 à −0,07 ms |

La moyenne des médianes des Forges passe de 6,86 à 6,58 ms sur le seul décodage des deux listes. Yes varie dans les deux sens. La variante est retenue pour le gain répété sur la charge d’adoption ciblée.

### Profil du front au schéma 445

Le banc empaqueté mesure 240 macro-ticks après 60 d’échauffement, avec l’index de terrain fermé et le profilage V8 actif. Yes prend 19,54 ms par macro-tick, dont 89,45 % à la frontière. Les Forges prennent 28,12 ms, dont 90,32 % à la frontière. Dans les deux profils, la faune est la première passe isolée (1 123 ms inclusives sur Yes, 979 ms sur Les Forges) et la planification suit (599 et 822 ms). La boucle de recherche de chemin commune prend 118 et 211 ms en propre. Les résultats détaillés sont dans `summary-front-v8.json`.

Le prototype de navigation réutilise la topologie déjà compilée dès la première case. Les quatre paires sans profileur conservent le même état sérialisé intégral après 300 macro-ticks, dont les 60 d’échauffement. Les neuf cas de navigation passent.

| Témoin | Macro-tick A → B | Variation par paire |
|---|---|---:|
| Yes | 16,85 / 16,26 / 16,67 / 16,24 → 17,88 / 17,74 / 16,75 / 17,79 ms | +0,08 à +1,55 ms |
| Les Forges | 23,82 / 25,73 / 24,99 / 26,42 → 22,95 / 26,00 / 25,06 / 24,74 ms | −1,68 à +0,27 ms |

Cette admission précoce ajoute une recherche même quand la topologie reste froide et que le trajet s’achève rapidement. Les quatre passages ralentissent sur Yes. Le prototype est retiré.

Un second prototype compare les observations du troupeau au lieu de sérialiser ses quotas en JSON à chaque lecture. La signature des règles, les tris, l’ordre de sélection et les exclusions sont conservés. Les 99 cas spécialisés passent, ainsi que l’empreinte intégrale des deux cartes après 300 macro-ticks. Les quatre paires sans profileur ne dégagent aucun gain.

| Témoin | Macro-tick A → B | Variation par paire |
|---|---|---:|
| Yes | 17,23 / 16,75 / 17,78 / 15,46 → 17,13 / 17,95 / 15,56 / 16,75 ms | −2,22 à +1,29 ms |
| Les Forges | 24,04 / 24,21 / 23,84 / 26,05 → 27,19 / 24,23 / 25,21 / 25,64 ms | −0,41 à +3,15 ms |

Ce prototype est retiré. La faune, la planification et la recherche pourraient réduire le coût de la frontière, avec le même ordre de décision et la même cadence.

### Application graphique des ressources

Le prototype conserve les rangées de comparaison d’un groupe spatial et compare leurs scalaires dans l’ordre du groupe. Il évite de générer puis de joindre une chaîne pour chaque groupe inspecté. Deux paires dans Chrome normal, A/B puis B/A, mesurent la portée `ResourceLayer.update` et les Fulls. Les 12 vues comparées sont identiques pixel à pixel et les 12 tests ciblés passent.

| Témoin | Images/s A → B | Variation par paire | RAF p95 A → B | Application par Full A → B |
|---|---|---:|---|---|
| Yes ×1 | 237,73 / 237,89 → 260,92 / 234,51 | −3,38 à +23,20 i/s | 6,9 / 7,0 → 5,9 / 6,7 ms | 9,77 / 9,79 → 8,92 / 9,90 ms |
| Les Forges ×6 | 89,18 / 124,98 → 102,46 / 118,80 | −6,18 à +13,28 i/s | 17,3 / 12,7 → 18,0 / 14,4 ms | 58,50 / 44,49 → 49,84 / 44,69 ms |

La portée n’est pas appelée pendant les fenêtres chronométrées de Yes. Sur Les Forges, elle coûte 5,34 → 4,23 ms sur 11 et 14 appels, puis 5,48 → 5,25 ms sur 12 et 13 appels. Le p95 des Forges augmente dans les deux paires. Le gain de portée ne suffit pas à qualifier l’application entière. Le prototype est retiré.

### Contrôles graphiques du témoin historique

Le témoin `natural-scene-presentation/core.test.ts` appelle le prototype de la scène avec une fixture qui ne fournit plus deux membres lus par le client réel. Avec ces deux membres raccordés temporairement, trois cas passent sur les deux versions de `ResourceLayer`. Le quatrième remonte le même écart de bande des lectures Proxy dans les deux versions. Le test de compilation WGSL `prepared-resource-resolved-surface.test.ts` remonte également la même erreur de banque RGBA sur main et sur le candidat. Les assertions sont conservées. Les logs des reproductions figurent avec les mesures brutes.

### Exactitude des changements retenus

Le commit `6720ce32` corrige le chargement, et `9903d9eb` retire l’index du lecteur d’acteurs. Les onze tests du lecteur et des propriétaires de trames passent avec un worker. Les vérifications strictes d’adoption, d’apparence naturelle, de terrain, du journal des ressources, de l’index des piles et des porteurs sont actives dans les deux bras du rejeu.

| Témoin | Horizon joué | Messages ordonnés identiques | Fulls / phases adoptés par bras | Texte de sauvegarde identique, SHA-256 abrégé |
|---|---:|---:|---:|---|
| Yes | 142 macro-ticks | 596 | 53 / 531 | `9d2b4533f79ae63d` |
| Les Forges | 152 macro-ticks | 800 | 44 / 561 | `951de11505c83899` |

Les pixels des comparaisons de rendu du lot sont strictement égaux. Les données brutes, les comparaisons et les diffs des prototypes retirés sont conservés sous `tmp/perf-20261202/schema445/`.

### Relevé final dans Chrome WebGPU

Client normal, 10 s par vitesse après échauffement, une instance ouverte à la fois, son et musique coupés. Le relevé n’active ni le profileur V8 ni les timestamps GPU. Le front inclut les phases d’acteurs reçues. Les valeurs sont celles de la dernière fenêtre pour chaque vitesse.

| Témoin | Vitesse | Images/s | RAF p95 / p99 | RAF > 50 ms | CPU callback / rendu | Front reçu | Adoption / application par Full |
|---|---:|---:|---|---:|---|---|---|
| Yes | Pause | 304,2 | 3,9 / 4,8 ms | 1 | 2,82 / 2,32 ms | — | — |
| Yes | ×1 | 189,0 | 9,4 / 22,7 ms | 3 | 4,57 / 3,37 ms | 6,07/6 | 16,48 / 12,09 ms |
| Yes | ×3 | 162,0 | 16,9 / 38,4 ms | 6 | 4,97 / 3,41 ms | 17,89/18 | 16,58 / 16,92 ms |
| Yes | ×6 | 125,9 | 23,0 / 42,5 ms | 9 | 6,36 / 3,79 ms | 32,98/36 | 19,96 / 17,23 ms |
| Les Forges | Pause | 260,4 | 4,6 / 5,7 ms | 1 | 3,12 / 2,54 ms | — | — |
| Les Forges | ×1 | 144,2 | 13,0 / 41,1 ms | 11 | 5,70 / 3,66 ms | 6,00/6 | 26,91 / 31,64 ms |
| Les Forges | ×3 | 103,8 | 26,4 / 76,9 ms | 34 | 7,36 / 4,08 ms | 17,83/18 | 35,38 / 47,51 ms |
| Les Forges | ×6 | 107,8 | 15,0 / 76,3 ms | 29 | 7,21 / 4,04 ms | 27,43/36 | 58,57 / 54,30 ms |

Le p95 à ×1 sur Yes reste à 9,4 ms pour une cible de 5 ms, et le ×6 reste sous son débit cible sur les deux cartes. La soumission visible absorbe 73,8 % du callback de Yes à ×1. Les liaisons et écrivains d’uniformes des pages visibles, le scellement récursif des acteurs et l’application des groupes spatiaux de ressources restent les premiers postes à reprendre, avec la faune et la planification côté simulation. L’alternance ne montre aucun gain à attribuer au rendu ou au front dans ce lot.

Le typage et la compilation Pages passent. L’empreinte de `Yes.rws` est vérifiée après la qualification. Les binaires temporaires, la sauvegarde dérivée, le rapport privé et les flux de rejeu volumineux ont été retirés. Les traces et leurs résumés sont conservés.

## Schéma 435 · remise en route du client normal

La branche `codex-perf3` part de `722d0df5` avec les cinq commits de performance reportés. L’alphacastor a un modèle original adapté du capybara, avec un corps bas, une queue en palette, deux incisives et des oreilles rondes. Le manifeste sert au registre et à la compilation. La queue et les incisives suivent les propriétaires cliniques Tail et AnimalJaw. Le même corps sert aux deux styles, à la dépouille et au cadrage individuel de l’atelier. Les tests parcourent les 59 espèces, dont la poule et l’oie qui partagent les lots existants du dindon et du canard.

Une fois la faune construite, Chrome refusait encore le premier dessin de Yes. Le pipeline du colon demandait 17 textures fragment pour une limite de 16. Le champ lumineux scalaire et la teinte des lampes occupent maintenant deux couches RGBA8 d’une même texture. Les coordonnées, le filtrage linéaire et les coefficients sont conservés. Une carte sans lumière personnalisée met seulement à jour la couche scalaire après allocation. Le registre de ressources connaît cette texture du constructeur.

Yes se charge via le sélecteur de fichiers du vrai menu natif, dans Chrome 158.0.8127.89, WebGPU AMD RDNA-1. Le témoin reste en schéma 435, carte 250 × 250, 13 colons, 150 animaux et 57 lots résidents. Cette sauvegarde ne contient aucun alphacastor vivant. La copie de qualification est issue d’un import strict de `Yes.rws` en lecture seule, sans génération de planète et sans tick joué.

Le parcours natif a aussi généré une nouvelle carte 250 × 250 et atteint la partie au tick 0. Le catalogue de la même version a servi aux quatre captures de l’alphacastor vivant et mort, en Pastel et en Gouache. Les fichiers d’origine de l’import restent en lecture seule.

Une seconde limite WebGPU est apparue sur les aperçus humains. Le masque de morphologie et les deux coordonnées UV partagent désormais un `vec3` qui utilise la même interpolation en perspective. La matière et les traits utilisent directement les deux composantes UV interpolées. Le masque conserve son seuil et sa normale géométrique lorsque le relief est désactivé.

Les 32 fichiers de faune et d’acteurs nommés dans le journal d’intégration passent en petits groupes avec un worker. Les contrats actualisés suivent le catalogue réel, la durée de l’arrivée du ressort et l’échelle graphique par stade. Pour les huit cas historiques, la migration stricte du témoin public Les Éclaircies est mutualisée dans le worker de qualification. Chaque cas recharge son propre état validé, et l’empreinte du témoin d’origine reste contrôlée. Les tests de chasse vérifient l’identité des cinq attributs du corps et du marqueur après croissance.

## Profil avant optimisation au schéma 435

Client normal, chargement par le menu natif, Chrome WebGPU AMD RDNA-1, 1 440 × 1 000, une instance, effets sonores et musique coupés. La fenêtre de 12 s suit 5 s d’échauffement. Elle comporte l’échantillonnage V8 et les timestamps GPU. Le front compte les macro-ticks reçus, phases comprises.

| Témoin | Images soumises/s | RAF p95 / p99 | RAF > 50 ms | CPU callback / rendu | Plus longue passe GPU p50 / p95 | Worker p50 par macro-tick | Adoption / application par Full | Front reçu |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Yes ×1 | 218,4 | 9,0 / 21,6 ms | 2 | 3,94 / 2,92 ms | 2,23 / 2,35 ms | 6,0 ms | 12,53 / 11,38 ms | 6,06/6 |
| Les Forges ×6 | 107,0 | 17,3 / 93,0 ms | 31 | 7,21 / 3,74 ms | 2,79 / 2,82 ms | 28,25 ms | 47,30 / 50,07 ms | 27,59/36 |

`renderScene` prend 74,2 % du temps des callbacks sur Yes et 51,9 % sur Les Forges. `_renderObjectDirect` représente 39,1 % et 22,1 % du profil V8 en temps inclusif. Dans le relevé distinct de 120 images, la roche coûte 14,7 ms sur Yes et 25,0 ms sur Les Forges. Parmi les appels de préparation de ce matériau, 500 sur 620 et 580 sur 1 280 portent une plage de zéro indice. Aucun attribut de roche n’est transféré dans cette fenêtre.

Sur Les Forges, le drain avant image cumule 1 194 ms dans le profil V8. La préparation des ressources en représente 235 ms, dont 57 ms propres, 37 ms dans le scellement des lignes et 21 ms dans la recherche d’ordinal en surcouche. Le décodage des deux listes d’acteurs en représente 132 ms, dont 80 ms dans le scellement récursif. Pour les piles, phases incluses, la préparation des groupes approche 119 ms en propre, la mise à jour des instances 96 ms et la comparaison de leurs transformations 85 ms. Les traces distinguent les appels de phases et les applications de Fulls.

## Soumission des lots de roche au schéma 435

Le producteur publie la visibilité avec la plage d’indices. Trois paires A/B alternées de 10 s par témoin, dans la même session, avec 5 s d’échauffement par passage. La sonde de lots mesure séparément 120 images hors de cette fenêtre. Les plages nulles passent de 496–558 à 0 appels sur Yes et de 570–583 à 0 aux Forges. Le coût attribué aux roches passe de 14,4 / 15,9 / 21,2 à 3,7 / 2,7 / 2,2 ms sur Yes et de 28,8 / 23,7 / 23,7 à 19,9 / 16,6 / 16,2 ms sur Les Forges. Sur Yes, le nombre de mises à jour de liaisons attribuées à ces lots passe de 154–168 à zéro. Ce compteur est local aux roches.

| Témoin | Images/s A → B | RAF p95 A → B, ms | Front A → B, macro-ticks/s |
|---|---|---|---|
| Yes ×1 | 207,6 / 208,9 / 176,1 → 137,7 / 213,3 / 228,1 | 8,1 / 8,1 / 10,1 → 12,6 / 7,8 / 7,8 | 6,00 / 5,98 / 5,96 → 6,01 / 6,00 / 6,00 |
| Les Forges ×6 | 89,3 / 108,2 / 112,5 → 116,4 / 131,8 / 110,9 | 20,5 / 15,5 / 15,2 → 14,1 / 12,9 / 15,1 | 26,77 / 29,13 / 29,44 → 28,97 / 31,66 / 28,94 |

Les écarts appariés de débit vont de −69,9 à +52,0 images/s sur Yes et de −1,6 à +27,1 aux Forges. Le p95 des Forges baisse de 0,1 à 6,4 ms dans les trois paires. La baisse du coût des roches se reproduit partout, tandis que le débit global reste dispersé. Les 18 comparaisons d’images à tick et angle identiques sont exactes (25,92 millions de pixels). Les six scripts Worker des deux builds ont les mêmes SHA-256. Les 15 tests ciblés couvrent notamment les transitions de plages de roche, les deux matières et la publication des surfaces.

## Journal résident des ressources au schéma 435

L’adoption construit les deux journaux à partir d’un seul parcours ordonné des écritures. Les deux journaux partagent déjà les entrées d’ajout et de retrait. Le scellement de ces entrées se fait une fois. Les contrôles de colonnes, d’identité, d’ordre, de croissance et de vie des plantes restent exercés. Les trois paires A/B de 10 s utilisent le même client normal, avec une mesure autour de la préparation résidente des ressources.

| Témoin | Préparation des ressources par Full A → B, ms | Adoption complète A → B, ms | Images/s A → B | RAF p95 A → B, ms | Front A → B |
|---|---|---|---|---|---|
| Yes ×1 | 0,097 / 0,091 / 0,094 → 0,077 / 0,109 / 0,100 | 12,56 / 11,73 / 10,99 → 11,62 / 10,97 / 12,48 | 195,9 / 243,3 / 248,9 → 244,5 / 246,6 / 199,6 | 9,2 / 6,9 / 7,2 → 7,2 / 6,9 / 8,9 | 6,00 / 6,02 / 5,98 → 6,01 / 5,99 / 6,01 |
| Les Forges ×6 | 14,92 / 15,88 / 16,77 → 14,01 / 12,87 / 14,34 | 46,44 / 45,93 / 48,72 → 46,63 / 43,45 / 44,45 | 124,4 / 116,8 / 102,8 → 127,0 / 130,5 / 120,3 | 14,6 / 14,8 / 15,6 → 12,4 / 13,1 / 13,7 | 30,25 / 27,98 / 27,77 → 31,48 / 31,67 / 29,99 |

Sur Les Forges, la préparation des ressources passe de 15,86 à 13,74 ms par Full en moyenne (−13,4 %), avec des écarts appariés de −3,01 à −0,91 ms. Le débit reçu gagne 1,23 à 3,68 macro-ticks/s, pour une moyenne de 28,67 → 31,04. Le p95 baisse de 1,7 à 2,2 ms, tandis que le nombre d’intervalles > 50 ms évolue de −2 à +4 selon la paire. Sur Yes le coût des ressources est sous 0,11 ms et les écarts changent de signe.

Le rejeu strict compare 596 messages (142 macro-ticks, 53 Fulls et 531 phases) sur Yes et 790 messages (152 macro-ticks, 44 Fulls et 561 phases) sur Les Forges. Il reconstruit indépendamment les ressources, les acteurs, les tâches et le thermique. Les messages ordonnés et les empreintes des textes de sauvegarde sont identiques. Les 18 vues natives à tick et caméra identiques comparent 25,92 millions de pixels sans écart. Les 14 tests ciblés passent avec un worker.

## Prototype écarté de scellement des acteurs

Le prototype réunissait les boucles de scellement tout en conservant la validation des descripteurs, de la profondeur et de la taille. Le banc existant `perf-actor-columns.ts` rejoue les 53 Fulls de Yes et les 44 Fulls des Forges de ces mêmes traces. Chaque chiffre résume dix lectures de la même charge par passage, avec cinq paires A/B alternées. Les 9 cas Vitest et les comparaisons exactes avec les acteurs littéraux passent.

| Témoin | Décodage médian par Full A → B, ms | Écart apparié |
|---|---|---|
| Yes | 3,51 / 3,82 / 3,81 / 3,99 / 3,77 → 3,62 / 3,48 / 3,41 / 3,67 / 3,54 | −0,40 à +0,11 ms |
| Les Forges | 6,26 / 7,26 / 6,35 / 6,46 / 6,24 → 6,68 / 7,55 / 6,23 / 6,12 / 6,97 | −0,34 à +0,73 ms |

Le candidat est retiré après les trois paires défavorables aux Forges. Le diff et les relevés restent dans `tmp/perf-20261202/schema435/`.

## Application graphique des piles

Le lot GPU conserve une référence aux placements scalaires gelés par le producteur résident. Quand le même placement est encore au même ordinal, son identité dispense de relire la transformation, la couleur et le contour. Les ordinaux d’atlas demeurent recalculés dans l’ordre du lot, notamment après une insertion ou un déplacement. Les appelants mutables continuent de fournir des instantanés par copie.

| Témoin | Mise à jour d’un lot A → B, ms | Images/s A → B | RAF p95 A → B, ms | Front A → B |
|---|---|---|---|---|
| Yes ×1 | 0,241 / 0,229 / 0,220 → 0,173 / 0,163 / 0,151 | 221,1 / 227,6 / 241,7 → 215,0 / 224,7 / 234,0 | 8,4 / 7,1 / 6,6 → 8,2 / 8,0 / 7,3 | 5,99 / 6,00 / 6,00 → 6,00 / 6,02 / 5,99 |
| Les Forges ×6 | 0,195 / 0,183 / 0,201 → 0,073 / 0,064 / 0,073 | 104,8 / 115,6 / 102,3 → 117,3 / 119,3 / 112,5 | 15,5 / 14,2 / 16,0 → 14,7 / 14,0 / 14,5 | 27,58 / 29,47 / 28,06 → 29,56 / 31,06 / 28,47 |

Le coût moyen de cette mise à jour passe de 0,193 à 0,070 ms sur Les Forges (−63,7 %), avec une baisse de 0,119 à 0,129 ms selon la paire. Le gain de débit global des Forges va de 3,6 à 12,5 images/s. Le p99 évolue de −3,2 à +6,0 ms. Le coût local baisse aussi sur Yes (−0,066 à −0,068 ms), où le débit global recule de 2,9 à 7,7 images/s dans ces trois paires. Le gain sur Les Forges et la suppression du travail redondant justifient de garder ce changement. Les 17 tests ciblés comparent notamment les matrices et les données GPU, les couleurs, l’ordre de l’atlas et les bornes. Les 18 images natives appariées représentent 25,92 millions de pixels identiques. Les six scripts Worker sont identiques octet pour octet.

## Front de simulation

Le banc existant `perf-save-bench.ts`, empaqueté esbuild avec le propriétaire fermé, mesure 240 macro-ticks après 60 d’échauffement avec échantillonnage V8. Yes prend 19,18 ms par macro-tick, dont 89,4 % à la frontière. Les Forges prennent 29,83 ms, dont 90,0 % à la frontière. Aux Forges, le p95 de la frontière vaut 46,52 ms et le débit du banc vaut 33,53 macro-ticks/s sur cette fenêtre, pour une cible de 36. Les passes de faune et de planification du travail occupent respectivement 14,7 % et 11,1 % du profil inclusif aux Forges. Pour Yes, ces parts valent 24,1 % et 12,1 %. Le budget complet de ×6 est de 27,78 ms par macro-tick, avant les publications et le rendu.

La file circulaire de navigation conserve son ordre d’extraction. Elle parcourt les cases vides avec un indice borné, puis avance son curseur absolu une fois. Le banc à charge fixe sans échantillonnage mesure quatre paires A/B alternées de 240 macro-ticks après 60 d’échauffement.

| Témoin | Temps par macro-tick A → B, ms | Écart apparié |
|---|---|---|
| Yes | 17,721 / 17,191 / 19,021 / 17,718 → 20,125 / 17,838 / 17,035 / 18,639 | −1,986 à +2,404 ms |
| Les Forges | 25,305 / 25,967 / 26,283 / 28,008 → 24,885 / 25,001 / 25,416 / 27,149 | −0,966 à −0,420 ms |

Les Forges gagnent dans les quatre paires, avec une moyenne de 26,391 à 25,613 ms (−2,95 %). Sur Yes, la moyenne évolue de 17,913 à 18,409 ms avec des signes opposés. Les huit passages donnent la même empreinte d’état intégral par carte. Les 13 tests ciblés passent, dont les parents et coûts d’un Dijkstra indépendant, l’égalité des chemins repris et la conservation des coins des portes. Le rejeu strict redonne les 596 messages de Yes et les 790 des Forges dans le même ordre, ainsi que les mêmes empreintes des textes de sauvegarde.

## Relevé final en client normal

Chrome WebGPU avec effets sonores et musique coupés, une instance, 10 s de mesure après 5 s d’échauffement par vitesse. Les vitesses se succèdent dans chaque carte. Les séries alternées des sections précédentes servent à l’attribution des gains. La médiane Worker porte sur les estimations de coût moyen par macro-tick des salves ayant publié un Full.

| Témoin | Vitesse | Images/s | RAF p95 / p99 | RAF > 50 ms | CPU callback / rendu, ms | Worker p50, ms | Adoption / application par Full, ms | Front reçu |
|---|---|---:|---|---:|---|---:|---|---:|
| Yes | Pause | 378,7 | 3,3 / 4,0 ms | 1 | 2,25 / 1,84 | — | — | 0 |
| Yes | ×1 | 209,2 | 8,7 / 21,9 ms | 2 | 4,11 / 3,07 | 5,00 | 11,96 / 10,71 | 6,02 |
| Yes | ×3 | 191,9 | 12,2 / 23,1 ms | 4 | 4,22 / 2,94 | 28,00 | 15,68 / 14,14 | 17,98 |
| Yes | ×6 | 138,3 | 20,9 / 39,8 ms | 8 | 5,37 / 3,22 | 22,98 | 15,04 / 14,12 | 34,91 |
| Les Forges | Pause | 328,7 | 4,1 / 4,9 ms | 1 | 2,45 / 2,01 | — | — | 0 |
| Les Forges | ×1 | 183,7 | 11,3 / 29,1 ms | 7 | 4,47 / 2,97 | 5,00 | 21,70 / 24,22 | 6,00 |
| Les Forges | ×3 | 143,4 | 12,7 / 57,9 ms | 24 | 5,43 / 3,23 | 86,50 | 30,02 / 36,93 | 17,96 |
| Les Forges | ×6 | 134,8 | 11,9 / 70,6 ms | 29 | 5,79 / 3,34 | 28,46 | 53,47 / 44,91 | 33,41 |

Yes dépasse 200 images/s en moyenne à ×1. Le p95 de 8,7 ms laisse la cible de 5 ms ouverte. Le front de ×3 est proche de 18 sur les deux cartes. Le ×6 atteint 34,91/36 sur Yes et 33,41/36 sur Les Forges dans cette fenêtre. Aux Forges, l’adoption complète coûte encore 53,47 ms dans ce passage. Le scellement des acteurs et l’application graphique des ressources restent des postes à réduire. Sur Yes le rendu des objets effectivement dessinés et leurs liaisons restent en tête.

Le typage et le build Pages passent. Les relevés bruts, les profils, les captures de l’alphacastor et les comparaisons exactes sont conservés dans `tmp/perf-20261202/schema435/`.

## Reprise au schéma 430 · croissance des lots animaux

La branche `codex-perf2` part de `bb8ad93a`, avec le dimensionnement du premier lot reporté dans `1be88338`. Lors d’une croissance, `growPawnBuffers` partageait le nouveau tampon intercalé, mais créait un objet `InterleavedBufferAttribute` par géométrie. Le corps et le marqueur avaient donc des vues distinctes. Le remplacement garde désormais une vue unique par identité source et bascule tous les consommateurs avant de notifier la retraite des géométries. Le travail intervient seulement à la croissance.

Deux cas isolés exercent les vrais modèles et marqueurs du lièvre et de l’alpaga lors des transitions 16 → 32 → 64. Ils reproduisent tous deux l’échec d’identité avant le correctif et passent après, avec les drapeaux conservés. Les tests de feu attaché et des alias de géométrie passent aussi. Les trois cas intégrés de `WildlifeLayer` s’arrêtent sur `No shared actual animal model for alphabeaver` avant les assertions du marqueur, avec le même échec avant et après le correctif. L’alphacastor est inscrit dans le catalogue actif de la faune, mais son modèle est absent du registre du rendu.

Le build instrumenté 430 compile et Chrome atteint le menu. Le chargement de Yes échoue avec la même exception dans le constructeur de `MainColonyRenderer` à l’initialisation des modèles de faune. Le profil de production, la qualification des FPS et l’évaluation de l’application graphique des publications restent bloqués sur ce catalogue.

Le test intégré des vingt lièvres passe dans une configuration diagnostique isolée. Cette configuration retire la seule tentative de construction du lot vide de l’alphacastor et refuse toute carte où l’espèce est présente, vivante ou sous forme de cadavre. Les sources produit et les assertions du test restent intactes dans cette exécution de diagnostic.

## Rendu et publications · profil diagnostique au schéma 430

La même isolation permet de repérer des postes de coût en Chrome WebGPU AMD RDNA-1 sur Yes et Les Forges. Le build normal échoue à la frontière signalée plus haut. Les chiffres ci-dessous viennent d’une fenêtre de 12 s par carte, avec profil V8 et timestamps GPU, et ne qualifient pas un débit de production.

| Colonie | Débit soumis | RAF p95 / p99 | CPU callback / soumission | GPU p50 / p95 | Full adoption / application |
|---|---:|---:|---:|---:|---:|
| Yes ×1 | 202,0 images/s | 9,1 / 22,0 ms | 4,25 / 3,14 ms | 2,71 / 3,19 ms | 12,4 / 10,6 ms |
| Les Forges ×6 | 111,6 images/s | 15,6 / 91,5 ms | 6,90 / 3,66 ms | 3,29 / 3,88 ms | 49,1 / 47,3 ms |

À ×1 sur Yes, `renderScene` représente 73,5 % du temps des callbacks. Three passe 41,1 % des échantillons V8 dans `_renderObjectDirect` en inclusif et 14,3 % dans la mise à jour des bindings. L’attribution séparée par lot sur 120 images mesure 14,5 ms pour les roches (`MeshStandardNodeMaterial`, 624 appels), 14,1 ms pour le lot de piles arrondies `1:1` (`MeshLambertNodeMaterial`, 156 appels) et 9,6 ms pour les cultures (`MeshLambertNodeMaterial`, 360 appels). Ces trois lots ne transfèrent aucun attribut géométrique dans cette fenêtre. Le lot des particules (`SpriteNodeMaterial`) transfère 3 932 160 octets en 120 appels, soit exactement sa capacité entière à chaque dessin échantillonné.

Sur Les Forges à ×6, le drain avant image représente 10,5 % des échantillons, dont 7,2 % d’adoption résidente. Sur les 843 ms attribuées à l’adoption, la préparation en prend 564, dont 253 dans `prepareChecked` et 147 dans le décodage des deux listes d’acteurs. L’application de World représente 7,4 %, et la mise à jour des piles 4,7 % du profil total, phases comprises. Dans l’application de World, le profil attribue 126 ms aux ressources et 67 ms aux piles. Le front reçu atteint 29,8 ticks/s dans cette fenêtre. Les roches restent en tête de l’attribution par lot.

La sonde de commandes observe des lots opaques déjà rejoués. Parmi ceux qui repassent par le chemin natif sur Yes, elle relève une page de ressources qui échantillonne `Natural part paint` sans déclaration pour cette texture dans le registre du matériau. Le test Source existant documente une seconde cause indépendante de refus sur cette famille, le lecteur spécialisé de métadonnées. Ces chemins restent à qualifier avec les reçus natifs et les pixels.

## Particules · transferts à la version du tampon

Le producteur des particules marque déjà chaque préfixe d’émetteurs modifié. Three r186 renvoyait malgré cela le tampon à chaque dessin parce que le lot utilisait `DynamicDrawUsage`. Le tampon instancié garde le même format, les mêmes tailles et les mêmes plages écrites. Le transfert s’appuie désormais sur la version validée par l’écrivain du lot.

Deux paires A/B alternées de 10 s à la vitesse testée sur chaque carte, en diagnostic Chrome dans les conditions d’isolation ci-dessus. Les listes entre crochets donnent les deux passages.

| Colonie | Kio de particules par soumission A → B | Soumissions/s A → B | RAF p95, ms A → B | Front physique, ticks/s A → B |
|---|---:|---|---|---|
| Yes ×1 | 25,758 [26,106 / 25,409] → 0,093 [0,095 / 0,090] | 220,1 [232,5 / 207,8] → 233,0 [263,9 / 202,1] | 7,0 / 7,8 → 5,9 / 8,2 | 6,03 / 5,99 → 6,00 / 6,00 |
| Les Forges ×6 | 21,491 [22,162 / 20,820] → 0,652 [0,640 / 0,663] | 105,0 [120,0 / 90,0] → 111,4 [119,2 / 103,6] | 13,6 / 22,1 → 14,0 / 16,2 | 31,23 / 26,25 → 30,63 / 26,26 |

Le gain reproductible concerne les transferts (−99,6 % sur Yes, −97,0 % sur Les Forges). La sonde relève zéro octet renvoyé sous une version déjà transférée dans les quatre passages B. Les FPS et le p95 évoluent en sens opposés selon la paire. Le budget de 5 ms ne passe dans aucun relevé Yes. Les dix cas Vitest des particules passent. Les douze comparaisons de rendu à tick et angle identiques donnent 17,28 millions de pixels égaux. Les six scripts Worker des deux builds sont identiques bit à bit. Le correctif conserve les données publiées et la cadence du code de rendu.

## Publications complètes · essai de réemploi de l’annuaire des acteurs

Le candidat conserve l’annuaire d’identités et l’ordre du dernier paquet accepté pour les paquets dont seules les colonnes changent. Les paquets vides partagent les lignes figées après contrôle de la borne `nextId`. Les modifications de membres et d’ordre empruntent le chemin intégral. Les 15 tests ciblés d’admission et de projection passent sur le candidat, dont le refus d’une borne incohérente sur un paquet vide.

Trois paires A/B alternées de 12 s par colonie, dans Chrome WebGPU avec le même isolement du catalogue. A inclut déjà le correctif des particules. Les valeurs sont des ms par Full, sauf le p95 par intervalle RAF.

| Colonie | Adoption A → B | Application graphique A → B | RAF p95 A → B |
|---|---|---|---|
| Yes ×1 | 11,22 / 11,90 / 11,70 → 11,71 / 11,27 / 11,73 | 9,88 / 10,37 / 10,92 → 10,47 / 10,13 / 10,54 | 7,5 / 7,8 / 8,5 → 7,3 / 7,4 / 8,2 |
| Les Forges ×6 | 45,88 / 47,31 / 44,21 → 48,61 / 51,88 / 46,48 | 44,75 / 45,74 / 47,52 → 47,89 / 50,66 / 45,60 | 16,7 / 13,4 / 14,9 → 16,2 / 17,4 / 13,6 |

Sur Les Forges, le candidat prend de 2,27 à 4,57 ms de plus par adoption et le front moyen passe de 29,50 à 28,37 macro-ticks/s. Sur Yes l’adoption est stable à 11,61 → 11,57 ms de moyenne, avec un écart par paire de −0,63 à +0,48 ms. Les 18 comparaisons d’images à tick et angle identiques sont exactes (25,92 millions de pixels). La hausse de coût sur Les Forges conduit à retirer le candidat.

Le rejeu strict sur les mêmes horizons compare 596 messages pour Yes (142 macro-ticks) et 785 pour Les Forges (152 macro-ticks). Les états d’acteurs adoptés concordent avec la reconstruction indépendante. Les flux ordonnés et les textes des deux sauvegardes sont identiques entre A et B. Le banc fixe `perf-actor-columns.ts` compare les mêmes 52 Fulls de Yes et 44 des Forges sur cinq paires. Pour le seul décodage des acteurs, la moyenne des médianes par passage donne 3,99 → 4,12 ms sur Yes (écarts appariés −0,44 à +0,91 ms) et 7,35 → 6,58 ms sur Les Forges (−2,49 à +0,31 ms). Le profil du client complet détermine le retrait. Le diff du prototype est conservé avec les traces.

Les trois passages A de cette série donnent les totaux de la branche retenue, dans le client diagnostique. Yes tient 6,00 macro-ticks/s à ×1, avec 215,9 à 229,7 soumissions/s, un RAF p95 de 7,5 à 8,5 ms et deux intervalles de plus de 50 ms par passage. Les Forges tiennent 29,13 à 30,12 macro-ticks/s à ×6, avec 103,1 à 114,0 soumissions/s, un RAF p95 de 13,4 à 16,7 ms et 26 à 30 intervalles de plus de 50 ms. Les prochains postes d’admission sont la vérification des ressources et le scellement des champs d’acteurs. Côté scène, l’application des ressources puis les piles dominent parmi les sous-systèmes attribués.

## Branche retenue · pause et trois vitesses

Dernier relevé sur le même build diagnostique A. Une fenêtre de 10 s après 5 s d’échauffement par vitesse. Le débit du front compte les macro-ticks reçus, phases comprises. Les cibles sont 6, 18 et 36 macro-ticks/s. Les valeurs d’adoption et d’application sont moyennées par publication complète traitée.

| Colonie | Vitesse | Soumissions/s | RAF/s | RAF p95 / p99, ms | Intervalles > 50 ms | CPU callback / rendu, ms | Front, macro-ticks/s | Adoption / application, ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Yes | Pause | 282,7 | 282,7 | 5,1 / 6,1 | 2 | 3,05 / 2,50 | 0 | — |
| Yes | ×1 | 199,4 | 200,1 | 8,7 / 24,8 | 10 | 4,33 / 3,18 | 6,03 | 15,18 / 12,68 |
| Yes | ×3 | 183,8 | 186,7 | 12,7 / 25,0 | 8 | 4,35 / 3,04 | 17,95 | 15,22 / 15,01 |
| Yes | ×6 | 150,4 | 152,9 | 20,0 / 34,9 | 5 | 5,44 / 3,46 | 34,05 | 14,86 / 14,63 |
| Les Forges | Pause | 324,6 | 324,6 | 4,4 / 5,3 | 1 | 2,53 / 2,04 | 0 | — |
| Les Forges | ×1 | 173,1 | 173,4 | 11,3 / 40,1 | 8 | 4,81 / 3,18 | 6,01 | 22,50 / 26,52 |
| Les Forges | ×3 | 126,2 | 126,7 | 15,5 / 61,2 | 22 | 6,18 / 3,58 | 17,63 | 32,73 / 42,29 |
| Les Forges | ×6 | 124,6 | 125,0 | 13,4 / 77,5 | 21 | 6,33 / 3,58 | 33,54 | 51,82 / 47,30 |

Ce dernier relevé montre la dispersion en charge sur Les Forges à ×6 (29 à 34 macro-ticks/s dans les passages de la branche retenue). Sur Yes, le front à ×3 atteint 17,95/18 sur cette fenêtre et le p95 à ×1 reste au-dessus de 5 ms. `summary-retained.json` conserve aussi le coût Worker reporté par les Fulls. Le banc simulation seule ci-dessous mesure le coût par macro-tick à charge fixe.

## Surcoût du schéma 430 sur Les Forges

Même sauvegarde publiée des Forges pour `453fb056` (421) et `bb8ad93a` (430), chargée et migrée par chaque version. Le banc esbuild `perf-save-bench.ts` tourne dans le scope fermé d’origine, 160 macro-ticks mesurés après 45 d’échauffement. Quatre paires A/B alternées, une mesure à la fois.

| Version | Temps moyen par macro-tick par passage (ms) | Moyenne (ms) | p95 frontière par passage (ms) |
|---|---|---:|---|
| 421 | 23,740 / 22,956 / 23,089 / 21,930 | 22,929 | 36,185 / 41,025 / 39,868 / 33,571 |
| 430 | 24,643 / 24,029 / 23,278 / 26,145 | 24,524 | 38,992 / 40,258 / 36,302 / 44,245 |

Le surcoût observé va de +0,189 à +4,215 ms dans les quatre premières paires, avec +0,988 ms de médiane et +1,595 ms en moyenne (+7,0 %). Deux paires dans l’ordre inverse, toujours présentées 421 → 430, donnent 24,088 → 25,327 et 30,351 → 36,108 ms. Les six paires donnent le même signe. L’ensemble atteint 24,359 → 26,588 ms (+9,2 %), avec +1,156 ms de médiane et une étendue de +0,189 à +5,757 ms. Le +17 % initial est plausible sur un passage isolé, mais ne constitue pas la valeur typique de cette comparaison. La comparaison interschémas mesure l’effet global des versions sur ce témoin.

Profil CPU du schéma 430, 240 macro-ticks après 60 d’échauffement sous échantillonnage V8. La frontière représente 89,6 % de la fenêtre sur Yes et 89,8 % sur Les Forges. La passe de faune représente 24,9 % et 16,4 % en temps inclusif, navigation comprise. Sur Yes le lien bureau–analyseur reconstruisait à chaque essai un ensemble opaque à partir de toutes les structures. `researchFacilityLinked` compte 1,42 % en propre, plus environ 1,2 point sous ses lectures de l’empreinte des structures. Ces postes n’expliquent pas à eux seuls l’écart interschémas des Forges.

Une série complémentaire compare cinq révisions avec le même banc et les mêmes durées. Le premier tour suit l’ordre croissant des révisions, le deuxième l’ordre inverse et le troisième permute les positions.

| Révision | Macro-tick Les Forges, ms par passage |
|---|---|
| 421 `453fb056` | 24,858 / 25,973 / 25,371 |
| 422 `3e658a50` | 24,161 / 24,327 / 24,227 |
| 425 `7ca48390` | 23,421 / 24,953 / 25,263 |
| 429 `20c4290b` | 26,747 / 27,436 / 25,301 |
| 430 `bb8ad93a` | 23,569 / 24,211 / 25,519 |

La série complémentaire donne 25,401 → 24,433 ms de moyenne entre 421 et 430 et change le signe de l’écart. Le ralentissement 421 → 430 est observé dans la session dédiée, mais son amplitude et sa persistance dépendent de la série. Le +17 % initial ne se confirme pas comme un coût stable. Le maximum de la série apparaît au palier 429 dans deux tours sur trois. Ces écarts portent sur les versions complètes du moteur.

Trois paires supplémentaires encadrent le changement des files de récolte entre `c8dd01cf` et `2fb9389e`. Les passages donnent 24,019 → 23,571, 24,754 → 25,947 et 26,151 → 24,173 ms. L’écart va de −1,978 à +1,193 ms. Cette alternance ne permet pas d’attribuer le maximum du palier 429 à ce changement.

## Frontière macro · liens de recherche indexés

Dans le propriétaire fermé du Worker, le calcul du lien lit l’index de structures existant sur les seules cellules du tracé. La portée utilise les empreintes déjà calculées. Les portes et le terrain restent lus en direct. Le lecteur public conserve le parcours exhaustif, également utilisé comme oracle de la voie indexée sous `VERIFY_TERRAIN_CACHES=1`. Sept tests de recherche avec l’oracle actif passent, dont les changements successifs d’état d’une porte et le remplacement de la liste de structures.

Quatre paires A/B alternées, mêmes sauvegardes 430, 240 macro-ticks après 60 d’échauffement. Le SHA-256 de l’état complet est unique par carte sur les huit passages.

| Colonie | A, ms par macro-tick | B, ms par macro-tick | Moyenne A → B | Étendue appariée B − A |
|---|---|---|---|---|
| Yes | 17,379 / 15,874 / 16,460 / 18,285 | 15,600 / 18,095 / 15,825 / 15,755 | 17,000 → 16,319 (−4,0 %) | −2,530 à +2,221 ms |
| Les Forges | 25,143 / 25,722 / 23,337 / 24,115 | 23,898 / 24,233 / 24,213 / 23,131 | 24,579 → 23,869 (−2,9 %) | −1,489 à +0,876 ms |

Trois paires sur quatre sont favorables sur chaque carte. La suppression du parcours complet dans le Worker est vérifiée indépendamment de la dispersion des chronos. Cette comparaison porte sur la simulation seule à schéma constant. Elle ne permet pas de soustraire l’écart mesuré entre 421 et 430 et d’en attribuer la cause au lien de recherche.

Le rejeu virtuel strict du Worker confirme l’identité des 549 messages de Yes et des 739 des Forges dans leur ordre d’émission. Le lecteur résident adopte respectivement 49 Fulls et 488 phases après 135 macro-ticks, puis 41 Fulls et 518 phases après 140 macro-ticks. Les deux textes de sauvegarde sont identiques octet pour octet entre A et B. Le typage et le build Pages passent. Les données de cette reprise sont sous `tmp/perf-20261202/schema430/`.

## Premier lot · schéma 421

Référence `8e768cd6`, branche `codex-perf1`. Yes provient de la sauvegarde Steam lue en place avec `scripts/import-rws.ts --ticks 0 --no-planet`. La carte importée est validée et son aller-retour de sauvegarde est exact. Elle contient 13 colons, 150 animaux, 2 184 structures et 2 264 piles. Les Forges est le témoin de stress versionné `public/test-saves/v432/les-forges-crash-test.json`.

Le banc de publication du 25 novembre charge les sauvegardes par le parcours normal du client. Le routeur local Playwright sert les distributions gelées et les ressources du projet. Chrome 158.0.8127.89 utilise le backend WebGPU Three et l’adaptateur AMD RDNA-1, en 1 440 × 1 000, DPR 1, avec les réglages graphiques initiaux, le son et la musique désactivés. Le compositeur est configuré pour mesurer les soumissions au-delà de la fréquence de l’écran. Chaque fenêtre suit 5 s d’échauffement. Les ticks/s correspondent au front physique reçu, phases comprises, en macro-ticks de 10 ticks Core. Les données brutes et les adaptations locales des sondes sont sous `tmp/perf-20261202/`.

## Premier relevé de Yes

Relevé initial de 20 s par vitesse. Le témoin GPU trivial permet environ 4 550 RAF/s dans ce mode, tandis que l’onglet sans soumission est à 58 RAF/s. Les valeurs dans la partie mesurent donc les RAF et les soumissions du client, indépendamment de la fréquence de rafraîchissement physique. Le routage initial a omis le favicon. La route a été ajoutée aux passages suivants.

| Vitesse | Soumissions/s | RAF/s | RAF p95 / p99, ms | Intervalles > 50 ms | Front physique, ticks/s |
|---|---:|---:|---:|---:|---:|
| Pause | 342,5 | 342,5 | 4,5 / 5,0 | 2 | 0 |
| ×1 | 180,7 | 181,4 | 10,9 / 22,7 | 4 | 6,0 |
| ×3 | 158,1 | 159,8 | 13,5 / 34,4 | 11 | 17,8 |
| ×6 | 148,1 | 153,4 | 17,6 / 34,6 | 10 | 34,9 |

À ×1, `renderScene` cumule 645 ms/s, soit 76 % du CPU mesuré dans les callbacks RAF. Le drain des admissions coûte 50 ms/s dont 37 ms/s dans le lecteur résident. L’application graphique coûte 31 ms/s et le HUD 16 ms/s. Le drain, l’adoption et l’application partagent des appels imbriqués. Ils sont détaillés séparément pour garder les périmètres lisibles.

## Profil CPU et GPU de Yes

Fenêtres diagnostiques distinctes, de 10 s. Le relevé à ×1 donne 219,6 RAF/s contre 181,4 dans le premier relevé et son p95 dépasse 5 ms dans les deux cas. Cette dispersion interdit de qualifier les 200 FPS stables avec un seul passage.

| Vitesse | CPU callback, ms/RAF | CPU rendu, ms/soumission | GPU somme p50 / p95, ms | Plus longue passe GPU p50, ms | Passes GPU par image p50 | `stepMs` p50 / p95, ms |
|---|---:|---:|---:|---:|---:|---:|
| Pause | 2,44 | 2,03 | 1,36 / 2,64 | 1,14 | 5 | — |
| ×1 | 3,91 | 2,92 | 2,33 / 3,19 | 1,90 | 7 | 5 / 175 |
| ×3 | 4,12 | 2,89 | 2,80 / 3,22 | 2,31 | 7 | 48,5 / 308,3 |
| ×6 | 5,89 | 3,64 | 2,82 / 3,23 | 2,32 | 7 | 21,4 / 105,9 |

À ×1, `_renderObjectDirect` pèse 41,5 % des échantillons V8 en temps inclusif, dont 13,1 % dans la mise à jour des bindings. Les écritures `writeBuffer` pèsent 3,85 % en propre, dont 1,89 point sous la mise à jour des attributs de géométrie. La projection native de la scène pèse 2,0 % et les matrices du monde 1,7 % en propre. À ×6 dans la passe diagnostique, l’adoption et l’application grimpent à 99 et 91 ms/s, et le rendu représente encore 61 % du CPU des callbacks.

## Profil des Forges

Fenêtres diagnostiques de 10 s avec profil CPU et échantillonnage des passes GPU. Les temps GPU sont la somme des timestamps de rendu de l’image échantillonnée. Les médianes de la plus longue passe représentent de 83 à 86 % de la médiane de cette somme. Les mesures de cadence de cette passe incluent le coût des sondes.

| Vitesse | Soumissions/s | CPU callback, ms/RAF | GPU somme p50 / p95, ms | Plus longue passe GPU p50, ms | RAF p95 / p99, ms | > 50 ms | Front physique, ticks/s |
|---|---:|---:|---:|---:|---:|---:|---:|
| Pause | 286,0 | 2,83 | 1,69 / 3,13 | 1,46 | 5,8 / 6,6 | 2 | 0 |
| ×1 | 163,7 | 5,05 | 3,09 / 3,89 | 2,56 | 13,4 / 41,7 | 10 | 6,08 |
| ×3 | 95,1 | 7,52 | 3,29 / 3,95 | 2,77 | 32,6 / 111,3 | 33 | 18,15 |
| ×6 | 107,7 | 7,22 | 3,30 / 3,87 | 2,78 | 17,0 / 88,6 | 29 | 28,59 |

À ×1, `renderScene` occupe 65 % du temps des callbacks. Dans le profil V8, `_renderObjectDirect` pèse 32,5 % en temps inclusif, dont 10,4 % pour la mise à jour des bindings. Les écritures GPU `writeBuffer` représentent 3,3 % en propre, `updateMatrixWorld` 2,5 % et `_projectObject` 2,1 %. À ×6, le rendu reste à 53 % du CPU des callbacks. Sur une seconde, le drain coûte 103 ms dont 73 ms d’adoption, l’application graphique coûte 91 ms, le HUD 68 ms et la présentation des phases 57 ms. Le `stepMs` émis avec les publications estime le coût d’un macro-tick à partir de la salve Core en cours. Les médianes des salves échantillonnées sont 6 / 116 / 36,4 ms à ×1 / ×3 / ×6 (29 / 21 / 17 échantillons), avec une forte dispersion. Ce relevé est pondéré par les publications observées.

## Coût des publications complètes sur le fil principal

Fenêtres diagnostiques. Le temps de message comprend sa désérialisation. Pendant les deux fenêtres de pause, aucune publication complète n’a été observée après échauffement.

| Colonie | Vitesse | Publications/s | Message, ms | Adoption, ms | Application graphique, ms |
|---|---:|---:|---:|---:|---:|
| Yes | ×1 | 3,66 | 1,40 | 11,51 | 10,44 |
| Yes | ×3 | 3,36 | 1,57 | 15,94 | 16,49 |
| Yes | ×6 | 5,68 | 1,96 | 17,51 | 16,64 |
| Les Forges | ×1 | 2,88 | 1,14 | 19,52 | 27,91 |
| Les Forges | ×3 | 2,09 | 2,68 | 41,79 | 45,54 |
| Les Forges | ×6 | 1,66 | 2,48 | 43,99 | 54,56 |

## Attribution des transferts avant modification

Sur deux fenêtres séparées de 8 s à ×1, les flux intercalés des animaux représentent 196,7 des 244,1 Mo d’attributs transférés sur Yes (81 %) et 313,7 des 336,9 Mo sur Les Forges (93 %). Chaque correction d’une pose marque toute la capacité du tampon de l’espèce. Sur Yes le cerf, le lièvre et le mouflon cumulent 122,9 Mo à eux seuls. Les particules d’action représentent 45,1 Mo sur Yes, dont 45,0 Mo soumis plusieurs fois sous une même version. La première intervention vise les flux des animaux, premier poste dans les deux colonies. Le volume de transferts et sa part sont propres aux attributs géométriques de la sonde.

## Prototype écarté · plages de lignes modifiées

Trois paires A/B de 10 s à chaque vitesse. Les plages fusionnaient les écritures successives avant la soumission. Elles économisent de 86 à 88 % des octets de pose par image sur les deux cartes. Le trafic baisse dans chaque paire, le gain de cadence varie. Les tableaux donnent les médianes et les étendues des soumissions par seconde.

| Colonie | Vitesse | Soumissions/s A → B | Kio de pose/image A → B | Front physique, ticks/s A → B |
|---|---:|---:|---:|---:|
| Yes | ×1 | 220,5 [185,5–255,2] → 232,2 [222,2–236,0] | 127,4 → 17,2 | 6,03 → 6,01 |
| Yes | ×3 | 185,6 [181,3–186,4] → 197,6 [185,3–198,6] | 121,8 → 17,1 | 17,96 → 18,05 |
| Yes | ×6 | 156,4 [155,0–173,7] → 151,9 [140,5–157,9] | 104,1 → 14,1 | 34,94 → 34,48 |
| Les Forges | ×1 | 162,2 [158,5–195,7] → 175,9 [173,2–203,5] | 226,9 → 28,9 | 6,01 → 5,99 |
| Les Forges | ×3 | 142,0 [132,2–156,1] → 114,0 [100,8–141,2] | 220,6 → 28,7 | 18,01 → 18,02 |
| Les Forges | ×6 | 125,8 [119,2–133,7] → 117,3 [113,7–136,5] | 193,8 → 23,8 | 32,98 → 31,35 |

Les Forges à ×3 ont des soumissions/s et un p95 moins bons dans deux paires sur trois. À ×6 le débit reçu baisse dans chaque paire. Cette variante a été retirée. Les traces et le diff isolé de l’essai restent sous `tmp/perf-20261202/`.

## Réserves de pose dimensionnées par espèce

Les espèces historiques démarraient avec la capacité maximale de la faune de toute la carte dans chaque lot. Elles partent désormais de 16 places, comme les autres espèces. Le chemin de croissance existant dimensionne ensuite chaque lot à la puissance de deux qui couvre son effectif. Les géométries, les attributs nommés, les matériaux et les ombres gardent le même mode de rendu. Le nombre d’instances dessinées reste l’effectif adopté. Réduire la capacité initiale borne les transferts existants sans calcul supplémentaire par image ni changement de cadence.

Au chargement natif, les 168 flux directs de corps réservent 1 045 440 → 380 160 octets sur Yes (−63,6 %) et 1 045 440 → 424 512 sur Les Forges (−59,4 %). Pour les lots visibles, 154 176 → 59 136 et 242 880 → 67 584 octets. Les deux paires donnent les mêmes comptes. La comptabilité porte sur les tableaux d’instances de pose et exclut le reste de la mémoire GPU. Le test ciblé passe réellement de 16 à 32 places, compare chaque pose du lot agrandi et vérifie la descente de 17 à deux instances. Le groupe de quatre fichiers Vitest passe 20 tests sur 20 avec un worker.

Deux paires A/C dans l’ordre A/C/A/C avec les deux cartes, 10 s mesurées à chaque vitesse. Les FPS correspondent aux soumissions. Les percentiles RAF et le nombre d’intervalles > 50 ms sont les médianes par fenêtre, avec les étendues détaillées dans `summary-compact-2.json`.

| Colonie | Vitesse | Soumissions/s A → C | RAF p95 / p99, ms A → C | > 50 ms A → C | Front physique, ticks/s A → C | Kio de pose/image A → C |
|---|---:|---:|---:|---:|---:|---:|
| Yes | Pause | 357,7 [306,8–408,6] → 326,7 [323,6–329,8] | 3,9 / 5,0 → 4,5 / 5,3 | 1,5 → 1 | 0 → 0 | 0 → 0 |
| Yes | ×1 | 238,1 [214,2–262,0] → 207,2 [201,4–213,0] | 7,5 / 19,9 → 8,7 / 22,0 | 2,5 → 3 | 6,02 → 6,02 | 126,5 → 53,3 |
| Yes | ×3 | 186,9 [172,2–201,7] → 170,3 [164,3–176,3] | 12,3 / 24,8 → 15,8 / 30,1 | 6 → 6,5 | 18,00 → 17,95 | 122,6 → 52,0 |
| Yes | ×6 | 153,2 [149,9–156,6] → 145,5 [143,0–148,0] | 19,0 / 36,5 → 21,2 / 38,1 | 7,5 → 9 | 33,84 → 34,73 | 99,2 → 44,8 |
| Les Forges | Pause | 295,8 [288,3–303,4] → 289,0 [287,8–290,2] | 4,5 / 5,6 → 4,3 / 5,9 | 2 → 2 | 0 → 0 | 0 → 0 |
| Les Forges | ×1 | 168,3 [164,9–171,7] → 156,9 [156,0–157,7] | 11,9 / 39,1 → 12,3 / 41,6 | 6 → 7 | 5,99 → 6,01 | 227,3 → 61,9 |
| Les Forges | ×3 | 114,5 [111,1–117,9] → 108,4 [103,9–112,8] | 16,1 / 79,8 → 22,4 / 80,0 | 24,5 → 27 | 17,70 → 17,35 | 221,8 → 61,9 |
| Les Forges | ×6 | 111,7 [109,9–113,4] → 115,9 [115,0–116,9] | 16,6 / 74,0 → 14,6 / 76,0 | 27 → 22 | 29,72 → 30,90 | 192,4 → 52,9 |

Les réductions d’octets se répètent. À ×1 elles atteignent 57,9 % sur Yes et 72,8 % sur Les Forges. Les deux paires sont défavorables en soumissions à ×1 sur les deux cartes, dans une session où la pause de Yes varie de plus de 100 soumissions/s côté témoin. Les deux paires sont favorables en soumissions et p95 sur Les Forges à ×6. Le p99 des Forges à cette vitesse augmente, et le débit des deux variantes se recoupe. Une confirmation à ordre inversé isole le cas ×1 et contrôle les pixels natifs.

La confirmation C/A de 15 s à ×1 donne 214,5 → 271,2 soumissions/s sur Yes et 158,9 → 164,6 sur Les Forges (toujours présentées A → C). Le p95 passe de 8,2 à 6,2 ms sur Yes et de 13,5 à 13,1 ms sur Les Forges. Les transferts passent de 119,0 à 53,0 et de 226,5 à 61,6 Kio/image. Les FPS à ×1 varient selon le passage. Le dimensionnement est retenu pour la baisse reproductible des réserves et des transferts sur les deux cartes, avec les preuves d’identité ci-dessous.

**Bilan de cadence.** Sur Yes, C soumet en moyenne 201–271 images/s à ×1 et le p95 va de 6,2 à 9,7 ms. Le budget de 5 ms pour 200 FPS stables reste hors d’atteinte. Le front de Yes atteint 17,85–18,05 ticks/s à ×3 et 34,72–34,73 sur 36 à ×6. Les Forges atteint 16,63–18,06 ticks/s à ×3 et 29,25–32,55 à ×6, soit 81 à 90 % du débit demandé à cette dernière vitesse. Ces intervalles décrivent les passages mesurés dans le client, en caméra fixe sur les deux sauvegardes, avec le mode de compositeur indiqué plus haut.

## Identité de l’état et des messages

Les six scripts Worker des distributions A et C sont identiques octet pour octet. Le banc de rejeu mixte `publication-replay-record.ts` exécute deux fois le même Worker et le même lecteur d’admission, avec les vérifications exhaustives de terrain, des piles, des porteurs humains, de la flore et de l’adoption activées. `publication-replay-compare.mjs` confirme chaque message canonique dans l’ordre et le SHA-256 du texte intégral de sauvegarde.

| Colonie | Macro-ticks confirmés | Messages | Fulls / phases adoptés | SHA-256 de la sauvegarde finale |
|---|---:|---:|---:|---|
| Yes | 135 | 549 | 48 / 489 | `12d8aa03eaab51feecae13de635f5863799003c01ffae0ac5ef7b4ba095ca04e` |
| Les Forges | 140 | 730 | 41 / 518 | `d1b4b06447a355b9ba8886a7ec302338d7169d2f10adea3a954d4c4ace250347` |

Le banc de simulation CPU empaqueté (`perf-save-bench.ts`, propriétaire fermé, 40 + 120 macro-ticks) mesure 16,24 ms par macro-tick sur Yes et 24,87 ms sur Les Forges. Les frontières macro cumulent respectivement 88,3 % et 89,9 % du temps de calcul. Leur p95 vaut 26,1 et 38,6 ms. Ces mesures isolent la simulation de l’encodage, du transport et du rendu. Le budget total à ×6 est de 27,8 ms par macro-tick. Sur Les Forges, il reste environ 2,9 ms en moyenne après la simulation isolée pour servir les autres tâches du Worker.

L’oracle natif du 26 novembre, repris dans la confirmation, compare trois angles à tick et caméra identiques et répète deux fois chaque dessin. Les SHA-256 portent sur tous les octets RGBA du rendu monde. Les six comparaisons correspondent, soit 8 640 000 pixels entre A et C. Les huit passages A/C et les quatre passages de confirmation ont terminé sans erreur JavaScript. Le build Pages avec typage passe. Les données détaillées sont dans `summary-ab-3.json`, `summary-compact-2.json`, `confirm-summary.json`, les profils `*-a-profile.json` et les rejeux `replay-*-compare.log` sous `tmp/perf-20261202/`. Les sorties de profilage conservent les identifiants des passes GPU Three et les mesures brutes de chaque callback RAF.

## Coûts prioritaires pour la suite

- La préparation et la soumission des objets par Three dominent encore la boucle CPU du rendu. À ×1, la mise à jour des bindings représente 13,1 % des échantillons V8 sur Yes et 10,4 % sur Les Forges. Les passes les plus longues prennent à elles seules 1,9 et 2,6 ms en médiane sur GPU.
- Sur Les Forges à ×6, chaque publication complète observée coûte environ 44 ms d’adoption résidente et 55 ms d’application graphique. Sur le même témoin, la frontière macro de la simulation approche à elle seule le budget ×6 et dépasse 38 ms au p95.
- Les particules d’action sur Yes réexpédient 45,0 Mo d’attributs inchangés sur la fenêtre diagnostique de 8 s. Leur version existe déjà et permet d’isoler ce poste lors d’une prochaine mesure.
