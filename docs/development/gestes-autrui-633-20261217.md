# Gestes sur autrui comme Core (schéma 633)

Lot livré le 17 décembre par l’agent des travaux. Il reprend trois restes de la [note 623](travaux-audit-623-20261215.md) : porter librement une personne à terre, habiller autrui, conduire un prisonnier debout jusqu’à son lit. Références lues dans le code décompilé de Core 1.6.4871.

Publié le 19 décembre 2026 avec les lots 632 à 637 : commit `b49b55308`, déploiement Cloudflare `b1d925d8`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit, avec quatre paires (la première passe à deux paires était brouillée par la charge de la machine) : ×1 −4,3 %, ×6 −13,4 %, verdict « ok » aux deux vitesses.

## Ce qui change pour le joueur

- **Porter une personne.** Avec un colon mobilisé, le clic droit sur une personne à terre propose « Porter X ». Le colon marche jusqu’à elle (ou jusqu’au bord de son lit), la prend dans ses bras, puis obéit aux ordres de déplacement et d’arrêt en la gardant, à 0,6 de sa vitesse et sans attaquer de lui-même. Ensuite : « Poser X » (sur sa propre case ou par le bouton de la fiche), « Placer X dans ce lit » sur un lit ordinaire, ou « Capturer X » sur un lit de prison (avec l’avertissement de faction). La démobilisation, un ordre d’attaque, tout ordre civil, l’effondrement ou une crise la font poser sur la case du porteur. Une personne qui se relève dans les bras y reste.
- **Habiller quelqu’un.** Le clic droit sur un vêtement au sol propose « Forcer quelqu’un à porter X… », puis le choix de la personne : un autre colon, un prisonnier détenu ou toute personne à terre. L’ordre vaut mobilisé ou non. Le colon va chercher le vêtement, le pose près de la personne, puis travaille pendant qu’elle attend (un dormeur continue de dormir). Les pièces incompatibles sont retirées une à une, de la plus extérieure à la plus intérieure, chacune à son propre délai ; la durée totale est celle du vêtement plus celles de ces pièces. Une pièce retirée à un hostile est interdite ; un colon habillé garde le vêtement imposé (« forcé »). Habiller le membre d’une faction non hostile coûte 40 points de relations, annoncés dans le menu. Une interruption laisse le vêtement au sol.
- **Conduire un prisonnier à son lit.** Un prisonnier détenu et debout qui n’a aucun lit de prison utilisable dans sa pièce, alors qu’un lit de prison libre existe ailleurs, est pris dans les bras par un geôlier et porté jusqu’à ce lit, qui devient le sien. Ce changement vaut pour les parties existantes dès leur passage au schéma 633.

## Références de Core et adaptation

| Core | Elsewhere |
|---|---|
| `FloatMenuOptionProvider_CarryPawn` (mobilisé seulement, manipulation), `JobDriver_CarryDownedPawn` : aller au contact, échec si la cible n’est plus à terre, ramasser, un visiteur non hostile devient invité | `carry-633.ts` : relation de secours sans lit (`rescue.hold633`, `bedId` 0), mêmes refus que les autres services mobilisés |
| Le porteur garde la personne pendant `Goto` et `Wait` ; il la lâche en attaquant ou démobilisé ; `JobDriver_Wait.CheckForAutoAttack` ne tire pas en portant | `keepingHeld633` sur déplacement et arrêt ; attaque automatique et fuite écartées |
| `FloatMenuOptionProvider_CarryingPawn` : capturer (`CanBeCaptured`, lit de prison), sinon coucher dans un lit (refusé à un hostile) ; bouton « lâcher » | ordres `order-carried-to-bed633` (converti en secours ou capture ordinaire) et `order-drop-carried633` |
| `FloatMenuOptionProvider_DressOtherPawn` (mobilisé ou non), `TargetingParameters.ForForceWear` | `dress-633.ts`, tâche d’équipement `dress` ; le visé « cibleur » devient une sous-page du menu |
| `JobDriver_ForceTargetWear` : durée `EquipDelay` du vêtement plus des pièces en conflit, transport, dépôt à la case de la cible, `ForceWait`, `TryUnequipSomething` (dernière pièce en conflit de la liste, donc la plus extérieure, sans remise à zéro du tampon), `Wear`, `SetForced`, `Notify_MemberStripped` | mêmes étapes, mêmes durées (un tic de travail = un tic local) ; −40 par la règle du dépouillement (lot 351) |
| `WorkGiver_Warden_TakeToBed` (priorité 90) : `FindBedFor` du prisonnier vide et lit trouvé par le geôlier dans une autre pièce, `EscortPrisonerToBed` = `JobDriver_TakeToBed`, qui **porte** le prisonnier | `escort-633.ts`, relation de secours `rescue.escort633` sur le travail « Geôlier » ; un prisonnier à libérer, en évasion ou en crise est écarté |

## Format

Schéma 633 : `rescue.hold633`, `rescue.escort633`, tâche `equipmentTask` d’action `dress` avec `targetId` et `phase`. Refusés strictement sous 633, retirés par `asOldSchema`. La migration reste un passage neutre.

## Écarts restants

- Porter un animal à la main, puis, depuis les bras, mettre en caisson de cryptosommeil ou embarquer dans une capsule (`CarryToCryptosleepCasketDrafted`, transporteurs) : absents.
- Une personne qui se relève dans les bras ne peut qu’être posée (Core permet encore de la placer dans un lit).
- Les refus « vêtement verrouillé » et « codé » n’ont pas d’objet dans Elsewhere ; la cible « mannequin » (`OutfitStand`) relève d’une extension.
- Piquets d’attache : le jeu de base a le « poste d’attache de caravane » (`CaravanHitchingSpot`, `CompProperties_HitchingSpot`) et les travaux `RopeRoamerToHitchingPost` et `Unrope` ; non faits dans ce lot, l’élevage d’Elsewhere garde sa propre longe vers l’enclos.

## Tests

`tests/gestures-633.test.ts` (11 cas : conditions, trajets, portage mobilisé, dépose, capture, lit d’un colon, habillage complet et interrompu, escorte et ses refus, sauvegarde, rejeu identique, refus sous 633). Règles : `tests/rules-page.test.ts`.
