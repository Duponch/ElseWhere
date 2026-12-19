# Puanteur de pourriture et grille de gaz de Core (schéma 632)

Lot livré le 17 décembre. Les cadavres qui pourrissent et la viande crue qui se perd dégagent le gaz de pourriture de Core, qui s’étale de case en case, gêne les colons et peut abîmer leurs poumons.

Publié le 19 décembre 2026 avec les lots 632 à 637 : commit `b49b55308`, déploiement Cloudflare `b1d925d8`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit, avec quatre paires (la première passe à deux paires était brouillée par la charge de la machine) : ×1 −4,3 %, ×6 −13,4 %, verdict « ok » aux deux vitesses.

## Ce qui change pour le jeu

- Un cadavre au stade « pourrissant », posé au sol (ou un corps sans case libre, ou un animal mort resté sur la carte), émet du gaz toutes les 250 ticks de Core : `ceil(taille × 1,15 pour un humain × 52)`, rien par temps de gel. Un cadavre porté, enterré, frais ou desséché n’émet rien ; un mécanoïde ne pourrit pas.
- Une pile de viande crue qui pourrit et disparaît laisse 2 de gaz par unité.
- Le gaz se diffuse vers les quatre cases voisines, s’efface (−4 en plein air, −2 sous un toit, toutes les 64 ticks de Core), s’arrête aux murs, à la roche et aux portes fermées ; une bouche d’aération ouverte égalise ses deux faces.
- On le voit sur la carte (voile vert olive, dans le lot de fumée existant), dans le survol (« Puanteur de pourriture NN % ») et dans la fiche de la case. La fumée aveuglante, déjà simulée, apparaît aussi au survol.
- Pensées « Puanteur de pourriture » (−10, −16 au-dessus d’une densité de 127) puis « Puanteur persistante » (−6, 1 800 ticks de Core après la dernière marque).
- Exposition aux poumons, puis pourriture des poumons (un état par poumon) : douleur, respiration et conscience diminuées, soignable, mortelle, pensée « Malade », lettre « Pourriture des poumons » pour un colon, un prisonnier ou un animal de la colonie.
- Ceux qui flânent (colons, errance mentale, animaux) refusent les cases empestées pendant les 20 premiers de leurs 35 essais, sauf protection complète (résistance aux toxiques de 1 pour une personne, 0,5 pour un animal).

Le comportement vaut pour les parties anciennes. Seuls les nouveaux champs sont gardés par le schéma 632.

## Références de Core (1.6.4871)

- `Verse.GasGrid` : dissipation une fois par 64 ticks et par case, diffusion une fois par 32 ticks, seuil 17, moitié de l’écart déplacée si elle atteint 17, quatre directions mélangées, débordement au-delà de 255 sur au plus 5 025 cases, gaz détruit par un mur posé.
- `Verse.GasUtility` : `RotStinkToSpawnForCorpse` (52, facteur humanlike 1,15, température arrondie), `CorpseGasEffectsTickRare`, `PawnGasEffectsTickInterval` (exposition ajoutée toutes les 50 ticks, poumons requis).
- `RimWorld.CompRottable` : viande crue pourrie, 2 × quantité.
- `Verse.HediffComp_SeverityFromGas` et `Hediff_RotStinkExposure`, `HediffDef LungRotExposure` : toutes les 60 ticks, `densité / 255 × 0,04 × (1 − ToxicEnvironmentResistance)`, sinon −0,0002 ; rien hors de la carte ; masquée quand la pourriture est là.
- `HediffComp_GiveHediffLungRot` : à partir de 0,5, toutes les 600 ticks, délai moyen de 8 h (0,5) à 0,5 h (1,0), les deux poumons.
- `HediffDef LungRot` : +0,3 par jour, soin −1 par jour × qualité, 48 h de soin et 3 h de recouvrement, disparition après 240 000 à 480 000 ticks, stades 0,6 et 0,85, létal à 1.
- `ThoughtWorker_RotStink`, `ThoughtWorker_RotStinkLingering`, `Pawn_MindState.lastRotStinkTick` (toutes les 120 ticks).
- `RCellFinder.CanWanderToCell` (cases évitées), `MouseoverReadout.DrawGas` (densité affichée).

## Code

- `src/sim/rot-stink-632.ts` : grille (`World.rotStink632`, même forme que la fumée aveuglante), émission, évents, diffusion, évitement.
- `src/sim/lung-rot-state-632.ts` (les deux états, sans le monde) et `src/sim/lung-rot-632.ts` (qui respire).
- `src/sim/rot-stink-thoughts-632.ts`, `src/ui/lung-rot-inspection.ts`, `src/render/StructureVfxLayer.ts`.
- Champs nouveaux : `World.rotStink632`, `Pawn.rotStinkAt632`, `rotExposure632` et `lungRot632` des dossiers médicaux, cause de décès `lung-rot`. Rejetés sous le schéma 632, retirés par `asOldSchema`.

Coût : la grille n’existe que si du gaz existe. Sans gaz ni cadavre, le tic ne parcourt qu’une fois les piles, les personnes et les animaux ; avec du gaz, seules les cases qui en portent sont parcourues, et les obstacles sont relus à chaque tic où du gaz existe. Aucune mesure de performance n’a été faite pour ce lot.

## Écarts et limites

- L’ordre de parcours des cases par la grille de gaz vient d’un rang haché de la graine et de la case, pas du `cellsInRandomOrder` de Core ; les tirages de la pourriture des poumons sont privés (graine, victime, tic). Résultats de même loi, pas les mêmes tirages.
- La marque « puanteur persistante » n’est posée que sur les colons et les prisonniers, seuls à avoir une humeur suivie ici.
- Une caravane ne respire rien et son exposition reste figée, comme un personnage non présent sur une carte de Core.
- Les gaz d’extension (gaz toxique, poussière de morts-vivants) ne sont pas repris.
- Le voile n’a pas été jugé à l’écran : aucun essai dans le navigateur.

## Tests

`tests/rot-stink-632.test.ts` (10 cas) : quantités et courbe de Core ; pièce fermée avec un corps préparé (le cadavre est vieilli à la main, puis les vraies transitions s’appliquent), reprise identique après sauvegarde, dissipation ; cadavre frais, mur, débordement ; plein air et toit ; évent ; viande pourrie ; pensées puis sortie réelle de la pièce ; pourriture des poumons à partir d’une exposition préparée, soins réels par un médecin, refus strict sous 632 ; mort à la gravité totale ; évitement des cases.
