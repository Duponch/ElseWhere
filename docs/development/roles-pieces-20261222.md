# Rôles des pièces comme Core

Lot du 22 décembre 2026 (session principale), sans changement de format. Référence : RimWorld 1.6.4871, `RoomRoles.xml`, `RoomRoleWorker_*`, `Room.UpdateRoomStatsAndRole`, `Room.Owners`, `Room.GetRoomRoleLabel`, `StatPart_WorkTableRoomRole`.

## Ce qui change en jeu

- **Quinze rôles au lieu de huit.** S'ajoutent l'hôpital, la cellule, le dortoir de prison, la réserve (étagères, trémie), le tombeau (sarcophage), l'étable (couchages d'animaux) et la simple pièce.
- **Noms des pièces.** « Chambre de Léa », « Chambre d'Anna et de Marc », « Cellule de… » : la fiche de pièce, l'inspection et l'info de case nomment les propriétaires.
- **Chambre d'un couple.** Deux lits simples occupés par un couple restent une chambre ; un lit libre ou un inconnu en fait un dortoir. Le souvenir de sommeil suit ce rôle.
- **Hôpital.** Une pièce dont tous les lits sont médicaux est un hôpital. Un seul lit ordinaire, libre ou attribué, en fait un dortoir (100 100 contre 100 000), et la pensée de patient disparaît ; elle restait à tort.
- **Avide, ascète, jaloux.** La pièce d'un colon est celle dont il est propriétaire : un emplacement de couchage compte, un dortoir où il a le seul lit attribué aussi.
- **Œuvres.** Un colon ne contemple pas les sculptures d'un hôpital ni de la chambre d'un autre.

## Écarts corrigés en chemin

- Une table de boucher ou un emplacement de boucherie compte pour une cuisine (28) : ils préparent les croquettes, qu'une personne peut manger.
- L'écran plat, l'écran géant et le télescope comptent pour une salle de loisirs (7) ; seul le téléviseur à tube comptait.
- À égalité, le premier rôle dans l'ordre de Core l'emporte (cinq tables contre un établi de recherche : salle à manger).

## Fichiers

`room-role.ts` (nouveau : notes, lits, propriétaires, noms) ; `work-environment.ts`, `room-quality.ts` (rôle et lits de la pièce), `room-experience.ts`, `mood-pool-350.ts`, `thoughts-634.ts`, `trait-thoughts-361.ts`, `view-art-366.ts` ; affichage : `native-environment-stats.ts`, `native-special-inspection.ts`, `map-cell-details.ts`, `room-inspection.ts`.

Coût : le rôle n'est calculé qu'à sa première lecture ; les notes des meubles restent en mémoire tant que la liste des bâtiments ne change pas, et l'usage ou les propriétaires des lits sont relus à chaque décision.

## Limites

- Les parents d'un enfant (`IsBedroom`, extension Biotech) ne sont pas traités : Elsewhere n'a pas d'enfants.
- Un lit dont le propriétaire est en caravane compte comme libre : la colonie lui retire son lit au départ.
- La fiche de statistiques parmi les commandes d'un meuble sélectionné (`Gizmo_RoomStats`) reste à faire ; l'estimation du rôle futur pendant la pose d'un établi (`GetRoomRoleIfBuildingPlaced`) aussi.
- Pas encore vu à l'écran.

## Tests

`tests/room-roles.test.ts` (27 cas) ; attentes mises à jour dans `thoughts-634`, `native-environment-stats`, `cremation-presentation-v314`, `darkness-room-fidelity-301` et `food-workstations`.
