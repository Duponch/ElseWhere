# Page des règles : rattrapage des lots 450 à 595 (13 décembre 2026, sans schéma)

Demande de Saf du 13 décembre : remettre la page des règles (`rules.html`, code dans `src/rules/`) d’accord avec le jeu. Son texte datait du 2 décembre (commit `b812ec97f`, schéma 449) ; le jeu est au schéma 595 dans `HEAD`. Chaque nouvelle valeur passe par `code()` ou `pinned()` avec sa source ; aucune règle de jeu n’a changé.

## Lots couverts

- **Imports 36 à 63 (schémas 431 à 548)**, corrections de fidélité trouvées sur la sauvegarde Yes. La plupart sont plus fines que la page (ordre des tirages, sauvegarde, import). Ceux qui changent une règle déjà décrite sont repris :
  - 467 : pas des besoins ;
  - 477, 544 et 586 : évitement des tourelles ;
  - 530 : prérequis de recherche ;
  - 531 et 532 : dégâts de minage ;
  - 538 et 543 : révoltes de prison en groupe ;
  - 541 : dormeur éveillé ;
  - 548 : perception de la beauté.
- **Lots 549 à 595**, classés un par un :
  - repris sur la page :
    - 556 : stérilisation ;
    - 557 : sol rocheux dégrossi ;
    - 562 et 564 : coupe automatique ;
    - 568 et 570 : cadavres mangés ;
    - 570 à 572 et 574 : équipement, compositions, implants et drogues des pillards ;
    - 577 à 579 : objets lâchés, zone domestique, cadavres interdits ;
    - 581 et 582 : saccage ;
    - 583 et 592 : « a tué mon… » ;
    - 584, 585 et 587 à 590 et 595 : caravanes ;
    - 588 et 591 : captifs ;
    - 591 et 594 : âges par type ;
    - 592 : points de menace des caravanes ;
    - 593 : apprivoisement qui baisse ;
    - 565 : lancement et raids du réacteur ;
  - tables déjà tirées du code, rien à écrire : 551 (recettes), 553 et 554 (matériaux et armes), 555 (points de vie du corps).

## Lots laissés de côté

- **Domaines encore non décrits sur la page** :
  - 550 (coiffures) ;
  - 552, 558 et 561 (meubles et œuvres) ;
  - 559 (cœur d’IA en récompense de quête) ;
  - 560 (politiques de lecture) ;
  - 573 (dépôt des ingrédients) ;
  - 575 et 576 (équipement des visiteurs et des réfugiés).

  Ils relèvent des domaines « Production », « Visiteurs, quêtes et lettres », « Vêtements » et « Vie sociale », listés comme absents.
- **Corrections propres à la partie Yes, sans règle nouvelle pour le joueur** : 563 (repos des animaux, noté dans les manques du domaine Animaux), 566 à 569 et 580.
- **Ni rendu, ni performances, ni publication.** Cela comprend la cinématique, les sons, les grillons et les retours de Saf du 12 décembre.
- **596** (un blessé qui se relève dans son lit y reste) n’est pas dans `HEAD` à l’écriture de cette note : à ajouter à la règle `besoins.repos` une fois le lot commité.

## Règles par domaine

### Colonie (`src/rules/domains/colony.ts`)

- **Corrigée `construction.minage`.** Elle donnait une seule valeur de dégâts. Le jeu en a deux : 80 sur la roche brute et les gisements, 40 sur les éboulis et les murs lissés (531). La règle décrit aussi le sol dégrossi laissé par la roche minée (557), avec son coût de passage.
- **Ajoutée `construction.zone-domestique`** (578), avec la bordure de 4 cases et le carré de 9 cases autour d’une case de zone.
- **Ajoutée `plantes.coupe-automatique`** (562, 564).
- **Complétée `animaux.apprivoisement`.** Elle donne maintenant :
  - la compétence requise ;
  - la perte d’un degré par période, de 12 jours à 6 jours selon la sauvagerie ;
  - les espèces exemptées ;
  - l’arrêt de la perte en caravane.

  Le tableau des espèces gagne deux colonnes : compétence Animaux requise et période de perte (593).
- **Ajoutée `animaux.sterilisation`** (556).
- **Ajoutée `nourriture.cadavres`** (568, 570) : malnutrition au-delà de 0,4, repas jusqu’à 90, souvenir −12.
- **Ajoutée `nourriture.interdits`** : qui ignore la nourriture interdite (579, 591, 594).

### Dangers (`src/rules/domains/danger.ts`)

- **Ajoutée `combat.saccage`** (581, 582) : 35 cases dans un carré de 11 cases, 75 bâtiments, chance de 0,008 pour un bâtiment inerte, 0,7 de démolition, 0,35 d’incendie, expiration de 450 à 500 ticks.
- **Ajoutée `combat.tourelles`** (477, 544, 586) : poids de 45, portée plus 4, plafond de 255, coût de chemin de 8 fois la valeur.
- **Ajoutée `combat.lacher`** (577, 579).
- **Corrigé dans `sante.capacites`** : le libellé « Seuil d’une Mauviette » devient « Douillet », le nom du trait dans le jeu.

### Personnes (`src/rules/domains/people.ts`)

- **Complétée `besoins.nourriture`** : pas des besoins de 150 ticks (467).
- **Complétée `besoins.repos`** : dormeur éveillé jusqu’à l’examen de 211 ticks (541).
- **Complétée `besoins.beaute`** : qui la fait évoluer, valeur visée de 50 sans la vue (548).
- **Ajoutée `humeur.meurtre`** (583, 592), avec le tableau des treize souvenirs, le seuil d’ami de 20, la force minimale de 0,15 et les limites de 10, 300 et ×0,75.
- **Ajoutée `competences.ages`** (591, 594), avec les bornes d’âge et les chances de cryptosommeil des types du jeu de base. L’échantillonneur adulte de 18 à 99 ans est déclaré comme adaptation.

### Monde (`src/rules/domains/world.ts`)

- **Corrigée `recherche.projets`.** La fiche disait « trois prérequis adaptés ». Depuis 530, les prérequis sont ceux du jeu de base ; seules les parties plus anciennes gardent les adaptations. Le tableau gagne la colonne des prérequis cachés.
- **Corrigée `commerce.caravanes`.** Elle décrit maintenant :
  - la masse mise en commun ;
  - le refus au seul total ;
  - le porteur le moins chargé ;
  - l’arrêt en cas de surcharge (590) ;
  - le facteur de charge, qui vaut 2 à vide.

  La distance laissée de côté dans le score du porteur est déclarée comme adaptation.
- **Ajoutées trois règles de caravane** :
  - `commerce.caravanes-formation` (566, 589 ; bêtes qui vont seules à la sortie, déclaré comme adaptation) ;
  - `commerce.caravanes-vivres` (584, 585, 590) ;
  - `commerce.caravanes-cargaison` (587, 595).
- **Corrigée `conteur.raids`.** Sa colonne « Arme » montrait l’arme fixe d’avant 570, que les pillards ne reçoivent plus. Elle est remplacée par les colonnes de chance d’implant et de drogues de combat du type du jeu de base. Les rôles pirates y sont ajoutés, ainsi que le tableau des six compositions pirates (571) et l’écart de 8 heures entre deux drogues (574).
- **Ajoutée `conteur.caravanes`** (592) : points de menace contre une caravane et gardes des caravanes marchandes. Elle est déclarée comme adaptation pour la richesse comptée.
- **Complétée `prisonniers.evasion`** : révoltes en groupe (538, 543).
- **Ajoutée `prisonniers.captifs`** (588, 591).
- **Ajoutée `monde.vaisseau`** : pièces, matériaux, travail et compétence ; démarrage du réacteur en 14 jours ; raids d’au moins 500 points ; refus du lancement (298, 565).
- **Raccourcie dans `src/rules/rules-registry.ts`** la ligne « Fin de partie » des domaines non décrits. Elle devient « Fin de partie en détail » : calendrier des raids, compte à rebours, crédits et reprise.

### Constantes exportées pour la page

Seul le mot `export` est ajouté devant ces constantes, sans changement de comportement :

- `BORDER` (`auto-home-578.ts`) ;
- `CORPSE_MALNUTRITION_568` (`desperate-corpse-568.ts`) ;
- `CLOSE_RADIUS`, `CLOSE_TRIES` et `DISTANT_TRIES` (`raid-trash-581.ts`) ;
- `TAKE_EVERY_CORE_574` et `HARMED_RECENTLY_CORE_574` (`raider-gear-574.ts`) ;
- `KIND_AGE_591` (`core-kind-age-591.ts`).

## Désaccords entre les notes et le code

- **Type du vagabond.** `combatKindCore574('drifter')` renvoie `Pirate`, alors que la naissance d’un raid (`raid-spawn.ts`, `foreign-combat-roster-572.ts`) donne au vagabond les implants du type `Drifter` du jeu de base : chance de 0,15 au lieu de 0,04. Le vagabond passe par un autre chemin d’équipement, donc l’écart n’a pas d’effet en jeu. La page affiche `Drifter`.
- **Fonction de garde inutilisée.** `caravanGuardPoints592` (`caravan-threat-points-592.ts`, de 550 à 999 points arrondis) n’est appelée nulle part. Les gardes réels viennent de `caravanGuardPoints332` (550 + 450 × tirage), conformément à la note 592 (« déjà repris au lot 338 »). La page cite cette dernière.
- **Note 59 et prérequis.** La note de l’import 59 décrit le schéma 530 par le lit simple, puis les prérequis de recherche dans un paragraphe séparé. Le code range les deux sous le même numéro (`CORE_TRIBAL_PROGRESSION_SCHEMA_530`). Pas de contradiction, seulement une lecture moins directe.

Aucune autre contradiction trouvée entre les notes lues (556, 557, 562, 564, 568, 570, 571, 572, 574, 577, 578, 579, 581, 582, 583, 586, 587, 588, 589, 590, 591, 592, 593, 594, 595) et le code.

## Contrôles

- `npx vitest run tests/rules-page.test.ts --maxWorkers=2` : 9 sur 9.
- `npx tsc --noEmit` : aucune erreur dans les fichiers de ce rattrapage. La seule erreur relevée est dans `tests/hospital-bed-world-v205.test.ts`, un fichier du lot 596 en cours dans la session principale.
- `python scripts/check-docs.py` : aucune erreur dans ce rattrapage. La seule erreur relevée vient d’`AGENTS.md`, en cours dans la session principale : il pointe vers `docs/development/avancement-20261213.md`, qui n’existe pas encore.
- Les tests des modules dont une constante a été exportée n’ont pas été relancés : seul le mot `export` change.
