# Quêtes proposées et choix de récompense comme Core (schéma 611)

Lot du 14 décembre, confié à l’agent des quêtes. Il reprend le travail arrêté au [schéma 609](quetes-proposees-recompenses-20261213.md) : une quête de Core qui n’est pas acceptée d’office est d’abord **proposée**, avec une échéance d’acceptation ; le joueur l’accepte en choisissant sa récompense, ou la laisse expirer. Le lot traite le [camp de bandits](camp-bandits-quete-20261213.md), la seule quête naturelle d’Elsewhere qui soit dans ce cas sans l’être déjà.

## Ce que fait Core (1.6.4871)

Classes lues : `QuestGen.Generate` et `QuestGen.InitializeQuestGen` (l’échéance d’acceptation est tirée avant tout nœud du script), `Quest` (`State`, `Accept`, `SetDismissed`, `QuestTick`, `acceptanceExpireTick`, `TicksUntilExpiry`), `QuestUtility.SendLetterQuestAvailable` et `GenDate.ToStringTicksToPeriod`, `MainTabWindow_Quests` (bouton « Accepter pour », valeur totale des choix, masquer et rétablir), `QuestPart_Choice` (`Choose`, `PreventsAutoAccept`), `QuestNode_GiveRewards`, `QuestGen_Rewards.GiveRewards`, `RewardsGenerator` (`Generate`, `DoGenerate`, `GenerateThingReward`, `GenerateSocialReward`, `TryGenerateNonRepeatingRewards`, `MarketValueFillers`), `Reward_Items`, `Reward_Goodwill`, `Reward_Pawn`, `Reward_CampLoot`, `Difficulty.EffectiveQuestRewardValueFactor`, `QuestTuning.PopIncreasingRewardWeightByPopIntentCurve`, `QuestPart_SpawnWorldObject`, `TileFinder.TryFindPassableTileWithTraversalDistance`, `Faction.TryAffectGoodwillWith`. Données : `QuestScriptDefs/` (les champs `autoAccept` et `expireDaysRange` de chaque script).

- **Quêtes proposées.** Parmi les quêtes de Core sans extension, seules trois ne sont pas acceptées d’office : le camp de bandits (`OpportunitySite_BanditCamp`, 4 à 8 jours pour accepter), la demande commerciale (`TradeRequest`, 4 à 8 jours) et la personne poursuivie (`ThreatReward_Raid_Joiner`, 0,3 jour). La cache d’objets, le réfugié blessé, les pourparlers, le prisonnier qui veut rejoindre, le gisement du scanner, le vaisseau d’évasion, les capsules de réfugié et le voyageur sont acceptés d’office, comme dans Elsewhere.
- **Offre.** L’échéance `TicksGame + expireDaysRange × 60 000` est tirée en premier. Une offre non acceptée n’existe pas sur la planète. À l’échéance, la quête passe à « l’offre a expiré » sans lettre. Le joueur peut masquer une offre (elle passe dans l’historique, son délai continue) puis la rétablir.
- **Lettre.** « Quête disponible : nom » : une nouvelle quête est disponible, son nom, et le délai pour l’accepter (heures sous un jour, jours sinon, arrondis sans décimale).
- **Acceptation.** Le bouton « Accepter pour » d’un choix appelle `QuestPart_Choice.Choose` (les autres choix sont retirés) puis `Quest.Accept`, qui pose le camp sur la planète et lance le délai de 12 à 28 jours. Si sa case est prise, le camp va sur une case libre à 50 pas au plus, tirée selon `Near` (poids 1 − (d − 1) / 49,01).
- **Récompenses.** Valeur × `EffectiveQuestRewardValueFactor` = 1 / clamp(facteur de menace, 0,3, 10) (Paisible 0,3, Classique 0,6, Rude et au-delà 1), au moins 250. Trois choix pour une quête à accepter, un seul si le demandeur est hostile. Premier choix social (bonne volonté), puis des choix d’objets seuls dont le premier objet diffère des choix précédents (dix essais au plus), doublons retirés. `DoGenerate` : objets seuls 0,3, social seul 0,3 (jamais pour un demandeur hostile), sinon part des objets tirée entre 0,3 et 0,7 ; objets d’abord 0,65 ; un reste d’au moins 600 passe à l’autre récompense ; un reste d’au moins 200 est complété par argent, or, uranium, jade ou plastacier (au moins 15 unités). Récompense d’objets (poids 3) ou personne (poids de la courbe [(0 ; 0,05), (1 ; 1), (3 ; 2)] de l’intention de population) ; la personne arrive à pied une fois sur deux, sinon en capsule. Bonne volonté : courbe [(100 ; 10), (500 ; 15), (1 000 ; 20), (2 000 ; 35), (5 000 ; 50)], arrondie au hasard, bornée à 100 − bonne volonté, rien au-dessus de 92, plus la moitié de l’hostilité pour un demandeur hostile. Le butin du camp s’ajoute à chaque choix ; le choix de bonne volonté est montré en dernier.
- **Paiement.** À la victoire : les objets et la personne arrivent avec la lettre « Paiement reçu » ; la bonne volonté seule ne donne qu’un message.

## Ce qui change pour le joueur

- Un camp de bandits n’apparaît plus d’office sur la planète. Une lettre « Quête disponible » l’annonce, et l’onglet Quêtes (« Disponibles ») montre sa description, le délai d’acceptation, et jusqu’à trois récompenses au choix avec leur valeur totale : des objets (complétés par un métal précieux), une amélioration des relations avec la faction qui demande, ou une personne qui rejoindra la colonie ; chaque choix comprend le butin du camp.
- « Accepter pour » pose le camp sur la planète et lance son délai de 12 à 28 jours à partir de l’acceptation. Sans réponse en 4 à 8 jours, l’offre expire et passe dans l’historique. « Masquer la quête » la range dans l’historique sans arrêter son délai ; « Rétablir la quête » la ramène.
- La récompense choisie est rappelée dans le dossier du camp accepté et livrée à la victoire : objets en capsules, relations améliorées, personne qui arrive à pied par le bord de la carte ou au point de largage.
- La valeur des récompenses dépend de la difficulté comme dans Core : plus généreuse en Paisible et en Classique.
- Une cache d’objets ou un camp dont la récompense contenait un gilet pare-balles rendait la partie impossible à sauvegarder (depuis le lot 418) ; c’est corrigé pour toutes les parties.

## Anciennes parties

Le format change (offres, récompense choisie, lettre liée à une offre) : schéma 611. Une partie plus ancienne garde ses camps déjà acceptés, avec leurs objets, payés comme avant ; aucune offre n’est inventée. Les camps nés après le chargement suivent les nouvelles règles. Une sauvegarde antérieure au schéma 611 qui contiendrait une offre, une récompense choisie ou une lettre liée à une offre est refusée.

## Code

- `src/sim/quest-rewards-611.ts` (nouveau) : `generateQuestRewards611`, réécriture de `QuestGen_Rewards.GiveRewards` et `RewardsGenerator` (ordre des tirages, arithmétique en simple précision, courbes et seuils de Core).
- `src/sim/bandit-camp-offer-611.ts` (nouveau) : offre (`BanditCampOffer611`), facteur de difficulté, tirage des récompenses du camp (personne née comme un réfugié de Core), acceptation et déplacement selon `Near`, masquer et rétablir, expiration, commandes `bandit-camp-accept` et `bandit-camp-dismiss`, lettre, description, textes des récompenses, paiement de la bonne volonté et de la personne.
- `src/sim/bandit-camp-offer-save-611.ts` (nouveau) : validation stricte des offres et de la récompense choisie.
- `src/sim/bandit-camp-411.ts` : à partir de 611, échéance tirée d’abord, offre au lieu du site, paiement des choix.
- `src/sim/world-sites-runtime-263.ts`, `world-sites-save-263.ts`, `world-sites-state-263.ts`, `letters-352.ts`, `engine.ts`, `types.ts`, `natural-quests-446.ts` : offres dans le registre des sites, lettre « Quête disponible » liée à l’offre, commandes, intention de population partagée.
- `src/ui3d/native-panels.ts`, `src/main.ts` : dossier de l’offre dans l’onglet Quêtes, récompense choisie dans le dossier du camp, lien de la lettre vers le dossier.
- `src/sim/apparel-save.ts` : un vêtement peut être tenu par un site de la planète ; `src/sim/peace-talks-save-293.ts` : le registre des sites accepte ses offres.
- `src/rules/domains/world.ts` : règles « Quête du camp de bandits » et « Récompenses de quête au choix ».

## Tests

`tests/quest-rewards-611.test.ts` (tirages et choix sur un flux écrit à la main), `tests/bandit-camp-offer-611.test.ts` (offre, lettre, acceptation, déplacement, masquer, expiration, commandes, paiement), `tests/bandit-camp-offer-save-611.test.ts` (sur la vraie campagne des demandes commerciales : sauvegarde et rechargement, refus strict sous 611, ancienne partie migrée sans offre, onglet Quêtes et vraie commande), `tests/bandit-camp-quest.test.ts` adapté (le camp est d’abord proposé ; le chemin d’avant 611 est gardé), `tests/rules-page.test.ts`.

## Ce qui reste partiel ou absent

- **Demande commerciale** : déjà proposée avec ses choix depuis le lot 284, mais ses récompenses gardent leur adaptation (`draftTradeRequestRewards284`) au lieu de `RewardsGenerator` ; une personne en récompense y demanderait un nouveau format.
- **Préférences de récompense** (refuser la bonne volonté ou la faveur royale, fenêtre de Core) : absentes ; la faveur royale n’existe pas sans Royalty.
- **Personne en capsule** : elle apparaît au point de largage sans capsule ; la personne suit le constructeur de personnes d’Elsewhere (âge, histoire, traits, équipement de réfugié), pas `PawnGenerator` mot pour mot.
- **Déplacement** : une caravane sur la case annoncée ne fait pas déplacer le camp (Core compte tout objet de la planète) ; le tirage du déplacement suit un flux privé, pas `Rand`.
- **Tirages** : les récompenses suivent l’ordre de Core sur le flux de la quête d’Elsewhere, pas le flux global de Core.
- **Quête acceptée** : Core permet aussi de masquer une quête en cours ; ici seule une offre se masque.
- **Lettres de paiement** : Core envoie une lettre par partie (capsules, arrivée de la personne) ; Elsewhere en envoie une seule.
- **Test d’essai** (`TestRun` de `CanRun`) avant de proposer une quête : non rejoué.

Publié le 15 décembre 2026 avec les lots 611 à 616 : commit `698738d7d`, déploiement Cloudflare `07f9b08d`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −2,9 %, ×6 +2,4 %, verdict « ok » aux deux vitesses avec deux paires.
