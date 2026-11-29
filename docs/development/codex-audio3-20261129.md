# Grillons nocturnes et bruitages de Yes — 29 novembre 2026

## Devis avant génération

L’API d’abonnement et la clôture du lot précédent concordent à **2 758 crédits**. La réserve est de **1 000**, soit au plus **1 758 crédits** pour ce lot. Avant chaque appel payant, la garde retient le plus petit solde entre l’API et le journal des reçus. Le modèle est `eleven_text_to_sound_v3`, deux prises par effet. Le devis utilise le tarif constaté de ce compte, autour de 5,5 crédits/s, et la garde par appel utilise **40 crédits/s**, arrondis au supérieur. [Tarif et modèle](https://elevenlabs.io/docs/overview/capabilities/sound-effects)

| Ordre | Famille et priorité | Estimation |
| --- | --- | ---: |
| 1 | Grillons. Deux fonds continus doux de 26 s, puis huit motifs isolés de 1,1 à 2,05 s, avec rythmes et distances variés | ≈ 420 crédits |
| 2 | Quotidien à portée d’oreille. Nettoyage de terre, liquide et débris, vent de brouillard, télévision et scanners lorsque l’état est observable | ≈ 180 à 300 crédits |
| 3 | Travaux confirmés. Taille de blocs, couture, réparation, soins, fin de pose de toit, désinstallation et transitions des établis. Vérifier les déclencheurs et la disponibilité de chaque phase avant achat | ≈ 160 à 280 crédits |
| 4 | Interface. Confirmation de tâche, annulation, changement de carte et ouverture de dialogue lorsqu’ils correspondent à une transition précise | ≈ 40 à 90 crédits |
| 5 | Combat ou incidents fréquents de Yes si un signal existe. Compléter les impacts et tirs représentés, puis les événements plus rares | Jusqu’au solde autorisé |

Le relevé Yes sert de point de départ. Les lignes où un son existe déjà seront corrigées avant achat, notamment les capsules, messages, quêtes et portes. Les variantes de nettoyage et le vent de brouillard sont des substitutions génériques dans le relevé. Seuls les effets avec un déclencheur exploitable passent au devis détaillé. La réserve peut arrêter le lot avant la fin de cette liste.

## Devis détaillé du deuxième lot, avant ses appels

Après les grillons, le solde de **2 338 crédits** concorde entre le journal et l’API. Le lot prioritaire comporte **33 effets**, deux prises chacun, pour **environ 689 crédits**. Il suit l’ordre nettoyage, météo et appareils en cours d’utilisation, phases de travail, désinstallation et armement, prises en main et réverbérations d’armes, puis annulation de mode. Les boucles après les grillons ont des prises de 9 à 18 s. SoundDefs visées dans l’ordre des appels.

Interact_CleanFilth_Dirt, Interact_CleanFilth_Fluid, Interact_CleanFilth_Scattered, Ambient_Wind_Fog, Television_Ambience, ScannerGroundPenetrating_Ambience, Interact_Repair_Start, Tend_Start, Finish_Wood, Finish_StoneBlock, Tailor_Start, Machining_Stop, Brewing_Start, Brewing_Stop, Smelt_Start, Smelt_Stop, Sculpt_Start, Sculpt_Stop, Crematorium_Stop, Roof_Start, Roof_Finish, ThingUninstalled, TrapArm, Interact_Revolver, Interact_Autopistol, Interact_Rifle, Interact_SMG, Interact_Shotgun, Interact_ChargeLance, GunTail_Light, GunTail_Medium, GunTail_Heavy, CancelMode.

## Intégration et coût en jeu

Le fond de grillons dure **26,55 s** en mono. Le raccord circulaire de 950 ms est construit avant encodage et son saut mesuré après décodage est de −55,14 dBFS. Le centre du spectre du fond est à 1,12 kHz. Les huit motifs isolés ont des rythmes et des distances distincts et un centre spectral de 1,8 à 3,3 kHz après adoucissement. Le fond démarre à un point aléatoire. Un seul minuteur choisit un cri différent du précédent, avec variation de hauteur, de position stéréo et de niveau. Des intervalles de 7,5 à 15,7 s sans cri baissent aussi le fond. La nuit, le biome et la température restent gouvernés par les courbes Core existantes. Les prises g1122 et g1127 restent archivées. Le bouton « Écouter l’ambiance nocturne » partage le même moteur de dispersion avec le jeu.

Les bruitages de Yes suivent l’état joué. Le nettoyage lit la salissure ciblée au moment où le geste sonne. Le téléviseur joue pendant le visionnage et le scanner pendant l’activité signalée par sa dernière opération. Le vent de brouillard suit les deux météos Core qui le déclarent. Les phases de travail suivent la progression et l’arrêt du travail, y compris les interruptions prévues par les SoundDefs. Le rangement d’un meuble vérifie son passage dans les objets emballés. La prise en main vérifie le propriétaire de l’équipement, et la réverbération suit les tirs déjà confirmés.

Aucun parcours ajouté par image et aucun changement graphique, de simulation ou de schéma. Le jeu utilise au plus une piste de cri en plus du fond, sous le plafond existant de quatre ambiances continues. Les temporisations s’arrêtent à la disparition du fond, à la pause, au masquage ou à la coupure des effets. La liste des téléviseurs regardés est mémorisée par instantané, et le scanner se lit sur sa structure. Les 42 masters pèsent 925 Ko. Tout le groupe des grillons décodé occupe environ 7,57 Mio à 48 kHz et les fichiers du lot environ 20,34 Mio si tous sont décodés. Le cache de 32 Mio, le chargement à la demande et ses bornes d’éviction restent le budget total. Ces coûts sont estimés d’après les chemins exécutés et les fichiers. [Mesures PCM](../../scripts/audio/pcm-balance-cr1129.json)

## Relevé et limites

Le relevé mis à jour compte **165 équivalents, 171 substitutions et 69 lignes sans équivalent**. Les 32 raccordements de Yes se cumulent avec 33 lignes rectifiées grâce aux sons existants. Certaines lignes décrivent des usages partagés de la même SoundDef. La prise en main de la lance de charge est disponible dans le catalogue. La vérification de l’importeur et de l’équipement a confirmé que le Lancer possède une arme intrinsèque, hors des équipements manipulables. Les phases de mortier, le scanner à longue portée, plusieurs voix mécanoïdes, les gestes d’interface secondaires et l’usage spécifique de médicaments techniques restent ouverts. Le choix des prises repose sur leurs mesures. L’essai du lecteur valide le fonctionnement du mélange, et la perception du raccord et des timbres reste une appréciation à l’écoute. [Couverture de Yes](../../scripts/audio/yes-coverage-20261129.json)

## Dépense constatée

**84 prises, 1 112 crédits**. Les grillons ont coûté 420 crédits et les bruitages de Yes 692. Le solde réel est passé de **2 758 à 1 646 crédits**. La dernière lecture immédiate affichait encore 1 649. L’API a ensuite confirmé 1 646, le même solde que le journal des en-têtes. La colonne de droite retrace les soldes cumulés du journal. [Journal de génération](../../scripts/audio/generation-log.json)

| Effet | Crédits | Solde suivi avant → après |
| --- | ---: | ---: |
| `ambient.night-insects` | 286 | 2 758 → 2 472 |
| `ambient.cricket-pair` | 12 | 2 472 → 2 460 |
| `ambient.cricket-triplet` | 14 | 2 460 → 2 446 |
| `ambient.cricket-trill` | 20 | 2 446 → 2 426 |
| `ambient.cricket-ticks` | 12 | 2 426 → 2 414 |
| `ambient.cricket-distant` | 18 | 2 414 → 2 396 |
| `ambient.cricket-broken` | 18 | 2 396 → 2 378 |
| `ambient.cricket-slow` | 22 | 2 378 → 2 356 |
| `ambient.cricket-tremolo` | 18 | 2 356 → 2 338 |
| `cleaning.dirt` | 10 | 2 338 → 2 328 |
| `cleaning.fluid` | 10 | 2 328 → 2 318 |
| `cleaning.scattered` | 10 | 2 318 → 2 308 |
| `weather.wind-fog` | 198 | 2 308 → 2 110 |
| `recreation.television` | 132 | 2 110 → 1 978 |
| `machine.ground-scanner` | 98 | 1 978 → 1 880 |
| `work.repair-start` | 6 | 1 880 → 1 874 |
| `medical.tend-start` | 8 | 1 874 → 1 866 |
| `work.wood-stop` | 8 | 1 866 → 1 858 |
| `work.stone-stop` | 8 | 1 858 → 1 850 |
| `work.tailor-edge` | 6 | 1 850 → 1 844 |
| `work.machining-stop` | 10 | 1 844 → 1 834 |
| `work.brew-start` | 8 | 1 834 → 1 826 |
| `work.brew-stop` | 8 | 1 826 → 1 818 |
| `work.smelt-start` | 10 | 1 818 → 1 808 |
| `work.smelt-stop` | 10 | 1 808 → 1 798 |
| `work.sculpt-start` | 6 | 1 798 → 1 792 |
| `work.sculpt-stop` | 8 | 1 792 → 1 784 |
| `work.cremate-stop` | 10 | 1 784 → 1 774 |
| `work.roof-start` | 8 | 1 774 → 1 766 |
| `work.roof-stop` | 8 | 1 766 → 1 758 |
| `building.uninstalled` | 8 | 1 758 → 1 750 |
| `building.trap-arm` | 6 | 1 750 → 1 744 |
| `weapon.equip-revolver` | 6 | 1 744 → 1 738 |
| `weapon.equip-autopistol` | 6 | 1 738 → 1 732 |
| `weapon.equip-rifle` | 6 | 1 732 → 1 726 |
| `weapon.equip-smg` | 6 | 1 726 → 1 720 |
| `weapon.equip-shotgun` | 6 | 1 720 → 1 714 |
| `weapon.equip-lance` | 8 | 1 714 → 1 706 |
| `weapon.tail-light` | 14 | 1 706 → 1 692 |
| `weapon.tail-medium` | 18 | 1 692 → 1 674 |
| `weapon.tail-heavy` | 22 | 1 674 → 1 652 |
| `ui.cancel-mode` | 6 | 1 652 → 1 646 |
| **Total** | **1 112** | **2 758 → 1 646** |

## Vérification

Le typage TypeScript et 110 tests audio ciblés passent en groupes de trois fichiers avec un seul worker. Les tests vérifient notamment l’absence de répétition immédiate, les silences, l’arrêt du minuteur, les courbes nocturnes, le raccord et les empreintes des 42 fichiers. Les essais de travail couvrent les débuts, fins et reprises, et confirment l’absence de gestes pendant le déplacement. Dans Chrome, l’aperçu a joué le fond et un cri ensemble, puis s’est arrêté sans nouveau déclenchement. Les anciennes boucles sont restées hors des requêtes. Le navigateur a été fermé après le contrôle.
