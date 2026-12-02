# Import 38 · reprises actives et régression

Branche `codex-import38`, base `033851c3` au schéma 445. Les cas à reprendre viennent du [bilan du lot 37](codex-import37-20261202.md). Les règles de ce lot sont comparées à Core 1.6.4871 installé. La branche 1.6 du jeu de base est indépendante du contenu d’Odyssey. [Annonce de Ludeon](https://ludeon.com/blog/2025/07/the-rimworld-odyssey-expansion-is-out-now/)

## Données de la reprise

Les champs conservés par ce lot sont optionnels au schéma 446. Le moteur valide les octets 445 dans leur propre domaine avant de changer le numéro. Cette migration ne crée ni trajectoire, ni lit, ni groupe mécanique, ni graine de quête.

**Lancier mécanique.** Les trois lignes de perte de GeneratedSave portent sur le même propriétaire. `Pawn_PathFollower` indique que le lancier est immobile. Le `LayDown` forcé est au toil de repos, avec la case occupée, le début à 9 ticks Core et `asleep` actif. `LordToil_Sleep` lui attribue la mission `SleepForever`. `LordJob_SleepThenAssaultColony` possède le même membre, attend le dévoilement réel de sa case et hérite du message de réveil par défaut. Le modèle garde le groupe et le début du repos, puis fait passer les membres déjà présents à l’assaut. Les rapports signalent encore les variantes de ce groupe qui réagissent à la clameur.

**Candidats.** `ScenPart_ConfigPage_ConfigureStartingPawns` distingue le groupe initial évalué pour ses aptitudes et les candidats de réserve. Le groupe initial vaut 3, 5, 1 et 1 pour Atterrissage, Tribu perdue, Explorateur fortuné et Brutalité nue. Le `basicMemberKind` du joueur distingue `Colonist` de `Tribesperson`. Le tirage du sexe précède celui de l’âge sur le même flux. `Human.ageGenerationCurve`, `Rand.ByCurve` et la chronologie propre à ces PawnKinds fournissent les âges à la naissance. Les âges entre 14 et 18 ans sont admis selon le nouveau contrat de naissance. L’ancienne validation pré-446 continue à refuser cette forme hors identités natives.

L’aperçu conserve un flux privé par candidat et projette l’âge sur des unités de 10 ticks Core. L’écart d’arrondi maximal vaut neuf ticks Core. La génération complète `PawnGenerator` garde des adaptations pour les noms, l’apparence, les biographies fixes, la santé initiale, les relations, l’habillement et les possessions.

**Quêtes naturelles.** L’asile rejoint les occasions du conteur. Le cycle, la courbe d’acceptation, la sélection par population et par récence et le tirage réservoir reprennent les règles Core. Les anciennes occasions restent jouables jusqu’à la borne suivante. L’import lit la graine signée `persistentRandomValue` et la date d’installation source quand elles sont admises. Cassandra et Phoebe utilisent alors le composant Core-only d’index 20. Le flux Verse de sélection reste privé à Elsewhere. Les racines du réfugié à terre et du prisonnier volontaire conservent leurs tickets, sans producteur de site ni d’occupant. [Règles, sources et limites](quest-generation-446-20261202.md)

**Trajets et télévision.** `Pawn_PathFollower.ExposeData` écrit le prochain pas, son coût initial, son coût restant et la destination. Le lecteur garde le pas et sa fraction restante lorsque le moteur humain peut les représenter. Le suffixe du trajet se reconstruit dans la carte Elsewhere. La recherche, le travail profond, le repos et les loisirs exigent une destination et un mode de contact concordants avec le travail local admis. Cette reprise couvre aussi l’ouverture, l’éjection, le rebouchage, la télévision, les deux approches de `HaulToCell` et l’arrivée à l’établi quand tous les ingrédients d’une facture sont déposés. La collecte d’ingrédients, la peinture multi-étapes et les trajets avec une cible de remplacement gardent leur adaptation. Un pas incompatible reste signalé sans travail ni loisir acquis d’avance.

`JobDriver_WatchTelevision` distingue le siège de `targetC` du lit et de son attente. Le lit réel reste réservé. `WatchBuildingUtility.CanWatchFromBed` applique le rectangle de vision de l’appareil, la place occupée, l’orientation du lit et le dégagement de la vue. La position reprend la pose couchée éveillée existante et le personnel soignant conserve la place de contact clinique. Le sommeil reprend dans le même lit à la fin de la condition d’éveil. La durée d’attente d’origine est projetée au pas local de 10 ticks Core.

## Qualification des témoins au schéma 446

| Témoin | Import | Ticks locaux | Relectures | Anniversaire | Publications adoptées | Pertes déclarées |
|---|---:|---:|---|---|---:|---:|
| Yes | 12,428 s | 600 | Identiques avant et après | Franchi | 4 | 0 |
| Test | 12,184 s | 600 | Identiques avant et après | Franchi | 4 | 0 |
| GeneratedSave, mode développeur | 8,136 s | 600 | Identiques avant et après | Franchi | 4 | 0 |

Les trois fichiers source ont conservé leur empreinte. Les causes terminales de décès que Core n’a jamais écrites restent indéterminables dans Yes.

Le contrat de GeneratedSave continue d’utiliser le mode développeur pour reprendre les factures verrouillées. Sur le point d’entrée normal `runRwsImport`, la conversion retourne `converted` en 445 comme en 446.

## Coût mesuré

Base `033851c3`, Node v24.22.1, banc `scripts/perf-save-bench.ts` empaqueté par esbuild sans `--keep-names`, simulation seule en mode fermé. La mesure alterne quatre paires selon l’ordre BAABABBA pour les imports distincts et ABBAABBA pour le contrôle sur la même entrée. Yes joue 60 macro-ticks d’échauffement et 240 mesurés. Le fichier public `v432/les-forges-crash-test.json` joue 90 puis 360. L’import Yes mesure la lecture XML et la conversion en deux paires. Entre crochets figurent les minima et maxima des séries.

| Entrée et comparaison | Base | Lot | Variation médiane |
|---|---:|---:|---:|
| Yes, chaque version réimporte le RWS | 23,884 ms [23,673–24,298] | 24,807 ms [24,183–25,353] | +3,87 % |
| Les Forges, premier passage | 28,097 ms [26,815–35,940] | 27,662 ms [26,941–32,381] | −1,55 % |
| Import Yes | 11,344 s [11,319–11,368] | 11,402 s [11,229–11,575] | +0,51 % |
| Yes, même conversion 445 fournie aux deux versions, garde TV ciblée | 27,662 ms [24,848–31,633] | 27,181 ms [25,258–28,069] | −1,74 % |
| Les Forges, garde TV ciblée | 31,058 ms [29,381–33,357] | 31,797 ms [29,395–33,817] | +2,38 % |
| Yes, génération provisoire stabilisée | 26,591 ms [25,957–28,347] | 26,831 ms [23,624–28,606] | +0,90 % |
| Les Forges, génération provisoire stabilisée | 29,422 ms [28,799–34,088] | 29,757 ms [29,439–31,352] | +1,14 % |
| Import Yes, génération provisoire stabilisée | 11,940 s [11,841–12,038] | 13,145 s [12,938–13,351] | +10,09 % |
| Import Yes, contrôle par étape après le retrait du recalcul de chemin | 12,956 s [11,710–14,202] | 13,182 s [13,089–13,275] | +1,74 % |

Le premier import Yes du lot décalait de 106 la frontière d’identités locales. La colonie provisoire passe par le choix de l’animal et les dispersions du flux 875, puis par la flore. Les nouvelles compétences du groupe provisoire rendaient ce flux sensible à l’âge des candidats. L’import conserve maintenant le contrat provisoire qui précédait le lot. La sonde `createBaseWorld` donne à nouveau 37 304 comme prochain identifiant, 28 027 ressources, 40 animaux, 1 644 piles et 607 bâtiments, comme en 445. Les deux exports convertis de Yes diffèrent ensuite par le numéro de schéma et le registre de quêtes qui porte la graine reprise.

Yes est plus rapide dans trois des quatre paires de la dernière série. L’écart médian apparié vaut −0,872 ms, alors que les médianes de séries diffèrent de +0,240 ms. Sur Les Forges, deux paires sur quatre sont plus rapides. Les mesures de simulation se recouvrent et le contrat de non-régression reste à établir. Le contrôle par étape confirme que la création de la colonie provisoire représente la majeure partie de l’import, avec 10,202 s en médiane sur la base et 10,134 s sur le lot dans cette série. Le lecteur de trajets évite désormais de chercher une route de repli quand seul le pas engagé intéresse la reprise du travail.

La reprise des pas de transport et de retour à l’établi conserve l’empreinte de l’export converti de Yes utilisé pour l’A/B. Son import isolé vaut 12,035 s. La qualification de ces lecteurs a rejoué les trois témoins et les 19 tests ciblés de trajectoire et de télévision. Le typage complet passe.

## Régression

`food-crops` a signalé un budget de chemin périmé et une horloge de détérioration périmée dans deux observations où le test avançait directement le temps. Le test de cuisine vérifie aussi le refus réel par filtre avant de réautoriser le maïs. Le test V83 utilise désormais l’archive historique du dépôt et teste le rejet de chacun des cinq types d’injection. Les nombres de lots résidents suivent le catalogue de présentation, avec des assertions conservées sur l’identité des buffers, l’immuabilité du monde et l’usage des attributs.

`furniture-flower-signature` garde la référence historique immuable et attend aussi les lectures des nouveaux états de caisson, réacteur, lit de prison et éclairage. Les trois contrôles de sélection dans `starting-candidates` vérifient séparément le dossier personnel et les règles réelles de mise en service après l’aperçu.

Le premier passage a terminé 127 fichiers sur les 2 179 du registre et trouvé 47 échecs dans 24 fichiers. Un fichier supplémentaire a été interrompu pendant le passage. [Intitulés et couverture du passage](codex-import38-regression-20261202.md)

**Défauts du produit corrigés.** La suppression d’une zone libère en premier le retour qui reste attaché à cet ordre. Une commande refusée conserve son état et un pas déjà engagé reste acquis. La désinstallation revendique un meuble neutre que la vraie faction du joueur peut revendiquer. Une faction étrangère garde son meuble et une carte sans registre ne fabrique pas une faction. Un lièvre à jeun demande quatre unités de riz selon l’arrondi de `FoodUtility.StackCountForNutrition` en simple précision. Le plafond de validation reste celui des quantités réellement admissibles.

**Oracles et préparations.** Les tests de faune avancent l’âge, le budget de chemin et la détérioration avec leurs vrais producteurs. Ils utilisent les reçus de sauvegarde historiques pour les contrôles de migration et de réconciliation. Pour la présentation, la fin de la marche attend que le corps représenté arrive à sa cible et le nouveau modèle d’alphacastor conserve son pelage uni. Les tests de zones comparent la projection publiée à la projection de la carte, gardent la relecture propriétaire complète et vérifient les réservations. Le contrôle de l’alcool observe le prélèvement réel d’une portion depuis l’inventaire et ses corruptions. Les tests de fabrication avancée conservent une liste ordonnée qui comprend désormais les quatre fabrications du catalogue. Le test des sols anciens vérifie le refus sur des octets historiques. Le test du cadavre chargé d’une préférence garde le contrôle de propriété et le refus explicite de la donnée de réanimation sous le schéma historique 287.

Le quatrième groupe vérifie aussi le panneau de dressage selon la domesticité, la précision simple et l’horloge du combat des animaux, ainsi que l’ancien format d’un cadavre qui précède le propriétaire d’inventaire. Le test d’ordre de conduite en 376 retire explicitement les seules mesures d’historique générées par la fixture actuelle. Il conserve son pas, sa route, ses identités et la comparaison de la migration par numéro. Pour la mêlée, une vraie archive 71 sert de base à la forme 77. Le test vérifie que le même ordre animal est accepté sous 78 après son refus sous 77.

Les 43 cas d’assertion ou de préparation sont verts au rejeu ciblé, y compris le retrait de carte de l’archive géographique contrôlée par empreinte. Les quatre contrôles de présentation expirés à 120 secondes repassent aussi avec leurs assertions d’origine et un délai de 240 secondes. Leurs temps observés sont 172,1 s, 185,1 s, 205,2 s et 212,9 s. Le cas clinique de l’animal à terre du port 298 passe avec la préparation 310 qui possède son budget de chemin réel. La sélection complète, dont le fichier de promenade animale interrompu, reste à exécuter.
