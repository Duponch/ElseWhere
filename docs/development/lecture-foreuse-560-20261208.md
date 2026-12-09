# Politiques de lecture de Core et expiration du travail à la foreuse — schéma 560 (8 décembre 2026)

Lot issu de la consigne de Saf du 8 décembre (« un import de Yes parfait et jouable comme dans RimWorld »). Méthode : Yes est importée et jouée trois jours de jeu sans affichage avec l’outil privé `tmp/import64/playyes.ts`. Résultat :

- aucune erreur de validation, sauvegarde relue à l’identique, 63,8 ms par tick ;
- un vrai écart de règle : Barra « LaGachette », à la foreuse profonde, finit affamée (faim 0, malnutrition) et épuisée (repos 10) sans jamais quitter son poste ;
- l’écart déjà relevé au lot 559 : les politiques de lecture n’ont que deux valeurs.

Référence : RimWorld Core 1.6.4871, code de :

- `ReadingPolicyDatabase`, `ReadingPolicy`, `Pawn_ReadingTracker`, `Dialog_ManageReadingPolicies` ;
- `ThingFilter.Allows`, `SpecialThingFilterWorker_AllowBookSkill`, `SpecialThingFilterWorker_AllowMainResearch` ;
- `BookUtility.TryGetRandomBookToRead` et `IsValidBook`, `Book.ProvidesOutcome` et les `BookOutcomeDoer` des trois livres ;
- `JobDriver_Reading` ;
- `WorkGiver_DeepDrill`, `WorkGiver_OperateScanner`, `JobDriver_OperateDeepDrill` ;
- `Pawn_JobTracker.JobTrackerTickInterval`, `CheckForJobOverride` et `ShouldStartJobFromThinkTree`.

Sources XML : `SpecialThingFilters.xml`, `ThingCategories.xml`, `BookDefs.xml`.

## La foreuse et le scanneur

**Règle de Core.**

- `WorkGiver_DeepDrill` et `WorkGiver_OperateScanner` donnent un travail qui expire après 1 500 ticks (`checkOverrideOnExpiry`).
- Une fois `startTick + 1500` atteint, le travail expire à l’intervalle propre au colon (`IsHashIntervalTick(1500)`).
- `CheckForJobOverride` relance alors l’arbre de décision. Si manger, dormir ou un autre besoin passe devant, le colon quitte la foreuse ; sinon il reprend le poste.

**Dans Elsewhere.** Le travail à la foreuse (`deepWork`) n’expirait jamais. Comme la décision des besoins ne s’ouvre pas pendant un travail personnel (règle du schéma 467), un colon à la foreuse ne mangeait ni ne dormait.

**Correction.**

- La tâche garde sa date de début (`startedAt560`).
- `deepWorkExpired560` applique l’expiration de Core sur le rythme d’intervalle par colon déjà reproduit (`mapActorIntervalDue467`).
- À l’expiration, le poste est rendu et la planification ordinaire décide : besoins d’abord, puis travail, ce qui peut ramener au même poste.
- Une tâche d’une sauvegarde plus ancienne, sans date, expire à son prochain intervalle.

## Les politiques de lecture

**Règle de Core.**

- Une partie commence avec cinq politiques partagées : Tout, Manuels, Schémas, Romans et Aucun (le tome et la carte demandent Anomaly et Odyssey).
- Chaque politique filtre :
  - le type de livre ;
  - la qualité ;
  - l’état, en points de vie arrondis au centième (réglage caché dans la fenêtre) ;
  - par effet, la recherche normale et les douze compétences : un manuel qui enseigne une compétence interdite est écarté.
- Un colon sans affectation suit la première politique (par défaut).
- La fenêtre de gestion permet de créer, dupliquer, renommer et modifier une politique, de la choisir par défaut et de la supprimer, sauf si une personne vivante l’utilise.
- La lecture automatique tire au hasard un livre valide et accessible, en préférant ceux qui apportent encore quelque chose au lecteur :
  - un roman, toujours ;
  - un manuel dont une compétence peut encore progresser pour sa qualité ;
  - un schéma dont une recherche n’est pas finie.
- Une lecture ordonnée ignore la politique, et une lecture en cours n’est pas interrompue par un changement de politique.

**Avant 560**, Elsewhere avait deux valeurs : tous les livres, ou aucune lecture automatique. Il prenait toujours le livre le plus proche, même un manuel déjà inutile.

**Dans Elsewhere (560).**

- `src/sim/reading-policy-560.ts` porte :
  - le registre partagé de la campagne ;
  - les filtres et le test de ce qu’un livre apporte ;
  - les commandes : affecter, créer, dupliquer, modifier, choisir par défaut et supprimer.
- Un registre absent vaut les cinq politiques de départ ; il n’est écrit qu’à la première modification.
- La lecture automatique applique la politique du colon (`readingSourceAllowed295`).
- Le livre est tiré dans le flux aléatoire des loisirs. La recherche de chemin vérifie l’accès à chaque livre : une recherche « tous les groupes », un groupe de cases de contact par livre. Elle remplace l’ancienne recherche, qui s’arrêtait au livre le plus proche.
- Interface :
  - colonne Lecture de l’onglet Assignations ;
  - « Modifier… » ouvre la fenêtre de la politique (nom, qualité, livres, effets, dupliquer, par défaut, supprimer) ;
  - « Toutes les politiques » ouvre la liste et « Nouvelle politique ».
- Import des sauvegardes RimWorld :
  - toutes les politiques de la source sont reprises, avec leurs identifiants, noms, livres, qualité, état et effets, ainsi que l’affectation de chaque colon ;
  - les filtres propres aux extensions (tomes, cartes, chance de crise) sont signalés comme adaptés.

**Adaptations déclarées.**

- Une nouvelle politique prend le compteur suivant au lieu du plus grand identifiant plus un. Un identifiant supprimé n’est ainsi jamais réutilisé par une affectation figée.
- Choisir une politique par défaut fixe d’abord, pour les colons sans affectation, la politique qu’ils suivaient. Core la fixe à la première lecture de `CurrentPolicy`.

## Trois défauts trouvés en continuant Yes

Après la correction de la foreuse, Yes a été rejouée de nouveau trois jours de jeu, sans ordre, avec une validation complète toutes les 300 ticks. Trois états refusés par la validation sont apparus. Tant qu’ils duraient, la partie ne pouvait pas être sauvegardée.

**Un cochon qui s’endort en pleine saillie (tick local 40 800).**

- Un mâle qui a choisi une femelle attend parfois son trajet : un seul trajet de saillie est cherché par tick. Il garde donc sa saillie sans chemin.
- La décision de repos ne regardait que le chemin et lui donnait une place où dormir.
- Dans Core, la saillie est un travail (`JobDriver_Mate`) que le besoin de repos n’interrompt pas : l’arbre de décision n’est relu qu’à la fin du travail.
- Correction : la décision de repos laisse passer un animal en saillie, comme un animal qui mange. Pas de changement de schéma : l’état produit avant était refusé par la validation.

**Des œufs sans masse dans le sac d’un dresseur (tick local 43 800).**

- Depuis le schéma 533, le dresseur emporte de la nourriture crue pour le dressage, œufs non fécondés compris. Un colon a pris trois œufs de cane.
- Seuls les œufs de poule et d’oie avaient une masse. Un objet sans masse ne peut pas être porté en inventaire, et la validation refusait celui-ci.
- Dans Core, tous les œufs pèsent 0,15 kg (`EggBase`).
- Correction au schéma 560 :
  - les vingt œufs pèsent 0,15 kg ;
  - une nourriture sans masse de voyage reprend sa masse actuelle : chocolat 0,075 kg comme dans Core, feuilles de psychoïde et de fumeuse avec la masse déjà employée pour le commerce ;
  - seule la portion d’ancienne partie reste sans masse (adaptation propre à Elsewhere).
- Effets visibles : un dresseur peut emporter des œufs, et un animal transporteur peut porter des œufs jusqu’à une réserve, comme dans Core. Une sauvegarde 559 garde l’ancienne règle.

**Un thrumbo porté qui reste une case en arrière (tick local 47 400).**

- Un colon porte un thrumbo blessé vers un couchage.
- Entre deux grands ticks, la passe de déplacement fine fait partir le porteur sur sa case suivante. Elle recopiait ce trajet sur une personne portée, mais pas sur un animal porté.
- L’animal gardait donc le trajet précédent jusqu’au grand tick suivant : à l’écran il suivait avec une case de retard, et une sauvegarde faite à ce moment était refusée.
- Dans Core, un être porté n’a pas de position propre : il est là où est son porteur.
- Correction : chaque nouveau trajet du porteur est recopié tout de suite sur l’animal porté, pour un sauvetage, une relâche ou une formation de caravane. La passe fine signale aussi l’animal comme changé, pour qu’il soit publié avec son porteur. Pas de changement de schéma.
- Le défaut ne se voyait pas dans les tests, qui valident toujours au début d’un grand tick. Yes, convertie depuis RimWorld, joue décalée de six pas dans le grand tick : c’est ce qui l’a montré.

## Migration

559 → 560, sans effet sur l’état de jeu :

- l’ancienne valeur « tous les livres » disparaît (Tout est la politique par défaut) ;
- l’ancienne valeur « aucune lecture » devient Aucun (5), partout où la personne se trouve ;
- le registre reste absent.

Le schéma 560 refuse l’ancien champ ; le schéma 559 refuse les nouveaux. Les tâches de foreuse existantes gardent leur forme.

## Vérifications

`tests/reading-policy-560.test.ts`, 8 cas :

- les cinq politiques de départ, lues sans écrire le registre ;
- le filtre de Core : type, qualité, points de vie arrondis, effets recherche et compétences ;
- la politique pour la lecture automatique, ignorée par l’ordre de lecture, et l’ancienne commande refusée ;
- le tirage :
  - un manuel inutile n’est jamais choisi quand un roman est accessible ;
  - avec deux livres utiles, le tirage suit le flux aléatoire et couvre les deux ;
  - recherche groupée et recherche complète donnent le même tirage ;
- les commandes de la fenêtre de gestion, puis sauvegarde et relecture à l’identique ;
- la validation du registre et des affectations, dans les deux sens de version ;
- la migration ;
- l’expiration de la foreuse au premier intervalle après 1 500 ticks, et à l’intervalle suivant pour une tâche sans date.

Quatre tests anciens ont été mis à jour sur le contrat 560, avec les mêmes états déclarés : « aucune lecture » est maintenant Aucun, et un changement de politique n’interrompt plus une lecture en cours, comme dans `JobDriver_Reading`.

`tests/yes-replay-defects-560.test.ts`, 3 cas, chacun rouge sans sa correction :

- un mâle en saillie qui attend son trajet ne commence pas à dormir ;
- les vingt œufs pèsent 0,15 kg au schéma 560 et rien au schéma 559, chocolat compris, et un colon peut porter des œufs de cane en inventaire au schéma 560 seulement ;
- un animal porté suit son porteur à chaque pas de la passe fine, validé à chacun de ces pas.

Migrations entières voisines (brassage 441, masses 445, épées longues 446, lances 448, prothèses 449), une à une : 5 fichiers, 42 tests verts.

40 fichiers voisins (transport animal, sauvetage et repos des animaux, dressage, œufs, relâches, fret de caravane, capsules de transport, déplacements) : 289 tests verts.

Rejeu de Yes repris au tick local 42 000 et mené jusqu’à 70 000, validation complète toutes les 300 ticks, relecture comparée toutes les 6 000 : aucune erreur. Les 12 colons vivants dorment en fin de passage, faim et repos entre 21 et 65, humeur entre 52 et 100 ; Anna « LaGrosseFolle » est déjà morte dans la source.

Les trois témoins RimWorld (Yes, Test, GeneratedSave en mode test) ont chacun joué 600 ticks, en dernier lieu sur le code final du lot, corrections des trois défauts comprises :

- aucune erreur ni perte ;
- relecture identique avant et après les 600 ticks ;
- fichiers source intacts ;
- politiques exactes : 5 de plus sur chacun (Yes de 37 à 42) et 5 adaptées de moins (de 10 à 5), car les politiques de lecture de la sauvegarde sont maintenant reprises à l’identique.

Hors politiques, toutes les familles sont identiques au passage du schéma 559. Les temps par tick de ces passages ne sont pas comparables : la machine était chargée par d’autres contrôles.

Garde de performances (`node scripts/perf-guard.mjs`, une fois pour tout le lot, gel de la simulation compris) : ×1 −4,0 %, ×6 −1,8 %.
