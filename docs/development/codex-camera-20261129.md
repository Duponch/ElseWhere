# Suivre un colon à la troisième personne — 29 novembre 2026

La caméra de carte savait rejoindre la position d’un colon au moment de la sélection. Elle ne suivait ensuite aucun personnage. Le suivi Core de RimWorld déplace la vue de carte. La perspective à la troisième personne est une extension d’Elsewhere.

- Sélectionner un seul colon vivant sur la carte et cliquer sur **Suivre (caméra)** dans l’inspecteur. La vue s’ouvre derrière lui, puis conserve l’angle choisi avec le glissé droit, les flèches ou les touches physiques de déplacement. La molette et Page précédente/suivante règlent la distance.
- Le bouton **Arrêter le suivi** ou Échap rendent le cadrage et la projection d’origine. Échap laisse la sélection en place, après fermeture des fenêtres ou annulation des outils prioritaires. Un changement de sélection, un saut de caméra, un départ de la carte ou un décès confirmé arrêtent également le suivi.
- La caméra vise la pose affichée. Elle raccourcit son bras devant la roche et les murs, tient compte des portes et choisit une vue plongeante lorsque le recul manque. Les toitures sont masquées pendant le suivi puis retrouvent le réglage du joueur. La collision utilise les volumes des cellules pour les murs, les portes et la roche. Le mobilier et les arbres peuvent encore masquer ponctuellement le personnage.

Le pilote Chrome WebGPU a joué Les Éclaircies en 1600 × 900, audio coupé. Les 14 étapes passent. Les captures montrent la vue carte avant/après, la commande active, le passage au-dessus d’un mur proche et le zoom à 18 cases réellement dégagé. Pendant les 5,10 cases parcourues dans la fenêtre de mesure, la cible est restée à 0,24 case au plus de la pose affichée. Les assertions vérifient aussi le retour au cadrage d’origine, les toits, l’ordre d’Échap et la sélection. Les tests ciblés couvrent l’arrêt sur décès ou départ.

Le typage complet passe. Les six suites ciblées comptent 70 succès. Les trois échecs de `native-camera-page-v485` se reproduisent sur le commit de départ `071a718e`.

En vue carte, mêmes compteurs de soumission avant/après sur Les Éclaircies (71 appels et 1 221 561 triangles). En suivi, 58 appels et 975 506 triangles à 5 cases, 71 appels et 1 087 208 triangles à 18 cases. L’herbe décorative est limitée à 10 000 brins, la portée visible à 48 cases et le fond de pièce flouté cède la place à une teinte issue de la lumière du jour. Ces chiffres comptent les soumissions de scène. La durée GPU n’a pas été instrumentée.

Le suivi ajoute un échantillon de pose sans allocation pour un seul colon, une mise à jour de caméra et un contrôle borné à moins de cent cellules le long du bras. L’inspecteur utilise le cycle de recomposition existant. Hors suivi, la caméra suit son chemin habituel après un test d’état. La simulation et le schéma de sauvegarde restent inchangés.
