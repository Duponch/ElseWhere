# Personnes à terre qui rampent, mortier servi par un colon (schéma 649)

Lot du 19 décembre, confié à l’agent du combat. Branche n° 6 de la [carte des priorités](priorites-20261219.md).

Publié le 22 décembre 2026 avec les lots 638 à 649 : commit `22b1d5959`, déploiement Cloudflare `7b49a06e`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`.

Avant ce lot, une personne à terre restait figée sur sa case jusqu’à ce qu’on la porte, et le mortier du joueur ne tirait que si un colon mobilisé se tenait à sa case de service et que le joueur chargeait et visait à la main à chaque coup. Les deux mécaniques suivent maintenant Core 1.6.

## Ce que le joueur voit changer

- **Une personne à terre mais consciente rampe.**
  - Il faut 8 ans au moins et une manipulation d’au moins 0,15 ; sinon elle attend (« À terre · ne peut pas ramper »).
  - Elle reste couchée et avance à 0,6 case par seconde multiplié par sa manipulation, contre 4,6 en marchant. Une case droite prend donc environ 100 tics.
  - Entravée, elle va trois fois moins vite. Sans toit, la pluie ou la neige la ralentit comme un marcheur.
  - Elle rampe par reprises de 720 à 1 440 tics, séparées de pauses de 240 à 480 tics. La première chose après sa chute est une pause.
  - Elle s’éloigne d’abord d’un feu ou d’un ennemi visible à moins de 4 cases, vers une case à au moins 10 cases du danger, de préférence dans une autre pièce.
  - Sinon, un colon du joueur rampe vers le lit libre le plus proche, médical d’abord s’il est blessé, et s’y couche. Ni prisonnier ni invité ne le fait.
  - Il ne cherche pas de lit pendant ses heures de travail ou de loisir s’il est assez reposé (repos d’au moins 20) et n’a pas besoin de soins.
  - Le lit visé est réservé : un sauveteur n’y emmène personne d’autre.
  - Quand un colon vient la porter, elle s’arrête.
  - La ligne d’activité dit « À terre · rampe pour se mettre à l’abri » ou « À terre · rampe vers un lit ».
- **Un colon sert le mortier.**
  - Clic droit d’un colon sur le mortier, « Servir le mortier ». Mobilisé ou non, il doit être capable de violence.
  - Si le canon est usé, il va chercher le canon renforcé le plus proche à moins de 40 cases du mortier. Il l’apporte et le pose en 240 tics, ce qui rend 20 tirs.
  - Tant que la chambre est vide, il va chercher l’obus autorisé le plus proche dans le même rayon, l’apporte un par un et le charge.
  - Par défaut, tous les obus sont autorisés sauf l’obus à mousse et l’ogive antigrain, comme le réglage de stockage de Core. La fiche du mortier règle chaque obus.
  - S’il ne trouve rien, il s’arrête et un message le dit.
  - En service, le mortier vise la cible imposée par le joueur. Sinon il choisit un ennemi visible, hors d’un toit épais, entre 29,9 et 500 cases.
  - Le choix se fait au hasard parmi les meilleurs : le score vaut 60 moins la distance (plafonnée à 40), moins 50 pour un non-combattant.
  - Le tir part après la préparation de 240 tics. Le servant retourne aussitôt chercher l’obus suivant pendant la recharge de 1 680 tics.
  - La recharge ne s’écoule que pendant le service : un mortier laissé seul garde le reste de son attente, comme dans Core.
  - « Fixer la cible » impose une cible même sans servant (refusée hors de 29,9 à 500 cases). « Annuler la cible » la retire, « Cesser le feu » empêche le tir.
  - Un obus chargé que le filtre n’autorise plus est extrait et posé à côté.
  - Le service s’arrête si on démobilise un servant mobilisé, s’il tombe à terre ou s’il reçoit un autre ordre. L’objet qu’il portait tombe près de lui.
  - La ligne d’activité du colon et la fiche du mortier montrent le servant et son étape, le canon, la chambre, la recharge, la cible imposée et les obus autorisés.

## Références de Core lues

- Ramper :
  - `Pawn_HealthTracker.CanCrawl` : humanoïde, conscient, manipulation d’au moins 0,15, au moins 8 ans, sans état qui l’empêche (aucun dans les définitions de Core).
  - Arbre `Downed` : `ThinkNode_ConditionalCanCrawl`, puis `ThinkNode_CrawlInterrupt` (720 à 1 440 tics de reprise, 240 à 480 de pause, `nextMoveOrderIsCrawlBreak` mis à vrai par `MakeDowned`).
  - Ensuite `JobGiver_FleeDanger` (`FleeLargeFireJob` à 4 cases, ennemis visibles à 4 cases, fuite à 10 cases), puis `JobGiver_PatientGoToBed` pour les colons du joueur, et enfin `JobGiver_IdleForever` (2 500 tics).
  - `StatDef CrawlSpeed` : 0,6 × Manipulation. `Pawn.TicksPerMove` l’emploie à terre, × 0,35 entravé, divisé par le facteur de météo dehors.
- Mortier :
  - `CompMannable.CompFloatMenuOptions` : outil, réservation et accès de la case de service, pas incapable de violence.
  - `JobDriver_ManTurret` : ordre des toils, sauts entre chargement et remplacement du canon. `FindAmmoForTurret` et `FindFuelForTurret` cherchent à 40 cases ; le filtre `allowedShellsSettings` vaut pour les colons. Le remplacement attend 240 tics.
  - `Building_TurretGun` :
    - `Tick` : la préparation et la recharge ne courent que si le mortier est servi ; un obus non autorisé est extrait.
    - `OrderAttack` : portée minimale et maximale. `CanSetForcedTarget` : le joueur, même sans servant. `holdFire`.
    - `TryStartShootSomething`, puis `TryFindNewTarget` avec `NeedThreat`, `NeedAutoTargetable` et `NeedNotUnderThickRoof`.
  - `AttackTargetFinder.GetRandomShootingTargetByScore` : score de 60 moins la distance plafonnée à 40, moins 50 pour un non-combattant, tirage pondéré dans les 30 points du meilleur.
  - `Turret_Mortar` : `CompRefuelable` de 20 tirs par canon renforcé, `defaultStorageSettings` sans obus à mousse ni ogive antigrain, case de service à l’arrière.

## Fichiers

- `src/sim/crawl-649.ts` :
  - la reptation : capacité, pauses, fuite, lit, déplacement, libellé, validation ;
  - `src/sim/crawl-speed-649.ts` (vitesse) est séparé pour éviter un cycle d’imports avec `movement.ts`.
- `src/sim/mortar-man-649.ts` :
  - le service : ordre, toils, choix de la cible, recharge figée, extraction, validation ;
  - `src/sim/mortar-404.ts` gagne les champs, l’opérateur servant et la cible imposée.
- Branchements courts :
  - `engine.ts`, `health.ts` (fin de la reptation quand la personne se relève ou meurt), `medical-beds.ts` (lit réservé) ;
  - `work-release.ts`, `drafting-save.ts`, `serialization.ts`, `health-save.ts` ;
  - `gesture-options-633.ts` et `player-orders.ts` (option « Servir le mortier »), `types.ts` ;
  - `main.ts` et `native-inspector.ts` (libellés et fiche), `src/rules/domains/danger.ts` (règles « Ramper à terre » et « Servir un mortier »).

## Format de sauvegarde

Le schéma 649 ajoute des champs :

- `Pawn.crawl649` : la tâche de reptation (pause, fuite ou lit), son échéance, sa cible, le prochain choix qui doit être une pause ;
- sur `mortar404` :
  - `forced649` : la cible imposée ;
  - `holdFire649` : cesser le feu ;
  - `shells649` : le filtre d’obus quand il diffère de celui de Core ;
  - `man649` : le servant, son étape, la pile qu’il va chercher ou qu’il porte, la fin du remplacement du canon, et s’il était mobilisé.

Ces champs sont refusés strictement sous 649, et `asOldSchema` les retire sous 649. La migration vers 649 reste neutre : aucune partie ancienne n’en reçoit. Le mortier d’une partie ancienne garde sa recharge ; il faut désormais le faire servir pour tirer.

## Écarts restants

- **Ramper.**
  - La fin d’une reprise tombe à l’échéance exacte, et non au tic de hachage de Core.
  - La case de fuite est cherchée dans un carré de 24 cases autour de la personne, et non dans 20 régions, avec le score de Core.
  - Une personne qui rampe en saignant ne laisse pas encore de traînée de sang.
  - La reptation des enfants et des animaux ne se pose pas : Elsewhere n’a pas d’enfants de moins de 8 ans à terre, et Core ne fait pas ramper les animaux.
  - Le rendu réutilise la pose couchée et les arêtes de déplacement. Il n’a pas été regardé à l’écran.
- **Mortier.**
  - La pile la plus proche est choisie à vol d’oiseau puis vérifiée atteignable, au lieu du parcours de Core par régions.
  - Si la pile visée disparaît, le servant en cherche une autre au lieu de voir sa tâche échouer.
  - La tentative de tir revient à chaque tic d’Elsewhere (10 tics de Core) au lieu de tous les 15 tics.
  - Le réglage de difficulté « mortiers classiques » (lot 646) n’est pas encore lu : le canon s’use toujours.
  - Le choix de cible ignore la couverture et le bonus de 10 pour un ennemi qui vise le mortier.
  - Les animaux de la colonie et les prisonniers sont exclus, comme dans Core, par la règle de tourelle existante.
  - L’ancien chargement à la main (« Charger », colon mobilisé au contact) reste possible, mais seul un mortier servi tire.

## Tests

- `tests/crawl-649.test.ts` (6 tests) :
  - capacité (âge, manipulation, sommeil médical) et vitesse ;
  - pause puis reptation vers un lit à la vitesse de Core, sauvegarde et reprise identiques, coucher ;
  - alternance des reprises et des pauses ; fuite devant un feu ; attente sans manipulation ;
  - arrêt quand un colon vient porter la personne ;
  - refus strict sous 649 et projection vers 648.
- `tests/mortar-man-649.test.ts` (5 tests) :
  - option du menu ; obus autorisé le plus proche ; transport, chargement et tir sur un ennemi ; sauvegarde et reprise identiques ;
  - recharge figée sans servant, remplacement du canon en 240 tics, recharge qui court en service ;
  - cible imposée sans servant et contrôle de portée, cesser le feu, annulation ;
  - colon mobilisé servant, fin faute d’obus, fin à la démobilisation avec l’obus posé au sol ;
  - extraction par le filtre, refus strict sous 649, projection vers 648, rejeu identique.
- `tests/mortar-404.test.ts` passe le mortier en service avant de tirer, et autorise tous les obus pour ses tirs d’obus à mousse et d’ogive antigrain.
