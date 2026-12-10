# Embuscades et raids des cartes temporaires de Core (schéma 572, 10 décembre 2026)

Écart relevé au [siège de Yes](siege-yes-569-20261210.md) et signalé à la fin du [lot 571](raids-pirates-571-20261210.md) : les assaillants qui n’arrivent pas par le calendrier des raids de la colonie (raids des cartes temporaires, dont le site du vaisseau de Yes, embuscades et pression sur une caravane, défenseurs des sites du monde, pourparlers qui tournent mal) étaient tous tirés de l’ancienne projection pirate à quatre types, en chemise, avec une arme fixe, quelle que soit leur faction. Une embuscade tribale arrivait avec des revolvers et des fusils.

## Ce que fait Core (1.6.4871)

Ces groupes passent par le même `PawnGroupMakerUtility.GeneratePawns` qu’un raid de la colonie, avec le type de groupe `Combat` de la faction tirée : ses compositions, sa dépense des points, puis la naissance de chaque type (histoire, compétences, traits) et son équipement (`PawnApparelGenerator`, `PawnInventoryGenerator`, `PawnWeaponGenerator`).

## Dans Elsewhere

Module `src/sim/foreign-combat-roster-572.ts`, appelé par `draftForeignRoster261` à partir du schéma 572 :

- la composition suit la famille de la faction réelle : les six compositions pirates du schéma 571, les compositions tribales ou étrangères du schéma 331 ;
- chaque personne naît comme un pillard de la colonie (`raid-spawn.ts`) : histoire, compétences et traits tirés pour son type Core ;
- son équipement est celui de son type (vêtements, médicaments, arme, qualité, usure, biocodage) ; le vagabond garde son producteur du schéma 529 ;
- le type de chaque personne est gardé : dans le raid d’une carte temporaire et dans la pression sur un camp il entre dans `raid.kind334` (résistance Core une fois prisonnier), dans une embuscade ou des pourparlers en attente il est gardé dans le dossier de la rencontre (`kinds572`) jusqu’à l’entrée sur le champ de bataille.

Une faction sans famille de raid humaine, ou des points sous le minimum de sa famille (le garde unique de 35 points d’un site à tourelles tenu par une tribu), garde l’ancien producteur. Une composition Core qui ne produit personne refuse l’incident. Migration 571 → 572 par le seul numéro ; une rencontre en attente qui nomme des types est refusée avant 572.

## Contrôles

- `tests/foreign-combat-572.test.ts` : pirates, tribus et étrangers sur 12 graines chacun, composition valide de la bonne famille, types gardés, personnes rattachées à leur faction et majoritairement vêtues de leur ensemble Core, armes valides, dossier de rencontre valide au schéma 572 et refusé au 571 ou si la liste des types ne correspond plus aux personnes ; ancien producteur sous le minimum de la famille et avant 572.
- Suites voisines : caravanes (rencontres, calculs, producteurs), sites du monde, pourparlers, raids des cartes temporaires, raids pirates et équipement des pillards (30 fichiers). Les pourparlers qui tournent mal refusaient leur sauvegarde : leur contrôle de clés ne connaissait pas la liste des types, corrigé ; un oracle validait au schéma 293 une rencontre créée au schéma courant, il retire maintenant la liste des types avant de comparer.

- Garde des performances (`node scripts/perf-guard.mjs`, Yes, machine au calme) : ×1 −3,4 %, ×6 +0,7 %, dans l’écart des mesures de référence.

## Restent signalés

- Les défenseurs des sites du monde (avant-postes, chantiers, tourelles) perdent leur type en quittant le dossier : leur résistance de prisonnier reste celle par défaut.
- Les gardes des caravanes marchandes rencontrées gardent leur producteur du schéma 338.

## Publication

Publié le 10 décembre à la demande de Saf : commit `81f8ff92f`, déploiement Cloudflare `9ac9cca7` à la place de `e2edc797`, 80 contrôles d’octets identiques entre le build et les deux adresses.
