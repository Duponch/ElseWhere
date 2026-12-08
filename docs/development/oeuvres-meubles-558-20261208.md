# Meubles d’art — schéma 558 (8 décembre 2026)

Manque relevé en reprenant l’import : dans RimWorld, un lit, une chaise de salle à manger ou une commode construit en qualité excellente ou meilleure devient une œuvre (titre, histoire et auteur). Elsewhere reprenait déjà ces inscriptions à l’import, mais n’en créait aucune en jeu. Référence : RimWorld Core 1.6.4871, définitions lues dans l’installation (`Buildings_Furniture.xml`, héritage résolu) et comportement relu dans `Frame.CompleteConstruction`, `CompQuality.SetQuality`, `CompArt` et `CompProperties_Art`.

## La règle de Core

- Portent `CompProperties_Art` avec `minQualityForArtistic` Excellent : `Bed`, `DoubleBed`, `RoyalBed`, `DiningChair`, `Dresser` (et les armes, hors de ce lot). Les tables, tabourets, fauteuils et sacs de couchage n’en portent pas.
- `Frame.CompleteConstruction` tire la qualité, et `CompQuality.SetQuality` initialise l’œuvre : si la qualité atteint le seuil (`CanShowArt`), `TaleManager` choisit une histoire et un titre est généré ; sinon le meuble reste sans œuvre. `JustCreatedBy` signe ensuite l’œuvre du nom du bâtisseur.
- Le sarcophage porte aussi le composant, mais avec `mustBeFullGrave` : son œuvre naît à l’inhumation et concerne le défunt. Il n’est pas traité ici.

## Dans Elsewhere

- `src/sim/furniture-art-558.ts` : à l’achèvement de la construction, un de ces cinq meubles de qualité excellente, chef-d’œuvre ou légendaire reçoit l’auteur, la date et une inscription tirée comme celle des sculptures (`createArtInscription408` : histoire de la colonie pondérée comme `TaleManager`, ou « Étude de formes »). L’inscription a son propre flux aléatoire : celui du monde n’est pas consommé, et la qualité est tirée exactement comme avant.
- L’onglet « Art » de la fiche (déjà présent pour les inscriptions importées) affiche titre, auteur et description.
- Validation : une signature d’auteur n’est admise sur un meuble que pour ces cinq meubles à partir de la qualité excellente, sur la carte comme dans un meuble emballé ; l’œuvre suit le meuble démonté et réinstallé.

## Migration

557 → 558 par le seul numéro : aucun meuble déjà construit ne reçoit d’œuvre ; une sauvegarde 557 portant une signature de meuble est refusée.

## Restent ouverts

Œuvres des armes de qualité excellente (même règle Core, piles d’armes), œuvre du sarcophage à l’inhumation, meubles générés hors de la colonie (contexte `Outsider` de Core) et stèles.

## Vérifications

- `tests/furniture-art-558.test.ts` (2 cas) : lits construits par un bâtisseur de niveau 20 jusqu’à obtenir un lit excellent ou meilleur, signé de son bâtisseur avec titre, les qualités inférieures restant sans œuvre ; rechargement exact ; sauvegarde 557 portant une signature refusée, migration 557 par le seul numéro ; les cinq meubles Core et pas les autres ; flux aléatoire du monde inchangé ; signature refusée sur une qualité inférieure.
- Voisins : 82 fichiers (œuvres, meubles, lits, constructions, migrations, sérialisation) et typage verts ; `migration-v101` dépasse son minuteur sous quatre processus et passe seul.
- Garde de performances (Yes) : ×1 −1,9 %, ×6 −5,9 %, verdict « ok », machine chargée (×6 sous la cible pour la référence aussi).
- Témoins (600 ticks) : seuls le numéro de schéma et l’empreinte de conversion changent. Temps par tick plus élevés (Yes 33,1 → 35,0 ms, Test 10,5 → 11,9 ms, GeneratedSave 52,1 → 66,1 ms) : mesure isolée sur la même machine chargée, le code ajouté ne s’exécutant qu’à l’achèvement d’une construction ; à recontrôler machine au calme.
