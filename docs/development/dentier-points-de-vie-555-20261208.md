# Dentier, points de vie arrondis à 5, murs détruits au premier coup et caravanes refusées — schéma 555 (8 décembre 2026)

Deux manques relevés aux lots précédents, et deux défauts trouvés en les corrigeant. Référence : RimWorld Core 1.6.4871, définitions lues dans l’installation (`Hediffs_BodyParts_Medieval.xml`, `Stats_Basics_Special.xml`).

## Le dentier

`InstallDenture` hérite de `SurgeryInstallBodyPartArtificialBase` : mâchoire seulement, travail 1 500, Médecine 3, et pour tout ingrédient les **deux médicaments** hérités de `SurgeryInstallImplantBase` (aucun objet « dentier » n’existe dans Core, contrairement à la jambe de bois qui demande une bûche). `Denture` rend 80 % de la partie (`partEfficiency` 0,8) et ne laisse rien au retrait (pas de `spawnThingOnRemoved`).

Elsewhere le range avec les pièces de bois du lot V210 : il ne se pose que sur une mâchoire manquante, sous une tête présente, et l’opération suit le chemin commun (lit, médecin, ramassage puis consommation des deux médicaments, réussite selon la chance de chirurgie). La fiche de l’opération affiche « 2 médicaments du même type autorisé ». Retirer un dentier (par une autre pose) ne rend pas de bois.

L’import lisait le nom `DenturesSimple`, absent de Core : un dentier de RimWorld était déclaré perdu. Il est maintenant repris sous le nom `Denture`, comme une pièce primitive (mêmes règles d’origine que les jambes et mains de bois).

## Points de vie au-delà de 200

La statistique `MaxHitPoints` de Core arrondit (`roundValue`, arrondi bancaire de Unity) et, au-delà de 200, au multiple de 5 le plus proche (`roundToFiveOver` 200). Elsewhere arrondissait à l’unité : 29 couples bâtiment / matière dépassaient 200 sans tomber sur un multiple de 5. Exemples : porte en granit 272 → 270, porte en calcaire 248 → 250, porte ornée en calcaire 388 → 390, lit en calcaire 217 → 215, grande table en granit 302 → 300, grande sculpture en calcaire 233 → 230. Le calcul suit Core en simple précision (base × facteur, divisé par 5, arrondi bancaire, × 5) ; les valeurs de 200 ou moins ne changent pas.

`src/sim/core-hit-points-555.ts` porte la règle ; elle sert au maximum générique des bâtiments à matière, aux portes ornées, aux canapés en textile et aux sculptures en pierre. Une sauvegarde plus ancienne garde ses anciens maxima pour la validation de son schéma d’origine.

## Corrigé en passant : murs, portes et sacs de sable détruits au premier coup

`barrierMaxHp` (dégâts des projectiles et de la mêlée sur murs, portes et sacs de sable) gardait sa propre table de facteurs de matière, restée sans le jade et les métaux du lot 553 ni la plupart des textiles des sacs de sable (lot 383). Le maximum valait alors `NaN` ; `damageBarrier` ne garde le bâtiment que si `dégâts < maximum`, comparaison toujours fausse avec `NaN`, si bien qu’un mur en jade ou en or, une porte en argent ou un sac de sable en laine était détruit par le premier coup reçu. Le maximum vient désormais de `structureMaxHp`, la même source que la fiche, la réparation et la validation. L’ancienne formule reste pour la seule validation des sauvegardes V67 à V86.

## Corrigé en passant : caravanes et visiteurs partis rendaient la sauvegarde invalide

Depuis le schéma 545 (bruit des pas qui réveille les dormeurs), chaque colon garde deux compteurs (`stepsUntilClamor545`, `lastSleepClamorCore545`) dès son premier pas. Quatre validations de personnes hors carte ont chacune leur propre liste de champs admis et ne les connaissaient pas : membres d’un groupe en voyage (vivants ou terminaux), visiteurs repartis, personnes perdues avec une carte abandonnée, chefs de faction. Former une caravane, ou simplement laisser repartir des visiteurs qui avaient marché sur la carte, rendait la partie impossible à sauvegarder (« Invalid away group person. », « Invalid frozen visitor departure. ») ; la campagne « Atterrissage » échouait ainsi au quatrième jour. Les quatre listes admettent les deux champs à partir du schéma 545 (`sleepClamorKeys545`) ; leurs valeurs sont contrôlées par `validSleepClamor545`, comme sur la carte.

## Migration

554 → 555 : seuls les maxima abaissés par l’arrondi peuvent poser problème. La migration parcourt toute la sauvegarde (carte, objets emballés, caravanes, départs, lignes de commerce, cartes abandonnées) et, pour tout enregistrement de bâtiment endommagé dont le maximum baisse et dont les dégâts atteignent le nouveau maximum, ramène les dégâts au nouveau maximum moins un : le bâtiment garde un point de vie. Rien d’autre ne change ; aucun dentier n’est accordé.

## Vérifications

- `tests/denture-hit-points-555.test.ts` (6 cas) : règles et texte du dentier, import `Denture` ; pose seulement sur une mâchoire manquante sous une tête, manger entre mâchoire manquante et saine ; opération complète au lit avec deux médicaments ramassés puis consommés, sans bois, à travers deux rechargements ; treize maxima arrondis à 5, anciens maxima au schéma 554, aucun maximum au-delà de 200 hors du multiple de 5 sur tout le catalogue à matière ; murs, portes et sacs de sable de toutes matières à maximum fini, mur en jade qui survit à 10 points de dégâts ; migration 554 bornant seulement les dégâts au-delà du nouveau maximum.
- Voisins : 447 fichiers de tests (3 419 cas) en une passe à quatre processus. Deux attentes ajustées au lot : la table des maxima des murs et portes de `barriers.test.ts` (douze matières ; le jade y valait `NaN` depuis le lot 553) et la liste des pièces artificielles de `prosthetics-clinical-v449` (le dentier). Deux attentes périmées corrigées : `stone-buildings` (le repos d’un lit dépend de sa qualité depuis le schéma 526) et `wall-torch-413` (la projection vers un schéma antérieur à 545 retire les compteurs de bruit de pas, `withoutSleepClamor545`). Les autres rouges étaient déjà rouges avant le lot (rejoués sur `b1e896bc9`) ou sont des dépassements de minuteur sous charge : comptes de sommets des armes et armures portées, campagnes `habitat-apparel` et `prison-colony`, tutoriel (corrigés au lot 558), `assist-colony-482` et `elephant-tusk-412` (projection historique qui garde les compteurs de bruit de pas), `geographic-resettlement-v257`, `prisoner-review`.
- Garde de performance (`node scripts/perf-guard.mjs`, machine au calme) : ×1 42,70 → 42,73 ms par macro-tick (+0,1 %), ×6 23,52 → 23,66 ms (+0,6 %), verdict « ok ». La migration parcourt une sauvegarde de 14,5 Mo en ≈ 27 ms, une seule fois au chargement.
- Témoins d’import (Yes, Test, GeneratedSave, 600 ticks chacun) : seuls le numéro de schéma et l’empreinte de conversion changent, sauf dans Yes une tâche de réparation de moins (20 → 19). Le lit en calcaire de Yes est en pleine santé à 215 points dans RimWorld ; l’ancien maximum de 217 le faisait importer abîmé de 2 points, avec une fausse réparation.
