# Ouvrir, éjecter et combler — schéma 439

Les désignations Core `Open`, `EjectFuel` et `FillIn` sont désormais des intentions persistantes sans acteur imposé. La Manutention choisit les services Ouvrir/Éjecter, la Construction choisit Combler, dans l’ordre des vrais work givers Core. Les acteurs réservent une cible et un accès, se déplacent puis travaillent au contact. Annuler libère ce travail sans terminer l’effet à distance. Les nouvelles commandes restent soumises aux priorités, zones autorisées, capacités et interruptions ordinaires.

**Ouvrir** attend 300 ticks Core pour les caissons et sépultures représentés. L’ouverture du caisson de cryptosommeil ordinaire délègue à son travail existant et conserve son contrôle de transfert au contact. Les caissons anciens et spatiaux, tombes et sarcophages libèrent leurs véritables personnes ou biens par les transactions existantes. L’ordre ne crée ni personne, ni contenu ni chronologie clinique. Une case de sortie indisponible laisse le service ou les contenus en attente selon leur transaction native.

**Éjecter le combustible** attend 120 ticks Core. Les cinq appareils Core couverts sont la cuisinière à combustible, la forge à combustible, les générateurs à bois et à chimiocarburant et le lanceur de capsules. Ils déposent la partie entière de leur réserve dans des piles physiques interdites. La fraction restante disparaît comme dans `CompRefuelable.EjectFuel`. Le remplissage automatique attend la fin ou l’annulation de cet ordre. Le dépôt local choisit des emplacements libres voisins. Ce placement adapte `GenPlace.TryPlaceThing`.

**Combler** vise les vrais cratères Core. Les petits font 2 × 2 cases et demandent 1 250 unités de travail, les moyens 3 × 3 et 2 500, et les grands 5 × 5 et 6 250. Leur coût de passage vaut 42 ticks Core, leur beauté −20 et ils demandent un support léger. Le travail de Construction applique sa vitesse effective et le facteur 1,7 du `JobDriver_RemoveBuilding`. Il se fait sans matériaux. Annuler laisse le cratère en place et une nouvelle affectation repart du début.

L’explosion d’un obus antigrain ou d’un piège EEI antigrain crée un cratère moyen avant ses dégâts. L’import reprend la taille, les cases et l’identité du cratère. La désignation `FillIn` reste attachée à ce bâtiment. Le modèle demande une emprise entièrement dans la carte.

Au comblement, `CompLeaveFilthOnDestroyed` dépose deux épaisseurs de `Filth_LooseGround` dans le rayon `taille/2 − 0,1` autour du pivot Core. Cette salissure conserve nettoyage 180, propreté −15, beauté −10 et durée 45–50 jours. Elle résiste à la pluie et reste en place au passage des pieds. Son rendu réemploie le dessin original des débris de construction. Le cratère possède son propre modèle dans les lots résidents. L’ordre des dépôts radiaux et le tirage de la salissure suivent le flux déterministe local.

## Références et sauvegardes

Les ordres et le travail viennent de `Designator_Open`, `Designator_EjectFuel`, `Designator_FillIn` et de leurs `WorkGiver` et `JobDriver` dans Core 1.6.4871. Les effets suivent `CompRefuelable`, `Building_Casket`, `Crater`, `CompLeaveFilthOnDestroyed`, `ThingUtility` et `GenAdjFast`. Les données viennent de `WorkGivers.xml`, `Buildings_Misc.xml`, `Buildings_Production.xml`, `Buildings_Power.xml` et `Filth_Various.xml`.

`World.service439` garde les désignations et `Pawn.serviceTask439` la cible, l’accès et le travail en cours. Les cratères sont des structures issues de l’explosion ou de l’import. Les lecteurs antérieurs à 439 refusent ces états. La migration change le numéro seul. Les champs sont transportés avec leur propriétaire de carte, dans les snapshots et dans les intentions confirmées du rendu.

L’import rattache le travail à un acteur déjà au contact avec sa désignation et sa cible. Il lit le toil 2 des conducteurs `Open` et `EjectFuel` avec `ticksLeftThisToil` positif, ou le toil 1 de `FillIn` avec `workLeft` et `totalNeededWork` cohérents. Les transitions instantanées ambiguës ou terminées restent classées comme données source insuffisantes. Les étapes de trajet et de finition non traduites restent une limite de l’importeur. Le cryptosommeil ordinaire exige une progression multiple de dix ticks. Une valeur plus fine reste une limite du modèle. Les autres attentes gardent leurs ticks individuels et finissent au plus tard au prochain intervalle local. Les dix cas de `tests/rws-service-jobs-v439.test.ts` vérifient ces reprises et refus.

Les contrats **SYS/TEST-051..054** et **SYS/TEST-058..061** restent ouverts au-delà de ces transitions ciblées. [Référentiel utilisateur](../research/reference-adoption.md).

## Qualification

Les suites `tests/service-orders-v439.test.ts` (6 cas), `tests/crater-fill-v439.test.ts` (6 cas) et `tests/rws-designation-import.test.ts` (8 cas) passent. Elles couvrent les transitions préparées, les relectures, les cibles originales et les refus. Une fixture de torche avait besoin de son matériau explicite pour représenter un objet valide.
