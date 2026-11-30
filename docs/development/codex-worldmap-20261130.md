# Gestes et ordres de Monde — 30 novembre 2026

Le globe ramenait chaque clic à une case et utilisait le glisser gauche pour tourner. Les ordres de caravane passaient par un numéro. L’audit Core 1.6.4871 rev590 a servi de référence pour `WorldSelector`, `WorldCameraDriver`, le planificateur, l’inspection et les commandes de caravane.

- Le clic sélectionne une épingle par identité. Maj ajoute ou retire, le double-clic étend la sélection aux objets visibles du même type et le rectangle donne la priorité aux caravanes. Le volet indique les objets retenus et ouvre le dossier de la caravane.
- Le bouton du milieu tourne le globe. Les touches de déplacement de la carte locale, la molette et Page précédente/suivante pilotent la caméra. L’option de défilement par les bords s’applique au cadre visible du globe.
- Le clic droit prépare un trajet. Le trait suit les cases de la route et le menu indique l’ETA avant confirmation. Les actions d’objet passent par les commandes existantes d’entrée, de visite, de commerce, d’attaque, de camp, d’installation et de formation selon leur disponibilité. La confirmation diplomatique et la saisie d’une destination par numéro restent accessibles.

## Vérification

Chrome WebGPU, 1 600 × 900, son et musique coupés. Sur Les Éclaircies, la formation et la sortie d’un colon ont été jouées avant de mettre en pause. Le glisser milieu, le clavier et la molette déplacent la caméra. Le rectangle sélectionne la caravane 1 sans rotation. Le survol de la case 84456 calcule un trajet de 0,24 j une fois. Le clic droit réutilise cet aperçu. La destination change de 39971 à 84456 après confirmation dans le Worker. Le menu du foyer propose l’entrée. Captures dans `tmp/ui-polish/worldmap-before/` et `tmp/ui-polish/worldmap-final/`.

Neuf tests ciblés couvrent la sélection, le tracé, l’ETA, l’ordre confirmé, un menu périmé et le passage par le numéro de case. Quarante et un tests existants Monde et Caravanes passent. Le cas historique de migration 265 de `caravan-rest-v442` échoue comme recensé dans les échecs connus. Le typage complet et le build du pilote passent.

## Coût et limites

Le traitement est déclenché par les entrées. La projection des épingles est parcourue au clic ou au relâchement du rectangle. Le déplacement milieu réutilise la rotation du globe. Les bords ont un minuteur actif seulement pendant leur défilement. Le survol attend 60 ms sur une autre case et réemploie le résultat tant que la case et la sélection restent les mêmes.

Le tracé utilise un seul dessin et réemploie son tampon. Il prend la place de la surbrillance de case et de son anneau. Le contrôle utilise 36 sommets pour six segments. La sélection colore le lot d’épingles existant. Le rectangle réemploie son fond et son contour. Le menu flottant compose ses pièces le temps de la décision. Le coût GPU est estimé par les appels de dessin et le nombre de sommets. Aucun traitement d’image au repos, changement de simulation ou changement de schéma.

Les ordres restent soumis au modèle de voyage d’Elsewhere. Les objets empilés se parcourent au clic et la caméra conserve les bornes du globe. Le contrôle Chrome exerce le trajet et le menu d’entrée. Les autres actions s’appuient sur les validations ciblées des commandes existantes.
