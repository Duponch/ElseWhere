# Pensées des prisonniers et des sauvetages comme Core (schéma 610)

13 décembre 2026, agent des pensées. Référence : RimWorld 1.6.4871 (code décompilé, `Data/Core/Defs/ThoughtDefs`).

## Ce qui change pour le joueur

- **Un prisonnier s’est évadé** (−4, six jours) : quand un prisonnier de la colonie quitte la carte à pied sans avoir été libéré, tous les colons vivants, sur la carte comme en caravane, en gardent le souvenir ; les psychopathes n’en ont cure. Toutes les évasions forment un seul souvenir cumulé (jusqu’à cinq, chacune suivante comptant aux trois quarts).
- **A été emprisonné** (−6, douze jours) : un colon arrêté puis libéré, ou une personne sauvage libérée, s’en souvient.
- **Secouru** (+18, trente jours, jusqu’à cinq, cumul aux trois quarts) et **« M’a secouru »** (+25 d’opinion envers le sauveteur, trente jours, un seul souvenir par sauveteur, effet qui s’estompe sur les derniers 30 %) : la personne secourue sur un site qui accepte l’offre d’aide et rejoint la colonie. Elle garde aussi désormais « M’a recruté » envers son sauveteur, que Core donne en même temps.
- Les trois souvenirs d’humeur apparaissent dans la fiche Besoins et la colonne d’humeur comme les autres ; « M’a secouru » apparaît dans le détail de l’opinion.

## Règle de Core

- `Pawn.ExitMap` appelle `GuestUtility.Notify_PrisonerEscaped` pour un prisonnier de la colonie non libéré qui sort à pied (ni caravane, ni capsule) : `ColonyPrisonerEscaped` (Thoughts_Memory_Misc, −4, 6 jours, `stackLimit` 5, multiplicateur 0,75 par défaut, annulée par Psychopathe) pour chaque colon vivant de toutes les cartes, caravanes et capsules en vol, sauf le prisonnier. Le libellé ne nomme personne : tous ces souvenirs sont dans un même groupe d’humeur.
- `GenGuest.PrisonerRelease` donne `WasImprisoned` (−6, 12 jours, `stackLimit` 1) au prisonnier libéré s’il appartient à la faction du joueur ou si c’est une personne sauvage.
- `Pawn_MindState.JoinColonyBecauseRescuedBy` (offre d’aide, `JobDriver_OfferHelp`) : `DoRecruit` donne `RecruitedMe`, puis `Rescued` (+18, 30 jours, `stackLimit` 5) et `RescuedMeByOfferingHelp` (Thought_MemorySocial, +25, 30 jours, `stackLimit` 300, une par personne). Le `Rescued` de `Notify_PawnUndowned` n’est jamais donné en 1.6 (le drapeau qui le commande n’est jamais mis).

## Ce qui est fait

- `src/sim/prison-thoughts-610.ts` : les trois notifications, appelées là où Core les donne : sortie à pied d’un prisonnier (`prisoner-exit.ts`, branche des pillards comme branche des départs, et sortie d’une évasion importée de RimWorld dans `caravan-map-exits-261.ts`), libération (`prisoner-release.ts`, colon arrêté et personne sauvage), offre d’aide acceptée (`offer-help-447.ts`).
- Souvenirs d’humeur dans la réserve du schéma 350 (`mood-pool-memories-350.ts`) ; souvenir d’opinion dans la table générique des souvenirs sociaux de Core (`grudge-rules.ts`), avec sa garde de schéma dans `social-save.ts`.
- Import RimWorld : `ColonyPrisonerEscaped`, `WasImprisoned`, `Rescued` et `RescuedMeByOfferingHelp` sont repris avec leur durée restante.
- Sauvegarde : les quatre sortes sont refusées sous le schéma 610 ; la réserve d’humeur admet onze souvenirs de plus.

## Pensées demandées déjà présentes

`MyOrganHarvested`, `KnowColonistOrganHarvested`, `KnowGuestOrganHarvested` (lot 405) ; `ColonistLeftUnburied` (pensée de situation des cadavres) ; `ColonistLost` (souvenir des pertes de colons) ; `KnowGuestExecuted` aux stades euthanasie, exécution et prélèvement mortel ; `KnowColonistExecuted` aux stades euthanasie et prélèvement mortel ; `ReleasedHealthyPrisoner` et `RescuedMe` (lot 350).

## Ce qui reste différent

- **Culpabilité absente** (`Pawn_GuiltTracker`) : sans elle, ni `KnowPrisonerDiedInnocent` (−5 quand un prisonnier innocent meurt), ni le stade « exécution justifiée » (−2) de `KnowGuestExecuted` et `KnowColonistExecuted` ; une exécution compte toujours comme brutale. Core rend coupable, pour une journée, un humain qui blesse un membre de la colonie qui n’est pas en crise agressive, un pillard d’un assaut mis à terre et un prisonnier pendant sa fuite ; toute personne en crise agressive l’est aussi.
- **Vente de prisonniers et d’animaux absente** : pas de `KnowPrisonerSold`, `SoldMyLovedOne`, `SoldMyBondedAnimal` ni de son pendant d’humeur.
- **Bannissement depuis une caravane ou une capsule absent** : pas de `PrisonerBanishedToDie` ni de `BondedAnimalBanished` (seul le bannissement d’un colon libre sur la carte existe).
- **Réfugiés des sites de sauvetage sans parenté** avec les colons : pas de `RescuedRelative` ni de `FailedToRescueRelative`.
- Exécution d’un colon coupable (`ExecuteGuiltyColonist`) absente.
- Une personne sauvage libérée quitte la carte au lieu d’y rester comme dans Core.

## Vérification

- `node node_modules/typescript/bin/tsc --noEmit` : propre.
- `tests/prison-thoughts-610.test.ts` (3 tests) : évasion vers le bord, psychopathe épargné, deux évasions groupées (−4 × 1,75), libération d’un prisonnier étranger sans souvenir d’évasion, colon arrêté libéré par le vrai trajet du gardien, secours et opinion, expiration, aller-retour de sauvegarde, refus au schéma 609 et projection vers 609.
- `tests/rescue-sites-447.test.ts` complété : l’offre d’aide réelle donne « Secouru », « M’a recruté » et « M’a secouru ».

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
