# Poses des colons : outils tenus et assise (29 novembre 2026)

Rendu seul (aucun changement de simulation ni de schéma).

## 1. Outils tenus à l'envers

Cause : la pioche, la hache et la faucille sont rattachées au bras droit (os 3) avec leur tête au-dessus de la main
(y de la main + 0,43 en unités de référence). Au travail le bras est balancé vers l'avant (de -0,6 à -1,4 rad
autour de l'épaule) : l'axe +Y local du bras passe alors vers l'arrière et la tête de l'outil pointait vers le colon.

Correction (`src/render/origami/human-geometry.ts`, fonction locale `tool`) : les décalages d'origine sont
miroités par rapport à la main (tête du côté -Y, donc vers l'avant quand le bras est tendu) et les roulis sont
inversés. Le manche est décalé de 0,12 pour que la main tienne le bout du manche, le talon dépassant à peine de
la main (faucille : pas de décalage, manche court). Les armes, l'ancrage de la main et le lot GPU ne sont pas touchés.
Le test de portrait `pawn-portrait-common-rig` vérifie désormais le manche (la lame sort du cadre de portrait).

## 2. Assis dans la chaise

Cause : la pose assise plaçait l'articulation de la hanche à la hauteur du siège (+0,005), alors que la cuisse,
tournée à l'horizontale, descend d'une demi-épaisseur (0,11 unités de référence, ≈ 0,117 monde) sous cette
articulation : cuisses et jambes traversaient le siège.

Correction (`PawnLayer.ts`, `humanBind.seatedHip`) : hanche relevée de 0,11 × `HUMAN_REFERENCE_SCALE`, la face
inférieure de la cuisse repose pile sur le siège. Les trois chemins (corps, cache d'animation, hauteur de l'objet tenu)
lisent la même valeur. Hauteurs de siège réellement utilisées : tabouret 0,45 ; chaise 0,53 ; fauteuil 0,44 ; canapé 0,51.
La pose suppose un siège unique à `stoolHeight` : les meubles sont alignés sur 0,45 (`habitat-parts.ts` : chaise
-0,08, fauteuil +0,01, canapé -0,06 ; surfaces de piles de `pile-surfaces.ts` alignées).

## Vérification

Typage vert ; tests de meubles, de surfaces et de portrait verts. Captures dans `tmp/ui-polish/` (page des animations pour l'assise, jeu
pour les outils).

## Suite : pieds au sol (même jour)

Les angles de genou ne peuvent pas rapprocher les pieds du sol : sous la hanche, le bas de jambe ne mesure que 0,366 (monde) et
la cuisse repose sur le siège, donc les pieds pendaient à ~0,2. Sans changer les proportions, la hauteur de siège est abaissée :
`WORLD_SCALE.stoolHeight` 0,45 -> 0,30 (siège proportionné à ce modèle à jambes courtes, pieds à ~0,05 du sol). Meubles recalés
sur cette valeur (`habitat-parts.ts` : dalles, coussins, accoudoirs, dossiers abaissés de 0,15) ; surfaces de piles déjà liées à `stoolHeight`.
Test `retours-20261122-visual-selection` mis à jour (surface = hauteur de siège). Captures : page des animations (vue latérale) et jeu.

## Reste

La page `animations.html` n'affiche pas les outils. Le siège est plus bas par rapport aux tables (0,76) : mains un peu plus bas qu'avant.
