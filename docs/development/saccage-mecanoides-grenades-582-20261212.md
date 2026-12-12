# Schéma 582 — les mécanoïdes saccagent, les grenadiers lancent leurs grenades sur les bâtiments (12 décembre 2026)

Au schéma 581, seuls les pillards humains saccageaient la colonie, et le tirage de 70 % d’un grenadier était consommé sans effet : Elsewhere ne savait pas viser un bâtiment avec une arme à distance. Ce lot ferme les deux restes signalés : les mécanoïdes à l’assaut saccagent comme dans Core, et un pillard qui tient des grenades à fragmentation les lance sur les bâtiments.

## Mécanoïdes à l’assaut, à partir de 582

Dans Core, les raids de mécanoïdes, les mécanoïdes libérés d’un site ou d’un temple et ceux d’un vaisseau écrasé passés à l’assaut suivent le même devoir que les pillards (`AssaultColony`). À chaque réflexion, dans l’ordre :

1. combat (acquisition existante des mécanoïdes) ;
2. saccage proche (35 cases tirées dans le carré de 11 × 11, bâtiment vu) ;
3. saccage lointain (75 bâtiments de la colonie tirés au hasard) ;
4. marche vers l’ennemi le plus proche qu’il peut atteindre ;
5. saccage lointain qui accepte tous les bâtiments inertes (murs, portes…) ;
6. sape : brèche dans le premier mur ou la première porte sur sa route.

Toutes les races mécanoïdes de Core portent un équipement : le tirage de 70 % du verbe destructeur est donc consommé, mais aucun mécanoïde d’Elsewhere n’en a (le termite et son canon n’existent pas ici). Core ne donne jamais de verbe d’allumage aux mécanoïdes (`Pawn_NativeVerbs`) : ni feu ni passe des cultures. Un mécanoïde saccage donc au corps à corps seulement.

Le travail expire au bout de 450 à 500 ticks de Core si des ennemis sont proches. C’est le même parcours de 25 régions que pour les pillards, avec les ennemis d’un mécanoïde :

- toute personne, prisonniers et blessés à terre compris ;
- les animaux domestiques, les bêtes enragées et les insectes de ruche actifs ;
- les mécanoïdes berserk et les tourelles du joueur.

Une blessure le fait réfléchir, au plus une fois par 180 ticks ; s’il retrouve le même travail, il le garde. Ces vérifications tournent à chaque tick, en marche, en frappe ou étourdi par une IEM (`Pawn.TickInterval` fait tourner le suivi des travaux sous étourdissement) ; elles ne consomment pas de budget de recherche, seule la réflexion qu’elles demandent l’attend.

En marche vers des colons qu’il peut atteindre, il réexamine sa route à la cadence du lot 570. Le combat passe d’abord : si un ennemi est en vue à 65 cases, il laisse son acquisition s’en charger au bout de la case en cours ; sinon il saccage ce qui se trouve près de sa route.

Le travail prend fin à la mort, à terre, au retour à la défense, quand le bâtiment est désinstallé ou détruit, quand le mécanoïde quitte la carte, et sur-le-champ quand la lance psychique le rend berserk.

## Grenades lancées sur un bâtiment, à partir de 582

`TrashUtility.TrashJob` prend le premier verbe d’équipement marqué destructeur de bâtiments. La grenade à fragmentation en a un ; les cocktails Molotov et les grenades IEM n’en ont pas. Dans 70 % des cas, le grenadier lance donc une grenade (`UseVerbOnThing`, `JobDriver_CastVerbOnce`) ; sinon il passe au feu ou à la mêlée, comme au lot 581.

1. **Position de lancer**, cherchée une fois au départ (`CastPositionFinder`) : portée 12,9 cases, sans recherche de couverture.
   - Il garde sa case si elle convient, sinon il cherche du côté du bâtiment où il se trouve, et de l’autre côté seulement si aucune case n’y dépasse 0,33.
   - Préférence : 0,3 × 0,967 par case à parcourir × un facteur qui favorise 80 % de la portée, divisée par deux sous 5 cases du bâtiment.
   - Pour toute faction humaine hostile, la grille d’évitement des tourelles du joueur pèse sur chaque case (`TryGetAvoidGrid`, `onlyIfLordAllows: false`).
   - Une case retenue est atteignable, sans feu, sans piège connu, n’est la destination d’aucun autre pawn, et le bâtiment se voit depuis elle. Un arbre sur la case la fait peser 0,4.
   - La position choisie est réservée : aucun autre pawn ne la prend comme position de tir ou de lancer.
   - Sans position, le travail prend fin et le pillard réfléchit de nouveau.
2. **Visée** à l’arrivée : il faut voir le bâtiment. La visée dure 1,5 s multipliée par son facteur de visée ; si la ligne de tir se perd, elle est annulée et le travail avec. Une blessure pendant la visée ne l’interrompt pas : Core démarre le travail suivant sans annuler la posture occupée (`CheckForJobOverride`, `cancelBusyStances: false`), la grenade part donc, et la réflexion attend la fin de la récupération.
3. **Lancer** (`Verb_LaunchProjectile`) :
   - déviation forcée de 1,9 case, ajustée selon la distance : aucune sous 3 cases, ×0,5 sous 5, ×0,8 sous 7 ;
   - sinon lancer visé, avec le rapport de tir d’un bâtiment : taille = remplissage × surface × 2,5, bornée entre 0,5 et 2 ; couverture seulement pour les tourelles ;
   - explosion de rayon 1,9 ;
   - aucune expérience de tir : seul `Verb_Shoot` en donne dans Core.
4. **Récupération** de 160 ticks de Core, pendant laquelle il reste occupé même si une réflexion est due ou si le bâtiment a disparu (`CancelBusyStanceSoft` n’annule que la visée), puis fin du travail.

À partir de 582, l’allumage du lot 581 suit les mêmes règles de visée et de récupération, et les vérifications d’expiration et de blessure d’un pillard ne consomment plus de budget de recherche.

Avec une ceinture bouclier ou sans main valide, le verbe est tout de même tiré (Core ne vérifie pas qu’il est utilisable), puis la recherche de position échoue.

## Exemple observé

Nouvelle partie « Atterrissage » de 64 × 64, colons enfermés dans une pièce d’acier sans porte, une table en bois dehors :

- un mécanoïde à l’assaut choisit la table (saccage lointain), marche jusqu’à elle et la frappe ; la sauvegarde reprend exactement ;
- un pillard muni de grenades choisit un bâtiment de la colonie, marche jusqu’à une position de lancer à moins de 12,9 cases, vise, lance et attend sa récupération. Les explosions endommagent la colonie pendant qu’il continue de saccager.

## Sauvegarde

- `Mechanoid.trash582` : cible, étape, début, intervalle, dernière vérification après blessure, réflexion due.
  - Validation stricte : intervalle entre 450 et 500, mécanoïde vivant, debout, non berserk et à l’assaut, aucun ordre à distance.
  - Une réflexion due ne garde ni ordre, ni chemin, ni destination ; sinon l’ordre de mêlée nomme la cible.
- `RaiderState.trash581` accepte l’acte `throw` et la position de lancer `post`, à partir de 582 seulement. Pendant la visée et la récupération, le pillard se tient sur sa position, sans chemin.
- Migration 581 → 582 par le seul numéro ; `old-schema.ts` retire les nouveaux champs en dessous de 582, avec l’ordre de mêlée d’un mécanoïde et sa récupération de frappe sur un bâtiment qui n’est pas une barrière.

## Adaptations déclarées

- Le lancer est porté par le travail de saccage, comme l’allumage du lot 581, et non par l’état de tir, que 82 lectures du code supposent vivant. Conséquences :
  - pas de pose de visée affichée pendant la seconde et demie ; la grenade en vol et l’explosion sont visibles ;
  - un étourdissement pendant la visée ne la suspend pas, alors que Core la suspend ; une blessure fait de toute façon réfléchir.
- Le décalage d’épaule au lancer est pris sur la ligne de tir de l’instant du lancer.
- Core accepte comme position de lancer une case de meuble traversable (lit, table, chaise…), avec une préférence ×0,4. Elsewhere ne laisse personne s’arrêter sur ces meubles (adaptation générale de la marche) : le ×0,4 ne porte que sur les cases d’arbre.
- Une sortie de carte ou un enlèvement pendant la récupération met fin au travail tout de suite ; dans Core, le pillard attendrait la fin de la récupération (au plus 160 ticks) avant de partir.
- Le facteur ×0,4 de Core sur `rangeFromCasterToCellSquared` n’est jamais actif : ce champ statique n’est jamais écrit. Il n’est pas modélisé.
- Les tirages se font sur le flux du monde (`w.rng`), dans l’ordre de Core.
- Le combat d’un mécanoïde reste son acquisition existante, toutes les 20 ticks. Le saccage passe après elle.

## Écart signalé à Saf

Les positions de tir des pillards ordinaires (hors raids « intelligents » du lot 477) ne lisent pas la grille d’évitement des tourelles, alors que Core la lit pour toute faction humaine hostile. Elles ne suivent pas non plus le `CastPositionFinder` de Core. Corriger cela change tout le combat des raids : trop gros pour ce lot, signalé.

## Contrôles

Passe ciblée regroupée, `tsc` propre :

- `tests/raid-trash-582.test.ts` (7 tests, scénarios préparés puis vraies transitions) :
  - mécanoïde qui saccage au corps à corps sans feu, reprise exacte ;
  - réflexion après blessure au plus toutes les 180 ticks ;
  - fin du travail en berserk (lance psychique réelle), à la perte de la cible et à la sortie de carte ;
  - ancienne sauvegarde 581 admise pendant la marche et la frappe ;
  - lancer de grenade complet (marche, visée, lancer, récupération, fin), avec reprise exacte, position réservée, et visée qui survit à une blessure ;
  - validation stricte du travail de lancer ; aucun lancer en dessous de 582.
- Avant la relecture : 29 fichiers et 210 tests verts.
- Après les corrections : 30 fichiers et 197 tests verts (`tmp/lot582-pass2.log`), plus trois fichiers retirés ignorés. Ils couvrent les raids humains et leur saccage, la mise à feu des cultures, l’équipement des pillards, la révision de route, la poursuite, l’artillerie, la lance psychique, le combat et la sauvegarde des mécanoïdes, les temples, les sites, le vaisseau écrasé, le réacteur et `schema-range`.
- Seuls ou à deux, à cause de leur durée :
  - `migration-final-validation` et `mechanoid-water-raid-481` : 14 tests verts, 626 s ;
  - `rws-human-assaults-480` : vert, 115 s.
- `python scripts/check-docs.py` vert.

Une relecture indépendante a relevé neuf points, tous corrigés et vérifiés dans le code de Core :

- le berserk de la lance psychique laissait le travail du mécanoïde (sauvegarde refusée) ;
- `old-schema.ts` gardait l’ordre de mêlée et la récupération de frappe d’un mécanoïde sur la cible saccagée ;
- une blessure annulait la visée, alors que Core la garde ;
- la position de lancer n’était pas réservée ;
- le ×0,4 manquait sur les cases d’arbre ;
- la récupération se perdait quand le bâtiment disparaissait ;
- l’expiration d’un mécanoïde sautait sous étourdissement ou sans budget de recherche ;
- la révision de route d’un mécanoïde passait avant le combat ;
- la sortie de carte gardait le travail.

Non lancés : la suite complète, les campagnes longues et `npm run test:presentation` (horloge, bridge et interpolation sont inchangés ; la grenade utilise les projectiles et explosions existants).

## Performance

`node scripts/perf-guard.mjs` sur Yes convertie, référence `49a802332` contre l’arbre de travail, deux paires alternées de 20 s par vitesse :

- ×1 : 40,84 et 41,44 ms par grand tick pour la référence, 40,71 et 41,79 ms maintenant (+0,3 %) ;
- ×6 : 23,24 et 23,53 ms pour la référence, 24,07 et 24,02 ms maintenant (+2,8 %).

Verdict « ok » aux deux vitesses (seuil 7 %). Yes n’a pas de raid en cours pendant la mesure : elle garde le coût du chemin commun (vérifications par tick, révision de route des mécanoïdes), pas celui d’un assaut avec saccage. La vérification d’expiration d’un mécanoïde tourne une fois par intervalle de 450 à 500 ticks, la recherche de position de lancer une seule fois par travail, sur une grille bornée autour du bâtiment.

## Publication

Publié le 12 décembre 2026 depuis le commit `eda49046a`, par une copie propre (`git archive HEAD`) typée et construite en mode `pages` : déploiement Cloudflare Pages `cd8b06b1` à la place de `6f91c9a8`. Le contrôle des octets servis sur le domaine du projet et sur l’adresse du déploiement donne 80 vérifications, 0 écart.
