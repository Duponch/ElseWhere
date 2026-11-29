# Marques « construire un toit » sur sol nu après import (29 novembre 2026)

## Constat

Après import de la sauvegarde RimWorld 1.6 « Yes » (lue seulement, jamais copiée dans le dépôt), des chevrons rouge orangé « construire un toit » flottaient en permanence sur du sol nu près de la base : une bande de 19 × 2 cases (+ 4) au nord du générateur géothermique et une bande de 2 × 5 cases le long de l'enclos ouest.

## Cause, vérifiée sur les données

Diagnostic en lecture seule (`tmp/roof-markers/analyze-yes.ts`, hors dépôt) :

- l'aire `Area_BuildRoof` de la sauvegarde compte **2 078 cases**, dont **2 026 déjà couvertes** dans la grille des toits et **52 non couvertes** ; `Area_NoRoof` est vide ;
- l'importeur reprend exactement ces 2 078 cases dans `world.roofing.build` (mêmes cases après la réflexion de coordonnées) : **rien n'est inventé ni décalé** ;
- les 52 cases non couvertes sont toutes hors de portée d'un support (`RoofCollapseUtility.WithinRangeOfRoofHolder`, rayon 6,9 par cases couvertes) : par exemple les rangées à 7 cases du mur de la base, au-delà des 6 rangées que RimWorld a effectivement couvertes ; l'autre groupe borde une clôture, qui ne porte pas de toit. RimWorld ne construit donc jamais ces cases (`WorkGiver_BuildRoof`), et Elsewhere non plus (`roofJobWanted` exige le même appui) : aucune tâche de toit n'existe à l'import ;
- dans Core (1.6.4871, `Assembly-CSharp` lu avec ILSpy), l'aire n'est dessinée que par `Area.MarkForDraw`, appelé seulement depuis `SelectedUpdate` des trois désignateurs de toit (construire, retirer, ignorer) ; une tâche de toit n'a pas de désignation. L'aire reste invisible le reste du temps, même quand elle contient des cases que personne ne couvrira.

Elsewhere avait déjà la teinte d'aire fidèle (`RoofLayer.areas`, visible seulement avec un outil de toit), mais `DesignationIconLayer` publiait en plus un pictogramme permanent pour chaque case d'aire non couverte et chaque tâche de toit. C'est ce pictogramme permanent qui faisait apparaître une « commande » que le joueur n'a jamais vue dans RimWorld.

## Correction

- `src/render/DesignationIconLayer.ts` : les pictogrammes de toit (aires et tâches `build-roof`/`remove-roof`) sont tenus à part et publiés seulement pendant qu'un outil de toit est choisi (`setRoofAreasShown`). Le basculement ne relit pas le monde et ne fait qu'une republication ; rien par image. L'aperçu du glisser reste inchangé.
- `src/render/SceneRenderCore.ts` : `setRoofAreasVisible` (déjà appelé par `main.ts` au choix d'outil) bascule aussi ces pictogrammes.
- Aucun changement d'import, de simulation ni de schéma ; l'aire importée reste celle de la sauvegarde, comme dans RimWorld.

## Vérification

- Comptes sur Yes, conversion par `convertRwsSave` (même chemin que `scripts/import-rws.ts`) : aire importée 2 078 cases identique à la source avant et après ; pictogrammes publiés sans outil 63 → 11 (les 52 de toit retirés, les 11 autres inchangés) ; 63 avec l'outil de toit.
- Captures (version de capture, Chrome WebGPU sans son, Yes importé puis chargé) : avant, chevrons visibles en permanence sur les deux bandes ; après, aucun sans outil ; avec Zones → « Construire un toit », la teinte d'aire et les 52 chevrons apparaissent ; Échap les retire. Captures conservées hors dépôt (`tmp/roof-markers/`), car elles montrent la partie privée.
- 300 ticks sur le monde importé : aucune tâche `build-roof` créée, aucune des 52 cases couverte, couverture totale inchangée (3 377 cases).
- `tests/designation-icons-v303.test.ts` : oracles mis à jour (les marques de toit exigent l'outil, ce qu'ils vérifiaient est conservé) et nouveau cas sur une case d'aire sans appui et une tâche de toit, basculement sans lecture du monde.
- Typage vert. Onze fichiers de tests ciblés (désignations, aperçus, toits, brouillard, piles interdites) : 51 réussis, 8 échecs tous antérieurs au lot (6 recensés dans `known-failures.json`, et `exploration-fog-presentation-v256` « GPU quantities… » et `pile-forbidden-marker` « shelf identity levels… » rejoués en échec sur la base sans ce lot).

## Reste

- `autoRoofRooms` diffère encore de `AutoBuildRoofAreaSetter` sur des points secondaires (murs d'angle en diagonale non ajoutés à l'aire, pas de contrôle de faction ni de `allowAutoroof`, pas de limite à 26 régions) ; cela fait couvrir moins de cases, jamais plus. Non traité ici.
- Elsewhere ne montre, avec l'outil, que les pictogrammes des cases encore à couvrir (la teinte, elle, montre toute l'aire comme Core).
