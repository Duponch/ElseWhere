# Quêtes naturelles · schéma 446

Lecture de Core 1.6.4871 : `StorytellerComp_RandomQuest`, `StorytellerComp_OnOffCycle`, `IncidentCycleUtility`, `NaturalRandomQuestChooser`, `QuestTuning`, les sept racines sélectionnables des XML Core et leurs utilitaires JoinerThreat. Le code est réécrit à partir des règles, sans embarquer le code décompilé ni les textes ou assets du jeu.

## Occasion et sélection

La demande d’asile géographique rejoint le composant commun des quêtes, au lieu de créer une occasion indépendante tous les huit jours. Le composant Core sans Royalty propose une occasion par cycle de dix jours, avec trois jours d’espacement et une acceptation qui passe de zéro au huitième jour à un au quinzième. Son algorithme reconstruit les dates avec un Verse.Rand temporaire par cycle et conserve les tirages de sélection séparément. La reconstruction tient compte de l’acceptation au moment du contrôle, y compris pour les cycles précédents ; `RoundRandom(1)` consomme son tirage même à valeur entière.

Le choix commence par la chance d’augmenter la population, selon la courbe de population et l’adaptation. Une famille population sans racine exécutable retente la famille sans augmentation ; le trajet inverse n’existe pas. Les racines, dans l’ordre des fichiers Core, sont :

| Racine | Poids | Population | Condition de poids |
|---|---:|---|---|
| OpportunitySite_BanditCamp | 1 | Non | Au moins 350 points |
| OpportunitySite_DownedRefugee | 1 | Oui | — |
| OpportunitySite_ItemStash | 1 | Non | — |
| OpportunitySite_PeaceTalks | 1 | Non | Progression au moins 10 |
| OpportunitySite_PrisonerWillingToJoin | 1 | Oui | — |
| TradeRequest | 1,1 | Non | Progression au moins 8 |
| ThreatReward_Raid_Joiner | 0,6 | Oui | — |

Chaque occurrence récente de la même racine multiplie son poids par le facteur de sa position : 0,01 / 0,3 / 0,5 / 0,7 / 0,9. Les calculs de courbe et les poids stockés utilisent l’arrondi simple précision. Les itérateurs `Where` et `QuestNode_RandomNode` de Core suivent le tirage réservoir de `TryRandomElementByWeight`, et non son chemin IList : un `Range` par candidat ultérieur, y compris un candidat de poids nul. L’évaluation des contrôles et les tirages restent dans cet ordre. La racine `DelayedRewardDropPods`, de poids zéro, ne figure jamais dans ce choix naturel.

## Contrôles et limites explicites

Le composant exige une vraie carte de colonie et un colon libre vivant. Les quatre producteurs mondiaux déjà pris en charge fournissent leurs contrôles de préparation sans publier ni consommer leur état : cache d’objets, camp, demande commerciale et pourparlers. Ils vérifient les registres et capacités de leurs modèles, le site ou partenaire réellement disponible, les relations, et les contenus qu’ils savent produire. Ce sont les contrôles du projet ; ils ne constituent pas une transcription générale de tous les nœuds `TestRun` Core, ni de leur consommation aléatoire.

Pour l’asile, les conditions racine de carte, point d’entrée accessible et faction ennemie permanente sont séparées des limites d’exécution locales (capacité humaine, identité disponible, au plus une demande d’asile ouverte). Une racine sélectionnée que le modèle ne peut alors exécuter ne devient pas une autre offre. Le plafond historique arbitraire de douze colons ne s’applique plus aux nouvelles demandes 446.

**DownedRefugee et PrisonerWillingToJoin conservent leurs tickets, sans naissance ni effet natif.** Leur sélection termine l’occasion sans publier une autre quête ni inventer un réfugié ou un prisonnier. Leur précontrôle reste partiel : carte, place de site accessible par le producteur local, et faction ennemie permanente pour la prison. Les nœuds détaillés de génération du site et de ses occupants ne sont pas encore reproduits. Ces deux racines ne sont donc pas comptabilisées comme des quêtes créées dans l’historique.

## Demande d’asile

La nouvelle offre conserve son marqueur `core446:true`, son âge, ses histoires, l’entrée et la poursuite annoncée. Elle évalue le défi (poids 0,60 / 0,25 / 0,15), l’entrée, puis la faction avant la naissance du réfugié. Le délai de marche est tiré par `RangeInclusive(600,1200)` Core et projeté au prochain macro-tick. Le délai de raid utilise le tirage entier 1800–2400 puis l’arrondi Core au multiple de 250. La composition est préparée après la naissance et reste celle de la lettre jusqu’au raid.

Sans Biotech, `ChildrenAllowed` est faux : le nœud de développement ne tire pas de branche enfant. `SpaceRefugee` partage avec `Colonist` la courbe humaine Core sans points DLC (14–100 ans) et une commonalité de cryptosommeil de 1. La fonction d’âge 446 commune fournit ces tirages, avec l’année actuelle pour la branche chronologique rare. Les histoires utilisent le constructeur Core existant avec une faction humaine aléatoire hors colonie, sur le flux de l’offre. Les noms, traits à l’admission, possessions, vêtements et réutilisation éventuelle d’une personne hors carte restent les adaptations du constructeur humain d’Elsewhere. Le point d’entrée et la composition des assaillants réutilisent également les algorithmes locaux existants. La génération complète `PawnGenerator` et la parité de sa consommation aléatoire restent ouvertes.

## Persistance et reprise

`worldSites263.quest.natural446` conserve `{adoptedAtCore, firstCycle, seed, iterations}`. Le compteur Verse concerne le choix des racines et la naissance des nouvelles demandes ; les dates de cycle utilisent une instance temporaire qui ne l’avance pas. **Le flux de sélection reste privé à Elsewhere.** Le flux mondial `Rand` partagé avec tous les autres systèmes n’est pas repris : une même sauvegarde Steam n’a donc pas encore les mêmes prochaines racines que Core.

L’import Core-only de Cassandra ou Phoebe conserve désormais séparément `worldSites263.quest.coreCycle446 = {worldRandom, settledAtCore}` : la vraie valeur signée `world/info/persistentRandomValue` et `tickManager/lastSettleTicks` (défaut Core zéro lorsque le champ est absent). L’absence ou une valeur invalide ne crée aucune source supposée ; les autres conteurs et les parties à extensions/mods gardent le calendrier privé. La validation 446 refuse les clés supplémentaires, les valeurs hors des bornes signées et une date d’installation future. La migration ne fabrique pas cette source.

Pour le composant mondial, `World.ConstantRandSeed` est lui-même `persistentRandomValue`. La graine d’un cycle utilise donc l’overload **à quatre arguments** `Gen.HashCombineInt(worldRandom, worldRandom, 20, cycle)`, et non quatre appels au helper à deux arguments. L’index 20 est le même pour Cassandra et Phoebe : cinq composants actifs hérités de `BaseStoryteller`, puis le composant RandomQuest propre d’index 15. Les champs `incident` devenus nuls après un `MayRequire` ne retirent pas leurs composants ; seuls les composants exclus par leur propre `MayRequire` ou leurs conditions `Enabled` quittent la liste. Le composant Royalty suivant est désactivé sans Royalty. Les positions des menaces Phoebe (6 et 8 dans le helper préexistant) recoupent ce décompte.

Les dates de cycle des sources admissibles utilisent ainsi la vraie graine Core. La courbe d’acceptation et les intervalles suivent le temps depuis l’installation ; les contrôles du conteur restent aux multiples globaux de 1000 ticks. Une installation non alignée est donc conservée, sans arrondir son origine ni déplacer les contrôles. Les points et les conditions du modèle peuvent encore changer l’issue d’une occasion ; ce raccordement de graine ne constitue pas une parité intégrale des quêtes.

La migration ne crée aucun champ ni occasion. Pour un calendrier préexistant, la reprise SIM garde l’occasion `pendingCore` jusqu’à sa résolution et adopte le nouveau composant à une borne future de cycle. Si une ancienne occasion traverse une borne décalée, elle est résolue d’abord et le composant reprend au cycle suivant. Les offres déjà annoncées conservent leur contenu et leur horloge. Une nouvelle colonie initialisée avant le premier contrôle peut participer au cycle zéro. Un contrôle répété au même instant ne consomme rien. Le chemin fréquent ne génère ni candidats, ni recherches de sites, ni tirages de quêtes entre les contrôles de 1000 ticks Core ; les contrôles de racines ne commencent qu’à une vraie occasion.

## Essais

`tests/natural-quests-446.test.ts` couvre les tickets des deux racines sans effet, le fallback, les poids et seuils, les contrôles, la récence, les dates de cycle, l’espacement, la conservation de compteur et la reprise. Les nouveaux cas vérifient le hash à quatre arguments, la source signée, l’installation décalée et l’absence de perte d’une ancienne occasion. `tests/rws-world-quests-import.test.ts` contrôle également le champ réellement importé et son rejet sous schéma 445. `tests/joiner-threat-444.test.ts` réutilise sa carte géographique existante pour une nouvelle offre 446, sa relecture exacte, son rejet sous schéma 445, l’acceptation et l’arrivée réelle. Les anciennes demandes restent exercées dans ce même test et dans `tests/quests-v183.test.ts`. Les exécutions et le typage sont centralisés par l’agent principal du lot.
