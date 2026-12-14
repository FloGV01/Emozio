# Carte « couleurs » (v13)

Lecture seule, produite le 14/12/2026 pour la spec v13.

## Résumé

Cartographie couleurs et jetons pour la v13 (palette A), en lecture seule. J'ai calculé les contrastes avec tests/aides/couleurs.js, par des scripts gardés dans /private/tmp/claude-501/s/939166523532/scratchpad/.

Bilan en 6 points :
1. Les valeurs de base de la palette A passent toutes l'AA, en clair comme en sombre. Deux exceptions : la couleur de l'accent en aplat (citron) et --donnee en clair. Le #5d7f6b de la maquette ne fait que 4,03:1 sur la carte, alors que le test demande 4,5:1 : je propose #32584d (7,20:1).
2. Les 7 familles et les 4 zones restent AA sur les nouveaux fonds, sans aucune faute. Effet de bord : Joie et Sérénité passent maintenant le 3:1 sur --surface-2, donc l'assertion qui attend ['joie','serenite'] tombera.
3. Le gros chantier n'est pas dans les jetons mais à l'usage. Partout où --action ou --accent sert de trait, de bord ou d'indicateur, le citron devient invisible en clair (1,26:1 sur le fond) : contour du focus, champs au focus, interrupteur au bouton blanc (1,28:1), fenêtre de la roue, onde du mémo, piste du volume, accent-color des cases, loupe, champ des listes. Chaque endroit doit passer à --anneau-choix, à --accent-texte ou à un nouveau --focus.
4. Les écrans de l'émotion ne sont PAS isolés de la base. .moment-plein lit var(--bg) en fond, et ses composants lisent --surface, --surface-2, --text, --text-2, --line et --contour. En clair, --moment-gris, --moment-choix, --moment-contour et --moment-filet sont des var() résolus sur :root. Sans gel explicite, ces écrans deviendraient verts.
5. « Réveil la nuit » (.ecran-noir et .parcours.ecran-noir) est écrit en valeurs : il ne bouge pas. Il faut seulement y redéclarer les nouveaux jetons (--anneau-choix: transparent, --focus).
6. L'icône n'a pas à changer (rond des 4 zones sur noir). theme-color et le manifest passent à #fdfefc (clair) et #0a2c22 (sombre).

## Éléments

### `public/css/tokens.css (:root, lignes 26 à 74)`

**Rôle** : Jetons de base et accent du thème clair

**À changer** : Clair : --bg #f8f9fa→#fdfefc ; --surface #e8f1f4→#eef6ea ; --surface-2 #dae8ed→#e1eed9 ; --barre #f1f6f8→#f6faf3 (dérivé : moitié --bg, moitié --surface ; sert encore à une barre pleine ou au repli « transparence réduite ») ; --line #c3d6dd→#d3e3cc ; --contour #627a83→#5d7f6b ; --text #0a1c22→#0e3b2e ; --text-2 #40535a→#3a6656 ; --desactive #b7c9d0→#c0ccc7 (dérivé, même contraste qu'en v12.1 : 1,50:1 sur la carte) ; --piste #e8f1f4→#eef6ea (= --surface) ; --fenetre #ffffff, --rond #ffffff, --fenetre-ombre et --rond-ombre inchangés ; --accent #2e7f99→#c6f36b ; --sur-accent #ffffff→#0e3b2e ; --accent-texte #1f6c85→#1b7447 ; --donnee #3c525c→#32584d (dérivé, 7,20:1 ; ou #4a6b59 à 5,37:1, plus près de la maquette) ; --donnee-1 #bdcfd6→#c7d2ce ; --donnee-2 #657e87→#66837a (3,73:1 sur la carte) ; --donnee-3 #1f343c→#0e3b2e. --action, --action-on et --fond-choix restent des alias. --danger et --danger-texte sont inchangés.
Nouveaux jetons (maquette) : --anneau-choix #0e3b2e ; --verre rgba(253,254,252,.70) ; --verre-epais rgba(253,254,252,.84) ; --verre-bord rgba(255,255,255,.70) ; --ombre 0 10px 30px rgba(14,59,46,.16) ; --scrim rgba(14,59,46,.34) ; --focus #0e3b2e (proposé, voir base.css).
Ne PAS nommer le jeton --anneau : ce nom existe déjà (focus des écrans de l'émotion, ecrans.css:896, 921, 988).
Commentaires à réécrire : « bleu pétrole », « 4,55:1 très juste », « 4,73:1 ».

### `public/css/tokens.css (@media dark, lignes 205 à 243)`

**Rôle** : Jetons du thème sombre

**À changer** : --bg #080b0d→#0a2c22 ; --surface #10252c→#0e3b2e ; --surface-2 #19353f→#134a3a ; --barre #0c181d→#0c3428 (dérivé) ; --line #24434e→#1b5442 ; --contour #6c8c97→#6f9f89 ; --text #f3f8f9→#eef6ea ; --text-2 #9fb7bf→#b9d3c4 ; --desactive #33505a→#456156 (dérivé) ; --piste #10252c→#0e3b2e ; --fenetre #2f5563→#276651 (maquette) ; --rond #19353f→#134a3a ; --accent #62cbe8→#c6f36b ; --sur-accent #04161c→#0e3b2e ; --accent-texte #62cbe8→#c6f36b ; --donnee #a8bec6→#86a898 (maquette, 4,79:1) ou #c8d5c9 (même force qu'en v12.1, 8,21:1) ; --donnee-1 #2b4751→#3c584e ; --donnee-2 #7a939c→#95a79c (4,92:1) ; --donnee-3 #e2edf0→#eef6ea.
Nouveaux : --anneau-choix transparent ; --verre rgba(10,44,34,.66) ; --verre-epais rgba(10,44,34,.82) ; --verre-bord rgba(255,255,255,.10) ; --ombre 0 10px 30px rgba(0,0,0,.55) ; --scrim rgba(0,0,0,.55) ; --focus #c6f36b.
Les jetons --c-emo-* et --c-zone-* ne bougent pas (empreinte sha256 figée).

### `public/css/tokens.css (--moment-*, lignes 82 à 104 et 228 à 240) et public/css/ecrans.css:896-910 (.moment-plein)`

**Rôle** : Écrans de l'émotion : ils doivent rester inchangés

**À changer** : Le sombre est déjà en valeurs v12.1 : ne pas y toucher.
En clair, 4 jetons sont des var() résolus sur :root et deviendraient verts : --moment-gris var(--text-2), --moment-choix var(--surface), --moment-contour var(--contour), --moment-filet var(--line). Les écrire en valeurs : #40535a, #e8f1f4, #627a83, #c3d6dd.
.moment-plein lit aussi var(--bg) en fond, et ses composants (cartes, pastilles et champs de l'écran 3) lisent --surface, --surface-2, --text, --text-2, --line et --contour. Pour les geler, ajouter des jetons --moment-fond, --moment-surface, --moment-surface-2, etc., aux valeurs v12.1 en clair et en sombre (#f8f9fa/#080b0d, #e8f1f4/#10252c, #dae8ed/#19353f, etc.). Puis les redéclarer dans .moment-plein : --bg: var(--moment-fond) ; --surface ; --surface-2 ; --text ; --text-2 ; --line ; --contour. Redéclarer --fond-choix après coup : il vaut déjà var(--surface).
Y mettre aussi --anneau-choix: transparent et --focus: var(--moment-focus).
--moment-voile (248, 249, 250) et --moment-plein-on #f8f9fa restent : ils suivaient l'ancien --bg, ce qui reste cohérent avec un fond gelé.
L'accent y est déjà redéclaré à l'encre (--accent, --sur-accent, --accent-texte, --action, --action-on = --moment-plein et --moment-plein-on) : à garder tel quel.

### `public/css/tokens.css:250-256 (.ecran-noir) et public/css/ecrans.css:1459-1464 (.parcours.ecran-noir)`

**Rôle** : « Réveil la nuit » : neutre, en valeurs, à l'encre

**À changer** : Rien à changer dans les valeurs existantes (#000000, #1c1c1e, #eaebed, #8e8f92, etc.) : elles ne dépendent pas de la palette.
À AJOUTER dans .ecran-noir : --anneau-choix: transparent ; --focus: #eaebed (sinon le focus de la nuit prendrait le vert sapin) ; et des valeurs neutres pour --verre, --verre-epais, --ombre et --scrim si un composant de la nuit les lit.
--rond, --rond-ombre et --donnee* n'y sont pas redéclarés : vérifier qu'aucun élément de la nuit ne les lit.

### `public/css/base.css:29 et :39`

**Rôle** : Contour du focus et couleur des liens

**À changer** : :29 :focus-visible { outline: 2px solid var(--action) } : le citron est à 1,26:1 sur le fond clair, donc le focus devient invisible. Passer à var(--focus) (#0e3b2e en clair, #c6f36b en sombre).
:39 a { color: var(--accent-texte) } : déjà juste, suit #1b7447 en clair et le citron en sombre.

### `public/css/composants.css`

**Rôle** : Accent en APLAT : citron, texte --sur-accent #0e3b2e, anneau de 2 px

**À changer** : Aplats où le citron reste, avec box-shadow: inset 0 0 0 2px var(--anneau-choix) à la place de box-shadow: none : :72 .btn-plein ; :287 .pastille[aria-pressed=true] ; :313 .segmente button[aria-pressed=true] ; :365 .roue-choix.notee::before (fenêtre citron sur une piste à 1,16:1 ; le texte en --sur-accent, :380, reste juste) ; :426 .btn-arreter ; :454 .fab (son ombre en dur, :455, devient var(--ombre)).
Pour :287 et :313, choisir si l'anneau s'applique aussi quand --c-fill (une émotion) remplit le choix. Je propose --anneau-choix: transparent dans .emo-* et .zone-* pour ne pas toucher aux émotions.
:105 et :106, l'interrupteur allumé : rail citron et bouton #ffffff, soit 1,28:1 entre eux, donc le bouton disparaît. Deux options : bouton en --sur-accent (9,76:1), ou blanc avec ombre et rail cerclé de --anneau-choix. Garder :107 (.ecran-noir).
Accent utilisé comme trait ou indicateur, invisible en clair : :237 .case input accent-color: var(--action) → --accent-texte ; :238 bord et ombre du champ au focus → --focus ; :431 .onde-memo i, barres du mémo → --accent-texte.
:118 .onglets, fond --barre et filet → capsule de verre (--verre, --verre-bord, --ombre), sans filet.
:171 .voile rgba(10, 9, 8, .38), en dur et identique dans les deux thèmes → var(--scrim).
Accent en TEXTE ou ICÔNE, déjà en --accent-texte, rien à faire : :24, :55, :77, :84, :129 (onglet actif), :144, :196, :300, :330, :406, :474.

### `public/css/ecrans.css`

**Rôle** : Écrans : aplats, traits d'accent, bandeau d'Aujourd'hui, bande du bas, graphiques

**À changer** : APLAT : :787 .action-bande.moment (« Émotion »), garder citron et --sur-accent mais remplacer box-shadow: none par l'anneau et --ombre ; :1373, repli var(--action) du bouton de respiration, ajouter l'anneau.
TRAIT invisible en clair : :31 .bouton-loupe[aria-expanded] border-color → --accent-texte ; :37 .champ-recherche:focus → --focus ; :352 .element-liste input border-color → --accent-texte ou --contour ; :1485 piste du volume, partie remplie en --accent → --accent-texte en clair (et le reste en --line : 4,30:1 entre eux, alors que --accent-texte contre --contour ne fait que 1,30:1).
TEXTE ou ICÔNE en --accent-texte, déjà juste : :7, :90, :219, :539, :697, :751, :880, :885, :1348.
Aujourd'hui : :455-456, fond --surface et rayon 0 0 30 30 du bandeau, à retirer (grand titre sur le fond) ; :471 .sur-titre background var(--bg) → --surface, comme la capsule .date de la maquette ; :484 ronds ‹ › (--rond) et :486 --desactive gardés.
Bande du bas : :675 .actions-flottantes, fond --barre et filet → capsules de verre ; :781-787, fond --surface et contour des capsules neutres → --verre-epais, --verre-bord, --ombre.
Graphiques : :298-321 et :1531-1570 suivent --donnee et --donnee-1..3, rien à changer hors des valeurs.
Valeurs en dur qui ne changent pas : :392 et :396 #FFFFFF (aperçu PDF et impression) ; :740 ombre ; :954-966 bulles ; :915, :1038-1049, :1129-1131, :1196-1206 (écrans de l'émotion) ; :1461-1463 (nuit) ; :1489 bouton blanc du volume.

### `public/js/ui/carte-geometrie.js:50`

**Rôle** : FOND_CARTE_DU_BAS = '#19353f', égal à --moment-carte-bas en sombre (testé dans tests/unit/carte-geometrie.test.js:42)

**À changer** : Rien, à condition que les écrans de l'émotion restent gelés. Si --moment-carte-bas changeait, la couleur lisible des mots de la carte du bas (couleurLisible) changerait aussi : c'est une raison de plus pour garder ce jeton.

### `public/js/ui/graphes/dessin-canvas.js:8,17 et public/js/ui/ecrans/diagnostic.js:58-61`

**Rôle** : Palette d'impression du PDF A4, toujours en clair, et page de test du Diagnostic

**À changer** : Rien : elle est indépendante du thème (#1F1D1A, #6B665E, #3B4A6B, etc.). Ce sont les seules couleurs en dur du JS, avec carte-geometrie.js.

### `public/index.html:10-11 et public/manifest.webmanifest`

**Rôle** : theme-color par thème ; background_color et theme_color du manifest (le clair)

**À changer** : index.html : theme-color clair #f8f9fa→#fdfefc, sombre #080b0d→#0a2c22.
Manifest : background_color et theme_color #f8f9fa→#fdfefc.
Rien d'autre en couleur dans index.html : pas de style en ligne ni de status-bar-style.

### `public/icons/ (icone.svg, v11-*.png) et scripts/icones.mjs`

**Rôle** : Icône : rond des 4 zones (--c-zone-*-fill) sur noir #000000

**À changer** : Aucun changement nécessaire : l'icône représente la carte des émotions, qui ne change pas, et ses couleurs sont celles des zones.
Si l'utilisateur veut un fond vert sapin #0e3b2e pour la cohérence, il faut tout faire ensemble : changer FOND dans scripts/icones.mjs et le rect de icone.svg ; donner de NOUVEAUX noms (préfixe v13-), car iOS garde l'icône en cache ; mettre à jour index.html, le manifest et tests/e2e/v11-icone.spec.js (coin attendu [0,0,0]). C'est une décision à lui demander.

### `tests/unit/jetons.test.js`

**Rôle** : Garde-fous des jetons : la plupart figent les valeurs v12.1

**À changer** : À réécrire :
- l.62-88 : tableaux BASE clair et sombre ; égalité avec docs/design/retour-claude-design-v3/tokens-3a.css (prévoir un nouveau fichier de référence, par exemple docs/design/apple-design/tokens-a.css) ; theme-color et manifest.
- l.140 : la valeur 4,73 devient 4,79.
- l.157-170 : tableau ATTENDUS du README de Claude Design.
- l.17 et l.256-260 : prédicat petrole() (teinte 215 à 230°, C<0,05). La nouvelle base a une teinte de 128 à 175° et C jusqu'à 0,074 (--fenetre sombre). L'accent : citron H125 C0,171, --accent-texte H156 C0,109.
- l.310-318 : moment-plein testé avec petrole(). Si les écrans de l'émotion sont gelés, garder l'ancien prédicat pour eux seuls.
- l.322-350 : choix fait avec box-shadow: none et coche, .interrupteur-bouton #ffffff.
- l.398 : deepEqual(['joie','serenite']) devient [].
Ce qui passe tel quel : contours ≥3, --text et --text-2 AA, menthe ΔE≥0,12 (0,130 au plus près), zone bleue ≥40° (141°), Sérénité (0,073 au plus près), familles et zones AA sur les nouveaux fonds.
À ajouter : un garde-fou des écarts citron et vert texte avec Joie, Tristesse, jaune et zone verte (voir les risques).

### `tests/e2e (v11-icone, v12-design, v9-emotion, v9-mot-perso, v10-apres-emotion, v11-emotion-clair, v7-fondations, v7-controle) et tests/unit/v12-documentation.test.js:297-303`

**Rôle** : Tests qui lisent les jetons courants ou écrivent les valeurs v12.1

**À changer** : v11-icone.spec.js:48-54 : theme-color et manifest.
v9-emotion:32-33, v9-mot-perso:22, v10-apres-emotion:191-193 et v11-emotion-clair:21-23 comparent le fond de .moment-plein à clair.bg et sombre.bg. Si l'émotion est gelée, il faut les faire lire --moment-fond.
v12-design.spec.js : l.29 dePetrole(), l.484 capsule de la date = rgb(t.bg), l.987, et les coches de choixDe().
v12-documentation.test.js:297-303 : vérifie que la section « Les jetons 3a » de la doc contient les valeurs COURANTES de tokens.css. Il cassera dès le changement : le figer sur les valeurs v12.1.
tests/aides/controle.js : lit l'accent calculé sur la racine, donc s'adapte tout seul. La règle « jamais un lien sur --surface-2 » tient (4,79:1).

## Risques

- Le citron #c6f36b ne fait que 1,26:1 sur le fond clair, 1,16 sur --surface et 1,06 sur --surface-2. Tout usage de --action ou --accent comme trait, bord ou indicateur devient invisible en clair : focus (base.css:29), champs au focus (composants.css:238, ecrans.css:37), loupe (ecrans.css:31), champ de liste (ecrans.css:352), onde du mémo (composants.css:431), case native (composants.css:237), piste du volume (ecrans.css:1485), fenêtre de la roue (composants.css:365). Chaque endroit doit être basculé ; le changement de valeurs seul ne suffit pas.
- Interrupteur allumé (composants.css:105-106) : bouton blanc sur rail citron, soit 1,28:1. Le bouton disparaît. C'est un choix de rendu à trancher.
- Les écrans de l'émotion ne sont pas isolés. .moment-plein prend var(--bg), et ses composants lisent --surface, --surface-2, --text, --text-2, --line et --contour. En clair, --moment-gris, --moment-choix, --moment-contour et --moment-filet sont des var() résolus sur :root : redéclarer --text-2 dans .moment-plein ne les corrigerait pas. Sans gel explicite, ces écrans passent au vert.
- Si on gèle les écrans de l'émotion, on a une rupture visuelle : l'app en vert, l'écran Émotion en bleu-gris pétrole (#f8f9fa / #080b0d), alors qu'ils partagent le fond depuis la v11. l'utilisateur doit voir ce rendu. Cinq e2e (v9-emotion, v9-mot-perso, v10-apres-emotion, v11-emotion-clair, v12-design) supposent un fond égal à --bg.
- Collision de nom : --anneau existe déjà (focus des écrans de l'émotion, et repli var(--anneau, var(--text)) de .bulle-zone). Le nouveau jeton doit s'appeler --anneau-choix, comme dans la maquette.
- Conflit avec les couleurs des émotions, déjà signalé dans la maquette. En clair, --accent-texte #1b7447 contre --c-zone-vert-text #006941 : ΔE OKLab 0,038 et 3° de teinte, presque la même couleur (0,110 en v12.1). Contre --c-emo-joie-text : 0,059. Le citron contre --c-zone-jaune-fill : 0,106 dans les deux thèmes (0,387 avant) ; contre Tristesse-fill : 0,121 ; contre Joie-fill : 0,126. Les tests actuels (menthe, zone bleue, Sérénité) passent quand même : ils ne voient pas ce conflit.
- Plusieurs couleurs d'accent : en clair, le citron en aplat, le vert #1b7447 en texte et l'anneau sapin. La règle de CLAUDE.md, « une seule couleur d'accent, le bleu pétrole », et celle de la coche sont à réécrire. Il faut l'accord explicite de l'utilisateur pour modifier CLAUDE.md.
- Distinction par la couleur : en sombre, le citron (lien, onglet actif) contre le texte #eef6ea ne fait que 1,16:1. Seuls la graisse, l'icône pleine et le pouce disent l'onglet actif. En clair, un lien dans un paragraphe contre le texte : 2,16:1 (2,95 en v12.1), sous le 3:1 de WCAG 1.4.1 sans soulignement. --accent-texte et --text-2 en clair : ΔE 0,060, des teintes voisines.
- --donnee en clair : la valeur de la maquette (#5d7f6b) échoue au test du projet (4,03:1 contre 4,5 exigé). J'ai pris une valeur dérivée (#32584d) : à valider à l'œil.
- Les valeurs dérivées (--barre, --desactive, --donnee-1/2/3, --rond sombre) sont de mon calcul, pas de la maquette. Elles gardent les rapports de contraste de la v12.1 : à valider à l'œil.
- Verre : le contraste du texte sur --verre et --verre-epais dépend du contenu qui passe dessous. On ne peut que l'estimer (12,33:1 sur fond plein) ; à vérifier sur iPhone, avec le repli « transparence réduite » vers --bg. Si on écrit le verre avec color-mix(), il faut Safari 16.2 ou plus, et jetons() (tests/aides/couleurs.js) ne le résout pas ; des rgba en dur évitent les deux problèmes.
- Beaucoup de tests et de documents figent la v12.1 : jetons.test.js, v12-documentation.test.js (lit les jetons courants contre la doc v12.1), v11-icone.spec.js, v12-design.spec.js (dePetrole, capsule = --bg, coches), et les références docs/design/retour-claude-design-v3/{tokens-3a.css,README.md}. Il faut une nouvelle référence de jetons (par exemple docs/design/apple-design/tokens-a.css) pour que l'égalité des tests garde un sens.

## Mesures

- Clair, --text #0e3b2e : 12,33:1 sur --bg, 11,29 sur --surface, 10,35 sur --surface-2 (exigé : 4,5).
- Clair, --text-2 #3a6656 : 6,46 sur --bg, 5,91 sur --surface, 5,42 sur --surface-2.
- Clair, --accent-texte #1b7447 : 5,71 sur --bg, 5,23 sur --surface, 4,79 sur --surface-2 (le test attend aujourd'hui 4,73), 5,47 sur --barre #f6faf3.
- Clair, --contour #5d7f6b : 4,40 sur --bg, 4,03 sur --surface, 3,70 sur --surface-2, 4,22 sur --barre (exigé : 3).
- Clair, --sur-accent #0e3b2e sur --accent #c6f36b : 9,76:1 (4,55 en v12.1).
- Clair, --accent #c6f36b (l'aplat) : 1,26 sur --bg, 1,16 sur --surface, 1,06 sur --surface-2. Il n'atteint pas le 3:1 : seul l'anneau le rend visible.
- Clair, --anneau-choix #0e3b2e : 12,33 sur --bg, 11,29 sur --surface, 10,35 sur --surface-2, 9,76 sur le citron.
- Clair, bouton blanc #ffffff sur le citron (interrupteur) : 1,28:1.
- Clair, --donnee : #5d7f6b (maquette) fait 4,03 sur --surface, sous les 4,5 du test ; #32584d fait 7,20 ; #4a6b59 fait 5,37. --donnee-2 #66837a fait 3,73 sur --surface (exigé : 3).
- Clair, piste du volume : --accent-texte contre --line 4,30 ; --accent-texte contre --contour 1,30 ; citron contre --contour 3,49.
- Clair, toast (--bg sur --text) : 12,33.
- Clair, --danger #9e3b2f : 6,65 sur --bg ; texte blanc dessus 6,73 (inchangé).
- Sombre, --text #eef6ea : 13,61 sur --bg, 11,29 sur --surface, 9,19 sur --surface-2.
- Sombre, --text-2 #b9d3c4 : 9,44 sur --bg, 7,83 sur --surface, 6,37 sur --surface-2.
- Sombre, --accent et --accent-texte #c6f36b : 11,77 sur --bg, 9,76 sur --surface, 7,95 sur --surface-2, 10,69 sur --barre #0c3428 ; --sur-accent dessus 9,76.
- Sombre, --contour #6f9f89 : 5,01 sur --bg, 4,16 sur --surface, 3,38 sur --surface-2.
- Sombre, --donnee : #86a898 (maquette) fait 4,79 sur --surface ; #c8d5c9 fait 8,21. --donnee-2 #95a79c fait 4,92.
- Sombre, --fenetre #276651 sur --piste #0e3b2e : 1,84 (v12.1 : 1,97). Citron contre --contour : 2,35. Citron contre --text : 1,16 (lien et onglet actif contre le texte).
- Familles et zones sur la nouvelle base : aucune faute AA. Le -text de zone le plus bas fait 5,63 (zone-vert-text sur --surface-2, clair) et 5,21 (zone-rouge-text sur --surface-2, sombre). Plus aucune famille sous 3:1 sur --surface-2. Le plein de la zone jaune sur --surface clair : 1,32 (toujours sous 3, le liseré reste nécessaire).
- Garde-fous existants qui passent toujours : menthe (ΔE OKLab au plus près 0,130, plancher 0,12) ; zone bleue (141°, plancher 40°) ; Sérénité (0,073 en clair, 0,192 en sombre ; planchers 0,055 et 0,045).
- Garde-fous à ajouter (ΔE OKLab) : --accent-texte contre zone-vert-text 0,038 ; contre emo-joie-text 0,059 ; citron contre zone-jaune-fill 0,106 ; contre tristesse-fill 0,121 ; contre joie-fill 0,126 ; contre zone-vert-fill 0,130.
- Teintes OKLCH de la nouvelle base, pour réécrire petrole() : surfaces claires H 128 à 136 et C ≤ 0,035 ; texte et contour H 159 à 170, C ≈ 0,05 ; base sombre H 164 à 170, C ≤ 0,074 ; citron H 125 et C 0,171 ; --accent-texte clair H 156 et C 0,109.
