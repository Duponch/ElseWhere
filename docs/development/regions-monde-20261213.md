# Régions du monde (schéma 607, 13 décembre 2026)

Lot de l’agent du monde. La planète reçoit ses régions nommées comme dans RimWorld Core 1.6.4871 : îles, archipels, péninsules, baies, lacs, mers, océans, chaînes de montagnes, déserts, marais, tourbières, forêts, brousses arides, inlandsis et toundras.

## Ce qui change pour le joueur

- Sur le globe de la fenêtre Monde et sur la page du choix du lieu de départ, le nom de chaque région s’écrit à plat sur la planète, autour de son centre, en encre sombre. Un îlot ne se lit que de près, un océan que de loin, les régions moyennes entre les deux ; le nom apparaît ou s’efface en un cinquième de seconde quand on zoome, et disparaît quand son centre passe derrière l’horizon.
- La fenêtre Monde (onglet des cartes) a une ligne « Noms des régions » avec un bouton Masquer / Afficher, le réglage `showWorldFeatures` de Core, gardé dans la partie.
- Une partie importée de RimWorld garde les régions de la sauvegarde (mêmes noms, mêmes cases, même numéro suivant) et son réglage d’affichage.
- La fiche d’une case ne nomme pas sa région : l’onglet Terrain de Core (`WITab_Terrain`) ne l’affiche pas non plus.

## Règle de Core

`WorldGenStep_Features` (pas 1000 de la génération, graine `HashCombineInt(seed, 26611132)`) passe les vingt `FeatureDef` de `Features.xml` dans l’ordre de leur `order`, chacune par son `FeatureWorker` :

- remplissage (`FeatureWorker_FloodFill` : île, lac, mer, océan et les dix régions de biome) : les cases racines et les cases « peut-être admises » ; une tache admise de 30 cases au plus et d’au plus la moitié du groupe le rejoint ; un groupe entre la taille minimale et maximale du def, qui ne touche pas le bord quand le def l’interdit, devient une région de ses cases encore libres ;
- grappes (`FeatureWorker_Cluster` : archipel, chaîne de montagnes) : racines dilatées puis érodées de l’écart permis, grappes d’assez de groupes de racines ;
- avancées (`FeatureWorker_Protrusion` : péninsule, baie, baie océanique) : racines érodées puis dilatées de la largeur de passage, chaque partie restante redilatée sur les racines et gardée si elle reste une petite part de son groupe ;
- océan extérieur (`FeatureWorker_OuterOcean`) : l’eau atteinte depuis le bord de la zone générée.

`AddFeature` donne le numéro suivant, puis le nom (`NameGenerator.GenerateName` sur le `nameMaker` du def, 150 essais, nom jamais repris, `r_name`), puis le centre du nom : parmi les cases les plus éloignées du bord de la région, celle la plus proche du barycentre ; la taille maximale du nom vaut deux fois cette profondeur × 1,2.

Affichage (`WorldFeatures`, `WorldFeatureTextMesh_TextMeshPro`) : nom coupé à l’espace la plus équilibrée au-delà de 150 pixels en police moyenne, taille de police = courbe `EffectiveDrawSize` (10→15, 25→40, 50→90, 100→150, 200→200) × taille moyenne d’une case, texte posé sur la planète (ligne de base vers l’est, haut vers le nord), opacité qui monte ou descend de 5 par seconde selon `GoodCameraAltitudeFor` (taille ÷ (altitude ÷ 30)², bornes 0,04 et 1, pourcentages d’altitude 0,07 et 0,35, jamais au plus près au-delà de 0,56), caché derrière le relief et quand `showWorldFeatures` est éteint.

## Dans Elsewhere

- `src/sim/world-features-generation-607.ts` réécrit le pas 1000 (remplisseur en largeur, morphologie, les quatre familles d’ouvriers, `AddFeature`, `AssignBestDrawPos` en flottants simples) sur les cases de la planète. Les tirages viennent du flux propre du pas (`combineWorldSeed(graine, 26611132)`) : rien d’autre de la planète ne bouge.
- `src/sim/world-feature-names-607.ts` : les seize générateurs de noms gardent la structure, les poids et l’ordre des tirages de `RulePacks_Namers_WorldFeatures.xml` (règles communes, histoires, noms de personne, mots tribaux et lieux étrangers), avec des listes de mots françaises écrites pour Elsewhere et l’ordre français (« Lac faucon-rouge », « Mer Pirangu »), élisions comprises.
- `src/sim/world-features-607.ts` : modèle, validation stricte, réglage d’affichage et sa commande.
- `src/import/rimworld/import-world-features.ts` : les régions de la sauvegarde (`world/features`, `tileFeatureDeflate`, `nextWorldFeatureID`) sur une planète reconstruite case par case ; `showWorldFeatures` lu avec les autres réglages de partie.
- `src/ui3d/native-globe-feature-labels.ts` : un seul maillage résident sur le globe, un petit atlas des seules lettres utilisées ; la géométrie se construit quand les régions changent, une image ne réécrit l’opacité que pendant un fondu. Les noms venus d’une sauvegarde ne vont que dans le canevas de l’atlas.
- Correspondance de caméra : le globe remplit sa fenêtre comme la planète de rayon 100 remplit le champ de 20° de la caméra du jeu ; le globe le plus petit tombe sur l’altitude 1 100 du jeu, le zoom 1 vers 720.

## Sauvegarde

- Schéma 607. La géographie de la campagne (`planet.geography`, envoyée une fois par connexion) reçoit `features` : la liste des régions (def, numéro, nom, centre, taille, angle s’il n’est pas nul), la région de chaque case (indice ou −1) et le numéro suivant. Le réglage est `worldFeaturesHidden607: true` à la racine de la campagne, absent quand les noms s’affichent.
- Une sauvegarde d’avant 607 qui porterait l’un des deux champs est refusée avant migration. Une ancienne partie migrée n’a pas de régions : aucune n’est inventée.

## Ce qui reste différent

- Les noms : même structure et mêmes tirages que Core, mais des mots français propres à Elsewhere et l’ordre français ; ils ne sont donc pas ceux qu’un joueur de RimWorld lirait pour la même graine.
- Affichage : encre sombre avec un halo de papier, plus opaque que le blanc à 30 % du jeu, pour le globe de papier ; police d’Elsewhere mesurée à la taille moyenne du jeu pour la coupure ; un point de police vaut un dixième d’unité comme dans TextMeshPro (l’échelle exacte du préfabriqué du jeu n’est pas lisible dans le code).
- Une ancienne partie n’a pas de régions ; on pourrait les régénérer depuis sa graine (les cases sont celles du jeu), ce qui n’est pas fait ici.
- Les régions des extensions (biomes `MayRequire`) ne sont pas générées.

## Vérification

- Rejeu privé sur la sauvegarde de référence Yes (`tmp/regions607/compare-yes.ts`, jamais versionné) : la planète reconstruite case par case et le pas 1000 d’Elsewhere donnent les 74 régions de la sauvegarde, avec exactement les mêmes defs, numéros, cases, centres et tailles (0 écart).
- Coût mesuré sur une planète par défaut (30 %, 119 904 cases), machine chargée par la régression quotidienne : pas des régions de 280 à 400 ms, pour une génération complète de 4 à 5 s.
- Oracles mis à jour : `tests/planet-integration-v256.test.ts` et `tests/world-terrain-core.test.ts` valident une planète fraîche au schéma 256 ou 376 ; ils retirent maintenant ses régions, champ du schéma 607, comme ils prenaient déjà le terrain historique pour le schéma 256.
- Étape de génération « Régions du monde » nommée dans la barre de progression (`src/ui/launch-progress.ts`, `src/ui/front-menu.ts`).
- `tests/world-features-607.test.ts` : génération réelle (vingt defs, ordre, numéros, noms uniques, centres, tailles, biomes), déterminisme et flux propre, géographie et refus avant 607, validation stricte, réglage et commande, campagne sans carte, noms des seize générateurs, lecture et import d’une sauvegarde, règles d’affichage.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
