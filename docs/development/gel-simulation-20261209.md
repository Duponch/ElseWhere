# Simulation figée : détecteur de gel et décision des animaux transporteurs (9 décembre 2026)

## Le symptôme

Saf joue Yes, la sauvegarde importée. La caméra et l’interface restent fluides, mais le monde ne bouge plus. Deux messages s’affichent :

- « La simulation tarde à répondre. Le résultat reste inconnu ; l’opération et sa récupération sont conservées. »
- « Opération en attente ».

Le jeu tourne sur deux fils. Le fil d’affichage porte la caméra, l’interface et le rendu. La simulation tourne dans un Worker séparé (`src/bridge/simulation-runtime.ts`). Chaque demande au Worker (ordre, vitesse, sauvegarde, menu de clic droit) a une veille de 15 s dans `SimulationClient.request`. Le message apparaît quand le Worker ne répond pas à une demande pendant ce délai.

Ce n’est pas une erreur. Une exception dans le Worker passe par `stopFatal` et affiche « Simulation arrêtée ». Le Worker traite les ordres de façon synchrone entre deux tâches de simulation. S’il ne répond plus, c’est qu’une tâche, un tick ou un ordre, n’a pas rendu la main pendant plus de 15 s.

## Capturer l’endroit dans le navigateur

Pendant le gel :

1. Ouvrir les outils de développement (F12), onglet **Sources**.
2. Dans le panneau **Threads**, choisir `simulation.worker`.
3. Mettre en pause (⏸ ou F8).
4. Dans **Call Stack**, faire un clic droit, puis **Copy stack trace**.

On obtient la fonction et la ligne exactes. Si `simulation.worker` n’apparaît plus dans **Threads**, le Worker a été arrêté : c’est une autre cause, à signaler aussi.

## Le détecteur sans affichage

`scripts/freeze-hunt.ts` (commandes en tête du fichier) charge une sauvegarde RimWorld importée dans un fil Node. Il la joue avec des ordres de joueur tirés d’une graine :

- clics droits, avec la vraie requête `queryOrderOptions` puis l’ordre choisi, avec ou sans mise en file ;
- mobilisation, déplacements et attaques des mobilisés ;
- désignations et priorités.

Le fil principal surveille un battement partagé (`SharedArrayBuffer`) que le fil de jeu avance après chaque tick et chaque ordre.

- **Tick ou ordre de plus de `PROBE_MS`** (800 ms par défaut) : une photo de la pile d’appels est prise par l’inspecteur de Node, ramenée aux lignes du code source, puis la partie reprend.
- **Battement immobile plus de `stallSeconds`** (20 s par défaut) : la partie est arrêtée sur place. Le détecteur écrit la pile complète, les variables locales des premiers appels et les derniers ordres donnés.
- **`SAVE_AT=n` puis `FROM=fichier`** : on repart juste avant un tick lent avec le même monde et la même suite d’ordres. On le rejoue alors en quelques secondes, avant et après une correction.

La graine rend la partie reproductible. Les anciennes vérifications jouaient sans aucun ordre de joueur, et un gel les aurait bloquées sans dire où.

## Premier résultat : la décision des animaux transporteurs

Sur Yes, un tick prenait 1,6 à 3,1 s, toutes les 250 ticks environ (graines 1 et 2). C’est le rythme des décisions d’un animal dressé au transport (`animal-hauling-282.ts`, `start`).

L’animal cherche, du plus proche au plus loin, un objet au sol qu’il peut porter vers un stockage meilleur. Mesure du tick lent (graine 1, tick 1 233 725) :

| Mesure | Valeur |
|---|---|
| Objets candidats | 2 131 |
| Objets atteignables examinés | 490 |
| Cases de stockage | 842 |
| Appels de capacité | 22 596 |
| Cases trouvées pleines ou d’un autre objet | presque toutes |

Chaque appel de capacité :

- reparcourait les 2 176 bâtiments de la carte (`storageOccupancyAllows`) et tous les chantiers ;
- recalculait l’état médical complet de l’animal pour sa limite de charge (`carryStackLimit379`).

Quatre corrections, toutes à résultat identique :

1. L’occupation d’une case est lue par l’index spatial existant (`storageOccupancyAllowsIndexed`, même verdict).
2. Les verdicts de sol et d’occupation d’une case sont lus une fois par décision. Rien ne change dans la carte avant que la décision rende la main.
3. La limite de charge de l’animal est calculée une fois par objet.
4. Une case de stockage qui contient plusieurs piles, ou une pile sans place pour une unité, ne reçoit rien selon la règle de capacité. Elle n’est plus testée objet par objet. Une case qui contient une seule pile n’est essayée que pour cet objet.

Le tri des cases, l’ordre des essais et les ordres donnés sont inchangés. Le coût de ce tick passe de 1,6 s à 0,11 s, mesuré sur le même point de reprise, deux passages par version. Le monde est identique octet pour octet après 30 ticks avec et sans correction. Avec le code corrigé, le tick lent de la graine 2 (2,5 s, tick 1 245 343) disparaît aussi.

Le coût d’origine augmente avec le nombre d’objets au sol multiplié par le nombre de cases de stockage acceptables. Quand les stockages sont pleins, chaque objet au sol est examiné jusqu’au bout. Sur une partie longue où les objets s’entassent, une seule décision peut dépasser les 15 s de la veille. C’est la cause la plus probable du gel signalé, sans preuve directe : la pile d’appels du navigateur le confirmera s’il se reproduit.

Le code de RimWorld (`JobGiver_Haul`) suit le même principe, chaque objet étant testé avec `StoreUtility.TryFindBestBetterStoreCellFor`. Ses tests par case ne sont que des lectures de grille, ce qui le rend bien moins coûteux.

## Deuxième résultat : les explosions incendiaires

Avec les ordres de joueur corrigés (graines 3 et 4), deux ticks de 1,5 à 2,7 s sont apparus quand une explosion incendiaire traverse la carte, par exemple un boomalope abattu par des colons mobilisés. Une explosion avance case par case et inflige ses dégâts entre deux cases (`advanceBombWave`). Après chaque case touchée, le code reconstruisait :

- deux fois la liste des objets inflammables de toute la carte (`FireContent`, 22 000 plantes sur Yes) ;
- la liste de toutes les cibles de la carte (`captureWorldProjectileTargets`) ;
- et, pour chaque plante de la case, cherchait la plante dans tout le tableau en relisant son identifiant à chaque élément.

RimWorld fait la même chose case par case, mais lit seulement la case (`ExplosionAffectCell`, `GetThingList`).

Corrections, toutes à résultat identique :

1. `new FireContent(monde, case)` ne contient que la case demandée, dans le même ordre (plantes, objets, bâtiments, meubles emballés), et refuse toute autre case.
2. `projectileThingsAt` donne, pour une case, les mêmes cibles et le même remplissage que la capture de toute la carte, dans le même ordre.
3. Dans le vrai Worker, les deux passent par les index existants : plantes par case (`resourcesAtCellKey`, l’index de la construction), objets au sol par case (`pileIndex`) et bâtiments par case (`captureStructureNavigation`). Ailleurs, ils parcourent les tableaux.
4. L’identifiant d’une cible est lu une fois par recherche.

Le test `tests/explosion-cell-reads-560.test.ts` compare, case par case sur deux cartes, avec et sans index, les lectures d’une case aux lectures de toute la carte.

Mesure sur le point de reprise de la graine 4, dans les conditions du Worker (`OWNER=1`) : les deux ticks de l’explosion passent de 2,2 s et 1,7 s à 0,24 s et 0,22 s. Le monde est identique octet pour octet 100 ticks plus loin, avec l’ancien et le nouveau code, avec et sans index.

Ce qui reste dans ces ticks :

- le repos des animaux : chaque animal qui cherche un lit relit les propriétaires de tous les lits de la campagne (`captureActorBeds256`), environ 40 ms par tick quand beaucoup d’animaux blessés cherchent à se reposer ;
- les balles en vol : elles reconstruisent leurs cibles à chaque sous-tick où une plante a disparu.

## Le détecteur sur le vrai Worker

`scripts/freeze-hunt-worker.ts` charge une sauvegarde déjà convertie dans le Worker de jeu complet (`presentation.worker.ts`), sous Node, comme la garde de performances. Il joue à la vitesse voulue et lui envoie les vraies demandes du navigateur : menu du clic droit, puis l’ordre choisi, mobilisation, déplacements, attaques, désignations, priorités et changements de vitesse. Une demande restée sans réponse 15 s alors que le Worker continue de tourner est signalée « NO REPLY » : c’est l’autre forme possible du message du navigateur.

Sous Node, un port de messages traite jusqu’à mille messages en file avant que les minuteries passent. Le Worker enchaîne ses tâches par un port de messages, donc un battement de minuterie aurait pris une longue suite de petites tâches pour une seule tâche bloquée. Le détecteur fait battre le compteur à l’entrée et à la sortie de chaque tâche du port.

`scripts/freeze-hunt.ts` a deux options de plus :

- **`OWNER=1`** joue la simulation avec les index réservés au Worker (`withJournalTerrainReadScope`) et oublie les journaux de collections autour de chaque ordre, comme le Worker. Sans cette option, il mesure le chemin des lecteurs publics, plus lent ;
- **`PROFILE=a-b PROFILE_FILE=f`** enregistre un profil CPU des ticks locaux a à b.

## Vérifications

- Monde identique après 30 ticks depuis le point de reprise, ancien et nouveau code.
- 27 fichiers et 199 tests du transport animal, des aires animales, du dressage et du stockage, verts.
- Rejeu de la graine 2 jusqu’à son tick lent : plus aucun tick lent.
- Explosions : 8 cas du nouveau test, et 126 fichiers voisins (1 211 tests) qui touchent explosions, feu, projectiles, construction et objets au sol, verts.
- Vrai Worker de jeu sur Yes, 45 minutes réelles (graine 8) avec 1 803 menus d’ordres et 2 126 autres demandes (mobilisation, déplacements, attaques, désignations, priorités, vitesses ; beaucoup de déplacements et d’attaques refusés, cibles tirées au hasard) : aucune tâche de plus de 1,5 s, aucune demande restée sans réponse.

## Limites

`scripts/freeze-hunt.ts` joue la simulation par `stepWorld`. La boucle exacte du Worker du navigateur, publications comprises, est jouée par `scripts/freeze-hunt-worker.ts`, sous Node et non dans le navigateur.

Un journal de bord dans le jeu (ordres depuis la dernière sauvegarde, exportables au moment d’un gel) n’est pas fait. Des repères écrits par le Worker dans une mémoire partagée demanderaient d’isoler la page (en-têtes COOP/COEP), ce qui n’est pas fait non plus.
