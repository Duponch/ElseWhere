# Raids mécanoïdes en capsules et en groupes, point de regroupement comme Core

Lot du 22 décembre 2026 (session principale), dans le schéma 657 qui n'était pas encore publié. Référence : RimWorld 1.6.4871.

## Ce qui change en jeu

- **Quatre façons d'arriver** pour un raid de mécanoïdes qui se regroupe avant d'attaquer (`StageThenAttack`) : à pied d'un seul côté, à pied de plusieurs côtés, en capsules près d'un bord, en capsules près de plusieurs bords. Avant, ils arrivaient toujours à pied d'un seul côté.
- **Capsules** : elles tombent, percent un toit mince, s'ouvrent et laissent un morceau de scorie, comme celles des humains. La machine n'existe sur la carte qu'à l'ouverture de sa capsule. La lettre montre le lieu de chute, l'alerte parle de capsules en approche, les sons et l'affichage suivent.
- **Point de regroupement** : tous les raids qui attendent avant d'attaquer, humains compris, se regroupent à une position choisie comme un camp de siège (`RCellFinder.FindSiegePositionFrom`, 70 cases de la colonie si la carte le permet). Avant, ils attendaient à leur entrée, parfois sous les murs.
- **Un point par groupe** : chaque groupe d'une arrivée séparée se rassemble de son côté, et tous attaquent ensemble.

## Règles suivies

- Ordre des tirages de `IncidentWorker_Raid.TryGenerateRaidInfo` : façon d'arriver, lieu, points ajustés, puis membres. Une arrivée en groupes laisse 0,9 fois les points, avec au moins 1,05 fois le coût de la machine la moins chère.
- La recherche du point de regroupement a son propre flux de hasard, dérivé de celui du raid : elle ne décale aucun autre tirage.
- Une machine qui attend tient un rayon de 28 cases autour du point de son groupe (`LordToil_Stage`), et ne marche plus vers la case exacte.

## Écarts corrigés en chemin

- Entre 400 et 1 920 points environ, un raid de mécanoïdes sur neuf n'arrivait jamais : le tirage tombait sur le groupe de mille-pattes, trop cher pour les points. Comme dans Core (`TryGetRandomPawnGroupMaker`), seuls les groupes que les points peuvent payer sont tirés.
- Les capsules du raid mécanoïde provoqué par le réacteur du vaisseau n'étaient pas dessinées. Elles le sont.

## Fichiers

`mech-arrival-657.ts` (nouveau) ; `raid-arrival-333.ts`, `raid-pods-333.ts`, `raid-siege-644.ts`, `raid-spawn.ts`, `raids.ts`, `mechanoid-raids.ts`, `mechanoid-raid-state.ts`, `mechanoid-raid-save.ts`, `raid-arrival-save-333.ts`, `mechanoid-combat.ts`, `mechanoid-ranged.ts`, `serialization.ts` ; `RaidPodLayer.ts`, `urgent-threats.ts`, `audio-events-20261129.ts`, `src/ui/raids.ts`, `native-domain-alerts.ts`.

Sauvegarde : un raid de mécanoïdes peut porter `arrival657`, une arrivée humaine peut porter `stages657` ; les deux sont refusés avant le schéma 657. L'identité d'une machine encore en capsule est réservée.

## Limites

- Les capsules des mécanoïdes ont la forme et le bruit de celles des humains ; Core a une capsule propre (`DropPodIncomingMechanoidRapid`).
- Une carte abandonnée pendant que des capsules tombent encore n'est pas traitée à part, comme pour les raids humains.
- Pas vu à l'écran.

## Contrôles

- `tests/mech-arrival-657.test.ts` (cinq cas) : tirage des quatre façons d'arriver, chute et ouverture des capsules avec partie enregistrée et relue en pleine chute, groupes séparés avec leur point, distance à la colonie, arrivées falsifiées refusées.
- `tests/raid-arrival-333.test.ts` : le cas du regroupement en capsules décrivait l'ancien point d'attente ; il suit la règle de Core.
- `tests/mechanoid-combat-v213.test.ts` : la machine du cas de repli part plus loin de son point, puisqu'elle attend désormais autour de lui. `tests/raid-loot-650.test.ts` : le cas du butin en capsule s'arrête à l'ouverture des capsules (en 600 tics, le raid regroupé près de cette petite colonie avait le temps de la vaincre et de repartir avec son butin).
