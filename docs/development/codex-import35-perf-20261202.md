# Coût du lot import 35 sur Yes

La référence avant le lot est `453fb056` (schéma 421), la version qualifiée avant les corrections est `c1388f01` (schéma 430). Les mesures ci-dessous utilisent les bancs du dépôt empaquetés avec esbuild pour Node, sans `--keep-names`. Une seule mesure ou suite de tests s’exécute à la fois dans ce worktree. L’autre lot Codex continue dans `codex-tests`.

## Attribution par commit

Le banc `scripts/perf-save-bench.ts` exécute `advanceWorldCore297` avec son propriétaire de lecture fermé, comme dans le Worker. Un macro-tick comprend dix ticks Core. Pour chaque comparaison, les quatre processus alternent prédécesseur, commit, prédécesseur, commit. Chaque processus mesure 160 macro-ticks après 45 d’échauffement. Le tableau donne les deux mesures brutes de chaque côté et la moyenne des deux différences appariées avec leur minimum et leur maximum. Le décodage et la conversion sont chronométrés séparément lors de la préparation de chaque checkpoint.

Les révisions marquées d’un astérisque utilisent de part et d’autre le checkpoint 425 de `fcf6a189`, validé puis migré par son parcours ordinaire. Les trois révisions `55f92e1b`, `49c92d88` et `932e2ae5` refusent le Yes fraîchement importé par leur contrôle d’âge des histoires. Le correctif `99fe0e2a` rétablit l’admission. Les lignes « identiques » correspondent à un banc empaqueté et à une sauvegarde octet pour octet identiques.

| Commit | Avant (ms/tick) | Après (ms/tick) | Écart apparié moyen [min … max] | Import (s, une mesure) |
|---|---:|---:|---:|---:|
| `453fb056` | — | — | — | 12,97 |
| `73a6ca0d` | Identiques | Identiques | 0 | 12,43 |
| `97b9bc43` | 31,87 / 31,62 | 31,94 / 26,15 | −2,70 [−5,48 … +0,07] | 12,87 |
| `3bee8cae` | 28,34 / 31,31 | 28,80 / 29,45 | −0,70 [−1,86 … +0,46] | 13,20 |
| `9987cc0e` | 30,39 / 29,71 | 29,53 / 25,20 | −2,69 [−4,52 … −0,86] | 13,42 |
| `6e8e1f62` | 26,27 / 30,56 | 28,19 / 28,68 | +0,02 [−1,88 … +1,92] | 13,38 |
| `fcf6a189` | Identiques | Identiques | 0 | 15,37 |
| `55f92e1b` * | 29,27 / 32,42 | 30,94 / 26,97 | −1,89 [−5,45 … +1,67] | 14,22 (refus) |
| `49c92d88` * | 24,94 / 28,61 | 29,65 / 28,57 | +2,33 [−0,04 … +4,71] | 14,09 (refus) |
| `932e2ae5` * | 30,66 / 27,04 | 29,71 / 26,47 | −0,76 [−0,95 … −0,57] | 13,55 (refus) |
| `99fe0e2a` * | 30,19 / 29,55 | 29,03 / 30,68 | −0,01 [−1,16 … +1,13] | 14,11 |
| `2d3043c0` | 30,23 / 26,99 | 33,30 / 25,62 | +0,84 [−1,37 … +3,06] | 14,14 |
| `f3477e7a` | 26,70 / 30,06 | 27,53 / 28,17 | −0,53 [−1,89 … +0,83] | 14,28 |
| `755513f9` | 29,87 / 22,36 | 26,70 / 22,89 | −1,32 [−3,17 … +0,52] | 13,85 |
| `3ed8bd48` | Identiques | Identiques | 0 | 13,69 |
| `c1388f01` | Identiques | Identiques | 0 | 13,94 |

La dispersion sur l’ensemble de la série est de 22,36 à 33,30 ms. Les augmentations apparentes pour les cases de travail et le centipède changent de signe d’une paire à l’autre. Le cas de la trémie est un contrôle direct de cette dispersion sur l’import. Sa simulation sur Yes produit le même binaire et les mêmes données, tandis que le chronomètre d’import varie de 13,38 à 15,37 s. Le profil de `c1388f01` identifie une dépense plus locale. La reconstruction de l’index de plantes mobilise environ 28 ms cumulés sur 160 macro-ticks, dont 26 ms en propre. Les décisions de parcours de la faune et de navigation représentent l’essentiel du coût dans les deux profils.

Le Yes importé au schéma 430 possède 47 lampes debout ou murales, une tournée active et un mécanoïde supplémentaire à l’entrée. Aucun épisode de scaria ni capsule mécanique sans manifeste n’y est actif. Les temps des commits 424 et 425 renseignent surtout sur leur chemin dormant pour ce témoin.

## Corrections

- Les tournées de récolte lisent les identités de plantes par le journal dans le Worker. La recherche de cases réservées et l’admission des plantes réutilisent les passages déjà nécessaires. La géométrie des chantiers et les rivalités locales sont consultées une fois par admission synchrone.
- Les soins suivent l’état propre au patient. La lecture du premier épisode actif et la sélection du soin prioritaires n’allouent plus de liste intermédiaire. Les épisodes encore actifs gardent leur liste tant qu’aucun épisode ne disparaît. Les prises de matériaux de chirurgie sont lues quand une tâche en porte.
- Les souvenirs d’humeur calculent l’effectif et la première échéance à la lecture. L’ordre des pensées publiées suit la liste de définitions. Les vêtements en cuir humain restent comptés dans la lecture existante des vêtements portés. Les repas et le dépeçage écrivent leurs souvenirs lors de l’action.
- Le lecteur des publications vérifie les champs autorisés des piles sur un ensemble partagé. Le champ des marqueurs de viande humaine conserve son contrôle de valeur et de schéma. L’encodeur et le format des messages restent identiques.
- L’import lit une fois la colonne de définitions des modificateurs du monde, réutilise les personnes hors carte déjà lues dans une conversion et résout les références de reprise des tâches avant la recherche de leur propriétaire. L’audit des réservations de récolte interroge le même index de plantes que la reprise de la tournée.

Le ravitaillement des trémies passe par le transport natif. Les sculptures interviennent à l’admission ou à l’exécution des travaux concernés. Le centipède intervient par ses propres règles de combat. La consommation des lampes lit l’état de recherche dans le calcul électrique déjà en cours. Les contrôles de sauvegarde continuent de s’appliquer au schéma lu avant migration, puis au monde final.

Chaque correctif de simulation est aussi mesuré après son prédécesseur, en A/B/A/B sur le même Yes 430 et 160 macro-ticks après 45 d’échauffement. Toutes les empreintes d’état sont identiques. Les correctifs du lecteur de publications et de l’import produisent un binaire de simulation identique à leur prédécesseur.

| Correctif | Avant (ms/tick) | Après (ms/tick) | Écart apparié moyen [min … max] |
|---|---:|---:|---:|
| `4e5dc679` Récoltes | 23,665 / 23,488 | 23,922 / 23,293 | +0,031 [−0,195 … +0,257] |
| `bc32a13f` Scaria | 23,201 / 22,900 | 23,253 / 23,105 | +0,129 [+0,052 … +0,205] |
| `b15ba1eb` Souvenirs | 23,079 / 22,632 | 23,390 / 22,773 | +0,226 [+0,141 … +0,311] |
| `2a629b35` Piles publiées | Identiques | Identiques | 0 |
| `01fbadb2` Lectures d’import | Identiques | Identiques | 0 |

Les mesures des correctifs isolés restent de l’ordre de quelques dixièmes de milliseconde. Elles ne suffisent pas à attribuer le gain global à chaque modification séparément.

## Import final de Yes

Trois séries 421, 430 qualifié, 430 corrigé, avec nouvelle lecture de la source à chaque passage. La mesure commence après la lecture du fichier et s’arrête à la fin de la conversion. La validation et la sérialisation strictes vérifient ensuite chaque checkpoint.

| Version | Import (s) | Moyenne (s) | Lecture XML et grilles (s) |
|---|---:|---:|---:|
| Base 421 | 13,13 / 11,92 / 13,43 | 12,83 | 1,54 / 1,55 / 1,55 |
| 430 qualifié | 14,53 / 13,64 / 13,57 | 13,91 | 1,65 / 1,51 / 1,55 |
| 430 corrigé | 11,87 / 12,51 / 12,17 | 12,18 | 0,29 / 0,37 / 0,35 |

Le 430 corrigé gagne 1,73 s en moyenne sur le 430 qualifié (−12,5 %) et 0,65 s sur la base (−5,1 %). Les écarts appariés par rapport à la base vont de −1,27 à +0,58 s. Le décodage de la colonne des modificateurs explique le principal gain stable. Le checkpoint produit par le 430 corrigé est identique octet pour octet à celui du 430 qualifié.

## Simulation finale

Sur Yes, trois paires alternent A et B. Chaque processus mesure 240 macro-ticks après 60 d’échauffement. Le 430 qualifié et le 430 corrigé partent du même checkpoint. La comparaison entre la base et le 430 corrigé utilise le Yes réellement importé par chaque version.

| Charge | A (ms/tick) | B (ms/tick) | Écart des moyennes [min … max appariés] |
|---|---:|---:|---:|
| Yes, 430 qualifié → 430 corrigé | 28,48 / 22,30 / 23,51 | 26,47 / 21,83 / 22,08 | 24,76 → 23,46 (−5,3 %) [−2,01 … −0,47] |
| Yes, base 421 → 430 corrigé | 25,30 / 23,82 / 24,25 | 24,52 / 23,77 / 25,16 | 24,46 → 24,48 (+0,1 %) [−0,78 … +0,91] |
| Les Forges, base 421 → 430 corrigé | 26,43 | 30,92 | +4,49 (+17,0 %), une paire |

Le +0,03 ms moyen de Yes par rapport à la base est inférieur à la dispersion des paires. Le gain face au 430 qualifié est présent sur les trois paires. Sur Les Forges, le seul couple de 160 macro-ticks après 45 d’échauffement donne une hausse. Ce passage seul ne permet pas de mesurer sa reproductibilité. La sauvegarde de contrôle est `public/test-saves/v432/les-forges-crash-test.json`.

Le Worker de présentation est aussi mesuré en temps réel avec `scripts/perf-worker-run.ts`. Quatre processus alternent base et candidat à chaque vitesse, avec 5 s d’échauffement et une fenêtre demandée de 20 s. Le débit utilise le front physique confirmé, publications de phase comprises.

| Vitesse sur Yes | Cible (ticks/s) | Base 421 (ticks/s) | 430 corrigé (ticks/s) | Écart moyen |
|---|---:|---:|---:|---:|
| ×3 | 18 | 17,80 / 17,73 | 17,70 / 17,69 | −0,4 % |
| ×6 | 36 | 26,11 / 27,62 | 26,75 / 28,86 | +3,5 % |

Le candidat atteint 98,27–98,36 % de la cadence demandée à ×3 et 74,30–80,17 % à ×6 pendant ces passages.

## État et publications

Le rejeu virtuel du Worker de présentation (`scripts/publication-replay-record.ts`, profil `mixed`) repart du même checkpoint 430. Il vérifie 139 macro-ticks effectifs, à ×6, ×1 et ×3. Les 559 messages et la sauvegarde finale sont identiques, y compris les tailles de transport enregistrées. La vérification en mode développé adopte dans le lecteur résident le checkpoint et les 62 deltas, ainsi que les 484 publications de phase.

La qualification `scripts/qualify-rws-witnesses.ts` compare les deux versions sur Yes, Test et GeneratedSave, en mode test explicite pour ce dernier. Chaque témoin conserve les mêmes empreintes après l’import et après 600 ticks locaux. Les deux relectures sont exactes, avec quatre publications adoptées et une sonde d’anniversaire franchie par témoin. Les originaux Steam sont intacts et le relevé des pertes du schéma 430 reste identique.

Le typage passe. Les quatre groupes Vitest à un seul worker totalisent 100 succès, un test ignoré et deux échecs de `tests/rws-import.test.ts`. Ces deux échecs se reproduisent sur `c1388f01` avec les mêmes assertions du cas synthétique, sur l’équipement de ceinture et sur la mention d’absence du télescope. Aucun oracle n’a été modifié.
