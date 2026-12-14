# Carte « structure » (v13)

Lecture seule, produite le 14/12/2026 pour la spec v13.

## Résumé

LECTURE SEULE, rien n'a été modifié, aucun test lancé.

SHELL ACTUEL
- index.html (viewport-fit=cover, theme-color #f8f9fa / #080b0d) charge tokens.css, base.css, composants.css et ecrans.css. main.js force #/aujourdhui, fait window.scrollTo(0,0) à chaque changement de route et rend App dans #app.
- App (app.js) : div.app > [.bandeau-test] > BandeauMaj (si majDisponible et sans parcours ouvert) > l'écran routé (un main.ecran) > Toast > BarreOnglets (cachée si parcoursOuvert).
- Le défilement est celui de la fenêtre : window.scrollY est lu par entete-jour.js, repli.js et historique.js. Ont leur propre défilement : les parcours (.parcours fixed inset 0, z 40, avec .parcours-corps en overflow-y auto), .moment-plein (hors périmètre) et la feuille (.voile z 50 > .feuille, max-height 85dvh). Aucun overflow sur html, body ou main : position sticky marche déjà (.bandeau et .selecteur-periode en top 0).
- Zones sûres : lues seulement dans tokens.css (--zone-haut, --zone-bas, --zone-gauche, --zone-droite) et remises à 0 dans main sous le bandeau (.bandeau ~ main).
- Bas de l'écran : barre d'onglets pleine (fixed, 5 + 45 = --hauteur-onglets 50, plus zone-bas, fond --barre, filet). Sur Aujourd'hui seulement, la bande .actions-flottantes (fixed, --h-bande 64, collée aux onglets, même fond) porte Moment difficile, Émotion (aujourd'hui seulement) et Épisode (.fab).
- Réserve en bas de page : 100 px + zone-bas pour .ecran, .fiche, .analyse, .export-psy et .soignants ; 50 + zone-bas pour .soins ; 50 + 64 + 24 + zone-bas pour Aujourd'hui. Le toast est à 122 px + zone-bas.
- Haut de l'écran : chaque écran rend son titre dans son main.
  - Entete sans retour : h1.titre-onglet (4 onglets racine et Attente).
  - Entete avec retour : header.entete-pousse > .barre-retour (‹ Retour + slot droite) + h1.titre-ecran + .temoin-texte (22 écrans poussés).
  - EnteteJour (Aujourd'hui et un jour passé) : le bandeau teinté --surface, arrondi 0 0 30 30, qui déborde sous la zone sûre.
- Budget de hauteur de la page du soir (v12-design, 390 × 844, sans zones sûres) : 1729 px pour une limite à 1731 (1611 + 120). Il reste 2 px de marge. Avant 4 h : 1751, toléré +22.

PLAN v13
(a) Grand titre qui se range dans une barre de verre
- Un hook useGrandTitre (nouveau fichier ui/composants/grand-titre.js), appelé par Entete et EnteteJour. Il écoute le défilement (passif, rAF) et écrit sur .app une variable --p-titre (de 0 à 1, formules de la maquette) et un attribut data-titre-replie.
- Pas de transition CSS ni d'animation liée au défilement : base.css les coupe sous « réduire les animations », et les tests les comptent comme des mouvements.
- Une barre compacte .barre-haut, sticky en haut, de hauteur zone-haut + 44, en verre seulement une fois le titre replié. Elle porte le bouton ‹ Retour existant (déplacé, pas copié), le titre compact au centre (aria-hidden) et le slot droite. Le h1 garde ses classes.
- Sur les onglets racine, la barre ne porte que le titre et chevauche le grand titre, comme dans la maquette, pour ne pas ajouter 44 px.

(b) Capsules flottantes en bas
- Un conteneur global .bas-flottant, rendu dans app.js hors de main : fixed en bas, avec un dégradé ::before qui part de --bg.
- Il porte la capsule d'onglets (64 px, rayon 32, verre, pouce glissant à ressort). Sur Aujourd'hui, la rangée d'actions (52 px) se pose 10 px au-dessus.
- Des jetons --bas-capsules, --reserve-onglets et --reserve-actions remplacent les 7 calculs de bas de page et la position du toast.

(c) CSS à réécrire
- Palette A et jetons de verre dans tokens.css.
- Dans composants.css et ecrans.css : .onglets, .actions-flottantes, .action-bande, .fab, le bandeau .entete-jour, .btn, .pastille et .segmente (pression à .955, anneau de 2 px, plus de coche ni de --demi-coche), .feuille (poignée, glisser), .selecteur-periode, .pied-collant, et l'impression.
- formes-3a.css et tokens-3a.css cessent d'être la référence de jetons.test.js.

À TRANCHER AVANT DE CODER
1. Actions sur tous les onglets (maquette) ou sur Aujourd'hui seul (app).
2. Bas des capsules sur iPhone : 14 px ou zone-bas − 12.
3. Le dégradé avale-t-il les touchers ? Je le recommande, car un toucher enregistre.
4. Nouveau budget de la page du soir.

## Éléments

### `public/index.html et public/manifest.webmanifest`

**Rôle** : Coquille HTML : viewport-fit=cover, theme-color clair et sombre, ordre des 4 feuilles CSS, background_color et theme_color du manifeste.

**À changer** : theme-color #fdfefc (clair) et #0a2c22 (sombre), même chose dans le manifeste (jetons.test.js les compare à la palette). Ne pas ajouter de 5e feuille CSS, sinon il faut aussi la mettre dans le précache (npm run precache).

### `public/js/app.js`

**Rôle** : Shell : div.app, BandeauMaj, écran routé (main.ecran), Toast, BarreOnglets. Masque onglets et bandeau quand parcoursOuvert.

**À changer** : Remplacer BarreOnglets par un composant BasFlottant (div.bas-flottant > nav.onglets en capsule), hors de main, pour échapper aux transform de .entree-veille et .entree-lendemain. Le cacher quand parcoursOuvert, comme aujourd'hui. Poser --h-bandeau sur .app : BandeauMaj mesure sa hauteur avec un ResizeObserver, pour que la barre de verre sticky se cale dessous. Le titre compact reste dans chaque écran (voir entete.js), pas dans app.js : le slot droite porte des éléments vivants (indicateur role=status, lien Modifier) qu'on ne doit pas dupliquer.

### `public/js/main.js`

**Rôle** : Démarrage : force #/aujourdhui, window.scrollTo(0,0) au changement de route, retour à Aujourd'hui après 30 min d'absence, rendu de App.

**À changer** : Rien de structurel. Après le scrollTo(0,0), --p-titre doit repartir à 0 : le hook le recalcule au montage, mais il faut aussi le remettre à zéro au démontage pour qu'une barre repliée ne reste pas affichée d'un écran à l'autre.

### `public/js/ui/composants/entete.js`

**Rôle** : En-tête des écrans titrés. Sans retour : header.entete-onglet > h1.titre-onglet + droite. Avec retour : header.entete-pousse > .barre-retour (button.retour + droite) + h1.titre-ecran + span.temoin-texte. Branche useGesteRetour et useDebordeDeCote.

**À changer** : 1. Rendre un Fragment : main > div.barre-haut (sticky, top var(--h-bandeau, 0px), padding-top var(--zone-haut), hauteur zone-haut + 44, bord à bord) suivi du header.
2. Garder header.entete-pousse enfant direct de main.ecran (sélecteur touch-action d'ecrans.css l.410-413 et v11-geste l.393), ainsi que h1.titre-ecran, h1.titre-onglet et .temoin-texte dans le header (v11-geste l.513).
3. Déplacer .barre-retour (Retour + droite) dans .barre-haut, sans le dupliquer : des dizaines de tests font getByRole('button', {name:'Retour', exact:true}) en mode strict.
4. Ajouter dans la barre un span.titre-compact aria-hidden, au centre, d'opacité var(--p-titre).
5. Onglets racine : la barre n'a que le titre compact, avec margin-bottom -44px et pointer-events none tant qu'elle n'est pas repliée, pour ne pas ajouter de hauteur.
6. Appeler useGrandTitre(refH1).
Autre montage possible : .entete-pousse en display: contents, qui garde l'ordre DOM des tests, mais le header perd sa boîte. L'accessibilité est alors à vérifier dans WebKit.

### `public/js/ui/composants/grand-titre.js (nouveau)`

**Rôle** : Hook useGrandTitre : relie le défilement de la fenêtre à la barre compacte.

**À changer** : Écouteur scroll passif + rAF. p = clamp((bas de la barre − bas du h1 + 18) / 18) environ, ou les formules de la maquette (barre : (y−30)/18 ; grand titre : 1 − (y−14)/30), calculées à partir de la position du h1 plutôt que de scrollY brut, pour tenir compte du bandeau et de la ligne d'erreur d'EnteteJour. Écrire --p-titre sur .app, et data-titre-replie quand p ≥ 0,5 (sert à pointer-events et aux tests). Aucune transition. Nettoyage au démontage. Mettre la partie pure (clamp, formules) à part pour un test node --test.

### `public/js/ui/composants/entete-jour.js`

**Rôle** : En-tête d'Aujourd'hui et d'un jour passé : header.entete-jour > [.barre-retour depuis l'Historique] > .ligne-jour (.titre-jour h1 avec aria-label, span.grand-titre, span.sur-titre en capsule, input.choix-date par-dessus ; .navs-jour ‹ ›) > p.sous-jour (« Encore jeudi jusqu'à 4 h. ») > p[role=status]. Un useLayoutEffect compense le défilement quand la ligne d'erreur apparaît.

**À changer** : Même montage qu'Entete : une .barre-haut sticky avant le header, avec le titre compact (« Aujourd'hui » ou le nom du jour) et le Retour quand on vient de l'Historique. La .barre-retour sort alors de .entete-jour, ce qui touche v12-design l.473. Garder l'aria-label du h1, .grand-titre, .sur-titre et l'ordre DOM (v12-design l.275-302). Les ‹ › restent dans le grand en-tête et défilent avec lui. Appeler useGrandTitre. La compensation de défilement reste valable, car la barre sticky ne change pas la hauteur du document.

### `public/js/ui/ecrans/aujourdhui.js`

**Rôle** : Écran du soir. main.ecran.aujourdhui (+ entree-veille ou entree-lendemain pendant le glissement de jour) : EnteteJour, champs, replis, Ma journée, pied. Il rend la bande div.actions-flottantes > a.action-bande.moment-difficile, a.action-bande.moment (aujourd'hui seulement), a.fab (Épisode).

**À changer** : Garder les 3 actions ici (elles dépendent de date === aujourdhui) et les classes, que les tests visent. Ne changer que le CSS : rangée fixed au-dessus de la capsule d'onglets, grille 1fr 1.05fr 1fr, capsules de 52 px, Émotion en accent avec anneau de 2 px, les deux autres en verre épais. Si on décide d'afficher les actions sur tous les onglets, les sortir dans BasFlottant (app.js) avec un drapeau pour Émotion. Ajouter .barre-haut à l'exclusion :not(.actions-flottantes) des animations d'entrée.

### `public/js/ui/ecrans/ma-journee.js`

**Rôle** : Ce n'est pas « Ma journée » : c'est Réglages › Le soir (route reglages-journee), un écran poussé : main.ecran.fiche.ma-journee, Entete titre « Le soir » avec retour, liste .carte-groupe.avec-carres (flèches et Interrupteur).

**À changer** : Rien de spécifique : il hérite d'Entete (barre compacte) et de .fiche (réserve du bas). Vérifier que le glisser de Retour (v11-geste l.89, glisser sur .barre-retour) marche toujours avec la barre devenue sticky.

### `public/js/ui/composants/barre-onglets.js`

**Rôle** : nav.onglets[aria-label=Navigation principale] avec 5 a.onglet (aria-current=page, icône pleine si actif, .onglet-icone, .onglet-libelle). ONGLETS_V1 : aujourdhui, analyse, bien-etre, soins, reglages.

**À changer** : Capsule : ajouter un span.pouce-onglet aria-hidden, positionné en useLayoutEffect d'après offsetLeft et offsetWidth de l'onglet actif, et déplacé par un ressort JS (réponse .32, amorti .86). Le ressort saute à la cible si matchMedia('(prefers-reduced-motion: reduce)') est vrai : les tests de mouvement ne voient pas un rAF. Garder les noms accessibles, aria-current et les classes.

### `public/js/ui/composants/bandeau-maj.js`

**Rôle** : div.bandeau[role=status] « Nouvelle version prête », avec « Sauvegarder d'abord » et « Recharger ». Sticky en haut, z 20 ; il prend la zone sûre et remet --zone-haut à 0 dans main.

**À changer** : Publier sa hauteur (ResizeObserver → --h-bandeau sur .app) pour que .barre-haut se cale dessous (top: var(--h-bandeau)). Le verre de la barre ne doit pas passer sous le bandeau. Option : rendre le bandeau en verre lui aussi, mais il doit rester lisible (contrastesFaibles).

### `public/js/ui/composants/toast.js`

**Rôle** : div.toast (role=status), fixed à 122 px + zone-bas, z 45. En parcours, .toast.en-haut, ancré sous la tête du parcours par anchor positioning.

**À changer** : Seul le CSS change : bottom = var(--reserve-onglets) + 8, ou var(--reserve-actions) + 8 si html:has(.actions-flottantes). Il reste au-dessus des capsules (z 45 > z capsules) et sous .voile (z 50, test v8-fiabilite l.215-236).

### `public/js/ui/composants/parcours.js`

**Rôle** : CadreParcours : div.parcours[role=dialog] fixed inset 0 > header.parcours-tete (Fermer, .nom, .reperes) > .parcours-corps (défile) > footer.parcours-pied. usePleinEcran pose parcoursOuvert.

**À changer** : Pas de grand titre repliable ici : .titre-parcours reste dans .parcours-corps. Option de finition : de la pression et du verre sur .parcours-tete et .parcours-pied, sans toucher la hauteur des étapes. BasFlottant doit être masqué par parcoursOuvert, comme l'est BarreOnglets aujourd'hui.

### `public/js/ui/composants/feuille.js`

**Rôle** : div.voile.voile-feuille > section.feuille[role=dialog] > .feuille-tete (h2.titre-carte + Fermer). Se ferme sur Échap ou un toucher dehors. Pas de glisser.

**À changer** : Ajouter une poignée, et le glisser 1:1 de la maquette : pointer capture, élastique vers le haut rubber(o, 320, .55), vitesse mesurée sur 90 ms, fermeture si y + projeter(v) > h × .5, ressort d'ouverture .42/.86 et de fermeture .34/1. Sous réduire les animations, ouvrir et fermer d'un coup. Garder Fermer, Échap et le toucher sur le voile. CSS : left, right et bottom à 8 px, rayon 32, padding-bottom calc(20px + zone-bas) à revoir.

### `public/js/ui/composants/segmente.js, coche.js, pastilles.js, multiples.js, et les appels à coche() dans ecrans/historique.js, moment.js, rappel.js, refuges-reglages.js`

**Rôle** : Choix à aria-pressed : coche() rend span.coche ; libelleChoix() rend span.libelle-choix[data-libelle], qui réserve la largeur du gras.

**À changer** : Retirer coche() des 7 fichiers qui l'appellent, et coche.js si plus rien ne l'importe (code-mort.test.js signale les classes CSS orphelines). Garder libelleChoix : le choix devient gras, et la largeur ne doit pas bouger. Segmente : un rail avec un span.pouce-segment aria-hidden déplacé par le même ressort. Le texte et aria-pressed restent sur les boutons. Une coche reste dans une case à cocher (questions de rendez-vous, Interrupteur) : ce n'est pas un choix à aria-pressed.

### `public/js/ui/composants/repli.js et public/js/ui/ecrans/historique.js`

**Rôle** : repli.js : à l'ouverture (caler), cale le repli en haut, décalé de la hauteur du .bandeau + ECART_SOUS_BANDEAU, ou de scroll-margin-top. historique.js garde et restaure window.scrollY.

**À changer** : Le décalage doit inclure la barre compacte : elle couvre zone-haut + 44 une fois le titre replié. Mettre .repli { scroll-margin-top: calc(8px + var(--zone-haut) + 44px) } et ajouter la hauteur de .barre-haut dans repli.js. Cela change hautDuRepli, de 8 à 52 (v6-1-aujourdhui l.205-280). La restauration de l'Historique reste juste, mais --p-titre doit être recalculé après le scrollTo de restauration.

### `public/js/ui/composants/geste-retour.js et public/js/ui/glissement.js`

**Rôle** : useGesteRetour (glisser du bord pour revenir) et useDebordeDeCote (bascule .deborde-de-cote sur .app d'après .temoin-texte). departIgnore écarte les zones qui défilent de côté et la liste IGNORES.

**À changer** : Ajouter .bas-flottant et .barre-haut à IGNORES ? Non : la barre de verre doit garder le geste retour, comme .barre-retour aujourd'hui (v11-geste l.89). Vérifier seulement que le pouce des onglets et le glisser de la feuille arrêtent la propagation, pour ne pas déclencher le retour ni le changement de jour.

### `Écrans titrés (public/js/ui/ecrans/*.js)`

**Rôle** : Tous passent par Entete ou EnteteJour, donc par la barre compacte.

**À changer** : Rien à changer dans les écrans eux-mêmes, sauf .selecteur-periode et .pied-collant. Les parcours, .moment-plein, le guide et la page code-spotify (h1.titre-onglet direct, sans Entete) n'ont pas de barre compacte.
- Onglets racine (h1.titre-onglet) : Analyse, Bien-être, Soins, Réglages, et Attente (titre variable).
- Aujourd'hui et un jour passé : EnteteJour, avec ‹ Retour depuis l'Historique.
- Écrans poussés (h1.titre-ecran + ‹ Retour) :
  - depuis Réglages : Aide iPhone, Diagnostic, Tout effacer, Listes (l'index et chaque liste), Le soir, Rappels, Émotions, Moment difficile, Me ressourcer, Importer une sauvegarde ;
  - depuis Aujourd'hui : Après coup ;
  - depuis l'Analyse : Comprendre, Historique ;
  - depuis Bien-être : entrée (titre variable), Programme, Mes refuges (slot droite « Modifier »), Réglages de Mes refuges ;
  - depuis Soins : Export PSY, Vue soignants, Rendez-vous et Traitement (slot droite « Enregistré », role=status) ;
  - Mon plan.

### `public/js/ui/ecrans/analyse.js, comprendre.js, soins.js`

**Rôle** : Analyse et Comprendre : div.selecteur-periode sticky en top 0 (Segmente Période). Soins : div.entretoise + p.pied-collant sticky en bas, sur l'onglet Traitement.

**À changer** : Le sélecteur collé doit venir sous la barre de verre : top: calc(var(--h-bandeau, 0px) + var(--zone-haut) + 44px). Son fond --bg passe au verre, ou reste plein. Le pied collant se pose sur la réserve des onglets : bottom: var(--reserve-onglets).

### `public/css/tokens.css`

**Rôle** : Unique source des jetons : palette v12.1 bleu pétrole clair et sombre, .ecran-noir, rôles .emo-* et .zone-*, --moment-*, zones sûres, --hauteur-onglets 50 (l.167), --h-bande 64 (l.165), --cible 44, --cible-grille 48, --marge 16, --t-grand-titre, --l-grand-titre, --t-ecran, --l-ecran, --duree* mises à 0 sous réduire les animations.

**À changer** : 1. Palette A, clair et sombre (bg, surface, surface-2, line, contour, text, text-2, accent #c6f36b, sur-accent #0e3b2e, accent-texte).
2. --anneau-choix (#0e3b2e clair).
3. Verre : --verre (bg à 70 %), --verre-epais (84 %), --verre-bord, --flou (24 px, saturate 180 %), --ombre, --scrim.
4. Capsules : --h-capsule-onglets 64px, --h-capsule-action 52px, --ecart-capsules 10px, --bas-capsules (14px ou max(14px, zone-bas − 12px)), --reserve-onglets = bas + 64 + 16, --reserve-actions = reserve-onglets + 52 + 10.
5. Approche serrée des titres (−.022em, interligne 1.05).
6. Retirer --barre, --hauteur-onglets et --h-bande, ou les redéfinir.
7. Ne pas toucher aux couleurs des 4 zones ni des 7 familles.

### `public/css/base.css`

**Rôle** : .titre-onglet et .titre-ecran en 700 var(--t-ecran)/var(--l-ecran), titres de question et de carte, .chargement, réduire les animations (transition et animation à none !important), :focus-visible en --action, liens en --accent-texte.

**À changer** : Ajouter les règles d'accessibilité globales.
- @media (prefers-reduced-transparency: reduce) : .barre-haut, .bas-flottant et les capsules prennent un fond plein --bg ou --surface, sans backdrop-filter.
- @media (prefers-contrast: more) : bordure inset de 1.5px en --text-2.
- @media (prefers-reduced-motion: reduce) : :active { transform: none }, car la réduction de taille est un état, pas une transition, et la règle actuelle ne la retire pas.
Si les titres racine passent à 40 px comme dans la maquette, c'est ici (.titre-onglet). jetons.test.js l.91 et l.632 vérifient les graisses et les tailles.

### `public/css/composants.css`

**Rôle** : Composants partagés :
- .ecran (l.8, padding-bottom calc(100px + zone-bas)), .entete-onglet, .entete-pousse, .barre-retour, .retour ;
- .btn, .btn-plein, .pilule, .pastille, .segmente (.large, .petit), .roue-choix ;
- .coche { display:none } et [aria-pressed=true] > .coche, les marges --demi-coche, .libelle-choix::after ;
- .onglets (l.114-120 : fixed, --barre, filet ; html:has(.actions-flottantes) .onglets sans filet ; .onglet min-height 45) ;
- .bandeau (l.134, sticky), .toast (l.153, bottom 122px), .voile, .fab (fixed, bottom 57 + zone-bas : ne sert que dans la bande), .parcours*, .repli { scroll-margin-top }.

**À changer** : 1. .ecran : padding-bottom: var(--reserve-onglets).
2. Nouvelles règles .barre-haut et .titre-compact : verre selon .app[data-titre-replie], opacité var(--p-titre). .barre-retour passe dans la barre (min-height 44).
3. .onglets devient .bas-flottant > nav.onglets : capsule de 64 px, rayon 32, padding 4, verre, flou 26, .pouce-onglet en surface-2. .bas-flottant::before porte le dégradé : inset −34px 0 0, de --bg à 88 % jusqu'à transparent.
4. .btn, .pastille, .segmente button, .action-bande, .onglet : :active { transform: scale(.955); transition .09s }, relâche .45s cubic-bezier(.2,.9,.25,1).
5. Choix fait : fond accent, graisse 600 ou 700, box-shadow inset 0 0 0 2px var(--anneau-choix). Supprimer .coche et --demi-coche.
6. .segmente : rail en surface-2, pouce absolu.
7. .toast : bottom selon la réserve.
8. .fab : ses règles fixed isolées deviennent inutiles (la rangée la positionne).
9. .repli : scroll-margin-top + 44px.
10. Contrôler aussi .carte (rayon 22 ?) et les listes groupées (filet décalé) selon la maquette.

### `public/css/ecrans.css l.97-100, 178, 215, 736 et 1529`

**Rôle** : .pied-collant (sticky, bottom hauteur-onglets + zone-bas), .soins (padding-bottom idem, min-height 100dvh), .fiche, .analyse, .export-psy et .soignants (padding-bottom 100px + zone-bas), .selecteur-periode (sticky top 0, z 5, fond --bg).

**À changer** : Tout remplacer par var(--reserve-onglets) ; .selecteur-periode prend top: calc(var(--h-bandeau, 0px) + var(--zone-haut) + 44px). Un seul jeton évite que les 7 calculs dérivent séparément.

### `public/css/ecrans.css l.394 et l.410-438`

**Rôle** : l.394 : l'impression masque .onglets, .entete-pousse, .entete-onglet, .bandeau, .toast. l.410-413 : touch-action pan-y pinch-zoom sur .app:not(.deborde-de-cote):has(> main.ecran > .entete-pousse). l.424-429 : html:has(main.aujourdhui) scroll-padding-bottom ; .aujourdhui gap 6, padding-top zone-haut, padding-bottom 50 + 64 + 24 + zone-bas. l.432-435 : .entree-veille et .entree-lendemain > :not(.actions-flottantes). l.438 : .bandeau + .aujourdhui.

**À changer** : 1. Impression : masquer aussi .bas-flottant et .barre-haut.
2. touch-action : garder le sélecteur. Si .entete-pousse change de place ou passe en display: contents, le :has(> main.ecran > .entete-pousse) doit toujours trouver un nœud.
3. .aujourdhui : padding-bottom var(--reserve-actions) ; scroll-padding-bottom var(--reserve-actions) ; ajouter scroll-padding-top: calc(var(--zone-haut) + 44px) sur html pour les focus clavier et scrollIntoView.
4. Exclure aussi .barre-haut des animations d'entrée : :not(.actions-flottantes, .barre-haut).

### `public/css/ecrans.css l.440-514`

**Rôle** : Le bandeau teinté v12.1 :
- .entete-jour : margin −zone-haut −marge 8, padding zone-haut + 10 / 18, fond --surface, rayon 0 0 30 30 ;
- .ligne-jour, .titre-jour h1 (column-reverse, gap 6), .grand-titre (700, .01em), .sur-titre (capsule --bg, 5 × 12, majuscules, .03em), .choix-date, .navs-jour, .nav-jour::before (rond), .entete-jour > .barre-retour, .sous-jour ;
- .entete-jour + .carte-champ (l.509, 514).

**À changer** : 1. Retirer le fond, les marges négatives et le rayon de .entete-jour. padding-top ≈ zone-haut + 12, comme le padding 62 = 50 + 12 de la maquette.
2. .sur-titre en capsule --surface, comme dans la maquette.
3. .grand-titre : 40px, interligne 1.05, −.022em, 700.
4. Revoir .entete-jour + .carte-champ, dont le filet avait été retiré sous le bandeau.
5. Chaque px compte, voir le budget de hauteur.

### `public/css/ecrans.css l.666-676 et l.773-800`

**Rôle** : .actions-flottantes : fixed, bottom hauteur-onglets + zone-bas, z 9, hauteur --h-bande, fond --barre, filet. l.777-800 : container bande / inline-size, .action-bande et .fab statiques de 48 de haut en pilule, surface + contour, 15/600 ; .moment-difficile 6.65rem sur 2 lignes ; .moment flex 1.2 en accent ; .fab flex 1 ; @container (max-width 20.9em) et (14.5em) masquent les libellés en très grand texte.

**À changer** : 1. bottom: calc(var(--bas-capsules) + var(--h-capsule-onglets) + var(--ecart-capsules)), sans fond ni filet, padding 0 12px, pointer-events none sur la rangée et auto sur les capsules.
2. Grille 1fr 1.05fr 1fr, gap 8.
3. Capsules de 52 px : extérieures en --verre-epais + flou 22 + --ombre, Émotion en accent + anneau 2 px.
4. Le dégradé de .bas-flottant::before s'agrandit via html:has(.actions-flottantes).
5. Garder les @container (recalculer les seuils, car la largeur utile passe de 390 − 32 à 390 − 24) et des cibles d'au moins 44.

### `public/css/ecrans.css l.860-868 et l.20`

**Rôle** : .voile-feuille et .feuille (max-height 85dvh, overflow auto, --surface, rayon --r-feuille en haut, padding-bottom 20 + zone-bas). l.20 : .sonde-zones, que Diagnostic utilise pour mesurer zones sûres et hauteur utile.

**À changer** : Feuille : left, right et bottom à 8px, rayon 32 partout, verre ou surface, poignée, transform piloté par le JS (sans transition CSS). Sonde : rien, mais vérifier que « Hauteur utile » garde son sens : c'est la hauteur de l'écran moins les zones sûres, pas moins les capsules.

### `docs/design/retour-claude-design-v3/formes-3a.css et tokens-3a.css`

**Rôle** : Références v12.1, non chargées par l'app. jetons.test.js exige que chaque déclaration de formes-3a soit présente dans les feuilles de l'app, et que la palette BASE égale tokens-3a.

**À changer** : Créer docs/design/apple-design/tokens-a.css et formes-a.css (extraits de maquette.html) comme nouvelles références, et pointer jetons.test.js dessus. Sinon, retirer ces deux tests et les remplacer par des valeurs écrites dans le test. Garder 3a comme archive.

## Risques

- Budget de hauteur sans marge : la page du soir est à 1729 px pour une limite de 1731 (1611 + 120). Le bas passe de 138 px de réserve (50 + 64 + 24) à environ 156 (14 + 64 + 10 + 52 + 16), soit +18. Le haut rend environ 24 à 36 px (marges du bandeau 10 + 18 + 8, moins un padding de 12). Le résultat se joue à quelques px : il faut mesurer, et décider avec l'utilisateur d'un nouveau budget v13 plutôt que desserrer le test en silence.
- Toucher manqué entre deux capsules : la maquette met pointer-events none sur le dégradé. Ici un toucher enregistre tout de suite, sans bouton Enregistrer : un doigt qui tombe entre Moment difficile et Émotion cocherait une pastille à demi cachée sous le dégradé. C'est exactement ce que v6-ergonomie protège (elementFromPoint entre les boutons doit toucher la bande). Recommandation : la zone du dégradé avale les touchers. Vérifier sur iPhone qu'un glisser qui part de là fait encore défiler la page.
- position: fixed cassé par un ancêtre transformé ou filtré : .entree-veille et .entree-lendemain transforment tous les enfants de main.aujourdhui sauf .actions-flottantes, et un backdrop-filter crée aussi un bloc conteneur. Ne jamais poser backdrop-filter sur .bas-flottant s'il contient des enfants fixed, et garder BasFlottant hors de main.
- « Réduire les animations » : base.css coupe transitions et animations, mais pas un ressort en rAF ni un transform sur :active. Le pouce des onglets et du segmenté, la feuille et la pression doivent tester matchMedia eux-mêmes. Les tests (ecouterMouvements) ne comptent que transitionrun, animationstart et Element.animate : un rAF qui bouge passerait inaperçu, il faut un test dédié.
- Transition de relâche de .45s sur transform : juste après un clic, le choix est encore en scale(.96…). Le test v12-design l.62-89 (transform none, boîtes qui ne bougent pas) et jetons.test.js (aucun transform ni animation sur [aria-pressed=true]) risquent de lire l'état intermédiaire. Mettre la pression sur :active seulement, jamais sur [aria-pressed], et attendre la fin dans les tests.
- Une barre de verre avec une transition d'opacité ferait compter des mouvements à chaque défilement. Lier l'opacité au défilement (--p-titre), sans transition.
- Deux boutons Retour accessibles : si la barre compacte copie le Retour au lieu de le déplacer, getByRole('button', {name:'Retour', exact:true}) échoue en mode strict dans des dizaines de tests, et VoiceOver lit deux Retour. Même chose pour le slot droite (indicateur role=status « Enregistré ») : ne pas le dupliquer.
- Bandeau « Nouvelle version prête » + barre sticky : les deux en top 0, ils se chevauchent. Il faut --h-bandeau (ResizeObserver). Sous le bandeau, --zone-haut vaut 0 dans main : la barre ne doit pas réajouter la zone sûre (test v8-fiabilite « la zone n'est pas comptée deux fois »).
- prefers-reduced-transparency : il faut vérifier que WebKit iOS 26 reconnaît cette media query. Sinon, le verre à 70 % reste actif pour qui l'a demandé. Prévoir aussi @supports not (backdrop-filter) avec un fond opaque à 84 % au moins.
- Contraste sous le verre : contrastesFaibles remonte au premier ancêtre opaque, donc un fond en color-mix transparent se résout sur le fond de html. Il ne voit pas le texte d'un contenu qui passe sous la barre ou les capsules. Mesurer à la main le titre compact et les libellés d'onglets sur un contenu sombre (carte de zone, graphique) qui défile dessous.
- Palette A : le citron #c6f36b est à moins de 3:1 sur le fond clair (d'où l'anneau de 2 px), et proche en teinte de la zone jaune, de Tristesse et de Joie (écart 0,11 à 0,13 pour un plancher projet de 0,12). Le texte vert d'action est proche de la zone verte. En clair, il y a de fait deux accents (citron et vert foncé) : la règle « une seule couleur d'accent » du CLAUDE.md est à réécrire avec l'utilisateur, comme celle de la coche gardée.
- Le sélecteur touch-action (ecrans.css l.410) dépend de .entete-pousse enfant direct de main.ecran. Un changement de structure d'Entete qui l'oublie rend aux écrans poussés le défilement de côté et casse le geste retour (v11-geste).
- Performance : backdrop-filter blur(24) saturate(180%) sur une barre sticky, plus 2 à 4 capsules fixed, plus les ressorts. À valider sur l'iPhone (défilement de l'Analyse et de l'Historique, longues listes) avant de publier.
- Règle des 30 s du soir : des capsules plus hautes et un dégradé cachent davantage le bas de la page. Le dernier champ doit rester atteignable au-dessus des actions (parcours-quotidien « atteignable »), y compris en très grand texte, où les libellés se masquent (seuils @container à recalculer, car la largeur utile change).
- Question ouverte qui change la structure : la maquette montre les actions sur tous les onglets, l'app seulement sur Aujourd'hui. Sur tous les onglets, il faut les rendre dans app.js et réserver --reserve-actions partout, ce qui coûte environ 62 px de défilement sur chaque écran.

## Mesures

- tests/e2e/v12-design.spec.js : la seule spec qui mesure à la fois le budget de hauteur, la coche, le bandeau teinté et la géométrie v12.1.
- l.223-269 : budget de la page du soir, HAUTEUR_SOIR_V11 = 1611 et HAUTEUR_SOIR_SPORT_V11 = 1915, au plus +120 (+22 de LIGNE_VEILLE avant 4 h), scrollHeight à 390 × 844 sans zones sûres. Valeur actuelle 1729 et 2033. Re-baser pour v13 avec l'utilisateur.
- l.62-89 : un choix fait garde sa coche, transform none, les boîtes ne bougent pas. Inverser : pas de coche, gras, anneau de 2 px, boîtes stables.
- l.275-302 : nom accessible du h1 et ordre .grand-titre / .sur-titre. À garder.
- l.308-352 : aucune couleur de rubrique sur Aujourd'hui, fond accent sur a.action-bande.moment, accent-texte sur a.onglet. À adapter à la palette A.
- l.362-426 et l.510 : très grand texte, de 17 à 53 px, à 390 et 375. .entete-jour, .actions-flottantes, groupement de .nav-jour, actions d'au moins 44 × 44, ciblesPetites('.actions-flottantes'), coche visible, capsule de date. Retirer la coche, garder le reste.
- l.436-502 : géométrie du bandeau v12.1 (fond surface, rayon 0 0 30 30, bord à bord, paddingTop 57 ou 10, grand titre 39.95/46.75/700, rubriques à plat, .entete-jour + .carte-champ, bande en pilules). À remplacer par la géométrie v13 : pas de fond, barre compacte repliée après défilement, capsules.
- l.633, 1102-1103 et 1160 : graisses des titres. À garder.
- tests/e2e/v8-fiabilite.spec.js (geometrieSoir, avec zones sûres 47/34)
- .entete-jour top = 0 : devient « grand titre ≥ 47 + 12 ».
- Bas de la bande = haut des onglets : devient bas des actions + 10 = haut de la capsule d'onglets.
- Hauteur des onglets = 50 + 34 : devient capsule de 64 posée à --bas-capsules.
- margeAFondDePage ≥ 0 : garder.
- Diagnostic « Hauteur utile 763 px » : vérifier.
Test bandeau : l'en-tête juste sous .bandeau, zone non comptée deux fois. À reprendre avec .barre-haut. l.215-236 : le toast est touchable au milieu, et sous le voile de la feuille. À garder avec la nouvelle position.
- tests/e2e/v6-ergonomie.spec.js l.30-55
- Fond de la bande = fond de nav.onglets, sans background-image, elementFromPoint entre les boutons = la bande, bande collée aux onglets. Les 4 assertions contredisent les capsules de verre et le dégradé.
- À réécrire : elementFromPoint entre deux capsules tombe dans .bas-flottant (pas dans le contenu), et l'écart vaut 10 px. Ce test porte l'intention « pas de trou », à garder.
- tests/e2e/v7-aujourdhui.spec.js
- l.61 : h1 ≥ 47, bande collée aux onglets, hauteur de bande 64.
- margesAFondDePage et atteignable.
- l.170-190 : la ligne « veille » dans le bandeau, la 1re carte décalée de sa hauteur.
- l.230-245 : avec le bandeau maj, texte ≥ 47, hauteur ≤ 68, boutons côte à côte.
- l.315 : sur-titre 13/600 en majuscules au-dessus, grand 40/700, ronds de 36 dans 44, › désactivé.
- l.556-600 : couleurs de la bande [barre, filet], actions de 48 de haut en 15/600, Émotion la plus large en accent, Moment difficile de 112 à 114 de large sur 2 lignes, neutres en surface + contour ; 2 actions un jour passé.
- l.698 : animations d'entrée sans .actions-flottantes (ajouter .barre-haut).
À adapter : hauteurs 52 et 64, verre, anneau, grille 1fr 1.05fr 1fr.
- tests/e2e/v7-fondations.spec.js l.195-235
- nav.onglets : fond = barre, bord 0px, filet (none sur Aujourd'hui), hauteur 50.
- Icônes 25 × 25, libellé 10px, pilule de .onglet-icone transparente.
- Actif en accent-texte, 600 et icône pleine ; inactif en text-2 et 500 ; contraste ≥ 4.5 contre barre.
- 6 usages de .coche plus loin (l.237 et suivantes : « la coche ne change pas la largeur »).
À réécrire : capsule de 64, pouce, contraste contre le verre résolu sur --bg, suppression des tests de coche (garder ceux de libelleChoix, largeur stable en gras).
- tests/e2e/parcours-quotidien.spec.js (atteignable)
- Bas de la bande ≤ haut des onglets, dernier champ au-dessus de la bande après défilement, pas de débordement, actions de 44 à 60 de haut.
- « Pire cas » avec scrollBy au-dessus de la bande.
- Seuils de masquage des libellés en grand texte (21, 28 et 33 px).
À garder sur le fond, à recalculer pour la rangée à 3 colonnes de 12 px de marge.
- tests/e2e/v7-controle.spec.js (contrôle global d'environ 60 écrans, dont « Bandeau de mise à jour » et « Guide »)
- sansCoche : la violation « choix fait sans coche » est à retirer.
- PILULES_PLANCHE = '.pastille, .segmente button, .roue-choix, .btn, .puce-reglage select, .action-bande, .fab, .exercice-court, .sur-titre, .pilule' ; l.619 attend action-bande, fab et sur-titre ; l.625 injecte .entete-jour .sur-titre. À garder si les capsules restent en rayon 999.
- l.437 : ['Analyse', …, '.analyse .selecteur-periode'].
- contrastesFaibles : le verre se résout sur le fond de html.
- debordements : il balaie main, .parcours, .moment-plein, .bandeau, .voile, .feuille. Ajouter .bas-flottant et .barre-haut.
- tests/e2e/v11-geste.spec.js
- l.79-129 et l.192 : glisser sur h1.titre-ecran.
- l.89 : glisser sur .barre-retour vers #/reglages.
- l.137 : deuxSensRien sur h1.titre-onglet.
- l.380-440 : .app:has(> main.ecran > .entete-pousse), touch-action pan-y pinch-zoom effectif sur main.ecran, h1.titre-ecran, nav.onglets et nav.onglets .onglet-icone, et zonesEnAuto vide. Ajouter .barre-haut, .bas-flottant et .pouce-onglet à la liste des effectifs ; un élément en overflow auto dans la barre ferait échouer zonesEnAuto.
- l.475-523 : .entete-pousse > .temoin-texte observé.
- tests/e2e/v6-1-aujourdhui.spec.js l.205-280 et v6-1-soins-analyse.spec.js l.273-286
- Le repli se cale à hautDuRepli = 8. Il passe à 8 + 44 sous la barre compacte, ou à la hauteur du bandeau + 8 avec le bandeau.
- Le repli entier est au-dessus de .actions-flottantes.
- Le sélecteur de période collé à y = 0 : devient zone-haut + 44 (0 + 44 sans zones sûres).
- v9-analyse.spec.js l.75 vérifie seulement l'ordre (previousElementSibling = selecteur-periode) : il reste valable.
- Autres e2e qui visent ces sélecteurs, à relire après le changement :
- v6-humeur l.31 ; v8-sommeil l.64, 116 et 154 ; connexion-perdue (.entete-jour [role=status]) ; v11-roue ; v9-zones ;
- nav.onglets visible ou absent (count 0) : v10-carte, v9-emotion, v9-mot-perso ;
- sauvegarde.spec.js l.162 et suivantes : .bandeau, scrollTo, elementFromPoint, boîte rendue dans main sous le bandeau ;
- toast : v12-spotify, v6-1-episode, v7-parcours l.185-233 (.toast.en-haut sous .parcours-tete), v8-apres-coup-rdv, v9-emotion ;
- ordre des enfants de main (['entete-pousse', …]) : v12-refuges l.366-390 et v12-spotify l.299, si Entete rend un Fragment avec .barre-haut avant le header ;
- .coche : v7-parcours et v9-emotion.
- tests/unit/jetons.test.js
- l.60-85 : palette BASE claire et sombre comparée à tokens-3a.css, theme-color d'index.html et du manifeste. Passer à la palette A.
- l.91 : --t-grand-titre et voisins.
- l.98-133 : chaque déclaration de formes-3a présente ; PLUS_FORTS (.action-bande et .fab sous .actions-flottantes) ; aucun rayon autre que 999 sur les PILULES. Nouvelle référence ou retrait.
- l.343-365 : .pastille et .segmente button, .coche { display: none }, [aria-pressed="true"] > .coche { display: inline-flex } (à retirer), aucun transform ni animation sur une règle [aria-pressed="true"] (à garder : la pression va sur :active).
- l.620-660 : graisse 700 de tout ce qui nomme, dont titre-onglet, titre-ecran et titre-parcours. La règle .titre-compact doit dire 700, ou être ajoutée à NOMMENT.
- tests/unit/v12-documentation.test.js (phrases de doc sur la coche gardée et le bandeau, à réécrire avec la nouvelle règle validée par l'utilisateur), tests/unit/typographie.test.js (tailles et approches des titres) et tests/unit/code-mort.test.js (classes CSS orphelines : .coche, --demi-coche, .entete-jour sans fond, .bandeau, et toute classe de la maquette non utilisée). tests/unit/architecture.test.js : un module de ressort placé dans ui/ reste conforme ; dans domain/, il devrait rester pur (pas de rAF ni de matchMedia).
