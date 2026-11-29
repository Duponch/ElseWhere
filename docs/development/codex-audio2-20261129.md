# Sons de la colonie Yes et nouvelles musiques — 29 novembre 2026

## Relevé sans dépense

La colonie est en forêt tempérée, en été, par temps clair, avec Phoebe. Le relevé croise les animaux et leurs stades, 93 définitions de bâtiments, les factures et travaux actifs, les armes et tenues, la météo, l’interface et les incidents plausibles. Les 40 canards et 28 bisons utilisaient des voix de famille. Le tableau compte 108 équivalents, 163 substitutions et 134 lacunes avant le lot, puis 121, 154 et 130 après. Une même SoundDef peut figurer dans plusieurs familles. Le décodage des sols laisse 222 cases sans définition identifiée. [Table de couverture](../../scripts/audio/yes-coverage-20261129.json)

## Devis avant le premier appel payant

- Solde réel lu par l’API à l’ouverture, **7 390 crédits**, soit 28 de moins que le relevé précédent. Réserve de **2 700**, plafond du lot **4 700**, marge accessible à l’ouverture **4 690**.
- **13 effets × deux prises**, soit 26 appels `eleven_text_to_sound_v3`, durées de 0,52 à 1,05 s. Estimation sur le tarif observé du même compte, environ **105 crédits**. Garde par appel au tarif publié de 40 crédits/s arrondi au crédit supérieur, soit **742 crédits** si toutes les prises coûtaient ce maximum. Les cris courants passent en premier, puis voix de blessure et de mort, détente et recherche. [Tarif SFX](https://elevenlabs.io/docs/overview/capabilities/sound-effects).
- Après les effets, jusqu’à **six titres instrumentaux de 110 s** en `music_v2_5`, sur le tarif API de **755 crédits par titre** constaté trois fois sur ce compte. Ils couvrent printemps, nuit, travail, exploration calme, mélancolie et espoir. Estimation **4 530 crédits** pour six, garde de **800 crédits** à l’admission de chaque appel. [Modèle musical](https://elevenlabs.io/docs/overview/capabilities/music).
- À tarif observé, **4 635 crédits** pour l’ensemble et solde projeté de **2 755**. Si le coût réel des effets dépasse 115 crédits, ou si le solde continue de baisser, la garde peut limiter à cinq titres. Lecture réelle avant chaque appel, cumul des dépenses conservé même si l’API de solde publie avec retard. Les boucles d’insectes déjà payées restent à la charge du lot de transfert.

## Intégration et coût en jeu

Les voix des canards, bisons, chevaux et ânes utilisent les observations existantes. Les canards et bisons reçoivent aussi une voix de blessure et de mort. Les poussins gardent leur cri Core et les autres stades gardent leur réglage de hauteur et de volume. Les jeux émettent sur progression confirmée d’une activité en cours. Le billard joue à mi-coup, le poker suit l’intervalle Core et les jeux de lancer sonnent à la cible après un temps de vol estimé. Le lancement de recherche joue après acceptation de la commande. Les prises reprennent les niveaux relatifs des SoundDefs dans les limites du mix et les jeux sont limités à une voix par effet.

Un master par effet a été retenu sur les 26 prises selon la durée active, la saturation et le spectre. Le pipeline existant a produit les 13 MP3 calibrés. Les six musiques durent de 106,6 à 109,3 s après traitement, pour un catalogue de 19 titres dont 18 de carte. Les thèmes de printemps et d’automne restent admissibles toute l’année. Le titre de nuit et celui de travail suivent leurs créneaux. « Aube » reste le thème fixe de l’accueil. La page d’écoute affiche aussi les deux boucles d’insectes intégrées depuis `main`. Le plan de provenance a récupéré les 24 gains explicites omis au lot précédent, dont `building.collapse-wood`, d’après le manifeste publié. [Mesures PCM](../../scripts/audio/pcm-balance-yes1129.json)

Les voix dédiées remplacent des lectures existantes. Les jeux réutilisent l’observation des colons dans le Worker et cherchent le piquet ou l’anneau au moment d’un impact. Le mix garde le plafond de voix et le cache de 32 Mio avec chargement à la demande. Les 13 effets pèsent 135 Ko, soit environ 2,55 Mio une fois tous décodés en stéréo. Les musiques ajoutent 10,40 Mo sur disque et sont lues en flux avec deux lecteurs au maximum. Les six entrées supplémentaires ne sont parcourues qu’au choix d’un titre. Aucun parcours par image ni changement de rendu GPU, de simulation ou de schéma. Ces coûts sont estimés à partir des chemins exécutés et des fichiers décodés.

Les variantes de nettoyage, certains sons de phase des machines et mortiers, le vent de brouillard et plusieurs cris agressifs restent génériques ou manquants. La retombée des objets de détente suit une cadence de présentation, le moteur ne publiant pas leurs trajectoires décoratives. Le choix des prises repose sur des mesures PCM et les essais de lecture.

## Vérification

Le typage TypeScript et 125 tests ciblés passent, en trois groupes de trois fichiers avec un seul worker. Le test de publication reçoit le tableau d’événements requis par l’observateur existant. Les tests couvrent notamment les voix par stade, la progression des jeux, les doublons et relectures, les prises du catalogue, les titres et la conservation des boucles d’insectes.

Le pilote Chrome/WebGPU a capturé Les Éclaircies et ses options avant et après. L’écart visible se limite au compteur FPS, dont les valeurs instantanées varient avec la charge du PC. Le navigateur a joué « Aube » à l’accueil. L’attente d’un titre précis après chargement n’a pas abouti dans le délai du pilote. La rotation élargie est vérifiée par les tests de tirage. Dans `/sounds-review.html`, Chrome a listé les 13 effets et les deux boucles d’insectes, décodé l’effet de recherche au clic et lu chacun des six titres. Les gains du plan et les empreintes SHA‑256 des 19 fichiers publiés sont vérifiés.

## Dépense constatée

Les deux premiers titres ont été rapprochés du solde réel à la reprise. Le deuxième fichier était déjà écrit quand le processus s’est interrompu. Les contrôles ont retrouvé les deux masters distincts et un solde de **5 778**, cohérent avec 102 crédits d’effets et deux appels à 755. Les lectures brutes par appel restent dans les journaux. Les soldes intermédiaires des effets ci-dessous sont calculés avec les en-têtes de facturation, le compteur de l’abonnement se mettant à jour par lots. [Journal des effets](../../scripts/audio/generation-log.json), [journal des musiques](../../scripts/audio/music-generation-log.json)

| Effet ou titre | Crédits | Solde avant → après |
| --- | ---: | ---: |
| `animal.call.duck` | 8 | 7 390 → 7 382 |
| `animal.call.bison` | 10 | 7 382 → 7 372 |
| `animal.call.horse` | 12 | 7 372 → 7 360 |
| `animal.call.donkey` | 12 | 7 360 → 7 348 |
| `animal.hurt.duck` | 6 | 7 348 → 7 342 |
| `animal.death.duck` | 6 | 7 342 → 7 336 |
| `animal.hurt.bison` | 8 | 7 336 → 7 328 |
| `animal.death.bison` | 8 | 7 328 → 7 320 |
| `recreation.horseshoes` | 8 | 7 320 → 7 312 |
| `recreation.billiards` | 6 | 7 312 → 7 306 |
| `recreation.poker` | 6 | 7 306 → 7 300 |
| `recreation.hoopstone` | 6 | 7 300 → 7 294 |
| `ui.research-start` | 6 | 7 294 → 7 288 |
| Les premières pousses | 755 | 7 288 → 6 533 |
| Les fenêtres éteintes | 755 | 6 533 → 5 778 |
| La table de travail | 755 | 5 778 → 5 023 |
| Par le chemin creux | 755 | 5 023 → 4 268 |
| Les vergers sans voix | 755 | 4 268 → 3 513 |
| La clairière après pluie | 755 | 3 513 → 2 758 |
| **Total** | **4 632** | **7 390 → 2 758** |
