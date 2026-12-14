# Schéma 600 — frénésies de drogue et effondrement catatonique (13 décembre 2026)

Le tirage d’humeur d’Elsewhere ne proposait qu’une frénésie d’alcool parmi les crises majeures, et aucune frénésie de drogue dure ni catatonie parmi les crises extrêmes. Le lot ajoute les deux crises extrêmes les plus fréquentes après la fureur, refait la frénésie majeure avec toutes les drogues douces de Core et corrige le choix de la drogue des frénésies de sevrage.

## Ce que fait Core (1.6.4871)

Classes lues : `MentalBreakDef` et `MentalStateDef` de `MentalStates_Mood.xml`, `MentalBreakWorker`, `MentalBreakWorker_BingingDrug`, `MentalStateWorker_BingingDrug`, `MentalState_BingingDrug`, `AddictionUtility.CanBingeOnNow`, `MentalBreakWorker_Catatonic`, `MentalBreaker`, `HediffDef CatatonicBreakdown` (`Hediffs_Global_Misc.xml`), `HediffComp_Disappears`, `HediffComp_RecoveryThought`, les `ChemicalDef` et `drugCategory` des drogues (`Drugs/*.xml`).

- **Tirage extrême**, dans l’ordre de `MentalBreakDef` : fureur (1), frénésie incendiaire (pyromane seul), frénésie de drogue dure (1), catatonie (1), incitation à l’évasion, tueur d’animaux, colère meurtrière (1 × courbe de population), retour à la vie sauvage, abandon. Les quatre dernières absentes sauf la colère meurtrière.
- **Frénésies de drogue** (`Binging_DrugMajor`, catégorie Social ; `Binging_DrugExtreme`, catégorie Hard). Admises si le colon peut se gaver maintenant (`CanBingeOnNow`) d’un produit chimique de la catégorie, ou d’un produit Social pour la frénésie dure : une drogue de la carte (pas dans un inventaire), hors du brouillard, sous un toit ou à 45 cases au plus, atteignable. Le luciférium ne se prête jamais à une frénésie (`canBinge` faux). Poids : 1, × 1,4 × le nombre de dépendances dont la drogue est atteignable, × 2,5 ou × 5 selon le trait d’attirance pour la chimie. L’abstinent n’en a jamais. Au début de l’état, la drogue est tirée (`ChooseRandomChemical`) après la raison de la crise : d’abord une dépendance, sinon un produit de la catégorie, sinon n’importe quel produit atteignable. Durée 40 000 à 60 000 ticks, période moyenne 0,133 jour, lettre de menace mineure, catharsis.
- **Catatonie** (`Catatonic`). Admise pour un colon présent sur la carte, éveillé, debout, sans autre état. Elle n’ouvre aucun état mental : elle ajoute l’affection « effondrement catatonique », qui plafonne la conscience à 10 % (le colon s’effondre, pratiquement inconscient) et disparaît après 100 000 à 300 000 ticks (1,7 à 5 jours) ; à sa disparition, un colon vivant reçoit la catharsis. Lettre d’événement négatif. Aucun délai avant une nouvelle crise, puisqu’aucun état ne se termine.
- **Sevrage.** Les frénésies données par un sevrage passent par le même `MentalStateWorker_BingingDrug` et le même `ChooseRandomChemical`.

## Ce qui change pour le joueur

- Un colon sous le seuil majeur peut se gaver de **n’importe quelle drogue douce** atteignable (bière, joint de fumefeuille, thé de psychite, ambroisie), plus seulement de bière. La fiche et la lettre nomment la drogue (« Frénésie de fumefeuille »).
- Sous le seuil extrême, deux nouvelles crises : la **frénésie de drogue dure** (yayo, flake, go-juice, wake-up, ou une drogue douce à défaut) et la **catatonie**, où le colon s’effondre pour un à cinq jours : il faut le porter au lit, le nourrir et attendre. La fiche Santé montre l’« effondrement catatonique » et le temps restant.
- Un colon dépendant tombe plus souvent en frénésie quand sa drogue est à portée, et se gave d’abord de celle-là.
- Une frénésie de sevrage ne vise plus le luciférium, ni une drogue gardée dans un inventaire ou cachée par le brouillard, et ne choisit plus une drogue inaccessible.
- Les trois se déclenchent aussi depuis le menu de développement.

## Fichiers

- `src/sim/drug-binges-mood.ts` (nouveau) : `CanBingeOnNow`, admission, poids et choix de la drogue.
- `src/sim/catatonic-state.ts` et `src/sim/catatonic-breakdown.ts` (nouveaux) : affection, admission, début, disparition et catharsis.
- `src/sim/mental-break.ts` : tirage majeur et extrême, débuts, raison tirée à part (`drawBreakReason`), sevrage.
- `src/sim/injury-types.ts`, `injury-state.ts`, `injury-evolution.ts`, `injury-validation.ts`, `health-rules.ts`, `health.ts`, `group-personal.ts` : l’affection dans le dossier médical, sur la carte et en caravane.
- `src/sim/mental-save.ts`, `src/sim/dev-actions.ts`, `src/ui/health-inspection.ts`.

## Sauvegarde

- Nouveau champ `catatonic600` du dossier médical humain (le tick où l’affection disparaît, au plus 30 000 ticks locaux plus tard), validé strictement et refusé sous le schéma 600.
- Une frénésie causée par l’humeur garde maintenant sa drogue (`withdrawalBinge398`, sans `notMood362`) ; cette forme est refusée sous le schéma 600.
- Une partie plus ancienne migre par le seul numéro : aucune crise ni affection n’est créée. Les règles nouvelles sont gardées par le numéro de schéma ; une ancienne partie garde la frénésie d’alcool de l’époque.

## Écarts restants

- Restent absentes du tirage extrême : incitation à l’évasion, tueur d’animaux, retour à la vie sauvage (il faudrait transformer un colon en personne sauvage sans faction) et abandon de la colonie (en 1.6, le colon qui quitte la carte forme une caravane d’une personne toujours en crise).
- Les dépendances sont parcourues dans l’ordre des produits chimiques de Core, pas dans l’ordre où le colon les a contractées.
- Le gène d’agressivité (`AggroMentalBreakSelectionChanceFactor`) n’existe pas sans Biotech.

## Vérification

- `tests/drug-binges-catatonia.test.ts` : `CanBingeOnNow` (catégorie, repli sur Social, luciférium, brouillard, distance), poids et choix de la drogue, 600 décisions réelles du tirage extrême, frénésie douce jouée jusqu’à l’ingestion et la catharsis avec sauvegarde exacte, sevrage sans luciférium, catatonie jouée de l’effondrement à la guérison avec sauvegarde exacte ; ancien schéma refusé.
- Tests existants rejoués : crises mentales, tirage 350, traits, drogues 395 et 397, sevrage 402, lettres, tutoriel, équipements psychiques 416 et 417.
- `npm run test:smoke` ; `tests/migration-final-validation.test.ts` seul.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
