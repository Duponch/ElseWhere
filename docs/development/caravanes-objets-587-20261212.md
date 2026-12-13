# Schéma 587 — cadavres et objets inachevés dans les caravanes, comme Core (12 décembre 2026)

Ce lot ferme le reste « caravanes : cadavres, objets inachevés et bâtiments désinstallés refusés au chargement » signalé aux lots 575 à 584.

## Règle de Core (1.6.4871)

- **Ce qu’une caravane peut charger.** `CaravanFormingUtility.AllReachableColonyItems(map, false, false, false)` propose tout objet de catégorie `Item` qui est dans la zone domestique ou un stockage, hors brouillard, non réservé par la faction du joueur, transportable (`EverHaulable`) et dont la définition intérieure (`GetInnerIfMinified`) a `canLoadIntoCaravan`. Ce champ vaut vrai par défaut et aucun XML de Core ne le met à faux : les cadavres (`alwaysHaulable`) et les objets inachevés (`UnfinishedThing`) sont donc chargeables. Les objets interdits ne sont pas filtrés par cette liste. Les bâtiments encore installés ne sont pas proposés (`canMinify` faux à la formation normale) : il faut d’abord les désinstaller.
- **Masse.** La statistique `Mass` des personnes vaut 60 kg (`BasePawn`, aucune race ne la change). Ses parties : `StatPart_BodySize` (multipliée par la taille du corps), `StatPart_NaturalNotMissingBodyPartsCoverage` (multipliée par la couverture des parties naturelles restantes), `StatPart_GearAndInventoryMass` (plus l’équipement et l’inventaire). Un cadavre pèse la masse de la personne qu’il contient. Un objet inachevé pèse 1 kg (`UnfinishedBase`) plus la masse de chacun de ses ingrédients multipliée par leur nombre (`StatPart_UnfinishedThingIngredientsMass`).
- **Pourriture en route.** Un cadavre porté pourrit à la température de la case du monde (`Thing.AmbientTemperature`, `CompRottable`) : frais 2,5 jours, desséché à 5 jours. Il n’est jamais détruit par la pourriture (`rotDestroys` absent pour les cadavres).
- **Facture liée.** `Bill_ProductionWithUft.BoundWorker` oublie l’objet inachevé lié dès que son ouvrier n’est plus sur la carte : la facture peut en recommencer un autre.

## Ce qui change dans Elsewhere, à partir de 587

Règles suivies dans `src/sim/caravan-objects-587.ts` (garde de schéma seule dans `caravan-objects-schema-587.ts`, pour les validateurs) :

- **Proposés à la formation.** Le dialogue de formation propose les cadavres d’animaux, les carcasses de mécanoïdes et tous les objets inachevés (couture, armes, armures, composants, forge, prothèses, sculptures) dans la zone domestique ou un stockage, avec les mêmes contrôles d’accès que les autres biens.
- **Masse de Core.** Un cadavre d’animal pèse 60 kg × la taille du corps à son âge × la couverture de ses parties restantes (un lièvre adulte intact : 12 kg). Une carcasse de mécanoïde pèse sa masse de mécanoïde moins les parties détruites. Un objet inachevé pèse 1 kg plus ses ingrédients (une parka commencée avec 80 cuirs légers : 3,4 kg).
- **Chargement réel.** Les membres vont chercher chaque objet, le prennent dans leur inventaire ou le confient à une bête de somme, et partent avec : identité, quantité et propriétaire sont conservés, la sauvegarde accepte ces objets dans l’inventaire d’un membre ou d’une bête de la caravane. Un cadavre ou un objet inachevé dans l’inventaire n’est pas dessiné sur la carte pendant le rassemblement.
- **En route.** Le cadavre continue de vieillir à la température de la case, il passe à « en décomposition » puis « desséché » sans disparaître. La caravane tenue par un site garde ses cadavres de la même façon.
- **Facture.** Un objet inachevé pris par une caravane quitte sa facture (adaptation de l’oubli paresseux de Core, fait au chargement pour qu’aucune facture ne reste liée à un objet hors carte) ; son auteur reste noté.
- **Retour.** À l’arrivée sur la colonie, le déchargement les pose au sol comme les autres biens, avec leur état.

Les meubles désinstallés étaient déjà chargeables (paquets, lot 258) pour tous les meubles qu’Elsewhere sait désinstaller.

## Écarts avec Core et restes

- **Chargement par porteur (écart trop gros pour ce lot).** Elsewhere répartit la charge porteur par porteur : chaque objet doit tenir dans la place libre d’un membre ou d’une bête, et le colon qui le confie à une bête doit pouvoir le porter (35 kg). Core additionne la masse de toute la caravane et laisse un colon porter à la main un objet de n’importe quel poids jusqu’à la bête (`JobDriver_PrepareCaravan_GatherItems`). Conséquence : les cadavres de plus de 35 kg (toute carcasse de mécanoïde, les grands animaux) sont proposés mais refusés au départ (« source-or-carrier-capacity »), comme les meubles empaquetés trop lourds avant ce lot. Passer à la masse commune touche la capture, la sauvegarde, la réorganisation des inventaires et le voyage de toutes les caravanes : chantier à part.
- **Cadavres humains refusés.** Dans Elsewhere, un cadavre humain garde la personne morte, ses vêtements et son inventaire hors de la pile : son transport demande de déplacer tout cela avec lui. Il reste hors des caravanes.
- **Cadavre qui porte un chargement.** Le cadavre d’une bête de somme dont l’inventaire est encore enregistré à son nom est refusé tant qu’il n’est pas vidé (« Cette dépouille porte encore un chargement. ») ; Core le chargerait avec son contenu.
- **Pas de dégâts de pourriture.** Elsewhere ne modélise pas les dégâts de pourriture des cadavres sur la carte (2 par jour, 0,7 desséché dans Core) : en route non plus, seul l’âge avance.
- **Pas de cadavres mangés en route.** Dans Core, un membre affamé ou un animal carnivore de la caravane peut manger un cadavre frais (préférence `DesperateOnly`). Elsewhere ne nourrit les caravanes qu’avec la nourriture ordinaire.
- **Bâtiments que Core désinstalle et Elsewhere non** (tourelles, console de communication…) : leur désinstallation manque sur la carte, pas dans les caravanes.

## Vérification

`tests/caravan-objects-587.test.ts` : proposition et masses à 587 (lièvre, carcasse de lancier, parka commencée), refus à 586 ; carcasse trop lourde pour un porteur refusée ; cadavre qui porte un chargement refusé ; facture détachée ; formation avec un muffalo, chargement, départ, voyage jusqu’à la décomposition du lièvre, retour, entrée et déchargement réels, avec identité, état et sauvegarde vérifiés à chaque étape.

## Publication

Publié le 13 décembre avec les lots 586 à 589 et le correctif des départs refusés (commit `bf10d672c`, déploiement Cloudflare `613a2d04`) ; garde de performance dans [la note 589](caravanes-depart-betes-589-20261213.md#garde-de-performance).
