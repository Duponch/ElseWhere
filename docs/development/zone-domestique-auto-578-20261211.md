# Schéma 578 — extension automatique de la zone domestique, comme RimWorld (11 décembre 2026)

Suite du [lot 577](lacher-inventaire-577-20261211.md), qui signalait qu’Elsewhere n’avait pas l’`AutoHomeAreaMaker` de Core : une nouvelle partie n’avait de zone domestique que peinte à la main, si bien que réparations, nettoyage, lutte contre le feu, entretien des pannes, promenades des colons au repos et autorisation des objets lâchés n’agissaient nulle part tant que le joueur ne l’avait pas tracée.

## Ce qui change

Dans Core, tant que le réglage « extension automatique de la zone domestique » (`PlaySettings.autoHomeArea`, actif par défaut) est coché :

- chaque **cadre de construction** qui apparaît (le plan devient cadre à la première livraison de matériaux ; un cadre sans coût, comme celui d’une tombe, au premier coup de pelle) ajoute à la zone domestique le rectangle de Core autour de lui (`MarkHomeAroundThing` : sa taille tournée, quatre cases de bordure, mesurée depuis sa position, d’où une case de plus du côté bas pour une taille paire, exactement comme Core) ;
- chaque **bâtiment du joueur** qui apparaît fait de même : construction terminée, emplacement posé (couchage, emplacement d’artisanat, de boucherie, de mariage, de fête, de caravane), meuble réinstallé, mur de roche lissé ; sauf les bâtiments dont Core désactive cette extension (conduit enterré, pièges à pointes et pièges explosifs, tombe : leurs cadres l’étendent quand même) ;
- un bâtiment **revendiqué** par le joueur (vestige routier, revendication implicite d’une désinstallation) fait de même (`Notify_BuildingClaimed`) ;
- chaque case **ajoutée à une zone de stockage ou de culture** ajoute le carré de 9 × 9 centré sur elle (`Notify_ZoneCellAdded`).

La zone n’est jamais réduite automatiquement. Les animaux limités à la zone domestique suivent ses nouvelles cases comme après un rectangle peint. Réparations, nettoyage, pannes et lutte contre le feu lisent les nouvelles cases à leur passage suivant (chaque tick pour les réparations, toutes les 20 pour les pannes).

Le réglage est un bouton de la colonne de vue (en bas à droite, avec les autres réglages d’affichage, comme la rangée de réglages de Core) ; il est gardé sur la campagne, absent quand il est actif. L’import d’une sauvegarde RimWorld reprend `playSettings/autoHomeArea` (Core ne l’écrit que lorsqu’il est actif) : Yes l’a actif.

## Compatibilité

Migration du schéma 577 par le seul numéro : le réglage est actif (défaut de Core), rien n’est ajouté rétroactivement autour des bâtiments déjà construits ; l’extension vaut pour les cadres, bâtiments et cases de zone suivants.

## Contrôles

- `tests/auto-home-578.test.ts` (4 cas) : rectangles de Core (bâtiment 1 × 1 et 2 × 2, case de zone au bord de la carte, bâtiments qui n’étendent pas la zone) ; plan de mur devenu cadre à la première livraison, puis mur terminé, par de vraies commandes et de vrais ticks (zone ajoutée une seule fois, sauvegarde rechargée à l’identique) ; couchage posé (1 × 2 dans Core : une case de plus du côté bas) et zone de stockage peinte ; réglage désactivé puis réactivé, gardé dans la sauvegarde, valeur invalide refusée, commande invalide refusée, monde du schéma 577 sans extension et sans commande.
- Import : `tests/rws-import-clock.test.ts` reprend le réglage (inactif quand la sauvegarde ne l’écrit pas, actif avec `<autoHomeArea>True</autoHomeArea>`) ; `tests/mapless-campaign-fields.test.ts` garde le réglage sur une campagne sans carte à partir du schéma 578 seulement.
- Régression ciblée (construction, plans, cadres, tombes, emplacements, zones, réparations, nettoyage, feu, pannes, réinstallation, revendication, lissage, aires animales, pièges, interface de vue, imports, campagnes) : 2 519 cas, 2 500 réussis, 7 en attente, 12 échecs traités. Oracles alignés sur Core : un piège à pointes ou un engin explosif construit hors de la zone domestique s’y trouve désormais, puisque son cadre l’a étendue, et se reconstruit donc automatiquement s’il est détruit (`autoRebuild`, quatre cas) ; le cas « zone domestique vide » des aires animales retire la zone que la réserve du camp a créée ; l’aide qui renumérote une sauvegarde vers un ancien schéma (`tests/scenarios/old-schema.ts`) retire le réglage avant 578.
- Campagne « Atterrissage » : rouge au jour 13 (tick 80 750). Un raid d’un seul pillard armé d’un couteau d’acier traverse la carte ; Ada (revolver) et Noé (fusil à verrou), mobilisés à découvert devant l’abri, tirent sans le toucher assez, puis perdent le corps à corps l’un après l’autre, et Mina, sans arme, aussi. Rejouée sans l’extension automatique (réglage coupé dès le départ), la même campagne échoue exactement comme au schéma 577, au même tick 138 250 (mufalo enragé) : le lot ne change rien d’autre que la zone domestique, et la zone plus étendue (nettoyage, réparations) déplace le hasard des combats. Les deux issues tiennent à la défense du joueur scripté, qui reste mobilisé à découvert au lieu de se battre depuis l’abri.
- `tests/diplomatic-gifts-campaign-v450.test.ts` dépasse son minuteur de 240 s quand d’autres essais lourds tournent en même temps ; seul, machine au repos, il passe (227 et 226 s).
- Garde de performance (`node scripts/perf-guard.mjs`, machine au repos) : ×1 +1,1 %, ×6 +1,6 %, verdict « ok » aux deux vitesses (dans l’écart des mesures de référence).

## Reste signalé

- Cadavre interdit hors de la zone domestique à sa mort (`Pawn.Kill` → `SetForbiddenIfOutsideHomeArea`, sauf gibier tué par son chasseur, bête désignée pour la chasse ou l’abattage) : lot suivant, avec l’inhumation qui doit ignorer un cadavre interdit (`HaulAIUtility`) et les animaux domestiques qui ne mangent pas une nourriture interdite (`ForbidUtility.CaresAboutForbidden` : seuls les animaux de la colonie s’en soucient, les bêtes sauvages non).
- Joueur scripté d’« Atterrissage » : se défendre depuis l’abri face à un pillard de corps à corps ou un animal enragé.

## Publication

Publié le 11 décembre : commit `8275a05a5`, déploiement Cloudflare `0efb0bfb` à la place de `19b528f6`, 80 contrôles d’octets identiques.
