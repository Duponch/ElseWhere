# Stériliser un animal — schéma 556 (8 décembre 2026)

Manque relevé en reprenant l’import : RimWorld permet de stériliser tout animal de la colonie (colonne « Stériliser » de l’onglet Animaux, ou opération de sa fiche Santé), et Elsewhere ne le permettait pas ; un animal stérilisé dans RimWorld était repris comme fertile. Référence : RimWorld Core 1.6.4871, définitions lues dans l’installation (`Hediffs_Local_Misc.xml`, `Races_Animal_Base.xml`) et comportement relu dans `PawnColumnWorker_Sterilize`, `Recipe_AddHediff`, `Pawn.Sterile()`, `CompEggLayer` et `JobGiver_Mate`.

## La règle de Core

- Recette `Sterilize` (parent `SurgeryFlesh`, `Recipe_AddHediff`) : réservée aux animaux (`Races_Animal_Base.xml`), corps entier (`targetsBodyPart` faux), travail 500, Médecine 3, **aucun ingrédient**, environnement ignoré (`surgeryIgnoreEnvironment` : ni la propreté de la pièce ni le lit ne comptent), anesthésie comme toute chirurgie de chair.
- Elle ajoute l’état permanent `Sterilized` (`preventsPregnancy`) : l’animal ne cherche plus de partenaire, n’est plus choisi comme partenaire, ne devient plus gestant ; une poule stérile n’avance plus sa ponte et ne pond plus.
- Le niveau de soins médicaux d’un animal ne filtre que les médicaments : il n’empêche pas une opération sans ingrédient. Un animal « sans soins » peut donc être stérilisé.
- Échec : même table que les autres opérations des animaux (échec mineur ou catastrophique selon la chance de chirurgie, sans facteur de lit ni de pièce).

## Dans Elsewhere

- L’opération passe par le chemin vétérinaire existant (lot 466) : demande sur l’animal, médecin libre affecté aux soins, approche, anesthésie sans dose, 500 de travail au lit de soins de l’animal, puis résultat. Aucun médicament n’est réservé, ramassé ni consommé.
- Onglet Animaux : colonne « Stériliser » (bouton qui demande ou annule, « Stérile » une fois faite, tri par état) ; fiche Santé : opération « Stériliser » ; fiche de l’animal : ligne « Stérilisé ».
- Accouplement (`animal-life`) et ponte (`animal-egg-local-v256`) lisent l’état stérile.
- Un animal « sans soins » peut prendre un lit médical pour sa stérilisation (Core `allowMedBedEvenIfSetToNoCare`), et son médecin n’est plus renvoyé par la réconciliation du travail domestique (qui retirait tout soin à un animal « sans soins »). Les validations de sauvegarde du repos et du sauvetage animal l’admettent tant que l’opération est demandée ou faite ; la réconciliation suivante fait quitter le lit médical à l’animal stérilisé.
- Import : l’état `Sterilized` de RimWorld devient la stérilisation d’Elsewhere ; une facture `Sterilize` en attente est reprise comme demande, sans le médecin qui l’exécutait.

## Migration

555 → 556 par le seul numéro : aucun animal n’est stérilisé, aucune demande n’est ajoutée.

## Vérifications

- `tests/animal-sterilize-556.test.ts` (4 cas) : règles de la recette, refus au schéma 555, médecin de Médecine 2 refusé ; opération complète sans médicament à travers les rechargements ; ni accouplement d’un mâle ou d’une femelle stérile ; poule stérile qui ne pond plus.
- Voisins : 155 fichiers de tests touchant les soins vétérinaires, le repos et le sauvetage animal, l’accouplement, la ponte, les ingrédients d’opération, l’import vétérinaire et les tableaux (1 550 cas). Sept rouges, tous déjà rouges sur `b1e896bc9` : projections historiques antérieures à 545 qui gardent les compteurs de bruit de pas (`animal-leading-core-377`, `butchery-storage-535`, `elephant-tusk-412`, `rws-medical-placed-482`) et `animal-refuge-runtime-v467`.
- Garde de performance (machine au calme) : ×1 41,68 → 42,11 ms par macro-tick (+1,0 %, mesures « now » 41,14 et 43,08), ×6 23,58 → 23,63 ms (+0,2 %), verdict « ok ».
- Témoins d’import (Yes, Test, GeneratedSave, 600 ticks chacun) : seuls le numéro de schéma et l’empreinte de conversion changent ; aucun des trois ne contient d’animal stérilisé ni de facture `Sterilize`.
