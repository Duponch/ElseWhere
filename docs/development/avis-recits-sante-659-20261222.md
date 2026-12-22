# Avis, récits et santé (schéma 659)

Livré le 22 décembre 2026. Dans RimWorld, tout événement important prévient le joueur (lettre avec cible, message, pause selon les réglages) et laisse un récit qui peut devenir une œuvre d’art. Elsewhere gardait beaucoup de ces moments dans une simple ligne du journal et n’enregistrait qu’une petite partie des récits de Core. Ce lot ajoute les avis et les récits manquants, puis des réactions de santé et de combat absentes.

## Ce qui change pour le joueur

### Lettres et messages

- **Lettres** : évasion (rouge, avec pause), proches parmi des arrivants, zone révélée (neutre, rouge s’il s’y trouve une machine), toit effondré sur quelqu’un ou quelque chose, plaie infectée, surdose, nouvelle dépendance, nouvelle affection produite par le corps, mort d’un animal de la colonie avec son nom et celui de son maître lié, établissement ennemi vaincu.
- **Messages** : une ligne en haut à gauche pendant 13 secondes, avec le son de son type ; un clic mène à son sujet, y compris une caravane ou une case du monde. Ils couvrent le chef-d’œuvre et l’œuvre légendaire, le filon trouvé, la saison qui change et le premier hiver, la guérison complète, l’effondrement d’épuisement, la récolte morte de froid ou pourrie, la nouvelle ruche, le lit perdu, le vêtement en loques, l’objet détruit par l’usure, la rupture, la demande en mariage et les étapes d’une expédition.
- Un même message sur le même sujet n’est pas répété pendant 13 secondes de jeu à vitesse normale.

### Récits

- Les récits de Core dont l’événement existe ici sont enregistrés, avec leur classe (passager, historique, ordinaire), leur intérêt de départ, leur durée, leurs personnes et animaux et des phrases françaises.
- Ils inspirent les œuvres et les tombes. L’intérêt baisse à chaque œuvre et avec les jours ; au plus 350 récits ordinaires sans œuvre sont gardés, les moins intéressants partant d’abord.

### Santé et combat

- **Cœur** : une personne ou un animal au-delà de six dixièmes de sa vie peut faire une crise cardiaque.
- **Animal lié** : à la mort de son maître, il devient triste, égaré, furieux ou mangeur d’hommes, une chance sur quatre chacun.
- **Feu** : une personne en flammes cherche de l’eau avant d’étouffer les flammes ; un air plus chaud de 150 °C que ce qu’elle supporte la brûle ; les animaux sauvages fuient un grand incendie.
- **Armes** : un assaillant ou un évadé prend une meilleure arme posée tout près.
- **Prisonniers** : jambes ou torse nus, ils enfilent un vêtement laissé dans la cellule, même interdit.
- **Visiteurs, marchands et renforts** : blessés et laissés en paix, ils se soignent sans médicament.
- **Débris** : un morceau de vaisseau ou une météorite projette des scories et des gravats.

## Références de Core (1.6.4871)

| Sujet | Classes | Valeurs |
|---|---|---|
| Messages | `Messages`, `Message`, `MessageTypeDefOf` | 13 s, 12 lignes au plus, 0,6 s de disparition |
| Récits | `TaleRecorder`, `TaleManager`, `TaleDef` | `ignoreChance` tiré deux fois, `maxPerPawn` 1 pour les récits passagers, 350 récits ordinaires sans œuvre |
| Cœur | `HediffGiver_RandomAgeCurved` | courbe (0,6 : 9 999 999), (0,8 : 2 500), (1 : 300) jours ; deux colons au moins ; toutes les 60 tics |
| Animal lié | `Pawn_RelationsTracker.AffectBondedAnimalsOnMyDeath` | quatre états à 25 % ; tristesse 40 000 à 60 000 tics, égarement 70 000 à 90 000, reprise moyenne 0,166 jour |
| Air brûlant | `HediffGiver_Heat` | marge 150 °C, toutes les 420 tics, 0,06 × la courbe d’excès, au moins 3 points |
| Eau | `JobGiver_JumpInWater`, `RCellFinder` | 30 essais par carré, rayon 5 puis ×1,5, au plus 10 à 16 |
| Fuite | `JobGiver_AnimalFlee`, `FleeUtility` | 60 feux à moins de 20 cases, le plus proche à 10 |
| Arme | `JobGiver_PickUpOpportunisticWeapon` | 8 cases ; distance 2, mêlée 1 à partir de 6,1 dégâts par seconde |
| Vêtement | `JobGiver_PrisonerGetDressed` | jambes puis torse ; nudiste seulement sous sa température sûre |
| Soin | `ThinkNode_ConditionalNPCCanSelfTendNow`, `JobGiver_SelfTend` | 600 tics divisés par la vitesse de soin, 300 tics après une blessure |
| Débris | `SkyfallerShrapnelUtility` | 6 à 10 scories, 300 à 400 gravats, distance ×1 (vaisseau) et ×0,2 (météorite) |

## Sauvegarde

Champs ajoutés à partir du schéma 659, refusés en dessous et retirés par `asOldSchema` :

- `core659` sur une ligne de journal (type de message et cible) ;
- cibles `caravan` et `tile` des lettres ;
- `notices659` sur la campagne (filons déjà signalés, proches déjà vus) ;
- `grief659` sur la confusion d’un animal ;
- `selfTend659` sur une personne qui se soigne.

Un prisonnier peut aussi porter une tâche d’habillage, et un évadé une arme de mêlée. Les récits n’ajoutent aucun champ. Tous les nouveaux tirages viennent de flux privés : la suite des tirages de la partie ne change pas.

## Ce qui reste absent ou partiel

- **Récits sans point d’enregistrement** : opérations sur les animaux (euthanasie, anesthésie et autres), échanges de caravane à un comptoir ou lors d’une rencontre, atterrissage de ses propres capsules, naissance, case colonisée, extraction en caravane. Prière, méditation et chef de faction vaincu n’existent pas dans le jeu.
- **Zone révélée** : le seuil de 10 cases ouvertes est propre à Elsewhere.
- **Crises en caravane** : aucune ici, donc aucun avis.
- **`TraumaSavant`** : absent. Il demande un nouvel état médical (parole et ouïe nulles, manipulation +50 %, opinion des autres annulée).
- **Terre, sable et boue dans les yeux** : absents, comme la manœuvre `KickMaterialInEyes`.
- **`BrainShock`** : aucun implant du jeu de base ne porte le composant qui le déclenche ; rien à faire sans extension.
- **Cœur** : pas pour les animaux d’une caravane, ni pour une personne d’une ancienne sauvegarde sans dossier médical de Core.
- **Animal lié** : seulement sur la carte de la mort.
- **Fuite des animaux** : feux comptés à vol d’oiseau ; les animaux de la colonie loin de chez eux ne fuient pas encore un ennemi.
- **Évadé** : il ne tire pas dans Elsewhere, donc il ignore les armes à distance. Ceintures et objets utilitaires ne sont pas ramassés.
- **Air brûlant** : la vitesse normale forcée de Core n’est pas reproduite.
- Rien n’a été vu à l’écran.

