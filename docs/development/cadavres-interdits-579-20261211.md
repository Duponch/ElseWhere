# Schéma 579 — cadavres interdits hors de la zone domestique, comme RimWorld (11 décembre 2026)

Suite du [lot 578](zone-domestique-auto-578-20261211.md), qui donnait à Elsewhere l’extension automatique de la zone domestique de Core et signalait le cadavre interdit hors de cette zone.

## Ce qui change

Dans Core, à la mort d’une personne ou d’un animal présent sur la carte, le corps est posé sur sa case (ou la case libre la plus proche), puis `Pawn.Kill` appelle `SetForbiddenIfOutsideHomeArea` : il est **interdit si cette case est hors de la zone domestique**. Trois exceptions, toutes pour les animaux : la bête tuée par son chasseur (`HuntJobUtility.WasKilledByHunter`), la bête désignée pour la chasse et la bête désignée pour l’abattage (`ShouldBeSlaughtered`) restent autorisées, puisque la colonie voulait les emporter.

Elsewhere fait de même :

- le corps d’une personne (colon, visiteur, pillard, prisonnier) devient un cadavre au sol à sa mort ; hors de la zone domestique, il est interdit ;
- le corps d’un animal devient une dépouille au sol ; hors de la zone domestique, elle est interdite, sauf si l’animal était désigné pour la chasse, visé par un chasseur ou à abattre. La désignation de chasse d’une bête morte est gardée jusqu’à ce que son corps soit posé, pour que cette exception tienne même quand le corps attend une case libre ;
- le bouton « Autoriser » de l’inspection, ou l’ordre « Autoriser » sur un rectangle, rend le cadavre utilisable, comme dans Core.

Ce qu’un cadavre interdit empêche, comme dans Core :

- **l’inhumation** : un colon ne porte plus vers une tombe un cadavre interdit (`HaulAIUtility`, refus « Cette dépouille est interdite. », aussi pour un ordre donné à la main) ; il s’arrête s’il est interdit avant d’être ramassé ;
- les autres usages respectaient déjà l’interdiction : transport vers une zone de stockage, boucherie et crémation (ingrédients des factures), dépouillement désigné, colon affamé qui mange un cadavre ;
- **les animaux de la colonie ne mangent plus une nourriture interdite** (`ForbidUtility.CaresAboutForbidden` : un animal de la faction du joueur se soucie de l’interdiction, sauf pris de folie) : cadavre, viande, croquettes, foin. Les bêtes sauvages et les bêtes de bât d’une caravane marchande n’en tiennent pas compte, comme dans Core. Écart corrigé au passage : depuis l’interdiction des objets (schéma 256), un chien de la colonie mangeait des croquettes ou un repas interdits.

- **le dépouillement** : l’ordre « Dépouiller » du menu reste proposé pour un corps interdit et l’autorise, comme `FloatMenuOptionProvider_Strip` de Core ; s’il est de nouveau interdit pendant le trajet, un colon non mobilisé s’arrête (`FailOnDespawnedNullOrForbidden`), un colon mobilisé continue (`CaresAboutForbidden` est faux pour lui). Écart corrigé au passage : depuis le schéma 351, tout ordre direct ignorait l’interdiction pendant le trajet, mobilisé ou non.

## Défaut corrigé au passage : le repas du gardien sur le lit du prisonnier

Depuis au moins le schéma 578, **la campagne « prison » ne pouvait plus être sauvegardée** au 61ᵉ jour (« Conflicting service reservation ») : un gardien qui apportait un repas à un prisonnier choisissait comme lieu de dépôt la case la plus proche du prisonnier, son propre coin pour dormir, où le prisonnier s’est couché. Deux pions tenaient alors la même case de service. Dans Core, ce lieu vient de `RCellFinder.SpotToChewStandingNear` → `SpotToStandDuringJob`, qui écarte toute case qu’un autre pion tient comme destination (`pawnDestinationReservationManager`). Elsewhere écarte désormais les cases de service réservées par un autre pion et les cases de lit (un dormeur s’y couche). Règle prospective (schéma 579) : une ancienne partie rejouée au schéma 578 garde l’ancien choix. La campagne « prison » repasse entièrement (préflights, capture, soins, recrutement et quatre personnes après le jour 42).

## Compatibilité

Migration du schéma 578 par le seul numéro : rien n’est interdit rétroactivement ; la règle vaut pour les morts suivantes. L’inhumation et les animaux de la colonie respectent l’interdiction à partir du schéma 579 (un cadavre interdit à la main dans une partie plus ancienne est aussi concerné une fois la partie migrée).

## Contrôles

- `tests/corpse-forbid-579.test.ts` (3 cas) : cadavre humain posé hors de la zone domestique interdit, dans la zone autorisé, inhumation refusée tant qu’il est interdit puis possible une fois autorisé ; dépouille animale interdite hors de la zone, autorisée dans la zone, à abattre ou désignée pour la chasse ; animal de la colonie qui laisse des croquettes interdites, bête sauvage qui les mange, partie du schéma 578 inchangée ; sauvegarde valide et rechargée à l’identique à chaque fois.
- `tests/warden-food-spot-579.test.ts` (2 cas) : prisonnier debout sur son coin pour dormir ; au schéma 579 le repas n’est jamais déposé sur un lit ni sur une case tenue par un autre pion, la partie reste valide jusqu’au repas ; au schéma 578 l’ancien choix (le coin pour dormir) est reproduit.
- `tests/strip-351.test.ts`, nouveau cas : l’ordre « Dépouiller » autorise le corps interdit ; interdit de nouveau pendant le trajet, le colon non mobilisé s’arrête, le colon mobilisé dépouille.
- Oracles mis à jour : les fixtures où une personne ou une bête meurt hors de toute zone domestique (funérailles, crémation, boucherie humaine, transport de dépouille, colon affamé, dépouillement désigné, deuil) représentent désormais un joueur qui a autorisé le corps, par l’ordre « Autoriser » réel quand le test passe par le jeu (`tests/scenarios/corpse-permission-579.ts`), en retirant seulement le drapeau posé à la mort sinon. Aucune assertion métier retirée.
- Régression ciblée de 474 fichiers (2 910 cas) avant ces corrections : 36 échecs, dont 30 dus à la nouvelle règle (corrigés comme ci-dessus), un dépassement de minuteur sous charge (`food-preservation`, vert seul), la campagne « prison » (défaut du gardien, corrigé) et quatre anciens échecs identiques sur le commit précédent (`weather-energy` : éolienne, deux cas de `ship-reactor-mech-v451`, `ship-reactor-migration-v451`), non liés à ce lot.
- Seconde régression, 303 fichiers (2 592 cas) qui créent des morts ou des cadavres et que la première liste ne couvrait pas : deux tests de prédation dont la proie tuée hors de la zone domestique est maintenant interdite (corrigés comme ci-dessus), deux dépassements de minuteur sous charge (`outdoors-need-359`, `rws-assist-colony-482`, verts seuls) et deux anciens échecs identiques sur le commit précédent : `habitat-apparel-natural` (joueur scripté) et la conservation de la nourriture de `simulation.test.ts` (10 unités de nourriture non comptées au tick 2 736 de la colonie 42, enquête en cours).
- Relectures ciblées après les corrections du gardien et du dépouillement : 74 fichiers des domaines prison, gardien, dépouillement, inhumation, crémation, boucherie, deuil, chasse, abattage, prédation, cadavres, tous verts. Campagnes « prison » (préflights, J42 → recrutement et quatre personnes) et « Atterrissage » (24 jours) vertes.

## Performances

Garde du lot (`node scripts/perf-guard.mjs`, Yes, référence fixe, alternance A B B A) : ×1 −0,4 %, ×6 −1,4 %, verdict « ok » à chaque vitesse. Machine chargée par trois études parallèles et une simulation du siège : l’alternance compense une charge constante, pas un pic.

## Restent signalés

- Conservation de la nourriture de `simulation.test.ts` (colonie 42, 10 unités non comptées au tick 2 736), rouge déjà au schéma 578 : enquête en cours, défaut du jeu ou oracle à établir.
- Équipement Core des naissances restantes (captif qui veut rejoindre, quêtes, caravanes étrangères, colons de départ) et âges de génération propres à chaque type : étude en cours pour le lot suivant.
- `habitat-apparel-natural` : joueur scripté (un blessé meurt sans soins après le 23ᵉ raid), inchangé.

## Publication

Publié le 11 décembre à la demande de Saf : commit `88f83beb0`, déploiement Cloudflare `e81d6681` à la place de `0efb0bfb`, copie propre par `git archive`, typage et build verts, 80 contrôles d’octets identiques sur le site et sur le déploiement.
