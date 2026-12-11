# Schéma 576 — le voyageur qui rejoint et les réfugiés équipés comme RimWorld (11 décembre 2026)

Suite du [lot 575](visiteurs-caravanes-575-20261211.md), qui signalait les naissances humaines encore en simple chemise. Ce lot équipe les personnes qui rejoignent seules, et corrige un état impossible à sauvegarder trouvé en rejouant le siège du vaisseau de Yes.

## Ce qui change

- **Voyageur qui demande à rejoindre** (`WandererJoin`, `QuestNode_Root_WandererJoin_WalkIn`). La personne est un `Villager` de Core : elle naît avec son équipement Core (implants éventuels, vêtements des étiquettes `IndustrialBasic`/`IndustrialAdvanced` selon la saison, repas de `GiveRandomFood`, arme `Gun`/`MedievalMeleeBasic` si elle est capable de violence), le même générateur que les visiteurs du lot 575. Ses affaires sont rangées avec elle dans les pions du monde pendant que la lettre attend, et arrivent avec elle si on l’accepte.
- **Réfugiés** : réfugié de capsule (`RefugeePodCrash`, `ThingSetMaker_RefugeePod`), fugitif poursuivi (`Util_JoinerWalkIn` de la quête de poursuite) et réfugié à terre d’un site de secours (`DownedRefugeeQuestUtility`). Ce sont des `SpaceRefugee` de Core (`SpaceRefugeeBase`, `PawnKinds_Spacer.xml`) : vêtements de l’étiquette `IndustrialBasic` seulement (chemise, t-shirt, pantalon, parka), budget de 0 à 1 000, **jamais de couvre-chef** (`apparelAllowHeadgearChance` 0, dont le tirage est quand même fait), pas d’ajustement à la saison (`apparelIgnoreSeasons`, aucune couche chaude ajoutée), **qualité normale imposée** sans tirage (`forceNormalGearQuality`), état tiré entre 40 et 140 % des points de vie (plafonné au maximum), implants Core à 8 % (budget 50 à 800, pièces `Poor` et `Simple`), ni arme (aucune étiquette d’arme) ni repas (`invNutrition` absent). L’équipement est tiré avant les blessures, comme `PawnGenerator` avant `DamageUntilDowned`.

## Écart corrigé au passage : le pantalon pare-balles et le casque en plastacier se réparaient sous les coups

En rejouant le siège du vaisseau de Yes, la partie est devenue **impossible à sauvegarder** pendant le premier raid (« Invalid apparel state for schema. ») : le pantalon pare-balles d’un colon était passé de 121 à 509 points de vie, son casque en plastacier de 257 à 920. `pileDamage` lit le maximum d’un objet à la version de son apparition ; ces deux pièces, apparues au schéma 256, n’en avaient pas et retombaient sur la version 193, où leur maximum vaut 0. Leur usure se lisait donc négative et **chaque coup reçu par l’objet lui ajoutait des points de vie** au lieu d’en retirer (incendie, explosion, balle perdue sur l’objet). Leur version d’apparition est maintenant connue : l’usure est juste partout où elle est lue (dégâts, prix, affichage).

## Écart corrigé au passage : le filtre « points de vie » des zones de stockage

En cherchant d’autres objets touchés par la même lecture, le filtre de points de vie d’une zone de stockage ou d’une étagère s’est révélé aveugle pour une partie du catalogue : il lisait le maximum de chaque objet à la version 193, où 267 objets du catalogue n’ont pas de points de vie : acier, viandes, cadavres et œufs d’animaux, la plupart des cuirs, bière, houblon, moût, teintures, champignons, livres, obus, neuro-entraîneurs, organes, prothèses et bioniques, armures de forge (plaques, casques), pièces pare-balles, vêtements spéciaux. Seuls l’argent, l’or, l’uranium, le plastacier, le jade et les blocs de pierre en sont réellement dépourvus dans Core (`useHitPoints` faux), et c’est ce que donne maintenant la lecture au schéma courant. Une zone réglée sur 50 à 100 % acceptait donc un lingot d’acier à 30 % ou une armure en plaques en lambeaux. Core (`ThingFilter.Allows`) lit les points de vie de tout objet qui en a (`useHitPoints`) ; à partir du schéma 576 le filtre lit le maximum de chaque objet selon les règles de la partie. Les parties plus anciennes gardent leur lecture jusqu’à leur migration, ce qui n’en change que le tri à venir. Par prudence, les validateurs du stock d’un comptoir et des affaires d’un visiteur parti lisent aussi le maximum à la version de la sauvegarde (ils n’acceptent ainsi que davantage d’objets endommagés ; aucun cas cassé n’a été observé, les textiles et produits d’un comptoir ayant déjà un maximum à la version 193).

## Adaptations

- Le flux de tirage de l’équipement est un flux privé de la naissance (graine de l’offre, de la capsule, de la quête ou du site), pas le générateur global de RimWorld : les autres tirages de ces événements restent inchangés.
- Dans Core, le fugitif poursuivi est un enfant une fois sur deux (`QuestNode_GeneratePawnRandDevelopmentStage`) ; il reste adulte ici, comme avant.
- Le captif qui veut rejoindre (`prisoner-joiner`, type `Slave`) garde sa chemise : signalé.

## Compatibilité

Migration du schéma 575 par le seul numéro : les offres, capsules ouvertes, quêtes et sites déjà en cours gardent leur personne et ses affaires ; les règles valent pour les naissances suivantes, y compris celle d’une capsule annoncée avant la migration mais pas encore ouverte (sa personne n’existe qu’à l’ouverture, comme un visiteur qui arrive après la migration). La correction de l’usure des deux pièces pare-balles vaut pour toutes les parties (l’ancien calcul produisait un état refusé à la sauvegarde).

## Contrôles

- Régression ciblée (voyageurs, capsules, quêtes, sites de secours, générateurs d’équipement, migrations) : huit anciennes attentes qui supposaient une chemise seule mises à jour (nombre d’objets, identifiants consécutifs, vêtements de qualité normale) ; le test de température dangereuse de la capsule retire les vêtements du réfugié pour isoler la règle d’identité, une parka rendant le froid supportable.

- `tests/solo-birth-gear-576.test.ts` (5 cas) : 300 réfugiés (vêtements `IndustrialBasic` seulement, qualité normale, aucun couvre-chef, ni arme ni repas, état dans la plage), réfugié de capsule habillé au schéma 576 et en chemise au schéma 575, voyageur né avec l’équipement du `Villager` dans ses possessions de pion du monde puis arrivé avec les mêmes objets (rechargement identique), usure du pantalon pare-balles et du casque en plastacier, filtre de points de vie d’une zone sur l’acier, l’armure en plaques et les deux pièces pare-balles (refus à 30 % au schéma 576, ancienne lecture au schéma 575).
- Régression des zones de stockage, étagères et transport (64 fichiers, 635 cas) : un ancien cas supposait l’acier sans points de vie ; il garde cette lecture avant le schéma 576 et vérifie la règle Core au schéma courant (acier filtré, argent ignoré). Comptoirs, ventes et départ des visiteurs : 160 cas verts.
- Garde de performances (`node scripts/perf-guard.mjs`, machine au repos) : ×1 −0,9 %, ×6 +2,0 % (dans l’écart des deux mesures de référence), verdict correct aux deux vitesses.

## Publication

Publié le 11 décembre 2026 : commit `6bb8c0cb7`, déploiement Cloudflare Pages `0d261b74` à la place de `3e4c0df5` ; copie propre par `git archive`, typage et build Pages verts, 80 contrôles d’octets identiques entre le build et le site servi.
