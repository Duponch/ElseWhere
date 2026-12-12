# Schéma 584 — caravanes de Core : drogues, teintures et obus, drogues prises en route, bête à terre portée, membre mobilisé ; menace d’un mécanoïde, lettre d’abattage, tailleur de pierre (12 décembre 2026)

Ce lot ferme les restes signalés au lot 583 sur la formation des caravanes. Trois choses étaient refusées alors que Core les accepte : charger des drogues, des teintures ou des obus ; garder dans la formation un membre ou une bête à terre ; mobiliser un membre. Il fait prendre en route les drogues chargées, comme Core. Il corrige aussi quatre écarts trouvés dans les domaines touchés : la menace d’un mécanoïde rendait la sauvegarde invalide, une lettre « Décès » partait à chaque abattage, la table du tailleur de pierre se construisait sans recherche, et la ligne « Orientation » de l’Architecte proposait de tourner des constructions fixes. Chaque règle est gardée par `schemaVersion >= 584`.

## Ce que charge une caravane, à partir de 584

Core propose tout objet transportable de la colonie, situé dans la zone domestique ou un stockage, découvert et non réservé (`CaravanFormingUtility.AllReachableColonyItems`). Elsewhere refusait encore les drogues, les teintures, les obus, les artefacts et les neuroentraîneurs. Ils sont maintenant proposés dans la fenêtre de formation et chargés avec leur masse réelle (`group-freight-contract-258.ts`). Avant 584, l’ancienne liste reste.

## Drogues prises en route, à partir de 584

Règles de Core (`Caravan_NeedsTracker.TrySatisfyChemicalNeed`, `CaravanDrugPolicyUtility.TryTakeScheduledDrugs`) suivies dans `caravan-drugs-584.ts` :

- **Dépendance.** À chaque passage de la caravane, sans intervalle propre comme dans Core, pour chaque dépendance dont le besoin est tombé à 0,1 ou moins, un membre prend la première drogue de ce produit chimique portée par la caravane. Il faut que sa politique l’autorise pour la dépendance, ou qu’il ait un trait d’envie de drogue.
- **Programme.** Toutes les 120 ticks Core, chaque membre prend les drogues dues selon sa politique (fréquence, humeur, loisirs, heure locale de la case du monde), pénoxycyline comprise.
- **Surdose.** Au-dessus de 0,5 de surdose, une drogue capable de surdose n’est pas reprise moins de 1 250 ticks après la dernière de ces drogues (`ShouldTryToTakeScheduledNow`, `LastTicksWhenTakenDrugWhichCanCauseOverdose`), pénoxycyline comprise. La pénoxycyline elle-même ne cause aucune surdose : elle n’est pas addictive, et `CompDrug.PostIngested` n’applique la surdose qu’aux drogues addictives.
- **Abstinent.** Un abstinent ne refuse que les drogues non médicales (`AllowedToTakeScheduledEver`) : il prend sa lucifériane programmée.
- **Effets.** Ce sont ceux de la prise sur la carte : dépendance, tolérance, besoin, envie, repos, loisir chimique et avis de nouvelle dépendance. La dose quitte le porteur réel et sa masse est retirée.

Seule la mort exclut un membre, comme dans Core : une personne à terre ou endormie prend aussi sa dose. Les deux règles de surdose et d’abstinence s’appliquent aussi aux prises programmées sur la carte à partir de 584 (`drug-intake-395.ts`, `penoxycyline-intake-337.ts`).

## Bête à terre, état passager, à partir de 584

Dans Core, une bête qui se bat, fuit, est assommée, brûle ou se fait soigner reste dans le lord de la formation (`LordJob_FormAndSendCaravan`), qui attend qu’elle revienne. Une bête à terre est portée vers la sortie (`LordToil_PrepareCaravan_GatherDownedPawns`). Elsewhere annulait la formation dans tous ces cas.

Maintenant (`group-animal-downed-584.ts`) :

- **Attente.** Un état passager suspend la ligne de la bête et la livraison des biens qu’elle doit porter.
- **Annulation.** Une bête morte, absente, folle furieuse, qui quitte la carte, qui appartient à une autre formation ou qu’on désigne pour l’abattage annule toujours la formation. Une désignation d’abattage ne se termine pas d’elle-même : le travail d’abattage ne peut pas réserver une bête tenue par la formation, la formation attendrait donc sans fin.
- **Chargement.** Le ramassage, la confirmation du chargement et la remise d’un couchage à une bête de bât attendent une bête en état passager au lieu d’annuler. Une bête de bât à terre ou en feu n’est pas un porteur utilisable dans Core (`IsUsableCarrier`) : le colon qui charge son meuble le garde dans son propre inventaire (`FindCarrier`). Ce qu’elle avait déjà reçu reste dans son inventaire et part avec elle. Si le colon ne peut pas porter le meuble lui-même, la formation est annulée comme avant 584 ; Core, lui, le chargerait quand même.
- **Bête à terre.** Sa ligne « menée » devient une ligne « portée ». Son conducteur la garde s’il ne porte personne ; sinon, le membre libre le moins chargé la prend. Le porteur va la chercher, la soulève et l’emmène jusqu’au départ. Sans aucun porteur possible, la formation est annulée comme avant.
- **Un porteur, une charge.** Un colon ne porte jamais une bête et une personne à la fois, ni deux bêtes. Quand un colon tombe (schéma 567), la bête qu’il portait est posée et confiée à un membre qui ne porte rien, et la personne tombée n’est confiée qu’à un membre sans bête. S’il n’y a pas assez de porteurs libres, la formation est annulée, sans rien modifier avant.
- **Mobilisation.** Un colon qui porte une bête ou une personne pour la caravane ne peut pas être mobilisé avant de l’avoir déposée.

## Membre mobilisé, à partir de 584

Core retire un pion mobilisé seulement des lords « volontaires » (`Pawn_DraftController.Drafted`). Un membre d’une caravane en formation reste dans le lord, combat, puis reprend sa tâche. Elsewhere refusait les ordres `draft`, `draft-move`, `draft-stop`, `shoot` et `melee` à tout membre en formation.

Maintenant :

- **Ordres admis.** Ces cinq ordres passent pour un membre de la formation.
- **Attente.** La formation attend le membre mobilisé ou en combat ; le membre reprend sa part dès qu’il est libéré. Ce qu’il fait mobilisé, par exemple éteindre un feu à son contact, ne compte pas comme une activité concurrente, et la démobilisation l’interrompt.
- **Départ.** Un membre encore mobilisé sur sa case de sortie part démobilisé, comme les pions que Core fait entrer dans la caravane.
- **Autres ordres.** Les ordres de travail et la file d’ordres restent refusés pendant la formation.

## Bête qui marche ou mange, à partir de 584

Core met fin au travail en cours des pions quand il crée le lord (`LordMaker.MakeNewLord`). Elsewhere refusait une bête qui marchait, mangeait ou allait se coucher (« Cet animal doit terminer son déplacement »). Elle est maintenant acceptée : son repas, son repos, sa marche ou son retour vers sa zone s’arrêtent, et un sauvetage qu’elle menait prend fin, la personne portée étant posée sur place. Le pas en cours se termine.

## Menace d’un mécanoïde, à partir de 584

Un animal frappé (ou manqué) au corps à corps retient son attaquant comme menace, ce qui correspond à `Pawn_MindState.meleeThreat` dans Core. Il peut ensuite riposter. La simulation le faisait déjà quand l’attaquant était un mécanoïde. La validation de la sauvegarde refusait pourtant un mécanoïde comme menace, et comme cible d’une riposte d’animal hors ruche. Elle l’accepte maintenant, ainsi que la dépouille du mécanoïde (même identifiant) pendant la fin de la riposte qui l’a visé.

## Lettre « Décès » d’un animal, à partir de 584

Dans Core (`Pawn.Kill`, `PawnUtility.ShouldSendNotificationAbout`, `Pawn_HealthTracker.NotifyPlayerOfKilled`), la mort de tout animal de la colonie envoie une lettre « Décès », nommé ou non. Seule exception : un animal tué par la coupe d’exécution alors qu’il est désigné pour l’abattage. Elsewhere envoyait cette lettre à chaque abattage. Ce n’est plus le cas ; l’euthanasie garde sa lettre, comme dans Core.

## Table du tailleur de pierre et orientation

- **Taille de pierre.** `TableStonecutter` exige la recherche Taille de pierre dans Core. Elsewhere ne l’exigeait pas pour cette table, alors que les sols de dalles de pierre, le béton et les dalles pavées étaient déjà gardés par cette recherche. La table est maintenant réservée à la recherche, dans le moteur à partir de 584 et dans l’Architecte. Un départ classique de Core (étiquette `ClassicStart`) commence avec cette recherche, ce que font déjà nos départs de scénario.
- **Orientation.** La ligne « Orientation » de l’Architecte proposait les boutons de rotation pour toute construction. Elle affiche maintenant « Fixe » pour celles que Core ne fait pas tourner (`ThingDef.rotatable`, liste `ROTATABLE_TOOLS`).

## Adaptations déclarées

- **Bêtes à terre.** Core laisse sur place un pion tombé après sa collecte et à plus de 7 cases de la sortie. Elsewhere porte toute bête à terre, comme il porte tout colon à terre depuis le schéma 567.
- **Lettre d’un animal.** Les animaux n’ont pas de nom propre dans Elsewhere : la lettre d’un animal mort porte l’espèce et le numéro, sans le « (espèce) » que Core ajoute au nom d’un animal nommé.

## Restes signalés

- **Nourriture de caravane.** Les œufs, le chocolat et les feuilles restent refusés comme nourriture de caravane : `groupCaravanFood256` et la prise de nourriture en route lisent la masse au schéma 256.
- **Objets non chargeables.** Les cadavres, les objets inachevés et les bâtiments désinstallés autres que les arbres restent refusés au chargement.
- **Lettre de dépendance.** Sur la carte, une nouvelle dépendance à une drogue de Core n’envoie pas encore de lettre ; en caravane, un avis la signale.

## Sauvegarde

Schéma 584, migration par numéro. Validation stricte :

- **Avant 584.** Les objets de fret drogue, teinture, obus, artefact et neuroentraîneur sont refusés, ainsi que les effets d’inventaire des drogues dans les vecteurs de groupe et un mécanoïde comme menace ou cible d’un animal hors ruche.
- **Champs persistants.** La formation n’en reçoit aucun nouveau. La ligne d’une bête portée, la mobilisation et l’état passager utilisent les champs existants.

## Performances

Garde de performance (`node scripts/perf-guard.mjs`, Worker réel sous Node sur Yes, référence `49a802332`, alternance A B B A), lancée deux fois, la seconde avec trois paires :

- **×1** : premier passage +3,4 % (base 55,7 et 60,5 ms par macro-tick, actuel 55,9 et 64,3), second passage −11,7 % (base 45,7, 53,7 et 50,9 ms, actuel 42,2, 45,8 et 44,7). Verdict « ok » les deux fois.
- **×6** : verdict « incertain » les deux fois (+13,1 % puis +8,6 %). Les cinq passages de base vont de 33,1 à 46,9 ms, les cinq passages actuels de 30,1 à 51,5 ms. La perte n’est pas retenue selon la règle de la garde (plus de 7 % **et** tous les passages actuels plus lents que tous ceux de la base) : le passage actuel le plus rapide, 30,1 ms, bat tous ceux de la base.
- **Limites.** La dispersion à ×6 est très au-dessus du bruit mesuré le 7 décembre (environ ±1 %). Un agent travaillait en même temps sur la cinématique. Les passages actuels semblent pourtant bimodaux (trois sur cinq au-dessus de 43 ms, contre un sur cinq pour la base) : à surveiller à la prochaine garde, sur machine calme.
- **Chemins chauds touchés.** Un seul : le choix des drogues programmées sur la carte (`drug-intake-395.ts`) passe par `scheduledCoreDrugDue584`. Le contrôle de surdose s’arrête au premier test quand la surdose est sous 0,5, et la copie du pion n’est faite que pour un abstinent face à une drogue médicale. Le reste ne tourne que pendant une formation, un voyage de caravane, une commande ou une validation de sauvegarde.

## Contrôles

Tests ajoutés :

- **`caravan-drugs-584`** : fret admis à 584 et refusé à 583 ; formation, départ et voyage avec teinture et obus portés ; pénoxycyline programmée et prise, sans surdose ; dépendant à la lucifériane servi en route ; sauvegarde valide et aller-retour exact ; règles d’abstinence et de surdose, dose de pénoxycyline comprise ; pénoxycyline sans surdose ni tirage sur la carte.
- **`caravan-formation-584`** : chien endormi pendant la formation porté jusqu’au départ, porteur non mobilisable, annulation avant 584 ; membre mobilisé, déplacé puis libéré, la caravane part, mobilisation refusée avant 584 ; chien en train de manger accepté et son repas arrêté, refusé avant 584 ; menace d’un mécanoïde valide à 584, invalide à 583 ; porteur du chien endormi à son tour : le chien passe à un membre libre, la personne tombée à un autre, sauvegarde valide jusqu’au départ ; chien qui fuit pendant le chargement attendu, la caravane part ; désignation d’abattage qui annule.
- **`group-packed-animal-v258`** : bête de bât tombée pendant la remise d’un meuble : le colon le garde à 584, la remise est refusée à 583.
- **`slaughter-persistence-v309`** : pas de lettre « Décès » à l’abattage à 584, lettre conservée à 583.
- **`construction-materials`** : table du tailleur refusée sans la recherche à 584, admise à 583.
- **`native-tool-structure-v479`** : mur « Fixe », place de couchage double orientable.

Une relecture indépendante du lot, faite en lisant le code et le code de Core sans rien lancer, a trouvé huit écarts, tous corrigés avant le commit : porteurs en conflit quand un colon tombe, chargement annulé par une bête en état passager, attente sans fin d’une bête désignée pour l’abattage, sauvetage figé d’un animal admis, surdose de pénoxycyline absente de Core, feu éteint par un membre mobilisé qui annulait la formation, riposte sur un mécanoïde qui vient de mourir, et intervalle de 150 ticks absent de Core pour le besoin chimique. Les trois premiers et la pénoxycyline ont un test ; le sauvetage interrompu, le feu au contact d’un membre mobilisé et la dépouille du mécanoïde ne sont vérifiés qu’à la lecture.

Le pilote de campagne `colony-player` déclare la recherche de départ classique, que la fixture `createWorld` n’accorde pas. La charge `construction-load` la déclare aussi pour ses ateliers.

## Publication

Commit `15eb307a9` poussé sur `main`. Copie propre par `git archive`, typage et `vite build --mode pages` sans erreur, déploiement Cloudflare Pages `9c969aff` (https://9c969aff.elsewhere-cq7.pages.dev), qui remplace `3722d86a`. Contrôle des octets servis : 80 vérifications, « bad 0 », sur l’adresse principale et celle du déploiement.
