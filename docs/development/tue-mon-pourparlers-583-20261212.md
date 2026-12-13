# Schéma 583 — « a tué mon… », opinion du dépeçage, titre des pourparlers importés, départ des caravanes (12 décembre 2026)

Ce lot ferme trois restes signalés dans le domaine des relations et des quêtes importées : les pensées sociales « a tué mon… » de Core, l’opinion « a dépecé une personne » qui était enregistrée sans jamais compter, et le titre d’origine des pourparlers importés. Il corrige aussi quatre écarts trouvés en rejouant la fin de partie de Yes avec une expédition préparée comme par un joueur, dont un qui empêchait la caravane de partir et donc la victoire.

## « A tué mon… », à partir de 583

Dans Core (`PawnDiedOrDownedThoughtsUtility.AppendThoughts_Relations`), quand une personne meurt d’un coup dont l’auteur est une autre personne, chaque proche de la victime retient un souvenir social dirigé vers le tueur. Elsewhere suit la même règle :

- **Qui reçoit.** Les personnes atteintes en parcourant le graphe des liens de la victime (`PotentiallyRelatedPawns` : parents, enfants, fratrie, couples, liens passés, morts compris dans le parcours), vivantes, hors tueur, et qui passent `ShouldGetThoughtAbout` : même faction que la victime, ou présentes sur une carte (une personne d’une autre faction en voyage ne reçoit rien, comme les pions du monde de Core).
- **Ce qu’elles retiennent.** La pensée « tué » de leur lien le plus important avec la victime (ordre d’importance de Core), au genre de la victime : père ou mère, fils ou fille, frère ou sœur −80 pendant 120 jours ; conjoint et fiancé·e −65, amour −50 pendant 120 jours ; tout lien de sang plus lointain (demi-frère, grand-parent, cousin…) « a tué un parent » −15 pendant 60 jours. Un ancien conjoint ou un ancien amour n’a pas de pensée « tué » dans Core.
- **Ami ou rival.** Selon l’opinion du proche envers la victime au moment de la mort : à 20 ou plus, « a tué un ami » −35 × facteur ; à −20 ou moins, « a tué un rival » +35 × facteur, pendant 60 jours. Le facteur est celui de Core (`GetFriendDiedThoughtPowerFactor`) : 0,15 à une opinion de 20, 1 à 100, en flottants.
- **Cumul.** Dix souvenirs au plus par tueur et par sorte, trois cents par sorte, cumul dégressif ×0,75 du plus récent au plus ancien, effet qui s’éteint pendant les derniers 30 % de la durée, comme tout souvenir social de Core.
- **Tueur sanguinaire.** Un tueur vivant qui a le trait « sanguinaire » gagne « a tué quelqu’un » (+12, quatre jours), jusqu’ici réservé aux exécutions et à l’euthanasie.

Le tueur est l’auteur du coup qui fait mourir : balle (tireur), explosion (lanceur de la grenade ou de l’obus), corps à corps (attaquant), exécution (bourreau). Une mort plus tard par hémorragie, une chute de toit, un feu, un piège ou une tourelle n’ont pas d’auteur humain, comme dans Core. L’onglet social affiche chaque souvenir sous son nom (« A tué ma sœur », « A tué un ami »…), avec sa valeur arrondie comme Core.

Les sauvegardes RimWorld importées gardent ces souvenirs (`KilledMyFriend`… `KilledMyKin`) avec leur âge et leur valeur flottante exacts, à partir de 583.

## Opinion « a dépecé une personne », à partir de 583

Depuis le schéma 422, un colon qui découpe un cadavre humain laisse aux autres colons le souvenir `ButcheredHumanlikeCorpseOpinion` (−10, cinq jours), mais ce souvenir n’entrait dans aucun calcul d’opinion : il ne changeait ni l’onglet social ni les interactions. Il compte maintenant, cumulé ×0,75 comme dans Core, et il est annulé à la lecture pour un receveur cannibale, sanguinaire ou psychopathe (`ThoughtUtility.ThoughtNullified`), y compris s’il a acquis le trait après coup ou si le souvenir vient d’une sauvegarde importée.

## Titre d’origine des pourparlers importés, à partir de 583

Les pourparlers diplomatiques importés d’une sauvegarde RimWorld gardent le titre et le texte de leur quête (même enregistrement que les planques et demandes commerciales depuis 580), affichés dans l’onglet Quêtes à la place du titre générique. Les deux pourparlers de Yes sont déjà terminés : ils restaient lisibles dans l’historique, rien ne change pour eux.

## Fin de partie de Yes : départ des caravanes et écarts du rejeu, à partir de 583

Un agent a rejoué la seconde expédition de Yes comme un joueur qui la prépare (ravitaillement, armes, bêtes de bât, ordre des départs) pour aller jusqu’au vaisseau. Écarts trouvés et corrigés :

- **La caravane formée ne partait jamais** (empêchait la victoire). Deux causes. Les sorties étaient choisies membre par membre au bord le plus proche de chacun, donc dispersées aux quatre coins d’une grande carte ; et pendant la phase de départ, un membre fatigué ou affamé retournait au foyer prendre un repas ou un lit, ce qui défaisait l’attente des autres. Core (`Dialog_FormCaravan.TryFormAndSendCaravan`) choisit un seul point de sortie, la case de bord la plus proche du barycentre des membres (`RCellFinder.TryFindClosestEdgeCellTo`) ; pendant le départ (`LordToil_PrepareCaravan_Leave`), le devoir « aller ou attendre » ne sert aucun besoin long (`AllowSatisfyLongNeeds=false`, pas de lit, réveil à 50 %), et seul un membre endormi très fatigué (repos sous 14 %, `Trigger_NoPawnsVeryTiredAndSleeping`) fait patienter le groupe. Elsewhere suit cette règle : un point de sortie unique au bord le plus proche du barycentre, accessible à tous ; les membres partent vers leur case de sortie sans aller chercher repas ni lit ; un dormeur sous 14 % continue de dormir et le groupe l’attend, un dormeur au-dessus est réveillé.
- **Un tireur enfilait d’office une ceinture-bouclier**, qui l’empêchait ensuite de tirer. Core (`JobGiver_OptimizeApparel.ApparelScoreGain`) donne −1000 à une ceinture-bouclier pour un porteur dont l’arme principale tire des projectiles : le choix automatique ne la prend jamais. Même règle ici ; le joueur peut toujours la lui faire porter.
- **Un colon qui traversait une boîte à œufs rendait la sauvegarde invalide** pendant le pas. Les coûts de trajet du mobilier franchissable (boîte à œufs 10 ticks Core depuis 374, moniteur de constantes 5 depuis 276, module de transport 500 depuis 409) manquaient à la liste fermée des délais acceptés ; ils y sont, depuis le schéma qui les a rendus possibles.
- **Un veau né dans une caravane en voyage rendait la sauvegarde invalide jusqu’à l’arrivée** : son reçu d’entrée dans le monde n’avait pas l’horodatage que portent les autres bêtes du groupe. Il reçoit maintenant l’horodatage absolu du moment de la naissance, calculé comme pour les autres entrées.

Adaptations du départ : Core attend que tous soient à moins de 10 cases du point de sortie ; Elsewhere garde des cases de sortie distinctes, contiguës autour du point unique, et attend chacun sur la sienne. Un repas déjà commencé se termine.

Écarts du même rejeu laissés au lot suivant, trop gros pour celui-ci : la caravane refuse encore drogues, teintures et obus (Core propose tout objet transportable de la zone domestique ou d’un stockage) ; une bête ou un colon de la caravane qui tombe à terre annule toute la formation (Core le retire du groupe et continue) ; un membre en formation ne peut pas être mobilisé (Core le permet, il reprend la formation ensuite).

## Restes vérifiés sans écart

- **Drapeau d’urgence des donneurs de travail.** Le champ `emergency` de la table des donneurs n’est pas lu tel quel, mais la règle de Core qu’il porte l’est : le travail d’urgence (`JobGiver_Work` en mode urgence, avant les besoins) ne promeut que les fournisseurs dont la priorité atteint la meilleure catégorie ordinaire (`CacheWorkGiversInOrder`), et la lutte contre le feu, dont le seul donneur est d’urgence, ne fixe jamais cette borne (`urgent-care.ts`, `firefighting.ts`). Même effet que Core, rien à corriger.
- **Équipement Core des colons de départ.** Les types `Colonist` et `Tribesperson` de Core tirent leurs vêtements (`IndustrialBasic` 350 à 600, `Neolithic` 200) et leur inventaire de départ : c’est déjà fait depuis le schéma 496 (`starting-owned-apparel-496.ts`, `starting-inventory-496.ts`), nu en « Brutalité nue ». Rien à corriger.

## Adaptations déclarées

- Seules les personnes ont des opinions dans Elsewhere : un animal ou un mécanoïde qui tue ne laisse aucun souvenir « a tué mon… » (Core en garde aussi à propos de ces pions, sans effet visible en jeu ordinaire).
- Les proches qui reçoivent sont les personnes physiques de la campagne (cartes et groupes en voyage). Une personne tenue seulement par un registre du monde (chef de faction, pion du monde) ou en cryptosommeil ne reçoit rien.
- Un visiteur ou un rescapé de capsule qui quitte la carte devient une archive figée qui ne participe plus jamais à la vie sociale : ses souvenirs d’opinion ne sont pas archivés (Core les garde sur le pion du monde, sans effet tant qu’il ne revient pas ; ces archives ne reviennent jamais ici). Sans cela, un visiteur apparenté à une victime, cas fréquent dans une partie importée, rendait la sauvegarde invalide à son départ.
- Un animal lié tué par quelqu’un ne donnait pas « a tué mon compagnon lié » : la mort d’un animal ne gardait pas son auteur. Corrigé au [schéma 592](compagnon-lie-tue-592-20261213.md).
- Le trait de tueur « chef de faction vaincu » (`DefeatedHostileFactionLeader`) reste absent.

## Sauvegarde

Schéma 583, migration par numéro. Validation stricte : un souvenir « a tué mon… » n’existe qu’à partir de 583, toujours avec son horodatage Core, sa valeur doit être exactement la base de Core (liens) ou comprise entre 0,15 et 1 fois la base (ami, rival) ; dix par tueur et par sorte, trois cents par sorte. Le titre d’une quête de pourparlers est refusé avant 583. La projection d’ancien schéma des tests retire les deux.

## Contrôles

Tests ajoutés : `killed-my-583` (souvenirs « a tué mon… », ami et rival, tueur sanguinaire, archive figée d’un visiteur apparenté, validation et ancien schéma), `caravan-leave-583` (point de sortie unique au barycentre, membres qui partent sans repas ni lit, dormeur très fatigué attendu, départ effectif ; avant 583 l’ancien comportement), `siege-fixes-583` (ceinture-bouclier jamais choisie par un tireur, choisie sans arme ou avant 583 ; délais du mobilier franchissable admis depuis leur schéma), `caravan-newborn-583` (veau né dans une caravane en voyage sur Les Éclaircies : reçu d’entrée avec horodatage, sauvegarde valide).

Passe ciblée, par lots successifs :

- relations, deuils, blessures, exécutions, visiteurs, rescapés de capsule, import social et quêtes : 25 fichiers puis 10, 2 et 13 fichiers après correction de l’oracle de `raid-trash-582` (ses mondes étaient figés au schéma 582 puis validés par le validateur courant ; ils suivent maintenant le schéma courant) ; 162 tests verts dans la dernière, un test interrompu par le minuteur de ma commande puis vert seul ;
- `pod-rescue-save-v264` : 70 sur 71, la migration entière `les-aulnes-integrees` (v394) dépasse son minuteur de 240 s sous charge, verte seule avec un minuteur long (chargement 264 s) ;
- caravanes, groupes, fret, retraite, mobilier franchissable, ceinture-bouclier, fin de partie : 68 fichiers, 456 tests verts, un dépassement de minuteur (30 s) sous trois processus dans `namespace-membership-v228`, vert seul (10 sur 10) ;
- ceinture-bouclier, raids pirates, préjudices, politique de vêtements, boîte à œufs, commerce, éclaireur, retraite immobile : 9 fichiers, 58 tests verts ; `raid-trash-582` et l’import des quêtes : 17 tests verts ;
- naissance en caravane : vert (344 s, migration de Les Éclaircies comprise) ;
- après la réécriture de la lecture des opinions, tous les tests qui lisent une opinion ou un souvenir social (22 fichiers : relations, deuils, couples, prisonniers, humeur, dépeçage, import des personnes) : 136 verts ; les deux tests qui chargent la sauvegarde publique V180 (`bereavement-v181` et sa démonstration) dépassaient leurs minuteurs (415 s pour 300 s, 222 s pour 150 s). La machine n’avait plus que 431 Mo de mémoire libre. Le chargement de V180 avec validation de chaque étape coûte le même temps de calcul avec 583 qu’avec 582 (130,9 s contre 126,6 s en moyenne sur deux paires alternées, mesures qui se chevauchent ; le test prenait déjà 204 s de durée réelle au lot 580). La chaîne de migrations s’allonge à chaque schéma : leurs minuteurs passent à 900 s pour le test V180, 600 s pour le chargement et le test de la démonstration ; les 9 tests sont alors verts (la démonstration en 385 s).

`tsc --noEmit` propre.

## Performance

`node scripts/perf-guard.mjs` sur Yes convertie, référence `49a802332` contre l’arbre de travail, sur une machine chargée (le rejeu du siège de Yes et une autre session de travail tournaient en même temps) :

- premier passage, deux paires : ×1 55,82 et 54,73 ms par grand tick pour la référence, 62,5 et 59,46 ms maintenant (+10,3 %, verdict « perte ») ; ×6 47,51 et 34,62 contre 48,74 et 30,16 (−3,9 %) ;
- après la réécriture en une seule passe de la lecture des souvenirs « a tué mon… » et du dépeçage (`opinionCauses`, lue à chaque calcul d’opinion), trois paires : ×1 48,78, 55,59 et 58,04 contre 61,8, 54,17 et 59,41 (+8 %, « incertain », mesures qui se chevauchent) ; ×6 41,6, 34,3 et 37 contre 37,06, 35,14 et 72,06 (+27,8 %, « incertain », une mesure isolée à 72 ms).

La référence elle-même coûte 35 % de plus que lors de la mesure du lot 582 (41 ms à ×1) : la charge domine ces écarts. Pour trancher, profil processeur des deux paquets du banc, 20 s à ×1 chacun : le pas de simulation (`stepLocalWorld`) prend 10,2 s maintenant contre 11,2 s pour la référence ; la lecture des opinions 15 ms (13 ms pour la référence), le pilote des groupes 3 ms, la règle de la ceinture-bouclier ne se distingue pas du choix des vêtements existant (318 ms contre 344 ms). Rien dans le chemin changé n’explique une perte.

Après le commit (`404f69648`, qui contient aussi le lot des retours de Saf `826427e2a`), deux nouvelles passes de trois paires, machine toujours chargée (processeur à 93 % : applications de Saf et rejeu du siège ; un script d’audit orphelin de la session des retours, arrêté entre les deux passes) :

- contre la référence fixe `49a802332` : ×1 80,13, 83,1 et 86,32 ms contre 91,55, 93,6 et 98,34 (+13,6 %, « perte ») ; ×6 84,09, 55,27 et 53,41 contre 52,65, 47,13 et 65,69 (−14,2 %) ;
- contre le lot 582 lui-même (`PERF_GUARD_BASE=3b62e3def`), ce qui isole les deux lots du jour : ×1 71,51, 71,03 et 80,07 contre 76,88, 77,2 et 80,84 (+5,5 %, « ok », mesures qui se chevauchent) ; ×6 40,64, 31,25 et 41,2 contre 35,93, 31,05 et 31,65 (−12,8 %, « ok »).

Le lot des retours n’entre dans le Worker mesuré que par des constantes de pose et une parenthèse. Limite : aucune de ces mesures n’est faite sur une machine calme ; la référence coûte entre 49 et 86 ms à ×1 selon le moment, contre 41 ms au lot 582. Une mesure au calme reste à faire au lot suivant, avec une attention particulière à ×1.

## Publication

Publié le 12 décembre 2026 depuis le commit `404f69648` (qui contient aussi le lot des retours de Saf, `826427e2a`), par une copie propre (`git archive HEAD`) typée et construite en mode `pages` : déploiement Cloudflare Pages `3722d86a` à la place de `cd8b06b1`. Le contrôle des octets servis sur le domaine du projet et sur l’adresse du déploiement donne 80 vérifications, 0 écart.
