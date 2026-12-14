# Schéma 599 — crises de destruction ciblée, dans sa chambre et rage sadique (13 décembre 2026)

Trois crises majeures de RimWorld manquaient au tirage d’humeur d’Elsewhere : la crise de destruction ciblée, la crise de destruction dans sa chambre et la rage sadique. Le lot les ajoute avec les poids, durées et règles de Core, et corrige au passage trois écarts trouvés dans la crise de destruction ordinaire et la bagarre.

## Ce que fait Core (1.6.4871)

Classes lues : `MentalBreakDef` des XML (`MentalBreaks.xml`, `MentalStates.xml`), `MentalState_Tantrum`, `MentalState_TantrumRandom`, `MentalState_TantrumAll`, `MentalState_TargetedTantrum`, `MentalState_BedroomTantrum`, `MentalState_SadisticRage`, `MentalStateWorker_TargetedTantrum`, `MentalStateWorker_BedroomTantrum`, `MentalStateWorker_SadisticRage`, `TantrumMentalStateUtility`, `JobGiver_Tantrum`, `JobGiver_SadisticRageTantrum`, `JobGiver_SocialFighting`, `SocialInteractionUtility.TryGetRandomVerbForSocialFight`, `RegionListersUpdater.GetTouchableRegions`, `TouchPathEndModeUtility`.

- **Tirage.** Les crises majeures sont tirées dans l’ordre de `MentalBreakDef` : errance psychotique (1), crise de destruction (0,333), destruction ciblée (0,333), destruction dans sa chambre (0,333), rage sadique (1), obsession des cadavres (0,4, encore absente). Une crise n’est candidate que si son `MentalStateWorker` l’admet.
- **Destruction ciblée** (`TargetedTantrum`). Cible tirée parmi les choses détruisibles accessibles d’au moins 300 de valeur marchande (valeur × pile), au hasard pondéré par cette valeur. La crise dure de 40 000 à 60 000 ticks, guérison au hasard de période moyenne 0,166 jour ensuite. Cible détruite : la crise finit. Cible devenue inaccessible : une autre cible, sinon la crise finit.
- **Destruction dans sa chambre** (`BedroomTantrum`). Admise seulement si le lit possédé est dans une pièce fermée (pas psychologiquement dehors) qui contient au moins une chose détruisible. Les cibles sont `ContainedAndAdjacentThings` de cette pièce : ce qu’elle contient et ce qui la touche, murs, portes et coins compris (un mur porte le toit, il touche la pièce en diagonale). Dehors, Core garde le rayon de 8 cases autour du lit ; l’admission l’écarte de toute façon. Durée 8 000 à 12 000 ticks, période moyenne 0,033 jour.
- **Rage sadique** (`SadisticRage`). Cibles : les prisonniers debout de la faction de l’agresseur (`CanAttackPrisoner`). Lettre de menace mineure. Durée 8 000 à 30 000 ticks, période moyenne 0,033 jour, fin après 7 attaques. Les coups sont ceux d’une bagarre : `TryGetRandomVerbForSocialFight` ne prend que les outils du corps (poings 8,2, dents 8,2 × 0,07, tête 5 × 0,2), jamais l’arme tenue, au hasard pondéré par dégâts × facteur de chance.
- **Choix de la cible des crises au hasard** (`MentalState_TantrumRandom`). À l’entrée, puis toutes les 500 ticks si la cible manque ou a déjà été frappée, et tout de suite si elle disparaît, devient inaccessible ou tombe : tirage pondéré par (1 − min(d/40, 1))² + 0,01. Après 1 250 ticks sur la même cible, une autre est préférée. Le drapeau « frappée » ne se remet à zéro qu’au changement de cible.
- **Coups enchaînés.** `JobGiver_Tantrum` redonne une attaque au contact (une frappe par travail) dès que la précédente finit : l’agresseur frappe sans arrêt, il n’attend pas le tirage suivant.
- **Bagarre.** `JobGiver_SocialFighting` donne le même verbe de bagarre que la rage sadique : poings, dents ou tête, jamais l’arme tenue.

## Ce qui change pour le joueur

- Une humeur sous le seuil majeur peut maintenant donner une **destruction ciblée** (le colon s’acharne sur un meuble ou un bâtiment de valeur, au moins 300, jusqu’à le détruire), une **destruction dans sa chambre** (il casse le lit, les meubles, les murs et la porte de sa propre chambre) ou une **rage sadique** (il frappe les prisonniers debout, poings et dents seulement, puis se calme après 7 attaques). Les trois ont leur nom, leur cible et leur description dans la fiche, l’alerte de crise et le journal ; la rage sadique ouvre une lettre de menace mineure.
- Un colon en crise de destruction **frappe sans arrêt** sa cible au lieu d’une frappe toutes les 500 ticks : les dégâts arrivent beaucoup plus vite, comme dans RimWorld.
- En **bagarre**, un colon ne sort plus son couteau ou sa masse : il se bat à mains nues, comme dans RimWorld.
- Les trois crises se déclenchent aussi depuis le menu de développement.

## Fichiers

- `src/sim/tantrum-variants.ts` (nouveau) : admissions, cibles, tirages, choix des coups de bagarre.
- `src/sim/aggressive-crisis.ts`, `aggressive-crisis-admission.ts`, `aggressive-crisis-order.ts` : suivi des cibles, coups enchaînés, cible inaccessible, accessibilité partagée.
- `src/sim/melee.ts` : coups du corps pour la bagarre et la rage sadique, compte des attaques.
- `src/sim/mental-break.ts`, `mental-catalog.ts`, `mental-state.ts`, `mental-save.ts`, `mental-presentation.ts`, `letter-producers-352.ts`, `dev-actions.ts`, `src/ui/status-alerts.ts`, `src/bridge/presentation-changes.ts`.

## Sauvegarde

- Trois nouvelles formes de crise : `targeted-tantrum` (`targetId`, `attempted`, `nextTargetCore`), `bedroom-tantrum` (comme la crise de destruction) et `sadistic-rage` (avec `hits`, de 0 à 7). Validées strictement, refusées sous le schéma 599 (`SCHEMA_TANTRUMS` de `tantrum-variants.ts`). Une partie plus ancienne migre par le seul numéro : aucune crise n’est créée rétroactivement.
- Les coups enchaînés et les coups de bagarre à mains nues ne changent pas la forme de la sauvegarde ; ils s’appliquent aussi aux parties chargées, comme le reste du comportement des crises.

## Écarts restants

- Les crises de destruction d’Elsewhere ne cassent que les bâtiments, pas les objets au sol de plus de 75 de valeur que Core vise aussi (écart déjà présent avant ce lot).
- La cible est tirée avant la raison de la crise ; Core tire la raison d’abord. Le flux aléatoire diffère donc de Core, pas les probabilités.
- Une destruction ciblée vérifie que sa cible reste accessible toutes les 500 ticks, Core à chaque tick.
- Les filtres `CanSmash` de faction et `ai_neverTrashThis` ne sont pas appliqués : Elsewhere n’a ni bâtiment d’une autre faction dans la colonie ni chose marquée ainsi parmi ses bâtiments.
- Un bras bionique compte comme un poing du corps en bagarre.
- Obsession des cadavres (0,4) reste absente du tirage majeur.

## Vérification

- `tests/tantrum-variants.test.ts` (7 cas) : catalogue et coups de bagarre ; admissions (valeur 300, chambre et ses murs, prisonnier debout) ; 900 décisions réelles du tirage majeur avec les poids de Core ; destruction ciblée jusqu’à la destruction, coups enchaînés et catharsis ; destruction dans sa chambre limitée à la pièce ; rage sadique à mains nues jusqu’à 7 attaques ; sauvegarde et reprise exacte en cours de crise, `validateWorld` vide, ancien schéma refusé.
- Tests existants rejoués : crises mentales V211 (entrée, moteurs, destruction, menaces, transport, persistance, présentation), tirage 350, pyromane, tourelles en crise, mêlée, bagarre, conflit social, humeur, actions de développement.
- Oracles adaptés parce que le comportement suit maintenant Core : `tests/social-fight.test.ts` (« la bagarre peut utiliser une arme tenue » devient « la bagarre frappe avec le corps malgré l’arme tenue » ; les blessures, la reprise exacte et la fin de la bagarre restent vérifiées) et `tests/mental-crises-presentation-v211.test.ts` (les trois nouvelles crises, testées dans leur propre fichier, sont sorties de la boucle des démarrages génériques).
- `npm run test:smoke` ; `tests/migration-final-validation.test.ts` seul.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
