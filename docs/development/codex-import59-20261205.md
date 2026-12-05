# Import 59 · Repos, premier raid et progression du départ

Base `1aeccb40a`, branche `codex-import59`. Règles confrontées à Core 1.6.4871 dans les définitions installées et le code correspondant.

## Repos et convalescence

**527.** `Need_Rest.NeedInterval` multiplie l’efficacité de la couche réelle par `RestRateMultiplier`. Le calcul local applique les pondérations de 30 % de `Stats_Pawns_General.xml` dans l’ordre pompage sanguin, métabolisme, respiration, puis le minimum de 5 % du stat. Le trait Petit dormeur intervient avant ces facteurs. Sur carte et en caravane, le calcul se fait au pulse du besoin. La faune réutilise le bilan clinique de sa passe et les animaux sains gardent un facteur de 1. Les bilans anatomiques partagés, leur précision locale et la cadence de dix ticks Core restent ceux du projet.

**528.** `StatWorker` additionne les offsets du sevrage, des parasites musculaires et des mécanites au même `RestFallRateFactor`, puis applique les facteurs des stimulants. La fatigue éveillée utilisait auparavant un produit entre deux bases. Le scénario de test cumule parasites, sevrage de psychite et wake-up. Il récupère la valeur exacte au pulse après migration et garde le calcul historique dans le contrôle de l’ancien schéma.

Il reste la sélection complète du lieu de repos au sol, les variantes du réveil et de la reprise du travail de `Toils_LayDown`, ainsi que les branches propres aux stades de vie et aux Lords.

## Premiers assaillants

**529.** Le premier pirate à pied peut porter les vêtements, le couteau ou le gourdin et la médecine du `Drifter`. Le producteur réemploie le tirage vestimentaire, les budgets de `PawnKinds_Pirate.xml`, la qualité et l’usure de `PawnApparelGenerator` et la sélection de `PawnWeaponGenerator`. Le corps reçoit ses affaires une fois son point d’arrivée arrêté. Chaque objet conserve son identité et sa phase de détérioration lors du retrait. Le validateur applique le contrat des piles ainsi que les contrôles d’unicité, de tenue et d’arme principale.

Les compositions pirates, tribales et citadines au-delà du `Drifter`, la naissance clinique des assaillants et leur flux Verse restent à reprendre. Le flux du raid reste le xorshift d’Elsewhere. Les capsules gardent leur producteur différé historique.

## Progression tribale

**530.** Dans les colonies Core, les ordres de construction d’un lit simple exigent Mobilier complexe comme le parent du lit dans `Buildings_Furniture.xml`. La disponibilité de l’Architecte suit le même critère. `Designator_Install` permet de réinstaller un lit déjà construit. Les cinq recherches du départ tribal restent celles du tag `TribalStart`. Les scénarios locaux d’Elsewhere sans faction Core gardent leur catalogue.

Les recherches des repas de survie et du lit d’hôpital exigent respectivement Pâte nutritive, et Microélectronique puis Matériaux stériles et Mobilier complexe. Les définitions Core distinguent les prérequis visibles et cachés et `ResearchProjectDef.PrerequisitesCompleted` les évalue dans cet ordre. Une migration conserve le mobilier, les cadres et les points de recherche déjà enregistrés.

## Minage

**531.** `JobDriver_Mine` inflige 40 dégâts par coup aux éboulis et aux murs lissés, qui ont `isNaturalRock=false`, et 80 à la roche brute et aux filons. Les dégâts sont pris au contact sur l’objet déjà réservé. Le lissage garde les mêmes points de vie et le même type de roche.

**532.** `Mineable` distingue le tirage d’un coup intermédiaire de minerai, celui de la chute et celui de l’arrondi de rendement. Les deux derniers sont pris même avec une chance de chute de 1 et une quantité entière. La roche garde un tirage de chute et l’éboulis ne tire rien. Le dernier coup comptabilise uniquement les PV restants. Les calculs de contribution et de chute utilisent des valeurs Single. Un refus de dépôt conserve la roche, les piles, les identités et le flux. À l’import, `yieldPct` est repris et une omission reprend le zéro Scribe sur un minerai endommagé.

Le flux d’Elsewhere et ses règles de placement restent les propriétaires locaux. Les anciennes contributions absentes gardent leur reprise neutre. Un `yieldPct` source en dehors des bornes du validateur est déclaré comme adaptation.

## Priorités suivantes

1. Réserve de dressage pour quatre séances et réemploi des piles portées. `WorkGiver_InteractAnimal` sépare la collecte `TakeInventory` des deux distributions de chaque séance. La validation devra garder les quantités et les identités à chaque transfert vers l’inventaire, la main et le repas.
2. Gelures et brûlures par l’air chez les animaux, puis effets de l’hypothermie des insectes.
3. Évasion des prisonniers avec regroupement, armes, drogue et creusement.
4. Menaces mécaniques rares dont certains groupes des vaisseaux écrasés sont encore refusés.

## Vérification

Les schémas 527 à 532 valident le schéma d’origine avant la migration par le seul numéro. Les contrôles Vitest à un seul worker ont donné 218 cas verts distincts sur 219, répartis sur 32 fichiers, dont `shallow-water-v403`. Les deux suites historiques touchées, `mining-skills-v204` et `packaged-survival-research-v206`, ont aussi été exécutées avec `RETIRED_TESTS=1`.

- Les fixtures de renumérotation utilisent la convention historique pour les anciens noms de chefs introduits au lot 58. Le contrôle de refus du départ classique réinsère volontairement la future identité. Les assauts RWS et les trois scénarios classiques repassent.
- Le contrôle de sortie du vagabond a trouvé un champ inconnu accepté dans le reçu. Le contrôle de champs, du propriétaire, des identités et de l’âge au départ refuse les corruptions testées.
- Les prérequis historiques du lit d’hôpital sont toujours vérifiés à la recharge. Matériaux stériles intervient sur la prochaine proposition et la progression future. Les fixtures d’exercice de la recherche ajoutent les prérequis qu’elles étaient censées avoir déjà acquis.
- Les anciens oracles de minage supposaient 80 dégâts sur un éboulis, un seul tirage terminal pour le minerai et un cumul décimal local. Les nouveaux oracles vérifient 40 dégâts, des états de flux précis et les valeurs Single. La comparaison historique conserve l’oracle antérieur.
- `assist-colony-482` a pris 359,4 s sous charge pour un budget de 330 s. Le test s’est arrêté sur le délai. Le budget est inchangé.

Le typage final passe. Chaque témoin a exécuté 600 ticks locaux avec relecture exacte avant et après. Les quatre publications ont été adoptées pour chacun. Les anniversaires ont franchi leur échéance native et survécu à la recharge. Les trois sources sont intactes et le contrôle de contrat ne signale aucune erreur.

| Témoin | Mode | Anniversaire | Conversion | Simulation |
| --- | --- | --- | ---: | ---: |
| Yes | Normal | Hors carte | 16,50 s | 38,95 ms/tick |
| Test | Normal | Hors carte | 8,08 s | 10,34 ms/tick |
| GeneratedSave | Test explicite | Sur carte | 5,97 s | 53,15 ms/tick |

Ces durées proviennent d’un passage Node par témoin avec le banc empaqueté par esbuild. Elles ne constituent pas une comparaison A/B.
