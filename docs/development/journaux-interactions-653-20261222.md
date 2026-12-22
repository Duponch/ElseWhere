# Journal de combat, journal social et phrases des interactions (schéma 653)

Lot du 22 décembre 2026. Branche 10 de la [carte des priorités](priorites-20261219.md).

Dans RimWorld, l’onglet Journal d’une personne raconte ses combats et ses interactions avec des phrases variées tirées d’une grammaire ; l’onglet Social montre ces mêmes interactions. Elsewhere affichait quelques lignes génériques (« Bavardage entre A et B ») relues par mots-clés dans une liste de 80 événements partagée, vite effacée. Les deux journaux sont maintenant complets.

## Ce qui change pour le joueur

- **L’onglet Journal raconte les combats**, regroupés sous un titre (« Élise contre Rourke », « Nouvelle-Aube contre Les Crocs noirs », « mêlée générale »…) : tirs, balles qui arrivent ou se perdent, coups portés, manqués, esquivés ou déviés par l’armure, explosions, brûlures, toits qui tombent, pièges, étourdissements, objets utilisés, chutes à terre et morts. Chaque phrase nomme l’arme, l’outil (lame, crosse, poing, dents…), la partie touchée et son sort (blessée, arrachée, détruite), avec les accords de genre.
- **Les animaux et les mécanoïdes ont le même onglet.** Une bête sans nom est désignée par son espèce, une machine par son modèle.
- **Les interactions ont de vraies phrases** : les seize interactions du jeu de base ont chacune leurs tournures et leurs sujets (au moins autant de variantes que dans Core), suivies de leur résultat : bagarre, avance refusée, recrue, animal apprivoisé ou dressé…
- **Trois cases** : « Tout afficher » (décochée au départ : les tirs, balles perdues et coups manqués sont abrégés), « Interactions » et « Combats ». Elles gardent leur état d’une personne à l’autre. Un bouton copie le journal affiché.
- **Un pictogramme par ligne** (sang, à terre, tête de mort, du côté de celui qui subit ou de celui qui frappe ; bulle, cœur, insulte… pour les interactions), une info-bulle avec le nom de l’interaction et son ancienneté, et **un clic qui mène à l’autre personne** quand elle est encore sur la carte.
- **L’onglet Social** montre les douze dernières interactions de la personne, à demi effacées après 7 500 tics de RimWorld.
- Une phrase déjà lue ne change jamais : elle est recomposée à l’affichage à partir du numéro de l’entrée.
- **Noms de parties corrigés** partout où ils s’affichent : « Oreille droite », « Patte avant droite », « Pied avant droit » au lieu d’un accord manqué.
- Une ancienne partie s’ouvre avec un journal de combat vide, qui se remplit ensuite. Ses interactions déjà notées (depuis le schéma 407) prennent tout de suite leurs phrases.

## Références de Core 1.6.4871

- **Interactions** : `PlayLog` (150 entrées), `PlayLogEntry_Interaction` et `_SinglePawn`, `InteractionDef.logRulesInitiator`, `extraSentencePacks`, `GrammarResolver`, `GrammarUtility.RulesForPawn` (nom court, défini, indéfini, pronom), graine `logID` posée par `Rand.PushState`.
- **Combats** : `BattleLog.Add` (l’entrée rejoint le combat actif le plus fourni des personnes concernées, les autres y sont absorbés), `BattleLog.ReduceToCapacity` (20 combats ; au-delà, le dernier de la liste part s’il a plus de 420 000 tics), `Battle.Absorb` (la date la plus ancienne), `Pawn_RecordsTracker.EnterBattle` (5 000 tics), `Battle.GetName` (`Battle_Solo`, `Battle_Duel`, `Battle_Internal`, `Battle_War`, `Battle_Brawl`).
- **Entrées** : `BattleLogEntry_RangedFire`, `RangedImpact`, `MeleeCombat`, `ExplosionImpact`, `DamageTaken`, `StateTransition`, `Event` (étourdissement), `ItemUsed` ; `LogEntry_DamageResult` et `DamageResult.AssociateWithLog` (parties touchées, parties détruites, coup dévié) ; packs `Combat_*`, `DamageEvent_*`, `Transition_*`, `Maneuvers` et `combatLogRules`.
- **Vue abrégée** (`ShowInCompactView`, graine = numéro de l’entrée) : un tir sur quatre ; une balle qui touche une personne ou sa cible toujours, une balle perdue 0,25 divisé par la longueur de la rafale ; un coup de mêlée qui porte toujours, un coup manqué, esquivé ou dévié une fois sur deux ; le reste toujours.
- **Onglets** : `ITab_Pawn_Log` (630 × 510, cases à 60, 330 et 445), `ITab_Pawn_Log_Utility.GenerateLogLinesFor` (300 lignes, les plus récentes d’abord, interactions à leur place entre les coups, espace de 20 autour d’un combat), `InteractionCardUtility.DrawInteractionsLog` (12 entrées, transparence après 7 500 tics), `LogEntry.IconFromPOV`, `ClickedFromPOV`, `GetTipString`.

Les règles françaises sont écrites pour Elsewhere : ni traduites mot à mot, ni reprises du texte français de Ludeon.

## Sauvegarde

- Nouveau champ à la racine de la campagne : `battleLog653` (combats, entrées, fiche courte de chaque participant : nom, genre, espèce ou modèle, faction, niveaux de tir et de mêlée). Une entrée tient en quelques clés d’une lettre : numéro, date, sorte, qui, contre qui, arme, outil, parties. Aucune phrase n’est écrite.
- Une interaction garde en plus le genre de chacun (`initiator653`, `recipient653`), pour rester bien accordée quand la personne est partie.
- Ces champs sont refusés sous 653, contrôlés strictement à partir de 653 et retirés par `asOldSchema`.

## Code

- `src/sim/battle-log-653.ts` : registre des combats, écriture d’une entrée, contrôle de la sauvegarde. Il est appelé d’une ligne aux vrais endroits de la simulation : tirs (colons, pillards, tourelles, mécanoïdes, artilleurs), arrivée des projectiles, coups de mêlée, explosions et flammes, feu, toits, pièges à pointes, tornades, rayon orbital, étourdissements, lances psychiques, chutes et morts.
- `src/sim/log-interactions-fr-653.ts`, `log-combat-fr-653.ts`, `log-words-fr-653.ts` : les règles. `log-text-fr-653.ts` : articles, élisions, contractions, genre des mots. `log-phrases-653.ts` : assemblage des symboles d’une entrée. `verse-grammar.ts` : résolution du genre et règles compilées une fois par pack.
- `src/sim/pawn-log-653.ts` : lignes d’un onglet. `src/bridge/pawn-log-reply-653.ts` et `pawn-log-wire-653.ts` : demande `pawn-log` du Worker. `src/ui3d/native-pawn-log-653.ts` : copie gardée par l’onglet.
- Supprimés : le lecteur par mots-clés de l’onglet Journal (`src/ui/journal-inspection.ts`, `personalJournalEvents`) et les lignes « dernière interaction » de l’ancien dossier. Les bulles au-dessus des personnes lisent encore la liste d’événements.
- Page des règles : `humeur.journal-interactions` et `combat.journal-combats`.

## Coût

- Une écriture par événement, aucun passage par tic. Le combat actif d’une personne est retrouvé dans un index.
- Rien n’est ajouté à ce qui est envoyé à l’affichage. Un onglet ouvert demande ses lignes au Worker une fois, puis au plus une fois par seconde tant que le temps avance ; si rien n’est nouveau, la réponse tient en une marque.
- Une phrase de combat se compose en 0,1 ms environ, une interaction en 0,05 ms, une seule fois par entrée (mesure isolée du moteur, sans affichage).
- Les phrases n’utilisent jamais le tirage du monde.

## Adaptations

- Le journal est borné à 3 000 entrées ; Core n’a pas de limite dans un très long siège. Les plus anciennes partent d’abord.
- Une entrée qui ne concerne personne (une tourelle qui touche un mur) n’est pas gardée : aucun onglet de Core ne la montre.
- Le titre d’un combat suit ses participants à l’instant de l’affichage ; Core le fixe la première fois qu’on le lit.
- Deux règles de Core qui ne servent jamais (`[injured]`, `target_part_destroyed_count`) ne sont pas reprises.

## Écarts restants

- **Partie RimWorld importée** : les interactions sont reprises avec leurs participants, le journal de combat commence vide (`battleLog` non lu).
- Un abri n’est nommé que lorsque la balle y a été tirée ; Core nomme aussi celui qui a seulement gêné le tir.
- Une explosion de mousse n’a pas d’auteur.
- La manœuvre qui jette de la terre dans les yeux n’existe pas encore dans le jeu.
- Le surnom d’une personne importée n’est pas coloré dans le journal : l’affichage ne reconnaît que les noms complets.
- Les crises mentales ne sont plus dans le journal personnel, comme dans Core ; elles restent dans les lettres, les messages et les bulles.

## Vérification à l’écran

Vu dans l’application le 22 décembre, son coupé, sur une petite partie préparée avec un vrai combat au revolver : onglet Journal (titre du combat, phrases, pictogrammes, trois cases, « Tout afficher » qui ajoute tirs et balles perdues, info-bulle d’ancienneté, bouton de copie) et onglet Social (relations, puis interactions en phrases). Pas vus à l’écran : l’onglet d’un animal et celui d’un mécanoïde (contrôlés par test), le clic d’une ligne vers l’autre personne, une grande colonie importée.

## Tests

Lancés par petits groupes sur une copie propre du contenu livré, typage compris :

- Nouveaux : `battle-log-653` (vrai combat au revolver, fusion et fin des combats, bornes, sauvegarde, rechargement, rejeu identique, refus sous 653), `log-phrases-653` (toutes les règles résolues, accords, élisions, phrase stable), `pawn-log-653` (lignes, vue abrégée, demande du Worker, animal et mécanoïde, partie importée).
- Domaine : histoire (407, 408), interactions, apprivoisement et dressage, prison, tirs, mêlée, explosions, feu, toits, pièges, mécanoïdes, raids, anatomie, onglets, dossiers, fiche d’information, transport de l’interface, registre des personnes, pont et reprise, validation finale des migrations : verts.
- Adaptés : les contrôles qui renumérotent une partie courante à la main retirent aussi le journal de combat (`manhunter-on-damage-348`, `thoughts-634`, `crawl-649`) ; `native-tab-cards`, `native-info-card`, `colonist-inspector`, `mental-crises-presentation-v211`, `pawn-journal-bubbles`, `history-407` et trois parcours d’intégration suivent les nouveaux onglets. `journal-inspection-v129` est retiré avec le lecteur qu’il testait.
- Échecs présents sans ce lot : `raid-drifter-529` (deux cas, même échec sur la version précédente), `rules-page` (une valeur inutilisée de la règle des comptoirs, lot 654).
- Pas conclus : deux cas de `mechanoid-water-raid-481` ont dépassé leur minuteur sur une machine très chargée, comme déjà noté pour ce fichier. Parcours d’intégration non rejoués, passe rapide et garde de performance non lancées.
