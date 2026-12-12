# Cinématique d’ouverture : la chambre de nuit et le lancer des capsules (12 décembre 2026, sans schéma)

Une nouvelle partie s’ouvre maintenant sur une cinématique d’environ 34 s. On la passe avec Échap, Espace ou le bouton « Passer · Échap ». Le travail part du commit `7f146aeaf` d’un autre agent (branche `cinematic_intro_capsules_drop`). Il a été intégré, allongé et retravaillé à la demande de Saf : plans plus ambitieux, chambre de nuit, transition vers le jeu sans à-coup. La simulation n’est pas touchée : aucun schéma, aucune migration.

## Ce que voit le joueur

1. **Chambre de nuit (0 à 17,6 s).**
   - Le noir s’ouvre sur un très gros plan du globe allumé, puis la caméra recule et le diorama apparaît dessous.
   - Plan large de la chambre depuis un coin haut, puis arc descendant autour de la table.
   - Montée à travers le support des globes jusqu’à une plongée tournante au-dessus du point d’atterrissage, puis fondu au noir.
2. **L’homme (17,8 à 27,6 s).** Travelling de profil : il sort du coin sombre, la paume tendue. Suivent un suivi par-dessus l’épaule jusqu’à la table, un gros plan du visage, puis une vue de sa paume avec les trois capsules.
3. **Le lancer (27,15 à 34,35 s).**
   - Plan d’épaule sur le lancer, puis les trois capsules lâchées à 50 ms d’écart.
   - On les suit en vol jusqu’à une plongée dans le diorama, avec une secousse de la caméra aux impacts.
   - La simulation repart à ×1 vers 30,3 s, puis la caméra rejoint en douceur la vue orthographique du jeu.
4. **Hors cinématique.** Les capsules de départ tombent maintenant en roulant et rebondissent avant de s’ouvrir, cinématique jouée ou non. Leur trajectoire est calculée dans le shader à partir de la case, sans tirage dans la simulation.

## Éclairage

La chambre n’est éclairée que par les deux globes du diorama :
- l’ambiance de la pièce tombe à 9 % et celle de la carte à 50 % ;
- les globes gagnent 30 % sur la carte et 150 % dans la pièce, et leur halo est 1,7 fois plus fort ;
- seules les intensités des lumières existantes changent : aucun nouveau shader ;
- le jour revient en fondu après le passage à la simulation, puis tout revient exactement aux valeurs ordinaires.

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

## Restes

- Sous le noir d’ouverture, trois images de 100, 83 et 58 ms dans les 0,15 premières secondes, invisibles à l’écran. Piste : préparer la pièce pendant la préparation.
- Juste après la fin, des à-coups de 46 à 117 ms côté jeu (portraits, tampons des personnages, carte de guidage). Ils existaient avant la cinématique et restent à traiter.
- Selon le point d’atterrissage, un poteau ou un rail de 45 à 76 px reste visible environ 1 s pendant la traversée du support des globes ; un nuage coupé apparaît au bord droit entre 12,4 et 13,6 s.
- Le masque des décors reste suspendu jusqu’au premier lâcher.

## Contrôles

- typage propre ;
- tests de la cinématique (`intro-cinematic-capsules`, 7 tests) et de ses voisins (arrivée des capsules, cache et retouches de l’interface native, masque des nuages, masque des décors, ouverture et commandes de la pièce) ;
- la spec Playwright privée `decor-occlusion-v350` (serveur dédié sur 5413) n’a rien pu qualifier : elle cherche l’ancien menu d’accueil en HTML (`.front-menu`), remplacé depuis par l’accueil dessiné en 3D, et échoue avant d’atteindre le rendu ; ce sont les tests unitaires du masque qui couvrent le changement ;
- `assets:kit -- --check` : kit à jour ;
- 15 captures de 1,2 à 33 s et une planche contact, privées, sous `tmp/lanes/intro584/captures/`.
