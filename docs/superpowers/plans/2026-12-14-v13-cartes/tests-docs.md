# Carte « tests-docs » (v13)

Lecture seule, produite le 14/12/2026 pour la spec v13.

## Résumé

Je recommande 9 lots de construction, un commit chacun, nommés « v13 (N/9) ». Avant eux vient une étape 0 sans code : la spec, le plan et la référence. Tous les lots s'exécutent en série, parce que presque tous touchent tokens.css, composants.css, ecrans.css, v12-design.spec.js et v7-controle.spec.js.

**Lot 0, préparation (sans code).**
- L'utilisateur tranche les 6 questions ouvertes :
  1. figer ou non les écrans de l'émotion aux valeurs v12.1 ;
  2. garder ou non la coche dans .moment-plein ;
  3. le bouton de l'interrupteur et du volume sur citron ;
  4. l'anneau du focus ;
  5. les rayons, 22/32 de la maquette ou 24/24 d'aujourd'hui ;
  6. le plancher de ΔE entre le citron et la zone jaune.
- On écrit une spec courte sur le modèle de la v12.1 (docs/superpowers/specs/2026-11-14-emozio-v12-1-design.md, 7 sections : Pourquoi, décisions de l'utilisateur, ce qui change, ce qui ne change pas, à mesurer, documentation, hors version).
- On écrit un plan compact sur le modèle des v11 et v12 : Objectif, Architecture, Technique, Spec, Contraintes globales, Décisions à ne pas rediscuter, Identifiants, Versions, Méthode, Points de vigilance, puis des tâches en Fichiers / Interfaces / Produit / Tests.
- On commite docs/design/apple-design/ (aujourd'hui non suivi) avec un tokens-a.css aux valeurs exactes.

**Lot 1, jetons A et lisibilité du citron.** Dépend de 0.
- Code : tokens.css, theme-color, manifest, un nouveau jeton --anneau-choix, le focus, l'interrupteur et le volume. On fige aussi --moment-* et le fond de .moment-plein.
- Tests : jetons.test.js, couleurs.js (un garde « sapin » partagé), v11-icone.spec.js, les couleurs de v12-design.spec.js, et un nouveau test qui fige les écrans de l'émotion.

**Lot 2, choix sans coche et enfoncement à l'appui (0,955).** Dépend de 1.
- Code : coche.js et ses 7 appels, --demi-coche, composants.css.
- Tests : v7-fondations, sansCoche à inverser dans v7-controle, v12-design, v7-aujourdhui, v12-spotify.

**Lot 3, grand titre et barre en verre, fin du bandeau.** Dépend de 1.
- On garde le nom accessible du h1, la région role=status « Enregistré », l'échec visible et la compensation du défilement.
- Tests : v7-aujourdhui, v12-design (blocs A et B), v8-fiabilite.

**Lot 4, bas d'écran en capsules flottantes.** Dépend de 3.
- Tests : v6-ergonomie, v7-fondations (onglets), v8-fiabilite, parcours-quotidien.
- Dans controle.js : mesurer le contraste sur le verre, et les cibles qui passent sous les capsules.
- On remesure la hauteur du soir.

**Lot 5, ressort et pouces glissants.** Dépend de 2 et 4.
- Nouveau module ui/ressort.js, un intégrateur pur testé par node --test.
- Le pouce va sous Segmente (18 appels) et sous les onglets.

**Lot 6, feuille du bas tirée au doigt.** Dépend de 5.
- feuille.js sert 3 composants. On garde Échap, Fermer, le toucher hors de la feuille et le retour du focus. On ajoute un e2e du tirage.

**Lot 7, listes groupées et typographie resserrée.** Dépend de 3.
- Il peut passer avant 5 et 6, mais toujours en série.

**Lot 8, accessibilité et contrôle global.** Dépend de 1 à 7.
- Les versions calmes pour reduced-transparency, contrast more et reduced-motion.
- Une liste ECRANS_V13 dans v7-controle, en clair et en sombre, du texte par défaut au très grand texte (33 à 53 px).

**Lot 9, documentation et version 13.0.0.** Dépend de 8.
- CLAUDE.md, decisions.md, integration.md, recette-iphone.md, v6-specification.md.
- v12-documentation.test.js est à adapter, v13-documentation.test.js à créer.
- package.json passe à 13.0.0, puis npm run precache, puis npm test complet, puis relecture et contre-relecture.

**Variante : 6 lots** (1+2, 3+4, 5+6, 7, 8, 9).
- Pour : 6 cycles de npm test au lieu de 9, soit environ 2 h 30 de tests en moins.
- Contre : des commits plus gros et des relectures plus difficiles.

**Durée.** Chaque lot demande environ 1 à 3 h de travail d'agent, plus 50 min de npm test. Au total, environ 2 jours de construction.

**Processus de publication.**
1. npm run precache réécrit le bloc <precache> de sw.js et public/js/version.js. Le cache garde son préfixe carnet-.
2. npm test lance precache:check, puis les tests unitaires (Paris, puis UTC), puis les e2e Playwright.
3. Un commit par lot, sans push.
4. Le hook scripts/hooks/pre-push relance npm test.
5. Rien n'est poussé ni publié sans l'accord explicite de l'utilisateur. La limite gratuite de Netlify est atteinte (la v12.1.2 a été « Skipped »).
6. Après un déploiement, comparer https://<site>/js/version.js à public/js/version.js.

**Recommandation pour les tests.** Ne pas réécrire v12-design.spec.js sur place : garder ce qui reste vrai et créer tests/e2e/v13-design.spec.js, comme la v12 l'avait fait pour la v7.

## Éléments

### `tests/unit/jetons.test.js`

**Rôle** : Fige les jetons (valeurs exactes en clair et en sombre), les contrastes AA, les formes 3a, le choix fait, l'interrupteur, les teintes pétrole et l'empreinte des familles et des zones.

**À changer** : Lot 1 et lot 2.
- l.19, `petrole()` (H de 215 à 230, C < 0,05) : à remplacer par un garde « sapin » partagé, base à C < 0,07 et H de 125 à 175 environ. Cela vaut aussi pour l.213-229 (les donnee* doivent passer petrole) et l.248-262 (accent à H 215-230 et C ≥ 0,08).
- l.54-85 : les valeurs exactes de BASE sont à refaire depuis un nouveau docs/design/apple-design/tokens-a.css, et non plus tokens-3a.css. Ajouter les jetons que l'utilisateur n'a pas donnés : barre, desactive, piste, fenetre (#fff / #276651 dans la maquette), rond, donnee (#5d7f6b / #86a898) et donnee-1 à 3. Ajouter --anneau-choix (#0e3b2e en clair, transparent en sombre). Le theme-color passe à #fdfefc / #0a2c22, le manifest à #fdfefc.
- l.149-156 : « 4.73 » (accent-texte sur surface-2) devient 4.79.
- l.171-185 : la table du README de Claude Design est à remplacer par la table v13.
- l.90-95 : t-grand-titre devient 40px, 1.05, −0,022em, en 700. r-carte et r-feuille selon la décision sur les rayons (22/32 ou 24/24).
- l.103-135, formes 3a fondues : à retirer, car le bandeau et la capsule de date disparaissent. À remplacer par les formes de la maquette.
- l.343-373 : le choix fait passe de `box-shadow: none` à `inset 0 0 0 2px var(--anneau-choix)`. La règle de la coche s'inverse : aucune .coche dans un choix. Le transform reste interdit sur aria-pressed, mais scale(.955) est permis sur :active, hors reduced-motion. Le bouton blanc #ffffff de l'interrupteur sur citron est à revoir.
- À ajouter : ΔE entre le citron et la zone jaune et Joie, avec un plancher validé. Un garde que .moment-plein garde ses valeurs v12.1.
- l.378-382, empreinte sha256 des familles et des zones : ne doit pas bouger.

### `tests/aides/couleurs.js`

**Rôle** : Outils sans valeur figée : contraste, oklch, ecartTeinte, ecartOklab, jetons(css), FAMILLES_ROUE, ZONES_ROUE, ROLES.

**À changer** : Rien d'obligatoire. Y ajouter un `sapin(v)` partagé, pour remplacer les deux copies du garde pétrole : jetons.test.js l.19 et `dePetrole` de v12-design.spec.js l.29.

### `tests/aides/controle.js`

**Rôle** : Contrôle global : contrastesFaibles, ciblesPetites (44 pt), motsInterdits, mouvements (reduced-motion), controlerAccent (ronds, lieux, familles, liens).

**À changer** : Lot 4 et lot 8.
- contrastesFaibles prend le premier ancêtre opaque comme fond. Un texte sur verre translucide (barre du haut, capsules) serait donc mesuré sur le fond de la page. Il faut mesurer sur la couleur du verre mélangée (color-mix à 70 ou 84 %), ou sous reduced-transparency.
- ciblesPetites : elementFromPoint peut tomber sur une capsule flottante qui recouvre un contrôle. Faire défiler la cible hors des capsules avant de mesurer.
- mouvements : le ressort doit poser la cible sans transitionrun ni animate() en reduced-motion.
- Le commentaire l.207-209 « 4,73:1 », lu par v12-documentation, devient 4,79:1, ou bien v12-documentation cesse de l'exiger.

### `tests/e2e/v12-design.spec.js`

**Rôle** : Le design v12 et v12.1 de bout en bout (1253 lignes) : choix, coche, roue, champ, interrupteur, pas d'accent sur l'émotion, hauteur du soir, bandeau, capsule de date, Moment difficile, graphiques à l'encre, graisses.

**À changer** : Le fichier le plus touché, aux lots 1 à 4 et 7.
- l.29 : dePetrole et NOMS_BASE passent au sapin.
- l.62-112 : une coche de 16 et « aucune animation sauf background-color et color ». Devient : sans coche, anneau de 2 px en clair, 600, transform permis au toucher, boîtes comparées au repos.
- l.114-151 : focus du champ à 1 px d'accent (invisible en clair) et interrupteur à bouton blanc : nouvelles valeurs.
- l.223-269 : HAUTEUR_SOIR_V11 1611/1915 et +120 : à remesurer, sans desserrer en silence.
- l.308-352 : action-bande .moment en aplat d'accent, onglet en accent-texte. Devient : capsule pleine avec anneau, onglet actif sur un pouce.
- l.362-426 : coche de « Congé / repos » et ciblesPetites('.actions-flottantes').
- l.436-566 (bloc A, bandeau) : surface, coins 30, paddingHaut 57/10, capsule de date en --bg, grand titre 39,95/46,75. Tout est à réécrire pour le grand titre et la barre en verre.
- l.617-714 (bloc B) : garder role=status et l'échec visible, sans « dansLeBandeau ». Revoir la compensation du défilement 640/600.
- l.571-605 : rayons de Moment difficile, selon la décision.
- l.723-773, mot choisi en disque : ne doit PAS changer.
- l.826-886 : nouvelle rampe donnee-1 à 3.
- l.943-962 : volume, bouton blanc sur citron.
- l.1003-1046 : coche dans les grilles de parcours.
Créer v13-design.spec.js plutôt que réécrire sur place.

### `tests/e2e/v7-controle.spec.js`

**Rôle** : Contrôle global de tous les écrans, en clair et en sombre, en très grand texte : débordements, sansCoche, épingles, couleurs des familles, PILULES_PLANCHE, listes groupées 2b, Historique 2b, HERITES.

**À changer** : Lot 2 et lot 8.
- sansCoche (l.116-156) : à inverser. Un choix fait n'a pas de coche, mais un aplat, une graisse ≥ 600 et, en clair, un anneau ≥ 3:1. Les exceptions de la bulle-mot et de la roue-valeur restent.
- Ligne « choix fait sans coche » du test de contraste (l.579-603).
- PILULES_PLANCHE et pilulesDefaites (l.560-633) : ajouter les capsules du bas, le pouce et .groupe. Retirer span.sur-titre, qui n'est plus une capsule.
- debordements : ajouter la barre en verre et les capsules.
- Listes 2b (l.~955-990) et Historique 2b : nouvelles couleurs et nouveaux rayons.
- Ajouter une liste ECRANS_V13 : Aujourd'hui défilé avec la barre, une feuille à mi-tirage, les segments, les onglets, contrast more.

### `tests/e2e/v7-fondations.spec.js`

**Rôle** : Sélection commune (coche de 15 ou 16 au trait 3, la coche ne change pas la largeur, boutons à coche faits à la main) et barre d'onglets (fond --barre, filet, hauteur 50, icônes de 25, sans pilule, actif en accent-texte 600).

**À changer** : Lot 2 : l.6-98 et 239-365 deviennent « aucun choix fait n'a de coche, et sa largeur ne change pas ».
Lot 4 : l.190-235. La barre d'onglets devient une capsule de 64, rayon 32, en verre, avec un pouce en surface-2. Garder les icônes pleines et le contraste ≥ 4,5 du libellé actif.

### `tests/e2e/v7-aujourdhui.spec.js`

**Rôle** : Structure d'Aujourd'hui : position du titre, bande collée aux onglets, « Encore jeudi » dans le bandeau, en-tête façon App Store (39,95/47, sur-titre 13/600 en capitales, ronds ‹ › de 36), bande du bas (fond barre, filet, hauteur 48, Moment difficile de 112 à 114 de large).

**À changer** : Lot 3 : l.48-80, l.165-189, l.311-360.
Lot 4 : l.550-600.
Lot 2 : ~l.261, « leur coche compte ».
Lot 4 : ~l.698, .actions-flottantes.
Garder le nom accessible du h1 et « Encore jeudi jusqu'à 4 h. », placé sous le grand titre au lieu du bandeau.

### `tests/e2e/v6-ergonomie.spec.js + tests/e2e/v8-fiabilite.spec.js`

**Rôle** : Bande collée aux onglets, de même fond plein et sans image (v6-ergonomie l.25-60). geometrieSoir de v8-fiabilite (l.20-100) : en-tête à y = 0, contenu à 47 ou plus, onglets de 50+34, Diagnostic « Hauteur utile 763 px », bandeau « Nouvelle version prête ».

**À changer** : Lot 3 et lot 4.
- Les capsules flottent : la bande est au-dessus de la capsule d'onglets avec un écart, et le contenu passe dessous. L'en-tête ne va plus jusqu'en haut en bandeau.
- La « Hauteur utile » du Diagnostic est à recalculer.
- Le bandeau « Nouvelle version prête » se place sous ou dans la barre en verre.

### `tests/e2e/parcours-quotidien.spec.js`

**Rôle** : Le soir en 5 touchers, et `atteignable` : la bande au-dessus des onglets, la dernière carte au-dessus de la bande, hauteur des actions de 44 à 60, « Enregistré » dans .entete-jour [role=status].

**À changer** : Lot 4. Le test reste vrai si le padding bas couvre la bande, les onglets et l'écart. Les actions de 52 de la maquette passent dans 44-60.
Lot 3. Mettre à jour le sélecteur `.entete-jour [role="status"].visuellement-cache` si la classe change. Le texte « Enregistré » ne change pas.

### `tests/e2e/v9-emotion.spec.js + v11-emotion-clair.spec.js + v10-apres-emotion.spec.js + v9-mot-perso.spec.js`

**Rôle** : Écrans de l'émotion et carte des émotions. Ils lisent le fond et l'encre dans les jetons (clair.bg, moment-plein…).

**À changer** : Lot 1.
- Ces tests suivent les jetons. Si --bg change, ils passent quand même, mais les écrans changent. En cause : `.moment-plein { background: var(--bg) }` (ecrans.css:896), et --moment-gris, --moment-choix, --moment-contour et --moment-filet suivent la base.
- Ajouter un test qui fige les valeurs v12.1 sur .moment-plein : #f8f9fa et #0a1c22 en clair, #080b0d en sombre.
- v9-emotion l.753-755 (coche d'une activité, « Ce que je faisais ») : selon la décision sur la coche dans .moment-plein.

### `tests/e2e/v12-spotify.spec.js + tests/e2e/v11-icone.spec.js`

**Rôle** : v12-spotify, l.550, 570 et 810 : la playlist suivie a sa coche. v11-icone, l.48-54 : theme-color #f8f9fa / #080b0d et manifest #f8f9fa.

**À changer** : Lot 2 : la playlist suivie se reconnaît à son aplat et à sa graisse, avec l'anneau en clair.
Lot 1 : theme-color #fdfefc / #0a2c22, manifest #fdfefc.

### `tests/e2e/v6-rdv.spec.js + v6-1-episode.spec.js + v4.spec.js + v12-refuges.spec.js + v11-geste.spec.js`

**Rôle** : La feuille du bas : Mon plan, En parler au rendez-vous, fiche liée. v11-geste vérifie qu'un départ dans une feuille ignore le geste de retour.

**À changer** : Lot 6.
- Rien ne change si Échap, Fermer, le toucher hors de la feuille et le retour du focus restent.
- Ajouter un e2e du tirage : suivi 1:1, élastique vers le haut, fermeture si la projection dépasse h/2, retour au ressort sinon, aucune animation en reduced-motion.
- glissement.js garde `.feuille` dans IGNORES.

### `tests/unit/performance.test.js`

**Rôle** : Budgets de calcul de l'analyse sur 1 an et 5 ans, et contrôle de croissance du produit relevés × séances.

**À changer** : Rien : il ne touche ni au CSS ni à l'interface. Lancé seul, il passe à 6/6. Il dépend du temps machine (rapport 24 pour un seuil de 10) : ne pas lancer de calculs lourds en parallèle de npm test.

### `tests/unit/v12-documentation.test.js`

**Rôle** : Fige la documentation v12 et v12.1 : la ligne de l'accent dans CLAUDE.md, la dernière entrée de decisions.md, les jetons recalculés depuis tokens.css, « 4,73:1 », --r-carte 24, integration.md, v6-specification §21, la recette v12.1, la version 12.1.2.

**À changer** : Lot 9.
- DEBUT_ACCENT « le bleu pétrole (v12.1) », doesNotMatch(/\bvert\b/) et « coche » exigée : à déplacer dans v13-documentation, sur la nouvelle ligne.
- `titres.at(-1) === TITRE_V121` : chercher l'entrée par son titre.
- L'entrée v12.1 recalcule ses jetons depuis public/css/tokens.css : la faire lire depuis docs/design/retour-claude-design-v3/tokens-3a.css.
- « 4,73:1 » dans tokens.css et controle.js, --r-carte 24, le commentaire de composants.css, la version 12.1.2 et VERSION_APP : à retirer ou à déplacer.
- Créer tests/unit/v13-documentation.test.js sur le même modèle.

### `tests/unit/ressort.test.js (à créer) + public/js/ui/ressort.js (à créer)`

**Rôle** : Le ressort de la maquette : intégrateur semi-implicite, pas de 4 ms au plus, dt plafonné à 1/30, rubber(o, 320, .55), projeter(v, .998).

**À changer** : Lot 5.
- Écrire le calcul en fonctions pures, testables par node --test.
- À tester : convergence vers la cible, aucun dépassement avec un amorti de 1, cible posée tout de suite en reduced-motion, dt plafonné.
- code-mort.test.js exige que le module soit importé.

### `public/css/tokens.css + public/index.html + public/manifest.webmanifest`

**Rôle** : Source des jetons (clair dans :root, sombre dans prefers-color-scheme: dark), du theme-color et du manifest.

**À changer** : Lot 1.
- Base A et accent citron, accent-texte #1b7447 / #c6f36b, --anneau-choix.
- Jetons de verre : --verre à 70 % (66 % en sombre), --verre-epais à 84 % (82 % en sombre), --verre-bord, l'ombre et le scrim.
- --t-grand-titre, rayons, --h-bande, --hauteur-onglets.
- Figer --moment-* et redéclarer le fond dans .moment-plein, si l'utilisateur confirme.
- Le commentaire « 4,73:1 ».
- .ecran-noir et .emo-*/.zone-* inchangés.

### `public/js/ui/composants/coche.js et ses usages`

**Rôle** : coche() est appelé dans multiples.js, pastilles.js, segmente.js, historique.js (filtres), moment.js, rappel.js et refuges-reglages.js. Icones.coche sert aussi dans programme.js (« Faite le ») et questions.js (question abordée).

**À changer** : Lot 2.
- Retirer la coche des choix faits, et --demi-coche des marges.
- Ne pas toucher à programme.js ni à questions.js : ces coches ne marquent pas un choix.
- moment.js (« C'était vers… », « Ce que je faisais ») : selon la décision sur les écrans de l'émotion.

### `CLAUDE.md`

**Rôle** : Règles du projet. La ligne 15 dit « Une seule couleur d'accent, le bleu pétrole (v12.1) … un choix fait garde sa coche ».

**À changer** : Lot 9. Réécrire cette ligne, à la même place, juste avant « Zéro réseau ».
- Palette verte A : le citron #c6f36b pour l'aplat, avec un anneau sapin de 2 px en clair ; le texte d'action en #1b7447 / #c6f36b.
- Un choix fait se lit à son aplat et à son gras, sans coche.
- Inchangé : jamais de rond ni de point sans icône, rien sur l'émotion, les graphiques ni « Réveil la nuit », les zones et les familles, --danger.

### `docs/decisions.md`

**Rôle** : Journal des décisions. Dernière entrée : « 2026-11-14 : v12.1.0 » (l.1934), avec v12.1.1 (l.2028), v12.1.2 (l.2036), puis « En attente de l'utilisateur » (l.2063).

**À changer** : Lot 9. Nouvelle entrée « ## 2026-12-xx : v13.0.0, Apple Design et la palette verte A ».
- Décisions de l'utilisateur.
- Règles levées : « un choix fait garde sa coche », et « rien ne change de taille » pour l'appui seul.
- Deux couleurs d'action en clair.
- Contrastes et ΔE calculés, écarts à la maquette, textes nouveaux à relire.
- Mettre à jour « En attente de l'utilisateur ».

### `docs/design/integration.md`

**Rôle** : Intégration du design. Haut du fichier (l.12-13, 19-20 : « En v12.1 : la base 3a… », « En v12.1 : l'aplat pétrole… ») et sections par version, dont « ## v12.1 » à la l.156.

**À changer** : Lot 9.
- Ajouter une section « ## v13 : Apple Design, la palette verte A (…) » après la v12.1.
- Au haut du fichier, ajouter des lignes « En v13 : … » sans effacer celles de la v12.1, que v12-documentation cherche.

### `docs/recette-iphone.md + docs/v6-specification.md`

**Rôle** : Recette à cocher sur l'iPhone (dernière section : « ## v12.1 », l.63) et journal de la spec (dernière section : « ## 21. v12.1 (14/11) », l.681).

**À changer** : Lot 9.
- Recette : section « ## v13 » après la v12.1. Points à cocher :
  - les couleurs en clair et en sombre ;
  - la barre en verre au défilement ;
  - les capsules du bas, avec rien de caché dessous ;
  - les pouces des segments et des onglets ;
  - la feuille tirée au doigt ;
  - Réduire les animations, Réduire la transparence, Augmenter le contraste ;
  - les écrans de l'émotion inchangés ;
  - le soir toujours en moins de 30 s.
- Spécification : ajouter « ## 22. v13 (…) ».

### `docs/design/retour-claude-design-v3/ et docs/design/apple-design/`

**Rôle** : retour-claude-design-v3 (README.md, tokens-3a.css, formes-3a.css) : la référence de la v12.1. apple-design (maquette.html, avant-aujourdhui.jpg) : la référence de la v13, non suivie par git.

**À changer** : Ne pas modifier retour-claude-design-v3 : c'est l'histoire, et v12-documentation doit y lire les valeurs v12.1.
Lot 0 : commiter apple-design avec un tokens-a.css aux valeurs exactes, et si besoin un formes-a.css, qui deviennent la source de jetons.test.

### `package.json + public/js/version.js + public/sw.js`

**Rôle** : Version de l'app (12.1.2) et précache : scripts/precache.mjs écrit le bloc <precache> de sw.js et version.js. Le cache s'appelle `carnet-${VERSION}`.

**À changer** : Lot 9.
- Passer la version à 13.0.0, puis lancer npm run precache.
- Ne jamais éditer sw.js ni version.js à la main : precache:check échoue sinon.
- Ne jamais renommer le préfixe carnet-.

## Risques

- **Les écrans de l'émotion changeraient sans qu'aucun test ne casse.**
- `.moment-plein { background: var(--bg) }` (ecrans.css:896), et --moment-gris, --moment-choix, --moment-contour et --moment-filet suivent la base.
- Les tests v9, v10 et v11 lisent ces jetons : ils suivent le changement au lieu de le bloquer.
- Il faut figer les valeurs v12.1 dans .moment-plein, et un test qui le prouve.
- **Le citron est illisible sur fond clair** (1,26:1 sur bg, 1,06:1 sur surface-2).
- Un choix fait ne se voit qu'avec l'anneau sapin.
- Le focus de 1 px d'accent ne se voit pas.
- Le bouton blanc de l'interrupteur et du volume fait environ 1,2:1 sur citron.
- En sombre, l'anneau sapin fait 1,21:1 : inutile, et la maquette n'en met pas.
- **Le citron est voisin des émotions.**
- ΔE de 0,106 avec la zone jaune, sous le plancher de 0,12 appliqué à la menthe. 0,126 avec Joie.
- L'accent-texte en clair est à 0,059 du texte de Joie.
- La règle « couleurs réservées aux émotions » est fragilisée : à faire valider avec un plancher écrit.
- **La règle « une seule couleur d'accent » ne tient plus à la lettre** : en clair, l'aplat est citron et le texte d'action sapin #1b7447. CLAUDE.md, v12-documentation et controlerAccent doivent le dire.
- **Retirer la coche contredit « écrans de l'émotion inchangés ».** « C'était vers… » et « Ce que je faisais » utilisent coche(). Il faut décider pour .moment-plein. Les coches qui ne sont pas des choix (« Faite le », questions abordées) restent.
- **Le verre fausse les mesures et les performances.**
- contrastesFaibles ignore les fonds translucides et mesure sur l'ancêtre opaque : risque de faux résultats.
- Un texte sur verre au-dessus de bulles colorées peut tomber sous 4,5:1.
- backdrop-filter peut saccader au défilement sur iPhone : à vérifier sur l'appareil.
- **Les capsules flottantes peuvent cacher du contenu** : des cibles de 44 pt, la dernière carte du soir, des champs au-dessus du clavier, le bandeau « Nouvelle version prête ». Le budget de hauteur du soir (+120 px sur la v11 : 1611 et 1915) est à remesurer, sans desserrer le test en silence.
- **Le mouvement doit rester calme.**
- L'appui à 0,955 lève « rien ne change de taille » (v12) : seulement sur :active, jamais sur l'état choisi.
- Ressort et feuille sont animés en JS : en reduced-motion, aucun transitionrun ni animate(), sinon `mouvements` échoue.
- **La feuille tirée au doigt a trois conflits possibles** : avec son défilement interne (max-height 85dvh, overflow auto), avec le geste de retour (IGNORES .feuille), et avec le pointercancel d'iOS si touch-action n'est pas posé (vigilance 2 de la v11).
- **Les rayons sont figés par deux tests.** La maquette met 22 (groupe, carte) et 32 (feuille), alors que jetons.test et v12-documentation figent --r-carte et --r-feuille à 24. À trancher avant le lot 1.
- **Netlify : la limite gratuite est atteinte.** main@f375235 (v12.1.2) a été « Skipped ». Chaque push compte, et le hook pre-push relance npm test (50 min). Ne rien pousser ni publier sans l'accord explicite de l'utilisateur, et regrouper.
- **Le coût en temps.** npm test dure environ 50 min par commit : 9 lots font environ 7 h 30 de tests en plus du travail. Un e2e instable coûte un cycle complet. performance.test.js dépend du temps machine : ne pas le charger en parallèle.

## Mesures

- **performance.test.js lancé seul** (TZ=Europe/Paris node --test) : 6/6 en 2,3 s. Temps sur 1 an puis 5 ans :
- Analyse : 14,2 et 59,4 ms ;
- Comprendre : 29,5 et 143,3 ms ;
- Vue soignants : 5,9 et 22,8 ms ;
- Historique : 1,5 et 8,2 ms ;
- produit relevés × séances : 1,5 et 36,8 ms (rapport 24, seuil 10).
- **Contrastes en clair, palette A** (sur bg / surface / surface-2) :
- text : 12,33 / 11,29 / 10,35 ;
- text-2 : 6,46 / 5,91 / 5,42 ;
- sur-accent sur accent : 9,76 ;
- accent-texte #1b7447 : 5,71 / 5,23 / 4,79 ;
- contour : 4,40 / 4,03 / 3,70 ;
- accent #c6f36b : 1,26 / 1,16 / 1,06 ;
- anneau #0e3b2e sur bg : 12,33.
- **Contrastes en sombre, palette A** (sur bg / surface / surface-2) :
- text : 13,61 / 11,29 / 9,19 ;
- text-2 : 9,44 / 7,83 / 6,37 ;
- sur-accent sur accent : 9,76 ;
- accent et accent-texte : 11,77 / 9,76 / 7,95 ;
- contour : 5,01 / 4,16 / 3,38 ;
- anneau #0e3b2e sur bg : 1,21.
- **OKLCH** :
- base claire : H de 128 à 170, C ≤ 0,056 ;
- base sombre : H de 164 à 170, C de 0,043 à 0,067 ;
- accent : L 0,905, C 0,171, H 125 ;
- accent-texte en clair : L 0,496, C 0,109, H 156.
Le garde petrole() (H de 215 à 230) échoue sur toute la nouvelle base.
- **ΔE OKLab** :
- citron contre la menthe : 0,130 et 0,142 (plancher 0,12) ;
- citron contre la zone jaune -fill : 0,106, à 36° de teinte ;
- citron contre Joie -fill : 0,126 ;
- accent-texte en clair contre Joie -text : 0,059 ; contre Sérénité -text : 0,073 ;
- en sombre, citron contre Sérénité -text : 0,192 ; contre Joie -text : 0,118 ;
- citron et zone bleue : 141° de teinte.
- **Familles et zones sur la base A** :
- tous les -text ≥ 4,5 sur bg et surface, ≥ 5,2 sur surface-2 ;
- familles --c sur bg clair : de 3,65 à 4,27 ;
- zones --c sur bg : de 3,67 à 4,34 ; sur surface : de 3,36 à 3,97, donc ≥ 3.
- Blanc sur citron (bouton de l'interrupteur et du volume) : environ 1,2:1, valeur estimée et non calculée exactement.
- **Inventaire** :
- coche() : 7 appels dans 7 fichiers (plus Icones.coche dans programme.js et questions.js) ;
- Segmente : 18 appels directs dans 11 fichiers, plus OuiNon ;
- Feuille : 3 composants (Mon plan, En parler, fiche liée) ;
- theme-color figé dans 2 tests (jetons.test l.80-84, v11-icone l.48-54) ;
- formes-3a.css : 26 lignes, dont le bandeau et la capsule de date, qui disparaissent.
