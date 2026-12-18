# Carte « interactions » (v13)

Lecture seule, produite le 14/12/2026 pour la spec v13.

## Résumé

Le mouvement d'Emozio, aujourd'hui, c'est surtout du CSS : 15 @keyframes et quelques transitions de 150 à 200 ms. Une règle de base.css coupe tout avec « Réduire les animations » (*{transition:none!important;animation:none!important}). Quatre fichiers ont chacun leur propre test de cette préférence en JS : carte-emotions, repli, ressourcer, roue-choix. Aucun ressort, aucun geste qui suit le doigt hors de la carte des émotions. Le glissement de jour et le geste de retour n'agissent qu'au lâcher, avec des écouteurs passifs.

Le Segmente actuel est fait de boutons séparés en pilule (flex, écart 6 px), chacun avec son fond et sa coche. Aucun élément commun ne relie les segments, donc un pouce glissant demande de changer le rendu. La barre d'onglets, ce sont 5 liens <a>, pleins, avec un filet de 0,5 px, sans pouce.

La feuille (Mon plan, une fiche liée, En parler) est montée et retirée d'un coup par son parent : une fermeture animée doit donc être différée dans Feuille elle-même. On peut le faire sans toucher aux 4 appelants.

La roue de choix (durée de la nuit, durée du sport, effet d'un contact) est dans le périmètre visuel de l'Apple Design. Ce n'est pas la carte des émotions. Ce n'est pas non plus l'intensité : l'intensité 1 à 10 d'un épisode est une grille de pastilles. Mais son mouvement doit rester celui d'iOS : défilement natif, scroll-snap, scrollTo en douceur.

Ma recommandation : des ressorts calculés de façon exacte, par une formule, dans un module pur, public/js/ui/ressort.js. Ils seraient joués par la Web Animations API (element.animate) plutôt qu'image par image en JS. Ainsi ils tiennent même quand le fil principal est chargé (changement d'onglet vers l'Analyse), les tests les voient (getAnimations, stabiliser) et on peut les interrompre depuis la position et la vitesse exactes. Le prototype vérifié en Node donne un écart de 0,34 px avec la boucle de la maquette.

Le retour à l'appui passerait par un petit module délégué (public/js/ui/appui.js) plutôt que par :active seul. Sur iPhone, :active ne marche qu'avec un écouteur touchstart, et il ferait clignoter les pastilles à chaque début de défilement sur Aujourd'hui.

Trois points sont à trancher par toi :
1. Le pouce des segments : neutre (maquette, iOS) ou citron. Le citron entre en conflit avec la règle « aplat d'accent » en sombre.
2. Les trous entre capsules : soit ils laissent passer les touchers vers le contenu dessous (maquette), soit ils les bloquent (sécurité de saisie).
3. Moment difficile et les parcours en feuille tirée (suggéré par la maquette) : hors du périmètre actuel.

## Éléments

### `public/css/base.css`

**Rôle** : Règle globale « Réduire les animations » : *, ::before, ::after { transition: none !important; animation: none !important } (l. 50 et 104). Elle protège aussi les écrans de l'émotion, dont carte-emotions.js dépend (« tout est immédiat (base.css) »).

**À changer** : Ne pas l'assouplir globalement, sinon des fondus apparaîtraient dans .moment-plein. Garder la règle, puis ajouter dans un bloc reduce des fondus d'opacité explicites avec !important sur les seuls composants Apple : .voile, .feuille, .boite-confirmation, .toast, .barre-haut, .repli-corps, l'entrée d'un jour. À ce niveau d'importance, un sélecteur de classe l'emporte sur *. Ajouter @media (prefers-contrast: more), avec un contour de 1,5 px en --text-2 sur le verre, et @media (prefers-reduced-transparency: reduce), avec un verre opaque et sans backdrop-filter.

### `public/css/tokens.css`

**Rôle** : Jetons : --duree 150ms, --duree-anim 200ms, --duree-glisse 180ms (à 0 en reduce), commentaire « 200 ms au plus ». --hauteur-onglets 50px (1 de filet + 4 + 45), --h-bande 64px, --barre (matière pleine du bas). --zone-* lues ici seulement.

**À changer** : Ajouter des jetons de mouvement : --appui-echelle .955, --appui-entree 90ms ease-out, --appui-sortie 450ms cubic-bezier(.2,.9,.25,1), --ressort-css cubic-bezier(.2,.9,.25,1). Réécrire la règle « 200 ms au plus », qui devient fausse (450 ms en sortie, ressorts de 350 à 610 ms). Remplacer --hauteur-onglets par une réserve calculée : --h-capsule 64, --marge-bas 14, --h-action 52, --ecart-capsules 10, --reserve-bas calc(var(--zone-bas) + 14px + 64px), --reserve-bas-bande calc(var(--reserve-bas) + 10px + 52px). Ajouter --h-barre-haut 44 et les jetons de verre (--verre, --verre-epais, --verre-bord, --ombre-flottante, --scrim) en clair et en sombre. --barre et le filet disparaissent.

### `public/css/composants.css`

**Rôle** : Coquille et composants : .ecran padding-bottom calc(100px + zone-bas) ; .onglets fixed, fond --barre, filet inset .5px ; html:has(.actions-flottantes) .onglets ; .interrupteur-bouton transition left 150ms ; .pastille et .segmente button transition background/color ; .repli-fleche transition transform ; .toast bottom calc(122px + zone-bas) ; .fab bottom calc(57px + zone-bas) ; .voile ; .bandeau sticky top 0 ; la roue (::before fenêtre, scroll-snap).

**À changer** : Onglets : capsule de verre (left/right 12, bottom zone-bas + 14, hauteur 64, rayon 32, -webkit-backdrop-filter et backdrop-filter), avec un .pouce-onglet absolu, aria-hidden, et sans filet. Appui : [data-appui] { transform: scale(var(--appui-echelle)); transition-duration: 90ms }, et au repos transition: transform 450ms. Ne jamais le poser sur [aria-pressed=true], pour que jetons.test.js « ni rebond » reste vrai. Interrupteur : transform translateX au lieu de left, environ 250 ms, sur le compositeur. Repli : chevron au ressort CSS, environ 300 ms. Toast : bottom sur --reserve-bas(-bande) + 8, entrée translateY(12px) + fondu. Remplacer .fab bottom 57px (règle morte hors de la bande, à vérifier) et .ecran 100px par la réserve. Roue : aucune échelle à l'appui.

### `public/css/ecrans.css`

**Rôle** : Écrans : .actions-flottantes fixed (bottom hauteur-onglets + zone-bas, hauteur 64, fond --barre, filet) ; .aujourdhui padding-bottom et html:has(main.aujourdhui) scroll-padding-bottom ; .entree-veille et .entree-lendemain (200 ms, sauf .actions-flottantes) ; .entete-jour bandeau teinté ; .feuille et .voile-feuille (max-height 85dvh, overflow-y auto) ; .pied-collant sticky bottom ; .soins, .fiche, .analyse, .export-psy padding 100px ; .selecteur-periode sticky top 0 ; règles touch-action du geste (l. 410-413) ; .etape.entree-avant/arriere (180 ms).

**À changer** : Bande : fond transparent, capsules de verre de 52 px en pilule. Un dégradé ::before vers --bg, sur 34 px, laisse voir le contenu passer dessous. Garder pointer-events sur toute la bande, voir le risque des toucs dans les trous. Ne jamais poser transform, filter, backdrop-filter ni will-change sur main : la bande et le voile d'une Confirmation sont des enfants fixed de main. Garder l'entrée de jour sur les enfants. Refaire padding-bottom et scroll-padding-bottom avec la réserve, et retirer le bandeau teinté (barre de verre à la place). .selecteur-periode : top calc(zone-haut + 44px) et fond en verre. .pied-collant : bottom sur la réserve. Feuille : flottante (marges 8, rayon 32, verre épais), poignée de 38 × 5, translateY piloté en JS. Ne pas ajouter touch-action: manipulation aux boutons ni aux onglets : v11-geste.spec.js exige auto ou pan-y pinch-zoom en effectif.

### `public/js/ui/composants/segmente.js`

**Rôle** : Boutons séparés en pilule. Choisi : aplat --c-fill/--action, 600, coche. sansVide sert aux choix de vue (Soins, période de l'Analyse, Historique, durées du lecteur, du minuteur, de la concentration, des sons, de Moment difficile). Sans sansVide, c'est une donnée qui peut être vide (Sommeil, Oui/Non, Traitement pris, Effet ressenti). .petit (Comprendre) et .large passent à la ligne en grand texte.

**À changer** : Mode « vue » (sansVide, sur une ligne) : une piste unique (fond --surface, contour, padding 4) avec un span .pouce aria-hidden, positionné par usePouce(refGroupe, indiceActif). La mesure se fait par offsetLeft et offsetWidth, que transform ne fausse pas, dans un useLayoutEffect. Pas d'animation au premier rendu. Au changement : ressort {reponse .32, amortissement .86}, repris depuis la position et la vitesse en cours. Un ResizeObserver replace le pouce sans animation. Si les boutons ne sont plus sur une ligne (offsetTop différents), classe .sans-pouce et le bouton choisi se peint lui-même. Mode « donnée » : garder les pilules séparées, avec seulement l'appui (le pouce ne sait pas dire « vide »). Retirer coche() et --demi-coche.

### `public/js/ui/composants/barre-onglets.js`

**Rôle** : <nav class=onglets> de 5 liens <a href=#/...>, l'actif en aria-current=page, avec icône pleine et 600. Re-rendu à chaque route. Démonté pendant un parcours (app.js : !etat.parcoursOuvert).

**À changer** : Ajouter <span class="pouce-onglet" aria-hidden="true">. usePouce partagé avec Segmente, sur l'<a aria-current> : ressort .32/.86 sur translateX, joué par WAAPI pour rester fluide pendant le rendu lourd du nouvel écran. Au remontage après un parcours, pose sans animation. L'appui réduit l'icône (scale .9) plutôt que tout le lien.

### `public/js/ui/composants/feuille.js`

**Rôle** : Voile et section role=dialog. Focus sur le titre, Échap, Fermer et un toucher sur le voile appellent surFermer : le parent démonte aussitôt. retourFocus au démontage. Appelants : mon-plan.js, feuille-element.js (consultation), en-parler.js.

**À changer** : État interne entree, ouverte, sortie. L'ouverture va de translateY(hauteur + 16) à 0 avec le ressort .42/.86, et l'opacité du voile suit la position (1 - y/h). Toute demande de fermeture (Fermer, Échap, voile, geste) anime vers h avec .34/1 et la vitesse du doigt, puis appelle surFermer : l'API des appelants ne change pas. Pendant la sortie : voile en pointer-events none, feuille inert, pas de rattrapage. Le tirage se fait depuis la poignée et la tête (touch-action: none), et depuis toute la feuille seulement si son contenu ne défile pas. Il passe par ecouterTirage (geste-feuille.js). Interruptible pendant l'ouverture : arrêter l'animation à la position exacte, puis suivre le doigt. Avec reduce : fondu de 200 ms à l'ouverture et à la fermeture. Le doigt suit toujours 1:1, et au lâcher, retour instantané ou fondu de sortie.

### `public/js/ui/composants/confirmation.js`

**Rôle** : Boîte alertdialog dans un .voile .voile-boite, focus sur Annuler, Échap. Aucune animation. Rendue dans main.

**À changer** : Entrée seulement, en CSS : voile en fondu, boîte de scale(1.06) à 1 avec fondu, environ 250 ms, courbe de ressort. Sortie instantanée, sans montage différé. Avec reduce : fondu seul. Appui sur les deux boutons du pied.

### `public/js/ui/composants/toast.js`

**Rôle** : Toast fixed bas (ou en haut dans un parcours), rendu null dès que toast vaut null. Aucune animation.

**À changer** : Entrée en CSS : translateY(12px) avec fondu, environ 350 ms, courbe de ressort. Sortie optionnelle : garder le dernier toast monté le temps d'un fondu de 200 ms. Position recalculée au-dessus des capsules (réserve + 8). Avec reduce : fondu.

### `public/js/ui/composants/repli.js`

**Rôle** : Ouverture instantanée (children montés si ouvert), chevron en transition transform 150 ms. caler fait un scrollTo smooth qui soustrait la hauteur de .bandeau ou scroll-margin-top. matchMedia reduce local.

**À changer** : Chevron au ressort CSS d'environ 300 ms. .repli-corps en fondu d'entrée de 200 ms : pas d'animation de hauteur, coûteuse, et les tests mesurent les positions. caler et scroll-margin-top doivent compter la barre de verre (zone-haut + 44). Remplacer le matchMedia local par mouvementReduit() partagé.

### `public/js/ui/composants/interrupteur.js`

**Rôle** : Bouton role=switch, tout en CSS (transition left et background, 150 ms).

**À changer** : Aucun JS. CSS : transform translateX(20px) au lieu de left, environ 250 ms. Option iOS : le bouton s'élargit de 6 px à l'appui. Avec reduce : instantané. Le bouton reste #ffffff (jetons.test.js) et reste sombre en .ecran-noir.

### `public/js/ui/composants/pastilles.js`

**Rôle** : Grille de choix, écriture au click (jamais au touchstart, pour qu'un défilement ne choisisse rien). Coche. Réutilisée dans les écrans de l'émotion : mot-perso.js (Famille) et moment.js (« Ce que je faisais », via multiples.js).

**À changer** : Retour à l'appui par le module appui.js. L'échelle .955 ne touche pas la mise en page, et le click continue de décider. Retirer coche() et --demi-coche. Le module et les nouveaux styles doivent exclure .moment-plein (el.closest('.moment-plein'), ou :not(.moment-plein *)) pour laisser les écrans de l'émotion inchangés.

### `public/js/ui/glissement.js`

**Rôle** : sensGlissement (60 px, ou 30 px à 0,5 px/ms, avec |dx| > 1,5|dy|) et ecouterGlissement (pointerdown/up/cancel passifs sur document, touch seulement). departIgnore écarte .feuille, .voile, .roue-choix, les champs, les dialogues et les zones qui défilent de côté.

**À changer** : Garder « au lâcher ». Un seul écran est monté (routeur par hash), on ne peut pas montrer la veille ni l'écran d'avant sous le doigt. Pas de suivi interactif en v13, sauf décision contraire. Garder les écouteurs passifs. Les nouvelles zones de tirage sont déjà couvertes (.feuille, .voile). Les capsules d'actions restent dans main.aujourdhui : un glissement qui part d'elles change toujours de jour, comme aujourd'hui.

### `public/js/ui/composants/geste-retour.js`

**Rôle** : useGesteRetour (même écoute que le jour, au lâcher, sans animation) et useDebordeDeCote (classe .deborde-de-cote, qui rend le défilement de côté à iOS).

**À changer** : Rien sur le geste. Option : une animation d'arrivée de l'écran d'avant (translateX(-24px) avec fondu, ressort CSS), sur les enfants de main et jamais sur main. Les règles touch-action pan-y pinch-zoom de .app restent la condition du geste, ne pas les changer.

### `public/js/ui/ecrans/aujourdhui.js`

**Rôle** : useGlissementJour, puis classes entree-veille et entree-lendemain. L'entrée finit quand les animations dont le nom commence par « entree- » sont finies (getAnimations). Bande .actions-flottantes dans main.

**À changer** : Garder le préfixe entree- pour la variante en fondu sous reduce, sinon l'entrée finit avant l'animation. Courbe de ressort CSS (environ 300 ms) à la place de ease-out 200 ms. La bande devient trois capsules, sans changer le balisage.

### `public/js/ui/composants/roue-choix.js`

**Rôle** : Roue de choix (durée de la nuit, durée du sport, effet d'un contact, sur Aujourd'hui) : défilement natif, scroll-snap, scrollTo smooth, touchstart/move/end passifs, mesurer() par getBoundingClientRect. Ni la carte des émotions ni l'intensité.

**À changer** : Dans le périmètre visuel : palette (fenêtre .notee en citron, anneau sapin inset 2 px, valeur en --sur-accent 600). Le mouvement reste natif, à ne pas remplacer par un ressort. Pas d'échelle à l'appui sur .roue-valeur : mesurer() lit les largeurs à l'écran, et un bouton à .955 pendant un recalage donnerait un --l-valeur trop étroit (texte coupé). L'appui le pincerait aussi pendant le défilement. L'exclure du module appui. Une transition de fond de 150 ms sur ::before reste possible.

### `public/js/ui/composants/lecteur.js`

**Rôle** : Lecteur Bien-être et crise : bouton-lecture rond, Segmente Durée (large, sansVide), .btn Précédent/Suivant, disque-souffle en keyframes (1 à 12 s), anneau en stroke-dashoffset, étiquettes de noting (.brille). Mode nuit .ecran-noir.

**À changer** : Appui sur bouton-lecture et .btn. Pouce sur la Durée. Ne pas toucher au disque ni aux keyframes souffle-* : controle.js vérifie le disque figé à scale(.8) sous reduce. En .ecran-noir, pouce et appui jamais à l'accent (règle de la nuit).

### `public/js/ui/composants/carte-du-bas.js`

**Rôle** : Capsule du bas des écrans de l'émotion (keyframes arrivee-carte-du-bas, 300 ms).

**À changer** : Rien, hors périmètre. Vérifier que les nouveaux sélecteurs (appui, verre, reduce) ne l'atteignent pas, et que carte-emotions.js n'importe aucun des nouveaux modules.

### `public/js/ui/composants/entete.js`

**Rôle** : Entete : grand titre h1.titre-onglet pour un onglet, rangée Retour puis titre-ecran pour un écran poussé.

**À changer** : Ajouter une barre du haut en verre fixed (hauteur zone-haut + 44, petit titre centré, opacité 0 au départ). Un IntersectionObserver sur le h1, avec rootMargin négatif de la hauteur de la barre, bascule .barre-visible : fondu de 200 ms de la barre et du grand titre, plus économe qu'un écouteur de scroll et fluide pendant l'élan d'iOS. Le bandeau « Nouvelle version prête » (sticky top 0, --zone-haut à 0 dans main) doit passer sous ou dans la barre. À décider : Retour dans la barre fixe ou non (layout et tests).

### `public/js/ui/composants/entete-jour.js`

**Rôle** : En-tête d'Aujourd'hui en bandeau teinté. Il compense le défilement quand la ligne d'échec paraît ou part (useLayoutEffect, window.scrollTo).

**À changer** : Retirer le bandeau teinté (le style ecrans.css .entete-jour) au profit du grand titre et de la barre de verre partagée. La compensation de défilement reste juste, la barre fixe ne change pas les hauteurs mesurées. Le test v12-design (dessous() à hauteur 18) change.

### `public/js/ui/ressort.js`

**Rôle** : NOUVEAU, pur (ni DOM, ni horloge). Physique des ressorts et des gestes, en px et en secondes, vitesses en px/s.

**À changer** : Contrat : export const RESSORTS = { pouce: {reponse:.32, amortissement:.86}, ouvrir: {.42,.86}, fermer: {.34,1}, revenir: {.36,1}, revenirVif: {.36,.8} }. etatRessort({depart, cible, vitesse=0, reponse, amortissement}, t) renvoie {x, v}, solution exacte (sous-amorti, critique, sur-amorti), avec ω=2π/reponse et masse 1, mêmes sens que la maquette et SwiftUI. dureeRessort(p, {seuil=.5, seuilVitesse=5, max=2}) renvoie des secondes. trajectoire(p, {pas=1/60}) renvoie {duree, positions}, la dernière valant exactement la cible. projeter(vitesse, deceleration=.998) = vitesse/1000·d/(1−d). elastique(depassement, dimension=320, coefficient=.55) = signe·(|o|·dim·c)/(dim + c·|o|). vitesseAuLacher(mesures [[ms, px]], maintenant, fenetre=90) renvoie des px/s, 0 avec moins de 2 mesures récentes. Placement : ui/, pas domain/ (c'est de l'interface, et seuls des modules ui/ l'importent). architecture.test.js ne contrôle pas la pureté de ui/ : ajouter un test qui interdit document, window, performance et requestAnimationFrame dans ce fichier. Tests : tests/unit/ressort.test.js.

### `public/js/ui/animer.js`

**Rôle** : NOUVEAU, côté DOM : joue un ressort par la Web Animations API.

**À changer** : animerRessort(el, {axe:'x'|'y', depart, cible, vitesse, ressort, surImage?, surFin}) renvoie {arreter() → {x, v}, fini: Promise}. Keyframes échantillonnées par trajectoire() à 60 Hz, easing 'linear', fill 'forwards'. À la fin : style.transform posé, puis animation.cancel(). arreter() calcule {x, v} par etatRessort au temps écoulé, sans getComputedStyle, et sert d'état de départ au ressort suivant (interruptibilité). mouvementReduit() est partagé : avec reduce, pose la cible sans element.animate (sinon le contrôle e2e le compte) et appelle surFin. Peut aussi animer l'opacité du voile en parallèle (keyframes dérivées des positions).

### `public/js/ui/geste-feuille.js`

**Rôle** : NOUVEAU, sur le modèle de glissement.js : décisions pures plus écoute injectable.

**À changer** : Pur : positionTiree(brut) = brut ≥ 0 ? brut : −elastique(−brut). issueDuLacher({y, vitesse, hauteur, seuil=.5}) renvoie {fermer: max(0,y) + projeter(vitesse) > seuil·hauteur, ressort: fermer ? RESSORTS.fermer : (|vitesse| > 300 ? revenirVif : revenir), vitesse}. DOM : ecouterTirage({cible, accepter(e), surDebut(), surPosition(y), surLacher({y, vitesse}), horloge = () => performance.now()}). Elle écoute pointerdown, pointermove, pointerup et pointercancel, garde seulement isPrimary et ignore les boutons, liens et champs. setPointerCapture est entouré de try/catch : il lève sur les événements simulés des tests (pointerId 7) et sur iOS si le doigt est déjà levé. Un pointercancel compte comme un lâcher à vitesse 0. Elle rend la fonction qui retire les écouteurs. Tests unitaires avec EventTarget et horloge simulée, comme tests/unit/glissement.test.js.

### `public/js/ui/appui.js`

**Rôle** : NOUVEAU : retour à l'appui délégué, un seul jeu d'écouteurs passifs sur document.

**À changer** : Au pointerdown sur un élément appuyable (.pastille, .segmente button, .btn, .pilule, .action-bande, .fab, .onglet, .ligne-carte, .repli-tete, .bouton-lecture, .boite-pied button, .nav-jour), sauf .roue-valeur, [disabled] et tout ce qui est dans .moment-plein : poser data-appui après 60 ms. Annuler si le doigt bouge de plus de 10 px ou au pointercancel, c'est-à-dire au début d'un défilement. Au pointerup avant 60 ms, poser puis retirer à l'image suivante, pour que le toucher rapide ait aussi son retour. Le CSS fait le reste (entrée 90 ms, sortie 450 ms). Avec reduce : une légère opacité (.7) au lieu de l'échelle. Installé une fois dans main.js. Cela évite la dépendance d'iOS à un écouteur touchstart pour :active, et le clignotement des pastilles au défilement.

### `public/js/main.js`

**Rôle** : Point d'entrée : hashchange, puis window.scrollTo(0,0) et rendu.

**À changer** : Installer appui.js (une ligne). theme-color de index.html à passer aux nouvelles couleurs de fond (#fdfefc et #0a2c22), hors mouvement mais lié.

### `tests/aides/controle.js`

**Rôle** : stabiliser attend les animations finies. ecouterMouvements note animationstart, transitionrun et animate(). mouvements (sous reduce) exige zéro mouvement, plus le disque du souffle à scale(.8).

**À changer** : « Réduire les animations » veut dire désormais fondu, pas immobilité : accepter les transitions et keyframes qui ne touchent que l'opacité, et refuser tout le reste (transform, left, scale). Un test doit prouver que le contrôle voit encore un transform. Les ressorts WAAPI sont vus par getAnimations, donc stabiliser les attend sans aide en plus.

### `tests/e2e/v12-design.spec.js`

**Rôle** : l. 95-110 : juste après le click sur « Intensité 5 », aucune transition hors background-color et color, et transform 'none'. dessous() de l'en-tête à hauteur 18. Rayons de la bande.

**À changer** : Avec l'appui, une transition transform de 450 ms court après le click : attendre sa fin, puis vérifier transform none, sans dépassement ni changement de boîte. Réécrire les mesures de l'en-tête et de la bande pour la barre de verre et les capsules.

### `tests/e2e/v6-ergonomie.spec.js`

**Rôle** : l. 28-58 : bande pleine, collée aux onglets à 0,5 px près, fond identique à celui des onglets et sans image, elementFromPoint entre deux boutons dans la bande, rien sous la bande après défilement.

**À changer** : À réécrire : capsules séparées, dégradé (backgroundImage non vide), écart de 10 px avec les onglets. Garder le contrôle « un toucher entre deux capsules ne tombe pas sur une pastille » si la bande garde ses pointer-events.

### `tests/unit/jetons.test.js`

**Rôle** : l. 343-372 : .pastille et .segmente button (fond --fond-choix, contour, 400), choix fait = aplat, 600 et coche, aucune règle aria-pressed=true avec transform ou animation, roue, interrupteur.

**À changer** : Retirer les assertions de la coche, adapter le segmenté en piste à pouce, ajouter les jetons de mouvement. Garder « aucun transform sur aria-pressed=true » : l'appui vit sur [data-appui].

## Risques

- iOS et :active : sans écouteur touchstart, :active ne s'applique pas sur iPhone. Avec un écouteur, il s'applique dès le toucher, et chaque début de défilement sur Aujourd'hui (pleine de pastilles) les ferait pulser. D'où le module appui.js, avec un délai de 60 ms et une annulation au-delà de 10 px ou au pointercancel.
- Des ressorts joués image par image en JS calent quand le fil principal travaille : un changement d'onglet monte l'Analyse ou Comprendre dans la même image, et le pouce sauterait. La Web Animations API sur transform tourne sur le compositeur de WebKit.
- Ce qui dépend de la barre et du filet actuels : --hauteur-onglets (50 = 1 de filet + 4 + 45) sert à .actions-flottantes, à .aujourdhui padding-bottom, à scroll-padding-bottom, à .pied-collant et à .soins. Des valeurs sont écrites en dur : .toast 122px (50 + 64 + 8), .fab 57px, et 100px de padding pour .ecran, .fiche, .analyse, .export-psy et .soignants. Le filet vit dans .onglets box-shadow et .actions-flottantes box-shadow, avec html:has(.actions-flottantes) .onglets. En haut : .bandeau sticky top 0, .selecteur-periode sticky top 0, Repli.caler (mesure .bandeau), scroll-margin-top des replis et le bandeau teinté .entete-jour. Chacun doit passer aux nouvelles réserves (environ 112 px en bas sans bande et 174 avec, sur iPhone 13, contre 84 et 148 aujourd'hui ; en haut, zone-haut + 44).
- Capsules flottantes : si la bande passe en pointer-events none (comme la maquette), un toucher entre deux capsules tombe sur la pastille dessous et l'écrit (« un toucher enregistre »). Garder une bande touchable mais transparente.
- transform, filter, backdrop-filter et will-change sur un ancêtre font de lui le repère des enfants position: fixed. main.aujourdhui contient la bande et le voile des Confirmation : ne jamais flouter ni déplacer main lui-même, seulement ses enfants, comme l'entrée de jour aujourd'hui.
- backdrop-filter : garder le préfixe -webkit-, comme dans le code actuel. Cinq couches floues (barre du haut, trois actions, onglets) sur une page qui défile coûtent du GPU sur un iPhone ancien. Ne pas animer l'opacité d'un élément flouté et son voile ensemble. prefers-reduced-transparency n'est probablement pas pris en charge par Safari : le repli opaque ne jouera peut-être pas sur l'iPhone, il faut un verre assez dense par défaut (84 %). À vérifier sur l'appareil.
- Tirage de la feuille : WebKit n'accepte pas touch-action pan-down ni pan-up. Un tirage parti du corps qui défile reçoit pointercancel dès qu'iOS prend le défilement. Le tirage ne part donc que de la poignée et de la tête (touch-action: none), ou de toute la feuille si son contenu ne défile pas. Le geste « défiler puis tirer » demanderait des touch events non passifs : à garder pour plus tard.
- setPointerCapture lève une exception sur les PointerEvent simulés des tests (pointerId 7) et si le doigt est déjà levé : try/catch obligatoire.
- dvh et clavier : max-height 85dvh et la hauteur de la feuille changent avec le clavier et avec la barre de Safari sur le guide. Lire offsetHeight au début de chaque tirage, pas une fois à l'ouverture.
- Fermeture différée de la feuille : le voile reste environ 520 ms. Le toast passe sous lui (.app:has(.voile)), le focus revient au démontage, un double Échap ne doit pas relancer. Les tests qui touchent la page juste après Fermer attendent, ou bien le voile doit passer en pointer-events none pendant la sortie.
- Pouce citron en sombre : le libellé passe en --sur-accent (#0e3b2e) dès le toucher, alors que le pouce arrive environ 350 ms plus tard. Le texte devient invisible sur la surface #0e3b2e, et le contrôle de contraste e2e le compterait à 1:1. Il faut soit un pouce neutre (maquette), soit une copie des libellés dans le pouce, rognée par lui.
- Segments qui passent à la ligne (.petit dans Comprendre, .large en très grand texte, rangées d'Aujourd'hui en min-content) : un pouce sur une seule piste n'a pas de sens, il faut le repli .sans-pouce.
- Écrans de l'émotion : Pastilles et PastillesMultiples y sont réutilisées (mot-perso, « Ce que je faisais »), et la règle globale de reduce les protège. Tout nouveau sélecteur, et le module appui, doit exclure .moment-plein, sinon les écrans de l'émotion changent malgré la décision.
- Règles écrites contredites : « Durées : 200 ms au plus » (tokens.css), « Rien ne change de taille au toucher » (composants.css ; l'échelle ne change pas la mise en page mais change boundingBox), « au lâcher, sans animation qui suive le doigt » (geste-retour.js), et la coche dans les tests et la documentation (jetons.test.js, v12-documentation.test.js). À réécrire avec la v13.
- Tests e2e cassés à coup sûr : v12-design (transform 'none' juste après le click, en-tête, bande), v6-ergonomie (bande pleine et collée), v7-controle avec reduce (le moindre fondu compte aujourd'hui comme un mouvement), jetons.test.js (coche). Le test v11-geste casse si on ajoute touch-action: manipulation aux boutons ou aux onglets (il exige auto sur les onglets racines).
- Hors périmètre, à trancher : la maquette ouvre Moment difficile et les parcours en feuille qu'on tire. Une feuille de crise qui se ferme d'un glissement involontaire est un risque, et ce sont aujourd'hui des routes plein écran, pas des feuilles.

## Mesures

- Mouvement existant : 15 @keyframes. Dans composants.css : onde, entree-avant, entree-arriere. Dans ecrans.css : entree-veille, entree-lendemain, orbite, apparition-carte, arrivee-carte-du-bas, respirer, respirer-4-6, etiquette-brille, souffle-inspire, souffle-avant-encore, souffle-encore, souffle-expire.
- Transitions hors écrans de l'émotion : .interrupteur (fond et bordure), .interrupteur-bouton (left), .pastille et .segmente button (fond et couleur), .repli-fleche, .bouton-filtrer svg et .lien-rubrique svg (transform), toutes à var(--duree) = 150 ms.
- Mouvement piloté en JS : lentille de carte-emotions (requestAnimationFrame, hors périmètre), scrollTo smooth dans roue-choix, repli et ressourcer, et la fin de l'entrée d'un jour lue par getAnimations() (aujourdhui.js). Quatre copies du test matchMedia reduce : carte-emotions, repli, ressourcer, roue-choix.
- Appui proposé : échelle .955, entrée 90 ms ease-out, sortie 450 ms cubic-bezier(.2,.9,.25,1), délai de 60 ms contre le défilement, annulation au-delà de 10 px. Icône d'onglet : .9.
- Ressorts calculés par le prototype analytique en Node. Pouce sur 120 px (réponse .32, amortissement .86) : environ 350 ms, dépassement 0,6 px. Ouverture d'une feuille de 420 px (.42/.86) : environ 610 ms, dépassement 2,1 px. Fermeture (.34/1) : environ 520 ms, 490 ms avec un élan de 1 500 px/s. Retour avec un élan de −800 px/s (.36/.8) : environ 450 ms, dépassement 2 px.
- Écart entre la solution analytique et la boucle de la maquette (pas de 4 ms) : 0,34 px à 200 ms. La formule peut remplacer la boucle et rend l'interruption exacte.
- Projection à 0,998 : un lâcher à 1 000 px/s projette 499 px. La feuille se ferme si max(0, y) + projection > 50 % de sa hauteur. Vitesse mesurée sur les 90 dernières ms, 0 avec moins de 2 mesures. Élastique vers le haut : (o · 320 · .55) / (320 + .55 · o).
- Réserves proposées sur iPhone 13 (zone du bas de 34 px) : en bas, 34 + 14 + 64 = 112 px sans la bande d'actions et 112 + 10 + 52 = 174 px avec, contre 84 et 148 aujourd'hui. En haut, la barre de verre fait zone-haut + 44 px.
- Valeurs écrites en dur à remplacer : 122px (.toast), 57px (.fab), 100px (.ecran, .fiche, .analyse, .export-psy, .soignants), plus --hauteur-onglets dans 5 règles et --h-bande dans 3 règles.
- Rôle de chaque nouveau module : ressort.js pur, avec un test unitaire de pureté à ajouter. animer.js joue les ressorts par la Web Animations API. geste-feuille.js, tests unitaires avec EventTarget comme glissement.test.js. appui.js délégué, installé dans main.js. Tous dans public/js/ui/ : la règle d'architecture (seuls ui/, app.js et main.js importent ui/) est respectée. Chaque module doit être atteint depuis main.js (test code-mort), et precache doit être relancé.
- Contrôles à adapter : tests/aides/controle.js (sous reduce, n'accepter que l'opacité), v12-design.spec.js l. 95-110 et l'en-tête, v6-ergonomie.spec.js l. 28-58, jetons.test.js l. 343-372. Ne pas toucher aux règles touch-action testées par v11-geste.spec.js l. 380-432.
