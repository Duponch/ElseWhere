# Import 58 · Auteurs, candidats et premiers jours

Base `24688561f`, branche `codex-import58`. Les références de règle sont le code et les définitions installées de Core 1.6.4871.

## Livres du départ

**Schéma 521.** `TaleData_Pawn.GenerateRandom` demande un vagabond adulte de la faction pirate. `PawnGenerator.GenerateOrRedressPawnInternal` lance le tirage de réemploi avant toute nouvelle naissance. Le compteur comprend les personnes libres, les candidatures respectent la faction, l’âge et l’état clinique. Dans leur ordre de découverte, une personne liée et encore inconnue pèse 0,1. Les autres pèsent 1. Le premier candidat admissible entre dans le tirage sans consommer de valeur. L’ancienne identité, son dossier clinique et son vécu sont repris. Les affaires sont régénérées selon le vagabond, puis les besoins sont initialisés.

`Book.GenerateBook` garde du texte, tandis que `WorldPawns.RemovePawn` retire la personne réemployée. Core écarte les liens qui pointent vers une personne non enregistrée lors de `Pawn_RelationsTracker.ExposeData`. Elsewhere publie ce même état durable et impose toujours un propriétaire humain pour chaque lien. Le choix reste limité au registre réel du jour du départ, avant que les courbes de guérison de `RedressPawn` puissent produire un effet.

**Schéma 522.** Les deux loteries de `GeneratePawnRelations` utilisent le même lot de personnes découvertes. La seconde voit les effets de la première. Un lien de fratrie peut créer deux parents, avec leurs affaires et leur place dans le registre hors carte. Leurs liens avec les personnes qui ont un propriétaire passent la validation et la recharge. Les références temporaires à l’auteur servent aux tirages suivants du départ. Le parent d’un chef dont le `PawnKindDef` n’a pas encore de producteur natal complet reste déclaré comme adaptation.

Le rejeu du vrai départ a révélé une admission d’animal encore ouverte quand le livre modifiait son registre. L’animal frais termine désormais cette étape avant la naissance du livre. Son admission garde les mêmes contrôles et les capsules sont toujours publiées après leurs recherches de destination.

## Naissance des chefs et état clinique des candidats

**Schéma 523.** Les deux chefs citadins `Town_Councilman` naissent sur le flux du monde à l’étape 500. `Faction.TryGenerateNewLeader` demande le rôle tiré avant le corps, l’âge et la biographie. Les conseillers ont au moins 30 ans, tirent leurs compétences, leurs anciennes blessures et leurs dépendances, puis reçoivent leurs véritables affaires. `PawnBioAndNameGenerator` lit le seuil 0,25 et essaie une biographie solide pour un chef même lorsque le seuil échoue. Le filtre retient les biographies marquées `pirateKing` compatibles avec le travail requis. Les noms de l’installation et les préférences servent dès la naissance des chefs quand ils sont disponibles. La permutation utilisée continue dans le choix des colons si la banque et les préférences correspondent. Le témoin des noms et des implantations historiques garde ses valeurs exactes au schéma antérieur. Les deux naissances déplacent les tirages de l’étape 500 dans les mondes nouveaux.

Les rôles pirates et tribaux, les parentés effectivement choisies entre chefs et le catalogue clinique Simple/Advanced du conseiller restent ouverts. La parité globale des candidats à graine égale dépend encore de ces branches et du flux de création du monde.

Les quatre départs géographiques rejoués ont révélé un même défaut du producteur. Le nom des chefs utilisait les guillemets français du départ. Le dossier d’identité utilisait l’ancienne convention des humains de ruines, qui attend des apostrophes. Le chef indique maintenant la convention du départ et son libellé est lu depuis le dossier. Le validateur continue d’exiger l’accord exact entre les deux.

**Schéma 524.** `PawnGenerator` refuse un vagabond né mort ou à terre après la clinique et les styles. Elsewhere reprend le même flux avec une nouvelle identité jusqu’à 120 essais. Une naissance refusée ne reçoit aucune affaire et ne laisse aucun parent dans le registre. Le test force ce refus en bout de clinique et vérifie les identités successives jusqu’à l’auteur admis.

**Schéma 525.** Les parkas et blousons de neuf matières emploient l’arrondi de `MaxHitPoints` au multiple de cinq au-dessus de 200. Une parka concernée neuve a 235 PV et un blouson 210. Le maximum de l’objet est utilisé pour les seuils de tenue, l’état affiché, les quotas, le prix et les dégâts. Les exemplaires historiques gardent leurs maxima de 234 et 208 à la recharge. Le champ du nouveau maximum est refusé par les anciens schémas et sa valeur est contrôlée par article.

## Écarts rencontrés dans les premiers jours, par impact joueur

L’ordre tient compte de la fréquence en partie ordinaire et de l’effet sur les décisions du joueur. Les liens de la carte, les besoins quotidiens et les menaces initiales passent avant les incidents plus rares.

| Rang | Règle rencontrée | Écart constaté dans Elsewhere et référence Core |
| ---: | --- | --- |
| 1 | Sommeil et convalescence | Le lit simple lisait seulement le matériau. Le stat `BedRestEffectiveness` dans `Stats_Building_Special.xml` applique aussi la qualité. `Need_Rest.NeedInterval` applique toujours `RestRateMultiplier`, pondéré par le pompage sanguin, le métabolisme et la respiration. Le chemin local applique les capacités de manière partielle. |
| 2 | Équipement du premier raid | `raid-spawn.ts` conserve une tenue fixe et plusieurs armes imposées, dont le couteau en plasteel du vagabond. Les `PawnKindDef` du raid sélectionnent leurs couples d’objet et matière sous budget avec `PawnApparelGenerator` et `PawnWeaponGenerator`. Plusieurs groupes et rôles Core restent absents de `raid-factions-331.ts`. |
| 3 | Progression du départ tribal | Le lit simple est ouvert avant `ComplexFurniture` dans `furniture-stats.ts`, alors que `Buildings_Furniture.xml` l’exige. Il reste aussi des prérequis adaptés entre nourriture de survie et pâte nutritive, et entre lit médical et matériaux stériles. |
| 4 | Minage | Le minerai et la roche naturelle reçoivent bien 80 dégâts. `JobDriver_Mine.DoDamage` en applique 40 aux cases qui ne sont pas de la roche naturelle, notamment les rochers effondrés et murs lissés. `mining.ts` utilise uniformément 80. `Mineable` distingue les tirages de chute et d’arrondi du rendement, encore réunis localement. |
| 5 | Apprivoisement et dressage | `animal-training-service-282.ts` prend deux portions pour la séance. `WorkGiver_InteractAnimal.TakeFoodForAnimalInteractJob` constitue une réserve pour quatre séances et réutilise le stock porté. |
| 6 | Température des animaux | `animal-thermal-v466.ts` indique encore l’absence de gelures et de brûlures par l’air, ainsi que l’effet incomplet de l’hypothermie des insectes. Ces effets comptent dès l’arrivée en biome froid ou très chaud. |
| 7 | Évasion d’un premier prisonnier | L’arbre Core peut regrouper les évadés, prendre une arme ou de la drogue et creuser la roche. `prison-break-behavior.ts` couvre l’évasion directe et déclare ces autres choix. |
| 8 | Menaces mécaniques rares au début | `crashed-ship-runtime-462.ts` refuse encore certains tickets contenant un `CentipedeBlaster`, un `CentipedeGunner` ou un `Termite_Breach`. |

**Schéma 526.** Le lit simple applique la qualité au sommeil et au repos médical. L’effet est testé pour chaque qualité après un vrai déplacement, au pulse de besoin. Le multiplicateur clinique général `RestRateMultiplier` reste le prochain incrément du sommeil.

## Vérification

Les schémas 521 à 526 valident chacun l’ancien contenu et migrent par le seul numéro. Les contrôles ciblés couvrent le réemploi, le départ en capsule avec ses nouveaux parents, les naissances de chefs, la transmission des noms, l’équipement, le commerce, le tri des factures et `shallow-water-v403`. Une fixture de réemploi utilisait des identifiants de biographie inexistants. Elle utilise désormais deux histoires admises. Le banc de l’étape 500 distingue la suite exacte des schémas historiques et la répétabilité des nouvelles naissances.

Le typage et 278 cas distincts sur 39 fichiers sont verts. Les suites Vitest ont tourné avec `--maxWorkers=1`. Les scénarios géographiques rejoués après la correction du libellé incluent les trois arrivées classiques de `classic-start-436` et la capsule avec livre et mobilier.

## Témoins Steam au schéma 526

| Témoin | Mode | Ticks locaux | Recharges exactes avant et après | Publications adoptées | Anniversaire natif | Import | Simulation |
| --- | --- | ---: | --- | ---: | --- | ---: | ---: |
| Yes | Normal | 600 | Oui | 4/4 | Hors carte, rechargé | 8,47 s | 32,02 ms/tick |
| Test | Normal | 600 | Oui | 4/4 | Hors carte, rechargé | 7,49 s | 10,00 ms/tick |
| GeneratedSave | Test explicite | 600 | Oui | 4/4 | Sur carte, rechargé | 5,67 s | 51,28 ms/tick |

Les empreintes des trois sources restent inchangées. Aucun échec du contrat. Les durées proviennent du passage de qualification sous Node. Elles ne constituent pas une comparaison A/B.
