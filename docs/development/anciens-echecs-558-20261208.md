# Anciens échecs de tests — lot 558 (8 décembre 2026)

Reprise des échecs de tests rencontrés pendant la phase 2 de l’import et laissés de côté, tous déjà rouges avant les lots 555 à 557. Aucun changement de schéma : deux corrections du jeu, le reste porte sur des oracles devenus faux quand les règles se sont rapprochées de RimWorld, ou sur le dispositif de test.

## Corrections du jeu

- **Abandon d’une carte** (`world-map-authority.ts`, `world-map-lost.ts`) : Core (`MapParent.Abandon`) renouvelle l’optimisme de nouvelle colonie de chaque colon libre et vivant, y compris ceux laissés sur la carte abandonnée. Elsewhere posait ce souvenir avant la transaction de retrait, qui remplace ensuite ces colons par leurs copies scellées : le souvenir était perdu. Il est maintenant posé une fois la transaction validée, sur les mêmes objets.
- **Chef de faction généré** (`world-faction-leader-birth-523.ts`) : son dossier médical était daté du tick 0 au lieu du tick de sa génération, ce qui le mettait en désaccord avec la frontière clinique de son propriétaire.

## Oracles corrigés (le jeu suit RimWorld, le test attendait l’ancien comportement)

- `tutorial-profile-347` : le pillard tiré pour le contenu imposé a le trait Robuste (dégâts reçus × 0,5 dans Core) ; `forceDowned` n’empêche que le jet de mort à l’incapacité. L’oracle tient compte du trait.
- `tutorial-lessons-349` : les parties géographiques portent des chefs de faction équipés selon Core (chapeau melon, pistolet automatique) qu’aucune sauvegarde plus ancienne ne pouvait contenir ; la projection historique part d’un petit camp d’atterrissage.
- `native-bed-television-447` : depuis le schéma 541 (`Toils_LayDown`), un colon reposé reste éveillé au lit jusqu’à la révision de son travail, toutes les 211 ticks, qui lui donne alors la télévision du lit.
- `interrupted-cargo` : un dormeur ne se réveille de lui-même qu’une fois reposé (`RestUtility.ShouldWakeUp`, seuil 1) ; l’emploi du temps n’agit qu’à la même révision de 211 ticks (`CheckForJobOverride`).
- `prisoner-review` : depuis le schéma 467, les besoins avancent par intervalle Core de 150 ticks ; pendant l’ingestion la faim peut ne pas avoir encore baissé, l’oracle vérifie seulement qu’aucune nourriture n’est acquise avant la fin du repas.
- `couple-cold-transactions-v463` : le ralentissement des insectes par le froid hors carte est représenté depuis le schéma 534, l’abandon de la carte a donc réellement lieu ; le test vérifie maintenant l’optimisme de nouvelle colonie de tous les colons (correction du jeu ci-dessus).
- `quest-demo-v183` : depuis le schéma 554, le couteau du pillard est tiré avec sa matière Core (acier ici), plus toujours en plastacier.
- `animal-refuge-runtime-v467` : depuis le schéma 534, le froid ralentit l’insecte et écrit son dossier médical ; la mise en place date ce dossier du tick de l’occasion thermique, comme le fait la carte.
- `geographic-resettlement-v257` : une campagne actuelle numérotée 258 est refusée par des contrôles de contenu futur placés avant celui du renouvellement géographique ; le test vérifie le refus et interroge directement ce contrôle.

## Dispositif de test

- Projections vers un schéma antérieur à 545 (`assist-colony-482`, `elephant-tusk-412`, `animal-leading-core-377`, `butchery-storage-535`, `rws-medical-placed-482`) : `asOldSchema` garde exprès les champs postérieurs pour qu’ils soient refusés ; ces tests passent maintenant par `withoutSleepClamor545`, comme `wall-torch-413`, pour que le refus attendu vienne de sa vraie cause.
- `habitat-apparel-colony` : même cas avec la sauvegarde V89 (123 s de chargement sur 203) ; le chargement passe dans un `beforeAll`, le cas garde ses 180 s pour ses deux jours de jeu.
- `cryptosleep-mapremoved-v447` : sa sauvegarde archivée du schéma 259 traverse toutes les migrations suivantes, chacune revalidée par la suite de tests (`tests/setup-migration-steps.ts`, le jeu ne valide que le schéma d’origine et le monde final) : 206 s de chargement, payées une fois dans un `beforeAll` au lieu du budget de 30 s du premier cas.
- Comptes de sommets du rig humain (`tests/scenarios/human-rig-counts.ts`, 13 cas recensés dans les tests de présentation des masses, épées, lances, armures de plaques et équipements) : les retouches du rig du 5 décembre ont ajouté 36 sommets au rig et 2 positions à la couche partagée ; les constantes, qui servent à enregistrer chaque retouche en un seul endroit, portent les nouveaux comptes, et `pawn-junction-v136` confirme que la surface reste fermée sans jonction en T.
- Joueurs scriptés : la campagne de la prison part d’une colonie V85 sans Mobilier complexe ; depuis le schéma 530, le lit exige cette recherche comme dans Core (`SansComfortBedBase`), ce que les préflights ne voyaient pas (lit refusé, bois du plan 110 au lieu de 145). Le joueur donne au captif un coin pour dormir, autorisé par Core comme lit de prisonnier, tant que la recherche manque.

## Restent ouverts

- `prison-colony`, campagne après J42 : les deux préflights passent et la campagne va maintenant jusqu’à la prison prête, la capture, les soins, les repas et les conversations de recrutement (résistance réduite au tick 464 123). Au tick 472 910, Ada meurt de l’infection d’une blessure par balle du dernier raid (six blessures, soins de qualité 0,42 sans médicament, le stock étant épuisé ; infection à 100 % pour une immunité de 91 %). Issue permise par les règles ; c’est l’approvisionnement en médicaments du joueur scripté qui manque, aucun défaut de règle n’est identifié.
- `habitat-apparel-natural` : au 23ᵉ raid (tick 979 854 sur un million), le joueur scripté laisse tous les colons mobilisés après le combat et Noé meurt d’hémorragie sans soins. Décision tactique du joueur scripté, pas une règle du jeu ; à reprendre en apprenant au joueur à démobiliser un soignant.
- Dépassements de minuteur sous quatre processus, passant seuls : `mechanoid-water-raid-481` (5 cas verts seul) et ceux déjà recensés (migrations entières des Forges, `aulnes-current`, `rws-human-assaults-480`).

## Vérifications

- Les 19 fichiers d’anciens échecs rejoués : tous verts après corrections, sauf ceux listés ci-dessus (`group-freight-v401`, `world-lost-owners-v255`, `rws-import-world-people`, `cryptosleep-caravan-v447`, `couple-cold-transactions-v463`, `native-bed-television-447`, `quest-demo-v183`, `tutorial-profile-347` et `tutorial-lessons-349` passent avec les deux corrections du jeu et leurs oracles).
- 27 fichiers voisins des deux corrections du jeu (abandon de carte, naissance des chefs) : verts, `mechanoid-water-raid-481` passant seul (dépassement de minuteur sous quatre processus).
- Six tests de présentation des comptes de sommets : 43 cas verts. 21 tests des joueurs scriptés (lot 557) : verts hors `prison-colony` et `interrupted-cargo`, traités ici.
- Garde de performances (Yes) : ×1 −0,1 %, ×6 −0,2 %, verdict « ok ». Témoins (600 ticks) : empreintes de conversion identiques au lot 557 ; temps par tick plus élevés (Yes 29,0 → 33,1 ms) sur une machine plus chargée, la référence de la garde ayant elle-même ralenti d’autant (×6 de base 23,6 → 26,7 ms d’un lot à l’autre).
