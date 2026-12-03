# Étude du tic par tic — 2 décembre 2026

Un tic Core est un pas de l’horloge du jeu, à raison de 60 par seconde à vitesse normale. Elsewhere regroupe dix de ces pas pour certaines décisions dans un « tic local ». Une publication est le message qui apporte à l’affichage un état déjà calculé.

**Décision de Saf, 3 décembre 2026 : chantiers abandonnés.** Pas de conversion au tic par tic, pas de portage WebAssembly, pas de fusion de la simulation avec l’affichage. Elsewhere garde le tic local de dix tics Core, TypeScript et la simulation sur un fil séparé. Raisons : quelques tics de décalage produisent le même genre d’écart que deux parties de RimWorld entre elles ; WebAssembly ne gagnerait que 4 à 7 % sur le plus gros calcul ; réunir simulation et affichage supprimerait les copies mais dégraderait la fluidité. On renonce aux mêmes tirages à graine égale pendant la partie ; la génération de la planète et des colons de départ n’est pas concernée. La fidélité continue règle par règle, et les performances visent les publications et le rendu. Le prototype reste archivé sur `codex-tick-study`, sans fusion. Ne pas rouvrir ces chantiers sans nouvelle demande de Saf.

**Recommandation pour décision.** Garder TypeScript et, si la conversion est retenue, avancer famille par famille vers le calendrier exact de RimWorld 1.6. Juger chaque tranche sur les décisions et tirages à tic égal, puis sur le débit avec affichage. Compter **8 à 12 lots**, hors retards de fidélité déjà connus. Le prototype est isolé sur `codex-tick-study`.

## Pourquoi Elsewhere peut déjà jouer à 60 tics Core/s

L’ancien regroupement limitait le coût de la grande passe de simulation. Depuis le schéma 297, l’horloge et la physique avancent déjà par tic Core. `engine.ts` exécute neuf pas intérieurs et un dixième qui contient la transaction locale. `core-movement-297.ts` poursuit les routes humaines et animales déjà engagées, traite leurs arrivées et les effets physiques associés. Les projectiles, le combat physique, les délais de choc, certains contacts, la promenade humaine, les réacteurs et le travail des cadres de murs en bois ont aussi des échéances Core. Une phase d’affichage indique un front confirmé.

La passe locale choisit encore beaucoup de routes, besoins, travaux et décisions de faune. Elle traite notamment le minage, une grande partie des travaux et soins, l’économie, la température et l’environnement. Certains traitements ont leurs propres échéances dans cette passe, comme les pompes à 25 tics locaux, la coupe d’enclos à 250 et la réconciliation des pannes à 20. Une décision ou une action de travail qui devient éligible entre deux frontières peut attendre jusqu’à neuf tics Core avant le prochain examen. Un quota de recherche ou un délai de décision peut prolonger cette attente. Les fractions de travail préservent la quantité payée, tandis que le moment du paiement et de la fin peut changer.

## Ce que fait réellement RimWorld 1.6

La DLL installée est **Core 1.6.4871 rev590**, SHA-256 `5cf1b5be399d5b1c9c56ca72c9d35b4ecf307feacf5859d04ac5a1aa5926356a`. Lecture ciblée de `TickManager`, `TickList`, `Thing`, `GenTicks`, `Pawn`, des trackers et de pilotes de travaux. Ludeon confirme que la 1.6 cible notamment les performances des grandes colonies. [Annonce officielle de la 1.6](https://ludeon.com/blog/2025/06/announcing-odyssey-and-update-1-6/)

- À chaque tic, `TickManager` avance l’horloge, puis les listes et propriétaires concernés. `Pawn.Tick` traite notamment le déplacement et les étapes immédiates du travail. Le pilote de travail fait avancer le compte à rebours et peut terminer une étape à ce tic. Le minage et la finition d’un cadre exécutent leur action de travail lors d’un rappel qui reçoit le nombre de tics écoulés.
- Un objet à cadence normale conserve son pas par tic. Son traitement supplémentaire est réparti en fonction d’un décalage d’identité, du zoom et de la visibilité. Le rappel des animaux est réglé à 15 tics, comme celui des objets hors vue. Les besoins ont une échéance de 150 tics par personnage. La santé mêle une passe par tic et des échéances de 60 et 600 pour certains effets. L’état mental vérifie entre autres des échéances de 100 et 120. Le contrôle périodique des ordres et de leurs interruptions utilise aussi les intervalles.
- Les listes rares et longues répartissent leurs objets sur 250 et 2 000 tics. Les plantes peuvent déclencher leur traitement long à leur échéance propre. L’identité répartit le travail, ce qui évite de réveiller tout le vivant au même tic. Les rythmes 60, 180 et 360 sont des cibles ordinaires. La version installée accélère certains états calmes et borne le rattrapage par image, notamment à environ 45 ms de simulation.

## Mesures

Carte de 250 × 250 dans les deux cas, 13 colons sur Yes et 80 aux Forges. Banc actuel empaqueté, profil de 800 tics locaux après 70 de chauffe. Les catégories se recouvrent, par exemple la recherche de chemin sous une décision de faune. Les valeurs sont des millisecondes par tic **local**.

| Poste | Yes | Les Forges |
|---|---:|---:|
| Temps total moyen | 20,66 | 28,44 |
| Passe locale, part du temps mesuré | 90,0 % | 90,7 % |
| Faune / planification | 4,38 / 3,83 | 4,15 / 3,52 |
| Recherche de chemin | 1,52 | 4,04 |
| Température et flore / besoins / santé | 0,50 / 0,78 / 0,63 | 0,94 / 1,21 / 0,49 |
| Mouvement / combat / travail / logistique | 1,10 / 0,86 / 0,05 / 0,38 | 1,89 / 0,43 / 0,82 / 1,40 |

Relancer la passe locale à chaque tic coûterait, en extrapolant sa part actuelle, environ **19 ms par tic sur Yes et 26 ms aux Forges**. Le budget disponible est de 16,67 ms à ×1, 5,56 ms à ×3 et 2,78 ms à ×6. Le calcul actuel des Forges représente déjà environ une seconde de CPU par seconde à ×6 sur le banc long. Une nouvelle cadence exige donc de répartir ou de retirer du travail là où les règles le permettent.

**Prototype dans un Dedicated Worker Chrome.** Il exécute le déplacement réel des humains et des animaux, conserve la finition Core du mur en bois et répartit au tic le travail effectivement payé des semis, récoltes et coupes. Le moteur effectue de vraies fins de tâche entre deux frontières. Les lecteurs d’essai pour les besoins, la santé, l’état mental et les plantes sont cadencés à partir des intervalles décrits ci-dessus. Ils s’ajoutent à la passe actuelle, qui possède encore l’état de ces familles. Le prototype mesure une tranche de calcul et n’établit pas la parité des règles. Trois paires de cinq secondes par rythme, alternées dans la même instance Chrome, sans affichage ni publication de jeu.

| Carte et cible Core/s | Référence → prototype, médianes Core/s | Plage du prototype | CPU prototype, ms/Core |
|---|---:|---:|---:|
| Yes, 60 / 180 / 360 | 59,8 → 59,8 / 179,8 → 179,6 / 358,9 → 359,8 | 59,77–59,78 / 179,58–179,67 / 358,86–359,79 | 1,80 / 1,43 / 1,23 |
| Les Forges, 60 / 180 / 360 | 59,8 → 59,8 / 179,7 → 179,7 / 357,4 → 357,7 | 59,74–59,77 / 179,62–179,72 / 357,41–359,58 | 1,95 / 1,92 / 2,13 |

À ×6 aux Forges, l’écart apparié est de **−0,45 à +5,30 tics/s** et de **+0,07 à +0,51 ms/Core**. Le prototype effectue environ 9 100 paiements et 31 fins de tâche par fenêtre de cinq secondes aux Forges, contre environ 390 paiements et deux fins sur Yes. Les moyennes masquent des pointes au dixième tic. Ces fenêtres courtes établissent que cette tranche tourne près du rythme demandé. Elles ne chiffrent pas le coût de la conversion des autres propriétaires.

**Publications.** L’échéance en temps réel du paquet de mouvement est déjà indépendante de l’horloge du jeu. Dans un banc Node de 20 s par carte avec le Worker de présentation actuel et clonage des messages, Yes à ×1 émet 23,7 phases/s et 2,1 complètes/s, pour environ 15 ms/s de clonage au total. Les Forges à ×6 émettent 18,5 phases/s et 0,9 complète/s, pour environ 14 ms/s de clonage. Ce banc atteint 19,2 tics locaux/s aux Forges. Dans la trace Chrome de 36 s de perf12, une complète/s aux Forges coûte 59 ms d’adoption et 64 ms d’application par message, soit environ 123 ms/s sur le fil d’affichage. Garder la cadence de publication évite de multiplier ce coût par dix. Modifier le contenu des phases demande sa propre mesure. [Qualification perf12](performance-20261202.md)

**JavaScript et Rust/WASM.** Même calcul numérique de progression des travaux, résultats strictement égaux sur les entrées capturées. Neuf alternances sous Node/V8, avec écriture et lecture des colonnes WASM incluses. Temps par groupe en nanosecondes, médiane et plage de la dernière série.

| Groupe | JS, objets résidents | JS, conversion en colonnes | Rust/WASM, conversion comprise |
|---|---:|---:|---:|
| Yes, 1 tâche | 10 (10–11) | 14 (13–15) | 16 (16–17) |
| Les Forges, 8 tâches | 32 (32–37) | 61 (60–64) | 59 (57–67) |
| Les Forges, 512 tâches agrégées pour le banc | 1 740 (1 594–2 619) | 3 607 (3 072–7 240) | 2 867 (2 636–4 032) |

À la largeur réellement observée aux Forges, toute cette opération représente moins de **0,01 %** du temps de simulation par tic, même si on la compte à chaque tic. La collecte mémoire représente environ **1,4 %** du temps CPU profilé sur Yes et **2,6 %** aux Forges. Le profil de la passe locale et la mesure des publications chiffrent des coûts d’architecture distincts. La part qui disparaîtrait avec un autre langage sur l’ensemble de la simulation reste inconnue. Ce noyau ne justifie pas une réécriture WASM. Les gros calculs à données résidentes pourraient faire l’objet d’un essai séparé si un profil futur les désigne.

### Complément perf14 — recherche pondérée en Rust/WASM

Le banc capture les vraies recherches de `WeightedSearch` et leurs reprises pendant 100 tics locaux. Il échantillonne par taille initiale et rejoue 54 recherches sur Yes et 62 aux Forges. Les parents, les coûts en double et les cases résolues correspondent octet pour octet après chacun des 387 appels rejoués. Les objectifs groupés ou calculés par prédicat sont hors du port. Aucun appel de ces types n’a été observé dans les deux fenêtres. Huit répétitions alternées des quatre méthodes sous Node/V8. Voici les grosses recherches, qui représentent 80 % du CPU observé dans ce solveur sur Yes et 77 % aux Forges.

| Millisecondes par recherche et ses reprises, médiane (min–max) | Yes | Les Forges |
|---|---:|---:|
| Solveur JS existant, sur les entrées capturées | 8,54 (7,41–9,77) | 4,01 (3,62–5,24) |
| JS sur colonnes denses déjà résidentes | 5,10 (4,45–5,24) | 2,25 (1,84–3,96) |
| Rust/WASM sur les mêmes colonnes déjà résidentes | 2,76 (2,39–2,90) | 1,27 (1,13–1,29) |
| Rust/WASM avec copie des entrées et sorties | 10,59 (9,70–11,61) | 1,67 (1,52–2,83) |
| Construction des colonnes depuis les lecteurs vivants, moyenne à ajouter | 12,61 | 15,92 |

Au total, le remplacement direct coûte environ **23,2 ms sur Yes et 17,6 ms aux Forges** pour ce groupe de recherches. Les copies aux reprises pèsent surtout sur Yes. Préparer les colonnes pèse sur les deux cartes. Une fois les colonnes déjà résidentes, le port gagne encore contre le JS dense dans les huit paires. L’écart va de −2,71 à −1,69 ms sur Yes et de −2,69 à −0,71 ms aux Forges. Le passage au même format dense améliore aussi le JS.

Si l’on pondère les tailles par le CPU capturé, puis applique la différence entre les deux implémentations denses à tout le poste « chemins » du profil, le gain imputable au choix du moteur d’exécution et à son port serait d’environ **4,0 % du tic local sur Yes et 7,4 % aux Forges**, dans le scénario favorable où les données et les résultats restent résidents. Ce calcul est une extrapolation, qui inclut les différences d’implémentation du port. Même un solveur gratuit ne pourrait retirer que 7,4 % et 14,2 % des deux profils. Les mesures placent la résidence des données avant un éventuel portage de la simulation. Outils isolés sur `codex-tick-study` et données dans `tmp/perf-20261202/perf14/path-*-matched.json`.

## Effort et options

| Option | Coût et résultat attendu |
|---|---|
| Remplacer toute la cadence en une livraison | 8 à 12 lots de taille équivalente, intégration risquée. Une conversion complète avec les intervalles natifs peut viser la fidélité. Exécuter tous les systèmes chaque tic dépasserait le budget et reproduirait mal la 1.6. |
| Convertir par familles | Même ordre de grandeur pour la parité temporelle, avec des résultats qualifiables à chaque tranche. Le prototype mesure le coût d’une petite tranche. La fidélité converge à mesure que le calendrier et les décisions restants sont repris. |
| Garder le regroupement actuel | Coût immédiat faible. Les scènes en jeu restent compatibles avec les sauvegardes courantes. Les écarts de date et d’ordre persistent, donc l’égalité des tirages à graine égale reste hors de portée. |

Les premiers lots établiraient la référence instrumentée de RimWorld, puis les propriétaires des tâches dans `engine.ts`, `core-movement-297.ts`, `work-planner.ts` et `wildlife.ts`. Suivraient les besoins et la santé, la flore et l’environnement, puis les horloges de campagne et les cartes multiples. `simulation-runtime.ts` et les lecteurs résidents garderaient leur rythme de publication indépendant. Il faudrait journaliser les tirages par tic, propriétaire, source et rang, puis comparer leurs valeurs et les effets avant d’élargir le lot. Un seul choix déplacé peut changer toute la suite des tirages.

Il faut un schéma prospectif pour les étapes actives et leurs échéances, avec migration à partir de `10 × tick + phase`, conservation des dates déjà en Core et conversion explicite des durées locales. Les champs absents des anciennes sauvegardes doivent avoir une règle de reprise documentée. Vérifier la validation intermédiaire des migrations, les rechargements au milieu d’une tâche, les commandes, les cartes multiples et l’audio. Rejouer Yes, Test et GeneratedSave selon leurs contrats d’import, plus Les Forges et Les Éclaircies comme charges locales. Faire évoluer `publication-replay-record.ts` et son comparateur pour suivre les traces de décisions et de tirages à tic égal. Conserver les anciens oracles pour les chemins inchangés et comparer les chemins convertis à une trace Core indépendante.

La comparaison avec le débit et la latence de **RimWorld 1.6 en jeu**, sur une charge et une vue équivalentes, reste à mesurer. Atteindre 360 tics/s pendant cinq secondes dans un Worker sans affichage est un jalon de faisabilité. La cible de Saf demande aussi les mêmes décisions et une mesure prolongée du jeu complet.
