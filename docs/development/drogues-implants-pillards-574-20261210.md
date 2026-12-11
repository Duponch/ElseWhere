# Drogues de combat et implants des pillards — schéma 574 (10 décembre 2026)

## Ce qui change pour le jeu

Les gens qu’un groupe hostile, allié ou un site fait naître (raids, embuscades, raids des cartes temporaires, défenseurs de site, gardes d’une caravane attaquée, renforts alliés) reçoivent désormais, comme dans RimWorld, des implants à la naissance et, pour les types qui en portent, des drogues de combat qu’ils prennent en plein combat.

**Implants** (`PawnTechHediffsGenerator.GenerateTechHediffsFor`, avant l’équipement) : chaque type Core tire son budget (`techHediffsMoney`), puis une chance (`techHediffsChance`, de 3 % pour l’archer tribal à 35 % pour l’élite mercenaire et le chef pirate) ; la pièce est choisie parmi celles qui portent une étiquette du type et coûtent au plus le budget, pondérée par sa valeur marchande, puis posée sur une partie du corps libre :

- étiquette « Poor » (vagabond, pénitent tribal, archer tribal, pirate et pillards de bas niveau) : une bûche, donc une jambe de bois, une main en bois ou un pied en bois ;
- « Simple » : jambe et bras prothétiques, cœur prothétique, implant cochléaire ;
- « Advanced » : les neuf bioniques, la griffe motorisée, le fil de joie et l’inhibiteur de douleur ;
- l’étiquette impériale `ImplantEmpireCommon` n’a aucune pièce dans Core.

**Drogues de combat** (`PawnInventoryGenerator.GiveCombatEnhancingDrugs`, en fin d’inventaire) : mercenaires, grenadiers (15 %, zéro à deux), tireur mercenaire (5 %), élite et chef pirate (80 %, une ou deux) emportent du go-juice ou du yayo, sauf les abstinents.

**Prise en combat** (`JobGiver_TakeCombatEnhancingDrug`) : un pillard à l’assaut, un renfort allié qui chasse l’ennemi, prennent une dose de leur inventaire dès qu’ils en ont une, puis toutes les 20 000 ticks Core au plus ; un garde de caravane attaquée et un défenseur de site (`Defend`, `DefendBase`) seulement quand assez de leur groupe a été blessé dans les 2 500 derniers ticks (la moitié du groupe, entre un et quatre). La prise dure le temps d’ingestion de la drogue (80 ticks Core pour le go-juice, 150 pour le yayo) ; ses effets sont ceux qui existaient déjà pour les colons : go-juice douleur ×0,1, conscience +20 %, déplacement +50 %, vue +35 % ; yayo douleur ×0,5, déplacement +15 %. Un pillard drogué tient donc bien plus longtemps avant de tomber.

Le moteur garde pour chaque personne les deux horloges de Core (`lastTakeCombatEnhancingDrugTick`, `lastHarmTick`) : une blessure par balle, par explosion ou au corps à corps note la dernière blessure.

## Écart corrigé au passage

Depuis le schéma 210, une jambe de bois, une main en bois, un pied en bois et le dentier ne se posaient que sur une partie manquante. Dans Core, ces opérations utilisent `Recipe_InstallArtificialBodyPart` comme toute prothèse : elles remplacent aussi une partie saine (c’est ainsi que les pénitents tribaux ont leur jambe de bois). Depuis le schéma 574, l’opération d’un colon les propose aussi sur une partie présente, et une pièce artificielle remplacée par une pièce en bois est rendue comme pour les autres prothèses.

## Adaptations

- Les tirages suivent l’ordre de Core dans le flux de l’équipement de chaque groupe (implants avant l’équipement, drogues après la ration) ; les tirages Core intermédiaires que le moteur ne représente pas (blessures de vieillesse) n’y sont pas.
- Le pillard qui prend sa dose ne tient pas la drogue en main : elle reste dans l’inventaire jusqu’à la fin de l’ingestion ; s’il tombe avant, elle y reste (Core la lâcherait au sol).
- La prise commence dès que le pillard n’est pas au milieu d’un coup ou d’une récupération de tir, au lieu d’attendre la fin de son travail en cours ; sur une cadence de 20 000 ticks, l’écart est de quelques ticks.
- Pendant l’ingestion, la personne est montrée immobile, sans geste de boire.
- Les pillards importés d’une sauvegarde RimWorld n’ont pas encore leur horloge de dernière dose : ils prennent la première dès l’assaut.

## Contrôles

- `tests/raider-gear-574.test.ts` (7 cas) : tirages d’un implant bionique avec un flux de Core rejoué ; chance manquée sans dossier médical créé ; pénitent tribal avec une jambe de bois posée sur une jambe saine (pied et orteils manquants comme dans `AddedPart.PostAdd`) ; règle de pose avant et après 574 ; drogues empilées, chance nulle et abstinent qui tirent quand même `Rand.Value` ; pillard réel qui prend son go-juice à l’assaut, sauvegarde relue à l’identique au milieu de la prise, effets présents, pile consommée, cadence de 20 000 ticks ; danger d’un groupe défensif ; validation des trois champs. Sur 80 groupes générés (pirates à 3 000 points, tribus à 1 200), 2 036 personnes portent 254 drogues de combat, 112 bioniques et 34 pièces en bois.
- Régression ciblée (raids, combats, prothèses et chirurgie, renforts alliés, sites, caravanes, vaisseau : 113 fichiers). Effets du lot corrigés : la projection des tests vers un ancien schéma retire désormais les trois nouveaux champs (`strip`, `tests/scenarios/old-schema.ts`), ce qui rendait invalide la partie des renforts alliés projetée au schéma 489 ; les deux tests des pièces en bois (`inspection-wooden-prostheses-v275`, `wooden-surgery-orchestration-v275`) décrivent maintenant la règle Core (jambe de bois acceptée sur une jambe saine, refusée sur une main ou sous un parent manquant) ; l’introduction tribale de `raid-drifter-529` cherche son pénitent vêtu dans 96 graines au lieu de 24 (le taux de pagne tribal ne change pas : 11 sur 147 groupes au schéma 573, 9 sur 147 au schéma 574, et 25 pénitents sur 147 ont une pièce en bois) ; le vagabond de `raids-v105` tire maintenant un couteau d’acier usé (39 points de vie) au lieu d’un gourdin, le tirage de son implant précédant son équipement.
- Anciens échecs, identiques sur la copie d’avant le lot (avec les mêmes fichiers d’entrée) : `ship-reactor-mech-v451` (deux cas : le raid du réacteur attendu mécanoïde est humain) et `ship-reactor-migration-v451` (la migration 296→297 ajoute `phaseCore297` et `corePathBudget297`, que l’oracle n’attend pas) ; `denture-hit-points-555` attendait le schéma 555 après migration : oracle aligné sur le schéma courant.
- Les migrations entières des trois parties historiques (`prosthetics-migration-v449`, Les Forges, Les Aulnes, Les Éclaircies) passent seules avec le lot, 7 cas sur 7 (662, 315 et 414 s).
- Dépassements de minuteur sous charge, sans assertion en cause : `mechanoid-water-raid-481`, `peace-talks-birth-v473`, `rws-assist-colony-482`, `animal-combat` (vert seul) et `assist-colony-482`, qui dépasse aussi ses 330 s sur le code d’avant le lot (393 s) et passe en entier avec le lot quand son minuteur est relevé (505 s).
- Garde des performances (Yes) : ×1 −1,3 %, ×6 −0,7 %, verdict « ok ».
- Contrôle documentaire : les six pages d’index (`README.md`, `docs/README.md`, feuille de route, état d’implémentation, architecture, validation) annonçaient encore le schéma 379 depuis le 25 novembre et faisaient échouer `scripts/check-docs.py` ; elles portent maintenant un en-tête au schéma courant qui renvoie à cette note et à `AGENTS.md`, le reste de leur contenu étant daté du schéma 379. Contrôle vert.

## Restent signalés

- Les visiteurs ordinaires (villageois, gardes, conseillers) arrivent encore en simple chemise et sans arme, et les gens des caravanes marchandes avec un seul vêtement et une arme fixe, alors que Core les fait naître avec l’équipement complet de leur type (les mêmes générateurs que les renforts alliés, qui les ont déjà) ; les deux marchands (`Town_Trader`, `Tribal_Trader`) n’ont pas encore de profil d’équipement. C’est le lot suivant.
- `ship-reactor-mech-v451` et `ship-reactor-migration-v451` échouent depuis avant ce lot (voir plus haut) : à examiner dans le domaine du vaisseau.

## Publication

Publié le 11 décembre à la demande de Saf : commit `99f2293f8`, déploiement Cloudflare `6c00110b` à la place de `e344864c` (copie propre par `git archive`, typage et build Pages verts), 80 contrôles d’octets identiques.
