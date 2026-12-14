# Emozio v13 : style « Apple Design », palette verte A, choix sans coche

Spécification écrite le 14/12/2026 d'après la maquette `docs/design/apple-design/maquette.html`, sa contre-relecture (3 relecteurs indépendants) et les réponses de l'utilisateur. Elle s'ajoute à `docs/superpowers/specs/2026-11-14-emozio-v12-1-design.md`, dont les règles valent encore, sauf celles que cette spec nomme (§4).

Cartographie du code et des tests, faite avant d'écrire : `docs/superpowers/plans/2026-12-14-v13-cartes/` (cinq cartes : `couleurs`, `structure`, `interactions`, `coche`, `tests-docs`). Les lots du plan s'y réfèrent pour les fichiers et les lignes.

## 1. Pourquoi

L'utilisateur trouve l'app « un peu froide » et a du mal à voir les changements d'une version à l'autre. Il demande d'appliquer Apple Design à toute l'interface, sauf la carte des émotions, et de tester des verts « comme l'app Atelier Green01 ». Une maquette interactive a servi à choisir ; il retient la **palette A (Atelier : citron et sapin)**.

Il veut toujours : simple, épuré, rapide, sans mécanique d'engagement. Rien de ce qui suit ne touche aux données, au format de sauvegarde, au réseau ni au vocabulaire figé.

## 2. Les décisions de l'utilisateur (14/12, ne se rediscutent pas)

1. **Palette A telle quelle** (§3.1), alors que la contre-relecture a signalé deux conflits (§5.1). Il les accepte ; ils se traitent par des mesures, pas par un changement de palette.
2. **La coche d'un choix fait est retirée pour de bon.** Un choix fait se lit à son aplat d'accent et à sa graisse. La règle écrite (`CLAUDE.md`, spec v12.1 §3.2) change.
3. **Capsules flottantes en verre** pour le bas d'écran (actions et onglets), le contenu défile dessous.
4. **Appliquer Apple Design à l'interface, sauf la carte des émotions** : grand titre qui se range dans une barre en verre, retour dès l'appui, pouce glissant au ressort, feuille du bas tirée au doigt, listes groupées, typographie resserrée, versions calmes pour les réglages d'accessibilité.
5. Pas de publication sans son accord explicite (la limite gratuite de déploiements Netlify est atteinte ; la v12.1.2 est encore « Skipped »).

### 2.1 Mes choix (à relire, la cartographie les a laissés ouverts)

Chacun est une décision que j'ai prise faute de réponse ; l'utilisateur peut la renverser sans coût de refonte.

| # | Question | Choix | Pourquoi |
|---|---|---|---|
| a | Écrans de l'émotion (`.moment-plein`) | **Gelés aux valeurs v12.1** (fond, surfaces, textes), en clair et en sombre | Ils lisent `--bg`, `--surface`… : sans gel ils deviendraient verts. La demande exclut la carte des émotions. |
| b | Coche dans ces écrans | **Gardée** dans `.moment-plein` seulement (« C'était vers… », « Ce que je faisais », famille d'un mot à soi) | Les mêmes composants (`pastilles`, `multiples`) servent la carte ; propriété `coche` à `false` par défaut, passée à `true` par ces écrans. |
| c | Pouce des segments | **Citron avec anneau**, il glisse au ressort sous les segments | Un segment choisi est déjà un aplat d'accent ; le pouce en est la même chose qui bouge. |
| d | Bas d'écran, actions | **Sur Aujourd'hui seulement**, comme aujourd'hui | La maquette les montrait partout pour la démonstration. |
| e | Marge basse des capsules | `max(14px, calc(var(--zone-bas) - 12px))` | À valider sur capture. |
| f | Trous entre capsules et dégradé du bas | **Ils bloquent les touchers** | Un toucher enregistre : un geste perdu sous une capsule est pire qu'un trou. |
| g | Rayons | **Cartes, pastilles : inchangés** ; capsules de verre : 32 | Peu de changement visible hors du verre. |
| h | Retour par glissement du bord, suivi 1:1 | **Hors v13** : le geste de retour n'agit qu'au lâcher, comme aujourd'hui | Risque d'entrer en conflit avec le retour natif d'iOS ; à rouvrir seul. |
| i | Police des titres | **Police actuelle**, interlettrage −0,022 em sur le grand titre | Aucune demande de changement de police. |
| j | Enfoncement à l'appui (échelle 0,955) | **Gardé**, malgré « rien ne change de taille » (v12.1) | Il fait partie d'Apple Design, demandé ; cette phrase de la v12.1 visait la carte des émotions et les bulles. Aucun enfoncement sur `.moment-plein`. |
| k | Plancher d'écart citron / jaune de zone | **0,10** (au lieu de 0,12) pour ce seul couple | Mesuré à 0,106 ; la palette est choisie. L'anneau sapin distingue un choix d'une émotion. Les autres couples gardent 0,12. À remesurer au lot 1. |
| l | Moment difficile et parcours en feuille tirée | **Hors v13** | Pas dans la demande. |

## 3. Ce qui change

### 3.1 Les jetons (palette A)

Valeurs définitives, à reporter à l'identique dans `public/css/tokens.css` (clair dans `:root`, sombre dans `@media (prefers-color-scheme: dark)`). Les dérivés (`--barre`, `--desactive`, `--piste`, `--donnee-*`) sont proposés par la carte `couleurs` et recalculés au lot 1.

| Jeton | Clair | Sombre |
|---|---|---|
| `--bg` | #fdfefc | #0a2c22 |
| `--surface` | #eef6ea | #0e3b2e |
| `--surface-2` | #e1eed9 | #134a3a |
| `--line` | #d3e3cc | #1b5442 |
| `--contour` | #5d7f6b | #6f9f89 |
| `--text` | #0e3b2e | #eef6ea |
| `--text-2` | #3a6656 | #b9d3c4 |
| `--accent` | #c6f36b | #c6f36b |
| `--sur-accent` | #0e3b2e | #0e3b2e |
| `--accent-texte` | #1b7447 | #c6f36b |
| `--fenetre` | #ffffff | #276651 |
| `--donnee` | #32584d (7,2:1 sur la carte) | #86a898 |

Nouveaux jetons : `--anneau-choix` (#0e3b2e en clair, transparent en sombre), `--focus` (#0e3b2e / #c6f36b), `--verre`, `--verre-epais`, `--verre-bord`, `--ombre`, `--scrim`. Ne pas appeler un jeton `--anneau` : le nom existe (focus des écrans de l'émotion).

`theme-color` et le manifest : #fdfefc en clair, #0a2c22 en sombre. L'icône ne change pas.

**Inchangés** : les 4 zones et 7 familles d'émotions, `--danger`, `.ecran-noir` (« Réveil la nuit » reste noir, à l'encre), les jetons `--moment-*` en sombre.

### 3.2 Le citron : ce qu'il peut et ne peut pas faire

Le citron n'atteint pas 3:1 sur le fond clair (1,26) ni sur la surface (1,16). Règles, pour toute la v13 :
- **En aplat** (bouton plein, choix fait, pouce, fenêtre d'une roue, puce sélectionnée) : texte `--sur-accent` dessus, et un anneau intérieur de 2 px `--anneau-choix` (vert sapin en clair). En sombre, le citron tient seul (9,8:1 sur la surface) et l'anneau est transparent.
- **En trait, bord, indicateur, focus, curseur** (contour du focus, champ au focus, piste du volume, onde du mémo, `accent-color` des cases, loupe, interrupteur) : jamais le citron seul en clair. Prendre `--focus`, `--anneau-choix` ou `--accent-texte` selon le cas. La carte `couleurs` en donne la liste.
- **En texte ou icône** : `--accent-texte` (vert 4,5:1 sur `--surface-2` en clair).

### 3.3 Un choix fait, sans coche

- Plus de coche sur `pastilles`, `multiples`, `segmente`, `historique`, `rappel`, `refuges-reglages`, `moment` (hors §2.1 b). `coche.js` ne sert plus qu'aux écrans de l'émotion et aux quatre coches qui ne disent pas « choisi » (case d'une question « abordée », « Faite le … » du Programme, l'icône `coche`, le verbe de l'Aide iPhone) : la carte `coche` les distingue ligne par ligne.
- Ce qui reste pour ne pas dépendre de la couleur seule : `aria-pressed` (VoiceOver dit « sélectionné »), graisse 600 (700 pour un chiffre ; `libelleChoix` reste, il empêche le gras d'élargir le bouton), l'anneau de 2 px (§3.2), le contour 1 px `--contour` d'un choix non fait.
- Avec `prefers-contrast: more` : anneau de 3 px en `--text`, dans les deux thèmes.
- Texte de remplacement de la règle de `CLAUDE.md` : voir la carte `coche`, §« Texte exact proposé » (à reprendre au lot 9).

### 3.4 Structure et verre

- **Grand titre qui se range** : tous les écrans qui ont un titre. Le défilement est celui de la fenêtre ; un seul hook `useGrandTitre` écrit `--p-titre` (0 à 1) et `data-titre-replie` sur `.app`. Barre compacte sticky de `zone-haut + 44 px`, en verre une fois le titre replié ; elle porte « ‹ Retour » (déplacé, pas copié), le titre compact (`aria-hidden`) et le côté droit. Le `h1` garde ses classes et son nom accessible. Fondu du grand titre entre 14 et 44 px de défilement, de la barre entre 30 et 48 px (pas de double titre). Aucune transition CSS liée au défilement.
- **Fin du bandeau d'Aujourd'hui** : le bandeau teinté disparaît. Restent : « Encore jeudi jusqu'à 4 h. » avant 4 h, le message d'échec d'écriture, la région `role=status` « Enregistré », la compensation du défilement.
- **Bas d'écran** : un conteneur `.bas-flottant` rendu par `app.js` hors de `main`, fixé en bas, avec un dégradé qui part de `--bg`. Capsule d'onglets (64 px, rayon 32, verre) ; sur Aujourd'hui, la rangée d'actions (52 px) 10 px au-dessus. Des jetons `--bas-capsules`, `--reserve-onglets`, `--reserve-actions` remplacent les sept calculs de réserve de bas de page et la position du toast.
- **Verre** : `backdrop-filter` avec `-webkit-`, jamais deux surfaces claires translucides empilées ; texte sur verre toujours 4,5:1 (le calque `.bas::before` de la maquette tient le texte-2) ; verre 66 % en sombre, 70 % (fin) et 84 % (épais) en clair.

### 3.5 Mouvement

- **`public/js/ui/ressort.js`** : intégrateur de ressort pur (réponse, amortissement), formules exactes, joué par l'API Web Animations. Amortissement 1 par défaut ; 0,8 seulement après un geste qui avait de l'élan.
- **Retour à l'appui** : module délégué `public/js/ui/appui.js` (échelle 0,955, 90 ms en entrée, 450 ms en sortie) plutôt que `:active` seul, qui ne répond pas sur iPhone sans écouteur `touchstart` et clignote au début d'un défilement.
- **Pouce glissant** sous les segments (18 appels de `Segmente`) et sous les onglets, au ressort. Le `Segmente` passe de boutons séparés à un rail avec un pouce.
- **Feuille du bas tirée au doigt** (`feuille.js`, qui sert trois composants) : suivi 1:1 avec `setPointerCapture`, élan projeté `(v/1000)·d/(1−d)`, d = 0,998, élastique `(o·dim·c)/(dim+c·|o|)`, c = 0,55, interruptible, vitesse reprise au lâcher. Conservés : Échap, bouton Fermer, toucher hors de la feuille, retour du focus. Fermeture animée différée dans `Feuille` elle-même (les quatre appelants ne changent pas). Une vitesse mesurée sur moins de deux échantillons vaut zéro (corrige le bug de la maquette : une pause avant de lâcher ne ferme pas).
- **Versions calmes** : `prefers-reduced-motion` (fondu court à la place des ressorts ; aucun élan), `prefers-reduced-transparency` (verre opaque, sans flou), `prefers-contrast: more` (verre quasi plein, contour net).
- **Listes groupées et typographie** : rubriques en groupes arrondis séparés d'un filet ; interlettrage −0,022 em sur le grand titre, 0 sur le corps.

## 4. Ce qui ne change pas, et ce qui est remplacé

Toutes les règles de `CLAUDE.md` et des specs v12 et v12.1 restent, sauf :
- « Une seule couleur d'accent, le bleu pétrole (v12.1) » devient « le citron (v13) », avec la phrase sur l'anneau et la coche (§3.3). Son sens ne change pas : « choisi » ou « agir », jamais une valeur ni « fait », rien de lui sur les écrans de l'émotion, les graphiques ni « Réveil la nuit ».
- « Un choix fait garde sa coche » (spec v12.1 §3.2) et « jamais la couleur seule » (`docs/decisions.md`, entrée du 2026-11-14) sont remplacés par §3.3.
- « Rien ne change de taille » (v12.1) ne vaut plus que pour la carte des émotions et les écrans de l'émotion.
- Le vert de la v12 (#1c7d36, #30d158) reste banni. Le vert de la v13 est un autre vert, sur une base verte : l'utilisateur sait que c'est un retour au vert, il l'a demandé.

Inchangés : zéro réseau, zéro CDN, pas d'étape de build, CSP, sens des dépendances, vocabulaires figés, format de sauvegarde (`FORMAT_VERSION`, `DB_VERSION`), noms internes `carnet`, saisie du soir en moins de 30 s, aucune mécanique d'engagement.

## 5. À mesurer et à tester

### 5.1 Conflits de couleur relevés, avec leur mesure
- **Citron et couleurs d'émotion** : le citron est à 0,106 de la zone jaune, 0,121 de Tristesse, 0,126 de Joie (plancher du projet 0,12). Voir §2.1 k : plancher 0,10 pour le couple citron / zone jaune, test mis à jour et la raison écrite dans le test. L'anneau sapin sépare un choix d'une émotion ; en Réglages › Émotions, vérifier sur capture que les aplats de zone et le citron ne se confondent pas.
- **Texte d'action vert et zone verte** : `--accent-texte` #1b7447 est à 0,038 du texte de la zone verte #006941. Ils ne se côtoient pas (l'un est une action, l'autre une émotion) ; ajouter dans `jetons.test.js` un plancher explicite pour ce couple, noter sa valeur, ne pas l'affaiblir en silence.
- **Deux accents en clair** (citron en aplat, vert en texte) : assumé, c'est le propre d'Atelier ; les deux disent la même chose (« choisi / agir »).

### 5.2 Mesures
- **Contrastes** WCAG AA, recalculés depuis les jetons, clair et sombre : texte 4,5:1 ; texte large, icônes et contour des choix 3:1 ; texte sur verre 4,5:1 sur les fonds les plus clairs et les plus sombres que le contenu peut mettre dessous. Le citron en aplat est le seul couple sous 3:1 contre le fond, et il porte un anneau.
- **Page du soir** à 390 × 844 : budget de la spec v12 §5.4 (1611 px fermé, 1915 px avec « Sport en détail » ouvert, marge de 120 px, 1729 mesuré contre 1731 de limite). La v13 supprime le bandeau et ajoute une capsule flottante : remesurer, **dire** le nouveau chiffre dans les réserves, ne pas desserrer le test en silence.
- **Contrôle global** (`v7-controle`) : débordement de côté et contraste sur tout le parcours, clair et sombre, du texte par défaut à 53 px, avec les capsules (cibles passant sous les capsules).
- **Écrans de l'émotion** : un test qui fige leurs couleurs aux valeurs v12.1 (fond, capsule, texte), clair et sombre.
- **Mouvement** : un test node du module de ressort (écart avec la boucle de la maquette inférieur à 1 px) ; un e2e du tirage de la feuille (lent puis pause puis lâcher : reste ouverte ; coup sec : se ferme ; vers le haut : élastique puis retour).
- **Performance** : `tests/unit/performance.test.js` est instable (rapport 5 ans / 1 an) ; ne pas le confondre avec une régression de la v13.

## 6. Documentation
`CLAUDE.md` (lignes de l'accent et de la coche), `docs/decisions.md` (entrée « 2026-12-14 : v13.0.0 » : décisions du §2, mes choix du §2.1, la palette, ce qui change dans les règles), `docs/design/integration.md`, `docs/recette-iphone.md` (recette de la v13 : verts en clair et en sombre, capsules, titre qui se range, feuille tirée, choix sans coche, réglages d'accessibilité), `docs/design/v6-specification.md` si ses mesures changent. Version `13.0.0` dans `package.json`, puis `npm run precache`. Les tests de documentation (`v12-documentation.test.js`) suivent ; un `v13-documentation.test.js` est créé.

## 7. Hors de la v13
Pas de nouvelle fonction ni de nouvel écran ; pas de changement de donnée ni de format ; la carte des émotions et les écrans de l'émotion ne changent pas ; retour par glissement du bord suivi 1:1 ; Moment difficile et parcours en feuille tirée ; le défaut du très grand texte d'En consultation (barres à 0 px, point `HERITES`) reste ouvert ; aucune publication sans l'accord de l'utilisateur.
