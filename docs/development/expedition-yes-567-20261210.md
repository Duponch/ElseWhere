# Seconde expédition de Yes : la route, le vaisseau, et les caravanes comme RimWorld — schéma 567 (10 décembre 2026)

Suite du [schéma 566](expedition-yes-566-20261210.md), qui a formé la caravane de la seconde expédition (six colons, quatre bisons, le thrumbo et le grizzly, 2 600 riz, 268 pemmicans). Ce lot la fait voyager jusqu’au vaisseau d’évasion, tient le siège, embarque et lance, et corrige deux écarts de Core signalés au lot précédent.

Référence : RimWorld Core 1.6.4871, code de :

- `FoodUtility.TryFindBestFoodSourceFor` (`canUseInventory`, `canUsePackAnimalInventory`, `BestFoodInInventory`, `FirstFoodInClosestPackAnimalInventory`, `FoodOptimality`), `JobGiver_GetFood` ;
- `LordJob_FormAndSendCaravan` (`Notify_PawnLost`, `downedPawns`, `SendCaravan`, `LordJobTick`), `CaravanFormingUtility.RemovePawnFromCaravan`, `Pawn_InventoryTracker.DropAllPackingCaravanThings` (`unpackedCaravanItems`), `JobGiver_PrepareCaravan_GatherDownedPawns.IsDownedPawnNearExitPoint`, `LordToil_PrepareCaravan_GatherDownedPawns`.

Sources XML : préférences alimentaires de `Items_Food.xml`, `Items_Resource_AnimalProduct.xml`, `Items_Resource_RawPlant.xml`, `Items_Luxury.xml` ; `Keyed` anglais (`MessagePawnLostWhileFormingCaravan`, `MessagePawnLostWhileFormingCaravan_AllLost`).

## Manger dans son inventaire, ou dans celui d’une bête de bât

Sur une carte, un colon d’Elsewhere ne mangeait jamais la nourriture qu’il portait (seulement la bière, les drogues et l’ambroisie). Dans Core, `JobGiver_GetFood` cherche aussi dans l’inventaire du mangeur et dans celui des bêtes de bât de la colonie :

- un repas de l’inventaire (préférence de Core entre « repas affreux » et « repas fastueux » : repas de survie, pâte nutritive, repas simple, raffiné, fastueux, pemmican, gelée d’insecte) qui va pourrir dans moins de 30 000 ticks de Core est mangé tout de suite ;
- sinon il est comparé à la meilleure nourriture de la carte, avec 32 points d’optimalité de pénalité (la carte compte sa distance) ;
- sans nourriture sur la carte ni repas dans l’inventaire, le colon va chercher un repas dans l’inventaire de la bête de bât la plus proche ;
- en dernier recours, toute nourriture de son inventaire (riz, viande, baies…), puis celle d’une bête de bât.

**Corrigé** (`inventory-food-567.ts`, `needs.ts`, `eating.ts`, `INVENTORY_FOOD_SCHEMA_567`) : le colon prend sa portion dans son inventaire sans marcher, ou au contact de la bête, la tient en main et va manger comme d’ordinaire (table, chaise). La sauvegarde accepte une tâche de repas dont la source est dans un inventaire.

Adaptation : les biens d’une caravane encore engagée sur la carte (formation, déchargement à l’arrivée) ne sont pas mangés. Elsewhere recompte la cargaison chargée au départ et au déchargement ; Core la laisserait manger.

## Un membre tombé pendant la formation

Elsewhere annulait la formation quand un membre tombait. Dans Core (`Notify_PawnLost`), le membre tombé rejoint la liste des blessés à emporter : il lâche au sol la charge qu’il transportait encore vers un porteur, garde ce qu’il avait rangé dans son inventaire, et les autres le portent jusqu’à la sortie. La formation ne s’arrête que s’il ne reste plus aucun colon pour la mener.

**Corrigé** (`group-downed-member-567.ts`, `DOWNED_MEMBER_SCHEMA_567`) : le membre tombé devient un passager porté par un autre membre ; ses lignes de chargement, ses bêtes à mener et les blessés qu’il portait passent aux autres membres (le moins chargé d’abord) ; un sac qu’il portait vers une bête de bât retourne au sol et dans la file de chargement, confié à un autre membre. S’il ne reste aucun colon valide, la formation s’arrête comme avant.

Adaptation : Elsewhere porte tout membre tombé pendant sa phase de sortie ; Core laisse sur place celui qui tombe après l’étape des blessés et à plus de 7 cases de la sortie.

## Quitter un champ de bataille en laissant une bête liée

Défaut trouvé sur la route de Yes : une embuscade arrête la caravane, le combat se termine, et la reformation échoue (« Stale MapRemoved before area commit »). Caroline partait et laissait son grizzly lié sur la carte ; le souvenir « animal lié perdu » (schéma 350) était écrit sur elle pendant que la transaction de retrait de la carte la tenait encore scellée comme partante. **Corrigé** (`world-map-lost.ts`, `world-map-authority.ts`) : comme l’optimisme de nouvelle colonie, les souvenirs sont calculés au début et écrits une fois le retrait validé. Aucune règle ni sauvegarde ne change.

## Une ronce sur la place de travail

Défaut trouvé au vaisseau : la place de boucherie posée par le joueur avait une ronce devant elle. Elsewhere refusait toute plante sur la case de travail d’un poste et sur ses cases de dépôt d’ingrédients ; aucun cadavre n’était dépecé et les colons mouraient de faim à côté d’une trentaine de carcasses de gibier. Dans Core, un poste se travaille depuis une case où l’on peut se tenir (`GenGrid.Standable`) : seule une chose `PassThroughOnly` ou `Impassable` l’interdit. L’herbe, les ronces, les buissons et toutes les cultures héritent de `PlantBase` (`Standable`) ; les arbres et les souches (`TreeBase`, `PassThroughOnly`) gênent. **Corrigé** (`workplace-plants-567.ts`, `cooking-bills.ts`, `WORKPLACE_PLANTS_SCHEMA_567`) avec la traversabilité Core de chaque plante sauvage déjà reprise (`WILD_PLANT_GENERATION_FACTS_256`) ; les mondes antérieurs gardent l’ancienne règle.

## Partie jouée

Depuis le départ de la formation du schéma 566 (tick 1 233 751), avec l’outil privé `tmp/import67/travel.ts`, sauvegarde validée tous les 6 000 ticks :

- **La route** : 11,8 jours de jeu jusqu’au site du vaisseau, toutes les sauvegardes valides, environ 37 ticks par seconde de calcul sous Node (caravane seule, la colonie mère simulée en parallèle).
- **Une embuscade** au jour 6,5 : la caravane est arrêtée sur un champ de bataille ; Chris, Frankie et Josianne tombent. Après le combat, la reformation échouait (défaut corrigé ci-dessus) ; une fois corrigée, la caravane repart avec ses six colons (trois portés), ses six bêtes et sa cargaison.
- **L’arrivée** : il ne reste que 575 riz et quelques agaves sur les 2 600 riz et 268 pemmicans du départ : douze jours de route pour six colons consomment ce que la formation avait chargé, comme dans Core. Sur place, il faut chasser.

Au vaisseau, avec l’outil privé `tmp/import67/site.ts` (joueur scripté) :

- **Premier essai** (sans camp) : le réacteur est démarré après trois jours alors que l’humeur des colons est au plus bas (0 à 24 : sommeil par terre et au froid, obscurité, nourriture crue, aucun loisir, manque de drogue pour Frankie). Au premier jour du compte à rebours, Frankie part en fureur, un mégaparesseux se venge et un raid de dix assaillants (500 points) tue cinq colons. La simulation reste valide de bout en bout ; c’est le joueur qui a joué trop tôt.
- **Essais suivants** : l’outil fait ce que ferait un joueur de RimWorld (abattre douze arbres, feu de camp et repas simples jusqu’à 10, un couchage par colon, une zone de stockage près de la boucherie où les chasseurs rapportent leurs prises, la cuisine confiée à tous ceux qui le peuvent, la boucherie « à l’infini », la chasse de tout gibier ni prédateur ni vengeur, un bison abattu quand la faim gagne), et attend jusqu’à huit jours que tous soient en forme avant d’allumer le réacteur. Ces essais ont trouvé la ronce sur la place de boucherie (corrigée ci-dessus). Le dernier tient sept jours sur place : une vague de froid fait tomber Barra d’hypothermie (couchages à découvert), Barra et Josianne font des errances psychotiques, puis Billy entre en colère meurtrière et tue Barra et Caroline, sa compagne, avant que le second bison soit dépecé.

Rien de cela n’est un défaut de règle : six colons sans abri, sans loisirs ni chauffage ne tiendraient pas non plus quinze jours de compte à rebours dans Core. **La défense du vaisseau de Yes n’est donc pas encore jouée jusqu’au lancement** ; il faut un joueur scripté qui bâtit un vrai abri (murs, toit, chauffage), des loisirs et des réserves avant d’allumer la balise. C’est le prochain lot. La chaîne de lancement elle-même (embarquement, compte à rebours, crédits) reste couverte par ses contrôles depuis le schéma 298.

## Limites signalées à Saf

- **Bêtes gestantes** : toujours refusées en caravane. La gestation et la mise bas existent déjà dans une caravane ; c’est le contrôle préalable « si tous les colons meurent, les bêtes deviennent des pions du monde » qui refuse, faute de gestation, de mise bas (nouveaux pions du monde) et de fausse couche pour un pion du monde. Core les laisse voyager. Sur Yes, 9 bisons sont concernés.
- **Manger un cadavre quand on meurt de faim** : dans Core, un colon affamé (`HungerCategory.Starving`, recherche « désespérée ») peut manger un cadavre d’animal (`FoodPreferability.DesperateOnlyForHumanlikes`, pensée de cadavre mangé, corps consommé partie par partie). Elsewhere ne le permet pas. Chantier à part.

## Contrôles

- Nouveaux tests : `inventory-food-567` (7 cas : inventaire propre, comparaison à −32, cru en dernier recours, repas qui va pourrir, bête de bât à rejoindre puis sauvegarde, prise en main immédiate et migration, membre d’une formation exclu), `caravan-downed-member-567` (4 cas : blessé porté jusqu’au départ, formation arrêtée sans colon valide, mondes antérieurs, sac en route vers une bête remis au sol et à un autre membre), `reform-bonded-animal-567` (2 cas), `workplace-plants-567` (3 cas). Typage vert.
- Voisins repas, drogues, caravanes et formations : 84 fichiers, 470 cas ; six échecs traités : cinq tests figeaient le schéma 566 ou 565 comme courant (ils valident maintenant chaque monde avec le contrat de son propre schéma), et `group-provisions-v391` supposait qu’un colon affamé ne touche pas au pemmican qui va pourrir dans son inventaire (règle de Core depuis 567 ; les membres sont déclarés rassasiés pour garder ce que le test vérifie, la pourriture exacte).
- Voisins du retrait de carte (abandons, nouvelle colonie, reformations, pions du monde) : 35 fichiers, 324 cas verts.
- Voisins des places de travail : 93 fichiers, 920 cas verts sur 921 ; `mace-migration-v445` (Les Forges) dépasse son minuteur sous quatre processus, connu, et passe seul (10 cas, 1 283 s) ; `daylight-speed-engine-v492` échoue avant ce lot : son greffon de `vitest.config.ts` compare `core-movement-297.ts` à une empreinte antérieure au dernier changement de ce fichier (`eb62e74dc`), que ce lot ne touche pas.
- Garde de performances (`node scripts/perf-guard.mjs`, Yes, référence `49a802332`) : ×1 −2,4 %, ×6 +0,7 %, verdict « ok ».

## Publication

Publiée le 10 décembre à la suite du commit `a7128e7d8` : copie propre par `git archive`, typage et build Pages verts, déploiement Cloudflare `5920bdb3` à la place de `12dfa3d4`, 33 fichiers servis identiques au build sur les deux adresses (66 contrôles d’octets). Reçus sous `tmp/publication-20261210-567/` ; jonction `node_modules` retirée par `cmd /c rmdir`.
