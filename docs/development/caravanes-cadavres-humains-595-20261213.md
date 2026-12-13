# Schéma 595 — cadavres humains dans les caravanes, comme Core (13 décembre 2026)

Suite du reste laissé par les [notes 587](caravanes-objets-587-20261212.md) et [590](caravanes-masse-cadavres-590-20261213.md) : Elsewhere refusait encore les cadavres humains dans les caravanes, et un membre mort en route devenait un dossier de perte figé, sans corps.

## Ce que fait Core (1.6.4871)

- **Chargement.**
  - `CaravanFormingUtility.AllReachableColonyItems` propose tout objet de catégorie `Item`, dans la zone domestique ou un stockage, non réservé, transportable, dont la définition a `canLoadIntoCaravan`. Les cadavres humains en font partie : `ThingDefGenerator_Corpses` les rend toujours transportables (`alwaysHaulable`), et aucun XML ne met `canLoadIntoCaravan` à faux.
  - Le cadavre entre dans l’inventaire d’un porteur avec la personne qu’il contient (`Corpse.InnerPawn`), ses vêtements sur le corps et ce qu’elle portait encore.
- **Masse** (`StatPart_BodySize`, `StatPart_NaturalNotMissingBodyPartsCoverage`, `StatPart_GearAndInventoryMass`, via `PawnOrCorpseStatUtility`).
  - Un cadavre pèse 60 kg (`BasePawn`) × la taille du corps × la couverture des parties naturelles encore présentes, plus la masse de l’équipement, des vêtements et de l’inventaire de la personne (`MassUtility.GearAndInventoryMass`).
- **Mort d’un membre en route** (`Pawn.Kill`, `Caravan.Notify_MemberDied`, `Pawn.Strip`, `CaravanInventoryUtility`).
  - S’il reste un autre propriétaire de la caravane (`IsOwner`), le mort est dépouillé : son inventaire, ses vêtements et son équipement vont dans l’inventaire d’autres membres (`MoveAllInventoryToSomeoneElse`, `MoveAllApparelToSomeonesInventory`, `MoveAllEquipmentToSomeonesInventory`), puis il quitte la caravane.
  - Son cadavre, nu, est ajouté à la caravane (`caravan.AddPawnOrItem(corpse)`, `GiveThing`) : il va à un membre tiré au hasard parmi ceux qui peuvent porter et ne sont pas surchargés, sinon parmi ceux qui peuvent porter, sinon parmi tous (`FindPawnToMoveInventoryTo`).
  - Une accumulation toxique ou la scarie peuvent faire pourrir le cadavre d’emblée (`CompRottable.RotImmediately`), comme sur la carte.
  - Si le mort était le dernier propriétaire, la caravane est détruite et aucun cadavre n’est créé : ses biens sont abandonnés sur la case (`Notify_AbandonedAtTile`).
- **En route.**
  - Le cadavre pourrit à la température de la case (`CompRottable`, 2,5 jours frais, desséché à 5 jours), sans disparaître.
  - Un humain affamé (`Starving`) peut en manger (`CanEatForNutritionNow`, préférence `DesperateOnly`) : pensées « A mangé un cadavre » et « A mangé de la chair humaine crue » (ou sa variante de cannibale) (`FoodUtility.ThoughtsFromIngesting`). Une bête dont le régime admet les cadavres en mange quand elle a faim : les bêtes n’ont pas de politique alimentaire (`Pawn_FoodRestrictionTracker.Configurable` faux).
  - Chaque repas retire une partie extérieure ; le torse finit le cadavre, et sa destruction détruit l’équipement, les vêtements et l’inventaire de la personne (`Corpse.PostCorpseDestroy`).
- **Commerce.** Un cadavre n’est ni vendable ni donnable (`tradeability = None`).
- **Arrivée.** À l’entrée sur une carte, les membres déchargent leur inventaire (`UnloadEverything`) : le cadavre est posé ou rangé comme tout objet, puis s’enterre ou s’incinère normalement.

## Ce qui change pour le joueur, à partir de 595

- **Former une caravane avec un mort.** La fenêtre de formation propose les cadavres humains de la zone domestique ou d’un stockage, comme les cadavres d’animaux depuis 587, sauf une dépouille déjà réservée pour une inhumation, déjà emportée ou qui porte encore un chargement.
  - Sa masse est celle de Core : 60 kg × la taille du corps × la couverture des parties naturelles restantes (un cœur détruit, une jambe amputée ou mangée comptent en moins), plus ce que la personne porte encore (vêtements, arme, inventaire), plus 0,9 × la masse de chaque prothèse qui se récupère (pas le dentier ni un implant qui ne remplace rien).
  - Un humain porte 35 kg : un corps de 59 kg demande deux porteurs ou une bête de bât. Comme dans Core, une caravane trop chargée est refusée.
- **Chargement et départ.** Un porteur ramasse le corps comme tout autre bien. Au départ, la personne morte et ses affaires quittent la carte avec la caravane : rien ne reste au sol.
- **En route.**
  - Le corps pourrit à la température de la case, sans disparaître. L’accumulation toxique ou la scarie le font pourrir d’emblée, comme sur la carte.
  - Les souvenirs et les horloges du mort restent figés pendant le voyage, comme ceux d’un corps dans Core, puis se remettent à l’heure de la carte d’arrivée.
  - Un corps n’a plus de zone autorisée : celle de la carte quittée est oubliée au départ, et toute mémoire de zone par carte à l’arrivée.
- **Mort d’un membre en route.**
  - S’il reste un autre propriétaire, le mort est dépouillé. Ses vêtements, son arme et son inventaire passent dans l’inventaire des autres, comme avant.
  - Nouveau : son corps nu reste dans la caravane, chez un porteur tiré au hasard selon les trois réserves de Core (peut porter et n’est pas surchargé, sinon peut porter, sinon tout le monde). Le journal dit « X est décédé pendant le voyage ; la caravane emporte son corps. »
  - Jusqu’ici, le mort devenait un dossier de perte figé, sans corps.
  - Si le dernier propriétaire meurt, aucun corps n’est créé, comme dans Core. Les corps déjà portés restent avec les biens du dernier mort.
- **Arrivée.** À l’entrée sur une carte, quelle qu’elle soit, le mort réapparaît comme un corps dans l’inventaire de son porteur, puis il est déchargé. Ces cartes sont : retour à la maison, visite, second site, champ de bataille d’une rencontre, cible du monde, nouveau camp. Il s’enterre ou s’incinère ensuite normalement.
- **Séparation d’une caravane.** Le corps suit la moitié qui le prend, avec la personne et ses affaires.

## Adaptations déclarées

- **Dernier propriétaire mort.** Core abandonne les biens sur la case (`Notify_AbandonedAtTile`). Elsewhere les garde dans le dossier de perte du mort depuis le schéma 256, et les corps portés en font partie. Un corps porté par une bête ou un invité rejoint les biens du premier mort, pour qu’aucune personne portée ne soit confiée à un dossier de pion du monde.
- **Taille du corps.** C’est la même règle que la boucherie humaine et les repas de cadavres de 570 : 0,8 pour l’échelle de santé réduite, sinon 1.
- **Où vit la personne.** Hors carte, la personne morte et ses affaires sont rangées dans le cadavre (`carried595`), comme `Corpse.InnerPawn`. Sur une carte, elles restent dans la liste des personnes et des tas, comme pour tout cadavre humain.

## Ce qui reste différent de Core

- **Repas désespérés en route.** Corrigé au [schéma 605](caravanes-cadavres-humains-repas-20261213.md) : un membre affamé ou une bête qui mange les cadavres mange le corps une partie à la fois, avec les pensées de Core ; le torse mangé détruit le corps et ses affaires, et le mort reste un dossier de perte de la caravane. Le même lot corrige la validation d’un corps porté entamé après la mort.
- **Valeur marchande des cadavres.** Elsewhere ne donne de valeur marchande à aucun cadavre. Core donne 0,6 × les produits de boucherie de la race, et rien quand le cadavre n’est plus frais. Corrigé le même jour par le lot de la [valeur des cadavres](valeur-cadavres-20261213.md).
  - Conséquence : une caravane qui porte un cadavre, d’animal depuis 587 ou humain depuis 595, ne reçoit jamais d’exigence de rançon, car la capture de la demande refuse un bien sans prix.
  - Ses cadavres ne comptent pas non plus dans la richesse qui fixe les points de menace (lot 592).
  - C’est un écart antérieur, signalé ici parce que le lot l’étend aux corps humains.
- **Reformer une caravane depuis un camp** (`group-reform-260`) ne propose pas encore les cadavres humains de la carte : la transaction scellée de la reformation ne sait pas encore attacher le mort à sa pile ni lire sa masse avec la carte (détail dans la [note 605](caravanes-cadavres-humains-repas-20261213.md)).
- **Une bête de bât morte en route** reste un dossier de perte animale, sans cadavre dans la caravane.
- **Panneau des colons indisponibles.** Il ne lit aucun bien, par contrat (`everyHumanPawnOwner`). Un colon mort porté par une caravane n’y figure donc pas parmi les morts, alors qu’un mort resté en dossier de perte y figure.

## Sauvegarde

- **Nouveau champ.** `MaterialPile.humanCorpse.carried595 = {pawn, items}` est présent seulement sur un cadavre humain parmi les biens d’une caravane ou d’un dossier de perte, et toujours dans un inventaire.
  - `pawn` est une personne morte détachée. Elle est validée à son heure de mort, comme un dossier de perte : son corps renvoie à ce tas.
  - `items` contient ses vêtements, son arme et son inventaire, validés comme les biens d’une caravane. Un cadavre humain n’y est jamais imbriqué.
  - La pourriture est validée contre `body.observedAt`.
  - Sur une carte, un cadavre humain ne porte jamais ce champ.
- **Pendant la formation**, un cadavre humain peut être dans l’inventaire d’un porteur vivant de la carte (à partir de 595 seulement).
- **Effet d’inventaire.** Le corps ajouté en route est compté dans les effets d’inventaire de la réorganisation (`'human-corpse'`, positif). La balance de la caravane reste donc exacte.
- **Recensement.** La personne portée est recensée parmi les personnes (`group-loss`, figée à sa mort), et ses identifiants dans l’espace de noms de la caravane.
- **Migration 594 → 595.** Elle ne change que le numéro : aucune sauvegarde antérieure ne peut porter un corps humain en caravane. Sous 595, le champ, le corps en inventaire et l’effet sont refusés.
- **`tests/scenarios/old-schema.ts`.** Aucun retrait n’y est ajouté : on ne peut pas retirer neutrement une personne portée. Une sauvegarde 595 qui en contient une est refusée si on la renumérote.

## Code touché

- **Nouveaux fichiers.** `schema-595.ts` contient la garde. `caravan-human-corpse-mass-595.ts` calcule la masse et trouve la personne derrière le cadavre. `caravan-human-corpses-595.ts` gère les raisons de refus, l’emport au départ, la remise à l’arrivée, le corps d’un membre mort et les corps du dernier mort.
- **Masse.** Le calcul reçoit désormais la carte (`groupCaravanPileMass256`). Ses appels ont été mis à jour : formation, chargement, bêtes de bât, couchages, capture du groupe, garde des inventaires (`trade-save.ts`).
- **Départ et arrivées.**
  - Départ : `group-driver.ts`.
  - Arrivées : retour à la maison, `world-map-authority.ts`, `secondary-site.ts`, `caravan-battlefield-entry-261.ts` et `world-target-entry-263.ts`.
- **Mort en route.** La personne devient un cadavre dans `advanceGroupPersonalFrontier`. Le contexte de perte n’est plus créé quand il n’y a aucun dossier de perte.
- **Sauvegarde et validation.**
  - `group-save.ts` valide le corps porté.
  - `burial-save.ts` admet un cadavre dans l’inventaire d’un porteur de la carte.
  - `group-animal-food-256.ts` admet l’effet d’inventaire positif.
  - `human-owners.ts` recense la personne portée, `group-namespace-save.ts` ses identifiants.
  - `world-map-projection-save.ts` compte la personne portée parmi les gens de sa caravane dans les vues projetées de l’affichage. Sans cela, l’affichage se resynchronisait à chaque image.
- **Pourriture et climat en route** : `group-animal-runtime-256.ts`.
- **Rendu** : `PawnLayer.ts` cache le corps d’un cadavre en inventaire.
- **Reformation au camp** : `group-reform-260.ts` exclut les cadavres humains.

## Tests

- **`tests/caravan-human-corpses-595.test.ts`** compte six tests. Ils jouent les vraies commandes et le vrai moteur sur une préparation déclarée : un camp de 48², un mort au cœur détruit, vêtu d’une chemise.
  - **Proposition et masse.** Le corps est proposé avec sa masse en 595, et refusé en 594.
  - **Voyage complet.** Une zone autorisée est oubliée. La personne et la chemise sortent de la carte. Le corps pourrit en route, la caravane rentre, puis la personne et la chemise réapparaissent et le corps est déchargé.
  - **Mort en route.** Le corps nu est porté par un survivant, les affaires passent aux autres, sans dossier de perte.
  - **Les deux derniers propriétaires meurent.** Le corps porté reste dans leurs dossiers de perte.
  - **Séparation de la caravane.**
  - **Refus par le contrat strict 594** (`validateCampaignSchema594`).
  - Chaque test valide le monde régulièrement et vérifie l’aller-retour exact de la sauvegarde.
- **Passe ciblée** en tranches de 50 fichiers au plus, `--maxWorkers=2`, sur 183 fichiers : caravanes, groupes, cadavres, inhumation, sauvegardes, et tout fichier qui parle de cadavre humain ou de mort en route. Trois échecs sont diagnostiqués.
  - **`colonist-availability-v337` et `group-provisions-v391`.** Leurs oracles étaient périmés : ils attendaient un dossier de perte pour un mort en route alors qu’un autre propriétaire restait. Ils suivent désormais Core : le corps est porté. Les autres assertions restent : les survivants toujours en voyage, les vivres transférés, le dossier figé (devenu la personne portée, sans affaires).
  - **`corpse-ground-presentation-v132`.** Cet échec existait avant ce lot et ne le concerne pas. Depuis `826427e2a`, `SceneRenderCore.refreshGroundOverlays` lit `constructionGhosts`, que le faux moteur de rendu du test ne construit pas.
- **Garde du recensement.** Une première version faisait visiter les personnes portées par `everyHumanPawnOwner`. `allowed-area-persistence-v312` l’a refusée : cette garde ne doit lire aucun bien. Elle a été retirée.
- **Autres contrôles.**
  - `tests/migration-final-validation.test.ts`, seul : 9 tests sur 9.
  - Le typage passe, ainsi que `python scripts/check-docs.py`.
- **Garde de performance.** Elle n’a pas été lancée : un agent rejouait Yes sur la machine. Le code ajouté n’agit que sur les tas de cadavres humains, et seulement à partir de 595.

## Publication

Publié le 13 décembre 2026 avec les lots 590 à 597 : commit `19a6c2659`, déploiement Cloudflare `5152b167`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur le commit `99f94b132` (lot 596) : ×1 −5,3 %, ×6 +4,5 %, verdict « ok » aux deux vitesses avec quatre paires.
