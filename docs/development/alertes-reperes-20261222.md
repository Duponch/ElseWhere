# Alertes, repères de pose et vitesse des ateliers

Lot du 22 décembre 2026, écrit par la session principale. Référence : RimWorld Core 1.6.4871 (`Alert_*`, `PlaceWorker_*`, `Designator_Place`, `Thing.DrawExtraSelectionOverlays`, `GenDraw`, `StatPart_WorkTableTemperature`). Pas de changement du format de sauvegarde.

## Ce qui change pour le jeu

### Alertes de droite

- **Équipement** : colon malheureux d’être nu, bagarreur équipé d’une arme à distance, tireur portant une ceinture-bouclier, chasseur portant une ceinture-bouclier.
- **Mobilier inutilisable** : billard sans place autour, échiquier et table de poker sans chaise, télescope ou scanner sous un toit.
- **Coup de chaleur** : priorité haute, avec les colons touchés. L’ancienne ligne ne parlait que d’une vague de chaleur.

### Repères dessinés en posant ou en choisissant un bâtiment

- **Tourelles** : portée et portée minimale de chaque tourelle (mitrailleuse 28,9 ; canon automatique 32,9 et 8,9 ; uranium 45,9 et 11,9 ; mousse 19,9 ; roquettes 29,9). Un mortier choisi montre la zone trop proche (29,9). Avant, seules deux tourelles déjà construites montraient quelque chose.
- **Rayons d’action** : diffuseur de mousse, pompe à humidité, foreuse, émetteur psychique, colonne et les six pièges explosifs.
- **Lumière** : cercle éclairé d’une torche, d’une lampe ou d’un feu de camp pendant la pose.
- **Chaleur** : la pièce fermée qu’un chauffage, une torche, un feu ou un refroidisseur passif va toucher ; pour un climatiseur ou un évent, les pièces des deux côtés, rouge et bleue.
- **Liens entre meubles** : table de chevet, commode, moniteur, armoire à outils, analyseur, étagères de livres et bancs de recherche. En pose, une ligne va vers chaque meuble qui profitera du bâtiment ; une ligne rouge montre le lien qui sera remplacé. Choisi, un lien rouge signale un appareil sans courant.
- **Balise orbitale** : les cases qu’elle pourra vendre. **Marqueur d’enclos** : le terrain que la clôture prévue fermera, rien si elle fuit. **Moulin à eau** : le socle, la roue et l’eau utilisée par chaque moulin. **Billard**, **anneau de lancer**, **télévisions** : les cases à laisser libres. **Rampe de capsules** : la case de la capsule.
- **Case d’utilisation** : la case où se tiendra la personne qui utilise un atelier, une console, un télescope, un caisson, un distributeur ou un mortier ; masquée si une chaise y est déjà.

### Boutons et messages

- **Balise orbitale** : « Créer une réserve ici », sur les cases que la balise peut vendre.
- **Lampe solaire** : « Créer une zone de culture », sur les cases assez éclairées.
- Poser un atelier dehors, au froid, au chaud ou dans la mauvaise pièce affiche un message qui dit pourquoi le travail y sera plus lent. Le rôle est jugé avec l’atelier posé : une pièce vide devient une cuisine avec sa cuisinière, sans message.

### Quatre bâtiments de plus dans l’Architecte

- **Colonne** (Structure, sans recherche) : 20 de métal, de bois ou de pierre ; elle porte le toit et laisse passer.
- **Sarcophage**, **grande stèle** et **stèle monumentale** (Divers, recherche Mobilier complexe) : 60 de matière au choix, 125 et 250 blocs de pierre. Le sarcophage demande Construction 5, reçoit une qualité, une plaque gravée au premier enterrement et les réglages d’une tombe.
- Ces ouvrages existaient dans les ruines anciennes ; la colonie ne pouvait pas les bâtir.

### Bug corrigé

- **Température des ateliers** : sous 9 °C et au-dessus de 35 °C, un atelier travaille à 70 %. La taille de pierre, l’atelier de fabrication et le feu de camp y échappaient.

## Limites

- Les contours sont fins et d’une couleur unie ; RimWorld teinte aussi l’intérieur de certaines zones.
- Le moulin n’affiche pas la gêne en pourcentage. La ligne de tir forcée d’une tourelle choisie n’est pas dessinée.
- La superposition du réseau électrique ne s’ouvre pas toute seule pendant la pose d’un appareil.
- Rayons d’un morceau de vaisseau écrasé non dessinés.
- Pas vu à l’écran.

## Coût

Les repères sont calculés quand le bâtiment, la case ou l’orientation change, et toutes les 60 ticks au plus sinon. Rien n’est lu pour un bâtiment sans repère. Coût non mesuré sur une grande colonie ; le plus lourd est l’enclos prévu, qui parcourt la carte.

## Fichiers et contrôles

`ui/core-equipment-alerts.ts`, `ui/status-alerts.ts`, `render/building-guides.ts`, `render/RangeOutlineLayer.ts`, `render/FacilityLinkLayer.ts`, `render/SceneRenderCore.ts`, `sim/building-use-cell.ts`, `sim/work-environment.ts`, `ui/work-placement-warning.ts`, `ui3d/native-inspector.ts`, `sim/engine.ts`. Tests : `alerts-core-d.test.ts`, `building-guides.test.ts`, `monuments-build.test.ts`, `influence-contours-v308.test.ts`.
