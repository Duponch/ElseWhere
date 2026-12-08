# Couteau des cinq métaux, sculptures en métal et prix de l’argent et de l’or — schéma 554 (8 décembre 2026)

Trois écarts avec RimWorld Core 1.6.4871, relevés en cherchant les armes et vêtements manquants.

## Le couteau se fabrique dans tous les métaux

`MeleeWeapon_Knife` prend n’importe quelle matière métallique (`stuffCategories` Metallic, 30 unités, travail 1 800). Elsewhere ne connaissait que le couteau en plastacier. La recette (identifiant `make-plasteel-knife` conservé, libellé « Fabriquer un couteau ») accepte maintenant l’acier, le plastacier, l’uranium, l’argent et l’or, et produit le couteau de la matière (`steel-knife`, `uranium-knife`…, objets déjà présents depuis le schéma 502) :

- 30 unités, 300 en argent ou en or ; travail 180 × facteur de la matière (plastacier 2,2, uranium 1,9, or 0,9) ;
- filtre de départ comme `BaseMeleeWeapon_Sharp` : acier, plastacier et uranium cochés, argent et or décochés ;
- poste d’artisanat et forges, comme avant (la liste `recipeUsers` du couteau s’ajoute à celle des armes de mêlée).

Les demandes commerciales de couteaux acceptent les cinq couteaux et se savent réalisables avec n’importe quel métal.

## Les sculptures acceptent l’argent, l’or, le plastacier et l’uranium

Les trois sculptures (`SculptureBase` : Metallic, Woody, Stony) refusaient les métaux autres que l’acier, et l’import transformait une sculpture en or en sculpture en acier. Avec les facteurs Core de la matière :

| Matière | Travail | Beauté | Points de vie |
| --- | --- | --- | --- |
| Argent | × 1 | × 2 + 6 | × 0,7 |
| Or | × 0,9 | × 4 + 20 | × 0,6 |
| Plastacier | × 2,2 | × 1 | × 2,8 |
| Uranium | × 1,9 | × 0,5 | × 2,5 |

Une petite sculpture en or ordinaire vaut 220 de beauté (contre 50 en acier), une grande sculpture en plastacier a 420 points de vie (arrondis à 5 au-delà de 200). Le filtre de départ d’une nouvelle facture de sculpture est celui de Core : or, argent, plastacier, jade et uranium décochés. Une facture créée avant le schéma 554 garde son jade coché.

## L’argent et l’or comptent dix unités par unité de matière

Dans RimWorld, l’argent et l’or sont des matières « petit volume » (`smallVolume`, `VolumePerUnit` 0,1) : `CostListCalculator` demande `RoundToInt(CostStuffCount / VolumePerUnit)` unités, et `StatWorker_MarketValue` estime la même quantité. Un mur en or coûte donc 50 or, un lit d’hôpital en argent 400 argent et 80 acier, une petite sculpture en or 500 or. Elsewhere appliquait déjà la règle aux armes, armures et à la fonte, pas aux bâtiments ni aux meubles : tout bâtiment en argent ou en or (meubles des lots 474 et 483, lit royal, porte ornée, tourelles, les treize bâtiments du lot 553, urnes anciennes) coûtait dix fois trop peu et valait dix fois trop peu dans la richesse des pièces. La table des recettes est corrigée en une seule passe ; la part fixe d’une recette dans le même métal (l’or du lit royal et de la porte ornée) n’est pas multipliée.

Le travail de sculpture suit la même règle : 500, 1 000 ou 4 000 unités d’or réunies en un seul ouvrage, en piles de 500 au plus ; l’annulation rend la part Core de chaque pile.

## Import

- Un ouvrage de sculpture inachevé en métal garde son métal (il était perdu, l’or devenant de l’acier ne correspondait plus à ses ingrédients) ; une sculpture finie en métal garde aussi son métal.
- Un ouvrage de forge ou de sculpture qui garde exactement son métal n’est plus signalé « Matériau de substitution » (l’uranium l’était à tort).
- Les chantiers en argent ou en or d’une sauvegarde RimWorld demandent la quantité Core.

## Migration et limites

Migration 553 par le seul numéro. Avant 554, une facture de couteau ne peut nommer que le plastacier et une facture de sculpture aucun des quatre métaux ; après migration, ces filtres restent absents (donc refusés) tant que le joueur ne les coche pas.

Limite connue : un bâtiment en argent ou en or construit dans Elsewhere avant le schéma 554 (lots 474 à 553, quelques jours) a payé le prix ancien ; il est désormais estimé et rend au démontage la part du prix Core. Aucune trace de ce prix payé n’existe dans la sauvegarde pour faire autrement ; ces constructions natives sont rares et les bâtiments importés de RimWorld, eux, avaient payé le prix Core.

## Corrigés en passant

- **Argent livré à un chantier.** La validation des sauvegardes n’acceptait de l’argent porté vers un chantier ou déposé dans un chantier que pour les dalles stériles (12 au plus). Depuis le schéma 474, un meuble, une porte, une tourelle ou des dalles d’argent en construction rendaient donc la partie invalide dès la première livraison d’argent. La règle propre aux dalles stériles reste ; les autres chantiers sont bornés par leur recette, comme toute autre matière (contrôle commun « Unrequested or excess construction material »).
- **Points de vie des sculptures en métal.** Le maximum lu par la fiche, les dégâts et la réparation (`structureMaxHp`) passe par le calcul des sculptures pour l’argent, l’or, le plastacier et l’uranium : 54 pour une petite sculpture en or, et non 90.
- Tests périmés depuis des lots précédents : les portes en jade et en métal (lot 553), l’emprise 2 × 2 et le catalogue du lit royal (lot 552), et les deux anciennes adaptations des prérequis de recherche (lit d’hôpital et repas de survie, conformes à Core depuis le schéma 530).

## Vérifications

- `tests/metal-crafts-554.test.ts` (6 cas) : couteaux des cinq métaux, sculptures en métal (beauté, travail, points de vie lus aussi par `structureMaxHp`), coûts × 10 d’une quinzaine de bâtiments, 500 or réunis en un ouvrage puis annulés, couteau en acier fabriqué au poste d’artisanat, migration 553 et refus d’un filtre acier avant 554.
- Voisins : 289 fichiers rejoués ; les attentes périmées par le prix Core de l’argent et de l’or, le couteau des cinq métaux et les sculptures en métal sont mises à jour, ainsi que trois tests périmés depuis les lots 552 et 553 et l’oracle des prérequis de recherche. Restent rouges, et l’étaient déjà sur `49a802332` avant les lots 549 à 554 : les comptes de sommets connus (masse, épée, lance, armures de forge), `cryptosleep-caravan-v447`, `cryptosleep-mapremoved-v447`, `native-bed-television-447`, `quest-demo-v183`, `stone-buildings` (repos du lit en pierre) et `wall-torch-413`.
- Écran : petites, grandes et monumentales sculptures dans les six matières, chacune à sa couleur ; fiche d’une petite sculpture en or à 54 / 54 points de vie.
- Garde de performances : ×1 −0,3 %, ×6 +0,3 %, verdict « ok ».
- Trois témoins (600 ticks) : aucune erreur, mêmes recensements qu’au lot 553 ; dans GeneratedSave, une famille de production passe de « adaptée » à « exacte » (211 → 212), l’ouvrage de forge en uranium n’étant plus signalé « matériau de substitution ».
