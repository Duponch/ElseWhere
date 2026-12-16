# Parenté dérivée et deuils de la famille comme Core (schéma 617)

Lot du 15 décembre 2026, par l’agent des relations. Suite du [lot 580](lot-580-20261211.md), qui avait calculé à partir des parents treize relations de sang (demi-fratrie, grands-parents, oncles, cousins…) avec leurs deuils, pertes et « a tué mon… ». Le relevé de couverture de Core annonçait quatorze relations « absentes » : treize n’étaient qu’une affaire de noms (elles existaient depuis 580 sous un autre identifiant). **Quatre manquaient vraiment, toutes sans lien de sang : beau-parent (remariage), beau-fils ou belle-fille (remariage), beau-père ou belle-mère, gendre ou bru.**

Le schéma 617 reste un **passage neutre** : rien n’est enregistré, les relations sont calculées à la lecture comme celles du lot 580. Aucun champ nouveau, aucune migration, aucune garde `schemaVersion >= 617`. Le changement s’applique à toutes les parties à partir de la porte déjà posée au 580 pour les relations déduites (méthode rapide du 13 décembre).

Publié le 16 décembre 2026 avec les lots 617 à 631 : commit `324c59a77`, déploiement Cloudflare `715b7f82`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 −0,1 %, ×6 +1,2 %, verdict « ok » aux deux vitesses avec deux paires.

## Ce qui change pour le joueur

- **Quatre relations apparaissent** dans la fiche Bio, la carte sociale, la liste des opinions et l’aperçu de création de partie, selon les liens déjà là :
  - *Beau-père ou belle-mère (remariage)* : le conjoint, même mort, d’un de mes parents, sans être lui-même mon parent. Inverse : *beau-fils ou belle-fille (remariage)*, l’enfant de mon conjoint sans être le mien.
  - *Beau-père ou belle-mère* : un parent de mon conjoint. Inverse : *gendre ou bru*, le conjoint de mon enfant.
  - Importance 150, 145, 140 et 135 (elles passent devant les arrière-grands-parents et les cousins éloignés, derrière les couples), opinion de parenté +5 chacune.
  - Comme dans Core, ces relations par alliance n’ont aucune pensée de mort ni de perte, aucun « a tué mon… » et aucun facteur de séduction : quand l’une d’elles est la relation la plus importante entre deux personnes, la mort de l’autre ne cause pas de deuil.
- **Noms selon le sexe** : père ou mère, fils ou fille, frère ou sœur, mari ou épouse, grand-père ou grand-mère, oncle ou tante, neveu ou nièce, cousin ou cousine, demi-frère ou demi-sœur, gendre ou bru, etc. (`labelFemale` de Core), dans les trois fiches (Bio, sociale, vue native) et dans la raison des opinions. Une personne connue seulement par son identité, sans corps ni apparence, garde le nom neutre (« Parent », « Fratrie ») : le sexe n’est jamais inventé. Partenaire, ancien partenaire et parent éloigné restent neutres, comme dans Core.
- **Les pensées de deuil nomment aussi le proche par son sexe** : « Mort de Anna (grand-mère) » au lieu de « (grand-parent) ». Valeurs et durées inchangées (−4 pour un grand-parent, 30 jours…).
- **Relation incestueuse** (`ThoughtWorker_Incestuous`, `LovePartnerRelationUtility.IncestOpinionOffsetFor`) : une personne qui connaît A et sait que son amant, fiancé ou conjoint (autre qu’elle-même, et vivant) est son parent ou son enfant lui accorde −30 d’opinion ; une fratrie, demi-fratrie, un oncle ou une tante, un cousin −15 ; un neveu ou une nièce, rien (Core n’a pas de valeur pour eux). Apparaît comme cause d’opinion « Relation incestueuse » dans la fiche, comptée dans l’opinion réelle (donc dans les refus de mariage ou de prêt, la Maladie d’Alzheimer l’annule comme les autres pensées de situation, indice 220 de Core).
- **Ancien deuil toujours valable** : un deuil enregistré avant le lot (une parenté éloignée qui devient la belle-mère d’un parent) reste valide à la sauvegarde, même si la relation recalculée aujourd’hui est celle par alliance. Sans cela, ces parties n’auraient plus pu être rechargées.
- **Page des règles** : nouvelle règle « Parenté dérivée, deuils de la famille et relations incestueuses » (`src/rules/domains/people.ts`) avec le tableau de toutes les relations (importance, opinion, deuil, incestuosité) lu dans le code.

## Références de Core 1.6

Écrit à partir du code décompilé (jamais recopié) :

- `PawnRelationWorker_Stepparent`, `_Stepchild`, `_ParentInLaw`, `_ChildInLaw` (non sanguins, `familyByBloodRelation` faux, `implied`), leurs `importance` (150, 145, 140, 135) et `opinionOffset` (5) dans `PawnRelationDefs`. Beau-parent (remariage) : l’autre est conjoint d’un de mes parents (mort compris) et n’est pas mon parent ; beau-fils : j’ai un conjoint S, S est parent de l’autre et je ne le suis pas ; beaux-parents : l’autre est parent d’un de mes conjoints sans être le mien ; gendre ou bru : l’autre a un conjoint (mort compris) qui est mon enfant sans être le sien.
- `Pawn_RelationsTracker.GetRelations`, `GetMostImportantRelation` (relation la plus importante strictement supérieure), `OpinionOf` (somme des `opinionOffset`).
- `PawnRelationDef.GetGenderSpecificLabel` et `labelFemale`.
- `ThoughtWorker_Incestuous` et `incestOpinionOffset` (parent −30, enfant −30, fratrie −15, demi-fratrie −15, oncle ou tante −15, cousin −15).
- Pensées `MyXDied` / `MyXLost` (valeurs et durées déjà celles de Core depuis 580 ; relevées de nouveau sans écart), `DeathMemoryFamily`.

## Adaptations

- Libellé « (remariage) » : le français confond « beau-père » du mari de la mère et du père de l’épouse, Core distingue les deux relations par son identifiant (`Stepparent` et `ParentInLaw`).
- Une pensée de deuil unique pour les deux sexes des paires neveu ou nièce et oncle ou tante (valeurs égales, déjà décidé au lot 580) ; seul le nom du proche suit le sexe.
- La relation incestueuse n’est pas enregistrée : elle se lit sur les liens à chaque calcul d’opinion (coût : une recherche dans une table, seulement pour un autre qui a un amant ou un conjoint).

## Écarts restants

- **Parenté des réfugiés des sites de sauvetage** (`relativeInvolvedInRescueQuest`, `RescuedRelative`, `FailedToRescueRelative`) : non faite. Core génère le réfugié avec `canGeneratePawnRelations` et un facteur ×20 pour les colons en tirant 40 couples (personne, relation) dans **toute la réserve des personnes du monde** ; Elsewhere n’a, en cours de partie, aucune réserve de personnes du monde (le départ en a une : lots 496, 517, 519 et 522) mais seulement l’adaptation locale des personnes proposées (`relationship-generation.ts`, 20 % d’offres de parenté pour les arrivées, les quêtes et l’homme en noir, pas pour les sites). Générer cette parenté avec une fraction de la réserve changerait la probabilité et l’ordre des tirages ; un flux privé à part n’aurait aucun équivalent dans Core. Les pensées (+18 et −18, 30 jours, cumul de 5) n’ont aucune source tant que ce lien n’existe pas : elles viendront avec lui.
- **Génération de parenté étendue en cours de partie** : même cause. À la création de la colonie, elle est faite depuis les lots 496 à 522 ; les relations dérivées s’y ajoutent d’elles-mêmes (l’aperçu de création les montre).
- **Sexe d’une personne connue seulement par son identité** : nom neutre tant que la personne n’a ni corps ni apparence dans le monde (par exemple en caravane lointaine). Pas de nouveau champ pour le retenir.
- Les noms genrés de Core pour `lover`, `ex-lover` et `kin` n’existent pas (identiques pour les deux sexes) ; `ex-spouse` et `fiance` ont un féminin.

## Vérifications

- `tests/relationship-derived-617.test.ts` (8 tests) : les quatre vues dans les deux sens, conjoint mort, parent déjà parent, ordre d’importance, +5, aucune pensée de deuil par alliance, noms selon le sexe et repli neutre dans tous les tableaux, cause d’opinion genrée, deuil nommé par le sexe, relation incestueuse (−15, partenaire exclu, partenaire mort ignoré, comptée dans l’opinion), ancien deuil encore valide, sauvegarde et reprise identiques.
- Mis à jour : `tests/relationship-implied-580.test.ts` (25 vues, noms genrés), `tests/starting-social-preview.test.ts` (le parent du conjoint devient un beau-parent à la création).
- Contrôlés sans changement : relations, deuils, romance, mariage, inspection, vente, tués, pensées de prison, aperçu de départ et origines (27 fichiers de tests), page des règles, `tests/migration-final-validation.test.ts` seul.
- Non lancés (consigne du lot) : passe rapide, suite complète, garde de performance, rejeu de Yes.
