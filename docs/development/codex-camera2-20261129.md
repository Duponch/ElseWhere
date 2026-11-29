# Commandes et stabilité du suivi à la troisième personne

Le recul demandé couvre 0,95 à 40 cases (2,3 à 18 auparavant). Le glissé droit permet une élévation de 1° à 88°. Le glissé milieu translate le point visé et la caméra ensemble, sur une hauteur de 0,18 à 3,5 cases au-dessus de la pose du colon. Le geste est capturé dès l'appui en mode suivi. La molette, les touches Page et les flèches restent disponibles. Échap rend le cadrage de carte.

L'ancien calcul raccourcissait le bras dans l'image où un obstacle apparaissait et le faisait basculer à la verticale en dessous de 0,9 case. Le bras ignore désormais les portes, leurs linteaux et les contacts brefs. Après 200 ms contre un mur ou de la roche, le recul diminue à 6 cases/s au maximum. Il se stabilise à la sortie du contact, attend 320 ms avant de repartir et retrouve la distance demandée à 2,5 cases/s. Il conserve l'inclinaison du joueur.

Le calcul reste local à une caméra et à un colon. La sonde part du colon sur au plus 18 cases (60 cellules candidates au maximum). Elle s'arrête au premier obstacle et réutilise son résultat tant que le rayon et les données de collision restent stables. Le suivi ne relit plus les phases des portes. Le geste de hauteur ne travaille que sur événements. Le rendu conserve sa passe de scène, les matériaux et le plan lointain de 48 cases. Aucun changement de simulation ou de sauvegarde.

Sur Les Éclaircies, le pilote Chrome WebGPU (1 440 × 900) a mobilisé Robin, franchi deux fois la porte en (138, 129) et longé le mur de la pièce dans les deux sens avec les ordres réels du jeu. Le déplacement maximal de l’œil d'une image à la suivante, mesuré relativement à la cible pour retirer la translation du colon, se réduit sur chaque tronçon critique.

| Tronçon | Avant, en cases | Après, en cases |
| --- | ---: | ---: |
| Entrée | 2,947 | 0,188 |
| Sortie | 2,947 | 0,108 |
| Mur, aller | 0,113 | 0,050 |
| Mur, retour | 0,100 | 0,000 |
| Virage en quittant le mur | 2,491 | 0,092 |

Sur ce trajet, le temps CPU moyen de la mise à jour du suivi passe de 0,086 à 0,066 ms (1 100 et 1 386 mesures). Les captures et gestes Playwright confirment le recul de 0,95 à 40 cases, l'élévation de 1° à 88°, le réglage de la hauteur et le retour à la carte. Captures sous `tmp/ui-polish/follow-before` et `tmp/ui-polish/follow-after`. Les 49 tests ciblés, le typage complet et le build Vite du pilote passent.

À cadrage identique, les soumissions de scène restent à 73 appels et 1 142 963 triangles en vue carte, puis à 72 appels et 1 021 424 triangles en suivi (bras de 3,84 cases). Le nouveau cadrage à 40 cases soumet 71 appels et 1 026 258 triangles sur le trajet. Un recul temporairement plus large pendant un zoom face à un mur a soumis 1,45 million de triangles. La durée GPU n'a pas été mesurée.

Une porte, un mur ou un meuble peut masquer le colon, surtout en vue rasante. À 40 cases de recul, le plan lointain borne la portion visible derrière le colon. La correction du bras traite les murs et la roche dans les 18 premières cases autour de lui.
