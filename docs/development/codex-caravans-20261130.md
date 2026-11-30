# Caravanes, sorties et lettres à échéance — 30 novembre 2026

Le schéma 390 valide le 389 avant de changer son seul numéro. Une caravane déjà sur la carte conserve son stock et ses propriétaires à la reprise. Chaque départ de porteur garde un reçu avec son identité et celle de ses piles.

- **Caravanes.** Core répartit les piles entre des porteurs d'une seule espèce admise par le biome, à raison d'un animal pour huit piles entamées. Les quatre espèces représentées sont le mufalo, le dromadaire, l'alpaga et l'éléphant. Les piles et sculptures négociées changent de propriétaire dans la transaction existante. Les porteurs rejoignent la halte, suivent le marchand à la sortie puis emportent leur inventaire. Une chute ou une mort retire le porteur du groupe et dépose ses piles et meubles aux emplacements disponibles, sans réattribuer leurs identités. Un dépôt impossible laisse le bien sur son détenteur physique.
- **Sorties.** Au contrôle de portée du Lord, une visite ou une caravane piégée cherche un trajet jusqu'au bord via des obstacles destructibles. Les humains travaillent au contact. Un porteur peut frapper son obstacle. Sans trajet possible, le groupe attend, comme le JobGiver de Core. Le bord et le chemin sont choisis selon la navigation déterministe d'Elsewhere.
- **Lettres.** Dans Core 1.6.4871, `LetterWithTimeout` active l'ouverture à l'échéance moins un tick. `LetterStack` ouvre le premier choix et `ChoiceLetter` désactive le report. Le Worker s'arrête sur cette sous-phase confirmée et publie aussitôt. La fenêtre native traite les choix restant au même tick dans l'ordre de la pile, avant de rendre la main à la vitesse précédente.

## Coût

Le rendu réutilise ses parcours et ses passes par image. Les porteurs empruntent les lots déjà utilisés pour la faune. Leur présence ajoute les instances et sommets correspondant aux animaux visibles. Le mélange et l’affectation du stock coûtent une passe sur les piles et les porteurs à l’arrivée. La chute réutilise le placement au sol. Les reçus sont produits en une passe sur les piles au moment de la sortie. Les recherches de marche partagent le quota de la faune. Le test de portée est réservé aux groupes présents, à la cadence Core de 197 ticks. Le calcul d'une brèche s'exécute lorsqu'un acteur piégé a besoin d'un trajet. Le commerce ajoute la vérification d'identité des porteurs à sa lecture des piles. Le Worker teste la sous-phase au passage et réindexe les échéances sur mutation de la pile de lettres. La publication forcée intervient au moment du dernier choix. Le temps GPU des animaux supplémentaires n’a pas été chronométré.

## Qualification

Chrome WebGPU, son et musique coupés. Le témoin produit au schéma 389 a été rechargé dans le client actuel au même point d’entrée du camp. Ses six piles appartiennent au marchand et le groupe compte 12 humains. Le mufalo est visible sur la capture de l’arrivée 390 au même endroit. Le build 389 isolé a dépassé le délai de chargement du pilote. Les captures du témoin rechargé sont dans `tmp/ui-polish/camp-before-restored/`.

Dans le camp préparé de 48 × 48, 12 personnes et un mufalo arrivent avec six piles. Le dialogue natif conclut au clic l’achat d’un médicament pour 25 argent au tick 148. Le mufalo sort au tick 4303 et exporte sept piles, dont le règlement. Les 12 humains quittent eux aussi la carte. Les captures sont dans `tmp/ui-polish/camp-after/`.

Sur Les Éclaircies, les 15 caravaniers et deux alpagas arrivent au tick 1730 et font halte vers 2413. Leurs dix piles sont accessibles au contact. Les deux alpagas sortent aux ticks 6719 et 6743 avec cinq piles chacun. Le navigateur ne signale pas d’erreur dans ces deux parcours.

Le typage complet et les 13 tests finaux passent. Ils couvrent la migration par le seul numéro, la conservation à l'achat, à la revente et à la sortie, la chute et la mort d'un porteur, la brèche dans la roche, l'attente devant l'eau infranchissable et l'arrêt du Worker au Core 19 quand le choix expire au Core 20. Deux commandes sont acquittées dans leur ordre pendant cet arrêt. L'inventaire marchand est validé selon le catalogue négociable, y compris pour les biens absents du catalogue de fret du joueur.

Dans les suites historiques, l'écart de l'oracle « avant 352 » se reproduit sur `3e9ababd`. Le test Vitest de la lettre des Éclaircies dépasse 120 secondes. Son rejeu direct avec la migration de production valide la classe positive, les cibles, l'identité de carte et l'égalité de la sauvegarde après relecture.

Le contrôle `npm run test:presentation` a mesuré 7 440 images en minage avant d’atteindre sa limite globale de 180 secondes. La coupe a été rejouée seule avec le même pilote, les mêmes vitesses et les mêmes assertions. Les 7 466 images de cette passe ont été qualifiées. Les deux phases observées indiquent zéro occupation d’une case solide et zéro erreur navigateur.

Le périmètre commercial reste celui des marchandises déjà représentées par Elsewhere. L'approche du bord et le choix de la brèche utilisent les coûts et la géométrie de sa carte.
