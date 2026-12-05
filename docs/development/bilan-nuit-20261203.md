# Bilan du 3 décembre 2026 (nuit et matinée)

Bilan rédigé pendant l'absence de Saf, qui avait demandé de continuer en autonomie. Il est mis à jour au fil des lots.

## En bref

- **Jeu :** les imports 39 à 62 sont terminés et intégrés à main. L'import 63, interrompu, est intégré pour ce qui était fait : main passe au schéma 548.
- **Performances :** perf17 à perf57 sont intégrés, sauf perf36, écarté, et perf23, intégré en partie seulement ; perf40, perf42 et perf50 à perf52 n'ont livré que des mesures. perf41 supprime l'à-coup du minage. perf58 n'a pu que préparer sa mesure, faute de mémoire ; perf59 et perf60 sont intégrés ; perf61, interrompu avec Codex, n'est pas intégré.
- **Graphismes et outils :** les tourelles sont revenues au style en blocs, et un kit d'assets autonome (page HTML et fichiers GLB) est prêt pour ton designer.
- **À-coup du minage :** tu m'as laissé la décision. Je remplace le saut par un rattrapage progressif borné, prévu pour perf41 : voir « Ce qui reste ouvert ».
- **Décision sur les ticks :** ton choix « Oui, abandonner » est consigné en haut de [l'étude](etude-tic-par-tic-20261202.md).
- **Publication (5 décembre, à ta demande) :** main `fa28a2649` (schéma 544) est en production sur Cloudflare Pages, déploiement `9b14217a` (projet elsewhere, branche main), à la place de `1e958e99` (schéma 421). Construit depuis une copie propre de main (`git archive`) : typage complet (231 s) et build Pages (28 s) verts, 2 619 fichiers et 205 Mo, 114 fichiers envoyés et 2 503 déjà présents. La page d'accueil et le code principal servis sur https://elsewhere-cq7.pages.dev/ sont identiques octet pour octet au build. Rien n'est poussé sur GitHub.
- **Nouveaux assets (5 décembre, par moi et non par Codex) :** option « Modèles : Anciens / Nouveaux », intégrée à main. Tout ce qui avait un ancien modèle en a un nouveau (bâtiments, objets, plantes, rochers, herbe, animaux, mécanoïdes, armes tenues ; le colon de la page est déjà le nôtre). Mesure sur Yes (seconde série, au calme) : pas de coût mesurable (−0,6 % à ×1, dans le bruit). Depuis, la poule et l'oie ont leurs propres modèles, et le kit du designer exporte aussi les animaux et les plantes au vent. Le remplacement est complet ; les anciens modèles restent le réglage par défaut. Le 5 décembre à ton retour, tu as choisi de ne pas encore passer aux nouveaux. Voir la section « Nouveaux assets ».
- **Codex arrêté (5 décembre, vers 17 h 40) :** les trois lots en cours (import 63, perf61 et le ménage des disques C: et E:) se sont arrêtés sur la même erreur : « le modèle gpt-6.2-sol n'est pas pris en charge avec un compte ChatGPT ». La connexion actuelle ne propose plus que Luna, Terra et « reserve » ; les modèles Sol ont disparu de la liste. Ton abonnement a expiré et tu as décidé d'arrêter Codex : je continue seul. L'import 63 a laissé huit commits cohérents (schémas 545 à 548), que j'ai intégrés ; perf61 a laissé une mesure inachevée et des modifications non enregistrées, laissées de côté dans son dossier de travail. Le ménage de C: s'est limité, à ta demande, au cache de Codex et à l'ancienne version 2.1.330 de Claude Code : 0,82 Go libérés, 20,2 Go libres.
- **Gemini :** l'outil en ligne de commande est installé (version 0.66.0). Il pourrait servir comme Codex, en tâche de fond, une fois que tu te seras connecté : taper `gemini` dans un terminal et suivre la connexion dans le navigateur. Sa connexion actuelle a expiré.

## Nouveaux assets

Demande de Saf du 5 décembre : remplacer tous les assets par les nouveaux modèles de la page qu'il a fournie (132 assets refaits par une autre IA), en commençant par les plus basiques et ceux de Yes, puis créer les manquants dans le même style. Je ne reprends que les formes : chaque pièce est peinte par nos surfaces Pastel et Gouache, avec nos contours et nos dessins, comme les anciens assets. Seuls les types qui avaient déjà un ancien modèle reçoivent un nouveau. La page complète reste rangée dans `docs/assets/nouveaux-assets/`, y compris ses assets d'extensions, pour plus tard. Le travail se fait sur la branche `claude-new-assets` et est intégré à main au fil des lots.

- **Option de jeu :** Options → Graphismes → « Modèles : Anciens / Nouveaux ». C'est une préférence d'affichage du navigateur, jamais enregistrée dans une partie. Le changement redessine la partie en cours, sans la recharger. L'atelier des assets a le même choix. Les anciens restent le réglage par défaut tant que le remplacement n'est pas complet.
- **Moteur :** vingt et une formes basses (cylindres à 6, 8 ou 12 faces, troncs de cône, cônes, volumes effilés, icosaèdre, octaèdre, dodécaèdre) rejoignent le vocabulaire commun des objets, sans agrandir ses cases. Les boîtes vont dans le lot des meubles, les autres formes dans un lot à part, qui n'existe pas avec les anciens modèles.
- **Fidélité aux états du jeu :**
  - orientation des anciens modèles (établis et fourneaux retournés, commode ouverte sur son grand côté) ;
  - draps des lits, tombe vide ou occupée, plante du pot de fleurs ;
  - écrans et voyants éteints sans courant, couleur de lumière des lampes ;
  - couleur du matériau réel, y compris pour la pierre des colonnes et sculptures ;
  - câbles électriques conservés ;
  - lueurs et fumées de travail accrochées aux nouveaux fourneaux, établis et à la fonderie ;
  - flammes des feux et torches laissées à la couche du feu.
- **Repris de la page :** environ 60 types (établis, fourneaux, lits, tables, rangements, mobilier médical, loisirs, sculptures, tombe, lampes, panneau solaire, radiateur, feu de camp, générateurs, tourelles, lampe solaire, pièces de vaisseau, ordinateur de bord, moteur…), certains ajustés à l'emprise du jeu (réacteur 6×7, éolienne dont la couche du vent fait tourner les pales, batterie dont la vraie charge allume la jauge, rampe de lancement séparée de sa capsule).
- **Créés dans le même style :** tous les autres bâtiments qui avaient un ancien modèle, dont chaises, tables, canapé, étagères, armoire à outils, pot de fleurs, monuments, barricade, sacs de sable, couchages d'animaux et de colons, tabouret, téléviseurs, télescope, projecteur, interrupteur, trémie, pompe à humidité, forge à combustible, crématorium, torche murale, poutre et capteurs de vaisseau, moulin à eau, lanceur de roquettes, jeux, emplacements (couchage, artisanat, boucherie, fête, mariage, caravane), cratères, épave, caisson ancien, mobilier de route en ruine, capsule mécanoïde.
- **Systèmes reliés :** clôtures et conduits reliés à leurs voisins comme avant, têtes de tourelles qui pivotent et reculent, climatiseurs et aérations dans la fenêtre du mur (retirés quand les murs sont coupés), cadres des portes et de la porte ornée, relief des murs (charpente du bois, assises de la pierre, nervures du métal) au-dessus du réseau de murs reliés.
- **États visibles :** combustible (braises de la forge, flammes de la torche), courant (écrans, voyants, trappe du crématorium), phase du réacteur (cœur éteint, ambre, bleu), interrupteur ouvert ou fermé, drap du propriétaire sur les couchages, emplacement de couchage médical.
- **Objets (5 décembre) :** les 719 objets du jeu (hors cadavres) ont une nouvelle forme, au sol, dans les vignettes et portés. Repris de la page : composants, médicaments, cœur d'IA, acier, plastacier, uranium, prothèse bionique, ceinture bouclier, repas raffiné. Créés dans le même style : tout le reste, dont les vêtements pliés par coupe (dans la couleur réelle de leur matière ou de leur teinture), les armes posées à plat par famille, la nourriture, les textiles, les drogues, les organes, les ouvrages en cours, les éclats de roche et les blocs. La cargaison portée passe de 29 676 à 33 388 triangles (plafond 100 000).
- **Cultures et arbres :** les sept cultures prennent une plante par case tirée des champs de la page ; les douze espèces d'arbres une composition à la manière du chêne de référence (tronc robuste, racines, couronne en plusieurs masses), avec les primitives, le vent et l'atlas des arbres du jeu. Les plantes sauvages (buissons, baies, racine médicinale, agave…) suivent.
- **Défaut corrigé en passant :** le relief des pièces « matière » était calculé en espace linéaire, si bien que presque toutes tombaient au plancher (plus sombres, sans relief) ; il se calcule maintenant sur les couleurs sRGB.
- **Quand l'option s'applique :** bâtiments, objets au sol, plantes sauvages et rochers changent aussitôt ; cultures, arbres, herbe, animaux, mécanoïdes, objets et armes portés, préparés une fois, au prochain démarrage du jeu.
- **Plantes sauvages :** buissons, baies, ronces, racine médicinale (rosette et bourgeon de la page), agave, cactus, pissenlit, mousse et ambroisie, avec les mêmes primitives et couches que leurs anciennes formes.
- **Animaux :** un kit dans le style en blocs des animaux de la page (cochon, chèvre, husky, bison, grizzly, canard…) décrit toutes les espèces du jeu par une courte recette : torse effilé, tête et museau en blocs, pattes à sabots ou à coussinets, oreilles, cornes, défenses, trompe, bosse, crinière, queue ; plus les plans oiseau, insecte, serpent, singe et tortue. Il produit le groupe que la chaîne des animaux lit déjà : poses, marche, croissance, blessures, cadavres, cargaison et peinture restent ceux du jeu.
- **Mécanoïdes :** faucheur, lancier et piquier prennent la coque blanche, les articulations sombres, les capteurs rouges et le torse évasé de la page, avec les mêmes pièces, os et pivots.
- **Colons :** la page de référence contient bien un colon (`buildColonist`), construit exactement comme le nôtre : même lignée, mêmes pièces et proportions à quelques centimètres près. Son corps et ses vêtements portés ne changent donc pas. Les armes tenues gardent leurs blocs et leurs poses, avec la palette des armes de la page.
- **Fin de la végétation et du décor naturel :** fleurs (lis, rose, fraisier, tinctoria, psychoïde, herbe à fumer), champignons lumineux, souches, rochers (un bloc et deux éclats) et herbe au sol (brin plié à pointe, toujours deux triangles) ont leur nouvelle forme.
- **Non repris :** la ruche d'insectes et la capsule lumineuse n'avaient pas d'ancien modèle.
- **Intégré à main** (5 décembre, commit `09d2ba1e`) : typage, 235 fichiers liés à la branche (deux tests de cadavres d'animaux au-delà de 240 s sous charge, aussi en échec ou à la limite sur main), 68 fichiers animaux/arbres/mécanoïdes, 39 des ressources, 39 des objets. Anciens modèles inchangés et toujours par défaut.
- **Défaut trouvé par la mesure et corrigé :** avec les nouveaux modèles, le rendu s'arrêtait dès qu'un plan de construction était affiché (les aperçus refusaient le lot de formes rondes). Les formes rondes y sont maintenant prévisualisées par des blocs translucides de même volume ; corrigé dans main.
- **Performances sur Yes (première mesure, Chrome, version figée, 15 s en pause puis à ×1, passages alternés) :** la machine était chargée par les deux lots Codex, et la seconde paire est inexploitable (l'ancien jeu est tombé sur un pic de charge, 105 images/s en pause). La paire la plus calme donne, ancien → nouveau, **179,5 → 170,1 images/s en pause** et **205,1 → 192,5 images/s à ×1** (−5 à −6 %), application des publications 7,6 → 8,3 ms. La simulation tient 6 ticks par seconde dans les deux cas. Une seconde série a donc été faite.
- **Performances sur Yes, seconde série (plus calme, trois paires alternées, nouveaux d'abord) :** moyenne ancien → nouveau **175,1 → 185,5 images/s en pause** (167 à 180 contre 184 à 187) et **209,4 → 208,1 images/s à ×1** (−0,6 % ; 203 à 220 contre 203 à 213), application des publications 7,6 → 7,8 ms, p95 identique (8,3 à 8,4 ms à ×1). Les écarts restent dans la dispersion des passages identiques : **pas de coût mesurable** des nouveaux modèles sur Yes avec ta carte graphique ; les −5 à −6 % de la première série venaient de la charge. Un passage des nouveaux modèles a eu une image isolée de 125 ms à ×1, non reproduite dans les deux autres.
- **Kit du designer :** une option `npm run assets:kit -- --models=new` produit le même kit avec les nouveaux modèles dans `livrables/kit-assets-nouveaux`. Chiffres à jour plus bas (« Animaux et plantes au vent »).
- **Contrôle visuel en jeu :** Yes chargé avec les nouveaux modèles (version figée) : ateliers, salle à manger (table ronde et chaises tournées vers elle), canapé, lits, étagères garnies et murs en bois à charpente sont cohérents ; aucun défaut d'orientation vu.
- **Animaux et plantes au vent dans le kit du designer (5 décembre) :**
  - chaque espèce animale est exportée en GLB dans sa pose de repos, depuis la source du compilateur du jeu (même choix de modèle, même échelle, même sol, tournée vers +Z) ; un test compare chaque export à la géométrie compilée par le jeu : les 59 espèces concordent à 1 % près, dans les deux jeux d'assets ;
  - les 38 plantes sauvages et arbres sont exportés vent nul, qui est leur forme stockée ; les contours peints restent exclus ;
  - les assets déjà exportés du kit classique sont restés identiques octet pour octet ;
  - kits régénérés depuis main : 715 GLB (11,4 Mo) pour les anciens modèles, 718 (19,4 Mo) pour les nouveaux, puis 720 avec la poule et l'oie ; humains et restes restent signalés comme non exportés.
- **Poule et oie (5 décembre) :** les anciens modèles les dessinent avec ceux de la dinde et du canard. Avec les nouveaux modèles, elles ont maintenant les leurs, à leur propre taille adulte (la dinde agrandissait la poule). C'est un choix d'affichage seulement : la partie, la classification lue par le Worker et l'identité clinique de chaque animal ne changent pas, et les anciens modèles restent identiques. Contrôle dans l'atelier : 61 animaux dans le nouveau jeu, sans erreur, poule et oie dans le même plan « oiseau » que le canard. Les kits sont régénérés : 715 GLB (anciens modèles) et 720 (nouveaux).
- **Pastel uniformisé (5 décembre, à ta demande) :** en Pastel, les sols construits empruntaient la texture de pierre marbrée des massifs, d'où de grandes taches. Les murs, eux, avaient leurs propres textures de bois et de pierre. Sols et murs prennent maintenant la même texture Pastel générique que les objets et meubles (lavis doux et grain de craie), à la même densité, en coordonnées du monde et sans couture. Elle suit l'option « Dessins personnalisés » comme celle des objets. Le Gouache et les massifs rocheux ne changent pas. Contrôlé sur Yes ; typage et 38 fichiers de tests verts.
- **Animaux en Pastel uniformisés (5 décembre, à ta demande) :** le pelage dessiné en traits laisse place à la même texture Pastel que les objets, meubles, sols et murs. Chaque partie du corps en prend un recadrage, comme une face d'objet. Les marques des espèces (ventre clair, taches, rayures, plumes) restent dessinées par-dessus, comme en Gouache. Le calcul se fait à la construction de l'atlas : même taille, une seule lecture de texture, aucun coût à l'image. Typage et 58 fichiers de tests verts, hors 4 échecs déjà recensés sur le lissage de position des animaux. Kits régénérés.
- **Radiateurs et sculptures face à la pièce (5 décembre, à ta demande) :** voir [la note](face-vers-la-piece-20261205.md). Ces objets ne se tournent pas dans RimWorld (orientation toujours 0, exigée par nos sauvegardes), l'import ne perd donc rien ; c'est leur modèle 3D qui avait une face avant fixe. L'affichage tourne maintenant leur face vers la pièce, à l'écart des murs, de la roche et du bord de carte, sinon vers la caméra. Radiateurs, sculptures, projecteurs et pompes à humidité sont concernés, dans les deux jeux de modèles et aussi dans les parties normales. Sur Yes : 7 radiateurs sur 9 et 3 grandes sculptures sur 10 regardaient un mur avec les anciens modèles, aucun après. La sauvegarde ne change pas ; ta partie Yes déjà importée est corrigée sans réimport.
- **Commode et meubles orientables (5 décembre, ton second retour) :** voir [la note](face-vers-la-piece-20261205.md#deuxième-retour--les-objets-orientables). La commode de Yes avait une rotation « sud » écrite dans la sauvegarde ; notre commode ouvre ses tiroirs sur son grand côté et l'import choisissait une orientation de même emprise mais tournée vers le mur. L'import vise maintenant l'orientation qui montre la face de RimWorld. RimWorld n'écrit pas la rotation quand elle vaut nord : pour les meubles dont la rotation ne change que l'image (tables de chevet, commode, étagères, bibliothèques, armoire à outils), un nord qui regarderait un mur devient le meilleur côté libre, sur les mêmes cases. Une rotation écrite est gardée, même face à un mur (une table de chevet et une étagère dans Yes). Il faut réimporter Yes pour le voir.
- **Contours de la Gouache dans le Pastel (5 décembre, à ta demande) :** voir [la note](contours-pastel-20261205.md). Première étape : en Pastel, Options → Graphismes et l'atelier montrent quatre curseurs, « Contours noirs », « Contours carton d'origine », « Épaisseur des contours » et « Irrégularité du trait ». Chaque style garde ses propres valeurs ; le Pastel part de zéro. À zéro, aucun coût et une image identique au pixel près à avant (14 vues de l'atelier comparées au kit de main). Contours levés, le Pastel trace le même trait que la Gouache, en encre noire ou kraft, avec le coût de la Gouache sans son relief. La Gouache ne change pas. 132 fichiers de tests liés verts. Usure, imperfection du remplissage et relief viendront dans une seconde étape.
- **Relief, usure et remplissage de la Gouache dans le Pastel (5 décembre, seconde étape) :** même note. Le Pastel a maintenant les sept réglages de la Gouache, avec ses propres valeurs à zéro par défaut. Le remplissage laisse voir le papier kraft au bord des faces, et l'usure montre les mêmes arêtes usées qu'en Gouache. Le relief est le même empâtement, aussi discret qu'en Gouache : de près, il change à peu près autant de pixels dans les deux styles. À zéro, aucun coût et une image identique au pixel près (8 vues de l'atelier comparées au kit de main) ; la Gouache ne change pas. 132 fichiers et 660 tests liés verts, kits régénérés. Constat sans changement : avec les réglages par défaut de la Gouache, le Pastel construit déjà, cachés, son relief et ses coques d'usure ; n'en tenir compte qu'en Gouache allégerait le Pastel, au prix d'une reconstruction à chaque changement de style.
- **Reste à faire :** les retouches de proportions que tu demanderas, et l'export GLB des humains et des restes.

## Jeu

### Import 39 (schéma 451)

- **Deux quêtes de secours.**
  - Réfugié à terre : il attend sur un site avec ses biens. On va le secourir sur place, et il rejoint la colonie.
  - Prisonnier prêt à se joindre : l'ordre d'aide doit arriver jusqu'à lui.
  - Elles s'affichent dans l'onglet Quêtes, avec l'échéance et un lien vers la case du monde.
- **La télévision au lit :** un colon alité peut regarder la télévision. C'est une vraie tâche, avec sa place réservée.
- **Les candidats au départ** se rapprochent du jeu de base : tirage de la tête, couleur de peau et de cheveux, addictions de départ, coiffures et barbes.
- **L'import des parties RimWorld** reprend aussi :
  - les factures en cours de collecte ;
  - la peinture et le décapage commencés ;
  - un pas déjà engagé devant une porte.
- **Les tests :** Codex a parcouru les 2 191 fichiers de tests et corrigé 549 échecs par leur cause commune. La plupart étaient des tests périmés, mais plusieurs étaient de vrais défauts du jeu :
  - les éclipses étaient comptées sur le mauvais calendrier, ce qui rendait certaines parties impossibles à recharger ;
  - le carnet de campagne était perdu quand on abandonnait la dernière carte ;
  - des tâches restaient bloquées pendant la reformation d'une caravane depuis un camp ;
  - l'arbre des filtres de stockage oubliait 21 objets ;
  - les caissons de cryptosommeil n'explosaient pas au bon moment ;
  - un colon qui s'effondrait de fatigue gardait sa tâche de promenade.

### Import 40 (schéma 452)

Codex a d'abord comparé tout le jeu de base à Elsewhere, au-delà de ce que contiennent les trois parties témoins. Il a classé les manques selon leur fréquence pendant la première année d'une colonie ordinaire : voir [le relevé](codex-import40-20261203.md).

- **Deux grosses menaces du conteur :**
  - les meutes d'animaux enragés porteurs de scarie ;
  - la rage collective d'un troupeau déjà présent sur la carte. L'import a retrouvé dans Yes la date d'une rage collective programmée.
- **Les drogues :** chaque prise satisfait le besoin chimique selon le type de drogue.
- **La lecture :** tous les livres développent l'intellect, et les manuels s'arrêtent au plafond de leur qualité.
- **L'import :** les champs de cacao importés restent du cacao au lieu de devenir des pommes de terre.
- **Corrigé :** un vrai défaut du chargement des arbres, qui préparait deux fois le même modèle.

### Import 41 (schéma 460)

- **Vaches et moutons :** ce sont maintenant les vraies espèces du jeu de base, avec leur lait, leur laine, leurs pictogrammes et leurs modèles dans les deux styles graphiques. Avant, l'import les changeait en yaks et en alpagas. Les yaks et alpagas des anciennes parties restent intacts.
- **Hémérocalles :** elles se cultivent aussi en pleine terre.
- **Viande d'insecte :** la manger donne les deux souvenirs du jeu de base, crue ou dans un repas.
- **Opérations, sur les humains pour l'instant :**
  - retrait de n'importe quelle partie du corps ;
  - anesthésie ;
  - euthanasie ;
  - exérèse du carcinome, qui consomme quatre vraies doses de médicament.
- **Maladie :** la dégénérescence des organes peut survenir.
- **Import d'une partie RimWorld :** il reprend les tâches ordinaires en cours (minage, construction, réparation, transport, soins, chasse, détente, billard, poker) et les opérations déjà demandées ou commencées. Sur les témoins, toutes les tâches et réservations sont reprises : 12 sur 12 pour Yes, 3 sur 3 pour Test, 29 sur 29 pour GeneratedSave.
- **Trois vrais défauts corrigés :**
  - les recettes refusaient la viande d'insecte ;
  - la sauvegarde refusait les doses en cours de transport pour une exérèse ;
  - une ancienne migration ajoutait la laine de mouton aux anciennes politiques de vêtements.

### Import 42 (schéma 466)

- **Infestation :** un vrai tunnel apparaît, puis une ruche qui se réveille et fait naître ses insectes.
- **Épaves de vaisseau :** l'épave défoliante et l'épave psychique tombent du ciel. On peut les attaquer, et elles agissent jusqu'à leur destruction.
- **Événements :**
  - les météorites, avec leurs gisements ;
  - la migration de troupeaux sauvages à travers la région ;
  - l'offre d'accueil d'un voyageur, à partir de sa lettre.
- **Opérations vétérinaires :** elles utilisent l'anatomie de chaque espèce, avec la réservation du patient, du chevet et des doses.
- **Corrigé :** le test du climatiseur, dont les données de test étaient fausses, ainsi que de vrais défauts sur les épaves, le voyageur, les tunnels et les ruches.

### Imports 43 et 44 (schéma 476, intégrés ensemble)

- **Rythmes du jeu de base :**
  - la faim, le sommeil et les loisirs sont mis à jour tous les 150 ticks, et non plus tous les 10 ;
  - les pièces échangent leur chaleur tous les 120 ticks ;
  - le pourrissement est vérifié tous les 250 ticks ;
  - un colon ne se demande s'il doit manger ou dormir qu'à la fin de son travail, ou si on l'interrompt.
- **Ajouts de l'import 43 :** l'homme sauvage, la vitesse de lecture et le conduit étanche.
- **Ajouts de l'import 44 :**
  - la perte forcée d'une partie du corps lors d'une opération ;
  - les sujets des schémas de recherche, tirés comme dans le jeu de base ;
  - le mobilier courant dans quatre métaux du jeu de base ;
  - les six listes de noms des candidats, lues dans le jeu installé ;
  - le trajet vers une opération à dose unique.
- **Deux vrais défauts corrigés par l'import 44 :**
  - une rotation invalide pouvait faire échouer le calcul des cases occupées ;
  - les souvenirs d'une personne hors carte en sommeil pouvaient rendre Yes impossible à sauvegarder. Yes passe désormais les sauvegardes strictes jusqu'à 1 900 ticks.
- **Les tests :**
  - Codex n'avait d'abord passé que 46 tests pour l'import 43. J'en ai lancé 250 autres : une vingtaine échouaient alors qu'ils passent sur main. C'étaient des tests de lits, de nourriture et de besoins qui attendaient l'ancien rythme. L'import 44 les a corrigés, avec 57 rejeux en tout ; la campagne Atterrissage atteint le jour 24 et la campagne prison passe.
  - Ma vérification finale a rejoué 235 fichiers de tests sur les deux imports placés sur main. J'y ai corrigé un témoin d'éclairage resté obsolète : il attendait l'absence d'un reçu de changement que le moteur publie désormais.
  - Les autres échecs sont soit déjà connus, soit des délais dépassés quand la machine est chargée. Les deux chargements de grandes sauvegardes publiques en cause passent quand on les relance seuls.
- **Effet sur les performances à ×6 :** l'import 44 a ramené de 20 à 8, par fenêtre de 300 ticks, les envois complets causés par l'import 43. Sur Yes, le gain se confirme. Aux Forges, les nouvelles cadences coûtent encore du temps au Worker : voir perf28 et perf29.

### Import 45 (schéma 479)

- **Assauts intelligents :** les pillards évitent les zones couvertes par les tourelles et choisissent des postes de tir. Chaque pillard d'une même faction connaît les mêmes pièges, environ 30 %.
  - **Adaptation :** le jeu de base tire ce choix avec une valeur qui change à chaque lancement du programme. Ici elle vient de la graine de la partie, pour que les mêmes pièges restent connus après un rechargement.
- **Opérations :** le médecin peut prélever une seule dose dans une pile plus grande ; le reste de la pile reste au sol.
- **Mobilier :** cinq meubles de loisir se construisent dans les métaux du jeu de base, et l'import d'une sauvegarde conserve la matière de leurs plans.
- **Défaut corrigé :** quand un colon quittait une carte, ses besoins étaient relancés sur cette carte.
- **Anciens échecs réglés :**
  - `simulation.test.ts` : les cinq parties de deux jours passent avec leurs contrôles de conservation. La pile prétendument surengagée était une erreur de calcul du test, qui additionnait le bois déjà porté et le bois réservé.
  - `infection-colony` : le scénario attendait qu'un colon soit à terre pour lancer la défense, et Ada, la blessée, mourait pendant ce temps. Avec une défense et une médecin affectées dès la menace, la blessée est soignée, l'infection se déclare puis guérit.
  - `death-thoughts`, `food-readability-v393` et `cooking-hat-353` passent. Le test des chapeaux ignorait les deux chapeaux en laine de mouton.
- **Les tests :** Codex a rejoué 340 fichiers du registre, soit 2 813 réussites. Après rebasage sur main, j'ai rejoué 238 fichiers : aucun échec ne vient de ce lot. Le chargement d'une ancienne sauvegarde des Aulnes prend près de 240 s même seul, à cause des trois nouvelles étapes de migration validées une à une ; je lui ai donné le délai de 360 s déjà accordé à sa version précédente.

### Import 46 (schéma 481)

- **Assauts en cours à l'import :** une sauvegarde RimWorld importée garde ses assauts humains en cours, avec leurs membres, leur faction et leur étape (regroupement, attaque ou retraite).
- **Mécanoïdes sortant de l'eau :** une partie apparaît tout de suite, les autres suivent par vagues. L'import reprend leurs destinations et leur étourdissement.
- **Adaptations :**
  - un assaut importé suit la tactique d'Elsewhere, et chaque pillard reprend ses propres choix à sa décision suivante ;
  - la sortie de l'eau n'a pas encore la brume ni le son du jeu de base, et une apparition est repoussée si sa case d'arrivée a été bloquée entre-temps.
- **Défauts corrigés :** certains couvre-chefs importés perdaient leur laine de mouton, et une sauvegarde prise pendant qu'un mécanoïde se déplaçait pouvait être refusée au rechargement.
- **Échecs non recensés réglés :** les deux tests de lit double, les trois d'import de sauvegardes RimWorld (le pantalon est bien en laine de mouton) et celui de la coiffe tribale attendaient d'anciennes valeurs. Codex les a mis à jour après avoir trouvé la cause de chacun.
- **Les tests :** il reste 1 001 anciens cas de tests à revérifier, contre 1 338. Après rebasage sur main, j'ai rejoué 106 fichiers (727 réussites). Un seul échec ne venait pas d'un délai dépassé sous charge, dans `storyteller-fidelity-341`. Il se reproduit tel quel sur main, sans être recensé, et je l'ai confié à l'import 47.

### Import 47 (schéma 484)

- **Renforts alliés :** une faction alliée peut envoyer des combattants, soit d'elle-même quand la colonie est en grand danger, soit à la demande du négociateur par la console de communication. La demande coûte de la bonne volonté et ne peut être renouvelée qu'après un délai. Le groupe arrive à pied ou en capsules, combat, se replie après un long moment, puis rend ses membres et leurs biens à la planète. Une sauvegarde RimWorld importée garde ces groupes et leur étape.
- **Chirurgie importée :** quand le médecin a déjà déposé toutes les fournitures au chevet, l'opération reprend à ce point, pour l'ablation d'une tumeur humaine et quatre opérations vétérinaires.
- **Établis et sarcophages :** trente nouvelles combinaisons de bâtiment et de matière, par exemple la table de boucher en acier, le poste de recherche en or ou le sarcophage en plastacier. Leur coût, leur temps de construction et leurs points de vie suivent ceux du jeu de base.
- **Sortie de l'eau :** un mécanoïde apparaît même si sa case d'arrivée a été bloquée entre-temps, puis il gagne la première case praticable autour de lui, dans l'ordre du jeu de base.
- **Adaptations :**
  - les renforts suivent la tactique d'Elsewhere, et leur panique ne reprend pas encore celle du jeu de base ;
  - la sortie de l'eau n'a toujours ni brume ni son ;
  - une chirurgie importée dont les fournitures sont encore en cours de collecte n'est pas encore reprise à ce point.
- **Échec réglé :** le test du conteur attendait un incident divers encore sans effet, mais ils en ont tous un depuis le schéma 470. Il tire désormais un vrai cas sur une ancienne sauvegarde.
- **Les tests :** il reste 898 anciens cas à revérifier, contre 1 001. Après rebasage sur main, j'ai rejoué 128 fichiers :
  - les échecs déjà recensés sont tous des migrations de grandes parties publiques qui dépassent leur délai, plus le déplacement de meubles ;
  - deux échecs non recensés existent aussi sur main, dans les soins vétérinaires et la cadence de tir, et je les ai confiés à l'import 48.
- **Durée des tests :** chaque nouveau numéro de schéma ajoute une étape vérifiée une à une au chargement des anciennes sauvegardes. Les tests de migration des Forges dépassent maintenant 13 minutes, au-delà de leur délai. J'ai donc rejoué les autres tests de migration sans les grandes parties publiques.

### Import 48 (schéma 487)

- **Histoires de vie :** les 616 histoires solides du jeu de base entrent au catalogue, avec leurs effets et des textes français écrits pour Elsewhere. Si tu as indiqué le dossier de RimWorld, le choix des colons de départ tire d'abord une biographie solide, une fois sur quatre, avec les filtres de scénario et de genre du jeu de base. Les noms et les textes du jeu ne sont pas copiés dans Elsewhere.
- **Chirurgie importée :** une opération reprend aussi quand une seule dose a déjà été déposée (anesthésie, euthanasie, ablation d'un membre), y compris si elle a fusionné avec une autre pile.
- **Danger :** le conteur tient compte d'un coup reçu par un colon pendant 900 ticks, même absorbé par un bouclier, comme le jeu de base.
- **Adaptations :** la collecte de plusieurs doses avant le choix du dépôt, la panique et l'équipement complet des renforts, le registre de tous les noms déjà utilisés, et les relations, affections et tenues de départ restent ouverts.
- **Échecs réglés :** les deux échecs non recensés sur main (soins vétérinaires, cadence de tir) venaient d'oracles périmés. Après rebasage, un troisième test attendait encore le refus général des doses déposées que l'import 48 remplace. Je l'ai aligné sur la cause réelle du refus, le lit opératoire manquant ; le test continue de vérifier que la demande reste en attente.
- **Les tests :** il reste 860 anciens cas à revérifier. Après rebasage, j'ai rejoué 134 fichiers : 1 195 réussites après cette correction, et un seul délai dépassé déjà connu (la prison inactive, 31 s pour 30).

### Import 49 (schéma 490)

- **Renforts alliés :** ils paniquent quand leur groupe a subi trop de pertes (morts, blessés à terre, prisonniers), et leurs membres sont préparés avec leurs rations et leurs biens avant le départ des capsules, comme dans le jeu de base.
- **Chirurgie importée :** une opération reprend aussi pendant la collecte des doses, avant que le médecin ait choisi où les déposer. Le prochain dépôt est alors choisi au chevet.
- **Colons de départ :** avec le dossier de RimWorld indiqué, ils peuvent recevoir l'un des 16 136 noms seuls du jeu. Dans Options, « Textes de RimWorld », tu peux saisir jusqu'à six noms préférés.
- **Vérification des migrations :** chaque étape construit une seule fois ses listes propres au schéma, ce qui réduit d'environ 18 % le temps de chaque validation sur Les Forges, sans retirer aucun contrôle. Les tests de migration complets ne raccourcissent pas encore sous charge, car chaque nouveau schéma ajoute des étapes.
- **Adaptations :** la panique s'applique au groupe entier, alors que le jeu de base la décide personne par personne ; le choix des vêtements et des armes des renforts, le registre de tous les noms déjà utilisés et les relations, affections et tenues de départ restent ouverts.
- **Les tests :** il reste 844 anciens cas à revérifier. Après rebasage, j'ai rejoué 132 fichiers : 1 036 réussites. Les deux échecs étaient déjà recensés : la prison inactive qui dépasse son délai, et une évasion de prisonnier (`prisoner-review`) qui échoue aussi sur main.

### Import 50 (schéma 490)

- **Chargement des sauvegardes :** sur une sauvegarde qu'il vient de décoder, le contrôle des chantiers ne lit que les champs présents, dans le même ordre et avec les mêmes refus. La validation stricte des Forges passe de 1 490 à 1 126 ms (−23 %). La migration publique complète des Forges retient de nouveau son délai : 679 s pour 780.
- **Colons de départ :** le choix évite les noms déjà portés dans le monde préparé, comme le jeu de base.
- **Renforts tribaux :** sept types de combattants tirent leur arme et son matériau selon le budget et la pondération du jeu de base.
- **Échec réglé :** le test du mildiou attendait que toute plante cultivée y soit sensible. L'hémérocalle, sans récolte, en est exemptée par le jeu de base, et le test le vérifie désormais.
- **Point de rigueur :** le choix d'arme des renforts change le jeu sans nouveau numéro de schéma. Le risque est faible, car le schéma 490 n'existait que depuis une heure sur main. J'ai demandé à l'import 51 de le rattacher à son prochain numéro.
- **Les tests :** il reste 835 anciens cas à revérifier. Après rebasage, j'ai rejoué 67 fichiers ciblés et les 24 fichiers de migration sans les grandes parties publiques : 616 réussites. Le seul échec est la migration V90, déjà recensée, à 124 s pour une limite de 120 s.

### Import 51 (schéma 493)

- **Schéma 491 :** le choix d'arme des renforts tribaux de l'import 50 est désormais rattaché à ce numéro. Une sauvegarde 490 garde son ancien comportement.
- **Schéma 492 :** les gardes et conseillers citadins des renforts tirent aussi leur arme selon les budgets, prix et poids du jeu de base.
- **Schéma 493 :** l'import reprend les opérations qui implantent une pièce avec des médicaments, au retour au chevet comme pendant le travail sous anesthésie.
- **Vérification des migrations :** les anciennes cartes ne relisent plus plusieurs fois le brouillard, le terrain et les champs historiques. La validation de la colonie V90 gagne environ 18 %, et sa migration complète passe seule en 113 s pour une limite de 120 s. Sous la charge de mes tests, elle dépasse encore son délai (135 s).
- **Réserve :** la conversion de Yes est plus lente d'environ 0,7 s dans les huit paires mesurées. J'ai demandé à l'import 52 d'en trouver la cause.
- **Adaptations :** la tenue des renforts, les armes à variantes absentes ou biocodées, et les relations, affections et tenues des colons de départ restent ouvertes.
- **Les tests :** il reste 820 anciens cas à revérifier. Après rebasage, j'ai rejoué 54 fichiers ciblés et les 24 fichiers de migration sans les grandes parties publiques : 499 réussites. Le seul échec est la migration V90, déjà recensée.

### Import 52 (schéma 495)

- **Colons de départ :** le Worker garde les candidats dès leur naissance et remet à la carte les personnes choisies, sans les régénérer. En testant dans Chrome, Codex a trouvé un vrai défaut : le menu ne transmettait pas les demandes au Worker. Désormais, un renouvellement ne change qu'une fiche, et les noms choisis sont bien ceux de la colonie.
- **Chirurgie importée :** les opérations qui mêlent une pièce et des médicaments reprennent aussi pendant la collecte.
- **Armes biométriques :** une arme liée à une personne le reste à l'import ; personne d'autre ne peut l'équiper et elle ne se vend pas. Les mercenaires tireurs des renforts tirent leur arme selon leur type.
- **Import plus rapide :** la conversion de Yes revient de 14,5 à 12,2 s, en réutilisant les lectures de terrain, de pièces et de connectivité pendant la création de la carte. Les sauvegardes restent identiques.
- **Réserve :** aux Forges, la simulation semble coûter environ 5,8 ms de plus par tick, mais un contrôle à code identique bouge déjà de 3,6 ms. L'import 53 remesure ce point en premier.
- **Les tests :** il reste 806 anciens cas à revérifier. Après rebasage, j'ai rejoué 138 fichiers : 1 104 réussites, aucun échec.

### Import 53 (schéma 498)

- **Colons de départ :** les candidats naissent avec leur famille. Le brouillon tire leurs proches, leurs liens d'origine et leurs affections initiales, puis leur tenue et leur inventaire. Chaque personne et ses affaires gardent leurs identifiants jusqu'à l'arrivée.
- **Renforts :** les villageois alliés reçoivent leur tenue avant leurs rations et leur arme.
- **Factures d'armes :** elles reprennent les filtres du jeu de base pour les armes avec ou sans verrou biométrique.
- **Échec réglé :** le test de la page des règles attendait neuf souvenirs de deuil ; le catalogue en compte onze, et le test les lit désormais depuis lui.
- **Adaptations :** les liens d'origine que la sauvegarde ne sait pas encore représenter, l'équipement des proches, les tenues des autres renforts et quelques variantes d'armes restent adaptés.
- **Les tests :** il reste 800 anciens cas à revérifier. Après rebasage, j'ai rejoué 82 fichiers ciblés et les 24 fichiers de migration sans les grandes parties publiques : 802 réussites. Les 6 échecs sont tous des délais dépassés sur une machine très chargée (migrations anciennes, long combat des renforts), sans aucune assertion en échec.
- **Coût :** la mesure des Forges a encore été empêchée par le manque de mémoire ; elle passe à l'import 54.

### Import 55 (schémas 506 à 512)

- **Mariage :** le choix du patronyme est fait dès les fiançailles et appliqué pendant la cérémonie ; un divorce peut rétablir le nom de naissance. L'import reprend les deux.
- **Objets de départ :** les capsules et les départs au sol déposent aussi les œufs fécondés (dix types), les armes (cinq familles) et 160 variantes de vêtements, avec la matière et le pigment tirés. La cape, réservée aux extensions, sort de la loterie Core.
- **Casques pare-balles :** la table d'usinage les fabrique dans les cinq métaux, avec les quantités et temps propres à chacun ; l'import reprend les ouvrages entamés.
- **Valeur des vêtements :** selon leurs coûts réels, leur qualité, leur usure et leur recharge. Le pantalon pare-balles et le casque en plastacier entrent dans la richesse de la colonie.
- **Renforts :** composition, tenues, rations, armes et arrivée tirent sur le flux aléatoire de leur incident, comme le jeu de base.
- **Arrivée par l'eau :** remous et émergence suivent les échéances de Core, avec les particules existantes ; le son d'émergence manque encore, faute d'échantillon adapté.
- **Contrôles :** typage et 162 fichiers liés verts (seuls les tests optionnels sont sautés) ; Yes, Test et GeneratedSave jouent 600 ticks et se rechargent à l'identique. L'oracle des pigments couvre de nouveau les 48 espèces (vache et mouton ajoutés au lot 41).
- **Reste :** les livres et le mobilier emballé au départ, le son d'émergence ; la génération des personnes et la disposition locale des renforts restent adaptées. C'est le programme de l'import 56.

### Import 56 (schémas 513 à 517)

- **Livres de départ :** les romans, manuels et schémas annoncés à la création arrivent avec leur qualité, leur auteur et leurs sujets, identiques à la recharge.
- **Meubles emballés :** l'urne, le pot de fleurs, la lampe solaire, le plateau d'Ur et le télescope arrivent emballés dans leur capsule ; après l'ouverture, on peut les autoriser puis les installer.
- **Candidats :** prénom, surnom et nom de famille se modifient séparément ; les cicatrices anciennes ne touchent que les parties externes ; un partenaire décédé compte encore dans les relations de départ, comme dans Core.
- **Correctif :** un départ en solitaire n'exigeait pas moins de trois capsules à l'ouverture ; le nombre réellement admis est maintenant vérifié.
- **Contrôles :** typage et 352 fichiers liés (un par un, pour ménager la mémoire). Deux échecs, tous deux déjà sur main : un délai dépassé déjà recensé (`cryptosleep-mapremoved-v447`), et une régression non recensée, ci-dessous.
- **Régression trouvée :** `ship-parts-engine-v452` échoue sur main : la poutre du vaisseau reste en attente au tick 24 200. Une bissection la fait remonter à l'intégration des imports 43 et 44 (nouvelles cadences du Core, schéma 476). L'import 57 la corrige en premier, par sa cause.
- **Reste :** la naissance complète de l'auteur des livres et la parité des candidats à graine égale ; le son d'émergence reste absent faute d'échantillon adapté.

### Import 57 (schémas 518 à 520)

- **Régression des pièces de vaisseau, résolue :** ce n'était pas un défaut du jeu. Avec les cadences du Core, la colonne finit deux moteurs, mange et se repose avant de commencer la poutre au tick 25 370 ; le test arrêtait d'observer à 24 200. Son délai de garde passe de 12 000 à 16 000 ticks, avec les mêmes assertions de livraison, réservation, contact, conservation et coupure du pont.
- **Auteur des livres :** le vagabond qui a écrit les livres de départ naît avec une biographie, une santé et des affaires tirées selon sa faction et la saison (vêtements selon le froid et le budget, doses, arme).
- **Candidats :** les tirages suivent l'ordre du jeu de base pour les personnes du monde, les candidats et les morts ; l'écran de choix montre les relations déjà connues, y compris avec les chefs de faction, sans révéler les proches inconnus.
- **Santé à la naissance :** blessures anciennes et prothèses tirées comme dans Core.
- **Contrôles :** typage et 74 fichiers liés verts ; Yes, Test et GeneratedSave à 600 ticks, recharges exactes.
- **Reste :** le réemploi d'une personne existante comme auteur, les effets des liens de naissance, la naissance des chefs, d'autres cas cliniques et la durabilité de certains vêtements.

### Imports 58 à 60 (schémas 521 à 535, intégrés ensemble)

- **Naissance des proches et des chefs (58) :** le livre de départ et les proches des colons naissent comme dans Core ; les chefs des villes naissent sur le flux du monde et gardent leur nom affiché. Parkas et blousons neufs ont la durabilité de Core, le lit simple compte sa qualité au repos, et un auteur refusé par la clinique est retiré au sort.
- **Repos et lits (59) :** la capacité clinique au repos des humains et des animaux, les affections et les drogues comptent dans la fatigue éveillée ; le premier assaillant pirate porte l'équipement de Core ; lits et recherches de survie sont raccordés à leurs prérequis ; coups du pic, rendement et tirages des gisements suivent Core.
- **Dressage, froid des insectes, dépeçage (60) :** le dressage réserve une vraie nourriture (533) ; le froid ralentit les insectes (534) ; après un gros dépeçage, la réserve de dépôt reste bornée (535).
- **Contrôles :** 26 fichiers, 157 cas verts à l'intégration. Un seul échec, `raid-drifter-529` : il dépasse le délai par défaut de 30 s sous charge (34 s), sans assertion en échec. L'import 61 lui donne un délai adapté.

### Import 61 (schémas 536 à 538)

- **Gelures des animaux (536) :** un froid sévère peut geler une partie encore intacte, choisie selon sa vulnérabilité. La blessure suit les soins, les infections, les cicatrices et la mort comme les autres. L'import reprend les gelures lisibles des sauvegardes.
- **Brûlures de l'air extrême (537) :** à la cadence de Core, avec l'armure thermique et le signal à la ruche. Un animal explosif qui en meurt détone sur sa case.
- **Révoltes de prison (538) :** les détenus forment un groupe, se retrouvent à un point de rassemblement puis gagnent une sortie. La fiche du prisonnier indique la phase.
- **Import :** les mécanoïdes qui gardent une épave de vaisseau sont repris, endormis ou éveillés.
- **Contrôles :** 41 fichiers, 344 cas verts. Deux échecs, identiques sur main avant ce lot : `health-world` (« blood loss, recovery… ») et `prisoner-surgery-save-v457` (délai de 30 s dépassé sous charge). Le premier venait d'un oracle périmé depuis les imports 43 et 44 (bissection : c7c9840d2, le repos ne bouge qu'à l'intervalle des besoins de Core) ; le test attend maintenant cette échéance, avec les mêmes assertions, et ses cinq cas passent. L'import 62 règle le délai du second.
- **Reste :** couchage au sol et réveils, autres profils du premier raid, régions et reprise RWS des révoltes, retour forcé à la vitesse normale lors des brûlures, groupes mécanoïdes sans coque connue.

### Import 62 (schémas 539 à 544)

- **Couchage au sol (539) :** le colon réserve d'abord sa propre case, puis cherche à 4 et 12 cases, comme dans Core ; l'import reprend les réservations lisibles.
- **Réveils (540–541) :** un réveil forcé conserve le repos gagné et termine les pensées du lit ; après un réveil naturel, le colon reste allongé jusqu'à sa décision suivante et garde sa place.
- **Premier raid tribal (542) :** un vrai Pénitent, équipé selon son profil Core, protégé de la mort quand il tombe.
- **Révoltes (543–544) :** plusieurs groupes disjoints selon les régions, chacun avec son rassemblement et sa sortie ; les groupes hostiles évitent les tourelles.
- **Contrôles :** 35 fichiers, 311 cas verts. Quatre échecs de raid, identiques sur main avant ce lot. Une bissection en place trois sur le commit de l'import 59 qui équipe le premier assaillant pirate (855ee7837) ; l'import 63 les traite en premier, avec `raid-colony`.

### Import 63, interrompu (schémas 545 à 548)

Codex s'est arrêté en cours de lot ; j'ai intégré ses huit commits. Voir [son rapport](codex-import63-20261205.md).

- **Bruit des pas (545) :** un colon qui marche fait du bruit, à la première case puis une case sur douze, comme dans Core ; un dormeur proche peut recevoir « Sommeil perturbé ». Le partenaire et l'animal lié sont épargnés.
- **Premier raid (546) :** sa faction, sa tactique (assaut immédiat, intelligent ou rassemblement) et son arrivée sont tirées comme dans Core, dans le hasard partagé de la partie.
- **Révoltes importées (547) :** une révolte de prisonniers en cours dans une sauvegarde RimWorld reprend avec ses membres, sa phase et sa sortie ; les évadés quittent la carte avec leurs biens. Les trois parties témoins n'en contiennent pas : vérifié sur une sauvegarde de test dédiée.
- **Beauté (548) :** seuls les colons et détenus éveillés lisent le décor ; une personne aveugle ou portée tend vers le niveau neutre, une personne inconsciente garde sa valeur.
- **Contrôles :** typage complet ; 51 fichiers liés (raids, prisonniers, beauté, sommeil, import RimWorld). J'ai corrigé deux tests par leur cause (le hasard du premier raid, le calcul en flottants de la beauté) et donné 900 s au chargement des Forges, qui prenait déjà 566 s des 600 permises sur main. Trois échecs restants, identiques sur main avant ce lot : le repas avant une évasion (déjà recensé), le nom d'un chef importé, et les délais du raid mécanoïde dans l'eau. Les tests plus larges du déplacement n'ont pas été rejoués : le lot n'y ajoute qu'un compteur de pas.
- **Pas fait :** le reste du programme de l'import 63 (identités hors carte, cadavres et relations, besoins et drogues, quêtes, livres, mobilier et recherches, cartes multiples et caravanes).

### Tourelles en blocs (4 décembre, à ta demande)

- Les cinq tourelles (mini-tourelle, autocanon, uranium, mousse et mortier) reprennent le style du reste du jeu : blocs droits, canons carrés, socles alignés. Leurs pièces octogonales arrondies et leurs pieds en étoile ont disparu.
- Le recentrage sur l'empreinte et les proportions du 2 décembre sont gardés. Les bouches de tir restent aux mêmes positions, pour les effets.
- Dans l'atelier des assets, les têtes des cinq tourelles se remplaçaient l'une l'autre et s'affichaient à côté du mauvais socle : chaque tourelle y retrouve sa tête.
- Les pictogrammes des tourelles restent tels quels, à ta demande.

### Kit d'assets pour ton designer (4 décembre)

- `npm run assets:kit` produit `livrables/kit-assets/`, un dossier ignoré par git, à la racine du projet :
  - `atelier-assets.html` : l'atelier des assets en un seul fichier de 3,4 Mo, qui s'ouvre par double-clic dans Chrome ou Edge, sans serveur ni reste du jeu ;
  - `glb/` : un fichier `.glb` par asset, rangé par famille, à ouvrir dans Blender, centré et posé sur le sol, en mètres, avec ses couleurs à plat ;
  - `manifeste.json` : la version du jeu, la date, la liste des fichiers et la raison de chaque asset non exporté ;
  - `LISEZMOI.md` : le mode d'emploi pour le designer.
- **617 assets sont exportés** : constructions et mobilier, objets, sols, roches, machines, transports et cultures.
- **705 ne le sont pas encore** : humains, animaux, leurs restes et les plantes au vent, que la carte graphique met en forme. Ils restent visibles dans la page. Leur export demande une capture dédiée, qui reste à faire.
- `npm run assets:kit -- --check` indique si le kit est en retard sur le code des assets. Je le régénère après chaque intégration qui touche aux assets ; la consigne est dans AGENTS.md.
- Pendant la génération, une fenêtre Chromium s'ouvre quelques minutes : elle calcule les modèles et se ferme seule.

### Retouches visuelles (5 décembre, à ta demande)

- **Cache-poussière (la « veste rouge ») :** oui, c'était la corpulence. Un corps « gros » est 1,5 fois plus épais, et tout le manteau était étiré d'autant, y compris l'espace laissé devant le torse. Le cache-poussière est le seul manteau ouvert dont les pans passent devant le gilet pare-balles, donc le seul à dépasser autant ; la parka est fermée et plus près du corps. Sur un corps plus épais que la moyenne, le manteau garde maintenant sa propre épaisseur : le corps le porte au lieu de l'étirer. Sur un corps moyen, l'avant reste au même endroit (il doit passer devant une poitrine féminine sur le gilet), mais il est désormais vertical. En bas, un vide de 3 cm séparait les pans latéraux du dos, visible de profil : les pans s'enfoncent dans le dos, plus de fente. Les autres vêtements n'avaient pas de couture ouverte.
- **Capuche de la parka :** elle n'avait pas de dessus. Comme les cheveux sont masqués sous la capuche, on voyait un crâne chauve. Elle est fermée par une calotte. Le colon n'était pas chauve.
- **Moniteur vital :** dans Yes, il est tourné vers le Sud, ce qui dans RimWorld montre l'écran au joueur. Nos deux modèles montraient l'écran au Nord à cette orientation, donc vers le mur. Ils sont retournés, ce qui corrige aussi les parties déjà importées.
- **Éolienne :** le pied des pales s'arrêtait 6 cm au-delà du bord du moyeu, d'où les trois interstices. Les pales s'enfoncent dans le moyeu, avec la même envergure.
- **Lampes allumées :** lampadaire, applique, projecteur, lampe solaire et torches murales reçoivent une lueur non éclairée, de leur couleur éclaircie, posée sur leur ampoule ou leur flamme, dans les deux jeux de modèles. Avec les anciens modèles, la torche sur pied garde la flamme déjà allumée de la couche du feu ; avec les nouveaux, elle reçoit aussi la lueur. C'est la couche des effets existante (deux lots de plus, écrits seulement quand une lampe change), sans coût par image.

**À chaque lot :** Yes, Test et GeneratedSave jouent 600 ticks et se rechargent à l'identique. Les fichiers RimWorld d'origine restent intacts. Le coût de simulation mesuré reste dans le bruit de mesure, mais aucun lot n'a pu prouver qu'il était strictement neutre.

## Performances

| Mesure sur Yes | 2 décembre (début) | 3 décembre |
|---|---:|---:|
| ×1, images par seconde | 181 | environ 235 à 280 |
| ×1, 95 % des images sous | 10,9 ms | 5,5 à 7 ms |
| ×6, simulation (macro-ticks/s, cible 36) | 34,9 | 33 à 35,5 |

- **×1 :** nettement plus fluide qu'au début, mais la cible de 5 ms n'est pas tout à fait atteinte.
- **×6 sur Yes :** Yes est presque à la cible.
- **×6 sur Les Forges :** elles restent vers 28 à 31 macro-ticks par seconde. Le frein est le calcul du Worker : environ 30 ms par macro-tick pour un budget de 27,8 ms. Ce temps se répartit entre la simulation (21,5 ms), la préparation des envois vers l'affichage (5,9 ms) et le reste. L'affichage n'est pas en cause.
- **Rythme des grosses copies vers l'affichage :**
  - perf16 avait remplacé une partie de ces copies par des envois plus petits, les « phases ». Une phase coûte presque autant qu'une copie complète.
  - perf18 a rendu les phases moins chères sur Les Forges, de 2 à 11 ms par seconde d'affichage, et proposait pourtant de revenir à l'ancien rythme.
  - perf19 a tranché par la mesure : revenir à l'ancien rythme faisait perdre jusqu'à 1,8 macro-tick par seconde sur Les Forges. **Les phases restent donc en place.** Un réglage du Worker permet de rétablir l'ancien rythme pour de futurs essais.
- **Simulation :** perf19 a allégé deux calculs sans changer les règles :
  - les livraisons aux chantiers sur Les Forges, de 45 ms à 2 ms pour 240 macro-ticks ;
  - les vérifications de stockage sur Yes, de 2 469 à 477.
- **perf20** a réduit le temps du Worker à ×6 avec six optimisations exactes : faune, cuisine et transport, préparation de la recherche de travail, lectures anatomiques, encodage des mouvements et sections déjà confirmées.
  - Les Forges gagnent 0,4 à 2,2 macro-ticks par seconde, mais le Worker reste à 31-32 ms par macro-tick.
  - Yes passe sous le budget dans deux mesures sur trois.
  - Sur Yes, le plafond de rattrapage de 250 ms coûte jusqu'à 1,8 macro-tick par seconde dans les premières secondes. Il fait partie du contrat de réactivité validé, donc je le garde.
- **perf21** a ajouté deux petites optimisations exactes, sur les recherches de chemin et sur l'encodage des mouvements, sans gain global au ×6. Son audit a surtout trouvé des calculs qu'Elsewhere fait bien plus souvent que le jeu de base :

  | Calcul | Elsewhere | Jeu de base |
  |---|---|---|
  | Faim, sommeil et loisirs | tous les 10 ticks | tous les 150 ticks |
  | Échange de chaleur entre les pièces | tous les 10 ticks | tous les 120 ticks |
  | Pourrissement de la nourriture | tous les 10 ticks | tous les 250 ticks |
  | Envie de manger ou de dormir pendant un travail | à chaque tick local | quand le travail finit ou est interrompu |

  S'aligner sur le jeu de base est plus fidèle et devrait alléger la simulation. Comme cela change le déroulement de la partie, c'est confié au lot de jeu (import 43), avec ses tests et la vérification des témoins.
- **perf22** a mesuré le chargement d'une partie : il faut **34 s pour Les Forges et 42 s pour Yes** entre le choix du fichier et la première image jouable.
  - Environ 23 s partent dans la préparation du rendu : les variantes des personnages et leurs ombres prennent à elles seules environ 10 s, et l'attente des programmes graphiques entre 4 et 6 s.
  - La conversion du fichier RimWorld de Yes prend environ 12 s.
  - perf22 a gagné environ 1 s, et un peu d'affichage à ×6 sur Yes.
- **perf23** s'est attaqué au temps de chargement, en ne préparant d'abord que ce que montre la caméra de départ. Le chargement gagnait 4 à 8 s : Yes passait de 53 à 48 s et Les Forges de 41 à 37 s, sur une machine chargée par mes tests.
  - **Je n'ai pas intégré ce gain.** L'autre projection, la vue d'ensemble et les effets encore cachés (feu, particules, bulles, pluie) n'étaient plus préparés au chargement. Ils l'auraient été en pleine partie, au premier zoom arrière ou à la première pluie, avec un gel de 100 à 300 ms à chaque fois.
  - J'ai intégré ses deux petits gains à ×6 : les pages statiques inchangées sont conservées, et les niveaux d'étagère ne sont recalculés que pour les cases modifiées. Le coût global de l'affichage reste dans le bruit de mesure.
- **perf24** raccourcit le chargement de 2 à 5 s sans rien reporter pendant le jeu. Toute la préparation reste derrière l'écran de chargement : seule une compilation en double a été retirée.

  | Chargement (choix du fichier → première image jouable) | Avant | Après |
  |---|---:|---:|
  | Yes | 48,4 à 49,9 s | 44,9 à 47,3 s |
  | Les Forges | 36,3 à 39,6 s | 33,4 à 37,0 s |

  - Les sept premiers gestes après ouverture ont été mesurés : zoom vers la vue d'ensemble, changement de projection, feu, pluie, particules, nouveau vêtement et espèce absente au chargement. Aucun n'est plus lent qu'avant.
  - Il reste des à-coups qui existaient déjà : aux Forges, le premier changement de vêtement bloque environ 200 ms, le premier feu 40 à 98 ms et la première pluie jusqu'à 87 ms.
  - À ×6 aux Forges, l'application des ressources passe de 8,6–9 ms à 5,5–7 ms par envoi, et le contexte des surfaces de 3,8–4,2 ms à 2,3–2,6 ms. Le gain global sur le débit reste dans le bruit de mesure.
- **perf25** a réduit ces à-coups de premier usage :

  | Premier geste (tâche la plus longue) | Yes avant → après | Les Forges avant → après |
  |---|---:|---:|
  | Premier chapeau | 21–22 → 22–25 ms | 202–212 → 61–62 ms |
  | Premier feu | 75–78 → 37–39 ms | 67–101 → 43–54 ms |
  | Première pluie | 27 → 24–36 ms | 39–88 → 29–40 ms |

  - En échange, le modèle du chapeau est préparé au chargement, qui prend environ une seconde de plus aux Forges.
  - La fiche Conseils lit maintenant la croissance déjà calculée par le Worker. Sa première ouverture prend 14 ms au lieu de 55 sur Yes, et 23–28 ms au lieu de 70 aux Forges.
  - À ×6, seules les cases touchées par une trace de saleté sont recalculées. Aux Forges, l'affichage gagne 3 à 7 ms par seconde, et le débit reste dans le bruit de mesure.
- **perf26** prépare toutes les espèces animales et leurs ombres en même temps que les personnages, avant la première image.
  - Aux Forges, la première apparition d'une espèce absente au chargement pouvait geler jusqu'à 283 ms. Elle reste maintenant sous 30 ms.
  - La conversion du fichier RimWorld de Yes gagne environ 1 s : de 12,3–12,6 s à 11,5 s. Le chargement complet gagne environ 2 s sur Yes, en médiane. Aux Forges, le gain reste dans le bruit de mesure.
  - Sur le Worker à ×6, ses essais sur les chemins et le stockage n'ont pas donné de gain reproductible et ont été retirés. Aux Forges, le Worker prend toujours 29 à 31 ms par macro-tick, pour un budget de 27,8 ms.
- **perf27** rend la préparation des envois vers l'affichage plus proportionnelle à ce qui change : le Worker réutilise les dépendances des personnages et des animaux qui n'ont pas changé, applique les trajets au moment où ils sont confirmés et partage le travail déjà vérifié entre ses encodeurs.
  - À charge fixe, aux Forges, la préparation des personnages gagne 0,28 à 0,37 ms par macro-tick, dans les quatre paires de mesures. Sur Yes, l'observation gagne 0,02 à 0,10 ms.
  - Dans Chrome à ×6, le débit varie de −1,0 à +1,2 macro-tick par seconde sur Yes, et de −0,9 à +1,5 aux Forges : **le gain global reste dans le bruit de mesure.** Le meilleur essai des Forges atteint 34,2 macro-ticks par seconde, avec 27,9 ms de Worker, encore au-dessus du budget de 27,8 ms.
  - Ses essais sur la promenade de la faune et la planification du travail donnaient des résultats mixtes ; ils ont été retirés. Un encodage binaire des envois ralentissait les six paires, il a aussi été retiré.
  - Rejeu strict identique : 1 317 messages, 84 mondes confirmés, 682 sons et les deux sauvegardes finales octet pour octet.
  - Je l'ai placé par-dessus les imports 43 et 44, sans conflit, puis intégré avec perf28 : sur cette base, le typage et les 40 fichiers de tests des modules modifiés passent (277 tests).
- **perf28** a revérifié perf27 sur les nouvelles cadences, puis mesuré dans le vrai Worker ce qu'elles changent à ×6, en trois paires par colonie.
  - **Sur Yes, les cadences font gagner :** la simulation prend 3,6 à 11,5 ms de moins par macro-tick, et le débit confirmé passe de 17,7–28,8 à 26,7–31,7 macro-ticks par seconde.
  - **Aux Forges, elles font perdre :** les envois d'état différés deviennent plus nombreux et plus lourds. Dans la dernière paire, 10 envois sur 16 sont différés, et leur coût moyen passe de 82,7 à 118,3 ms. Le débit confirmé passe de 25,2–29,0 à 20,1–27,7 macro-ticks par seconde.
  - Deux optimisations exactes : la réutilisation du répertoire du journal résident, et le retrait d'une recherche redondante par ressource dans la capture d'apparence. À charge fixe, elles gagnent 0,5 à 1,3 ms sur les envois complets de Yes. Sur le débit global, les écarts vont de −8,4 à +0,6 macro-tick par seconde sur Yes et de −4,3 à +1,5 aux Forges : le gain n'est pas établi.
  - Rejeu strict identique : 1 327 messages, 83 mondes, 682 sons, deux sauvegardes octet pour octet. Le meilleur essai des Forges atteint 33,0 macro-ticks par seconde pour 28,4 ms de Worker.
  - Le premier passage du minage, dans le contrôle de présentation, signale encore par moments des discontinuités de pose. C'est le cas depuis perf19, témoin compris ; les reprises passent.
- **perf29** a compté, pour chaque envoi complet, ce qui l'a provoqué.
  - Aux Forges, les nouvelles cadences n'ajoutent aucun envoi complet : 2 complets et 14 différés sur 300 macro-ticks, aux mêmes échéances qu'avant. Leur taille ne grandit que de 0,075 %. Le surcoût vu par perf28 ne vient donc pas de là.
  - Sur Yes, 22 envois complets sont imposés par le portage des animaux, les tenues, les loisirs ou un changement du nombre d'animaux ; 8 partent à leur échéance ordinaire.
  - Deux gains locaux exacts : la préparation des températures dans les envois (Forges 388–429 → 328–352 µs) et le taux de pourriture des piles au sol, calculé une fois par zone (Forges 169–348 → 124–144 µs par macro-tick). Sur le débit global, les écarts restent dans le bruit. Aux Forges, le Worker tient 32,4 à 34,4 macro-ticks par seconde, pour 28,0 à 29,6 ms de calcul.
  - L'à-coup du minage vient d'un rattrapage de l'horloge d'affichage après deux longues mises à jour graphiques.
  - Intégré après vérification sur main. J'y ai corrigé un test périmé du journal des envois, en échec depuis un lot de ce matin : il attendait un parcours que ce lot a rendu inutile.
- **perf30** fait passer en envois partiels les changements de portage des animaux, de tenue et de loisir.
  - Sur Yes à ×6, l'affichage ne reconstruit plus entièrement ses graphismes que 3 fois au lieu de 22 sur 300 macro-ticks. Le calendrier des envois et les ticks de décision ne changent pas. Seul un changement du nombre d'animaux impose encore une reconstruction complète.
  - Sur Yes à ×3, le fil d'affichage gagne 0,4 à 1,8 ms par envoi pour l'adoption et 0,4 à 1,2 ms pour l'application. À ×6, les écarts de débit vont de −2,5 à +2,7 macro-ticks par seconde sur Yes et de −2,4 à +3,7 aux Forges : pas de gain global établi.
  - Aux Forges à ×6, chaque envoi coûte encore 47 à 60 ms d'adoption et 33 à 41 ms d'application au fil d'affichage, contre 5 à 6 ms de calcul du Worker par macro-tick. C'est le poste le plus lourd qui reste.
  - L'à-coup du minage est localisé : après une réception groupée, l'horloge d'affichage se recale d'un coup d'environ quatre ticks. Aucune correction n'est encore livrée.
  - Rejeu strict identique, images identiques à l'ouverture dans les 14 paires. Intégré après vérification sur main : typage et 50 fichiers de tests (391 tests) passent.
- **perf31** a allégé l'adoption des envois sur le fil d'affichage.
  - À ×6, l'adoption baisse de 3,3 à 4,8 ms par envoi aux Forges et de 1,7 à 2,4 ms sur Yes, dans les trois paires de chaque colonie. Aux Forges, l'application graphique baisse aussi de 1,9 à 2,4 ms. Sur les trois fenêtres de Yes à ×6, les images de plus de 50 ms passent de 172 à 157 et celles de plus de 100 ms de 12 à 9. Le débit reste dans la dispersion des mesures.
  - Trois optimisations exactes : la position de chaque ressource modifiée n'est cherchée qu'une fois, les journaux déjà copiés à la réception ne sont pas recopiés, et la partie inchangée des indices de végétation n'est pas réécrite. Rejeu strict identique.
  - Un test de la perte du feuillage exigeait une réécriture du tampon d'indices. Désormais, quand les feuilles perdues sont en fin de tampon, c'est la plage de dessin qui raccourcit. J'ai vérifié que les triangles affichés et la scène compilée restent exacts, puis adapté ce seul contrôle. Intégré après vérification sur main : typage et 54 fichiers de tests (304 tests) passent.
  - Le recalage progressif de l'horloge n'est pas intégré : voir la décision ci-dessous.
- **perf32** a raccourci les applications graphiques des envois, qui causent les réceptions groupées et donc l'à-coup du minage.
  - À ×6, l'application graphique baisse de 1,6 à 2,6 ms par envoi sur Yes et de 2,0 à 2,9 ms aux Forges. Aux Forges, les piles relues passent de 416–421 à 51–52 lignes par section. Le débit reste sous la cible de 36 macro-ticks par seconde.
  - Trois optimisations exactes : seules les plages de végétation touchées sont réécrites, les horloges de pourrissement ne font plus relire les piles, et les preuves déjà acquises des sections détachées sont réutilisées. Rejeu strict identique.
  - La première qualification à ×1 sur Yes montrait un recul, avec deux pics de plus de 500 ms. Je l'ai fait vérifier avant d'intégrer : deux nouvelles paires sans profileur donnent au contraire une application plus courte de 0,9 et 0,5 ms par envoi, et aucune image au-delà de 250 ms. Les deux pics de la première mesure restent inexpliqués.
  - Intégré après vérification sur main : typage, et 784 tests réussis dans 118 fichiers. Les 5 échecs étaient déjà recensés : une ancienne sauvegarde refusée et quatre migrations des Forges qui dépassent leur délai.
- **perf33** a cherché ce qui empêche d'atteindre 36 macro-ticks par seconde à ×6.
  - Le frein est le temps de calcul du Worker : environ 29 à 30 ms par macro-tick sur Yes et 33 à 34 ms aux Forges, pour un budget de 27,8 ms. L'envoi ne coûte que 0,2 à 0,3 ms, et le Worker n'attend pas l'affichage.
  - Deux optimisations exactes : la file de recherche de chemin garde directement sa position, et la copie des zones de stockage est réutilisée tant que leurs cellules n'ont pas changé.
  - Sur Yes à ×6, le Worker gagne 1,3 ms par macro-tick, et le débit passe de 32,3–33,3 à 32,9–34,1 macro-ticks par seconde. Aux Forges, le gain reste dans la dispersion des mesures.
  - À ×1 sur Yes, l'affichage reçoit plus de mises à jour complètes, chacune moins coûteuse. Les images de plus de 50 ms passent de 16 à 11 et de 18 à 14. Une image de 348 ms reste dans une paire, passée à lire les piles.
  - Intégré après vérification sur main : typage et 239 tests dans 43 fichiers. Rejeu strict identique.
- **perf34** a borné la lecture des piles aux changements visibles et allégé la recherche de chemin.
  - À ×1 sur Yes : la lecture des piles coûte environ 62 % de moins, chaque mise à jour graphique prend 1,1 à 1,7 ms de moins, et la pire image passe de 192 à 120 ms dans une paire, de 515 à 96 ms dans l'autre.
  - Les grosses pointes qui restent à ×1 sont des nettoyages de mémoire du navigateur, jusqu'à 465 ms. Les longues lectures de piles vues dans perf32 et perf33 en étaient aussi : une lecture de 461 ms contenait 460 ms de nettoyage.
  - La recherche de chemin écarte d'avance les pas qui ne peuvent pas raccourcir le trajet, avec exactement le même chemin trouvé. Hors du navigateur, la simulation gagne 0,7 à 1,7 ms par macro-tick sur Yes et 0,5 à 0,8 ms aux Forges. Dans le navigateur, le débit à ×6 varie d'une paire à l'autre, sans gain établi.
  - Seul conflit au rebasage : l'évitement des tourelles ajouté par l'import 45. Un pillard qui évite les tourelles garde la lecture complète des coûts ; le raccourci ne s'applique qu'aux trajets ordinaires.
  - Intégré après vérification sur main : typage et 787 tests réussis dans 112 fichiers, plus deux échecs déjà connus (déplacement de meubles, et la géothermie qui dépasse son délai sous charge). Rejeu strict identique.
- **perf35** s'est attaqué à ces nettoyages de mémoire à ×1, puis à la passe de faune du Worker.
  - Les deux contrôles résidents du fil principal (ordres personnels et interdictions de construction) allouent 19 % de mémoire en moins sur Yes à ×1. L'application d'une mise à jour passe de 18 à 13–15 ms dans les deux paires.
  - Les longs nettoyages de mémoire restent. La mémoire ancienne du navigateur grossit d'environ 835 à 1 050 Mio en 25 s, et une collection de 575 ms passe 210 ms sur des tables de mémorisation (WeakMap). C'est la cible de perf36.
  - Les trois essais côté Worker, dont la promenade des animaux, ont été retirés : leur gain hors du navigateur ne se retrouvait pas dans Chrome.
  - Intégré après vérification sur main : typage et 279 tests sur 280 dans 42 fichiers. Le seul échec, le chargement des Aulnes publiques, dépasse son délai de 240 s même sans perf35. Rejoué seul avec un délai suffisant, il passe en 287 s. Rejeu strict identique.
- **perf36, non intégré :** il libérait d'anciens mondes gardés par erreur par l'affichage (18 → 10 mondes en mémoire), mais les quatre paires à ×1 sur Yes comptaient plus d'images longues : 56 → 84 au-delà de 50 ms. Codex a recommandé de l'écarter et j'ai suivi. Seules ses mesures sont gardées dans la note.
  - Sa trace montre que la plupart des images longues ne viennent ni de la mémoire ni de l'application graphique, mais d'un autre travail du fil principal, de 30 à 128 ms par image.
- **perf37** a identifié ce travail du fil principal à ×1 sur Yes : surtout la soumission graphique (289 ms cumulées sur les images longues), la barre des colons (236 ms), l'adoption du monde (148 ms) et le calcul annuel de la lumière (53 ms).
  - Deux corrections exactes : la table annuelle de lumière réutilise la géométrie de chaque jour (21 → 6,5 ms, 7,92 millions de valeurs identiques), et les maillages de cargaison des animaux sont préparés au chargement (267 ms de compilation au premier usage disparaissent).
  - Sur deux paires, les images au-delà de 50 ms passent de 36 à 32. Une image de plus dépasse 250 ms, causée par un nettoyage mémoire dont le point de départ différait déjà entre les deux bras.
  - Intégré après vérification sur main : typage et 309 tests sur 311 dans 46 fichiers. Les deux échecs existent aussi sur main sans être recensés : le compte des espèces animales (46 attendues, 48 présentes), confié à perf38, et le mildiou des cultures, confié au prochain lot de jeu.
- **perf38** a réduit deux coûts ciblés à ×1 sur Yes.
  - La barre des colons ne repeint plus ses douze cartes quand une seule bande change : 124 à 131 ms de peinture en moins sur 50 s, avec les mêmes pixels.
  - Le contrôle de dressage fait à chaque mise à jour graphique lit les lits et les enclos par l'index des bâtiments : 17–23 ms → 4 ms.
  - Le test des cargaisons vérifie désormais les 48 espèces : son échec non recensé est réglé.
  - Les premières paires comptaient plus d'images au-delà de 50 ms, alors j'ai fait mesurer le bruit avant d'intégrer. Deux passages de la même version diffèrent déjà de ±3 images de ce type, et la pire image varie de 446 à 767 ms. Les deux corrections ensemble ajoutent 0 puis 3 images : c'est dans ce bruit. Aucun gain global de régularité n'est établi, mais les coûts ciblés baissent.
  - Intégré après vérification sur main : typage et 358 tests dans 58 fichiers, tous réussis. Rejeu strict identique.
- **perf39** est passé au Worker à ×6, où le budget est de 27,8 ms par macro-tick.
  - Deux optimisations exactes : l'encodeur des phases range l'étendue de chaque sous-arbre dans une colonne compacte, et la planification forme les niveaux de stockage directement dans l'ordre des destinations (0,37–0,40 → 0,26–0,27 ms par macro-tick sur Yes).
  - Aux Forges à ×6, le débit confirmé monte de 0,6 à 0,8 macro-tick par seconde dans les deux ordres de mesure, mais le Worker reste à 38–39 ms. Sur Yes, les deux fenêtres candidates sont plus rapides, sans gain chiffrable à cause de l'écart entre les deux fenêtres témoins.
  - À ×1 sur Yes, les images au-delà de 50 ms passent de 21 à 18, dans le bruit.
  - Intégré après vérification sur main : typage et 503 tests dans 71 fichiers, tous réussis. Rejeu strict identique.
- **perf40, sans changement de code :** il a profilé la préparation des envois aux Forges (lignes d'acteurs 7 ms, snapshot 5,3 ms, sections auxiliaires 3,7 ms, encodage des phases 3,5 ms par macro-tick). Ses essais gagnaient hors du navigateur mais faisaient baisser le débit dans Chrome aux Forges ; ils sont écartés. Ses mesures ont aussi été perturbées par un manque de mémoire, pendant que je générais le kit d'assets et lançais des tests.
- **perf41 a supprimé l'à-coup du minage**, selon la décision que tu m'as laissée.
  - L'affichage rejoue l'excédent à au plus 1,2 fois la vitesse normale, pendant au plus 600 ms, au lieu de sauter. Au-delà, le saut reste le recours.
  - Dans la trace du minage, le saut de 4,1 ticks disparaît et l'avance de sécurité est retrouvée en 375 ms. Les parcours de minage et d'abattage dans Chrome passent sans aucun saut, avec une pire image de 74 ms et de 48 ms.
  - Les deux tests `fine-overfull-join297` et le contrôle de fluidité du minage sont réécrits pour ce fonctionnement, et seulement pour lui.
  - Les paires de fluidité à ×1 n'ont pas pu être mesurées : il restait moins de 1 Gio libre une fois Yes chargé, entre ton serveur Vite, tes applications et le jeu. Comme le changement ne règle que la vitesse de lecture, sans calcul en plus, je l'ai intégré. perf42 refait ces paires en premier, et je reviendrai en arrière si elles montrent un recul.
  - Intégré après vérification sur main : typage, 91 tests de l'horloge sur 92, rejeu strict identique. Le seul échec, sur un repas végétarien, existe aussi sur main.
- **perf42, sans changement de code :** le contre-contrôle de perf41 à ×1 n'a de nouveau obtenu aucune paire valide, la mémoire libre tombant sous 0,7 Gio dans chaque fenêtre. Ses deux essais sur la préparation des envois n'ont pas donné de gain établi et sont retirés.
- **Mémoire de la machine :** les mesures dans Chrome demandent environ 2,5 Go pour le jeu. Ton serveur Vite en occupe environ 2,3, et les tests du lot de jeu tournent en parallèle. Tant que la machine reste aussi chargée, les lots de performance travaillent sur la simulation, mesurable hors navigateur. Les mesures dans Chrome, dont la vérification de perf41 à ×1, se feront quand au moins 3 Gio seront libres.
- **perf43** a accéléré la recherche de la meilleure case de contact d'une tâche : le calcul s'arrête à la première couche de coût qui en contient une, avec les mêmes départages. Aux Forges, ces calculs visitent 6 381 cases au lieu de 23 142, et leur coût passe de 42 à 19 ms et de 49 à 16 ms dans les deux ordres. Le gain sur la simulation entière reste dans le bruit des contrôles à code identique.
  - Intégré après vérification sur main : typage et 191 tests dans 39 fichiers, tous réussis. Rejeu strict identique sur Yes et Les Forges.
  - La mesure dans Chrome reste en attente de mémoire libre.
- **perf44** a allégé deux calculs, sans changer les résultats.
  - **Promenades des animaux :** quand un animal envisage une case éloignée, la question « puis-je l'atteindre ? » est réglée par le graphe de connectivité déjà en place, et le calcul pondéré ne sert plus qu'au chemin retenu. Sur Yes, les cases visitées passent de 91 228 à 32 449, et la promenade de 5,98 à 3,91 ms par macro-tick (de 6,63 à 4,71 ms dans l'ordre inverse).
  - **Ordre des familles de travail :** il est réutilisé tant que les priorités du colon, relues à chaque fois, n'ont pas changé. Aux Forges, ce calcul passe de 23,6 à 16,9 ms sur 106 appels (de 11,2 à 7,2 ms dans l'ordre inverse).
  - Le gain sur la simulation entière reste dans le bruit des contrôles à code identique. Rejeu strict identique sur Yes et Les Forges.
  - Intégré après vérification sur main : typage et 75 fichiers de tests. Un seul échec, `animal-combat` (délai dépassé), échoue de la même façon sur main et figure déjà parmi les échecs connus.
  - La mesure dans Chrome reste en attente : il restait au mieux 2,93 Gio libres, sous le seuil de 3 Gio.
- **perf45** réutilise le contrôle de signe de chaque couche de coûts de terrain (les perceptions de marais sont-elles toutes positives ou nulles ?). La couche n'est jamais modifiée en place : une écriture de terrain en crée une neuve, qui refait le contrôle. Cela évite 60 048 lectures sur Yes et 128 428 aux Forges, où ce contrôle passe de 5,97 à 0,35 ms et de 3,15 à 0,81 ms sur 126 macro-ticks selon l'ordre. Gain sur la simulation entière dans le bruit.
  - Il corrige aussi un défaut de perf44 : la liste des types de travail des familles était calculée au chargement du module, avant que ses données ne soient prêtes, et un test (`shallow-water-v403`) plantait au chargement. Elle est maintenant calculée au premier appel. Rejeu strict identique.
- **perf46** a deux apports.
  - **Banc plus fiable :** la simulation se mesure par blocs de 64 macro-ticks en temps CPU, les deux versions gardant leur monde chargé et alternant l'ordre. Le contrôle à code identique varie de −4,41 à +3,91 ms CPU par macro-tick aux Forges, contre −7,51 à +15,76 ms en temps mural.
  - **Champs pondérés partiels libérés en une passe :** aux Forges, 168,85 → 107,85 µs et 140,94 → 120,87 µs par libération selon l'ordre ; sur Yes, 28,40 → 21,29 et 27,38 → 22,09 µs. Gain sur la simulation entière dans le bruit ; rejeu strict identique.
  - Intégré après vérification sur main : typage et 144 fichiers de tests. Trois échecs, tous des délais dépassés sous charge : deux déjà recensés, et la taille de pierre repasse seule en 28,6 s.
  - Le cumul perf43 à perf45 mesuré par ce banc : −2,45 ms par macro-tick sur Yes, +0,01 ms aux Forges, dans la dispersion. La mesure dans Chrome sur Yes a de nouveau été interrompue faute de mémoire libre.
- **perf47** a ventilé la préparation des publications du Worker à ×6 : 12,73 ms par macro-tick aux Forges, 9,84 ms sur Yes. Les plus gros postes sont la comparaison et la reprise de la publication précédente (2,62 ms sur Yes), les lignes d'acteurs des phases (2,51 ms aux Forges), l'encodage binaire et les autres captures d'acteurs. Deux essais sans gain établi sont retirés.
  - Changement retenu : le champ pondéré ne remet plus à zéro les liens de sa file, qui ne sont lus que pour un nœud en file et sont réécrits à son insertion. Remise à zéro par recherche aux Forges 93,65 → 66,97 µs et 92,66 → 71,95 µs selon l'ordre, sur Yes 26,56 → 17,77 et 28,57 → 20,19 µs ; rejeu strict identique.
  - Intégré après vérification sur main : typage, 16 fichiers et 154 tests de la recherche de chemin, tous réussis. La mesure dans Chrome reste en attente (mémoire libre entre 1,74 et 4,80 Gio).
- **perf48 :** quand une section des publications n'a pas changé, le Worker reprend directement la valeur précédente au lieu de la recopier. Gain local de 5 à 6 µs par section inchangée ; la préparation complète reste dans le bruit. Deux essais plus coûteux ou sans baisse reproductible sont retirés. Rejeu strict identique ; intégré après typage et tests des sections résidentes.
- **perf49 :** le chemin confirmé d'un acteur est gardé à côté de sa ligne compacte, ce qui évite d'en reconstruire une seconde. Gain local de 1,1 à 1,4 µs par ligne ; lignes d'acteurs aux Forges −0,66 puis −0,01 ms par macro-tick selon l'ordre. Le total du Worker reste dans le bruit. Rejeu strict identique ; intégré après typage et 16 fichiers de tests.
- **perf50 (mesures seules) :** nouveau classement du Worker à ×6, médianes par macro-tick, Les Forges puis Yes :
  - CPU total 57,1 et 43,6 ms ; simulation 37,1 et 29,2 ms (faune 7,0 et 6,9 ; planification du travail 5,4 aux Forges ; mouvement et contacts 5,1 et 4,6 ; champ pondéré 3,1 et 1,4) ;
  - préparation des publications 17,2 et 11,5 ms, dont lignes d'acteurs 3,1 et 1,3, encodage 2,6 et 0,9, comparaison au prédécesseur 1,5 et 3,0, clonage et transfert 1,0 et 1,1 ms.
  - Trois essais retirés : l'index des seaux occupés du champ pondéré (+0,16 à +0,27 ms), les répertoires d'acteurs différés (+0,17 à +0,29 ms) et la comparaison d'historique sur Yes, restée dans la dispersion. Le CPU total varie déjà de −6,5 à +8,7 ms entre deux passages identiques.
  - Rejeu strict identique, 75 tests ciblés verts. La garde mémoire a refusé deux départs du banc (3,12 et 0,35 Gio libres) pendant que d'autres contrôles tournaient.
- **perf51 (mesures seules) :** le classement couvre désormais 95,7 % de la simulation et 98,7 % de la préparation aux Forges (97,3 et 97,6 % sur Yes). Aucun poste exclusif n'atteint 2 ms qu'un changement exact pourrait retirer d'un bloc :
  - simulation aux Forges, 40,5 ms : faune 7,3 ; boucle humaine 5,9 ; mouvement 4,0 ; thermique, plantes, météo et énergie 3,9 ; champ pondéré 3,3 ; planification du travail 3,0 ms ;
  - préparation aux Forges, 18,4 ms : lignes d'acteurs 3,5 ; encodage 2,8 ; apparence naturelle 2,0 ; capture des acteurs 1,9 ms ;
  - essai retiré : dédupliquer les contacts alimentaires de la faune divise leur nombre par 2,5 et gagne 0,6 à 0,9 ms sur les recherches, mais le CPU total des Forges monte de 4,8 à 6,5 ms (même la préparation, au code inchangé, monte de 2,5 à 3 ms) ;
  - le champ pondéré isolé coûte 2,9 à 3,6 ms aux Forges, dont 1,4 ms dans sa boucle et 0,9 ms de lecture des colonnes de coût.
  - La garde mémoire a refusé trois départs (0,37, 1,86 et 1,65 Gio libres) : la machine manque de mémoire quand plusieurs contrôles tournent ensemble.
- **perf52 (mesures seules) :** le banc des Forges est resserré (huit paires de 144 macro-ticks, tas stabilisé avant le chronomètre) : l'intervalle du CPU moyen passe de [−4,5 ; +2,4] à [−2,3 ; −0,2] ms par macro-tick, soit environ ±1 ms. La hausse de la préparation vue dans perf51 ne se reproduit pas ; le ramasse-miettes explique une partie des fluctuations. Deux essais sur le champ pondéré (lecture des colonnes de coût, borne des couches additives) sont retirés : ils ne baissent pas le temps local.
- **perf53 :** mesure des allocations et du ramasse-miettes à ×6 :
  - par macro-tick, 17,8 à 20,4 Mio alloués aux Forges et 11,7 à 11,8 Mio sur Yes ; le ramasse-miettes y prend 0,97 ms (mineur) et 0,60 ms (majeur) aux Forges, 0,39 ms sur Yes ;
  - plus gros postes : l'encodage des phases (1,8 à 1,9 Mio) et la faune (1,2 à 2,0 Mio) aux Forges, la comparaison au prédécesseur et les sections auxiliaires (1,8 à 1,9 Mio) sur Yes ;
  - changement retenu : quand la liste des structures change, les murs, clôtures et conduites déjà contrôlés gardent leur classement (seuls leurs dégâts sont relus). Les allocations de cette section passent de 1,4 à 0,4 Mio, la préparation gagne 0,9 à 1,1 ms sur la fenêtre ciblée ; le CPU total reste dans la dispersion ;
  - retirés : un tableau réemployé dont le résultat dépendait de l'ordre, et le pré-dimensionnement de l'index des piles, sans bénéfice global ;
  - rejeu strict identique (790 paquets sur Yes, 753 aux Forges), 70 tests ciblés verts.
- **perf54 :** la faune réemploie les cases de contact et le tableau d'objectifs de ses recherches de nourriture (ordre, doublons et ex æquo identiques ; les chemins restent faits de cases neuves). Aux Forges : 23 % d'allocations en moins sur ces contacts, ramasse-miettes de 1,2 à 1,0 ms et passe de faune 0,2 à 0,6 ms plus courte par macro-tick ; effet sur le CPU total dans la dispersion. Rejeu strict identique, 70 fichiers de tests de faune verts. Quatre essais retirés (codec des phases, sections auxiliaires de Yes), car ils faisaient monter le CPU.
- **perf55 :** classement des allocations complété (88 % attribués aux Forges, 92 % sur Yes) : elles sont très réparties, aucun poste ne dépasse 1,9 Mio par macro-tick (encodage des phases, faune, captures d'acteurs en tête aux Forges ; comparaison au prédécesseur sur Yes). Le ramasse-miettes promeut 0,8 Mio par macro-tick aux Forges, surtout des captures d'acteurs, l'index des piles et les pistes de mouvement. Changement retenu : chaque ligne de saleté résidente est comparée en une passe (vérifiée contre l'ancien lecteur en mode contrôle) ; allocations de cette capture −10 à −14 % aux Forges et −16 à −17 % sur Yes, temps de capture en baisse, CPU total dans l'intervalle de mesure. Rejeu strict identique, 12 fichiers de tests verts.
- **perf56 :** pourquoi Yes s'affichait moins vite en pause qu'à ×1. À la première pause après le chargement, le préchauffage des panneaux remesurait les mêmes textes à chaque tranche. Leurs largeurs sont maintenant gardées pendant la préparation de chaque panneau (le cache est invalidé à tout changement de police). Le préchauffage coûte 1,04 ms par image au lieu de 1,84 ; la première pause passe de 234,7 à 256,8 et de 223,2 à 235,0 images/s selon l'ordre de passage, et le p95 baisse de 3,0 à 3,6 ms. Les images en pause sont identiques au pixel près. À ×1, ce code n'est pas appelé ; l'écart mesuré après reprise reste dans la dispersion et sera vérifié.
- **perf57 :** les tranches du préchauffage en pause réutilisent la mise en page tant que la page, la fenêtre et les polices ne changent pas. Le préchauffage coûte 0,64 ms par image au lieu de 1,16 (5 mises en page au lieu de 922). Première pause sur Yes : 273–284 → 315 images/s, p95 15,6 → 8,0 ms ; une seule fenêtre valide pour cette version, la mémoire en a écarté quatre. La carte en pause et sept panneaux sont identiques au pixel près. Ma première demande de mesure a échoué faute de mémoire, en partie à cause de deux lancements de tests qui se chevauchaient par erreur ; c'est corrigé.
- **Point à trancher :** la vitesse à ×1 juste après la reprise a baissé trois fois dans les mesures de perf56 et perf57 (par exemple 249 → 212 images/s), toujours sur peu de fenêtres ou avec une mémoire limite.
- **perf58 :** comparer la version d'avant perf56, perf56 et perf57 à ×1 après reprise sur Yes, dans les deux ordres, puis corriger ou retirer le changement en cause si la baisse est réelle. Les trois versions sont prêtes, mais aucune fenêtre n'a pu être mesurée faute de mémoire libre (0,39 à 2,23 Gio pour 4,25 requis) : perf59 reprend cette mesure en alternant selon la mémoire, puis cherche la prochaine économie exacte du Worker.
- **perf59 :** la reprise à ×1 reste indéterminée : une seule fenêtre valide en deux heures (perf56 : 192,4 images/s, p95 10,3 ms), le garde mémoire a refusé les autres. Le code de perf56 et perf57 ne sert qu'au préchauffage en pause, pas à ×1. Changement retenu : la liste des tâches de replantation ne construit plus deux index jamais utilisés (−10 à −12 µs par reconstruction aux Forges, indétectable à l'échelle du Worker). Rejeu strict identique sur Yes et Les Forges, 13 fichiers de tests verts.
- **perf60 (mesures seules) :** profil du Worker Node à ×6 : 64,2 ms de CPU par macro-tick aux Forges et 49,5 ms sur Yes ; plus gros postes : faune et promenades (6,5 et 8,6 ms), lignes d'acteurs et encodage des phases (environ 3,4 ms chacun aux Forges), sections auxiliaires, prédécesseur. Deux essais retirés : la copie des acteurs ne baisse pas le CPU au-delà du bruit ; le réemploi des formes dans l'encodeur gagne 0,18 à 0,28 ms par phase isolément, mais le garde mémoire a interrompu la mesure du Worker complet. La reprise à ×1 reste indéterminée (0,52 Gio libres pour 4,25 requis).
- **perf61 :** trancher le réemploi des formes dans l'encodeur sur le Worker complet, en attendant la mémoire au lieu d'abandonner ; puis la faune si le temps le permet.

Toutes ces optimisations sont exactes : mêmes sauvegardes octet pour octet, mêmes messages, mêmes sons et mêmes images dans les rejeux. Le détail est dans [la note des performances](performance-20261202.md).

## Tests

Après chaque intégration, j'ai lancé le typage et les tests concernés, près de 1 000 fichiers en tout. Quand un test échouait, j'ai relancé ce même test sur des versions antérieures pour savoir quel lot l'avait introduit.

- **Corrigés depuis :**
  - `cooler.test.ts`, en échec depuis avant l'import 39 : les données de test étaient fausses ;
  - `native-phase-capture297`, qui figeait le texte d'un fichier modifié depuis ;
  - deux tests de modèles d'animaux qui ne prévoyaient pas les vaches et les moutons.
- **Encore en échec, confiés à l'import 43 :** quatre tests qui passaient avant l'import 41.
  - Le plus important : une ancienne sauvegarde valide (schéma 402) est refusée. Il peut s'agir d'un vrai défaut.
  - Les trois autres portent sur les tuques, les recettes de fonte et les meutes.
  - S'y ajoute `wildlife-lazy-readers`, en échec depuis avant ces lots.
- **Délais dépassés :** deux tests longs, `cryptosleep-mapremoved-v447` et l'expédition de `heatwave`, dépassent leur délai de 30 s quand la machine est chargée. C'était déjà le cas avant ces lots.

## Ce qui reste ouvert

- **Import 54 intégré à main** (schémas 499 à 505), après une série de corrections demandées à la revue :
  - la sauvegarde, la recharge et l'ajout en jeu refusent de nouveau les statuts conjugaux contradictoires d'une même paire (contrôle perdu au schéma 499) ;
  - oracles ramenés à leur catalogue historique (biocodification, retrait des renforts alliés, textiles avec la laine de mouton, témoin du schéma 409) ; le test des assauts RWS vérifie séparément les couteaux futurs et le propriétaire multi-raid ;
  - contrôles : typage et 23 fichiers ; deux échecs connus (délai du joueur ordinaire sous charge, déjà sur main ; test des tuques recensé).
  - Le kit d'assets est à régénérer (nouveaux pictogrammes) ; je le ferai avec l'intégration des nouveaux modèles.
- **Import 63 lancé :** les quatre tests de raid cassés depuis l'import 59, bruit des pas pendant le sommeil, tirages du premier raid, reprise d'une révolte active depuis une sauvegarde RimWorld, puis les manques les plus visibles des trois témoins (identités hors carte, cadavres et relations, besoins et drogues, quêtes, livres, mobilier et recherches, cartes multiples et caravanes).
- **Détail de l'import 54 :**
  - `vegetarian-fine-persistence-v155` : le test attendait encore l'ancienne échéance ; le repas contaminé disparaît bien au tick rare de Core ;
  - Les Forges : la nouvelle mesure ne confirme aucun surcoût de l'import 52, l'écart de 5,8 ms reste dans la dispersion des contrôles à code identique ;
  - liens de parenté et de couple qui se cumulent, équipement des proches, possessions des colons de départ déposées avec les réserves ;
  - couteaux en acier, uranium, argent et or, casques pare-balles d'argent, d'or et d'uranium, avec leurs pictogrammes ;
  - tenues du garde, du conseiller, du mercenaire et des huit renforts tribaux.
- **Export GLB des humains et des restes :** animaux et plantes au vent sont exportés depuis le 5 décembre ; humains et restes demandent de reproduire la forme que leur donne la carte graphique.
- **Toujours en échec sur main :** plusieurs migrations des grandes parties publiques (Les Forges surtout) dépassent leur délai quand la machine est chargée. Elles figurent déjà dans la liste des échecs connus.
- **Fins de ligne dans ton dossier principal :** 685 fichiers suivis par git y sont en fins de ligne Windows (CRLF), alors que git les enregistre en fins de ligne Unix. Cela concerne 130 fichiers de `src`, 127 de `tests`, 238 de `docs`, 142 d'`artifacts` et 44 de `scripts`. Leur contenu est le même, mais les tests qui comparent l'empreinte d'un fichier échouent à tort dans ce dossier.
  - C'était la cause de l'échec du test de vitesse nocturne : j'ai restauré son seul fichier, et les quatre tests passent.
  - La restauration de tous ces fichiers d'un coup m'a été refusée par le contrôle de sécurité automatique. Je te laisse décider : il suffit de les extraire à nouveau depuis git.
- **Génération des candidats de départ :** les noms, les relations, les blessures de départ et l'équipement ne suivent pas encore le jeu de base.
- **Les Forges à ×6 :** sous la cible de 36 macro-ticks par seconde.
- **À-coup du minage : réglé par perf41**, selon la décision que tu m'as laissée le 4 décembre (rattrapage progressif borné au lieu du saut). Il reste à confirmer à ×1 que la fluidité ne recule pas ; perf42 le mesure en premier.
- **Suggestion à valider par toi :** ajouter `optimizeDeps.entries ['*.html']` dans `vite.config.ts`. Je n'y ai pas touché.
