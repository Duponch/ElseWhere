# Cinématique d’ouverture : la chambre de nuit et le lancer des capsules (12 décembre 2026, sans schéma)

Une nouvelle partie s’ouvre maintenant sur une cinématique d’environ 34 s. On la passe avec Échap, Espace ou le bouton « Passer · Échap ». Le travail part du commit `7f146aeaf` d’un autre agent (branche `cinematic_intro_capsules_drop`). Il a été intégré, allongé et retravaillé à la demande de Saf : plans plus ambitieux, chambre de nuit, transition vers le jeu sans à-coup. La simulation n’est pas touchée : aucun schéma, aucune migration.

## Ce que voit le joueur

1. **Vol au-dessus de la carte, puis la chambre de nuit (0 à 17,6 s)** (refait le soir du 12 décembre, voir plus bas).
   - Le noir s’ouvre sur un vol en rase-mottes juste au-dessus des arbres, en virage incliné comme un avion : on mesure l’étendue de la carte, avec les décors de carton pour horizon.
   - Vers 5,5 s l’avion cabre et sort de la maquette en virage montant ; le regard tourne vers la table et la maquette apparaît de l’extérieur, dans la chambre.
   - La montée devient l’orbite autour de la table, puis la caméra monte à travers le support des globes jusqu’à une plongée tournante au-dessus du point d’atterrissage, et fondu au noir.
2. **L’homme (17,8 à 27,6 s).** Travelling de profil : il sort du coin sombre, la paume tendue. Suivent un suivi par-dessus l’épaule jusqu’à la table, un gros plan du visage, puis la vue de ses yeux sur sa paume, où les trois capsules sont couchées.
3. **Le lancer (27,15 à 34,35 s).**
   - Plan d’épaule sur le lancer, puis les trois capsules lâchées à 50 ms d’écart.
   - On les suit en vol jusqu’à une plongée dans le diorama, avec une secousse de la caméra aux impacts.
   - La simulation repart à ×1 vers 30,3 s, puis la caméra rejoint en douceur la vue orthographique du jeu.
4. **Hors cinématique.** Les capsules de départ tombent maintenant en roulant et rebondissent avant de s’ouvrir, cinématique jouée ou non. Leur trajectoire est calculée dans le shader à partir de la case, sans tirage dans la simulation.

## Éclairage

La chambre est une chambre de nuit, éclairée par les deux globes du diorama, pendant la cinématique **et en jeu** (depuis le soir du 12 décembre) :
- l’ambiance de la pièce est à 9 %, ses globes ×2,5 et leur halo ×1,7 ;
- pendant la cinématique seulement, l’ambiance de la carte tombe à 50 % et ses globes gagnent 30 % ; la carte revient en fondu à ses valeurs ordinaires après le passage à la simulation ;
- seules les intensités des lumières existantes changent : aucun nouveau shader.

Inventaire des lumières réelles :
- **sur la carte** : le soleil et la lune (deux lumières ponctuelles, qui sont les deux globes) et un remplissage hémisphérique ;
- **dans la pièce** : les mêmes deux globes, refaits pour la scène de la pièce, et son remplissage à 9 % ;
- une lumière d’ombre d’intensité nulle, qui ne sert qu’à projeter les ombres ;
- les lumières du jour et de la nuit de la carte sont retirées quand la pièce est affichée ;
- les lumières de la vignette d’interface n’éclairent que l’interface (portraits, icônes) ;
- les lampes du jeu passent par une texture dérivée, pas par de vraies lumières.

## Quand elle se joue

Seulement pour une colonie créée avec ses capsules en approche, au tick 0. Elle ne se joue jamais :
- au chargement d’une sauvegarde ;
- sous `?e2e` ni au démarrage de diagnostic ;
- si le système demande moins d’animations (`prefers-reduced-motion`).

L’adresse peut la forcer (`?intro=1`) ou l’interdire (`?intro=0`). Pendant la cinématique, l’interface du jeu, les raccourcis, la sélection et le guide sont suspendus ; l’interface revient en fondu à la fin.

## Performances de la transition

Le personnage, les capsules et la poussière sont préparés pendant le chargement, par un vrai rendu de chauffe de la passe principale, avec le masque d’exploration déjà appliqué. Les bruitages ouvrent un seul contexte audio dès la préparation, et l’interface et les portraits sont préchauffés. Le lancer ne fait plus aucune allocation par image.

Mesures de l’agent : Chromium sans affichage sur le vrai GPU, 1280×720 à 240 Hz, serveur Vite de développement, machine partagée.

| Mesure | Avant | Après (2ᵉ et 3ᵉ passages) |
|---|---|---|
| Plus longue image, ±1,5 s autour du passage à la simulation | 450 ms | 20,8 et 25 ms |
| Plus longue image, du passage à la fin | 133 ms | 12,6 et 12,5 ms |
| Images de plus de 33 ms sur tout le parcours | 14, dont 2 de plus de 100 ms | 0 |

Limites :
- le profil du navigateur garde son cache de shaders, donc « avant » n’est pas un tout premier lancement ;
- au premier passage après un changement de shader, deux images de 50 et 58 ms restent au passage (adoption du premier instantané, shader absent du cache), sans se reproduire ensuite ;
- deux images isolées de 37 et 54 ms pendant le film n’ont pas été reproduites.

## Relecture et code partagé

- **Masque des décors suspendus** (`decor-occlusion.ts`). Il gagne un réglage `near`, nul hors cinématique : le rendu du jeu est inchangé, le shader de ces matériaux gagne une comparaison. Pendant la cinématique, rails, poteaux, nuages et globes à moins de 0,8 unité de pièce de la caméra se dissolvent par tramage, sans recompilation.
- **Composite de l’interface** (`NativeOverlayCache`). À opacité 1, il reste identique à l’original (couleur blanche, opacité 1). À opacité 0, la capture continue et seul le composite est sauté.
- **Fond de pièce.** Il passe en pleine résolution pendant la cinématique (gros plans), puis revient à la demi-résolution du jeu.
- **Dans le jeu**, la cinématique ne coûte que quelques tests de nullité par image.
- Les écouteurs clavier et le contexte audio sont libérés à la fin, au saut et au remplacement de la colonie.

## Retours de Saf du 12 décembre au soir

- **Capsules saccadées en vol.** Elles avançaient au rythme des ticks reçus (6 par seconde à ×1), et se figeaient environ 0,3 s au passage à la simulation. Elles suivent maintenant une horloge continue :
  - celle de la cinématique depuis le passage ;
  - puis l’horloge de présentation, rejointe par un écart qui s’amortit.
  
  Les capsules d’un raid suivent aussi l’horloge de présentation, bornée à un tick au-delà du dernier reçu. Sonde dans le navigateur : exactement 6 ticks par seconde de film, jamais d’arrêt ni de recul.
- **Chambre rallumée à la fin.** Elle reste sombre en jeu (voir Éclairage).
- **Le personnage paraissait éclairé.** C’est l’éclairage de la table qui l’éclaire ; Saf a jugé son rendu probablement normal, rien n’est changé.
- **Capsules mal posées dans la main.** Trois emplacements ont été calculés hors ligne contre la main animée de `Man.glb` dans la pose tenue : couchées au creux de la paume, sur sa normale, sans dépasser du bord, à l’écart du pouce, des doigts repliés et l’une de l’autre.
  - Contrôle sur la vraie main animée, de 18,5 s au lâcher : 25 points sous chaque capsule touchent la paume (écart de 0,02 à 0,37 unité, aucune pénétration), aucun sommet de la main dans une capsule.
  - Quand la main s’ouvre pour lâcher, les capsules décollent un peu de la paume au lieu de s’y enfoncer.
  - Le plan « point de vue » regardait la main depuis le côté du pouce, à l’opposé de ses yeux : le pouce cachait le creux et les capsules semblaient pendre au bord. La caméra est maintenant sur la ligne de la main à sa tête.
- **Vol en rase-mottes au début** : voir ci-dessous.
- **Plantage de la carte graphique.** Windows a noté une perte du pilote graphique (TDR, LiveKernelEvent 141) à 19 h 45. Saf ne l’a pas reproduit ; l’enquête est arrêtée à sa demande.
- **Bug séparé vu pendant les captures.** Une génération de carte a refusé le site (« Actual Base_Player candidate refused: Roof intersects a tree. ») et est revenue à l’écran Créer le monde. Corrigé ensuite, voir [les départs refusés par la génération](depart-grottes-20261212.md).

### Le vol d’ouverture

- **Altitude.** 10 unités au-dessus du sol, 9,4 au plus bas. Les plus hautes choses d’une carte sont les arbres (7) et la roche (3,5).
- **Vitesse et inclinaison.** Environ 30 unités par seconde. L’inclinaison suit le virage comme un avion, jusqu’à 18°, puis s’efface avant l’orbite.
- **Ce que regarde la caméra.** Elle regarde où elle va, un peu sous l’horizon. Dès le virage, le regard tourne vers l’intérieur, en lacet puis en tangage, et non par mélange de points : les deux cibles sont de part et d’autre de la caméra pendant la montée. Le cabrage du regard est limité à 3°, car le nez levé ne montrait que la chambre noire.
- **Sortie de la maquette.** La montée sort par la face sud du support des globes, la seule sans barre, entre les nuages suspendus. C’est une spirale dans le sens de l’orbite, qui la rejoint à 12,9 s ; la grue et la plongée ensuite sont inchangées.
- **Contrôle de trajectoire.** Cartes de 64, 128, 200 et 250 cases, globe des deux côtés :
  - rebord franchi avec de la marge ;
  - nuages à plus de 0,8 unité de pièce ;
  - vitesse au plus 2,56 unités de pièce par seconde, comme l’ancien parcours ;
  - regard au plus 76°/s, pendant la montée.
- **Fluidité dans le vrai client** (250×250, écran 240 Hz). L’intervalle médian et le p95 restent à 4,2 ms pendant le vol, la montée et l’orbite, sans aucune image lente : le vol bas ne coûte pas plus que l’orbite sur cette machine.

## Ambiance réglable et vol stabilisé (12 décembre, tard)

- **Ambiance réglable, activée par défaut** (Saf l'a d'abord voulue désactivée, puis active par défaut le même soir). C'est la lumière douce répandue partout en plus des deux globes. Options, section Éclairage : un interrupteur « Ambiance » et trois curseurs, grisés tant qu'elle est éteinte :
  - intensité, de 0 à 300 % ;
  - part gardée la nuit, 50 % par défaut, l'ancien rapport fixe ;
  - teinte, de -100 % (froide) à +100 % (chaude).
  
  Éteinte, seuls le soleil et la lune éclairent la carte et la chambre, avec ou sans cinématique, chambre affichée ou non. Une préférence enregistrée avant l'interrupteur garde l'ambiance allumée et ses intensités. Les lumières restent dans la scène à intensité nulle : basculer ne recompile aucun shader. Mêmes contrôles dans le menu HTML de secours et le panneau HTML du jeu.
- **Vol sans turbulences.** Altitude constante, 11 unités, jusqu'à la montée, sans roulis. Le regard suit le cap pris loin devant, à un angle fixe sous l'horizon.
- **Contrôles.** Typage ; tests de l'éclairage, de la chambre, des préférences et des options, et de la cinématique. Pas de capture : Saf juge le rendu.
- **Publication.** Commit `8babd5a24`, publié le 12 décembre au soir : déploiement `ecab8352`, 80 contrôles sans écart. Deux fichiers d'une autre session, partis par erreur dans ce commit, ont été retirés par `c64f44570`.

## Plan séquence (12 décembre, tard)

- La plongée vers la clairière et le fondu au noir avant la marche sont retirés. Le vol en rase-mottes devient l'orbite, puis l'orbite s'élargit et descend en douceur jusqu'au travelling de profil à côté de l'homme, sans aucune coupure.
- L'homme sort désormais du coin sombre, du côté opposé au globe allumé, là où finit l'orbite. Il se met en marche à 16,6 s, avant que la caméra n'arrive sur lui : plus de pause debout. Sa marche dure donc un peu plus longtemps, d'un pas plus lent.
- La caméra quitte l'orbite pour le travelling par un fondu de trajectoires, sans arrêt. Le travelling pivote ensuite lentement derrière son épaule, du même côté, au lieu de couper à 20,9 s. Son cap ne suit plus chacun de ses pas, si bien que son dernier quart de tour devant la table ne fait plus tourner le plan d'un coup.
- Du vol jusqu'au gros plan sur son visage, la caméra ne dépasse pas 2,7 unités de pièce par seconde, comme pendant l'orbite. Le test de la cinématique le vérifie maintenant sur toute cette durée.
- La caméra reste à plus de 0,9 unité de pièce des rails, nuages et globes, sur les cartes de 64 à 250 cases. L'ancien frôlement du rail de la lune vers 15 s a disparu.
- Contrôles : typage, tests de la cinématique et de l'arrivée des capsules. Pas de capture : Saf juge le rendu.
- Publication : commit `9bb2acd45`, déploiement `e5edca31`, 80 contrôles sans écart.
- Retouche (plus de pause, plus de coupure à 20,9 s) : commit `7db2f53b6`, déploiement `2e80f5fd`, 80 contrôles sans écart.

## Restes

- Sous le noir d’ouverture, trois images de 100, 83 et 58 ms dans les 0,15 premières secondes, invisibles à l’écran. Piste : préparer la pièce pendant la préparation.
- Juste après la fin, des à-coups de 46 à 117 ms côté jeu (portraits, tampons des personnages, carte de guidage). Ils existaient avant la cinématique et restent à traiter.
- Un nuage coupé peut apparaître au bord de l’image pendant l’orbite.
- Sur une carte de 64 cases, la sortie passe à environ 3,6 unités au-dessus du rebord : l’arête du carton défile tout près de l’objectif.
- Le masque des décors reste suspendu jusqu’au premier lâcher.

## Contrôles

- typage propre ;
- tests de la cinématique (`intro-cinematic-capsules`, 7 tests) et de ses voisins (arrivée des capsules, cache et retouches de l’interface native, masque des nuages, masque des décors, ouverture et commandes de la pièce) ;
- la spec Playwright privée `decor-occlusion-v350` (serveur dédié sur 5413) n’a rien pu qualifier : elle cherche l’ancien menu d’accueil en HTML (`.front-menu`), remplacé depuis par l’accueil dessiné en 3D, et échoue avant d’atteindre le rendu ; ce sont les tests unitaires du masque qui couvrent le changement ;
- `assets:kit -- --check` : kit à jour ;
- 15 captures de 1,2 à 33 s et une planche contact, privées, sous `tmp/lanes/intro584/captures/`.
- Retours du soir :
  - typage propre ;
  - 64 tests sur 6 fichiers : cinématique (le test d’ouverture vérifie maintenant le vol, son altitude et son inclinaison), éclairage et cycle de la pièce, projection des ombres, arrivée des capsules et des raids ;
  - captures privées sous `tmp/lot585/repro/` : `cap-h3` pour la paume, `cap-f1` à `cap-f4` pour le vol ;
  - mesure des images dans `pf1.json`.
  
  `test:presentation` n’a pas été lancé : il ne couvre que la récolte et passe par le serveur de Saf.

## Mesure du vrai client dans le jeu

La cinématique touche l’affichage à chaque image : mesure dans le vrai client avant publication. Deux constructions figées : `8b8a2035e` (585 publié, sans cinématique) et `fbdab55ac` (avec). Sauvegarde Yes chargée, où la cinématique ne se joue pas, à ×1, 20 s, en paires alternées (sans, avec, avec, sans), Chromium sur le vrai GPU, seul sur la machine.

| Mesure | Sans cinématique | Avec cinématique |
|---|---|---|
| Images par seconde | 204,6 et 205,4 | 216,8 et 217,9 |
| p95 / p99 de l’intervalle | 8,4 / 20,9 et 8,4 / 20,8 ms | 8,2 / 16,6 et 4,3 / 16,6 ms |
| Rendu médian par image | 2,5 ms | 2,2 et 2,1 ms |
| Images de plus de 33 ms | 9 et 10 | 6 et 4 |

Aucune régression dans le jeu ordinaire. Le gain apparent n’est pas expliqué et n’est pas revendiqué : quatre passages ne suffisent pas.

Des images isolées de plus de 100 ms existent des deux côtés :
- sans cinématique : 108 et 138 ms ;
- avec : 154 ms (rendu), et 242 ms au second passage, dont 219 ms d’application d’un instantané.

Une seule occurrence par passage ne permet pas de les attribuer.

## Publication

Commit `fbdab55ac`, poussé sur `origin/main`, publié sur Cloudflare Pages le 12 décembre : déploiement `8acff8e0`, à la place de `183a36a0`. Contrôle des octets servis : 80 contrôles sans écart, et `assets/intro/man.glb` identique sur l’adresse principale et sur celle du déploiement.

Retours du soir : commit `0bf5d7894`, poussé sur `origin/main`, publié le 12 décembre au soir : déploiement `3e387337`, à la place de `8acff8e0`. Contrôle des octets servis : 80 contrôles sans écart.

