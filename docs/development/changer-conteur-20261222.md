# Changer de conteur en cours de partie (22 décembre, sans schéma)

Lot de la session principale. Il ferme la branche n° 1 de la [carte des priorités](priorites-20261219.md), commencée par le [lot 646](creation-partie-646-20261219.md). Le format de sauvegarde ne change pas : les mêmes champs acceptent seulement plus de passés possibles à partir du schéma 646.

## Ce qui change pour le joueur

- **Menu de la partie, ligne « Narrateur »** : une liste propose Cassandra Classique, Phoebe Amicale et Randy Aléatoire, avec la description de chacun. Le choix s’applique tout de suite, aussi souvent qu’on veut, même en Engagement, comme `Page_SelectStorytellerInGame`. La difficulté et les autres réglages restent.
- **Fin du tutoriel** : le Tuteur peut laisser la place à l’un des trois conteurs, plus seulement à Cassandra (toujours en Récit d’aventure depuis le menu ; la difficulté se change ensuite).
- Le nouveau conteur part de la date du jour :
  - **menaces** : Cassandra et Phoebe ouvrent la fenêtre de leur propre cycle à cette date. Si toutes les attaques de cette fenêtre sont déjà passées, la suivante est préparée ; rien de passé n’est rejoué ;
  - **raid d’introduction** du jour 5,4 : commun à Cassandra et à Phoebe, il garde sa date ;
  - **Randy** commence ses tirages au prochain intervalle ;
  - **maladies, petits incidents et incidents de la planète** : leurs premiers jours sont ceux du nouveau conteur (maladies au jour 9 pour Cassandra, 12 pour Phoebe, tout de suite pour Randy).
- Ce que la partie a vécu reste : date de la dernière grosse menace (Randy en impose une après 13 jours sans aucune), délai avant un nouvel animal enragé isolé, incidents en cours.

## Références de Core 1.6.4871

`Page_SelectStorytellerInGame` (ouverte depuis les options), `Storyteller.Notify_DefChanged` et `InitializeStorytellerComps` (les comps du nouveau conteur sont recréées et lisent la date), `StoryState` (`lastThreatBigTick`, `lastFireTicks`), qui n’est pas touché, `StorytellerComp_OnOffCycle`, `StorytellerComp_ClassicIntro`, `StorytellerComp_RandomMain`, `StorytellerComp_Disease`.

## Code

- `src/sim/storyteller-change-646.ts` : commande `set-storyteller-646` et remise à la date de tous les calendriers, sur chaque carte de la campagne.
- `restartThreatAgenda646` (`cassandra-raids.ts`) et `restartSmallIncidents646` (`cassandra-small.ts`).
- Contrôle des sauvegardes : à partir de 646, ce qu’une partie dit de son passé doit seulement être possible avec le conteur le plus permissif, Randy (`miscEarliestCheck646`, `worldEarliestCheck646`, `homeRaidFloor629`…). Les anciens schémas gardent leurs bornes strictes. Les prochains contrôles restent vérifiés avec le conteur actuel.
- `tutorial-347.ts` : le passage du Tuteur naît avec les calendriers de Cassandra, puis applique le même changement.
- Interface : `native-panels.ts` et `native-difficulty-646.ts`.

## Tests

- `tests/storyteller-change-646.test.ts`, 6 tests : les six changements possibles avec sauvegarde, rechargement et rejeu identiques ; les fenêtres de menace aux jours 40, 45 et 52 ; la dernière grosse menace et le dernier animal enragé gardés ; les premiers contrôles ; le raid d’introduction encore sur la carte quand Randy prend la suite ; les refus.
- Contrôle à la main sur la colonie Yes (jour 205, Phoebe) : six changements à la suite, 120 pas après chacun, sauvegarde valide à chaque fois.
- `raid-factions-331`, `creation-partie-646`, `randy-main-629`, `storyteller-table-629` et `native-highlight` passent.

## Écarts et restes

- Une partie importée de RimWorld avec un autre conteur que Randy ne connaît pas la date de sa dernière grosse menace tant qu’aucun raid n’a eu lieu dans Elsewhere : si l’on choisit alors Randy après le jour 13, il en impose une au premier intervalle.
- Choisir la difficulté en même temps que le conteur à la fin du tutoriel n’est pas proposé par le menu.
- La liste du menu n’a pas été regardée à l’écran.
