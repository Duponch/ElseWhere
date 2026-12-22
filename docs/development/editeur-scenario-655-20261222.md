# Éditeur de scénario et éléments de scénario (schéma 655)

Lot livré le 22 décembre 2026. Schéma 655 réservé en tête ; le passage vers lui reste neutre pour les parties existantes, qui gardent leur scénario classique.

## Ce qui change pour le joueur

- **Choisir un scénario.** La page liste les quatre scénarios intégrés, puis « Vos scénarios ». À droite, le résumé complet est écrit à partir des éléments du scénario : faction, nombre de personnes, arrivée, objets de départ, objets semés, interdictions, incidents. « Importer un fichier » et « Exporter » servent à échanger un scénario ; « Éditeur de scénario » ouvre une copie du scénario choisi.
- **L’éditeur.** Titre, résumé, description, faction, puis chaque élément avec ses réglages et ses boutons monter, descendre, retirer. « Ajouter un élément… » propose les éléments qui peuvent encore servir. « Scénario aléatoire » en compose un à partir d’une graine. Une étoile signale un scénario modifié ; quitter ou continuer propose alors de l’enregistrer. Les scénarios enregistrés restent dans le navigateur (200 au plus).
- **Vingt-sept éléments, avec leur effet dans la partie :**
  - *départ* : 1 à 10 personnes parmi 1 à 10 candidats, arrivée debout ou en capsules, âge des colons, objets, animaux (avec chance de lien), recherches connues, objets semés près du départ ou sur la carte, sans possessions, texte de début ;
  - *personnes* : trait, état de santé, absence de vêtements, niveau d’un besoin, explosion à la mort. Chacun a sa probabilité et vise tout le monde, les colons du départ ou les autres personnes ;
  - *conditions permanentes* : neuf conditions, et le tueur de planète qui met fin à la partie à sa date ;
  - *règles* : interdire les cultures, le minage, la chasse, l’apprivoisement ou un bâtiment précis ; multiplier une statistique ; supprimer ou créer un incident ou une quête.
- **Pendant la partie.** Le texte de début s’ouvre une fois à l’arrivée. Une condition permanente est signalée par une alerte « en permanence ». Une commande interdite est refusée avec son motif, et un bâtiment interdit n’est plus proposé par l’Architecte.
- **Correction de Core.** Le riche explorateur connaît désormais aussi les prérequis des tourelles : `ScenPart_StartingResearch` termine un projet avec tout ce qu’il demande. C’est la seule différence des quatre scénarios classiques avec avant.

## Trois pannes de sauvegarde corrigées au passage

Toutes trois existaient avant ce lot. Les deux premières ont été trouvées en faisant jouer des scénarios tirés au hasard, la troisième par un test déjà en échec.

- **Marchand tribal.** Il pouvait porter plus d’une pile de pemmican (40 à 80 pour une limite de 75) ou de bière en une seule pile. La partie ne pouvait alors plus être sauvegardée. Le surplus fait désormais une pile de plus.
- **Feu né entre deux tics.** Un feu, une braise ou une mèche de batterie nés pendant une phase intermédiaire de Core étaient jugés « dans le futur » par le contrôle de sauvegarde, qui refusait la partie jusqu’au tic suivant.
- **Fin de partie.** Quand plus aucun colon n’est en vie, le compte à rebours figeait le calendrier des petites menaces de Cassandra et de Phoebe. La partie ne pouvait alors plus être sauvegardée. Le calendrier avance désormais et seule la menace est retenue, comme dans Core.

## Format

- `scenario.id === 'custom'` et `gameProfile.scenario655` (le scénario entier) : seulement à partir du schéma 655, ensemble ou pas du tout.
- `miscIncidents.scenario655` : horloges des incidents créés, conditions permanentes, texte déjà lu, personnes déjà examinées.
- `bombWaves[].scenarioDeath655` : explosion à la mort en cours.
- Tout est validé strictement, refusé en dessous de 655 et retiré par `asOldSchema`. Un scénario importé d’un fichier passe par le même contrôle : 256 Kio au plus, éléments, champs et valeurs connus seulement, rien n’est exécuté.
- Une partie qui part d’un scénario classique n’a aucun de ces champs.

## Références de Core 1.6.4871

- `Scenario`, `ScenPart` et ses sous-classes, `ScenPartDef` (`ScenParts_*.xml` : catégorie, poids de tirage, ordre dans le résumé, nombre maximal), `Scenarios_Classic.xml`.
- `ScenarioMaker` : `GenerateNewRandomScenario`, `RandomScenPartsOfCategory`, `AddableParts`, et le `Randomize` de chaque élément (même ordre de tirages, sur le catalogue d’Elsewhere).
- `Page_SelectScenario`, `Page_ScenarioEditor`, `ScenarioUI`, `ScenSummaryList`.
- `ScenPart_PawnModifier` (contexte, probabilité, `hideOffMap`), `ScenPart_ForcedHediff.AllowPlayerStartingPawn` (un état qui tuerait ou mettrait à terre fait retirer la personne), `ScenPart_PawnFilter_Age`.
- `ScenPart_CreateIncident` (intervalle tiré entre deux jours, répétition, appel direct de `TryExecute` sans les délais du conteur), `ScenPart_DisableIncident`, `GameRules.DesignatorAllowed`, `Scenario.GetStatFactor`, `GameCondition_Planetkiller`, `GameCondition_ClimateCycle`.

## Code

- `src/sim/scenario-model-655.ts` (modèle, validation), `scenario-catalog-655.ts` (ce qui existe dans Elsewhere), `scenario-classics-655.ts` (les quatre scénarios en données), `scenario-start-655.ts` (plan de départ), `scenario-birth-655.ts`, `scenario-things-655.ts`, `scenario-arrivals-655.ts`.
- `scenario-rules-655.ts` : règles permanentes lues à la source. Sans scénario personnalisé, chaque lecture se réduit à un test de présence.
- `scenario-incidents-655.ts`, `scenario-quests-655.ts`, `scenario-death-655.ts`, `scenario-stats-655.ts`, `scenario-map-655.ts`, `scenario-map-state-655.ts`, `scenario-map-save-655.ts`, `scenario-selection-655.ts`, `scenario-random-655.ts`.
- `src/ui/scenario-text-655.ts` (résumé et libellés), `src/ui/scenario-library-655.ts` (stockage et fichiers), `src/ui3d/native-scenario-editor-655.ts`, `src/ui3d/native-scenario-start-655.ts`.
- Page des règles : règle « Éditeur de scénario » de `src/rules/domains/world.ts`.

## Vérifications

- Les quatre scénarios classiques rejoués sur deux graines contre la version précédente : mêmes cartes, mêmes personnes, mêmes objets, sauf la recherche corrigée du riche explorateur. Un test verrouille ces départs.
- 600 scénarios tirés au hasard valides ; six d’entre eux créés, joués 1 000 tics, sauvegardés et rechargés.
- Dans l’application, son coupé, une fois : choix du scénario, éditeur, ajout d’une condition permanente, question d’enregistrement, création du monde, arrivée. Le texte de début s’est ouvert et l’alerte « Retombées toxiques · en permanence » était là, sans erreur dans la console. **Pas vus à l’écran** : import et export d’un fichier, scénario aléatoire, écran de fin du tueur de planète, explosion à la mort.
- Coût par tic non mesuré.

## Écarts et restes

- **Objets de départ** : pas de meubles emballés, pas de livres, pas de qualité imposée. La pénoxycycline n’a pas d’effet imposable.
- **Statistiques** : neuf seulement. Manquent notamment le gain d’immunité et les multiplicateurs de dégâts de mêlée et de tir. La vitesse de déplacement ne s’applique qu’aux humains.
- **Incidents créés** : la date est respectée à 1 000 tics de Core près. Une condition déjà en cours n’est pas doublée.
- **Explosion à la mort** : jusqu’à 10 tics de Core plus tard que dans Core.
- **Éléments pour « les autres personnes »** : appliqués quand la personne arrive pour la première fois sur la carte de la colonie, pas sur les cartes temporaires ni hors carte.
- **Chasse et apprivoisement interdits** : la fiche de l’animal et le tableau de la faune montrent encore leurs boutons, qui sont refusés avec un message.
- **Tueur de planète** : ni son ni fondu avant l’écran de fin. Texte de début : sans l’accord final ni le silence de la musique.
- **Éditeur** : les textes se saisissent sur une seule ligne, où « ¶ » marque un nouveau paragraphe.
- **Limites propres à Elsewhere** : 80 éléments par scénario, 10 candidats, 60 animaux, 1 500 piles et 60 objets à l’unité par départ.
- **Import d’une partie RimWorld** : son scénario n’est pas repris. Il faudrait convertir chaque élément et son état, dont les horloges d’incidents.
- **Comme dans Core** : les conditions psychiques permanentes n’ont pas d’effet sur l’humeur, et un psychopathe n’est jamais le maître d’un animal de départ.
