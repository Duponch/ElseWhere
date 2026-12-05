# Import 60 — Réserves de dressage et effets du froid

Branche `codex-import60`, issue de `f8a197d00`. Référence locale RimWorld Core 1.6.4871.

## Témoin historique des renforts

Le test fabrique un V481 en renumérotant une colonie récente. Depuis le lot 58, la naissance du chef civil installe la convention d’affichage de `NativeHumanIdentity256` arrivée au schéma 496. La règle sur l’âge appelle elle aussi le contrôle de cette identité. Les deux erreurs signalées viennent donc du même champ futur dans le témoin. La projection de fixtures introduite par `d83b17e4b` rétablit l’ancien libellé à partir du triplet de naissance et conserve l’âge, son reste Core et l’identité de l’objet. Le test des renforts vérifie désormais les deux refus sur le chef moderne, les deux admissions sur sa projection et la migration du monde entier. Un vrai fichier V481 traverse les mêmes validateurs qu’avant.

Le premier rejeu a atteint le délai de 330 s après 436 s de travail, sans signaler de refus V481. Les trois parcours de renforts rejouaient aussi la chaîne des migrations pour obtenir leur résultat de référence. L’oracle compare maintenant les octets de la vraie sauvegarde chargée avec le contenu d’entrée dont seul le numéro change. Chaque chargement vérifie toujours toutes ses étapes. Le nouveau rejeu est vert avec le même délai, en 315 s pour le groupe des quatre cas de renforts et de dressage.

## Réserve de dressage

**533.** `WorkGiver_Train` et `WorkGiver_InteractAnimal` séparent la prise de nourriture de la leçon. Le dresseur cherche deux portions complètes dans son inventaire. Il peut les composer avec plusieurs piles ; l’excédent d’une unité qui clôt une portion ne compte pas dans la suivante. S’il en manque, il réserve auprès d’une seule pile de quoi prélever huit portions, arrondies comme `StackCountForNutrition`. Le travail `TakeInventory` prend la pile au contact sans réserver l’animal. La prochaine décision peut offrir une leçon ou attendre la fin du délai entre deux tentatives. Une leçon déjà engagée sous un ancien schéma termine avec ses deux portions portées historiques.

Chaque distribution prend dans le premier aliment compatible de l’inventaire. La quantité sur la pile, le reste nutritionnel et l’attente de `StartFeedAnimal` sont distincts. L’animal ingère selon sa faim, avec le minimum et le plafond propres à l’objet. Le dresseur range le reliquat. La nouvelle frontière conserve le propriétaire, la quantité, l’âge et la contamination. Le contrôleur ancien refuse la collecte et la nouvelle frontière d’ingestion. La migration ne change que le numéro.

Les premiers contrôles de reprise ont révélé que la réconciliation des interventions sur animaux annulait la collecte dès le tick suivant, faute de cible animale. Elle applique maintenant la zone autorisée à la vraie pile et laisse au travail de collecte sa propre validation. La leçon conserve sa réservation de l’animal.

La collecte RWS reprend `TakeInventory` si `Train` est son `workGiverDef`, si le pilote est encore avant la prise et si la réservation retrouve sa pile et sa quantité. Les autres motifs de prise en inventaire et les sous-étapes de `Train` en cours restent déclarés. Le chemin de collecte, l’ordre matériel des inventaires et la résolution du contact s’appuient sur les propriétaires locaux. L’horloge Core du dernier usage de nourriture brute dans l’inventaire n’est pas encore représentée. L’apprivoisement et la familiarité sans vrai dossier de dressage gardent leur collecte historique.

## Froid chez les insectes

**534.** Les mégascarabées, les spelopèdes et les mégaspiders reçoivent leur propre `HypothermicSlowdown` sur l’intervalle individuel de 60 ticks Core. `HediffGiver_Hypothermia` ajoute de la sévérité sous la limite confortable diminuée de 10 °C. Un état déjà présent recule au-dessus de la limite confortable ou hors carte. Le calcul conserve les valeurs Single et le même ordre lorsque les deux opérations s’appliquent. Les quatre seuils visibles du Core modifient la marche, la conscience, la manipulation et la déperdition du besoin de nourriture. La baisse de conscience peut immobiliser l’insecte. Le syndrome n’a ni seuil létal propre ni gelure.

L’import retrouve le hediff source chez ces trois espèces et le conserve dans leurs propriétaires successifs. Le contrôle historique refuse toute présence du champ avant 534. La première migration conserve les autres valeurs. Le sérum et la résurrection suivent les règles Core des états visibles, et la mise en veille hors carte conserve le dossier de l’insecte. Les capacités et la faim gardent leurs noyaux de projection Elsewhere. Les brûlures par l’air et les gelures ordinaires restent à reprendre.

## Réserve de stockage après dépeçage

**535.** À 600 ticks sur Yes, le garde du crématorium a remonté la validation partagée d’une sortie de dépeçage. Aucun corps n’était engagé en crémation. Le producteur avait inscrit une réserve de dépôt de 53 unités pour une recette dont la sauvegarde borne cette réserve à 50. La viande portée, elle, respecte la borne de pile de 75. Cette combinaison pouvait rendre une partie insauvegardable au milieu d’un trajet.

La réservation établie avant le départ respecte maintenant la borne de la recette. Au contact, le colon dépose la quantité réellement libre, comme lors d’une livraison après `FinishRecipeAndStartStoringProduct`. Si elle ne suffit pas, il garde le même reste en main pour un autre dépôt. Le rendement et la pile d’origine restent exacts. L’ancienne validation, y compris le refus de la réserve trop longue, s’applique toujours. Le nouveau trajet est activé à partir de 535.

## Qualification

Vitest avec un seul worker a exécuté 219 cas distincts sur 19 fichiers. Le groupe dressage et import compte 85 cas, dont la campagne des dix tentatives, du rangement du bois et des deux lecteurs de publication ainsi que `shallow-water-v403`. Le groupe santé et température compte 133 cas, avec les propriétaires locaux et hors carte, le sérum et l’inspection. Le cas long des renforts passe après la correction de son oracle, avec le délai original.

Après la correction de stockage, 105 contrôles voisins ont repassé, puis 6 cas dont le gros rendement joué jusqu’au stockage et `shallow-water-v403`. L’essai explicite de l’ancien fichier retiré `butchery.test.ts` a confirmé son défaut de fixture. Il force le tick à 2 000 avant d’envoyer une commande tout en gardant le budget de chemin du tick de départ. Le nouveau contrôle actif utilise une colonie préparée sur son vrai tick de départ. Il vérifie le plafond de la réserve, le refus historique d’un dépassement, l’intégralité de la pile livrée et la conservation du rendement total.

Le typage final et les trois témoins passent au schéma 535. Chacun a joué 600 ticks locaux, passé les relectures exactes avant et après, adopté les quatre publications et franchi son anniversaire natif. Le contrôle de contrat est vert et les trois sources sont intactes. Yes passe notamment le contrôle de propriété du dépôt qui échouait au dernier tick.

| Témoin | Mode | Anniversaire | Lecture et import | Simulation |
| --- | --- | --- | ---: | ---: |
| Yes | Normal | Hors carte | 10,20 s | 56,98 ms/tick |
| Test | Normal | Hors carte | 9,24 s | 15,91 ms/tick |
| GeneratedSave | Test explicite | Sur carte | 9,87 s | 76,94 ms/tick |

Les durées proviennent d’un seul passage par témoin avec le banc Node empaqueté par esbuild. Aucune comparaison A/B n’a été effectuée.

## Suite du classement

1. Gelures animales sur une partie intacte, puis brûlures par l’air. `HediffGiver_Hypothermia` choisit une partie selon sa vulnérabilité. `HediffGiver_Heat` applique des dégâts externes avec un second hash et transmet le résultat au Lord. Il reste à raccorder ces dommages à l’admission clinique et aux effets de mort, dont l’explosion de certains animaux.
2. Évasion des prisonniers. `PrisonBreakUtility.StartPrisonBreakIn` dispose d’une sortie, d’un point de regroupement et d’un Lord propre. Les prises d’arme ou de drogue et le creusement restent ouverts.
3. Menaces mécanoïdes rares, notamment les groupes issus de vaisseaux que l’import déclare encore.
4. Couchage au sol et réveils, puis les autres profils du premier raid et le flux de hasard propre à Core.
