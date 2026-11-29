# Audit audio et sélection musicale du 29 novembre 2026

## Couverture sonore avant génération

Le [relevé Core 1.6.4871 rev590](../../scripts/audio/core-coverage-20261129.json) indexe les 591 `SoundDef`, leurs références dans les XML et les classes d’appel retrouvées. Il donne les identifiants Elsewhere et le nombre de prises déclarées pour chaque équivalent. Le catalogue local compte 197 événements, 488 prises actives et 843 MP3 sur disque, dont les versions historiques et de calibration.

| État dans Elsewhere | SoundDef Core |
| --- | ---: |
| Équivalent joué | 83 |
| Son partagé, mis en commun ou adapté | 200 |
| Couverture partielle | 32 |
| Équivalent sonore manquant | 216 |
| Mécanique absente ou hors périmètre jouable | 58 |
| Appel encore non retrouvé | 2 |

Les sons de travail, de lettres, de portes, de tir et d’animaux sont déjà assez présents, souvent avec des familles partagées. Les lacunes fréquentes concernent les capsules, destructions, chutes de toit, déclenchements de pièges, impacts distingués par matériau, messages, fins de quêtes et gestes d’interface. Le relevé détaille aussi les ambiances et les 61 animaux Core par stade et par geste. Elsewhere en représente 56. Poule, oie, vache, alphacastor et mouton n’ont pas de correspondance locale. La classification repose sur les définitions, leurs rattachements et le câblage lu. Elle ne mesure pas le niveau audible et le nombre de sons n’est pas un taux de fidélité par geste.

## Musique

Core boucle un `EntrySong` dédié. Sur la carte, `MusicManagerPlay` pondère par `commonality` après filtrage par danger, heure et saison. Il écarte les sept derniers titres, puis vide cet historique si le choix est épuisé. Le jour couvre strictement 20 à 70 % de la journée locale. Le seul titre Core saisonnier est `Ice_Shaman`, réservé à l’hiver avec un poids de 2. Les silences usuels vont de 85 à 105 s au calme et de 2 à 5 s sous menace.

Elsewhere partait systématiquement sur « Aube », premier titre de sa rotation de jour, et pouvait le conserver en entrant sur la carte. « Aube » est désormais le thème fixe en boucle de l’accueil après le premier geste navigateur. En colonie, le premier titre est tiré comme les suivants, avec pondération, titres libres ou horaires, et historique global des sept dernières lectures réussies. Si le catalogue admissible est épuisé, le titre le plus ancien redevient admissible en premier. Les silences sont tirés dans les plages Core et un titre calme peut finir malgré un changement d’heure. Le filtre hiver utilise la saison du calendrier local lorsqu’un titre saisonnier est publié. Elsewhere garde sa détection de menace locale, son fondu de 3,6 s et son délai de retour au calme de 8 s. Core emploie son propre calcul de danger et un autre fondu.

Core compte **42 SongDef** (35 calmes, 5 de tension, 1 d’accueil et 1 de générique), avec des fragments parmi les entrées de carte. La [bande originale officielle](https://store.steampowered.com/app/990430/RimWorld_Soundtrack/) compte 31 pistes. Le catalogue local en compte 10 (1 accueil, 7 calmes, 2 tension). Objectif proposé de 31 titres originaux, soit 21 ajouts dont les 3 ci-dessous.

## Vérification et coût

Le pilote privé Chrome/WebGPU compare l’accueil et Les Éclaircies en pause. Le témoin joue « Aube » sur les deux écrans. La correction garde « Aube » à l’accueil, puis charge « Clairière » lors du passage vérifié en colonie. Les PNG sont identiques. Les 68 tests ciblés passent, notamment sur les poids, l’historique, les cas saisonniers, la sortie de menace, les erreurs média et les délais. Le typage `tsc --noEmit` passe. Les captures se trouvent dans `tmp/ui-polish/audio-before/` et `tmp/ui-polish/audio-after/`.

Aucun travail par image ni changement GPU. Sur un instantané adopté, les parcours de menace et le calcul de l’heure existaient déjà. Le changement ajoute des comparaisons scalaires et le calcul saisonnier reste inactif pour le catalogue actuel. Les filtres et tirages travaillent sur au plus dix titres à une décision de lecture, avec sept entrées d’historique côté carte. Le passage accueil–carte libère le lecteur d’accueil puis charge le MP3 choisi en non bloquant. Cette requête est nouvelle si « Aube » aurait continué auparavant. Un fichier complet représente 5,39 à 6,50 Mo selon le titre. Le fondu entre titres de carte reste borné à deux lecteurs. Ces coûts sont estimés d’après les chemins exécutés. La simulation, le schéma et les fichiers sonores ne changent pas.

## Devis de génération

Le [plan JSON](../../scripts/audio/generation-plan-20261129.json) contient les prompts, durées, variations et coûts unitaires. Le 29 novembre, l’API a indiqué 10 000 crédits disponibles. SFX v3 (`eleven_text_to_sound_v3`) est chiffré à 40 crédits/s pour une durée explicite. Music v2.5 (`music_v2_5`) est estimé à environ 900 crédits/min selon le tarif affiché, à reconfirmer sur l’offre avant chaque lot. [Abonnement](https://elevenlabs.io/docs/api-reference/user/subscription/get), [SFX](https://elevenlabs.io/docs/overview/capabilities/sound-effects), [musique](https://elevenlabs.io/docs/overview/capabilities/music), [tarifs](https://elevenlabs.io/pricing).

| Lot | Contenu | Crédits estimés |
| --- | --- | ---: |
| Bruitages | 24 événements, 56 prises | 2 336 |
| Musique | Hiver, exploration et tension, 110 s chacun | 4 950 |
| **Total** | | **7 286** |
| **Solde projeté** | | **2 714** |

Ce devis a été accepté. La phase 1 n’a consommé aucun crédit.

## Phase 2

Les **24 bruitages** et **3 musiques** sont disponibles dans `/sounds-review.html`. Le filtre « Nouveautés de novembre » inclut ce lot et les lignes des nouveaux bruitages portent la date « 29 nov. ». Sur les 53 prises SFX livrées, une prise par événement a été retenue après comparaison du spectre, de la saturation et de la durée active. Le pipeline existant applique les trims, fondus et niveaux par famille. Les trois masters de 106 à 109 s sont réglés entre −27 et −25 dBFS RMS avant le mix global, avec une crête après gain limitée à −6 dBFS. [Mesures PCM](../../scripts/audio/pcm-balance-20261129.json)

Les deux sons de menu étaient les seuls à manquer à la reprise. Le fournisseur avait refusé les 0,45 s sans les facturer. Un seul nouvel essai de 0,5 s par son a livré les deux prises pour **6 crédits**. Les autres prises ont été reprises du disque.

Les sons suivent les transitions observées par le Worker et l’interface. Le journal confirme les effondrements et certains messages. Les capsules de fret et de raid utilisent leurs échéances et reçus. Les capsules initiales sonnent au sol et à l’ouverture. La corde, les geysers et les trois cris propres partent des états effectivement observés. La mêlée contre un bâtiment et l’impact d’un projectile sont distingués, avec lecture du matériau pour le projectile. Les fins de quête jouent sur changement confirmé de statut. La musique compte maintenant **13 titres**. « Aube » reste à l’accueil, « Hiver des vergers » est réservé à l’hiver avec le poids 2, « La route des sources » rejoint les titres calmes libres et « Derrière les palissades » rejoint les titres de tension.

Les nouveaux branchements travaillent pendant les observations confirmées. La recherche de structures disparues est conditionnée par le registre de destruction. Les geysers sont relus après mise à jour de leur état et les capsules de raid à la cadence du tick local. Le calendrier musical est mis en cache pour la journée civile de la carte. Les 24 SFX totalisent **0,33 Mo** de MP3 et **6,39 Mio** si tous sont décodés en même temps. Le cache de 32 Mio reste commun et le chargement à la demande est conservé. Les morceaux ajoutent **5,17 Mo** sur disque et sont lus en flux avec le plafond existant de deux lecteurs. Aucun nouveau parcours par image ni changement GPU.

Les deux boucles d’insectes du 27 novembre livrées par Saf sont actives et écoutables en boucle dans `/sounds-review.html`. L’import local a coûté 0 crédit. Les 106,67 crédits de génération ont été payés le 27 novembre. [Provenance](insectes-nuit-20261127.md) · [Calibration et contrôles](codex-insects-20261129.md)

Les effondrements utilisent le signal du journal quand il manque la position. Les disparitions ambiguës ne sont pas sonorisées comme des destructions. Le début de chute des capsules initiales déjà présentes à la première publication reste silencieux. Parmi les autres lacunes de l’audit figurent les phases de mortier, les gestes de jeu, les scanners, le vent de brouillard et d’autres voix d’espèces. La comparaison de prises est technique et l’écoute de Saf reste à faire.

Les 104 tests audio ciblés et le typage TypeScript passent. Les 27 MP3 publiés sont décodables et les mesures n’indiquent aucune saturation sur les prises SFX retenues. Dans Chrome/WebGPU muet, le build privé à tirage contrôlé a joué « Aube » à l’accueil et « La route des sources » sur Les Éclaircies. La page d’écoute a affiché les 24 prises du lot, décodé le son d’ouverture de menu au clic et joué chacun des trois titres.

### Dépense constatée

Les soldes intermédiaires ci-dessous sont reconstitués dans l’ordre des appels à partir des coûts facturés. Les lectures brutes avant et après chaque appel figurent dans les journaux. Le compteur d’abonnement est mis à jour par lots. Les trois lignes musicales ont été rapprochées des trois entrées d’analytique ElevenLabs à la seconde. Les lectures de solde d’ouverture et de clôture donnent 10 000 et 7 418. [Journal SFX](../../scripts/audio/generation-log.json), [journal musique](../../scripts/audio/music-generation-log.json), [analytique ElevenLabs](https://elevenlabs.io/docs/api-reference/analytics/workspace/usage).

| ID | Crédits | Solde avant → après |
| --- | ---: | ---: |
| building.collapse-wood | 21 | 10 000 → 9 979 |
| building.collapse-masonry | 24 | 9 979 → 9 955 |
| building.collapse-metal | 14 | 9 955 → 9 941 |
| building.roof-collapse | 18 | 9 941 → 9 923 |
| building.trap-spring | 8 | 9 923 → 9 915 |
| tool.rope | 10 | 9 915 → 9 905 |
| combat.impact-wood | 12 | 9 905 → 9 893 |
| combat.impact-metal | 12 | 9 893 → 9 881 |
| combat.impact-building | 12 | 9 881 → 9 869 |
| pod.fall | 28 | 9 869 → 9 841 |
| pod.impact | 21 | 9 841 → 9 820 |
| pod.open | 10 | 9 820 → 9 810 |
| ui.message-neutral | 6 | 9 810 → 9 804 |
| ui.message-positive | 8 | 9 804 → 9 796 |
| ui.message-negative | 8 | 9 796 → 9 788 |
| quest.succeeded | 10 | 9 788 → 9 778 |
| quest.failed | 10 | 9 778 → 9 768 |
| quest.concluded | 10 | 9 768 → 9 758 |
| ambience.geyser | 32 | 9 758 → 9 726 |
| animal.call.warg | 15 | 9 726 → 9 711 |
| animal.call.thrumbo | 12 | 9 711 → 9 699 |
| animal.call.goat | 10 | 9 699 → 9 689 |
| hiver-des-vergers | 755 | 9 689 → 8 934 |
| la-route-des-sources | 755 | 8 934 → 8 179 |
| derriere-les-palissades | 755 | 8 179 → 7 424 |
| ui.float-menu-open | 3 | 7 424 → 7 421 |
| ui.float-menu-cancel | 3 | 7 421 → 7 418 |
| **Total phase 2** | **2 582** | **10 000 → 7 418** |
