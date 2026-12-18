# Carte « coche » (v13)

Lecture seule, produite le 14/12/2026 pour la spec v13.

## Résumé

Inventaire fait en lecture seule (git grep, aucun fichier modifié). Hors des écrans de l'émotion, la coche d'un choix fait passe par un seul composant : coche.js, appelé par pastilles.js, multiples.js, segmente.js, historique.js, rappel.js, refuges-reglages.js et moment.js. Le CSS est dans composants.css (lignes 243 à 323). Quatre autres coches ne disent pas « choisi » et restent : la case d'une question « abordée », « Faite le 12/10 » du Programme, l'icône `coche` d'icones.js et le verbe « coche » de l'Aide iPhone. L'interrupteur, l'épingle, la roue, les quatre bulles, les onglets et le select natif n'ont pas de coche. Rien à retirer chez eux.

UN CONFLIT EST À TRANCHER AVANT DE CODER. « Retirée pour de bon » se heurte à « écrans de l'émotion inchangés ». Trois choix dans `.moment-plein` portent la coche par ces mêmes composants partagés : « C'était vers… » (moment.js:134), « Ce que je faisais » (moment.js:447, via multiples.js) et la Famille d'un mot à soi (mot-perso.js:78, via pastilles.js). Retirer la coche partout change donc ces écrans. Ma recommandation : garder la coche dans `.moment-plein` seulement, avec une prop `coche` (false par défaut) sur Pastilles et PastillesMultiples, passée par moment.js et par FormulaireMot quand il est dans l'émotion. Réglages › Émotions perd alors la coche, et le reste aussi.

Pour l'accessibilité, ce qui reste une fois la coche partie :
1. `aria-pressed` : VoiceOver dit « sélectionné ». Inchangé.
2. La graisse : 600, et 700 pour un chiffre. `libelleChoix` est à garder, il empêche le gras d'élargir le bouton.
3. Un anneau intérieur de 2 px, nouveau jeton `--anneau-choix`. En clair #0e3b2e : 11,3:1 sur `--surface`, 9,8:1 sur le citron. Le contour d'un choix non fait reste à 1 px `--contour` (4:1), pour que le passage de 1 px à 2 px foncé se voie bien.
4. En sombre, le citron a 9,8:1 sur `--surface` : la pilule pleine se distingue d'elle-même de la pilule au trait. L'anneau peut y être transparent, comme dans la maquette.
5. Avec prefers-contrast: more : un anneau de 3 px en `--text` dans les deux thèmes.

Cet anneau est indispensable en clair : le citron n'a que 1,16:1 sur `--surface`. Il doit aussi s'appliquer aux aplats des zones (Réglages › Émotions) : en clair, le jaune n'a que 1,32:1 sur `--surface`, le vert 1,49:1 et le bleu 2,32:1.

TEXTE EXACT PROPOSÉ POUR CLAUDE.md (remplace la ligne 15 en entier ; la partie palette est à accorder avec la tâche palette) :
- **Une seule couleur d'accent, le citron (v13).** Il dit « choisi » ou « agir », jamais une valeur ni « fait » : jamais un rond ni un point sans icône (seul un bouton rond qui porte une icône, comme le ▶ du lecteur, peut le porter), rien de lui sur les écrans de l'émotion, dans les graphiques ni sur « Réveil la nuit ». Un choix fait n'a plus de coche (v13) : il se lit à son aplat, à sa graisse (600, 700 pour un chiffre), à `aria-pressed` et à son anneau de 2 px (`--anneau-choix`, vert sapin en clair, où le citron n'a pas 3:1 sur le fond), jamais à la couleur seule ; seuls les écrans de l'émotion gardent la coche de leurs choix. Les couleurs des 4 zones (et des 7 familles, dans les agrégats de l'Analyse et Réglages › Émotions) sont réservées aux émotions, `--danger` à ce qui détruit ; les rubriques n'ont plus de couleur.
(Si tu veux la retirer aussi des écrans de l'émotion, il suffit d'enlever « ; seuls les écrans de l'émotion gardent la coche de leurs choix ».)

## Éléments

### `public/js/ui/composants/coche.js:1-10`

**Rôle** : `coche()` (span .coche aria-hidden + Icones.coche trait 3) et `libelleChoix` (copie en 600 qui fixe la largeur)

**À changer** : RETIRER la coche hors de l'émotion. Garder `libelleChoix`. `coche()` ne sert plus qu'aux écrans de l'émotion (sinon, supprimer). Réécrire le commentaire des lignes 4-5. Renommer le fichier n'est pas utile.

### `public/js/ui/composants/pastilles.js:2,7,18`

**Rôle** : Pastilles : Lieu, grilles des parcours, déclencheur, dessous, intensité, durée, et Famille d'un mot à soi

**À changer** : RETIRER `${coche()}` ligne 18, ou le soumettre à une prop `coche` (false par défaut). Commentaire ligne 7 : « graisse 600 et coche » devient « graisse 600 et anneau ».

### `public/js/ui/composants/multiples.js:3,7,15`

**Rôle** : PastillesMultiples : « Ce qui a pesé/rechargé », effets… et « Ce que je faisais » dans .moment-plein (moment.js:447)

**À changer** : RETIRER, sauf prop `coche` passée par moment.js si l'émotion garde sa coche. Commentaire ligne 7 (« coche devant le choix ») à réécrire.

### `public/js/ui/composants/segmente.js:2,6-7,13`

**Rôle** : Segmente et OuiNon : Sommeil, Traitement, Contact, Sport, Période de l'Analyse et de Comprendre (large, petit), Durée des lecteurs, « Afficher » de Soins et de l'Historique

**À changer** : RETIRER `${coche()}` ligne 13 et l'import. Commentaires lignes 6-7.

### `public/js/ui/ecrans/historique.js:13,75`

**Rôle** : Bascules des filtres (« Avec explosions », « Avec notes »)

**À changer** : RETIRER `${coche()}` et l'import (garder `libelleChoix`).

### `public/js/ui/ecrans/rappel.js:3,35`

**Rôle** : Heures des rappels

**À changer** : RETIRER `${coche()}` (garder `libelleChoix`).

### `public/js/ui/ecrans/refuges-reglages.js:30,335,346`

**Rôle** : Liste des playlists Spotify, la playlist suivie étant pressée

**À changer** : RETIRER `${coche()}` ligne 346. Commentaire ligne 335 : « Celle qui est suivie a sa coche » devient « est choisie (aplat, 600, anneau) ».

### `public/js/ui/ecrans/moment.js:83,134,447`

**Rôle** : « C'était vers… » (ListeVers) et « Ce que je faisais », dans .moment-plein

**À changer** : GARDER (écrans de l'émotion inchangés), à confirmer par l'utilisateur. Si la coche part partout : retirer ligne 134 et l'import ligne 83.

### `public/js/ui/composants/mot-perso.js:14,19-20,78`

**Rôle** : FormulaireMot, Pastilles « Famille », partagé entre moment.js (.moment-plein) et reglages-emotions.js

**À changer** : Ajouter une prop pour garder la coche dans l'émotion et la retirer dans Réglages › Émotions. Commentaire lignes 19-20 : « jamais coché : null ne coche rien » devient « jamais choisi ».

### `public/css/composants.css:243-259`

**Rôle** : Commentaire de la sélection commune (« une coche ✓ devant le libellé, jamais la couleur seule »), règles `.coche`, `[aria-pressed="true"] > .coche`, `--demi-coche` 11px et marges `.coche + *`

**À changer** : RETIRER, ou restreindre à `.moment-plein` : seul `.pastilles.souples` y sert. Réécrire le commentaire : aplat, 600, anneau `--anneau-choix`, aria-pressed. Garder `.libelle-choix` (lignes 262-267).

### `public/css/composants.css:287,313`

**Rôle** : `.pastille[aria-pressed="true"]` et `.segmente button[aria-pressed="true"]`, actuellement `box-shadow: none`

**À changer** : Passer à `box-shadow: inset 0 0 0 2px var(--anneau-choix, transparent)`. Le garder aussi avec `--c-fill` (zones), mais pas dans `.moment-plein` ni `.ecran-noir`.

### `public/css/composants.css:290-298`

**Rôle** : Grilles de parcours : `--demi-coche: 12px` (coche 16 + écart 8) et marges de la liste Spotify

**À changer** : RETIRER les lignes 295-296 et 298. Commentaire lignes 290-293 (« garde la place de la coche ») à réécrire. Le centrage reste.

### `public/css/composants.css:314-323`

**Rôle** : `.segmente.large` et `.petit` : `--demi-coche: 9.5px` et `.coche svg` en 15 px ; commentaire « son libellé et sa coche »

**À changer** : RETIRER `--demi-coche` et les deux règles `.coche svg` (318 et 323). Réécrire le commentaire ligne 314.

### `public/css/ecrans.css:560`

**Rôle** : Commentaire du très grand texte : « le choix fait et sa coche compris »

**À changer** : Enlever « et sa coche ».

### `public/css/tokens.css:12,43-44`

**Rôle** : Commentaires « --c-X-on : texte et coche sur -fill » et « le texte et la coche posés dessus »

**À changer** : Réécrire ces commentaires. Ajouter le jeton `--anneau-choix` : clair #0e3b2e, sombre transparent, `.ecran-noir` transparent, `--text` avec prefers-contrast: more.

### `public/sw.js:95`

**Rôle** : Précache de ./js/ui/composants/coche.js

**À changer** : Ne rien éditer à la main : `npm run precache` le régénère si le fichier est renommé ou supprimé.

### `public/js/ui/composants/questions.js:19-31 ; public/css/ecrans.css:120-138`

**Rôle** : Case à cocher d'une question de rendez-vous « abordée » : un état de liste à faire, à l'encre, avec aria-pressed

**À changer** : GARDER : ce n'est pas un choix fait.

### `public/js/ui/ecrans/programme.js:4,27,36 ; public/css/ecrans.css:1351-1353,1360-1361`

**Rôle** : Coche à l'encre devant « Faite le 12/10 » : un statut, pas un choix

**À changer** : GARDER.

### `public/js/ui/icones.js:59`

**Rôle** : Tracé de l'icône `coche`

**À changer** : GARDER : questions, Programme, écrans de l'émotion.

### `public/js/ui/ecrans/aide-iphone.js:34,43`

**Rôle** : Verbe « coche » dans une consigne des Réglages de l'iPhone

**À changer** : GARDER.

### `public/js/ui/composants/interrupteur.js:3-6 ; public/css/composants.css:95-109`

**Rôle** : Interrupteur role=switch, sans coche : la position du bouton dit l'état

**À changer** : GARDER sans coche. Mais avec le citron, le bouton blanc n'a que 1,28:1 sur le rail : passer le bouton allumé en `--action-on` (#0e3b2e, 9,76:1) et le bord en `--anneau-choix`.

### `épingle (ecrans.css:1392-1393), roue-valeur (composants.css:380), quatre-bulles petites (ecrans.css:988), onglets (composants.css:129-130)`

**Rôle** : Choix sans coche, signalés par une forme : icône remplie, place et 600, anneau, aria-current avec icône pleine et 600

**À changer** : GARDER. Avec le pouce glissant, les onglets gardent l'icône pleine.

### `public/css/composants.css:237 ; public/js/ui/composants/respiration.js:176`

**Rôle** : `.case input` accent-color, que rien n'utilise (CSS mort) ; `<select>` natif, dont la coche est celle du sélecteur iOS

**À changer** : GARDER le select natif. `.case` peut être supprimé ; sinon, accent-color `--anneau-choix`.

### `public/js/domain/apres-coup.js:2 ; public/js/ui/ecrans/apres-coup-liste.js:2 ; public/js/domain/soins.js:62`

**Rôle** : Commentaires « aucune coche » (lignes sans état) et « cochée abordée »

**À changer** : GARDER.

### `tests/unit/jetons.test.js:343-360`

**Rôle** : Titre « avec sa coche » ; regex `box-shadow: none` d'un choix fait (l.355) ; `.coche` display none et inline-flex (l.358-360)

**À changer** : Réécrire : un choix fait porte 600 et `inset 0 0 0 2px var(--anneau-choix…)` ; aucune règle hors `.moment-plein` ne montre `.coche`.

### `tests/unit/v12-documentation.test.js:24,44-48,59,83,165`

**Rôle** : DEBUT_ACCENT (« le bleu pétrole (v12.1) ») et mot « coche » exigé dans la ligne d'accent de CLAUDE.md ; `titres.at(-1) === TITRE_V121` ; « la coche gardée » dans l'entrée v12 et integration.md

**À changer** : Lignes 24-48 et 59 : vont casser (nouvelle ligne CLAUDE.md, entrée v13 dans decisions.md), à reprendre dans un v13-documentation.test.js. Lignes 83 et 165 portent sur des textes historiques : les garder.

### `tests/e2e/v12-design.spec.js:11,40-60,62-89,91-110,355-362,397-410,1001-1010`

**Rôle** : `choixDe` lit la coche ; tests « un choix fait garde sa coche » (16 px, sur-accent), « un chiffre choisi garde sa coche », « Congé / repos avec sa coche » (attend true) ; centrage v12.1.1

**À changer** : Attendre l'absence de coche, 600 et l'anneau 2 px `--anneau-choix` à 3:1 au moins. Le centrage marche sans coche (commentaire à adapter). Ligne 926 (« Faite le… et sa coche à l'encre ») : GARDER.

### `tests/e2e/v7-fondations.spec.js:6,33-96,98,130,239,269,305-350,352-361`

**Rôle** : `verifierChoisi` exige la coche et un trait de 3 ; `choixParTeinte` clone un `.coche` réel d'Aujourd'hui (l.72, 79) ; test « boutons à coche faits à la main »

**À changer** : Retirer l'exigence de coche, sauf pour « C'était vers… » (.moment-plein). `choixParTeinte` casse s'il n'y a plus de `.coche` sur Aujourd'hui : à refaire sans clone, avec un contrôle de l'anneau par teinte. `debordements` (l.361) marche toujours.

### `tests/e2e/v7-controle.spec.js:18,104-157,580,595,673`

**Rôle** : `sansCoche`, contrôle global sur environ 99 écrans en clair et en sombre

**À changer** : Remplacer par « choix fait lisible sans la couleur » : 600 au moins ET (anneau inset de 2 px à 3:1 sur le fond environnant OU aplat à 3:1 sur son fond). Dans `.moment-plein`, garder l'exigence de coche si elle y reste. Garder les exceptions bulle-mot, quatre-bulles, épingle et roue.

### `tests/e2e/v7-parcours.spec.js:240-245,253`

**Rôle** : `styleChoix` renvoie la coche ; `choisi()` attend true

**À changer** : Le 4e élément devient false, ou vérifie l'anneau.

### `tests/e2e/v9-emotion.spec.js:753-755`

**Rôle** : « Ce que je faisais » (.moment-plein) : `.coche svg` visible

**À changer** : GARDER si l'émotion garde sa coche, sinon inverser.

### `tests/e2e/v7-aujourdhui.spec.js:261 ; tests/e2e/v12-spotify.spec.js:550,570,810`

**Rôle** : Commentaires « a sa coche », alors que les assertions portent sur aria-pressed

**À changer** : Reformuler les commentaires. Les assertions restent valides.

### `tests/e2e/v8-apres-coup-rdv.spec.js:186,210,234,262 ; tests/e2e/v8-programme.spec.js:111-113 ; tests/unit/soins.test.js:196 ; tests/unit/apres-coup.test.js:71 ; tests/e2e/v6-apres-coup.spec.js:141 ; tests/aides/mots-interdits.js:33`

**Rôle** : Questions cochées, « Faite le » avec sa coche, absence d'état (✓) dans l'après-coup, ✓ toléré dans un texte

**À changer** : GARDER.

### `CLAUDE.md:15`

**Rôle** : Règle « …et un choix fait garde sa coche » dans la ligne de l'accent

**À changer** : Remplacer toute la ligne par le texte exact donné dans le résumé.

### `docs/design/integration.md:18-20`

**Rôle** : Résumé vivant « Sélection » : « jamais sur la couleur seule… la coche gardée »

**À changer** : Ajouter : « En v13 : l'aplat citron, en pilule, sans coche ; le gras, `aria-pressed` et l'anneau de 2 px (`--anneau-choix`, vert sapin en clair) disent le choix ; un choix non fait sur `--surface`, avec son contour de 1 px. » Les lignes 89, 108, 110, 149, 161 et 164 sont historiques : ne pas les réécrire, mais ajouter une section v13.

### `docs/decisions.md:237,632,695,1096,1704,1798,1805,1822,1872,1877,1971,1980,2014,2025,2031,2033`

**Rôle** : Journal : « la coche gardée », « jamais la couleur seule », « aucun choix fait sans coche »

**À changer** : Ne pas réécrire l'historique. Ajouter une entrée v13 « Règles levées : la coche d'un choix fait (décision de l'utilisateur) », qui cite 1805 et 1971 et dit ce qui la remplace.

### `docs/superpowers/specs/2026-11-09-emozio-v12-design.md:25,107,162,168,188,424,475 ; docs/superpowers/specs/2026-11-14-emozio-v12-1-design.md:31`

**Rôle** : Specs closes : « coche ✓ gardée (règle jamais la couleur seule) », §3.2 de la v12.1

**À changer** : Ne pas modifier. La spec v13 doit dire qu'elle lève la v12 §5.4 et la v12.1 §3.2, point 4.

### `docs/recette-iphone.md:59,65,67`

**Rôle** : Points de recette v12 et v12.1 (« un choix fait garde sa coche »)

**À changer** : Ne pas toucher (sections cochables). Ajouter une section « ## v13 » avec un point « Un choix fait sans coche se lit au soleil en clair (anneau sapin) et la nuit en sombre, et VoiceOver dit sélectionné ».

### `docs/v6-specification.md:250,675,684`

**Rôle** : Résumés v12 et v12.1 (« un choix fait garde sa coche ») ; ligne 250 : « aucun état… coche »

**À changer** : Ajouter un paragraphe v13. Garder la ligne 250.

### `docs/cahier-des-charges.md ; docs/design/prompt-claude-design*.md ; docs/design/retour-claude-design*/ ; docs/superpowers/plans/*`

**Rôle** : Aucune règle de coche dans le cahier ; les autres fichiers sont des archives

**À changer** : Ne rien toucher.

## Risques

- Conflit d'objectif, à trancher par l'utilisateur : « coche retirée pour de bon » ou « écrans de l'émotion inchangés ». Trois choix de `.moment-plein` portent la coche par des composants partagés : « C'était vers… », « Ce que je faisais » et la Famille d'un mot à soi. Un retrait global change ces écrans.
- En clair, le citron n'a que 1,26:1 sur le fond et 1,16:1 sur `--surface`. Sans anneau, un choix fait ressemble à un choix non fait qui aurait perdu son contour. Les seuls repères hors teinte sont l'anneau (de 1 px à 4:1 vers 2 px à 11:1) et le gras, qui se voit peu sur « Oui » ou « 7 ». À vérifier sur l'iPhone au soleil.
- Zones de Réglages › Émotions en clair : jaune 1,32:1, vert 1,49:1, bleu 2,32:1 sur `--surface`. L'anneau doit s'y appliquer aussi (8,5:1 sur le jaune), y compris quand `--c-fill` est posé.
- Segments à pouce de la maquette : en clair, le pouce blanc n'a que 1,10:1 sur `--surface` et son liseré à 45 % 1,74:1, sous le seuil de 3:1 (WCAG 1.4.11). Si le segmenté perd l'aplat citron, son choix fait ne garde que le 600.
- Focus (base.css:29, `outline: 2px solid var(--action)`) : avec le citron, 1,26:1 en clair, le focus devient invisible. Il faut le passer à `--anneau-choix` ou `--text` en clair.
- Interrupteur allumé : bouton blanc sur rail citron, 1,28:1.
- Sans coche, les marges `--demi-coche` partent : les pastilles non choisies perdent 22 à 24 px de réserve. Les boîtes mesurées au pixel bougent une fois (v12-design 4/9, centrage v12.1.1, page du soir +120 px, HERITES), et le défaut accepté de « Congé / repos » peut changer.
- Tests qui cassent : jetons 343-360, v12-design (3/9 et 4/9), v7-fondations (verifierChoisi, choixParTeinte), v7-controle (sansCoche), v7-parcours (styleChoix), v12-documentation (DEBUT_ACCENT, titres.at(-1) dès qu'une entrée v13 arrive). Dans les mêmes tests, l'enfoncement à ×0,955 contredira aussi « ni rebond ni transform ».
- Option CSS seule (coche cachée sauf dans `.moment-plein`) : peu de code, mais un span caché reste dans chaque bouton. Option prop : DOM propre, mais FormulaireMot doit transmettre la prop.

## Mesures

- 1. Demander à l'utilisateur : les écrans de l'émotion gardent-ils la coche ? Recommandation : oui, c'est conforme à « inchangés ».
- 2. Composants : ajouter une prop `coche` (false par défaut) à Pastilles et PastillesMultiples, passée par moment.js et par FormulaireMot dans l'émotion. Retirer `coche()` de segmente.js, historique.js, rappel.js et refuges-reglages.js. Garder `libelleChoix`.
- 3. Jeton `--anneau-choix` dans tokens.css : clair #0e3b2e (11,3:1 sur `--surface`, 9,8:1 sur le citron) ; sombre transparent, car le citron y a 9,8:1 ; `.ecran-noir` transparent ; prefers-contrast: more, `--text` en 3 px.
- 4. CSS : `.pastille[aria-pressed=true]` et `.segmente button[aria-pressed=true]` passent à `box-shadow: inset 0 0 0 2px var(--anneau-choix, transparent); font-weight: 600`. Garder le contour du non fait à 1 px. Supprimer `.coche`, `--demi-coche` et `.coche svg` hors `.moment-plein`. Réécrire les commentaires (composants.css 243-248, 290-293, 314 ; ecrans.css 560 ; tokens.css 12, 43-44).
- 5. Aux mêmes endroits : focus (base.css:29) en `--anneau-choix` en clair ; bouton de l'interrupteur allumé en `--action-on` ; pouce des segments avec l'anneau, ou un contour plein à 3:1.
- 6. Tests : remplacer `sansCoche` (v7-controle) par un contrôle « choix fait lisible sans la couleur » (600 au moins, et anneau de 2 px à 3:1 ou aplat à 3:1), garder la coche exigée dans `.moment-plein`. Mettre à jour jetons.test.js 343-360, v12-design (choixDe, 3/9, 4/9), v7-fondations (verifierChoisi, choixParTeinte, test 305), v7-parcours (styleChoix). Créer v13-documentation.test.js (ligne d'accent de CLAUDE.md, entrée v13, recette v13).
- 7. Docs : remplacer CLAUDE.md ligne 15 par le texte exact du résumé. Ajouter « En v13 » à integration.md 18-20, une entrée v13 « Règles levées » dans decisions.md, une section « ## v13 » dans la recette et un paragraphe v13 dans v6-specification.md. La spec v13 cite la v12 §5.4 et la v12.1 §3.2 comme levées. Ne pas réécrire les sections historiques.
- 8. Vérifier pendant le travail avec `node --test tests/unit/jetons.test.js tests/unit/v12-documentation.test.js`, puis `npm run precache` et `npm test` avant le commit (règle du projet).
- 9. Recette iPhone : en clair au soleil et en sombre la nuit, choisir « Oui » et « 7 » (libellés courts) et vérifier que le choix se lit sans la couleur ; VoiceOver doit dire « sélectionné ».
