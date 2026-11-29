# Audit audio et sélection musicale du 29 novembre 2026

## Couverture sonore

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

Phase 2 après accord sur le devis. Confirmer les déclencheurs de la vague retenue, générer, écouter, calibrer et raccorder. Récupérer les deux [boucles nocturnes déjà payées](insectes-nuit-20261127.md) sans les régénérer. Dépense de cette phase **0 crédit**.
