# Poses et vêtements des colons — 29 novembre 2026

- **Assise.** Les dimensions du tabouret, de la chaise, du fauteuil et du canapé sont celles du parent de `21624f91`. La surface d'appui est à 0,45. Les deux chemins du rig placent le bas de la cuisse sur cette surface en tenant compte de la morphologie et des protections de jambe. Les jambes peuvent pendre.
- **Outils et armes.** Le manche se cale dans la paume et le tranchant se place dans le plan de frappe du bras. Le lacet du colon transforme l'ensemble. La pioche, la hache, la faucille et le marteau de chantier partagent ce repère. L'arme équipée choisit une seule ancre, à la main ou au rangement, pour la pose courante.
- **Gestes.** Le bras libre et la tête réagissent après la frappe du bras droit. Le bras de soutien travaille avec moins d'amplitude. La marche entraîne le buste et la tête, le repas distingue la prise de la bouchée, le tir entraîne le recul du buste et du bras. Le rig conserve ses huit os et ses fréquences d'échantillonnage.
- **Vêtements.** D'après les définitions Core 1.6 installées, la chemise relève d’`OnSkin`, le gilet de `Middle` et le cache-poussière de `Shell`. Le gilet reste visible sous la coque ouverte, avec le col et le bas de la chemise. Les pigments sont indépendants. Les volumes successifs sont séparés lors de la préparation du modèle pour éviter les faces coincidentes. Les chapeaux ouverts laissent passer les mèches basses. Le portrait, les ombres et le lot visible suivent les mêmes choix de tenue.

Captures Chrome WebGPU avant/après dans Les Éclaircies, avec une tenue témoin réellement projetée à partir des objets équipés et les phases du rig fixées pour la comparaison. Vérifications de la pioche dans les quatre orientations, de l'armé, du marteau, du fusil et de l'assise. Le typage et 97 tests ciblés passent. Quatre assertions historiques sur l'ancien rig et les identifiants de cargaison ont été écartées du passage ciblé. Les captures et mesures restent dans `tmp/ui-polish/`.

Le lot réemploie les lots, attributs et passes GPU. Le calcul du pas est partagé et évité à l'arrêt. L'assise corrige la profondeur dans la pose assise. L'arme rendue calcule son ancre active. Les pigments s'encodent à la publication et se choisissent aux sommets. La table de morphologie sert au sommet et à son pivot. Les masques utilisent des bits. Le modèle opaque place les couches externes en premier et retire les faces entièrement enfouies. Le témoin sélectionne 42 indices humains de moins par instance sur les vues comparables, avec 30 de plus quand le marteau apparaît.

Au zoom maximal normal, Chrome WebGPU sur AMD RDNA-1, 16 soumissions après six d'échauffement à chaque pose. Les cinq p50 CPU de soumission sont compris entre 1,8 et 2,3 ms avant et entre 1,7 et 2,3 ms après. Les appels de dessin restent à 73 debout et 76 en assise sur les relevés finaux.

| Pose | p50 GPU avant | p50 GPU après |
| --- | ---: | ---: |
| Tenue | 1,151 ms | 1,153 ms |
| Pioche | 1,151 ms | 1,151 ms |
| Construction, avec marteau après correction | 1,149 ms | 1,152 ms |
| Visée au fusil | 1,158 ms | 1,164 ms |
| Assise | 1,365 ms | 1,364 ms |

Le plus gros écart de ce passage est de 0,0065 ms sur la visée. La parité GPU stricte reste à établir.

Les ceintures utilitaires et les packs sont hors du catalogue importable. Les prises conservent l'articulation rigide du bras. Le lot porte sur la présentation.
