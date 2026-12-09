# Œuvres des armes, sarcophage orné et pensée d’inhumation — schéma 561 (9 décembre 2026)

Lot issu de la consigne de Saf du 8 décembre (« un import de Yes parfait et jouable comme dans RimWorld »). Le rapport d’import de Yes, relu entrée par entrée, ne montrait plus que des adaptations de structure, sauf une perte silencieuse : les deux armes excellentes de Yes portent une œuvre (titre, récit), que l’import oubliait. En vérifiant la règle de Core, deux écarts voisins sont apparus : le sarcophage ne recevait jamais d’œuvre à l’inhumation, et la pensée « Inhumation dans un sarcophage » n’existait pas.

Référence : RimWorld Core 1.6.4871, code de :

- `CompArt` (`CanShowArt`, `InitializeArt`, `JustCreatedBy`, `PostExposeData`) et `CompQuality.SetQuality` ;
- `Building_Grave.Notify_HauledTo` et `Building_Sarcophagus.Notify_HauledTo` ;
- `Corpse.everBuriedInSarcophagus`, `TaleManager.GetRandomTaleReferenceForArtConcerning`.

Sources XML : `BaseWeapons.xml` (héritage résolu sur les définitions installées), `Buildings_Misc.xml` (sarcophage, `mustBeFullGrave`), `Thoughts_Memory_Misc.xml` (`KnowBuriedInSarcophagus`).

## Les armes d’art

**Règle de Core.** `CompProperties_Art` (minimum Excellent) est porté par `BaseGun`, `BaseMeleeWeapon_Sharp_Quality` et `BaseMeleeWeapon_Blunt_Quality`. Une arme fabriquée reçoit sa qualité, puis `InitializeArt` (un titre et un récit si la qualité le permet), puis `JustCreatedBy` la signe au nom de l’artisan. N’ont pas d’œuvre : les arcs, le gourdin, le pilum, les grenades, le lance-fumigènes, la corne et la défense. Les lance-roquettes ont le composant mais pas de qualité : ils n’en reçoivent jamais.

**Dans Elsewhere.**

- `src/sim/weapon-art-561.ts` : liste des armes d’art (15 armes à feu et sept familles de mêlée dans toutes leurs matières), règle de qualité, signature à la fabrication (`grantWeaponArt561`, appelée à la création de l’arme dans `cooking.ts`) et validation stricte de `WeaponState.art561`.
- L’inscription garde son propre flux aléatoire : l’état aléatoire du monde n’est pas consommé.
- La fiche d’une arme d’art a l’onglet « Art » des bâtiments (titre, auteur, description), partagé (`pushArtTab`).
- **Import** : `importWeaponArt561` lit `title`, `authorName` et `taleRef` sur la chose Core, pour toute arme placée (au sol, portée, en inventaire, chez une personne hors carte). Une arme fabriquée ailleurs garde son titre sans auteur. Sur Yes : la lance d’acier « Corneille sombre » au sol et le pistolet automatique « Le busard » d’une personne hors carte sont repris, deux sur deux.

**Non couvert.** Les armes générées pour les visiteurs, pillards et marchands ne reçoivent pas encore leur titre « extérieur » (`ArtGenerationContext.Outsider`) : elles restent sans œuvre.

## Le sarcophage

**Règle de Core.**

- Le sarcophage porte `CompArt` avec `mustBeFullGrave` : l’œuvre n’apparaît qu’une fois un corps déposé. `Building_Grave.Notify_HauledTo` signe alors le sarcophage au nom du porteur (s’il est humain) et lui donne un récit concernant le mort (`InitializeArt(Corpse.InnerPawn)`). L’œuvre reste ensuite, même vidé.
- `Building_Sarcophagus.Notify_HauledTo` : au premier corps jamais accepté (`everNonEmpty`), si le porteur est un colon et que le corps humain n’a jamais été inhumé dans un sarcophage (`everBuriedInSarcophagus`), chaque colon libre de la carte reçoit `KnowBuriedInSarcophagus` : +4, huit jours, cumul 4, ×0,5.

**Dans Elsewhere.**

- `src/sim/sarcophagus-561.ts` : `noteSarcophagusBurial561`, appelée à la fin de l’inhumation (`burial.ts`). Le récit est tiré parmi ceux qui concernent le mort (`createArtInscription408(…, concerning)`, `taleConcernsPawn561` reconnaît aussi les acteurs importés par leur identifiant Core) ; sans récit, l’œuvre reçoit un titre sans récit, comme Core.
- `GraveState.everFilled561` et `HumanCorpseState.sarcophagus561` reprennent les deux drapeaux de Core ; la validation exige le premier pour tout sarcophage occupé.
- La pensée `buried-in-sarcophagus` rejoint les souvenirs collectifs du schéma 350 (plafond de la liste +4).
- La signature d’un sarcophage est admise par la validation des œuvres, posé ou emballé.
- **Import** : `everNonEmpty`, `everBuriedInSarcophagus` et la pensée `KnowBuriedInSarcophagus` sont lus. Les sept sarcophages de Yes sont vides et n’ont jamais servi : rien à reprendre.

## Au passage

Dix libellés et descriptions de souvenirs de cannibalisme et de dépeçage affichaient « ? » à la place des lettres accentuées (`mood-pool-memories-350.ts`) : corrigés.

Deux tests voisins échouaient déjà sur le schéma 560 (vérifié sur une copie de HEAD) ; leurs oracles étaient périmés, le jeu suit Core :

- `room-experience` attendait qu’un colon couché se lève au tick suivant un changement d’horaire. Core (`Toils_LayDown`) ne réexamine la tâche de repos qu’à l’intervalle propre au colon, `IsHashIntervalTick(211)` → `CheckForJobOverride` : le test attend désormais ce réveil dans les 211 ticks, et une visite brève ne donne toujours aucun souvenir.
- `rws-import-items` attendait qu’un œuf dans l’inventaire d’un colon soit refusé. Depuis le schéma 560, tout œuf a sa masse Core (0,15 kg) et l’inventaire l’admet, comme dans RimWorld : le test vérifie maintenant l’œuf dans l’inventaire et le rattachement tardif à sa mère.

## Migration 560 → 561

Par le numéro, plus les deux drapeaux qu’une sauvegarde 560 implique déjà : un sarcophage qui contient un corps a déjà été rempli, et ce corps a été inhumé dans un sarcophage. Aucune œuvre ni pensée n’est accordée rétroactivement. Une sauvegarde 560 qui porterait l’un de ces champs est refusée.

## Contrôles

- `tests/weapon-sarcophagus-art-561.test.ts` : liste des armes d’art ; un forgeron niveau 20 forge des masses jusqu’à une excellente, signée et titrée, les autres sans œuvre, relecture et rejeu identiques ; une vraie inhumation dans un sarcophage (œuvre au nom du porteur, drapeaux, une pensée par colon libre, aucune pour le mort) ; migration 560.
- Yes importée au schéma 561 : validation sans erreur, relecture identique ; Yes rejouée du tick 66 000 au tick 110 000 (outil privé `tmp/import64/playyes.ts`, validation toutes les 300 ticks), 13 colons : un défaut trouvé, corrigé ci-dessous.
- Tests voisins (œuvres, sépultures, crémation, souvenirs, import, armes de mêlée, fonte) verts ; les migrations entières des Forges dépassent leur minuteur sous quatre processus et passent seules (cas connu).
- Garde de performances (`scripts/perf-guard.mjs`, référence du schéma 548) : ×1 −4,2 %, ×6 −1,2 %.

## Correctif suivant : fragments de laine des ouvrages de couture

Yes rejouée du tick 66 000 au tick 110 000 avait laissé, à partir du tick local 95 700, un état impossible à sauvegarder : « Invalid unfinished item. ». Rejoué depuis le point de reprise 90 000 : un tailleur commence une parka en laine de bison (80 unités) en deux trajets, 75 puis 5, posés sur la même case ; la pile d’attente de 80 devient un seul fragment incorporé de 80.

**Règle de Core.** `WoolBase` a une pile maximale de 100 (`Items_Resource_Stuff.xml`) ; `ResourceBase`, le tissu et les cuirs, 75. Une pile de 80 laines est légitime, et l’ouvrage la garde comme un seul ingrédient.

**Dans Elsewhere.** La validation des ouvrages de couture bornait chaque fragment à 75 quel que soit le textile, et l’import découpait de même les fragments de laine au-delà de 75. Les deux suivent maintenant la pile maximale du textile (`tailoringPartLimit` dans `unfinished.ts`, `convert-production.ts`). Aucun format ne change : seuls des états jusqu’ici refusés à tort sont admis. L’ouvrage de cache-poussière de Yes est désormais repris à l’identique.

Test : `tests/tailoring-wool-parts.test.ts` (vraie parka de laine de bison à l’établi, fragment de 80, sauvegarde relue à l’identique ; laine jusqu’à 100, tissu limité à 75). Au passage, l’oracle de `textile-apparel-308` attendait 234 PV pour une parka en cuir de loup : depuis le schéma 555, les PV Core sont arrondis à 5 au-delà de 200 (`roundToFiveOver`), soit 235.
