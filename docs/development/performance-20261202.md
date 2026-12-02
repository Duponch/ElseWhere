# Performance du client et de la simulation — 2 décembre 2026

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
