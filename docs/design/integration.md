# Intégration du design Claude Design (J2.0)

Source : `docs/design/retour-claude-design/` (prototype `Carnet.dc.html`, jetons `carnet-tokens.css`).
On reprend le rendu, jamais le JS du prototype : la logique de l'app reste celle du code (moteur
d'analyse, export PSY, Dicter, vrai micro, sauvegarde ZIP).

## Ce qui est repris

- **Jetons** (`public/css/tokens.css`) : palette sable et ardoise, plus une couleur par rubrique
  (`--c-*` plein, `--t-*` teinte). Ce sont des repères, jamais une valeur bonne ou mauvaise. Contrastes
  plein sur teinte de 5,1:1 à 8,4:1. Le sombre suit le réglage de l'iPhone. Levé en v12 : une base neutre
  façon iOS et une seule couleur d'accent, le vert ; les rubriques n'ont plus de couleur (voir la section v12). En v12.1 :
  la base « 3a », presque blanche aux surfaces teintées de bleu pétrole, et l'accent pétrole (voir la section v12.1). En v13 :
  la palette verte A, presque blanche aux surfaces vert pâle (un vert sapin profond en sombre), l'accent citron et le texte
  d'action vert (voir la section v13).
- **Typographie** : titres en serif système (New York) jusqu'à la v7, en police système ensuite ; texte en SF Pro. Les tailles sont en rem sur
  une base de 17 px. Sur iPhone seulement, cette base suit la taille du texte d'iOS (Dynamic Type).
- **Icônes** : une seule famille au trait (`public/js/ui/icones.js`), tracés de la maquette. En v12, l'onglet actif
  prend une icône pleine.
- **Sélection** : fond plein de la rubrique, graisse 600 et rayon qui passe de 12 à 22. La sélection
  ne repose jamais sur la couleur seule. En v12 : l'aplat de l'accent vert, sa coche gardée, rien ne change de taille.
  En v12.1 : l'aplat pétrole, en pilule, la coche gardée ; un choix non fait sur `--surface`, avec son contour.
  En v13 : l'aplat citron, en pilule, sans coche ; le gras, `aria-pressed` et l'anneau de 2 px (`--anneau-choix`, vert sapin
  en clair) disent le choix ; un choix non fait sur `--surface`, avec son contour de 1 px. Seuls les écrans de l'émotion gardent la coche.
- **Écrans** : Aujourd'hui (rubriques teintées, résumé dans l'en-tête, retiré en v12.1), parcours Épisode et Symptôme
  (phrase résumé, question en serif jusqu'à la v7, glissement entre étapes, récapitulatif en carte), Historique
  (puces par rubrique, loupe, filtres en pastilles), Soins (carte du prochain rendez-vous, questions
  à cocher), Réglages (sauvegarde intégrée, interrupteur, « Tout effacer » en trois temps), Analyse
  (Ma semaine, tuiles et graphes teintés, étiquette au toucher), Export PSY, Vue soignants, guide.
- **Nouveautés venues du prototype** : le parcours « Pas à pas » (`#/pas-a-pas/:date`) et le mode
  « En consultation » (`#/consultation/:id`). Les deux masquent la barre d'onglets, comme un parcours.

## Écarts volontaires au prototype

| Prototype | App | Raison |
|---|---|---|
| Bouton flottant « Pas à pas » posé sur le Mémo vocal | Les deux boutons flottants sont sur une bande au fond de l'écran, et la page défile au-dessus | Ne jamais recouvrir un contrôle |
| Confirmation de suppression en ligne, en rouge | Boîte de confirmation en accent | Le rouge est réservé à « Effacer définitivement » (plan §6.8) |
| Toast sous le parcours | Toast au-dessus du parcours (z-index 45) | « Mémo supprimé · Annuler » restait intouchable dans le récapitulatif |
| « Il faut au moins… » | « La règle : au moins… » | « il faut » est un mot interdit |
| Phrase sommeil de Ma semaine dès 3 valeurs | Seulement si le moteur a un constat | Rien affirmer sans test |
| Réveils « médiane » | « moyenne » | Le moteur calcule une moyenne (plan §7.1) |
| Constats recalculés selon la période | Tout l'historique, avec le test de stabilité | Moteur inchangé |
| Tuiles à « · » sous 3 valeurs | « · » seulement sans valeur ; « (peu de valeurs) » pour les moyennes fragiles | Les comptes restent exacts |
| Export PSY avec « traitement oui » | Texte du moteur inchangé | Le plan §7.8 exclut le traitement |
| Page A4 au tutoiement | Voix neutre | Plan §7.9 |
| Textarea contrôlé dans Dicter | Textarea non contrôlé, composition gérée | Ne pas casser la dictée iOS (plan §6.9) |
| Modifier depuis le récapitulatif enchaîne les étapes | Retour au récapitulatif | Comportement de l'app, plus prévisible |
| Questions abordées barrées ou masquées | Gris, jamais barrées, toujours visibles ; ajout aussi à la sortie du champ | Ne pas perdre une question |
| Pas de suppression, ni de ✕ sur les heures, ni de « + Ajouter » | Gardés, en style discret | Fonctions du plan |
| « Revenir à l'état d'avant l'import » toujours visible, grisé | Visible seulement si une copie existe | Plan §6.6 |
| Légende A4 « du plus foncé au plus clair » (bug du code) | « du plus clair au plus foncé : Mal · Moyen · Bien » | Mal est la teinte la plus claire |

## Défauts corrigés au passage

- Le texte d'attente du HTML (le nom de l'app) restait affiché sous l'app sur les écrans courts.
- Un double toucher sur « Mémo vocal » pendant la demande d'autorisation pouvait ouvrir deux flux :
  le bouton est inactif jusqu'à la réponse.
- `-apple-system-body` vaut 13 px sur Mac : les tests WebKit tournaient avec un texte plus petit que
  sur l'iPhone. La base de 17 px ne suit Dynamic Type que sur iOS.

## Validé le 2 octobre 2026

Tous les points ci-dessous sont validés tels qu'intégrés.

1. Les couleurs de rubrique, surtout sport (olive, proche du vert) et explosions (ambre). Levé en v12 : les rubriques n'ont plus de couleur.
2. Le mode « En consultation » : c'est une fonction nouvelle, absente du cahier des charges.
3. Le parcours « Pas à pas » : c'est un mode de saisie de plus, avec 9 touchers au lieu de 7.
4. Les intitulés du symptôme : la maquette dit « Symptôme » et « Durée », l'app garde « Quel symptôme ? »
   et « Combien de temps ? », comme les questions de l'épisode.
5. Les noms des listes dans Réglages restent ceux de `listes-def.js`, au singulier (la maquette les mettait
   au pluriel).

## Vérification

- Captures Playwright (WebKit, 390 × 844, clair et sombre) comparées côte à côte aux captures du
  prototype : Aujourd'hui, Pas à pas, Épisode (étapes, récapitulatif, mémo, confirmation), Historique,
  Soins, consultation, fiches, Réglages, import, Listes, Analyse, Export PSY, Vue soignants.
- `npm test` : tests unitaires (Paris et UTC) et e2e verts, dont les nouveaux tests du Pas à pas, de la
  consultation, du toast au premier plan et du texte d'attente.
- À faire sur l'iPhone (recette) : Dynamic Type aux grandes tailles, Dicter (le micro garde le focus),
  mode consultation, Pas à pas chronométré.

## v7 : la piste 2b de Claude Design (22/10)

Source : `docs/design/retour-claude-design-v2/` (rendus `rendus/2b-*.png`, `design_handoff_carnet_refonte/README.md`,
`tokens.css` et `icons/`), d'après le brief `docs/design/prompt-claude-design-v2.md`. L'utilisateur a choisi la piste
**2b · Cartes noires** le 20/10. Le plan v6.2 de la refonte a été absorbé par la v7 (version 7.0.0). Comme pour la J2.0,
on reprend le rendu, jamais le code des maquettes de `references/` (React, styles en ligne, Google Fonts).

- **Repris tel quel** : les couleurs du lot (clair gris froid, sombre noir profond, six rôles par couleur, rampe
  sommeil), comparées une à une par un test ; les tailles, graisses, rayons, hauteurs et marges ; les 39 icônes, sans
  leurs métadonnées ; la sélection commune (`-fill`, `-on`, 600 et coche) ; la barre d'onglets ; les 5 écrans dessinés.
- **Écarts voulus par l'utilisateur** : la police système au lieu de Lexend (rien à télécharger) ; pas de rubriques
  remplies repliées en pastilles ; glisser pour changer de jour, en plus de ‹ › ; « Humeur » devient « Émotion », avec
  une roue en bulles à la place de la grille de 1 à 10 ; un onglet Bien-être à la place de l'Historique.
- **Écrans non dessinés**, déduits du système : Bien-être et l'exercice, Historique, Soins, fiches, Export PSY, Vue
  soignants (la page A4 reste claire, B3), Réglages et ses sous-écrans en listes groupées à carrés d'icônes, guide,
  Diagnostic, bandeau, confirmations. Les couleurs des familles de la roue suivent la recette du lot.
- **Écarts au lot**, pour garder la saisie du soir sans défilement à 390 × 797 et « J'ai fini » à 390 × 844 : choix de
  44 au lieu de 48 dans les cartes d'Aujourd'hui, marges resserrées. « Effacer définitivement » reste rouge, seul de
  son espèce, en attendant l'accord de l'utilisateur. Le détail est dans `docs/decisions.md`, à l'entrée du 22/10.
- **Vérification** : captures Playwright (WebKit, 390 × 844, clair et sombre) de tous les écrans, hors dépôt, comparées
  aux rendus 2b ; un test e2e vérifie un contraste d'au moins 4,5:1 pour tout texte visible des écrans principaux
  (textes d'aide des champs compris, mesurés à leur `::placeholder`), en clair et en sombre, et l'absence de
  débordement à 390 px, en grand texte compris.

## v8 : les écrans nouveaux dans le système 2b (26/10)

Aucun écran de la v8 n'est dessiné par Claude Design ; tous sont déduits du système 2b, sans couleur nouvelle.

- **Émotion du moment en carte** : les tuiles sont des choix neutres (`--surface-2`, puis `-fill`, `-on`, 600 et coche à la couleur du parcours). Les bulles prennent la couleur de leur famille (`-tint-2` et `-text`, puis `-fill` et `-on` une fois choisies). Les légendes de zone sont en texte secondaire.
- **Lecteur de Bien-être** : la couleur de Bien-être (celle de Moment difficile) pour l'anneau, le disque et le bouton lecture, la consigne en grand, en haut, et les réglages en liste groupée, sous l'anneau.
- **Programme** : des cartes neutres, une rangée par séance, « Faite le 12/10 » en texte secondaire, derrière une coche à la couleur de Bien-être.
- **Mes nuits** : la rampe sommeil du lot, avec un contour au pas « Moyen » pour la barre « Mal » (trop claire sur la carte), et une barre creuse pour une nuit sans qualité.
- **Vérification** : captures (WebKit, 390 × 844, zones sûres simulées, clair et sombre, texte par défaut et 23 px), hors dépôt, et le test de contrôle étendu aux écrans de la v8. Le détail est dans `docs/decisions.md`, à l'entrée du 26/10.

## v9 : les écrans du relevé d'émotion, comme How We Feel (30/10)

Les écrans du relevé d'émotion quittent le système 2b : ils reprennent How We Feel, d'après les mesures de `docs/superpowers/specs/2026-10-28-carnet-v9/visuel-hwf.md` et la maquette validée (`apercu-carte.html`, dans le même dossier).

- **Écrans du relevé** (les quatre bulles, la carte, « Ce que je faisais », la loupe, le mot à soi) : plein écran, fond noir dans les deux thèmes, boutons en verre sombre, titres et mots des bulles en gras (`ui-serif` en v9, police système depuis la v10), texte noir sur les bulles. Ils remplacent la carte en tuiles de la v8.
- **Couleurs de zone** : `--c-zone-rouge`, `-jaune`, `-bleu`, `-vert`, avec les six rôles du lot 2b, en clair et en sombre (`tokens.css`) ; `-fill` est la couleur médiane de la bulle de How We Feel. Ailleurs dans l'app (Ma journée, en-tête d'Aujourd'hui, Historique, Après coup, Mes jours en mode jour, « Tes zones »), un mot ou un relevé prend la couleur de sa zone ; les graphiques par famille gardent les couleurs de famille.
- **Vérification** : captures (WebKit, 390 × 844, zones sûres simulées, clair et sombre), hors dépôt, comparées à la maquette et aux captures de How We Feel, et le test de contrôle étendu aux écrans de la v9. Le détail est dans `docs/decisions.md`, à l'entrée du 30/10.

## v10 : les exercices et les minuteurs dans le système 2b (03/11)

Aucun écran de la v10 n'est dessiné par Claude Design ; tous sont déduits du système 2b, sans couleur nouvelle.

- **Moment difficile** : une grille de quatre boutons en tête d'écran, en 2 × 2 et de même taille, à la couleur du parcours (`-fill` et `-on`). En très grand texte, ils passent l'un sous l'autre.
- **L'épingle** : un rond de 44 pt, en texte secondaire au repos ; allumée, le fond `-tint`, le dessin plein et `-text`. Elle est sur les lignes des entrées de Bien-être et sur les écrans de départ.
- **Écrans déduits du lecteur de la v8** : les listes des entrées, les deux minuteurs, les sons de fond et la ligne « Pour ce moment : », à la couleur de Bien-être. Les réglages restent en liste groupée, sous le bouton lecture.
- **« Réveil la nuit »** : le fond noir des écrans du relevé, dans les deux thèmes, mais avec ses propres jetons : texte gris, à 4,5:1 au moins, et teinte éteinte, pour ne pas éclairer la chambre (`.parcours.ecran-noir`).
- **Vérification** : captures (WebKit, 390 × 844, zones sûres simulées, clair et sombre, jusqu'à 53 px de texte), hors dépôt, et le test de contrôle étendu aux écrans de la v10. Le détail est dans `docs/decisions.md`, à l'entrée du 03/11.

## v11 : les écrans de l'émotion selon le thème, et les écrans nouveaux dans le système 2b (08/11)

Aucun écran de la v11 n'est dessiné par Claude Design. Spécification : `docs/superpowers/specs/2026-11-05-carnet-v11-design.md` ; le détail est dans `docs/decisions.md`, à l'entrée du 08/11.

- **Les écrans de l'émotion suivent désormais le thème** (les quatre bulles, la carte, « Ce que je faisais », la loupe, le mot à soi, un relevé rouvert) : en clair, le gris d'Aujourd'hui, des cartes blanches, des boutons en verre blanc translucide et un rond « Continuer » foncé, d'après le prototype de la v11 ; le mot choisi s'écrit en noir sur une capsule de sa couleur. En sombre, rien ne change. Les couleurs passent par les jetons `--moment-*` (`tokens.css`) ; les bulles et leur texte noir ne bougent pas. « Réveil la nuit » garde son fond noir dans les deux thèmes.
- **La roue** : une bande de vrais boutons sur le fond des choix, dans la carte de sa rubrique, avec une fenêtre au milieu (`--surface`, neutre, à vide ; la teinte de la carte une fois notée, la valeur en 700 et `-text`) ; les bords s'effacent en fondu sans toucher aux deux voisines de la valeur du milieu.
- **Mes gratitudes** : la forme de « Mes points positifs », à sa couleur. **Mes refuges** : un écran de Bien-être en champs et cartes groupées, une ligne par playlist avec l'icône `musique` et l'icône de sortie au trait. **La porte « Épisodes »** : le carré des épisodes, à côté d'« Historique ».
- **L'icône** : la piste B, « Les quatre zones », sur fond noir, avec le nom « Emozio » dessous (manifest, `apple-mobile-web-app-title`) ; `theme-color` `#e7eaee` en clair, `#000000` en sombre.
- **Vérification** : captures (WebKit, 390 × 844, clair et sombre, jusqu'à 53 px de texte), hors dépôt, et le test de contrôle étendu aux écrans de la v11.

## v12 : un design simple façon Apple, l'accent vert et la fin de la palette 2b (09/11)

Aucun écran de la v12 n'est dessiné par Claude Design : la « proposition finale », validée par l'utilisateur le 09/11, est une maquette faite avec lui (`.superpowers/v12/maquettes/`, hors dépôt). Spécification : `docs/superpowers/specs/2026-11-09-emozio-v12-design.md` ; le détail est dans `docs/decisions.md`, à l'entrée du 09/11.

- **La palette 2b prend fin** : plus de couleur par rubrique ni par parcours (les 12 couleurs du lot, la rampe du sommeil, les `.teinte-*`, `--r-icone`). La base est neutre, comme iOS : en clair, un fond gris très pâle (`--bg` #F2F2F7) et des cartes blanches ; en sombre, un fond noir et des cartes gris foncé (#1C1C1E). `--barre` pour la bande du bas et les onglets, `--contour` pour ce qui se touche sans être choisi (3:1 au moins), `--piste` et `--fenetre` pour la roue.
- **Une seule couleur d'accent, le vert « B »** : #1C7D36 et texte blanc en clair, #30D158 et texte noir en sombre. Il veut dire « choisi » ou « agir », jamais une valeur ni « fait » : un choix fait, le bouton principal, l'onglet actif, les liens et les icônes qui ouvrent quelque chose. Jamais un rond ni un point sans icône (ils appartiennent aux émotions ; seul un bouton rond qui porte une icône, comme le ▶ du lecteur, peut le porter), jamais sur `--surface-2` pour un lien en clair (4,49:1, sous 4,5).
- **Ce qui reste coloré** : les 4 zones, la couleur d'un relevé ; les 7 familles, dans les agrégats de l'Analyse et Réglages › Émotions ; l'accent ; `--danger`, rouge comme sur iOS.
- **Les choix** : non faits, transparents au contour, en 400 ; faits, en aplat d'accent, le texte en 600 et **la coche gardée**, contre la maquette. Rien ne change de taille au toucher.
- **Aujourd'hui** : l'en-tête façon App Store (la date en sur-titre, en capitales, au-dessus d'un grand titre en gras, plafonné en très grand texte), des cartes sans carré coloré, l'icône de la rubrique en gris ; la bande du bas sur `--barre`, « Émotion » seul en aplat ; les onglets sur `--barre`, l'actif en vert avec son icône pleine. La page du soir grandit de 105 px.
- **Les graphiques** sont à l'encre (`--donnee*`), jamais à l'accent : la couleur n'y dit qu'une émotion. Les séries restent distinctes par leur place, leur forme et une rampe à 3 pas.
- **Les écrans de l'émotion et « Réveil la nuit » n'ont pas d'accent** : leurs actions restent à l'encre. **La maquette est en violet**, avec un accent sur ces écrans : la spec l'emporte, vert partout ailleurs, aucun accent ici.
- `theme-color` : #F2F2F7 en clair, #000000 en sombre ; le manifest prend le clair.
- **Vérification** : captures (WebKit, 390 × 844, clair et sombre, en très grand texte pour les écrans touchés), hors dépôt, et le contrôle global sur tous les écrans, en clair et en sombre, jusqu'à 53 px de texte.

## v12.1 : la palette « 3a » de Claude Design, le bleu pétrole, le bandeau et les pilules (14/11)

Source : `docs/design/retour-claude-design-v3/` (`README.md`, `tokens-3a.css`, `formes-3a.css` : tour 3, option 3a, « Bandeau, tout en rondeur »), demandé avec `docs/design/prompt-claude-design-v3.md` et les captures de la v12 (`docs/design/v12-captures/`). Les valeurs sont définitives et reportées à l'identique. Spécification : `docs/superpowers/specs/2026-11-14-emozio-v12-1-design.md` ; le détail est dans `docs/decisions.md`, à l'entrée du 14/11.

- **Les jetons 3a** (`public/css/tokens.css`) : en clair, une base presque blanche (`--bg` #f8f9fa) et des surfaces teintées d'un bleu pétrole pâle (`--surface` #e8f1f4, `--surface-2` #dae8ed, `--barre` #f1f6f8) ; en sombre, un fond presque noir (#080b0d) et des surfaces pétrole profond (#10252c, #19353f, #0c181d). L'encre (`--text` #0a1c22 / #f3f8f9, `--text-2` #40535a / #9fb7bf), les filets (`--line`), le contour des choix (`--contour` #627a83 / #6c8c97) et l'encre des graphiques (`--donnee*`) sont à peine teintés de la base. Les écrans de l'émotion (`--moment-*`) suivent la nouvelle base. `theme-color` : #f8f9fa en clair, #080b0d en sombre ; le manifest prend le clair.
- **Une seule couleur d'accent, le bleu pétrole** : l'aplat #2e7f99, texte et coche blancs, en clair (4,55:1, très juste : ne pas l'éclaircir sans passer `--sur-accent` au foncé) ; #62cbe8, texte #04161c, en sombre (9,88:1). Le texte d'un lien ou d'une action, `--accent-texte`, est plus foncé en clair (#1f6c85 : 5,62:1 sur le fond, 5,17:1 sur `--surface`, 4,73:1 sur `--surface-2`) : l'aplat n'a que 4,32:1 sur le fond clair, et un texte d'action (« Retour », « Fermer », « Modifier », les liens) passe donc de `--action` à `--accent-texte`. Le sens ne change pas : « choisi » ou « agir », jamais une valeur ni « fait » ; jamais un rond ni un point sans icône (seul un bouton rond qui porte une icône, comme le ▶ du lecteur, peut le porter) ; ni sur les écrans de l'émotion, ni dans les graphiques, ni sur « Réveil la nuit ».
- **Le bandeau d'Aujourd'hui** : l'en-tête est un bandeau `--surface`, bord à bord et jusqu'en haut de l'écran, barre d'état comprise, aux coins du bas de 30. La date est une capsule `--bg` (capitales 13/600, rayon 999 : une pilule ; un ovale quand le très grand texte la passe sur deux lignes, dont le bord touche les lettres qui ouvrent ses lignes, un défaut accepté de la planche), le grand titre passe à 40/47 en 700 (34/41 en v12), ‹ › gardent leurs ronds `--rond`. Avec « ‹ Retour » (un jour ouvert depuis l'Historique), la barre de retour est dans le bandeau ; sous le bandeau « Nouvelle version prête », il part juste sous lui.
- **Les rubriques à plat** : sur Aujourd'hui, plus de carte ; les rubriques sont sur le fond, séparées d'un filet `--line`, la première sans filet sous le bandeau, leur titre en 700 ; Contact et Sport restent côte à côte. Les autres écrans gardent leurs cartes (`--surface`, rayon 24 au lieu de 16), la carte des questions d'un rendez-vous et « Après coup · TCC » comprises.
- **Les pilules** : ce qui se touche est en pilule, au rayon 999 de `formes-3a.css` (les pastilles, les boutons d'un segmenté, `.btn`, « En consultation » compris, `.fab`, `.action-bande`, la roue et sa fenêtre, `.puce-reglage select`, les exercices courts). Le 16/11, l'utilisateur a tranché : on suit la planche à la lettre. Les pastilles, les segmentés, la capsule de la date et « En consultation », qui avaient un rayon borné (26, ou la moitié de la hauteur d'une ligne), reprennent le 999 ; au texte par défaut, le rendu est le même au pixel près. En très grand texte, un libellé sur deux lignes est alors un ovale dont le bord touche les lettres (« Congé / repos » dès 40 px, coupé à 47 et à 53 ; « Clinique » à partir de 47) : un défaut accepté de la planche. « Mémo vocal » et « Arrêter », que la planche ne nomme pas, gardent leurs angles. Depuis la relecture finale, « Ajouter » (un `.btn`), la loupe de l'Historique (un rond de 44 au `--contour`) et les étiquettes du noting (rayon 30, la moitié de leur hauteur) sont aussi en pilule. Un choix non fait est sur `--surface` (`--fond-choix`, transparent en v12), avec son contour, en 400 ; un choix fait, en aplat d'accent, son texte et sa coche en `--sur-accent`, en 600. Rien ne change de taille.
- **Moment difficile** : les exercices courts en pilules teintées ; la respiration dans un bandeau `--surface` bord à bord (rayon 34), « Commencer » en pilule d'accent sur toute la largeur ; « Une chose à la fois » et « Mon plan » au contour `--line`, sans fond, au rayon 24.
- **Ce qui disparaît** : le vert de l'accent (#1C7D36 et #30D158 n'apparaissent plus nulle part dans `public/` ; le vert n'y dit plus que la zone verte ou la famille Joie) ; le fond gris et les cartes blanches de la v12 ; les cartes des rubriques du soir ; sous « Aujourd'hui », la ligne du jour (les points des zones, le résumé de la journée et « Enregistré » à l'écran ; « Enregistré » reste annoncé à VoiceOver, et seuls « Encore jeudi jusqu'à 4 h. » avant 4 h et le message d'échec d'écriture y paraissent encore) ; sur la carte des émotions, la double capsule du mot choisi, qui reste un disque agrandi (156 pt, ses voisines à 120 puis 108).
- **Inchangés** : les 4 zones, les 7 familles, `--danger`, la typographie hors du grand titre, les espacements, les cibles (44 pt au moins), `.ecran-noir` (« Réveil la nuit » reste noir, à l'encre), les bulles de l'émotion et leur texte noir.
- **La page du soir** : 1729 px à 390 × 844, au texte par défaut (1716 en v12, 1611 en v11 : +118, sous la cible de +120 de la spec v12) ; 2033 avec « Sport en détail » ouvert (+118 sur la v11). Avant 4 h, la ligne « Encore jeudi jusqu'à 4 h. » ajoute 22 px (1751 et 2055, +140 : en attente de l'utilisateur). Quand une écriture échoue, la page défile de la hauteur du message, et rien ne bouge sous le doigt.
- **« Tes émotions »** (Analyse) : sur `--surface-2`, ses barres de famille ont un liseré au `-text` de leur famille, qui porte le 3:1 en clair (Joie et Sérénité seules n'y avaient pas 3:1).
- **Vérification** : captures (WebKit, 390 × 844, clair et sombre, en très grand texte pour Aujourd'hui), hors dépôt ; `jetons.test.js` recalcule les valeurs et les contrastes du README, et veut chaque déclaration de `formes-3a.css` sans écart ; le contrôle global, sur tous les écrans, en clair et en sombre, du texte par défaut à 53 px, et, depuis le 16/11, les pilules de la planche au rayon 999 sur chaque écran.

## v13 : Apple Design, la palette verte A et des choix sans coche (14/12)

Source : la maquette interactive `docs/design/apple-design/maquette.html` (la palette A, « Atelier : citron et sapin », et les gestes d'Apple Design), faite pour choisir, avec la capture d'avant (`avant-aujourdhui.jpg`). On en reprend le rendu et les formules du mouvement, pas le code tel quel. Spécification : `docs/superpowers/specs/2026-12-14-emozio-v13-design.md` ; le détail est dans `docs/decisions.md`, à l'entrée du 14/12.

- **Les jetons A** (`public/css/tokens.css`) : en clair, une base presque blanche (`--bg` #fdfefc) aux surfaces vert pâle (`--surface` #eef6ea, `--surface-2` #e1eed9) et une encre sapin (`--text` #0e3b2e, `--text-2` #3a6656) ; en sombre, un vert sapin profond (#0a2c22, #0e3b2e, #134a3a) et une encre vert très pâle (#eef6ea, #b9d3c4). `theme-color` : #fdfefc en clair, #0a2c22 en sombre ; le manifest prend le clair. Le verre : `--verre` (70 % en clair, 66 % en sombre), `--verre-epais` (84 et 82 %), `--verre-barre` (90 et 72 %).
- **Une seule couleur d'accent, le citron** : #c6f36b dans les deux thèmes, le texte sapin #0e3b2e dessus (9,76:1). En clair, il n'a que 1,26:1 sur le fond : il n'y est qu'un aplat, avec l'anneau `--anneau-choix` (sapin, 2 px), jamais un trait, un bord ni un focus (`--focus` : sapin en clair, citron en sombre) ; un texte ou une icône d'action prend `--accent-texte`, vert #1b7447 en clair (5,71:1 sur le fond, 4,79:1 sur `--surface-2`), le citron en sombre. Le sens ne change pas : « choisi » ou « agir », jamais une valeur ni « fait » ; jamais un rond ni un point sans icône (seul un bouton rond qui porte une icône, comme le ▶ du lecteur, peut le porter) ; ni sur les écrans de l'émotion, ni dans les graphiques, ni sur « Réveil la nuit ».
- **Un choix fait, sans coche** : l'aplat citron en pilule, le texte en 600 (700 pour un chiffre), `aria-pressed`, et l'anneau de 2 px en clair, aussi sur l'aplat d'une zone ou d'une famille (Réglages › Émotions) ; un choix non fait sur `--surface`, avec son contour de 1 px `--contour`. L'anneau passe à 3 px en `--text` avec « Augmenter le contraste ». L'interrupteur allumé : un rail citron et un bouton sapin. Sur la roue de choix, l'aplat et l'anneau sont à la valeur notée et glissent avec elle ; la fenêtre du milieu reste neutre (`--fenetre`).
- **Le grand titre qui se range** : sur chaque écran titré, en défilant, le grand titre s'efface et une barre de verre collée en haut (44 px sous la zone sûre) prend le titre compact ; « ‹ Retour » et le côté droit y sont déplacés, pas copiés. Le bandeau teinté d'Aujourd'hui disparaît : restent « Encore jeudi jusqu'à 4 h. » avant 4 h, le message d'échec d'écriture et « Enregistré », annoncé à VoiceOver. Le grand titre d'Aujourd'hui garde 40 en 700, sur un interligne de 42, à −0,022 em ; les titres des onglets et des écrans poussés, 30 sur 33.
- **Le bas d'écran en capsules** : la capsule des onglets (64 de haut, rayon 32, verre fin, un pouce neutre sous l'onglet choisi) et, sur Aujourd'hui seulement, la rangée d'actions (52) 10 px au-dessus, posées à `max(14px, calc(var(--zone-bas) - 12px))` du bas, devant un dégradé qui part du fond. Le contenu défile dessous ; le dégradé et les trous entre capsules bloquent les touchers.
- **Le mouvement** : un ressort exact (`ui/ressort.js`, joué par l'API Web Animations), sans rebond sauf au retour d'une feuille lancée ; le pouce d'un segmenté et celui des onglets glissent au ressort ; la feuille du bas se tire au doigt (suivi 1:1, élan projeté, élastique vers le haut, interruptible) ; ce qui se touche s'enfonce à 0,955 sous le doigt (`ui/appui.js`), jamais sur les écrans de l'émotion. Aucune transition liée au défilement.
- **Les listes groupées** : des groupes arrondis sur `--surface` (rayon 24), aux filets de 0,5 px décalés de 16 (52 après une icône) ; la rangée touchée s'éclaire en `--surface-2`.
- **Les réglages d'accessibilité** : « Réduire les animations » (rien ne glisse ; la feuille arrive et part en fondu court), « Réduire la transparence » (le verre devient le fond de la page, sans flou), « Augmenter le contraste » (le verre presque plein, un contour net, l'anneau à 3 px).
- **Les écrans de l'émotion, gelés** aux couleurs de la v12.1 (`--moment-*`, écrits en valeurs ; le fond #f8f9fa en clair, #080b0d en sombre) ; leurs choix faits gardent leur coche, et rien ne s'y enfonce. La carte des émotions ne change pas.
- **Inchangés** : les 4 zones, les 7 familles, `--danger`, `.ecran-noir` (« Réveil la nuit » reste noir, à l'encre), les rayons des cartes et des pastilles, la police, les cibles (44 pt au moins).
- **La page du soir** : 1727 px à 390 × 844, au texte par défaut (1729 en v12.1, 1611 en v11 : +116, sous la limite de +120 de la spec v12) ; 1981 avec « Sport en détail » ouvert.
- **Écarts à la maquette** : la barre du haut a un verre plus dense (90 % en clair, 72 % en sombre, au lieu de 70 et 66 %), pour que son texte garde 4,5:1 sur tout ce qui défile dessous ; le dégradé du bas monte de 16 px (34 dans la maquette), pour le budget de la page du soir ; la rangée d'actions reste en flex, comme en v12.1 ; le pouce des onglets est neutre, et celui des segments ne se montre que le temps de glisser ; les titres des onglets et des écrans poussés gardent 30 (40 dans la maquette) ; les cartes et les groupes gardent le rayon 24 (22 dans la maquette) ; les portes de l'Analyse restent des tuiles et les titres de section restent au bord (en attente de l'utilisateur).
- **Vérification** : captures (WebKit, 390 × 844 et 375 de large, clair et sombre, en très grand texte), hors dépôt ; `jetons.test.js` lit les valeurs dans le tableau de la spec et recalcule les contrastes ; `v13-design.spec.js` ; le contrôle global sur les 44 routes, la page défilée sous la barre et une feuille à mi-tirage, en clair et en sombre, de 17 à 53 px, capsules comprises, et le texte sur le verre mesuré du blanc au noir.
