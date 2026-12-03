# Régression du lot 39

Le registre de `scripts/test-regression.mjs` comporte 2 191 fichiers, dont 2 179 au départ et douze ajouts du lot. Les campagnes longues et les fichiers retirés restent dans leurs sélections habituelles. Les groupes tournent avec `--maxWorkers=1`.

Les six premiers groupes ont terminé 168 fichiers et exécuté 1 262 tests, dont 19 échecs. Les intitulés ci-dessous sont ceux du premier passage Vitest. Les trois contrôles graphiques demandés ont été rejoués séparément. Leurs six échecs initiaux et leurs corrections figurent dans [le bilan du lot](codex-import39-20261202.md#régressions-graphiques-déjà-reproduites-sur-la-base).

Les 19 cas ont repassé leurs contrôles ciblés. Ils relèvent des fixtures et des oracles. Les gardes du produit continuent à valider le schéma historique avant chaque migration et à refuser des objets ou des champs hors de leur domaine.

Le septième groupe relève 14 échecs de cas et un délai de préparation dépassé qui empêche cinq cas de s’exécuter. Le huitième relève 12 échecs et le neuvième en relève huit. Les neuf groupes représentent 252 fichiers et 1 976 cas. Les 53 cas initialement en échec sont tous vérifiés en reprise ciblée. Le trait Douillet, relevé pendant le rejeu hors groupes, passe aussi. Le deuil et Les Aulnes passent leurs 19 contrôles, dont les cinq bloqués à la préparation.

Le dixième groupe porte le relevé à 280 fichiers et 2 164 cas. Ses deux échecs du client de présentation passent en reprise ciblée. Le client de test passe par la construction normale et reçoit sa vraie réponse de vitesse sur son port de test. L’ordre du marqueur de trame, du traitement des admissions et de la présentation reste vérifié. Le filtre de report couvre les schémas physiques actuels.

- `calm-full-next-frame297` · the actual Client getter includes a fresh ordinary request before its15s warning and clears after the real finishReply
- `calm-full-next-frame297` · Main actual frame marker precedes FIFO drain and public setWorld keeps its old default

## Fixtures et catalogues historiques de vêtements

Les 37 articles de la référence retrouvent leurs cinq familles et sept matières, plus les deux tuques. La couverture du catalogue actuel dérive de la définition des vêtements et garde le calcul de valeur historique à 5 673,78. Les témoins anciens projettent les seuls défauts de préparation modernes, en conservant les vraies possessions, les réglages de réserve et l’ancien reçu. La comparaison par numéro couvre toujours les cartes, le mobilier minifié et la caravane.

- `apparel-market-v456` · the immutable catalogue contains exactly the37 existing ordinary products and no armor or invented material
- `apparel-market-v456` · all37 finished ordinary garments are known once at their market value, independent of sale permission
- `apparel-reserves-save-v455` · 278 extends every supported closed family while old capabilities and future279 stay distinct
- `apparel-reserves-save-v455` · strict277 migrates every original map and minified/caravan bill by number alone without offering reserve filters
- `apparel-reserves-save-v455` · historical sparse and retained namespaces reject own false/undefined and inherited/accessor markers without reading terrain or getters
- `apparel-reserves-save-v455` · 277 checkpoint and same-tick installed delta reject the future field atomically
- `apparel-reserves-save-v455` · 277 checkpoint and same-tick minified delta reject the future field atomically
- `apparel-trade-save-v456` · all37 ordinary garments admit only279 inventory, preserving quantity, material, forced and existing body/ground rules
- `apparel-trade-save-v456` · valid278 migrates by number alone with reserve settings, sampled wealth and a declared factual old receipt unchanged
- `apparel-trade-save-v456` · partial historical owners, sparse upserts and new trade receipts are fenced without rejecting old garments on the ground
- `apparel-trade-save-v456` · 278 RAW/checkpoint/same-tick delta reject ordinary inventory before migration and leave retained versions unchanged

## Édition de tenues et recettes

Le bois est admis pour le masque de guerre. Le refus reste testé avec une matière inconnue. Les deux tests de politique utilisent la vraie carte secondaire de l’archive historique rechargée et son registre courant. Les contrôles conservent le delta au même tick, les deux propriétaires et le registre partagé. La liste ordonnée des recettes de couture est vérifiée avec ses nouvelles entrées.

- `apparel-policy-copy-v404` · second-site commands share one campaign registry and same-tick full/delta confirms copy and rename with literal owners on both maps
- `apparel-policy-edit-v392` · invalid ids, shape, sparse/duplicate/unknown filters and reversed quality or HP refuse without changing any world field
- `apparel-policy-edit-v392` · editing from the secondary view updates the single campaign registry and same-tick delta while both maps and users stay literal
- `apparel-renewal` · five garment families have cloth and light-leather identities, stats and bounded recipes

## Dépouilles et dressage

La dépouille courante garde l’identité, le dossier et le reçu de réanimation. La projection historique doit être valide avant l’injection d’un faux refuge. La préparation du dressage antérieur maintient le vrai Labrador et ses possessions, retire la réservation du couchage apparu plus tard et vérifie le prochain numéro de schéma inconnu.

- `animal-thermal-owners-v466` · a real thermal death keeps the same medical record and same-ID body through full serialization
- `animal-refuge-owners-v467` · terminal real blood loss removes refuge before the same dossier becomes the actual same-ID body
- `animal-training-save-v459` · strict281 migration changes only the number, without offering a tracker, intent, food or training

## Horloges des arrivées et des portes

La fixture qui observe un sous-système à un tick entier déclare aussi son budget de chemin et l’horodatage inactif de la détérioration. Le moteur de jeu garde son horloge, ses coûts de mouvement et ses validateurs.

- `arrivals` · arrival letter persists, accepts once at a reachable edge, retains policy and external clothing identity
- `arrivals` · sealed border refuses atomically; reopening revalidates, including a deleted default food policy
- `arrivals` · refusal has decreasing six-day memories, expiration is not refusal, no repeated decision
- `autodoor-v143` · a connected autodoor consumes 50 W and a network outage restores manual speed, including stone
- `autodoor-v143` · a partly opened powered segment saves exactly and a cutoff rebases its fraction
- `autodoor-v143` · unpowered passage still waits physically; forbid and solid corners apply to autodoors

## État initial dans les capsules

Les six créations de biome ont révélé un défaut du produit. Le format historique des capsules validait toujours la valeur fixe de loisir 55, alors que le nouveau générateur fournit un tirage Core sur la même échelle de pourcentage. Le schéma 447 admet précisément les valeurs produites en simple précision. Les schémas antérieurs gardent la valeur fixe. La forme du loisir, le propriétaire, le contenu de la capsule et les deux relectures sont contrôlés, ainsi que le refus d’une valeur impossible à produire.

- `biomes-flora` · V375 short biome 271828/temperate-forest: deterministic geography, ecology and exact arrival resume
- `biomes-flora` · V375 short biome 271828/boreal-forest: deterministic geography, ecology and exact arrival resume
- `biomes-flora` · V375 short biome 271828/arid-shrubland: deterministic geography, ecology and exact arrival resume
- `biomes-flora` · V375 short biome 314159/temperate-forest: deterministic geography, ecology and exact arrival resume
- `biomes-flora` · V375 short biome 314159/boreal-forest: deterministic geography, ecology and exact arrival resume
- `biomes-flora` · V375 short biome 314159/arid-shrubland: deterministic geography, ecology and exact arrival resume

Le rejeu a aussi signalé une graine de test qui ne produit plus le trait Douillet avec le nouvel ordre de tirage. Le test cherche ce trait parmi les candidats réellement retenus. Il garde le contrôle du marqueur clinique, de sa conservation et du refus après suppression ou remplacement.

- `starting-arrival-save` · a born wimp keeps the matching clinical marker while contained in the original capsule

## Sauvegardes historiques

Les témoins minimaux du dépôt sont émis par les versions qui écrivaient les schémas 65 (`2bf25eaa`), 141 (`bb1a87fb`), 209 (`b9650da0`), 288 (`fa673e74`) et 369 (`5a2924f0`). Chacun provient d’une partie Elsewhere de 32 × 32, graine 42, au tick 0. Le schéma 288 garde une facture de repas au feu de camp et le schéma 369 conserve les biographies originales d’un Atterrissage. Le contrôle négatif ajoute le champ réellement futur au témoin valide. La migration neutre compare les résultats du schéma ancien et de son successeur. L’autocanon reprend la projection historique commune du filtre textile afin d’atteindre la validation de la tourelle.

- `arrivals` · V65 migration is neutral, invalid old/current letters and memories fail before adoption
- `autodoor-v143` · strict 141 to current migration grants no research or door, and rejects future fields
- `artificial-parts-save-v275` · schema209 migration is neutral and adds no prosthesis, wound marker or surgical ingredient
- `artificial-parts-save-v275` · shared transport rejects anatomy corruption atomically and retains earlier deep medical snapshots
- `autocannon-406` · fires Core uranium slugs only beyond the dead zone and reloads two uranium per shot
- `backstories-370` · saves > strict below 370; 369 migrates by its number only; old stories stay valid

## Réserves de production

Les tests de règle et d’interface classent chaque recette actuelle. Le jeu admet neuf recettes de destruction sans pause de réserve et garde la pause sur les neuf bioniques et sur la refonte des scories. La migration 288 utilise une horloge et des champs admissibles avant 289. Le contrôle négatif ajoute ensuite une véritable mémoire de pause au schéma 288.

- `bill-pause-rules-v468` · reserve pause covers the existing reserve recipes and all nine bionics, with four disposal exclusions
- `bill-pause-ui-v468` · pause controls are prospective, pure, and visible only for current until bills with supported recipes
- `bill-pause-save-v468` · strict288 migration changes only the number and never adds reserve settings or pause memory

Le test des armes à culasse compare les catalogues 339 et 340 explicitement, pour garder le contrôle exact du RNG et des quantités lors de ce changement.

- `blowback-340` · visitors and caravan traders may sell both guns from schema 340, with the same random draws

## Naissances, propriétaires hors carte et matières de couchage

Les producteurs de visiteurs, de naufragés et de pillards utilisent la génération de compétences Core depuis 372. Leurs tests vérifient les compétences et passions avec l’âge, les histoires, les traits et le flux propre à chaque producteur. Les offres vérifient l’aperçu effectivement calculé et l’identité conservée après des allocations intermédiaires. Le transport compare le propriétaire intégral et la projection confirmée avant et après le refus d’un profil invalide. Les 22 matières historiques du sac de couchage restent admissibles à partir de 256. Le cuir humain est contrôlé à sa date d’introduction au schéma 422.

- `backgrounds-generation-v210` · real visitor, pod and raid producers apply gains after their own zero or fighter baselines, with private selection
- `backgrounds-generation-v210` · arrival and quest admissions retain the advertised age, past and preview despite intervening real allocations
- `backgrounds-transport-v210` · scout validates its original off-map owner profile without replacing prior snapshots
- `backgrounds-transport-v210` · commerce validates its original off-map owner profile without replacing prior snapshots
- `bedroll-v256` · all soft materials have paid 40-unit recipes and their distinct HP/fire factors; old furniture admission stays literal

## Son de l’impact et chargements des Aulnes

Le tir réel sur le mur en bois est vérifié sur l’événement acoustique de sa matière. Les vérifications du sol et de la chair sont toujours explicites.

- `audio-coverage-v175` · real projectile arrivals sound once by physical effect

Le `beforeAll` de `aulnes-current` a atteint 360 s en chargeant deux lignées complètes avec validation de chaque étape. Chaque lignée a désormais son propre chargement. La référence V381 est chargée une seule fois dans `aulnes-next`, puis clonée pour le cas destructif. Les tests V386 et V394 ont atteint respectivement 191,8 s et 188,1 s. Ils utilisent l’enveloppe de 240 s prévue pour les autres contrôles de ces lignées. Les points de reprise produits par la compression et la sérialisation sont réutilisés pour les comparaisons exactes.

Les trois suites des Aulnes passent leurs dix cas. La suite V381/V386 passe de 610,1 à 421,0 s après la suppression du second chargement de V381.

- `aulnes-current` · délai de préparation dépassé avant les cinq cas
- `aulnes-next` · V386 published Aulnes preserves its literal played state and both historical archives
- `aulnes-policy-v394` · V394 played public artifact retains its literal owner graph and resumes the current schema

Le contrôle de deuil des témoins V180 et V89 a pris 214,2 s avec validation de chaque étape. Son délai local de 300 s couvre le chargement, l’injection d’un souvenir futur et la reprise de simulation du second témoin.

- `bereavement-v181` · public V180 migrates neutrally, rejects a future memory in schema 169, and V89 dead stay historical

La scène V181 est épinglée à son empreinte publiée. Le test compare la sauvegarde intégrale issue du schéma 170 à celle issue du schéma suivant. Les deux cas partagent le chargement de l’archive. Le cas joué part d’une copie et conserve la mort au premier tick, les deux souvenirs et la reprise exacte.

- `bereavement-demo-v181` · V181 public scene preserves its prepared provenance, ownership and a living patient until the real medical tick
- `bereavement-demo-v181` · V181 one real world step causes blood-loss death, directed thoughts, body identity and exact resumed continuation

La double migration 264 des Forges a pris 672 s au premier passage. Le délai de cette comparaison couvre désormais 780 s. Le rejeu passe en 611 s. Les deux autres colonies ont terminé en 322 s et 429 s dès le premier passage. Chaque étape, les propriétaires et le résultat sérialisé restent vérifiés.

- `brewing-migration-v441` · Les Forges: strict264 → current changes only the campaign number, all owners included

## Groupes 11 à 13

Les treize groupes couvrent 364 fichiers et 2 571 cas. Les groupes 11, 12 et 13 ont relevé respectivement quatre, sept et huit échecs. Le groupe 11 contient aussi 24 cas à activation explicite de la sélection habituelle. Les 74 cas en échec des treize groupes et les cinq cas bloqués à la préparation des Aulnes passent tous leurs reprises ciblées. Les nouveaux cas sont détaillés ci-dessous.

### Comptoir civil et continuité hors carte

Le comptoir est consulté par la carte active, qui lit le registre canonique de la campagne. Les devis utilisent cet état et les commandes passent par le routeur réel. Les publications sont comparées à la projection officielle. Les forgeries modifient le vrai stock ou le voyageur, puis passent au validateur et à la relecture. Le témoin commercial émis par `c9abf506` conserve une arrivée effectivement jouée au schéma 184. Celui de `53fd6d83` précède la création du comptoir au schéma 179.

- `commercial-sales-save-v203` · 184 validates before neutral migration and rejects sales fields including undefined properties
- `commercial-sales-save-v203` · loading, exit, visit, sale, buy, return and unloading resume exactly with real owners and goods
- `commercial-sales-save-v203` · sale and buy at the same tick publish immutable snapshots and refuse a corrupted sales ledger atomically
- `commercial-sales-save-v203` · cargo, counter and unexpected ownership corruption refuse strict saves
- `commercial-cargo-v203` · V203 zero-money expedition reserves textiles, takes them at real contact and returns unsold freight to physical deposits
- `commercial-save-v193` · strict schema179 migrates neutrally and refuses either future commercial field even when the future container is empty
- `commercial-save-v193` · clock, ownership, money and post stock identity corruption refuse off-map save without changing the valid source
- `caravan-rest-v442` · strict265 migrates the complete unmarked campaign by number only and rejects a future receipt on local or away owners

### Capsules, soins, incidents et catalogues

L’équipe de chaque scénario est tirée dans le flux de ce scénario, comme dans le sélecteur. L’ancienne facture de déplacement vient du schéma 296 émis par `b7ead1de`. La référence de soins vient du schéma 46 de `2f7e6d3c`, et celle de Cassandra du schéma 168 de `6db4babe` après 100 ticks. Les vérifications gardent les seuils historiques, la file de soins actuelle et la publication confirmée. Pour la vague de froid, la préparation choisit une occasion qui aboutit avec le tirage d’incidents actuel. La clinique distingue l’anatomie historique du lièvre et l’animal natif avec un dossier complet. La liste de fabrication conserve son ordre et ses entrées actuelles. L’épreuve d’énergie a pris 106,8 s et dispose de 150 s pour son archive.

- `classic-start-436` · lost-tribe conserve les huit dossiers et le vrai mode d’arrivée
- `captured-travel-delay-v225` · fence delay is admitted at schema 119 and refused in its predecessor
- `captured-travel-delay-v225` · burned-wood delay is admitted at schema 89 and refused in its predecessor
- `care` · patient travels, reserves a medical bed, lies awake then sleeps; treatment has no remote gain
- `care` · rescue leads to physical treatment of fresh amputations; disabled/forced work and policy stay explicit
- `care` · strict V46 migration and relational rejects preserve continuing treatment by value
- `cassandra-misc-v180` · saved Cassandra state resumes exactly; a neutral 168 continuation gains no past incident
- `cold-snap-v265` · a naturally selected cold interval saves and resumes its ramp and end exactly once
- `cobra-runtime-v256` · human and literal historical animal chronic cases use their carried model and same unique core; only human Dementia has milli-XP remainder
- `component-fabrication-v123` · Core component bill needs 12 steel, Crafting 8, Fabrication research and a powered bench
- `campaign-home-maintenance` · Campaign energy policy prioritizes actual device Home footprints in the committed V85 continuation

## Groupe 14

Les quatorze groupes couvrent 392 fichiers. Les huit nouveaux écarts concernent les ateliers, la pose, l’épuisement des identités, les portes et les libellés de matériaux. Les témoins 29 et 30 sont émis par `b752dce5` et `aa0ce3b9`. Le premier transporte la charpente de lit qui a réellement reçu ses huit bois. Les autres contrôles utilisent de vraies heures préparées et la recherche Taille de pierre. Les cratères gardent le contrôle de toute leur empreinte et passent par l’ordre de remblai. Les monuments fixes refusent les rotations interdites.

Les gilets, vestes et pantalons pare-balles suivent les priorités Core 220, 225 et 230 dans cet ordre. Chaque porte de la fixture porte son état d’ouverture. Les infobulles de la barricade et de la caisse animale laissent l’Architecte donner les quantités avec le nom du matériau choisi.

- `conformity-w8` · Core recipe facts: TableMachining, FlakArmor, Crafting 4, WorkToMake 9000, 30 cloth + 60 steel + 1 component
- `consolidation-sim-identities` · identity exhaustion at final construction preserves delivered matter, RNG, frame and saveability
- `consolidation-sim-identities` · the final allocatable identity finishes normally when the following nextId is still safe
- `consolidation-sim-standability` · recreation capture matches scalar stopping for every current furniture family and orientation
- `construction-material-presentation` · Architect selected card lists all actual quantities and the chosen named material
- `construction-materials` · V29 keeps its eight-wood bed and existing work while V30 new beds require 45; future material and incompatible recipes are rejected
- `construction-materials` · three-cell workshops require every mixed ingredient; all-steel cost is aggregated, progress beyond 119 and in-flight orders resume exactly
- `construction-materials` · workshop rotations reject clipped sides and legacy shapes; mixed refunds preflight both types without mutation or RNG loss

## Groupe 15

Les quinze groupes couvrent 420 fichiers. Trois nouveaux cas échouent. La recette Core du fourrage exclut les œufs fécondés et la gelée d’insecte du filtre initial. Elle permet la viande humaine par sa catégorie alimentaire. Elsewhere y appliquait aussi l’exclusion initiale des repas. Les nouvelles factures de fourrage suivent leur propre filtre et les factures enregistrées gardent leurs sélections explicites. Le refus de la pila passe par la projection historique commune, qui retire le cuir humain plus récent avant d’atteindre son contrôle. L’oracle de cuisine sur 250 × 250 a pris 183,1 s avec sa migration complète et dispose de 240 s.

- `cooking-hat-353` · Core cooks eggs and insect jelly as animal products: recipe filters, default bill filters and nutrition units
- `core-catalogue-399` · schema 398 replays with a number-only migration and rejects future items
- `cooking-service-reservations-v151` · cooking proposal matches the pre-hoist oracle for all workers on the 250² mixed save

Sur les groupes 1 à 15, le premier passage a exécuté 2 966 cas dans 420 fichiers. Les 85 cas qui échouaient passent tous en rejeu ciblé. Les cinq cas des Aulnes qui avaient été interrompus par la préparation de leur témoin passent également. Les 25 autres cas ignorés relèvent des conditions d’activation de la sélection. Les corrections produit concernent le loisir en capsule, le filtre initial du fourrage et les coûts détaillés de l’Architecte. Les autres reprises corrigent les préparations des tests, leurs références historiques ou leurs délais mesurés.

## Groupes 16 et 17

La sélection atteint 476 fichiers et 3 321 cas. Ces deux groupes ont 14 échecs d’assertion ou de délai et un échec d’ouverture de témoin qui empêche huit cas de se lancer. Les Éclaircies demande 198,6 s pour les migrations intermédiaires et la continuation. Le camp 736 se trouve dans le dépôt principal et conserve son empreinte connue. Les fixtures de dépouille reprennent les horloges et l’anatomie des lièvres réellement générés. Les contrôles 78 et 79 utilisent les sauvegardes émises par `b7ab0b8f` et `ff0d779f`.

- `core-public-eclaircies-v492` · public V419 Les Éclaircies migrates through the real297 API and preserves registered-map continuation across a phase7 save
- `couple-cold-transactions-v463` · ouverture du Camp 736 avant les huit cas
- `corpses` · corpse replacement waits for the physical fall and occupied floor, retaining identity, medical history and age
- `corpses` · ordinary transport carries the whole corpse, reserves storage, retains identity and replays an interrupted pickup exactly
- `corpses` · cold preserves anchored corpse age through ownership changes; rotting and desiccation never erase its body
- `corpses` · butchery yield uses exact natural coverage and one nonpermanent-injury penalty before efficiency or rounding
- `corpses` · corpse persistence refuses forged identities, live anatomy, duplicate representation, impossible age and pre-V79 fields
- `corpses` · a hunter lifts a retained body at physical contact after its fall, including furniture and occupied floor, with exact continuation
- `crop-blight-loop-v270` · a grower physically cuts a sick mature crop without XP or product, then sows a healthy replacement
- `crop-blight-save-v270` · schema204 migration is neutral and rejects prospective infection before upgrading
- `crop-blight-v270` · only explicitly grown cultivated crops admit blight; flora, sprouts and old schemas stay neutral
- `crop-partition-v224` · one crop partition preserves four-filter slots, matrices, colors, upload ranges and bounds through an entire lifecycle
- `crop-partition-v224` · crop warmup restoration keeps an intervening real update and identical retained slots
- `cryptosleep-clinical-v447` · a wound acquired after one resume owns its clinical birth across a later hold, without rewriting old births or deadlines
- `cryptosleep-clinical-v447` · existing and external event memories receive only their own suspended span, keeping factual dates

La rose du jeu de base ne produit aucune récolte et échappe au fléau. Le riz historique provient de `3d91fac3`. Le contrôle du tirage de coupe démarre au vrai travail sur la plante. L’oracle V224 compare les quatre lots qu’il connaît et contrôle le lot de houblon dans le catalogue courant. Pour chaque lot, le volume englobant est recalculé avec la géométrie effectivement affichée. Le schéma 278 hérite bien des horloges de suspension. Le rejet d’un numéro en dehors de la plage s’exerce désormais au premier schéma futur.

Les six cas de dépouilles et les sept cas du groupe 17 passent leurs rejeux ciblés. Ces corrections portent sur les tests. La qualification de la fermeture du nouveau site de secours a aussi révélé deux défauts du produit. Le portrait associait parfois une tête et un genre différents. Le registre du monde refusait les possessions et l’absence de carte d’origine du personnage. Le producteur crée le portrait à partir du genre tiré. La fermeture utilise les réceptions existantes pour transférer la personne et ses biens. Le test d’échéance et son export exact passent.

La continuation des Éclaircies passe après le relèvement du délai. Les huit contrôles préparés du Camp 736 attendent encore leur rejeu. Le contrôle géographique utilisant le même témoin passe. La préparation des huit contrôles a pris 390,6 s et dispose de 540 s. Les autres suites qui lisaient directement le chemin local du témoin de caravane 2905 passent aussi par le lecteur commun. Les deux originaux gardent leurs empreintes.

## Groupe 18

Le premier passage atteint 504 fichiers et 3 530 cas. Le groupe de 28 fichiers relève 17 échecs. Les préparations des tests corrigent les horloges déclarées, les frontières d’ingestion hors carte et les champs attendus dans les schémas déjà supportés. Les archives 23, 208 et 271 sont émises respectivement par `a0a85c2a`, `b8c1ddf6` et `7f020b0c`. Le mouvement après relecture reste comparé intégralement. La publication adopte la projection normale de la carte. Les Forges exige 625,8 s pour le double parcours de migration du schéma 270. Les Aulnes et les Éclaircies passent au premier passage.

- `cryptosleep-migration-v447` · Les Forges: strict270 advances by number only, without casket, clinical anchor, memory offset or research
- `cryptosleep-mapremoved-v447` · strict271 continues the same original casket and contained tree into272 by number only, through save and public transport
- `cryptosleep-mapremoved-v447` · retained player-holder provenance, marker, namespace and closed schema reject forged records without manufacturing lost owners
- `cryptosleep-service-v447` · a carried patient naturally recovering during500Core closing remains the same claimed local original until admission
- `cryptosleep-service-v447` · contact helpers and task envelopes reject paused credit, skipped intervals, future schema and unsupported mixed phases
- `cryptosleep-removal-v447` · low HP retains one persistent140–150Core wick while occupied and its expiry uses the same destructive lane
- `cryptosleep-removal-v447` · real registered campaign Vanish preserves the same destroyed WorldPawn identity, destroys possessions exactly and reloads without inventing a corpse
- `cryptosleep-owner-v447` · held owner keeps the original bed, personal gear and packed inventory; registration preserves every identity
- `cryptosleep-owner-v447` · building header admits only the paid fixed definition and rejects future fields before reading accessors
- `cryptosleep-owner-v447` · registrar reuses the actual captured namespace without reading geographic resources and still refuses their identity collisions
- `cryptosleep-ingestion-v447` · off-map ration ingestion after resume consumes its real item/mass once without a future clinical birth
- `cryptosleep-ingestion-v447` · prospective foraged fruit ingestion after resume debits actual inventory and keeps its meal memory on civil time
- `deconstruction` · construction precedes demolition; forced and queued removals preserve footprints, interruption semantics, refunds and exact replay
- `deconstruction` · object reservations coordinate beds, seats, recreation and fuel; removal cleans ownership and table references while preserving held food
- `deconstruction` · rectangle deduplicates multi-cell furniture, cancellation preserves it, and V23 migration rejects corrupted or disguised removal state
- `death-thoughts-save-v274` · schema208 migration is neutral and invents no perceived death or corpse exposure
- `death-thoughts-save-v274` · raw shapes reject missing, extra, nonfinite, sparse and future-schema death memory fields

Les rejeux ciblés ont vérifié 14 des 17 cas. Pour le patient qui reprend conscience pendant le transport, le caisson est posé à son emplacement final avant la première validation. Le colon voisin garde ainsi exactement le même trajet après relecture. Le délai des Forges, le test long de disparition du caisson et le contrôle de provenance du caisson hors carte doivent encore être rejoués.

Le rejeu joué des mèches a révélé un défaut du produit partagé par les caissons ordinaires et spatiaux. Leur validation de sauvegarde refuse à juste titre une mèche arrivée à échéance. Le tour physique qui retire le caisson peut vérifier le propriétaire à son dernier tick admissible, puis déclencher la détonation au tick exact. Les deux tests jouent tous les ticks jusqu’à cet instant. Le caisson ordinaire est aussi sauvegardé et rechargé à la dernière étape avant l’explosion. Les tests de la mise à feu et le typage passent.
- `animal-training-save-v459` · future283 cannot enter a RAW world or either fresh public reader
## Groupes 19 à 21

Le premier passage atteint 588 fichiers et 4 173 cas. Il relève 136 échecs et 44 cas ignorés, toutes causes confondues. Les groupes 19 à 21 ajoutent les 20 échecs ci-dessous. Les onze fichiers de la première reprise passent, avec 87 cas joués et deux ignorés.

| Groupe | Fichier | Cas en échec au premier passage |
| --- | --- | --- |
| 19 | `devilstrand-358` | Core facts: Devilstrand research, Plant_Devilstrand and DevilstrandCloth |
| 19 | `diplomatic-gifts-migration-v450` | closed capability and command families continue274 and reject278 and old gift commands |
| 19 | `dining` | wood must be delivered before furniture construction; comfort approaches a ceiling and meal memory expires without stacking |
| 19 | `disturbance` | real ground impact wakes a sleeper, retains rest and resumes the exact deadline after load |
| 19 | `disturbance` | downed patients never stand from noise or hits; harm wakes only sleeping NPC allies; strict V61 migration |
| 19 | `deterioration-persistence-v396` | 252 exact local calendar and same-tick RNG change survive file/checkpoint/delta without main RNG mutation |
| 19 | `deterioration-persistence-v396` | 251 original two-map validation precedes neutral prospective calendar adoption |
| 19 | `deterioration-persistence-v396` | old RAW/full/delta, inactive-map and archive future clocks refuse before adoption without replacing the owner graph |
| 19 | `deterioration-persistence-v396` | RAW251 schema has precedence over a misleading world envelope before future-field rejection |
| 19 | `deterioration-persistence-v396` | two map-local clocks stay independent through pre-flush presentation and strict inactive validation |
| 20 | `door-over-wall-save-v483` | authentic295 native reading campaign validates entirely and changes only its schema number |
| 20 | `door-over-wall-save-v483` | all explicit closed schema families retain295 and296 and refuse297 |
| 20 | `door-over-wall-save-v483` | wall-door shape refuses schema297 without enriching historical saves |
| 20 | `double-bed-construction-v313` | two assignments remain attached to their places during physical packing, carried replay and rotated installation |
| 21 | `escape-ship-419` | retains the undated EscapeShip across disk saves and strictly rejects it in the older schema |
| 21 | `encounter` | autonomous sentry fires with real anatomy, hostile XP, captured relations and exact phase continuation |
| 21 | `encounter` | new encounter is reproducible, opt-in and separated from strict V57 migration |
| 21 | `encounter` | player encounter ({"mobile":false,"sleeping":true}) → downed ally → defense → rescue/medicine and one day of recovery |
| 21 | `family-ui-transport-v214` | the actual future offer announces one existing human and admission registers that exact link without a false family history |
| 21 | `family-ui-transport-v214` | same-tick family packets validate the complete human and Thing namespace before atomic checkpoint or delta adoption |

La première reprise corrige les oracles des schémas 251, 274, 295 et 296. Le schéma 251 provient de `a8e67a37`, avec un second témoin que le même code relit à partir de la campagne à deux cartes. La soie du diable conserve sa position dans le catalogue historique. Le confort suit les impulsions Core observées et la mémoire du repas garde sa frontière exacte. Le bruit bloquait le sommeil jusqu’à l’échéance enregistrée, et le test vérifie la reprise de l’ordonnanceur. Le témoin du schéma 61 vient de `d3f3bada`.

Le lit emballé conserve les deux références suspendues. Les alias locaux sont vides en transit puis retrouvent leurs places à l’installation, après relecture exacte. Les contrôles des relations et du tireur comparent les messages publics à la projection officielle. Les forgeries conservent leurs contrôles de refus et d’atomicité. Les témoins 57 et 194 proviennent de `a45192d2` et `5d235ce6`. La reprise joue 24 cas verts, avec deux cas encore rouges concernant le secours après le réveil de la réserve et l’âge du groupe historique d’Évasion.


## Groupes 22 et 23

Le passage initial atteint 644 fichiers et 4 558 cas. Il relève 168 échecs et 44 cas ignorés. Les groupes 22 et 23 ajoutent les 32 échecs suivants.

| Groupe | Fichier | Cas en échec au premier passage |
| --- | --- | --- |
| 22 | `fire` | firefighting is real ranked work, acts on home fires and forced orders reach fires outside home |
| 22 | `fire` | extinguishing a shared target releases approaching firefighters without losing their captured edge |
| 22 | `fire` | new building damage is repaired by construction without material duplication |
| 22 | `fire` | fatal structure damage places retained cargo and salvage in one atomic floor plan |
| 22 | `fire` | external plant death releases only its clearance claim and preserves construction, queues and a captured edge |
| 22 | `fire` | burn attachment, outside injuries, bleeding, self-extinction and animal reaction persist |
| 22 | `fire` | strict fire/HP migration rejects old burns and malformed phases or duplicate identities |
| 22 | `fire` | fire heats a real enclosed volume and its perceived costs do not change physical furniture delay |
| 22 | `fauna-diversity` | six adult species retain Core-derived needs, anatomy, attacks and products without changing the hare profile |
| 22 | `fauna-diversity` | renewal is a saved prospective group arrival and does not reproduce or immediately refill after a loss |
| 22 | `fauna-diversity` | a driven dromedary chain survives work save, splits products, cooks ten meat and feeds the butcher |
| 22 | `feeding` | physical feeding reserves, splits, carries and ingests only at bedside, preserving every phase on save |
| 22 | `feeding` | shared doctors and sources cannot double reserve; malformed phases and V47 claims are rejected |
| 22 | `fault-visual-stop298` | actual stopped scene redraws without advancing poses, queues, clocks or visibility adoption |
| 22 | `fault-visual-stop298` | actual menu pause does not send a request to an already stopped simulation |
| 22 | `fault-visual-stop298` | actual menu pause rechecks a fault occurring while the previous transition settles |
| 22 | `fault-visual-stop298` | actual fault while temporarily suspended cannot revive revoked presentation on the next frame |
| 22 | `fine-meal-persistence-v152` | V150 to V152 is neutral for policies, spoilage, memories, tasks and PRNG |
| 22 | `fine-meal-persistence-v152` | declared V150 rejects a future meal in piles, stockpile filters, policies and spoilage |
| 22 | `fine-meal-persistence-v152` | declared V150 rejects future memories, illness, active bills and packed bills |
| 23 | `fixed-tree-world-admission` | actual mid-frame application defers a new named model before drawing, then resumes only the latest World and OR(reset) |
| 23 | `fixed-tree-world-admission` | real Core P/G/P keeps the fixed material created for the first Pastel frame and never rebakes its cached Gouache bank |
| 23 | `fixed-tree-world-admission` | closing during the actual admission job drains its pending prepare before any producer or renderer teardown |
| 23 | `firefoam-manual-v469` | task and command guards reject hidden, inherited, accessor, symbol, undefined and future fields without invoking getters |
| 23 | `firefoam-ui-v469` | installed current controls are pure and historical/future or removed devices hide |
| 23 | `firefoam-ui-v469` | manual options are absent from older or future worlds and unrelated cells |
| 23 | `firefoam-ui-v469` | research projection and construction visibility require the prospective completed research |
| 23 | `flatscreen-413` | a patient watches a powered set ahead of the bed without giving up the bed |
| 23 | `flashstorm-save-v184` | a valid version 172 save migrates neutrally and a forged same-tick bridge delta is rejected atomically |
| 23 | `flooring` | historical floor recipes keep independent material/work/skill requirements and real research gates |
| 23 | `flashstorm-demo-v184` | V184 prepared public scene resolves a real introductory Misc ticket only after resume |
| 23 | `flashstorm-demo-v184` | V184 prepared scene serves a physical lightning attempt and resumes the same world |

Un défaut de produit explique six échecs du feu. La lecture d’un export par alias constant pendant le chargement circulaire capturait une fonction de toiture avant son initialisation. La correction utilise la liaison vivante du module et conserve les mêmes appels lors du calcul de lumière. Cinq des six cas passent dès la première reprise. Le sixième atteint ensuite sa fixture de secours nocturne, dont le budget de trajet n’était pas calé sur l’heure annoncée.

Les témoins des schémas 47, 86, 150 et 172 proviennent de `31504b8a`, `65fa08c9`, `5b7a94ce` et `1411a1db`. Les reprises des soins, des repas raffinés, des diffuseurs et des recettes de sols passent. Les contrôles d’état physique et de migration de la foudre passent sur le vrai schéma 172. Le scénario historique de l’orage sec exige une reprise à part, avec validation intégrale du témoin public. L’admission du même groupe d’arbres demande encore deux préparations au lieu d’une. Ce dernier diagnostic relève du rendu et son assertion reste intacte.
## Groupe 24

Le premier passage atteint 672 fichiers et 4 874 cas, dont 4 660 verts, 170 échecs et 44 ignorés. Sur les 316 cas du groupe 24, seuls les deux ci-dessous échouent. Les trois contrôles de cultures repris dans le lot 38 passent dans ce passage.

- `fodder-animals-v316` · `alphabeaver has an explicit fodder diet and prospective admission`. Deux causes. Le foin hérite de `Plant` dans `RoughPlantBase`, absent du masque `DendrovoreAnimal`. L’oracle attend donc son refus. Core définit ce masque à `0x1A91` et autorise notamment `Tree` et `Kibble`. La simulation ne gardait que `Tree`. Le schéma 447 reprend le masque complet pendant que le lecteur historique conserve l’ancien comportement.
- `fodder-food-v316` · `a valid schema-226 diet migrates neutrally and keeps kibble prospective after ordinary ticks and reload`. Le schéma 226 refuse le registre cartographique actuel avant d’atteindre la politique alimentaire recherchée. Le test utilise désormais l’atelier émis par le code `804c04c4`, puis compare l’étape 226 → 227 à un changement de numéro seul.

Les reprises des groupes 22 à 24 valident le feu et ses coûts, les gardes de panne, le réveil de la réserve, le dromadaire, la télévision depuis le lit et les anciens régimes. La seconde reprise de six fichiers joue 117 cas verts, y compris les admissions et refus par aliment de l’alphacastor.

La reprise isolée de la provenance du caisson conservé après retrait de carte passe en 266,5 s. Elle vérifie les sept refus sur l’archive réelle et conserve l’état d’origine.

Les deux tests d’orage sec passent en 312,9 s. Ils partent de la sauvegarde publique 173 dont l’empreinte est fixée, vérifient le corps intégral de la migration 173 → 174 et rejouent les impacts puis une relecture pendant l’incendie.

## Groupe 25

Le premier passage atteint 700 fichiers et 5 023 cas, dont 4 799 verts, 180 échecs et 44 ignorés. Le groupe 25 a pris 1 524 s, principalement sur les migrations d’archives de forge. Il relève les dix cas ci-dessous.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `forestry-save-v471` | cultivated provenance is literal true only on the thirteen real tree species in291 and never inferred from birth |
| `forestry-save-v471` | prospective choices and research preserve old seven crops while294 and old marked envelopes remain closed |
| `forestry-save-v471` | strict290 migration changes only the number and offers no tree research choice birth or cultivated origin |
| `forestry-save-v471` | new supported family keeps predecessor content and numeric lower bounds while294 stays closed |
| `forge-equipment-v443` | armor Stuff does not admit textile recipes or enrich historical policy defaults; future filters remain strict |
| `forge-migration-v443` | Les Forges upgrades a strict complete266 witness to the current schema by version number only |
| `forestry-ui-v471` | forest choices follow potential biome flora even when no tree is physically present |
| `forestry-ui-v471` | unresearched, historical, unknown-biome and context-free controls retain the existing crops |
| `forestry-ui-v471` | hydroponic choices never offer trees, including after research in a forest biome |
| `forestry-ui-v471` | an absent capable planter does not hide researched choices or fabricate completed sowing |

Le sélecteur partagé des deux interfaces proposait des cultures futures en ancienne version. Il lit désormais le catalogue compatible avec la version et le même filtre hydroponique que la simulation. Les attentes du schéma courant prennent en compte le psychoïde, le fumefeuille et la fraise. Les contrôles historiques de sylviculture utilisent le premier numéro futur et un témoin 290 émis par `53474721`. Le masque de guerre reste distinct des onze armures et casques historiques. La migration des Forges au schéma 266 a pris 653,7 s. Les Aulnes et les Éclaircies passent avec leurs budgets actuels.

La reprise de la sylviculture et du catalogue d’armures joue 35 cas verts sur trois fichiers. Les Forges reste à rejouer avec le budget de 780 s propre à cette archive.

## Groupe 26

Le premier passage atteint 728 fichiers et 5139 cas, dont 4904 verts, 187 échecs et 48 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `furniture-transfer` | full floors and conflicting uses refuse atomically; migration and corrupt identity/carrier/target data remain strict |
| `furniture-travel` | point queries keep complete rotated and historical footprints, job targets and conduit coexistence |
| `furniture-travel` | furniture routes agree with an independent directed-cost oracle, repeat across different furniture, and retain exact timed edges |
| `furniture-travel` | opposite loaded trips cross furniture, cancel in transit without teleport or loss, and migrate old edges strictly |
| `geographic-continuation-v262` | the existing retreat intention continues exactly261\|262, while older and future command fields remain refused |
| `geographic-continuation-v262` | retreat management tags remain old261 data and continue in262 without inventing a tag on absent envelopes |
| `geographic-continuation-v262` | irregular climate permission is prospective262 only and absence stays literal |

## Groupe 27

Le premier passage atteint 756 fichiers et 5261 cas, dont 5015 verts, 198 échecs et 48 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `geographic-renewal-v262` | absent historical marker stays literal and saves refuse stale/future/accessor clocks on every original map |
| `geographic-renewal-v262` | declared real successful chance births the chosen original group at actual entry cells, preserving goods and reservations |
| `geographic-renewal-v262` | season and actual biome determine all commonalities; an empty/hostile season never aliases a species |
| `geographic-renewal-v262` | actual resident capacity counts owned animals without counting them toward wild ecology or truncating the selected group |
| `geographic-renewal-v262` | real edge gates refuse a roofed border and a solid border; no centre or dry-terrain substitute is created |
| `geographic-renewal-v262` | marker and existing wildlife random stream continue exactly after JSON transport; a missing tick refuses instead of replaying |
| `greenhouse-growth-v189` | powered crops grow under a real roof; physical flicks checkpoint the old interval and resume without catch-up |
| `greenhouse-growth-v189` | ordinary glow remains insufficient for growth and darkness, while full glow resets exposure at the individual vital check |
| `greenhouse-growth-v189` | real wall construction cuts horticultural coverage without rewinding either crop; an actual new sowing starts at its birth |
| `greenhouse-growth-v189` | temperature changes and civil adoption settle artificial growth before changing the interval source |
| `greenhouse-growth-v189` | stable reconciliation avoids plant visits and historical maps avoid resolving the light reader; primitive roof edits remain observable |

## Groupe 28

Le premier passage atteint 784 fichiers et 5433 cas, dont 5174 verts, 210 échecs et 49 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `group-admission-v412` | strict old256 validates two maps and both historical groups before the scalar257 migration; no admission history is grafted |
| `group-mobile-food-v256` | a new collective group loads and departs with actual simple meals despite rejecting both scout provisions |
| `group-physiology-trade` | a final ration comes from the actual other carrier and its exact mass delta, with atomic policy refusal |
| `group-provisions-v391` | collective-only admission, actual pickup receipts and quantities retain ages and their separate counters |
| `group-provisions-v391` | mixed off-map meals, exact save and real return/unloading close independent item conservation |
| `group-provisions-v391` | expiry after a cold-owner boundary occurs before eating, removes real mass and resumes exactly without rejuvenation |
| `group-provisions-v391` | formation refuses unavailable food atomically; already loaded expiry cancels without recreating other possessions |
| `group-provisions-v391` | one poison draw per multi-unit meal and policy filtering reuse the existing off-map physiology kernel |
| `group-provisions-v391` | clinical death captures remaining provisions only after expiry and terminal inventories remain frozen |
| `group-regular-freight-v413` | real preview admits medicines/components, applies the actual permission authority, and keeps source state unchanged |
| `group-regular-freight-v413` | physical split pickups keep their receipt objects and final whole pickup keeps the original source ID |
| `group-regular-freight-v413` | strict257 migration gives no freight, receipt, owner or draw and rejects future revision2 before migration |

## Groupe 29

Le premier passage atteint 812 fichiers et 5585 cas, dont 5309 verts, 227 échecs et 49 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `group-world-v216` | two originals physically load, leave, trade at the finite post, resume identically and unload after their actual return |
| `group-world-v216` | cancelling after a real pickup retains its original inventory and a later unload deposits it physically |
| `group-world-v216` | cancellation during a captured movement edge preserves that edge and its exact saved continuation |
| `group-world-v216` | 195 validates before the neutral migration chain and refuses future JSON owners without adoption |
| `group-world-v216` | a diet used only by living travellers still refuses deletion |
| `habitat-comfort` | catalogue V90 keeps sourced recipes, material gates and non-inert quality factors |
| `healroot-v178` | animals graze wild healroot from 65% growth while other plants retain their 10% threshold |
| `health-world` | real roof support removal injures the worker and bystander, voluntary removal is harmless, replay keeps hits and job cleanup |
| `health-world` | incapacity during a captured edge releases tasks immediately, conserves undroppable cargo and allows another actor to clear the floor |
| `health-world` | capacities scale future edges, real work and ingestion; captured edges and saved fractions survive injury changes |
| `health-world` | strict V44 migration adds no injury; malformed records, clock, states and activity are rejected before replacement |
| `heatwave` | heatwave envelope, independent calendar, strict migration and exact continuation across onset/end |
| `heatwave` | uncooled exposure incapacitates without inventing wounds; real cooler reverses exposure and preserves fuel |
| `heatwave` | civilian physically seeks a reachable cool room, resumes after recovery and revalidates a warmed destination |
| `heatwave` | a heatstroke patient is physically rescued into a cooled medical bed and recovers without medicine |
| `heatwave` | expedition builds and supplies a refuge, lives through a naturally scheduled heatwave, then resumes |
| `hospital-bed-clinical-v205` | hospital surgery multiplies quality and environment once, requires physical admission and retains the operation across reload |

## Groupe 30

Le premier passage atteint 840 fichiers et 5797 cas, dont 5513 verts, 235 échecs et 49 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `hospital-bed-family-v205` | hospital roles, quality, damage and identity survive actual unpacking, interruption and reinstall |
| `hydroponics-model-v268` | the ordinary crop instances gain only the support height and return to ground after removal |
| `hydroponics-save-v268` | a basin and its own four-cell zone validate on infertile floored terrain in every orientation |
| `hydroponics-save-v268` | schema 202 refuses future basin, linked-zone and research records before neutral migration |
| `hydroponics-save-v268` | a rejected hydroponics delta preserves the accepted world and revision |
| `hydroponics-v268` | a fatal building hit uses the committed removal path without producing a crop harvest |
| `hydroponics-v268` | real contact sowing, harvesting and a saved continuation reuse the ordinary growing pipeline |
| `hydroponics-v268` | saving during a switched-off interval preserves partial damage and the next rare phase exactly |

## Groupe 31

Le premier passage atteint 868 fichiers et 5951 cas, dont 5664 verts, 238 échecs et 49 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `immune-diseases-care-v272` | the final physical episode removes exhausted malaria before the same-tick snapshot |
| `immune-diseases-save-v272` | schema206 migration is neutral and rejects future fields before migration |
| `initial-animals-v256` | IEnumerable selection keeps zero-weight endpoint draws and never removes Cobra weight |

## Groupe 32

Le premier passage atteint 896 fichiers et 6116 cas, dont 5826 verts, 241 échecs et 49 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `inspection-hydroponics-v268` | hydroponic choices match the implemented Core crops with the Hydroponic tag, including a zero basin ID |
| `inspection-wooden-prostheses-v275` | the six wooden sites use the real installation guard and dispatch intent without altering anatomy |
| `joy-tables-354` | a colony without any of these buildings draws exactly as before; at 353 they are refused; 353 migrates by number only |

## Groupe 33

Les 188 cas sont verts, dont les producteurs et les pauses historiques des lettres. Le premier passage atteint 924 fichiers et 6 304 cas, dont 6 014 verts, 241 échecs et 49 ignorés. Les reprises ciblées sont comptées séparément.

## Groupe 34

Le premier passage atteint 952 fichiers et 6502 cas, dont 6204 verts, 249 échecs et 49 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `lost-archives-roof-v256` | a real retained human body freezes its original HP/clinical record in a compact256 owner |
| `main-terminal298` | actual Main frame port elects Worker/credits, excludes unfunded closing intervals and reports guarded game-frame readiness |
| `main-terminal298` | actual Main terminal initializer, actions and refresh keep dedicated launch, adopted World priority and front/incident precedence |
| `main-terminal298` | actual Main World/CampaignOnly adoption and real HUD scheduler expose credits only after public delivery and invalidate old epochs |
| `malaria-geography-v454` | geographic boreal-forest admits a selected malaria only for its positive native weight (0) |
| `malnutrition` | first injury or thermal exposure cannot consume or duplicate the due hunger pulse |
| `malnutrition` | a hungry hare shares the phased condition and recovers without a human body |
| `malnutrition` | genuine V83 save migrates neutrally; new disease and invalid severity cannot hide in old schemas |

## Groupe 35

Le premier passage atteint 980 fichiers et 6671 cas, dont 6369 verts, 253 échecs et 49 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `marsh-v385` | marsh is walkable with30 physical Core and distinct180/18 perceived costs; real hauling preserves captured wet edges and identity |
| `marsh-v385` | all delivered supports and ordinary conduit/floors refuse atomically, growing is excluded while ground storage remains legal |
| `marsh-v385` | 245 migration is literal on both maps and refuses future wet cells or malformed local authority before bump246 |
| `marsh-v385` | wet perception follows the terrain/object maximum and historical pre-farming views have no optional-field crash |

## Groupe 36

Le premier passage atteint 1008 fichiers et 6845 cas, dont 6527 verts, 269 échecs et 49 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `medicine-production-v271` | one non-electric laboratory recipe has exact medical, chemical and textile quotas |
| `melee` | V58 migration adds neutral melee skill only; old schemas reject new states and new injury kinds |
| `mental-break` | break interrupts real work and active travel, releases orders, preserves the edge and rejects direct control atomically |
| `mental-break` | duration, early sleep/downing, death and five diminishing catharses keep distinct outcomes and exact replay |
| `mental-break` | strict V64 migration introduces no past exposure, corruption is rejected, continuation spans mid-wander and recovery |
| `mental-break` | recovery interrupts a carried meal without loss, and a newly occupied wander stop is abandoned |
| `mental-break` | wounded slow wander preserves captured speed after recovery and survives strict save continuation |
| `mental-crises-drivers-v211` | Murder breaks a real blocking door before resuming its primary human pursuit |
| `mental-crises-drivers-v211` | native Tantrum finishes its last fatal recovery before wandering and remains saveable through natural recovery |
| `mental-crises-entry-v211` | sampled mood chooses the admitted intensity, preserves minor fallback and replays both extreme contents |
| `mental-crises-entry-v211` | Core-age bounds and real sleep, downing and death have distinct recovery rewards without resurrecting work |
| `mental-crises-persistence-v211` | strict191 migration changes only the number, preserving old episodes, biography data, off-map owners and frozen archives |
| `mental-crises-persistence-v211` | future kinds and ownership fields are refused under191; malformed current crises fail without throwing from guards |
| `mental-crises-persistence-v211` | checkpoint and same-tick delta adoption reject crisis corruption atomically and accept the corrected packet |
| `mental-crises-presentation-v211` | confused-wander shares its actual label, refuses direct orders and keeps the recorded cause in the journal |
| `milk-food-v120` | milk is an edible raw ingredient without a raw-meat thought |

## Groupe 37

Le premier passage atteint 1036 fichiers et 7015 cas, dont 6690 verts, 276 échecs et 49 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `mini-turret-driver-v212` | hold-fire cancels acquired warmup, but engaged burst survives policy and power loss then resumes exactly once |
| `mining-skills-save-v204` | 185 is strictly validated before a neutral migration: damaged ore and captured stroke remain untouched |
| `mining-skills-save-v204` | legacy checkpoints and deltas reject future Mining keys, including own undefined, before replacing the base |
| `mining-skills-save-v204` | visitor departures preserve Mining profiles and reject corrupt checkpoint/delta archives atomically |
| `mining-skills-save-v204` | pod departures preserve Mining profiles and reject corrupt checkpoint/delta archives atomically |
| `misc-demo-v180` | V180 public refuge is sealed, physically supplied, and one real step resolves its introductory Cassandra ticket |
| `misc-demo-v180` | V180 real warm ramp keeps roof air cooler and wood conserved across an exact saved continuation |

## Groupe 38

Le premier passage atteint 1064 fichiers et 7207 cas, dont 6880 verts, 277 échecs et 50 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `native-action-icons-v479` | has visible named artwork for every delivered tool, floor, category and research project |

## Groupe 39

Le premier passage atteint 1092 fichiers et 7373 cas, dont 7044 verts, 279 échecs et 50 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `native-front-home-story-catalogue` | Home and Scenario keep distinct navigation controls, unavailable scenarios and the Options return path |
| `native-info-card` | shows only species trainables and separates maintenance intent from acquired progress, without filling an invented journal |

## Groupe 40

Le premier passage atteint 1120 fichiers et 7533 cas, dont 7202 verts, 281 échecs et 50 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `native-pawn-identity-378` | shows pending movement/heterogeneous queues with player-facing names |
| `native-pregame-setup-layout` | wide setup keeps all12 skills and8 names reachable at720px; portrait uses the right header space, not Bio padding |

Deux oracles historiques sont corrigés. Le résumé suit le préfixe mobilité réservée avant la file générale. La création vérifie la vraie carte Bio, ses douze compétences et les huit noms visibles à 720 px, avec le portrait à droite. Les assertions portent sur les rectangles visibles.

## Groupe 41

Le premier passage atteint 1148 fichiers et 7754 cas, dont 7421 verts, 283 échecs et 50 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `native-thing-panes` | keeps every control of the old animal dossier reachable |
| `native-windows-choices` | validates schema 386 before the number-only migration and grants no letter choices retroactively |

Défaut produit corrigé dans la fiche animale : le tableau complet des cinq politiques vétérinaires atteint la carte Santé. Le test active successivement les cinq vraies commandes et vérifie leur effet dans le monde. L’oracle des lettres construit un vrai schéma 386 avec `asOldSchema`, refuse toujours la lettre future et conserve exactement l’archive historique. Reprise des groupes 40 et 41 sur les quatre fichiers, 29 cas verts.

## Groupe 42

Le premier passage atteint 1176 fichiers et 7881 cas, dont 7542 verts, 288 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `natural-rubble-presentation-256` | keeps six historical slots and allocates actual visible variants for both new rubble kinds |
| `natural-terrain-movement-v256` | a declared8x8 real empty-landscape fixture separates physical movement, route perception and finished bridge/floor overrides |
| `natural-scene-presentation/traces` | default mutable readScene and literal read preserve Proxy trace, values and current changes |
| `natural-scene-presentation/traces` | holes and sentinel throws retain exact reads, partial changes and subsequent recovery |
| `natural-scene-presentation/traces` | historical getter reentrance introduces no new scope, callback or mutable read behavior |

## Groupe 43

Le premier passage atteint 1204 fichiers et 8084 cas, dont 7743 verts, 290 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `navigation-budget` | goal-bounded floods retain the full-flood nearest food and exact path across ties, walls and unreachable goals |
| `nutrient-paste-logistics-v282` | a kitchen without stockpile zones fills its hopper by ordinary hauling and resumes while carrying |

Les coûts de trajet sont vérifiés en ticks Core pour un humain et en coûts fixes pour le champ anonyme. Celui-ci est comparé sur 120 cartes à un Dijkstra indépendant qui compte aussi le coût du gazon. Le porteur de trémie transporte la pile entière de la fixture. La reprise en main, la livraison et la relecture restent vérifiées. L’atlas de saleté vérifie ses 11 familles physiques, les trois alias de peinture et la présence réelle des deux types de gravats. Ces quatre fichiers passent. Les traces Proxy du groupe 42 conservent leurs assertions exactes en attendant l’analyse du lecteur de rendu.

## Groupe 44

Le premier passage atteint 1232 fichiers et 8317 cas, dont 7967 verts, 299 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `origami-bestiary-geometry` | covers all56 current species while distinguishing36 source recipes,9 adaptations and11 protected identities |
| `origami-endpoint-color` | all P/K/M color samples execute before the first coverage If; neither endpoint nor fractional branch contains an implicit-derivative texture sample |
| `origami-endpoint-color` | actual Standard retains nine executed P/K/M reads near and three far, and Default/explicit-zero preserve their existing strict guards |
| `origami-endpoint-color` | real ResourceLayer construction selects endpoints only for its zero-relief painted body and wind clone |
| `origami-extra-assets-contours` | extra Origami solids use real face-ribbon meshes with the body pose, masks and resident instance streams |
| `origami-extra-assets-contours` | capsule ribbon width and irregularity change only model-space positions while retaining the source mesh and fade graph |
| `origami-extra-assets-contours` | door capacity replacement rebinds brush instance streams and retires the obsolete ribbon geometry |
| `origami-flora-props` | resource integration retains two opaque sources and four batched reference companions, masks, wind and growth |
| `origami-flora-props` | physical grass retains one resident surface with a matching Origami brush companion |

Le catalogue des modèles compare tous les résidents à la liste des espèces, avec les deux alias explicites poule/dindon et oie/canard. Le manifeste inclut l’alphacastor et la boucle contrôle la géométrie de chaque ajout. Les cinq cas du fichier passent.

## Groupe 45

Le premier passage atteint 1260 fichiers et 8413 cas, dont 8058 verts, 304 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `origami-opaque-elephant-atlas` | complete actual elephant fits2048 at256 density with all clinical/UV bits and all372 triangles retained |
| `origami-reference-painter-edges` | keeps the original physical skirt arithmetic and triangle/UV emission |
| `origami-relief-lod` | real Origami surface, ink and wear factories share one gate while Default and explicit zero admit none |
| `origami-resource-contours` | empty crop painted bands share resident transforms and restore the public compile warmup counts |
| `origami-resource-zero-wear` | a real zero-wear resource layer never creates wear materials, meshes or registrations |

Les oracles de rendu vérifient les surfaces résidentes qui portent leur trait, l’usure indépendante, les repères source et joints anatomiques préservés de l’éléphant, et la couverture de papier dans le même canal. Les vérifications de visibilité, de croissance, de l’occupation réelle de leurs instances, de retrait de géométrie, de relâchement des ressources et de refus de l’usure désactivée restent actives. Les emplacements des lectures de hauteur et les retours arrière utilisent le vrai compilateur ou l’API native de préparation. Aucun code de rendu n’a été modifié.

## Groupe 46

Le premier passage atteint 1288 fichiers et 8595 cas, dont 8236 verts, 308 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `origami-zero-pipeline` | only style or an enabled-effect boundary requires a new display preparation |
| `origami-zero-pipeline` | a rejected effect boundary cannot partially change preferences, uniforms or pending paint demand |
| `origami-zero-pipeline` | zero relief removes height sampling while retaining RGB sampling, face masks and contour alpha sampling |
| `owned-deterioration-structures` | membership/order edits, checkpoints and genuine two-map projections remain full structural boundaries |

## Groupe 47

Le premier passage atteint 1316 fichiers et 8794 cas, dont 8434 verts, 309 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `party-ui-v472` | V472 old and unknown future schema views stay closed |

## Groupe 48

Le premier passage atteint 1344 fichiers et 8963 cas, dont 8597 verts, 315 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `pawn-portrait-common-rig` | portraits project true common-rig triangles with Source nose/jaw/torso, distinct apparel/eyes and the real stowed EMP attachment in both styles |
| `pemmican-persistence-v389` | 247 migration preserves both maps, motion, policies and archives literally, granting only the schema number |
| `pemmican-persistence-v389` | future pemmican tokens refuse before old migration across item, policy, progress, recipe, archives and either map |
| `pemmican-persistence-v389` | old checkpoint and delta reject future records without changing the last adopted snapshot |
| `pemmican-presentation-v389` | V389 research node reads actual integer micro-points, distinct placement and schema admission |
| `personal-orders-transport-378` | public rejects schema377 future fields and malformed378 data before adoption |

## Groupe 49

Le premier passage atteint 1372 fichiers et 9095 cas, dont 8724 verts, 320 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `planet-group-domain` | preserves physical contact, per-member meeting/exit cells and original collective owners |
| `planet-group-domain` | redirects from the engaged boundary, retains its cost, and emits a single arrival after the zero checkpoint |
| `planet-group-domain` | rests for the whole night even at100 or across95, resumes at06, and keeps the strict22/final-push boundaries |
| `planet-validation-context-v217` | real group formation and physical departure retain all owner and conservation guards with an opaque planet context |
| `plasteel-knife-presentation-v444` | the new blank uses a finite resident cargo range without extending either ordinary pawn rig |

## Groupe 50

Le premier passage atteint 1400 fichiers et 9234 cas, dont 8853 verts, 330 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `pod-rescue-demo-v187` | published capsule scene matches its explicit generator and manifest checksum, with no patient fabricated |
| `pod-rescue-transport-v187` | schema 174 is validated before a neutral migration; pod world and pawn fields cannot be smuggled into it |
| `pod-rescue-transport-v187` | cheap snapshot decoding rejects incoherent pod deltas atomically and retains the previous adopted state and revision |
| `power-validation-v286` | each read detects parent removal or movement instead of preserving formerly valid connections |
| `power-validation-v286` | a refused delta preserves its predecessor and the same valid packet remains admissible |
| `power-validation-v286` | checkpoint replacement cannot inherit a previously accepted electrical parent |
| `predation-navigation-v191` | weighted directed furniture/floor routes, open/closed door corners and fence permission match two independent references |
| `predation-navigation-v191` | fresh captures observe obstacle and floor edits at the same tick while preserving World and both PRNGs |
| `prepared-crop-timber-producers` | actual crop growth/tint and writer transitions retain canonical IDs; leafless, retirements and recycling update only actual demand |
| `prepared-crop-timber-producers` | real crop capacity growth preserves sparse variant IDs and stays within eight actual vertex buffers |

## Groupe 51

Le premier passage atteint 1428 fichiers et 9420 cas, dont 9035 verts, 334 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `prison-break-save-v269` | breakout is prospective schema 204 and old saves migrate without adopting a history |
| `prison-break-save-v269` | active and completed histories round trip without changing pawn, possessions or RNG |
| `prison-break-save-v269` | a malformed active delta resyncs atomically and does not consume the valid revision |
| `prison-break-v269` | saving before the next hash check preserves stream, activation and the played continuation |

## Groupe 52

Le premier passage atteint 1456 fichiers et 9572 cas, dont 9174 verts, 347 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `prosthetics-presentation-v449` | original prosthetic shapes reuse ground/cargo/portrait geometry and leave the ordinary human rig unchanged |
| `prosthetics-presentation-v449` | storage and item information expose one physical prosthesis per item without weapon quality or fictitious clinical effects |
| `pump-shotgun-322` | visitors may sell a pump shotgun or an EMP launcher from schema 322, with the same random draws |
| `raids-v105` | a failed introductory opportunity does not make the first ordinary raid fixed |
| `raids-v105` | intro is fixed; an adopted Cassandra occasion has priced physical raiders and saved roster |
| `raids-v105` | minimum ordinary budget makes one physical melee drifter with knife durability |
| `rain-electric-demo-v194` | a real first continuation adopts the stream, makes the Core97 contact and replays exactly after it |
| `rain-electric-demo-v194` | the published forty-fourth scene matches its strict generated initial state and exact SHA |
| `rain-electric-save-v194` | strict 180 migration stays neutral until actual resume, and forbids future rain state |
| `rain-electric-save-v194` | schema 180 refuses a future tailoring switch or flick job independently of rain state |
| `rain-electric-save-v194` | an old disconnected tailoring bench migrates neutrally and starts only after a real resumed tick |
| `rain-electric-v194` | the installed catalogue properties, real activity, battery threshold and anchor roof remain distinct |
| `ranged-mech-presentation-v219` | a real ranged expiry emits one existing shot cue at the mechanical origin and loading that record emits none |

## Groupe 53

Le premier passage atteint 1484 fichiers et 9725 cas, dont 9317 verts, 357 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `ranged-mech-ui-transport-v219` | both new corpses use their original identity/body and reject mismatched anatomy atomically in checkpoints and deltas |
| `ranged-mech-ui-transport-v219` | 196 keeps Scyther legal but refuses ranged bodies, actors and own future corpse filters without adopting a revision |
| `ranged-mech-ui-transport-v219` | historical cooldown cannot alias any collective member or item after its real physical departure |
| `ranged-mech-ui-transport-v219` | inspector switches 32/30/20 actual rows, keeps literal target names and focusable reasons, and separates suspended Busy history |
| `recreation-chess` | a colon delivers real wood and completes a chess-table construction job |
| `recreation-chess` | two players use distinct adjacent seats; only active play gives joy and intellectual XP, and survives replay |
| `recreation-chess` | seat destruction releases chess before a save and V121 migration adds no retroactive play |
| `recreation-chess` | chess needs manipulation, stops on loss of both hands, and reports the real activity |
| `recreation` | physical horseshoes: delivered construction, three reserved players, transit, interruption, occlusion and exact saves |
| `recreation` | skygazing requires arrival; unavailable or boring activities give no joy; V123 migration adds no past joy |

## Groupe 54

Le premier passage atteint 1512 fichiers et 9877 cas, dont 9468 verts, 358 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `resident-resource-base-v431` | resident crop references preserve complete matrices, colors, slots and upload ranges through growth and actual blight |

## Groupe 55

Le premier passage atteint 1540 fichiers et 10034 cas, dont 9622 verts, 361 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `retours-20261122-visual-selection` | every species keeps baby < juvenile < adult, including the smaller Core goat and pig babies |
| `retours-20261128-inspection` | finished shelf opens the unified storage layout with fixed settings/search and a separate catalogue, including narrow scroll |
| `review-regressions-v349` | V349 expiry at the exact pile cap replaces one retired wrapper with one physically planned new stack atomically |

## Reprises des groupes 49 à 55

- Les verrous de caravane du contrôle planétaire V217 utilisent le vrai ordre de zone de foyer. Le contrôle distinct de l’ancien voyage collectif travaille sur des données antérieures au registre de campagnes.
- Les capsules de secours et les évasions utilisent des sauvegardes produites respectivement aux schémas 174 et 203. Les contrôles conservent le refus de données futures, la propriété, l’horloge et l’identité complète après lecture. La réception des messages électriques et la récupération des prisonniers comparent la projection réellement publiée.
- Les contrôles de terrain conservent une référence de coût indépendante, y compris la pénalité Core de l’herbe et du sol en poursuite. Les formes du couteau, des cultures et des arbres suivent le catalogue résident en contrôlant les plages et les formes utiles.
- Les 17 contrôles pluie et appareils sont verts. L’atelier provient d’une stricte sauvegarde 180, le scénario publié garde son SHA et sa décharge à Core97, le catalogue des équipements conserve son ordre et chaque admissibilité est éprouvée. Le contrôle commercial du fusil à pompe compare les véritables catalogues 321 et 322, avec le même état aléatoire sur les deux bras.

## Groupe 56

Le premier passage atteint 1568 fichiers et 10173 cas, dont 9758 verts, 364 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `rocket-swarm-414` | a selected colonist walks into contact and arms the reserved launcher after reloading |
| `room-commands-v329` | disposes old command owners on two Core OFF/ON cycles and ignores their delayed callbacks |
| `room-market-value` | compte chaque sol construit, mais pas le naturel ou le bois brûlé |

## Groupe 57

Le premier passage atteint 1596 fichiers et 10399 cas, dont 9977 verts, 371 échecs et 51 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `rules-page` | names existing files, symbols, notes and related rules |
| `rules-page` | copies the values of the code |
| `rws-developer-import-381` | normal schemas and missing or falsified exception records are refused; 380 normal migration creates no marker |
| `rws-developer-import-381` | a native existing bill runs before research, reloads mid-work, and cannot be added by command |
| `sandbags-bridge-v207` | same-tick sandbag damage and destruction deltas retain old Worlds and refuse a corrupt late ledger atomically |
| `sandbags-bridge-v207` | physical sandbag deconstruction publishes its prospective textile ledger and ground restitution without altering earlier frames |
| `sandbags-bridge-v207` | corrupt sandbag checkpoint/delta structure, blueprint, removal, package and future 188 fields leave decoder revision intact |

## Groupe 58

Le premier passage atteint 1624 fichiers et 10594 cas, dont 10162 verts, 380 échecs et 52 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `sandbags-navigation-v207` | pass-through cost42 and shared non-repetition preserve weighted route and a real saved travel segment |
| `sandbags-production-v207` | deconstruction halves the actual textile recipe, records only prospective losses and refuses failed preflights |
| `scenario-save` | V79 is validated before a neutral migration; unknown origins are never inferred |
| `scene-application-context-v434` | shared confirmed geometry and same-tick changes match literal roof/support/source inputs and public light bytes |
| `scene-application-context-v434` | public mutable Worlds cannot prepare, while old admitted endpoints and values remain exact across same-tick geometry changes |
| `scene-resource-index-v228` | indexed tree lookup and expired pending fallback preserve reserved chopping recoil |
| `schedules` | 24 plages atomiques : frontières de sommeil, passage minuit/aube, lit physique et continuation exacte |
| `schedules` | fatigue adulte, effondrement probabiliste et migration V11 préservent les états et le rejeu |
| `schema-379-save` | 378 migration changes only the version after its complete original validation |

## Reprises des groupes 56 à 58

- Les archives strictes 196 rétablissent les références de la Mante et de la caravane originelle. La garde des historiques de tir reconnaît désormais un humain déjà parti avec son groupe. Les sauvegardes et les messages refusent une identité de matériel employée comme acteur.
- Le registre public des règles énumère 25 armes effectivement utilisables à distance. Le test retrouve la preuve de la portée de l’analyseur dans le calcul qui décide du lien.
- Les messages de sac de sable continuent de rejeter chaque corruption avant d’adopter la bonne révision. La référence de l’état adopté vient de la vraie projection de la carte. La preuve du bois récupéré au plafond des piles conserve le vrai tick, le grand livre et la relecture. Le tirage du producteur est aussi contrôlé à l’instant exact de la péremption.
- Les sols `AncientTile` et `AncientConcrete` ont un `MarketValue` nul dans `Data/Core/Defs/TerrainDefs/Terrain_Special.xml`. La fixture de la salle interactive emploie les réglages d’ombre normaux.

## Groupe 59

Le premier passage atteint 1652 fichiers et 10719 cas, dont 10283 verts, 384 échecs et 52 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `schema-386-migration` | 385 migrates by number only, without creating a queue or granting resources |
| `schema-386-migration` | both import floor layers and an existing queue survive the schema 385 migration |
| `scout-save-v182` | schema 170 migrates neutrally and rejects a future scout field before migration |
| `scout-save-v182` | malformed loading owners are refused as validation errors before ordinary pile validation |

## Groupe 60

Le premier passage atteint 1680 fichiers et 10937 cas, dont 10497 verts, 388 échecs et 52 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `ship-casket-mapremoved-v453` | real MapRemoved retains all three original spatial holders, clears the real bed and preserves RAW/public owners |
| `ship-casket-owners-v453` | one original holder rejects duplicate actors/local markers and old/future transport without a resource rescan |
| `ship-casket-owners-v453` | lancer keeps a real human carrier edge through RAW/public and release, without changing autonomous or historical speed |
| `ship-casket-owners-v453` | pikeman keeps a real human carrier edge through RAW/public and release, without changing autonomous or historical speed |

## Groupe 61

Le premier passage atteint 1708 fichiers et 11101 cas, dont 10650 verts, 399 échecs et 52 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `ship-reactor-construction-v451` | reactor pays four exact ingredients and rotates its native centered42-cell footprint without moving old shapes |
| `ship-reactor-construction-v451` | both ship projects require real advanced bench and analyzer, preserve their own progress and close old/future formats |
| `shooting` | command → preparation → real emission → medical impact, precise Core cadence and replay of every phase |
| `shooting` | V55 migration is strict; current phase shape and skill cannot conceal invalid ownership or timing |
| `short-bow-316` | visitors may sell a short bow from schema 316, with the same random draws |
| `short-circuit-explosions-v266` | the captured LOS remains closed after a wall is destroyed by the Bomb wave |
| `short-circuit-explosions-v266` | retired conduit provenance binds the report rather than a turret identity heuristic |
| `short-circuit-explosions-v266` | mid-wave JSON continuation preserves every cursor, identity, fire draw and physical consequence |
| `short-circuit-explosions-v266` | Flame uses mechanical Heat armor with zero penetration and retains the weapon RNG |
| `silver-surface-v382` | strict242 migration preserves currency, deep silver and both maps without generating a surface vein |
| `silver-surface-v382` | surface silver survives confirmed checkpoint/delta and historical future ore is rejected without replacing the current view |

## Groupe 62

Le premier passage atteint 1736 fichiers et 11346 cas, dont 10878 verts, 416 échecs et 52 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `site-save` | real V82 snapshot migrates without inventing a site, terrain, clock or new stock; future data is rejected before migration |
| `site-save` | new site provenance, physical landing and both new soils survive continuation and snapshot patches |
| `site-save` | site contracts reject missing/foreign provenance and natural floor costs agree with search without changing historical soils |
| `site-soil` | site soils support physical sowing and harvest, distinct growth, strict old saves and exact continuation |
| `skills-passions-372` | 371 migrates by its number only; nothing is regenerated |
| `smelting-core-v311` | a power cut during held transport keeps the original weapon and leaves RNG and bill untouched |
| `smelting-persistence-v311` | malformed weapon stage, condition, quantity, progress and forbidden state share file and Decoder refusal |
| `smooth-floor-rules-v458` | the granite substrate has closed prospective admission, with no materials or research |
| `smooth-floor-rules-v458` | the limestone substrate has closed prospective admission, with no materials or research |
| `smooth-floor-rules-v458` | the marble substrate has closed prospective admission, with no materials or research |
| `smooth-floor-rules-v458` | the sandstone substrate has closed prospective admission, with no materials or research |
| `smooth-floor-rules-v458` | the slate substrate has closed prospective admission, with no materials or research |
| `smooth-floor-save-v458` | valid280 BEFORE world migrates by number alone without mining, smoothing, job, inventory or random adoption |
| `smooth-floor-save-v458` | real new intent and real completed terrain cannot enter280 before migration, including fresh public delta and sparse terrain owner lanes |
| `smooth-floor-save-v458` | future282 cannot enter RAW, tile domain or fresh public checkpoint/delta, preserving the current world |
| `smooth-floor-save-v458` | a real ongoing captive prosthesis service from280 migrates to281 by number alone with request, task, doses and anatomy unchanged |
| `snow-surface-v376` | strict 238 migration leaves the snow domain absent and rejects future spellings |

## Groupe 63

Le premier passage atteint 1764 fichiers et 11489 cas, dont 11012 verts, 425 échecs et 52 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `social-conflict-migration-v125` | V124 social gathering migrates to V125 without invented disputes or fights |
| `social-conflict-v125` | a reciprocal fight saves mid-combat and cancellation reconciles both markers on the next social pass |
| `social-recreation-v124` | sick visit reserves a physical place and gives both people joy only after arrival |
| `social-recreation-v124` | one table seat arbitrates social relaxation against a meal and disabling the point interrupts it |
| `social-recreation-v124` | a patient leaving medical rest after the visitor acts remains saveable until the next tick cancels the visit |
| `social-traits-demo-v134` | V134 catalog scene retains the authored personalities and a real directed exchange through replay |
| `spatial-contracts` | eight-direction routes agree with an independent relaxation oracle and preserve geometric travel time |
| `spatial-contracts` | civil crossing preserves beds, opposing cargo, every edge and exact continuation without pushing other actors |
| `spatial-contracts` | floor stacks enforce identity, reserved destination type, migration and atomic refusal when no drop fits |

## Groupe 64

Le premier passage atteint 1792 fichiers et 11814 cas, dont 11329 verts, 433 échecs et 52 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `special-textiles-383` | admits each genuine material, all 29 garments, native HP rounding, thermal ratings and economic data |
| `spike-trap-impact-v315` | temporal health preparation happens only in the draft and matches the ordinary producer |
| `spike-trap-impact-v315` | carrier fall releases the same living animal and retains its captured edge |
| `spike-trap-navigation-v315` | trap costs are actor-specific, additive to terrain/material, and generic standability remains open |
| `spike-trap-navigation-v315` | allowed-area crossing penalty and trap avoidance coexist without an extra physical area delay |
| `spike-trap-navigation-v315` | real human movement pays trap delay once and only on entry, not on departure |
| `spike-trap-navigation-v315` | animal routes share the existing flood and physical trap delay stays four ticks despite search scaling |
| `spike-trap-navigation-v315` | packed traps and blueprints produce no avoidance or walking delay; frames keep only their ordinary frame cost |

## Groupe 65

Le premier passage atteint 1820 fichiers et 11975 cas, dont 11483 verts, 440 échecs et 52 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `starting-world` | 229 migration validates before changing the schema and never invents prospective geography |
| `starting-world` | snapshot admission preserves its confirmed world when a new climate is removed or contradicted |
| `stone-buildings` | V32 migration preserves in-flight wood work and blocks; stone buildings and loss ledgers cannot hide in old saves |
| `storage-condition-demo-v188` | published storage scene matches the generator and checksum with six ground objects and no completed task |
| `storage-tree-ui-v301` | supported catalogue and packed furniture each have exactly one reachable permission |
| `storage-tree-ui-v301` | empty and all permissions include the furniture domain without inventing an ItemId |
| `storage-tree-ui-v301` | complete kinds stay category-only, a partial kind whitelists every selected kind |

## Reprises des groupes 61 à 65

- Les compétences 371, le lissage 280 et la neige de l’archive 238 repassent leurs 37 cas. Les sauvegardes 280 sont produites avec le moteur d’origine avant le minage, après excavation et pendant une chirurgie active. Elles conservent leurs interdictions et leur continuation. La scène de publication confirme aussi les deux niveaux des rayonnages et ses trois observations successives d’éclairage.
- Le report d’ordres de fonte peut conserver du travail déjà payé pendant un retour au matériau depuis le schéma 400. La garde actuelle doit refuser le travail qui dépasse le total réel de la recette. Le tirage du passage avec la cargaison se compare à son état juste avant l’interruption réelle.
- La préparation sociale ne doit pas laisser le budget de chemin au tick précédent. Les deux fichiers sur la récréation et les conflits passent leurs contrôles de reprise. Le passage du voyageur exige une véritable réservation annulée par le service de couchage. Le fichier spatial reste en rejeu sur ce point et sur le passage historique d’un tas superposé du schéma 5 au 6.
- L’arbre de stockage omettait 21 objets. L’arbre du produit reprend les catégories Core des aliments, des matières végétales, des drogues et des objets. Le contrôle vérifie la couverture de tout le catalogue et la conservation de la permission de chaque objet. Le comportement actuel de la scène historique est comparé sur les six objets, leurs cases, les réglages des deux zones et les affectations qui produisent le transport.
- Les anciens cas géographiques rejouent un vrai scénario 82 à 32 × 32 et un vrai départ 229. La construction en bois du schéma 32 rejoue une sauvegarde produite pendant le travail. Ces trois reprises attendent leur résultat final.

## Groupe 66

Le premier passage atteint 1848 fichiers et 12169 cas, dont 11668 verts, 449 échecs et 52 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `structure-navigation-commit-v433` | a completed wall blocks the later colonist in the same engine tick after an earlier search warmed geometry |
| `structure-navigation-commit-v433` | a real released carried patient springs a trap after geometry was read; the later route immediately loses its avoidance surcharge |
| `structure-navigation-commit-v433` | the environment commit refreshes in-place fence→door membership without array or length changes |
| `structure-navigation-commit-v433` | the environment commit refreshes in-place fence-gate→door membership without array or length changes |
| `structure-phases-v305` | confirmed K recaptures ignore damage and fuel clocks while preserving a real medical phase |
| `structure-phases-v305` | A to C is composed from C after D without changing retained graphs or exposing D values |
| `structure-phases-v305` | no changed ordinal pays no tuple JSON; full, order, membership, copy, same World and clear re-read |
| `stylized-surfaces` | stone fragments and cut blocks have several pastel tones in one existing pile batch |
| `stylized-surfaces` | vegetation uses textured geometry at both distances and switches existing batches to plain materials |

## Groupe 67

Le premier passage atteint 1876 fichiers et 12295 cas, dont 11790 verts, 453 échecs et 52 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `temple-threats-v256` | Temple mechanical originals sleep outside the raid calendar and resume their closed format |
| `temple-threats-v256` | the common melee decision spends no search while asleep and acquires actual contact after wake |
| `temple-threats-v256` | the existing ranged admission accepts an awake Temple duty without borrowing mechActive |
| `test-colony-library` | published catalogue keeps six V98 entries and lists the V101/V103/V104/V105/V106 demonstrations with exact bytes and valid migration |

## Groupe 68

Le premier passage atteint 1904 fichiers et 12514 cas, dont 11996 verts, 458 échecs et 60 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `torch-persistence-v390` | 248 validates both original maps before a neutral249 migration, preserving literal people, policies and paused continuation |
| `torch-persistence-v390` | future torch kinds in jobs, structures, queued targets, archives, secondary maps and packet upserts refuse before migration |
| `torch-persistence-v390` | Decoder rejects old future checkpoints and current invalid fuel deltas without changing the confirmed witness |
| `trade-economy` | preplans finite inventory deterministically; missing categories never increase supported selection weights |
| `trade-storage` | V87 retains its 75-unit policies on migration and refuses an out-of-version capacity before migration |

## Groupe 69

Le premier passage atteint 1932 fichiers et 12798 cas, dont 12271 verts, 467 échecs et 60 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `traits` | mood and nerves are independent: exact thresholds, no instant happiness, sleep freeze and real crisis above neutral threshold |
| `traits` | strict neutral migration, conflicts/duplicates/unknowns, mutable copies and snapshots retain the exact personality |
| `traits` | arrival traits are announced, persist in the letter, transfer once and leave old pending offers neutral |
| `travel-entry-root-v256` | missing real caravan runtime refuses before clock, needs, incidents, owners or RNG can advance |
| `tuque-persistence-v384` | new permissions and20-unit bill are prospective, research gated and versioned without touching old durations |
| `tuque-persistence-v384` | 244 migration validates BOTH maps, preserves literal permissions and rejects every future tuque container |
| `tuque-persistence-v384` | an old helmet action cannot inherit a tuque replacement duration and future snapshots resync without adoption |
| `tutorial-start-checks` | a tutorial draws eight candidates who can all fight; other games draw as before |
| `ui-item-information-v199` | nutrition is per consumed unit and supported mass explicitly belongs to commercial expeditions |

## Groupe 70

Le premier passage atteint 1960 fichiers et 13024 cas, dont 12469 verts, 495 échecs et 60 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `utility-apparel-416` | requires actual research, checks ingredients and strips new catalogue content from 415 |
| `v90-persistence` | V89 is validated strictly, then receives only prospective V90 persistence |
| `v90-persistence` | V90 rejects broken furniture, apparel calendars and policy references |
| `v90-persistence` | Mobilier complexe is an independent 300-point project and Crashlanded revision 5 provenance |
| `validation-identities-v287` | a refused identity delta does not retain captured membership or damage an older accepted view |
| `validation-namespace-context` | RAW and non-strict query keep historical permissive owner IDs until strict context is enabled |
| `validation-resource-reuse-context-v295` | growth-only and inherited sparse packets reuse facts and retain exact old Worlds |
| `validation-resource-reuse-context-v295` | fresh clocks and owner identities are revalidated despite projection reuse, then recover atomically |
| `validation-resource-reuse-context-v295` | invalid growth and throw do not publish a pending projection or corrupt subsequent reuse |
| `vegetarian-fine-persistence-v155` | V154 to V155 changes only schema version and preserves deterministic continuation |
| `vegetarian-fine-persistence-v155` | declared V154 rejects future piles, carried food, storage, policy, spoilage and illness |
| `vegetarian-fine-persistence-v155` | declared V154 rejects future bills and filters on active and packed stoves |
| `vegetarian-fine-persistence-v155` | fire and trade records reject future meal identities before V155 |
| `vegetarian-fine-persistence-v155` | queued and active physical vegetarian tasks survive V155 and cannot appear in V154 |
| `vegetarian-fine-persistence-v155` | declared V154 rejects a new meal in a frozen visitor possession |
| `vent-v383` | strict243 migration is neutral on both maps and rejects future state, kind and packed/archive domains |
| `veterinary-care-v277` | deer receives one physical dose for its own two anatomical wounds |
| `veterinary-care-v277` | gazelle receives one physical dose for its own two anatomical wounds |
| `veterinary-care-v277` | muffalo receives one physical dose for its own two anatomical wounds |
| `veterinary-care-v277` | dromedary receives one physical dose for its own two anatomical wounds |
| `veterinary-care-v277` | patient death during medicine transport releases the claim and preserves medicine on saturated ground |
| `visitor-care-clinical-v360` | V360 rejected queued request has no invitation, drops, RNG, IDs or other command side effects |
| `visitor-care-clinical-v360` | V360 actual deposit enables normal tending from colony medicine, clinical rest, then unchanged visitor departure |
| `visitor-care-clinical-v360` | V360 drafted Doctor0 physically rescues a neutral visitor, clears only old tactical intents and preserves draft authority |
| `visitor-care-clinical-v360` | V360 cancellation of a real drafted rescue edge retains the admitted neutral patient instead of continuing or teleporting it |
| `visitor-carriers-390` | a downed carrier drops its exact stock and trade keeps the other carriers |
| `visitor-carriers-390` | a dead carrier drops its exact stock and trade keeps the other carriers |
| `visitor-carriers-390` | 389 migration changes the number alone and rejects prospective carrier ownership |

## Groupe 71

Le premier passage atteint 1988 fichiers et 13150 cas, dont 12588 verts, 502 échecs et 60 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `visitor-clothing-314` | visitors now carry every represented clothing family and stuff, with the same random draws as before |
| `visitor-lord-389` | migration keeps the exact previous visit and rejects future lord duties on a 388 save |
| `weather-incidents-save-v265` | actual ordinary tickets select the two new incidents once, without spending World RNG |
| `weather-incidents-save-v265` | schema199 validates first and migrates neutrally; adoption waits for an ordinary played step |
| `weather-incidents-save-v265` | strict snapshot rejection is atomic and a repaired checkpoint preserves old views |
| `weather-incidents-save-v265` | both incidents resume and expire through real simulation steps with one end notification |
| `wild-plant-generation-256` | V421 preserves eager tail read groups, tag rereads, empty strings and sparse tag semantics |

## Groupe 72

Le premier passage atteint 2016 fichiers et 13295 cas, dont 12728 verts, 507 échecs et 60 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `wildlife-reservations-v153` | ordered food proposals match the frozen pre-index oracle with active and queued claims |
| `wood-near-drop301` | Near keeps a real partial absorption when the only available cell fills, rather than reverting a failed full plan |
| `wooden-surgery-orchestration-v275` | real bed admission, wood and two-dose delivery, atomic administration and completion survive exact checkpoints |
| `wooden-surgery-orchestration-v275` | hand and foot installations share the real provider and their own work amounts rather than an amputation result |
| `wooden-surgery-orchestration-v275` | a completed failed installation spends the delivered materials, grants work XP and retains physical consequences without retry |

## Groupe 73

Le premier passage atteint 2044 fichiers et 13439 cas, dont 12843 verts, 525 échecs et 71 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `worker-pause-publication-v486` | pause confirms a played batch without duplicating its real last-tick audio or losing motion |
| `worker-pause-publication-v486` | every explicitly requested intermediate presentation phase remains at its played tick before pause0 |
| `worker-pause-publication-v486` | nonzero controls apply at the current point; the20ms wake funds only the later real batch |
| `worker-pause-publication-v486` | a real regular first-step raid pause remains immediate and its urgent token survives a later manual pause |
| `worker-pause-publication-v486` | pause-publication failure is unknown, preserves the played batch and stops later simulation work |
| `world-factions-v256` | scalar stock extraction preserves legacy arrival output, freshness no-op and strict restock boundary |
| `world-generation` | regional Core geology is persistent, coherent, independent of work RNG and strictly migrated |
| `world-generation` | same seed reproduces every entity; rectangular boundary fixtures and saved edited maps remain valid |
| `world-generation` | tutorial resources support a wall and stool even on tiny generated fixtures, including save during work |
| `world-map-knowledge-v255` | removing the original map preserves only its validated filth witness through a plain away-owner view |
| `world-map-registry-v255` | 254 validates both literal maps before neutral registry255 wrapping; future fields on either map refuse |
| `world-map-registry-v255` | two actual formations reserve independently, refuse stolen sources/members and preserve cancellation cargo |
| `world-map-registry-v255` | last original colony can be abandoned with a real departed caravan; mapless save/reload and settlement preserve owners |
| `world-map-registry-v255` | legacy stocks stay distinct through migration and origin abandonment without a retrospective merge |
| `world-map-registry-v255` | RAW local-group state is fully guarded and duplicate cargo identities never disappear behind metadata |
| `world-map-transport-v255` | active local formations use actual owners and inactive formations are only bounded references |
| `world-map-transport-v255` | physical camp-root promotion retains pre-tick episodes and reports a simultaneous new arrival once |
| `world-map-transport-v255` | last-map campaign packet stays usable for actual caravan and post state, with no active map invented |

## Groupe 74

Le premier passage atteint 2072 fichiers et 13561 cas, dont 12958 verts, 527 échecs et 76 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `furniture-resident-presentation` | unaltered public Aulnes payload keeps the historical placements and their order within each zone, then three distinct pots patch exactly |
| `geographic-resettlement-v257` | commit creates settlement directly, retains original people and exact RAW continuation |

### Reprises des groupes 66 à 74

- Le commerce exotique produisait des piles que ses propres gardes refusaient. Le 450 conserve les deux lances et leurs charges chez la caravane, puis les lances et défenses chez le vaisseau et dans sa livraison. La relecture du 449 reste stricte. Les 29 cas de la reprise du commerce, des utilitaires et des anciens vêtements passent.
- Le contrôle de durée d’une ancienne tâche de casque échantillonnait des vêtements de schémas ultérieurs. Le vrai témoin 244 garde le casque actif à neuf ticks et refuse quatorze ticks. Les tâches modernes conservent leurs matériaux et leurs réservations.
- Les oracles de publication distinguent l’ancienne absence de registre de la présence moderne de ses clefs. Le paquet qui remonte l’horloge est refusé avant la validation des plantes. Le contrôle distinct de croissance future et les contrôles d’identité gardent leur rejet exact.
- Le dépôt de bois utilise un sol réellement remplacé dans la préparation du test. La seule case accessible absorbe une unité et laisse les quatre autres dans le contenant d’origine. La comparaison de flore sépare le catalogue 256 et l’arrivée du champignon de bois au 408.
- Les opérations en bois atteignent leur vraie fin avant le tirage médical de contrôle. Les réussites réservent les bons membres. L’échec consomme les matériaux et conserve les conséquences physiques et l’expérience. Le test de soins des visiteurs a aussi identifié l’attente de rassemblement avant le début de la durée du séjour.
- Les petites sauvegardes synthétiques historiques 26, 87, 89, 199, 244 et 254 proviennent respectivement des moteurs Git `870ddecd`, `d38906a6`, `4e144008`, `4c63e6a5`, `e147f81a` et `0f1a8cc1`. Elles servent de témoins de préparation et de migration sans reprendre de données privées.
- Les huit cas de migration géothermique et les deux cas de construction géothermique passent. Le contrôle de mobilier des Aulnes a pris 164,270 secondes dans le premier passage avec un budget de 20 secondes. Son nouveau budget conserve tous les contrôles de placement, d’ordre et d’identité. Le contrôle de réinstallation attend le refus du service géographique avant hydratation.

## Groupe 75

Le premier passage atteint 2100 fichiers et 13766 cas, dont 13157 verts, 529 échecs et 80 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `migration-final-validation` | without the intermediate checks, v394/les-aulnes-integrees.json loads the same world with the same progress steps |
| `origami-prepared-tree-layer` | the shared final resource family retains the same packed models and435 pages across texture changes |

La reprise des soins des visiteurs termine ses 24 cas. Le test attend la présence effective au lit et la fin du rassemblement avant de vérifier les soins, l’horloge du séjour et le retrait des réservations.

## Groupe 76

Le premier passage atteint 2128 fichiers et 13977 cas, dont 13354 verts, 537 échecs et 86 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `plant-cluster-atlas` | actual plant growth writer reuses shape bins and leaves their buffer version unchanged through growth and stable snapshots |
| `plant-cluster-atlas` | actual Source wind material retains poses while admitted plant material compiles with one array/sampler and no fragment storage |
| `plant-ink-occupancy` | actual Plant main and real shadow programs preserve the common models and use equal explicit Body/Ink gradients before the strict occupancy branch |
| `pod-rescue-save-v264` | immutable public save public/test-saves/v432/les-forges-crash-test.json remains loadable and valid after schema199 migration |
| `prepared-surface-cold-closure-v435` | the actual final RGBA/BI Lambert program stays closed under the real field and fits all native stage budgets |
| `prosthetics-migration-v449` | Les Forges: reconstructed strict272 witness advances by number alone, without surgery, prosthetic, knowledge or RNG |
| `quest-demo-v183` | V183 public scene is a byte-stable 250² colony with a real unanswered offer |
| `reform-complete-v260` | Échec au chargement du fichier |
| `resource-source-coverage-journal` | the actual borrowed Source polygon texture stays declared in both representations while its non-native reader keeps the existing435 native fallback |

- Les six contrôles météo passent en 451. Une vraie éclipse avec zéro occasion locale est acceptée en sauvegarde et en publication. Les valeurs inventées sont refusées et le témoin synthétique 199 conserve son adoption au premier tick joué. Le recommencement jusqu’à expiration reprend le même état.
- Le contrôle de la compilation des arbres passe avec le masque d’ombre fourni par le moteur. Les nombres de pages, de triangles et de sources restent contrôlés à l’identique. La sonde de fermeture du shader confirme l’admission de la texture d’éclairage du terrain quand elle est déclarée comme texture tableau.
- Les délais des deux cas des Forges ont été ajustés après 293,975 secondes pour un budget de 240 sur le balayage des archives et 745,184 secondes pour un budget de 660 sur les prothèses. Les autres cas de ces deux fichiers passent au premier passage.

## Groupe 77

Le premier passage atteint 2156 fichiers et 14101 cas, dont 13460 verts, 547 échecs et 94 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `rock-contiguous-storage` | final owner actual Source kernel uses one storage, large-map eight-page fallback and one again with same-style stable graphs |
| `rws-import` | imports colonists with identity, traits, Core backstories, skills, priorities, health and gear |
| `rws-import` | names every loss in the French report |
| `scalar-ink-resource-cold` | scalar and V67 Resource routes preserve actual layouts/one-bank/main-shadow CPU packing over P-compact-full-BI-P publication |
| `shared-actor-catalog-textures` | the actual actor gallery starts in Pastel with complete human tools and weapon poses, then switches only appearance data |
| `ship-casket-removal-v453` | human: acquired registered campaign Vanish retains the same terminal WorldPawn and exact losses, with no invented death/corpse and exact reload |
| `ship-casket-removal-v453` | animal: acquired registered campaign Vanish retains the same terminal WorldPawn and exact losses, with no invented death/corpse and exact reload |
| `ship-casket-removal-v453` | mechanical: acquired registered campaign Vanish retains the same terminal WorldPawn and exact losses, with no invented death/corpse and exact reload |
| `ship-part-save-v452` | 276 adds hull kinds,275 components continue, and future278 remains closed |
| `ship-part-save-v452` | 275 historical fences cover actual namespaces and sparse public upserts, without reading terrain or getters |

- Les 16 cas du rejeu ciblé des atlas et de la pause passent. Le décor végétal réel est refusé par le petit atlas et garde son dessin direct. La touffe commune admise sert aux mêmes contrôles de stockage des instances, de vent, d’encre et de shaders. La pause garde le premier pas réellement publié à ×6, puis deux vues du même tick Core et le même jeton de lettre.
- Dans le petit RWS synthétique, le télescope, la ceinture bouclier, le thrumbo et le luciférium sont repris. Le rapport donne l’adaptation de la laine de mouton et signale les pertes de date, de brouillard et de flore de cette conversion sans planète. La sonde a vérifié la case du télescope et l’état initial de la ceinture portée.
- Les trois contrôles de disparition en caisson ont dépassé leur délai initial de 30 secondes avec 316,087, 292,376 et 248,600 secondes. Ils réutilisent maintenant la même archive acquise et migrée une seule fois, toujours par le lecteur strict, puis chargent des mondes indépendants. Les trois contrôles restent disponibles séparément.

## Groupe 78

Le premier passage atteint 2184 fichiers et 14280 cas, dont 13627 verts, 549 échecs et 104 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `terrain-journal-v429` | real historical/public inputs keep strict SAVE and shared physical campaign Tile arrays |
| `tutorial-profile-347` | migrates a 346 save by its number only; the profile stays |

Les deux dépassements mesurés sont de 39,088 secondes pour la migration du tutoriel et de 332,260 secondes pour les deux grandes cartes du journal de terrain. Les nouveaux délais gardent les mêmes vérifications. Les six colonies V98 et les six migrations d’armes sur les trois grandes cartes passent.

Le rejeu du masque d’ombre, du lecteur de masques et du chargement avec ou sans validation intermédiaire passe dans les trois fichiers (12 cas). Le lecteur de la texture de masque examiné est le lecteur réellement admis par le compilateur. Un lecteur différent de cette même texture déclenche encore le repli prévu et ne partage aucune révision.

## Groupe 79

Le premier passage atteint 2190 fichiers et 14288 cas, dont 13635 verts, 549 échecs et 104 ignorés.

| Fichier | Cas en échec au premier passage |
| --- | --- |
| `daylight-speed-engine-v492` | Échec au chargement du fichier |
| `native-phase-capture297` | Échec au chargement du fichier |

Les quatre fichiers de présentation de la faune repassent (8 cas). Les rejeux des soins aux visiteurs, de la météo et des cadences passent (32 cas). Les huit cas de réalisation des commandes marchandes passent. La création d’une carte accepte les dimensions géographiques jusqu’à 400 cases depuis le schéma 256. Une largeur de 251 avec une grille de 250 reste refusée par le contrôle de grille, et une largeur au-delà de 400 est refusée par le contrôle des dimensions.

Le rejeu du registre des cartes a révélé un défaut produit partagé. Quitter la dernière carte gardait le carnet d’historique de la campagne, mais le registre sans carte en refusait la clé. Le carnet garde la même validation structurelle après l’abandon. La campagne sans carte se relit à l’identique et permet la réinstallation réelle. Les trois suites de transport, du registre et du carnet passent leurs 17 cas. Le cas sur la borne et la géométrie des dimensions passe séparément.

## Groupe 80

Le premier passage atteint 2191 fichiers et 14290 cas, dont 13637 verts, 549 échecs et 104 ignorés.

L’inventaire des rapports confirme la couverture fichier par fichier du registre, y compris les douze fichiers ajoutés pendant le lot. Deux fichiers avaient échoué au chargement du groupe 79, en plus des 549 cas détaillés. Le premier passage s’est déroulé pendant les corrections et leurs rejeux. Un passage complet sur le dernier commit reste à qualifier.

## Rejeux après le groupe 80

- Les douze cas de disparition, de démontage et d’explosion en caisson passent après la migration commune et la relecture indépendante de chaque monde. Le rejeu complet a pris 224 secondes.
- Le témoin public de l’asile conserve le dossier de quête complet et les positions de tous ses habitants. L’activation navale acquise conserve le réacteur, sa pression, les frontières des champs et les relectures publique et brute. Les comparaisons utilisent les archives exactes déjà disponibles.
- Le contrôle de publication native passe ses 26 cas après la mise à jour de l’empreinte du lecteur de phase. Les quatre cas de lumière passent aussi. Les témoins historiques sont épinglés par leur contenu suivi, et le module transmet chaque empreinte vérifiée au fil de test. L’ancien lecteur précède le champ de report de phase. Sa comparaison vérifie le champ absent chez le témoin et sa valeur neutre exacte dans le lecteur sélectionné. Les sauvegardes, tous les autres reçus et les tirages restent comparés intégralement.
- Les quatre reprises ciblées de migration passent. Le tutoriel et le journal de terrain ont pris ensemble 379 secondes. La capsule de secours et la comparaison de prothèses des Forges ont pris ensemble 769 secondes.
- La reconstitution du Camp736 s’appuie sur l’archive réelle de la colonie. Le rejeu a d’abord révélé un défaut produit partagé. Le service libérait l’errance dans le brouillon de transfert, puis laissait cette tâche sur la personne originale. La transaction scelle maintenant les suppressions effectuées par le service de libération, avec leurs autres écritures. Les quatre cas repassent en 410 secondes. Le transfert conserve les personnes et les biens sur leurs originaux. Les deux checkpoints, le delta de sélection et la relecture brute sont identiques aux états du moteur.
- La galerie expose les modèles résidents dans l’ordre du catalogue. Les modèles du poulet et de l’oie sont respectivement partagés avec la dinde et le canard. Le rejeu vérifie les modèles vivants et morts, les deux styles et l’identité des maillages. Les anciens tests de lecture végétale vérifient le même résultat et les mêmes erreurs, ainsi que l’identité des lectures des deux entrées actuelles qui partagent la mémorisation.
- Les défauts d’oracle de l’opération, du couchage et du riz sont corrigés. Le premier rejeu prend une graine qui réussit dans la pièce hospitalière réellement installée, avec vérification de la dose, du contact et de la reprise exacte. Le lit emballé conserve sa revendication avec une carte nulle et la réinstallation restaure le lien local vers le même meuble. Le contrôle du bac retrouve le lot de riz par son espèce et vérifie que lui seul est visible, puis compare ses matrices avant et après le retrait du bac.
- `fixed-tree-world-admission.test.ts` conserve un échec. Deux admissions préparent le même modèle lorsqu’un monde remplace le précédent au milieu de la préparation. Le contrôle exige toujours une seule préparation. Les cinq autres cas du fichier passent. Le lot reste dans le périmètre simulation et import.
