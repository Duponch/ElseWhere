# Interactions de carte et commandes — 29 novembre 2026

Reprise du lot `interactions-map` depuis `2e71f11d`. Les gestes et les touches suivent les méthodes Core citées dans l’[audit](audit-interactions-20261129.md). Les ordres, les réservations de cases et les factures utilisent les commandes existantes du Worker. Le schéma de sauvegarde reste identique.

| Audit | État | Changement |
| --- | --- | --- |
| 1 | Fait | Raccourcis des commandes visibles et actives, dessinés dans leur coin. B/M/L/R cessent d’armer un outil global et l’aide reste accessible par son bouton. Les commandes de combat avec animaux dressés restent hors périmètre, car Elsewhere ne les propose pas. |
| 3 | Fait | Un clic droit bref sur la carte avec l’outil de sélection et une sélection vide ouvre Architecte. |
| 4, 33 | Fait | Le clic droit quitte l’outil armé en gardant Architecte ou la palette et la sélection. Échap ferme d’abord la fenêtre, quitte ensuite l’outil, retire la sélection au besoin, puis ouvre le Menu. |
| 6 | Fait | Longueurs à partir de 5 cases pour les outils Core concernés. Les rectangles affichent leur total à partir de 3 × 3. Les glyphes sont reconstruits au changement de tracé. |
| 8 | Fait | Monter, descendre, supprimer, copier, suspendre et reprendre sur la ligne de facture. Chaque réglage s’applique immédiatement. Deux modifications rapprochées reprennent les réglages confirmés dans l’ordre. |
| 9 | Fait | Ctrl ×10, Maj ×100 et ensemble ×1000 sur les quantités. Les boutons `<<` et `>>` vident ou remplissent le transfert jusqu’à sa limite réelle. |
| 25 | Fait | Bords en plein écran, coins exclus, délai bas de 280 ms et Maj gauche ×2,4. Options → Interface mémorise le défilement par les bords, activé par défaut, et le zoom vers la souris, désactivé par défaut. |
| 26 | Fait | Glisser avec le bouton droit en sélection répartit au moins deux colons mobilisés. Les repères suivent la ligne et le Worker réserve des cases libres accessibles distinctes. Alt + glissé droit garde la rotation avec un groupe. Ctrl et Meta gardent le panoramique d’OrbitControls. |
| 28 | Fait | Clic milieu bref pour tourner une construction orientable. Un déplacement du pointeur conserve le panoramique. |
| 29 | Fait | F11 masque et restitue l’interface en partie. F10 télécharge le PNG du prochain rendu de la carte. |
| 34 | Fait | Positions physiques pour la caméra et les commandes. ZQSD sur AZERTY suit les mêmes positions que WASD sur QWERTY. La recherche conserve `KeyZ`, le W imprimé sur AZERTY. |

Les tests de factures et d’aide ont été adaptés pour contrôler les nouveaux gestes immédiats et la suppression des anciens raccourcis globaux. Les tests de transfert vérifient les bornes, les modificateurs et le panier avant confirmation.

## Validation

Le pilote de capture a joué Les Éclaircies en pause, audio coupé, sous Chrome WebGPU avec Direct3D 11. Les 21 étapes du parcours ont passé, dont le clic droit avec Architecte puis Zones, les niveaux d’Échap, le tracé mesuré, les positions AZERTY, le clic milieu, le glissé de deux colons et la rotation avec Alt. Le PNG téléchargé par F10 en mode F11 a été relu à 1600 × 900.

Les captures de `2e71f11d` et du lot montrent le raccourci dans le coin des commandes d’inspection, la rangée de facture avec les actions au premier écran et les deux réglages de caméra dans Options → Interface. Les captures sont sous `tmp/ui-polish/` dans ce worktree.

Le build de capture, le typage complet et les 114 tests ciblés passent. Un cas conditionnel est ignoré. La suite Vitest liée aux imports a été interrompue après huit minutes sans bilan final.
