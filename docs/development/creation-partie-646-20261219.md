# Création et réglages de partie : difficultés, conteurs, mode Engagement (schéma 646)

Lot livré le 19 décembre par l’agent de l’interface. Branche n° 1 de la [carte des priorités](priorites-20261219.md). Le schéma 646 était réservé en tête. Le lot change le format du profil de partie (`gameProfile`). Les nouvelles valeurs ne sont admises qu’à partir de 646 et refusées en dessous : quatre difficultés (`peaceful`, `blood-and-dust`, `losing-is-fun`, `custom`), le mode `saveMode: 'commitment'`, le champ `customDifficulty646` qui porte toutes les valeurs d’une difficulté personnalisée, et Phoebe ou Randy avec toute difficulté. `asOldSchema` les retire ou les ramène à Récit d’aventure et au mode rechargeable en dessous de 646. Les niveaux de Core ne sont pas stockés : la partie garde l’identifiant du niveau, et ses valeurs sont lues dans le code.

Publié le 22 décembre 2026 avec les lots 638 à 649 : commit `22b1d5959`, déploiement Cloudflare `7b49a06e`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`.

## Ce qui change pour le joueur

- **Création de partie.** La page « Narrateur et aventure » propose les trois conteurs (Cassandra Classique, Phoebe Amicale, Randy Aléatoire), les six niveaux de Core (Paisible, Bâtisseur de communauté, Récit d’aventure, Lutte pour la survie, De sang et de poussière, Perdre est amusant) et Personnalisé, puis les modes « Rechargeable à tout moment » et « Engagement ». Rien n’est plus grisé. Personnalisé part des valeurs de Lutte pour la survie et ouvre les réglages de Core, groupés comme dans Core : Menaces, Économie, Vieillissement, Général, Outils du joueur, Adaptation. Chaque ligne est un curseur ou une case, et un menu « Repartir de… » recopie un niveau. L’ancien menu de secours (DOM) propose les mêmes choix, sans les curseurs : la difficulté personnalisée y prend les valeurs de Lutte pour la survie, qui se règlent ensuite en partie.
- **En partie.** Le menu montre le conteur, la difficulté et le mode. La difficulté se change à tout moment, y compris en Engagement, comme `Page_SelectStorytellerInGame`. Personnalisé ouvre les mêmes réglages, et chaque modification s’applique dès le tic suivant. Au terme du tutoriel, la commande de passage au conteur accepte aussi toute difficulté. Le bouton du menu reste celui de Récit d’aventure.
- **Mode Engagement.** La partie n’a qu’un emplacement, réécrit par chaque sauvegarde, chaque autosauvegarde et quand on quitte la partie pour en ouvrir ou en créer une autre. Six parties en Engagement au plus à la fois ; l’emplacement est pris à la première sauvegarde. Il n’y a ni sauvegarde nommée, ni export, ni copie de récupération, ni bouton « Charger » dans le menu de la partie. Recharger son propre emplacement pendant qu’elle est ouverte est refusé. Depuis l’accueil, l’emplacement se rouvre comme une autre sauvegarde : il contient toujours le dernier état.
- **Effets des niveaux branchés dans la simulation** (en plus de ceux déjà lus avant ce lot : échelle et plancher des menaces, adaptation, humeur, infections, intoxications, mort des ennemis à terre, recherche, cultures, minage, scarie, reproduction des essaims, ressources nomades, tir ami, maladies, météo extrême) :
  - Sans grandes menaces (Paisible, ou Personnalisé) : aucune grande menace de Cassandra ni de Phoebe. Randy tire une autre catégorie à la place. Le réacteur du vaisseau n’attire aucun raid, et un animal blessé ne déclenche plus de meute vengeresse.
  - Sans menaces d’introduction : pas de raid d’introduction.
  - Les facteurs des niveaux sont lus partout où un réglage existe : vengeance d’un animal blessé (×0,25 en Paisible), viande et cuir de boucherie (×0,9 en De sang et de poussière, ×0,8 en Perdre est amusant), valeur des récompenses de quête du camp de bandits (avec l’échelle des menaces des six niveaux et `questRewardValueFactor`).
  - Sans essaims des grottes, une nouvelle carte n’en reçoit pas, ni la carte de départ ni la carte d’une nouvelle colonie. Avec les temples paisibles (Paisible), le temple ancien n’a pas de gardiens, et aucun tirage n’est fait.
  - Un intervalle de maladies réglé au maximum (100 ou plus, « Aucune ») supprime les maladies.
  - Sans pièges, tourelles ou mortiers, leur construction est refusée. Installer un objet déjà démonté reste permis, comme dans Core.
- **Import d’une partie RimWorld.** Paisible, De sang et de poussière et Perdre est amusant sont repris (avant, seuls Facile, Moyen et Rude l’étaient).

## Références de Core 1.6.4871

- `DifficultyDef` et `Data/Core/Defs/Misc/DifficultyDefs/Difficulties.xml` : les six niveaux et Custom. Toutes les valeurs du jeu de base sont dans `CORE_DIFFICULTIES_646` (`src/sim/difficulty-646.ts`), vérifiées contre le XML par le test. Les champs absents du XML prennent les valeurs par défaut de `Difficulty`, et `CopyFrom` force trois valeurs : tir ami 0,4, vieillissement adulte 1, richesse fixe ×1.
- `Difficulty` : `AllowedToBuild` (`isTrap`, `turretGunDef`, `IsMortar`), `MinThreatPointsCeiling`, `maintenanceCostFactor` au moins 0,01, `EffectiveQuestRewardValueFactor` = 1 / clamp(threatScale, 0,3, 10) × `questRewardValueFactor`, coupure des maladies à 100 (`StorytellerComp_Disease`).
- `StorytellerUI` : sections et bornes des curseurs de Custom (`DrawCustomLeft`, `DrawCustomRight`), Custom qui part de `DifficultyDefOf.Rough`, `Reciprocal` du curseur des maladies (coupure × 10), menu de remise à un niveau (`MakeResetDifficultyFloatMenu`).
- `Page_SelectStoryteller` (choix du conteur, de la difficulté et de `GameInitData.permadeath`) et `Page_SelectStorytellerInGame` (ouverte depuis les options, même en mode permadeath).
- `Storyteller.MakeIncidentsForInterval` et `IncidentWorker.CanFireNow` (ThreatBig refusée sans `allowBigThreats`), `StorytellerComp_ClassicIntro` (intro sans `allowIntroThreats`), `Pawn_MindState` (vengeance seulement avec `allowBigThreats`), `GenStep_CaveHives`, `SymbolResolver_Interior_AncientTemple` (`peacefulTemples`), `StatPart_Difficulty_ButcherYield` (sur `MeatAmount` et `LeatherAmount`), `Designator_Build.Visible`.
- Mode permadeath : `GameInfo.permadeathMode` et `permadeathModeUniqueName`. `Autosaver` réécrit ce fichier, et `MainMenuDrawer` n’offre ni « Sauvegarder sous » ni « Charger » en partie ; « Sauvegarder et quitter » écrit ce même fichier.
- `Storytellers.xml` : Phoebe ne diffère de Cassandra que par ses cycles (grosses menaces dès le jour 13, 8 jours actifs, 8 jours de pause, une menace) et ses maladies (jour 12). Elsewhere avait déjà ces cycles (lots 382 et 629) : le lot n’ajoute que le choix à la création.

## Code

- `src/sim/difficulty-646.ts` : niveaux, valeurs, sections de Custom, validation stricte d’un enregistrement personnalisé, libellés et descriptions en français.
- `src/sim/game-profile.ts` et `game-profile-save.ts` : profil à sept difficultés, Engagement et Custom ; `difficultyValues347` rend désormais l’enregistrement complet du niveau ; nouveaux lecteurs `bigThreatsAllowed646`, `introThreatsAllowed646`, `diseasesDisabled646`, `butcherYieldFactor646`, `buildAllowedByDifficulty646`, `creationProfile646`. Récit d’aventure garde le chemin exact des menaces d’avant (aucun modificateur).
- `src/sim/storyteller-settings-646.ts` : commande `set-difficulty-646`. Elle est refusée sans profil, pendant le tutoriel et pour un choix mal formé.
- Branchements : `raids.ts` (grande menace et intro de Cassandra et Phoebe), `randy-main-629.ts`, `ship-reactor-threats-275.ts`, `animal-manhunter-revenge-348.ts`, `flu-incidents.ts`, `ancient-temple-orchestration-256.ts`, `geographic-new-game-256.ts` et `camp-map-assembly-256.ts` (essaims), `butchery.ts` et `corpses.ts`, `bandit-camp-offer-611.ts`, `engine.ts` (refus de construction, commande), `tutorial-347.ts`.
- Création : `world-creation-contract.ts` (`StoryChoices646`), `world-creation-flow.ts`, `SimulationClient.ts`, `protocol.ts`, `simulation-runtime.ts`.
- Interface : `src/ui3d/native-difficulty-646.ts` (lignes de difficulté communes à la création et au menu), `native-front.ts` et `native-front-presentation.ts` (création), `native-panels.ts` (menu de la partie), `src/ui/front-menu.ts` (menu de secours).
- Engagement : `src/ui/save-slots.ts` (six emplacements `lisiere.commitment.v1.N`), `save-storage-codec.ts` (drapeau `commitment` des métadonnées, lu dans le profil de la sauvegarde), `game-session.ts`. Les règles sont tenues par la session à partir de la sauvegarde elle-même, pas par l’interface. Libellé « Engagement » dans `native-saves.ts`, `save-manager.ts` et `native-front.ts`.
- Page des règles : `src/rules/domains/world.ts`, règle « Conteur, difficulté et mode de sauvegarde », avec le tableau des valeurs des six niveaux.

## Écarts et restes

- **Changer de conteur en partie n’est pas encore possible** ; seule la difficulté se change. Les calendriers d’incidents d’Elsewhere gardent des bornes propres à chaque conteur (agenda de Cassandra et Phoebe, état de Randy, premiers tirages des maladies, des petits incidents et des incidents de la planète), que les validateurs de sauvegarde vérifient. Pour un changement de conteur comme Core (`Notify_DefChanged`, comps réinitialisés), il faudra une adoption explicite de chaque calendrier : c’est un écart trop gros pour ce lot.
- **Réglages gardés sans effet**, faute du système concerné ou parce qu’ils relèvent d’un autre domaine :
  - perte sur les prix du commerce (`tradePriceFactorLoss`, domaine du commerce, lot 645 en cours) ;
  - prédateurs chassant les humains ;
  - quêtes violentes ;
  - butin des raids ;
  - richesse fixe ;
  - mort instantanée ;
  - prisonniers inébranlables ;
  - vieillissement adulte ;
  - mortiers classiques ;
  - entretien des tourelles : les canons des tourelles ne s’usent pas encore.
- **Sans menaces d’introduction**, Core remplace les premières menaces par un incident divers. Elsewhere supprime le raid d’introduction sans le remplacer.
- **Temples paisibles** : Core y met des caissons amicaux ; ici, seule l’absence de gardiens est reprise.
- **Ce qui reste à faire dans l’interface** :
  - le menu de la partie n’a pas encore de choix de difficulté au moment de quitter le tutoriel (la commande l’accepte) ;
  - la page de création n’avertit pas quand les six emplacements Engagement sont pleins ; l’erreur arrive à la première sauvegarde ;
  - l’autosauvegarde reste réglée en minutes réelles (Core : au plus un jour de jeu) ;
  - l’import d’une partie RimWorld ne reprend ni le mode permadeath ni les valeurs d’une difficulté personnalisée.
- **Ce qui n’a pas été vérifié** : la mise en page des curseurs de Personnalisé n’a pas été regardée à l’écran.

## Tests

- `tests/creation-partie-646.test.ts`, 12 tests :
  - les valeurs des six niveaux comparées à `Difficulties.xml` ;
  - les lecteurs par niveau et en Personnalisé ;
  - la boucherie ;
  - la validation stricte ;
  - la commande en partie (vraie commande, refus de construire un piège, sauvegarde et rechargement, rejeu identique) ;
  - les refus ;
  - le schéma 645 (migration neutre, nouvelles valeurs refusées en dessous de 646) ;
  - Randy en Paisible sur 60 jours (aucune grande menace, d’autres incidents) ;
  - l’Engagement dans la session (un emplacement, autosauvegarde, refus de la copie nommée, de l’export et du retour en arrière, départ vers une autre partie) ;
  - une création réelle Phoebe, Paisible et Engagement.
- Tests existants du domaine, 19 fichiers : profil de partie, session, Randy, conteurs, tutoriel et ses leçons, page des règles, écran de création, gestionnaire et bibliothèque de sauvegardes, stockage, création du monde, boucherie et cadavres, récompenses de quête, menu des factions, abattage. Tous passent. Trois contrats ont été mis à jour :
  - Phoebe, toutes les difficultés et l’Engagement sont proposés à la création ;
  - « Paisible » est valide dans un profil courant ;
  - le passage au conteur du tutoriel accepte toute difficulté.
- Le test du tutoriel « aucun incident du Tuteur » a dépassé ses 300 s quand d’autres agents faisaient tourner leurs simulations. Relancé seul, il passe.
- `tests/migration-final-validation.test.ts`, lancé seul : 9 tests, tous passent.
