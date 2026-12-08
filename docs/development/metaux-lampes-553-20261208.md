# Métaux précieux et jade dans les constructions, anciennes lampes colorées — schéma 553 (8 décembre 2026)

Treize bâtiments à matière de RimWorld ne connaissaient dans Elsewhere que le bois, l’acier et les blocs de pierre. Ils acceptent maintenant les matières que leur donne Core 1.6.4871 (`stuffCategories`) :

| Bâtiment | Matières ajoutées | Coût Core (matière + fixe) | Travail | PV de base |
| --- | --- | --- | --- | --- |
| Mur | argent, or, plastacier, uranium, jade | 5 | 135 | 300 |
| Porte | idem | 25 | 850 | 160 |
| Porte automatique | idem | 25 + 40 acier + 2 composants | 1 100 | 160 |
| Clôture | idem | 1 | 70 | 40 |
| Portillon | idem | 25 | 500 | 20 |
| Colonne | argent, or, plastacier, uranium (le jade existait) | 20 | 750 | 160 |
| Repère d’enclos | argent, or, plastacier, uranium, jade | 30 | 600 | 100 |
| Piège à pointes | idem | 45 | 3 200 | 40 |
| Mini-tourelle | argent, or, plastacier, uranium | 30 + 70 acier + 3 composants | 1 800 | 100 |
| Mortier | idem | 50 + 6 composants + 1 canon renforcé | 2 000 | 180 |
| Établi d’art | idem | 75 + 50 acier | 2 500 | 180 |
| Laboratoire de drogues | idem | 50 + 75 acier + 6 composants | 3 500 | 120 |
| Boîte à œufs | idem | 20 | 2 000 | 50 |

Les règles suivent la matière comme dans RimWorld : travail × facteur de la matière (jade × 5, or × 0,9, plastacier × 2,2…), points de vie en flottant arrondis à 5 au-delà de 200 (mur en or 180, en plastacier 840, en jade 150), inflammabilité × facteur (argent et or 0,4, plastacier, uranium et jade 0), beauté avec le décalage de la matière (mur en or +20, en jade +10 ; un piège à pointes en or vaut 2 au lieu de −18), sol exigé (métaux moyen, jade lourd), dégâts tranchants du piège (argent 0,85, or 0,75, plastacier et uranium 1,1, jade 1). Les recettes, points de vie et valeurs des paires existantes ne changent pas. Le socle d’une mini-tourelle ou d’un mortier en métal précieux prend la teinte de sa matière ; l’acier garde son aspect.

L’import reprend ces bâtiments dans leur matière au lieu de les convertir en acier (notes « exact »). Les anciennes lampes `StandingLamp_Red`, `_Green` et `_Blue`, que RimWorld convertit lui-même en lampe ordinaire teintée (`BackCompatibilityConverter_Universal`), arrivent avec leur couleur (217, 80, 80), (80, 217, 80) ou (80, 80, 217). Les couleurs choisies dans RimWorld 1.6 (`glowColorOverride`) étaient déjà reprises : les 11 lampes colorées de « Yes » le sont toujours.

Migration 552 par le seul numéro ; une paire nouvelle est refusée avant 553.

Corrigés au passage :

- Le mortier valait un nombre négatif de matière dans la valeur des pièces (−20 au lieu de 50) et son canon renforcé (600) était oublié : sa valeur passe d’environ 256 à environ 895, comme dans RimWorld.
- Mini-tourelle et mortier en acier brûlaient avec l’inflammabilité 0,7 de leur définition sans le facteur 0,4 de l’acier : 0,28 maintenant.
- Le mortier n’avait pas de beauté : −20, comme dans RimWorld ; un piège à pointes en marbre vaut −17 (décalage du marbre) au lieu de −18.

Écart connu restant : les points de vie des portes et établis en pierre ne sont pas arrondis à 5 au-delà de 200 (porte en granit 272 au lieu de 270) ; corriger demanderait de borner les dégâts déjà subis des bâtiments existants.

Vérifications : typage ; `core-stuff-buildings-553` (matières admises, recettes anciennes et nouvelles, PV, feu, beauté, support, valeur, mur en or construit puis rechargé, import d’un mur en or, d’un mur en jade, d’une mini-tourelle en argent, d’un mortier en or et d’une lampe bleue ancienne, migration) ; tests voisins (matières, tourelles, mortier, pièges, portes, beauté, valeur, import) ; scène à l’écran (murs des six matières, porte, portillon, colonnes, pièges, tourelles, mortier, établis) ; garde de performances ; trois témoins.

Corrigé au schéma 554 : l’argent et l’or comptent dix unités par unité de matière, comme `CostListCalculator` de RimWorld (un mur en or coûte 50 or et non 5) ; voir [la note du schéma 554](couteau-sculptures-metal-554-20261208.md).
