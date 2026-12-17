# Décisions et résultats de diagnostic

Ce journal note les arbitrages pris en cours de route et les résultats mesurés sur l'iPhone.

## 2026-10-01 : J0

- **Rendu** : Preact 10.29.8, ses hooks et htm 3.1.1 sont vendorisés séparément (`scripts/vendor.mjs`, empreintes dans `scripts/vendor.lock.json`). C'est préféré au bundle « standalone » de htm, qui embarque un Preact ancien sans `Fragment`.
- **Voix** :
  - `webkitSpeechRecognition` n'est jamais utilisé (inopérant dans une app installée).
  - « Dicter » s'appuie sur la dictée du clavier iOS.
  - « Mémo vocal » enregistre en AAC/MP4 via MediaRecorder.

## Diagnostic iPhone (à remplir après la recette J0)

- Mode, stockage protégé, quota :
- Partage JSON (application/json, text/plain), ZIP, PDF :
- Presse-papier, impression :
- Micro : formats acceptés, mimeType réel, octets par seconde, fréquence de l'invite :
- Dicter : le clavier s'ouvre-t-il au toucher ? La dictée marche-t-elle en mode avion ?

## 2026-10-01 : J7 à J12, après la relecture adversariale du moteur d'analyse

Le plan fixe aussi des objectifs de calibration (§9.1 : au plus 10 % de probabilité qu'un faux constat s'affiche sur un an de recalcul quotidien). Ces objectifs priment sur les valeurs de seuils du §7. Ils n'étaient pas tenus, d'où les écarts suivants.

### Sommeil et humeur, « le lendemain »

- **Avant** : Spearman partielle entre s[i] et h[i+1] en neutralisant **h[i]**.
- **Le défaut** : h[i] est un collisionneur. Avec un lien le jour même et une humeur autocorrélée, le calcul fabriquait un faux effet le lendemain : 39 cas sur 40 avec φ = 0,7.
- **Maintenant** : on neutralise **s[i+1]**, la nuit suivante, sur des jours consécutifs. Le vrai effet le lendemain reste détecté.

### Seuils (`analyse/seuils.js`)

| Analyse | Entrée | Sortie |
|---|---|---|
| Bonnes journées | q ≤ 0,02 (au lieu de 0,10) | q ≤ 0,05 (au lieu de 0,20) |
| Sommeil | α = 0,005 (au lieu de 0,025) | 0,01 (au lieu de 0,05) |

Avec les anciens seuils, environ la moitié des journaux sans aucun effet affichaient un faux constat dans l'année.

### Permutations

- **Avant** : blocs fixes de 7 jours.
- **Maintenant** : des blocs de longueur aléatoire, redécoupés à chaque tirage, de 21 jours en moyenne pour les bonnes journées et 14 pour le sommeil.
- **Ce que ça corrige** :
  - un facteur qui suit l'emploi du temps de la semaine était indétectable (p = 1) ;
  - avec des périodes de plusieurs semaines (congés, arrêt), on obtenait trop de faux constats.

### Contrepartie

Les premiers constats arrivent plus tard : vers 3 à 4 mois de données au lieu de 2. C'est conforme au CdC §6 : « avec peu de données, ne rien affirmer ».

### Robustesse

- Une humeur hors de 1 à 10 compte comme inconnue.
- Une statistique non finie ne produit jamais de constat.
- La série de test part de la première humeur notée et retire les trous de plus de 28 jours : une entrée vide en tête, ou une date aberrante, ne change rien.
- Le signal ne regarde que les 3 dernières années.
- Un constat déjà affiché n'est pas retronqué (budget de calcul).
- Réveils : une moyenne qui contient des « 5 ou plus » s'affiche « au moins X ».
- Phrases sommeil :
  - seules les qualités de nuit vues au moins 4 fois sont citées ;
  - le constat est retiré si ses chiffres contredisent le sens annoncé ;
  - « encore » n'apparaît que si le constat du jour même est affiché.
- « Depuis le début » part de la première date connue, toutes sources confondues.

## 2026-10-05 : v4, retours de la première utilisation

Spécification complète : `docs/v4-specification.md`. Décisions qui modifient le plan ou le cahier :

- **Rappels (cahier §10)** : plus seulement un rappel du soir. L'utilisateur peut créer dans Raccourcis des rappels pour l'humeur du moment, aux heures choisies dans Réglages › Ma journée. L'app n'envoie toujours rien elle-même (pas de serveur, pas de notification locale possible pour une app web).
- **Explosions (plan §5.3)** : les épisodes dont la réaction est « Explosion » font foi. Pour ce seul champ, la valeur d'un jour est `max(compteur, épisodes)`, jamais une somme. Le compteur du soir est masqué par défaut. Un compteur vide vaut 0 dans l'analyse seulement à partir du premier lancement de la v4 (`meta.explosionsDepuis`) : avant, vide reste inconnu.
- **Base v2** : store `humeurs`, 76 éléments de liste ajoutés (`SEED_V2_AJOUTS`, figé avec `MIGRATION_2` et `seedItems` dans le verrou). Aucun réglage écrit par la migration.
- **Sauvegarde v2** : la méta de l'utilisateur est remplacée à l'import et restaurée par « Revenir ».
- **TCC** : l'Après coup suit l'analyse en chaîne, le tableau de pensées et les plans « si… alors… », sans aucun contenu proposé par l'app. « C'est injuste » n'est pas une « erreur de pensée » proposée.

## 2026-10-06 : v5, deuxième série de retours

Spécification : `docs/v5-specification.md`. Décisions qui modifient le plan :

- **Pas à pas retiré** (route, écran, bouton). La saisie du soir se fait sur Aujourd'hui.
- **Moment difficile** : la seule animation longue de l'app (cercle de respiration de 10 s par cycle), parce qu'elle guide la cohérence cardiaque ; coupée par le mouvement réduit (la phase écrite reste). Rien n'y est calculé ni choisi par l'app.
- **« J'ai fini pour ce soir »** : une préférence d'affichage de l'appareil (localStorage), jamais une donnée ; rien n'est compté.
- **Contacts multiples** : base v3 et sauvegarde v3 (voir la spécification).
- **Tendances** (plan §7 étendu) : une seule famille testée, l'humeur du soir ; erreur-type tirée des fenêtres de 28 jours de l'année précédente (la règle AR(1) paramétrique donnait 15 à 60 % de journaux avec une fausse phrase). Seuils calibrés : entrée |z| ≥ 3,5 et |d| ≥ 1, stabilité 7 jours, maintien |z| ≥ 2. Tendances seule : 0 à 1 journal sur 40 avec une fausse phrase en un an. Budget de bout en bout (bonnes journées, sommeil, Tendances) : au plus 10 % ; à 3,25, le scénario « composante lente » montait à 13 %. Prix : un changement durable de 3 points n'est retrouvé que 16 fois sur 40.
- **Analyse** : les 3 graphiques hebdomadaires et le tableau Évolution sont remplacés par « Mes jours » (par jour, semaine ou mois) ; la vue soignants reprend cette frise par semaine (par mois au-delà de 26 semaines), sans phrase.
- **Après coup** proposé sur tous les épisodes.

## 2026-10-15 : v6, « Mieux me comprendre »

Spécification : `docs/v6-specification.md` (ce qui a été construit et les écarts : §13). Décisions qui modifient le cahier des charges ou le plan :

- **Humeur du jour (cahier §6, humeur du soir)** : le champ Humeur du soir est masqué par défaut et peut être réaffiché. L'humeur d'un jour est la moyenne de ses humeurs du moment, « vers » compris ; un jour sans relevé garde son humeur du soir, jamais mêlée aux relevés. Toutes les analyses la lisent (`analyse/humeur-jour.js`), aucune ne lit plus `journal.humeur`.
- **« Rien ne s'ouvre tout seul »** : seule exception, la règle « Me ressourcer », éteinte au départ. Allumée, un relevé noté « maintenant » avec une énergie basse garde l'écran ouvert sur « Pour récupérer, je… ». Rien n'est calculé ni retenu.
- **Comprendre** : graphiques seulement, sans phrase calculée de plus, donc sans calibration nouvelle. Seuils d'affichage dans `analyse/seuils.js` (`comprendre`).
- **Base v4 et sauvegarde au format 4** : store `notes`, listes `pese`, `recharge` et `activiteMoment` (`SEED_V4_AJOUTS`, figé dans le verrou), masque `'humeur'` posé par la migration et par la mise à niveau des sauvegardes. Sauvegardes témoins aux formats 1, 2 et 3 (`tests/fixtures`).
- **Calibration** : refaite sur des relevés inventés (0 à 6 par jour, bruit dans la journée, puis la moyenne). Aucun seuil n'a changé. Bout en bout « relevés » : 3 journaux sur 30 pour les scénarios AR(1) et AR(1) à lieux en blocs longs, soit 10 %, la limite de la spec, acceptée ; les autres calibrations restent sous leur seuil.
- **Moment difficile** : la respiration se règle (2, 5 ou 10 min ; 5-5 ou 4-6), avec un signal sonore éteint par défaut, joué en mode ambiant ; « Une chose à la fois » ne compte rien.

### Arbitrages pendant la construction

- **Humeur du soir** masquée par défaut en même temps que le soir change d'affichage (tâche 10), pas avant.
- **Ma semaine** : le plus bas et le plus haut sont pris jour par jour parmi les relevés s'il y en a, sinon le soir ; jamais les deux un même jour.
- **Historique** : un jour qui n'a que des relevés a sa ligne (« humeur 5,6 »), comme dans l'export PSY.
- **Après coup** : « Ce jour-là » dit l'humeur du jour. Le cadre de bouton, le titre « Après coup · TCC » et son sous-titre valent aussi pour un nouvel épisode ; seule la ligne du haut « Mon plan · Après coup » est réservée à l'épisode rouvert.
- **Comprendre** :
  - les fenêtres d'événements antérieurs à la période sont exclues des « autres jours » ;
  - une liste vide (pesé, rechargé, activités) donne « pas assez de données » ;
  - le message de seuil s'affiche dans la carte du graphique ;
  - toucher une barre liste les jours où le facteur vaut « oui » ;
  - une colonne sans valeur garde son étiquette d'axe, sans marque ;
  - un SVG par bloc, sous un groupe qui porte la phrase ;
  - la phrase « Touche une barre » est retirée (les valeurs sont dans « Voir en tableau ») ;
  - « Tout » commence au premier jour des données.
- **Énergie basse dans Mes jours** : barres par semaine ou par mois à l'échelle de la plus haute de la période, comme les explosions.
- **Repères de traitement** : un trait au centre de la colonne par semaine ou par mois, la légende donne la date exacte ; la phrase de légende du PDF tient sur une ligne existante.
- **Page A4 de la vue soignants** : 272,4 mm dans le cas le plus haut, accepté. Avec un prénom de 12 caractères ou plus, le dépassement existait déjà ; rien n'est coupé, la limite réelle est de 285 mm.
- **Moment difficile** : « Une chose à la fois » est masqué sans carte ; l'ouvrir arrête une respiration en cours. La carte de la règle « Me ressourcer » n'a que « Respirer » et se ferme avec le ✕ de l'écran.
- **Notes en vrac** : Annuler après un effacement rend le dernier texte enregistré ; le brouillon du champ du haut reste sur l'appareil (hors sauvegarde) ; Retour dans une note déjà écrite va à la ligne ; en consultation, « Mes notes » se lit sans se modifier.
- **« La dernière fois »** ne cite jamais un rendez-vous à venir : la référence est comptée depuis la plus ancienne de deux dates, celle du rendez-vous et aujourd'hui (le rendez-vous du jour n'est pas encore passé). Arbitrage de la revue finale, construit (spec §7.2).
- **En parler au rendez-vous** : la question d'un épisode reprend émotion, intensité et réaction (celle d'un symptôme, de la même façon) ; l'Après coup reprend celle de son épisode.
- **Libellés choisis pendant la construction**, que ni la spec ni le plan ne fixaient :
  - aperçu d'import : « les réglages de la respiration », « les réglages de « Une chose à la fois » », « les réglages de « Me ressourcer » » ;
  - Comprendre : « Avant mes explosions », « A pesé : … », « Jours connus », l'en-tête de colonne « Compte » ;
  - légende des repères de traitement : « changement : » ;
  - messages : « Question ajoutée au rendez-vous · Annuler » et « Déjà dans ce rendez-vous ».
- **Ergonomie (tâche 26)** :
  - les zones de texte gardent leur taille au repos (2 lignes le plus souvent, jusqu'à 4 en consultation) et grandissent jusqu'à 7 lignes ;
  - les notes en vrac aussi : deux lignes au repos, comme le veut la spec ;
  - en sombre, un choix sélectionné, « + Épisode » et « Terminer » prennent un fond plein moins lumineux (`--p-*`), texte clair en 600, contraste d'au moins 5:1 ;
  - les zones de toucher des barres de Comprendre restent hautes de 22 (leurs valeurs sont aussi dans « Voir en tableau ») ;
  - récapitulatif de l'Après coup : les lignes suivent l'ordre du tableau de la spec ; « Le déclencheur », absent du tableau, garde son libellé.

## 2026-10-18 : v6.1, organisation et rapidité

Source : l'état des lieux du 18/10 (`docs/design/audit-v6/etat-des-lieux.html`), dont l'utilisateur a choisi quatorze propositions. Plan : `docs/superpowers/plans/2026-10-18-carnet-v6-1.md`. Version 6.1.0. La base ne change pas (`DB_VERSION` 4, `FORMAT_VERSION` 4, aucune migration), l'apparence générale (couleurs, police) non plus.

### Les quatorze changements

- **P1 · Corrections objectives** :
  - « Tout effacer » n'est plus centré : la règle du bouton ✕ ne vise plus que `button.effacer` ;
  - les interrupteurs de Réglages vont à droite, le libellé prend la place ;
  - les titres de section (Réglages, Soins, Listes, « Semaine du… », Diagnostic) sont sur le bord des cartes ;
  - « 5 minutes » ne se coupe plus, « Avec qui, comment c'était · Mouvement » se répartit sur deux lignes égales (A3) ;
  - la colonne des heures a une largeur fixe, en chiffres tabulaires, dans « Ma journée » et dans les relevés de l'humeur du moment.
- **P2 · Après coup sans défiler** : la ligne « Après coup (TCC) · tes épisodes récents » passe juste sous « Mémo vocal », avant les replis. Ses règles ne changent pas. Levé en v11 : le soir ne tient plus sans défiler, la ligne garde sa place et s'atteint en défilant (voir l'entrée v11.0.0, « Règles levées ou changées »).
- **P3 · « J'ai fini pour ce soir » sans défiler** : sur la ligne de « Mémo vocal », à droite, toujours après un premier choix du soir. Levé en v11 : le soir ne tient plus sans défiler, le bouton garde sa place et s'atteint en défilant (voir l'entrée v11.0.0, « Règles levées ou changées »).
- **P4 · « Ma journée »** : la section « Épisodes et symptômes » devient « Ma journée ». Elle range par heure les humeurs du moment (« vers 14 h » compris, sans lien ni chevron) et les épisodes. Les symptômes viennent à la fin, « + Symptôme » dessous.
- **P7 · « Ce qui a pesé · ce qui a rechargé »** : le repli se cale en haut de l'écran à son ouverture (un saut si « Réduire les animations »), ses grilles ont deux colonnes régulières.
- **P8 · Épisode sans « Terminer »** : un épisode nouveau se ferme après « Ta réaction » (ou « Passer ») et revient à l'écran d'origine, avec « Épisode enregistré · Annuler ». Rouvert, il a son récapitulatif et « Terminer ».
- **P9 · Récapitulatif sans doublon** : celui d'un épisode et celui d'un symptôme ne répètent plus leurs choix en phrase. Le tableau reste.
- **P10 · « En parler » en haut** d'un épisode rouvert : « Mon plan · Après coup · En parler ». Le lien du bas reste.
- **P11 · « C'était vers… »** reste ouverte au choix d'une heure et rouvre comme elle a été laissée.
- **P12 · « Pour mes soignants »** en haut de Soins : Export PSY et Vue soignants quittent le bas de l'Analyse. Le prénom de la page se règle dans la Vue soignants.
- **P13 · Analyse** : Comprendre en trois portes (Explosions, Énergie, Rythmes). Le sélecteur de période ne colle plus que sur les sections qu'il règle. Les deux constats calculés sur tout l'historique passent après, sous « Sur tout ton historique ».
- **P14 · Moment difficile** : deux boutons, sans « Me ressourcer » ; « Modifier mon plan » à droite du titre « Mon plan ».
- **P15 · Historique** : segment, filtres, recherche et position sont gardés au retour d'un jour, d'un épisode ou d'un symptôme. Un jour ouvert depuis l'Historique garde l'onglet allumé et a « ‹ Retour ».
- **P16 · Réglages rangés par usage** : Sauvegarde en tête, puis « Ma saisie » et « Moment difficile », puis Analyse, À propos, Zone sensible. Les heures de l'humeur du moment passent dans Rappels, l'index des Listes est rangé par écran.

### Arbitrages

- **A1** : la rubrique du bas d'Aujourd'hui s'appelle « Ma journée ». Dans Réglages, l'écran « Ma journée » devient « Le soir » et ne règle plus que les champs du soir. Sa route reste `#/reglages/journee`.
- **A2** : P8 ne vaut que pour un épisode nouveau, saisi à chaud. Le symptôme ne change pas.
- **A3** : pas de remplacement global des espaces. Seules les coupures observées sont corrigées : une espace insécable dans « 5 minutes » (textes de la respiration) et `text-wrap: balance` sur le titre « Avec qui, comment c'était · Mouvement ».
- **A4** : l'écran `#/ressourcer` disparaît avec sa route. Restent la règle (`domain/ressourcer.js`), Réglages › Me ressourcer et la carte « Pour récupérer, je… » de l'humeur du moment.
- **A5** : l'état de l'Historique est gardé pour la session, pas après un redémarrage. Seul le segment est aussi gardé sur l'appareil, comme le dernier onglet de Soins. « Tout effacer » vide cette mémoire.

### Choix faits pendant la construction

Ce qui se voit à l'écran et que le plan ne disait pas, ou disait autrement :

- **Aujourd'hui** :
  - pendant l'enregistrement d'un mémo du soir, « J'ai fini pour ce soir » passe sous « Mémo vocal » ; le reste du temps, il est à sa droite, comme prévu ;
  - « Ma journée » : un épisode sans heure (noté depuis la page d'un jour passé) vient après les relevés et les épisodes à heure, avant les symptômes. Un relevé sans humeur ni énergie s'écrit « ce que je faisais : travail, trajet » ; un relevé vide n'a pas de ligne ;
  - « Effacer cette journée » le dit : « Les épisodes, symptômes et humeurs du moment de ce jour sont conservés. » ;
  - « Ce qui a pesé · ce qui a rechargé » : les pastilles font 44 px de haut, et non 52 comme les étapes d'un épisode, pour que le repli ouvert tienne sur un écran. À l'ouverture, le repli se cale 8 px sous le haut de l'écran, ou sous le bandeau « Nouvelle version prête » quand il est affiché.
- **Épisode** : « Retour », « Mon plan » ou la ligne de date touchés dans les 250 ms qui suivent un choix annulent le passage à l'étape suivante. Après « Ta réaction », la fiche reste donc ouverte au lieu de se fermer.
- **Soins** : la ligne « Pour mes soignants » passe sur deux lignes sur un écran étroit ou en grand texte. Elle se coupe après « Pour mes soignants : », et les deux liens restent ensemble dessous. En très grand texte sur un écran étroit, ils se séparent aussi : le « · » finit alors la ligne d'« Export PSY », et « Vue soignants » passe dessous.
- **Vue soignants** :
  - le champ s'appelle « Prénom sur la page » (le plan disait « Prénom pour la vue soignants »). Il est placé sous « Partager en PDF » et « Imprimer », avec l'icône d'une page : celle d'une personne est déjà à « Pour qui » ;
  - à l'impression, ni « Pour qui » ni le prénom n'apparaissent ;
  - un PDF préparé ne vaut que pour le professionnel et le prénom affichés. Un prénom qu'on vient de taper est appliqué avant que rien ne parte.
- **Comprendre** :
  - l'onglet n'est plus gardé : les trois portes le choisissent, ce qui rend cette mémoire inutile. La période et la mesure restent gardées. La clé `carnet:comprendre:onglet` n'est plus lue ; restée sur l'iPhone, elle est inerte, et « Tout effacer » l'efface avec les autres clés `carnet:` ;
  - en grand texte ou sur un écran étroit, les portes passent à la ligne.
- **Moment difficile** : sans plan, « Écrire mon plan » reste sous le titre, et rien n'est à sa droite.
- **Historique** :
  - un jour ouvert depuis l'Historique a sa propre route, `#/historique/jour/DATE`. Il garde « Revenir à aujourd'hui », en plus de « ‹ Retour ». Ouvert autrement (`#/jour/DATE`), rien ne change ;
  - le panneau « Filtrer » ouvert est gardé avec le reste ;
  - un élément de liste filtré puis archivé reste proposé, pressé, et un toucher retire le filtre ;
  - « Tout effacer » vide la mémoire de l'Historique. L'import d'une sauvegarde la vide aussi, mais le segment, gardé sur l'appareil, reste.
- **Réglages** :
  - l'index des Listes applique à la lettre « sous le premier écran où on la choisit ». « Professionnel » est donc rangé sous Épisode, en dernier : on le choisit d'abord dans « En parler au rendez-vous », au récapitulatif d'un épisode, avant le rendez-vous et la Vue soignants ;
  - les textes d'aide sous les cartes (Sauvegarde, Moment difficile, Me ressourcer, Listes) sont sur le bord, comme les titres de section et les cartes.
- **Colonne des heures** : 4,4 em, où « vers 23 h » tient ; une heure et un symptôme sans heure s'alignent dessus.
- **« Tout effacer »** garde sa classe d'écran. C'est la règle du ✕ qui est limitée aux boutons, ce qui rend aussi au chevron de « Retour » sa taille sur cet écran.

### En attente de Claude Design

- **P5 · Bande du bas** : l'Humeur à sa taille, rien de touchable dessous.
- **P6 · Les réponses en bas de l'écran** : la grille de réponses juste au-dessus du pied, la question en haut.

Ces deux propositions attendent leurs maquettes, en clair et en sombre. L'apparence générale viendra de la même refonte visuelle.

## 2026-10-22 : v7.0.0, émotions du moment, Bien-être, refonte 2b

Source : les notes de l'utilisateur du 20/10 et le retour de Claude Design (piste 2b). Spec : `docs/superpowers/specs/2026-10-20-carnet-v7-emotions-bien-etre-design.md`. Plan : `docs/superpowers/plans/2026-10-20-carnet-v7.md`, en 9 tâches ; il absorbe le plan v6.2 de la refonte visuelle (`docs/superpowers/plans/2026-10-20-carnet-v6-2-refonte.md`), mis en pause le 20/10. Version 7.0.0. La base passe à `DB_VERSION` 5 (store `seances`, `MIGRATIONS[5]`, copie avant migration) et la sauvegarde au `FORMAT_VERSION` 5 (`docs/format-sauvegarde.md`). Les sauvegardes d'avant restent importables : les notes de 1 à 10 sont gardées, `emotion` vaut `null`.

### Décisions de l'utilisateur (spec §2, 20/10)

- **Roue** : sa roue (image fournie), 6 familles (Colère, Dégoût, Tristesse, Joie, Surprise, Peur) avec leurs couleurs, plus Sérénité. Chaque bulle est un mot du 3ᵉ niveau.
- **Émotion du moment** : la note de 1 à 10 disparaît. Un relevé = une émotion + l'énergie (Basse · Moyenne · Haute). La règle « Me ressourcer » sur l'énergie basse reste.
- **Analyse** : les analyses fondées sur la note sont remplacées par des graphiques d'émotions. Les phrases calculées sur la note sont retirées (tendances, journées à 7 ou plus, sommeil et humeur, signal de ressemblance), avec leurs réglages. Les anciennes notes restent visibles pour les jours passés.
- **Bien-être** : un onglet, avec la cohérence cardiaque et la sophrologie. L'Historique rejoint l'Analyse. Onglets : Aujourd'hui · Analyse · Bien-être · Soins · Réglages.
- **Raccourci de crise** : le bouton « Moment difficile » d'Aujourd'hui reste, avec la cohérence cardiaque en tête.
- **Bien-être dans l'Analyse** : une rangée de Mes jours et « Autour du Bien-être » dans Comprendre.
- **Apparence** : piste 2b · Cartes noires, police système (pas de Lexend : rien à télécharger), pas de rubriques remplies repliées en pastilles, glisser pour changer de jour en plus de ‹ ›, couleurs de Claude Design telles quelles. Levé en v12 : une base neutre façon iOS et une seule couleur d'accent, le vert ; les rubriques n'ont plus de couleur (voir l'entrée v12.0.0, « Règles levées ou changées »).
- **API Claude** : seulement pendant le développement. Carnet reste sans réseau.
- **Règle levée à sa demande** : la roue garde ses couleurs (Colère rouge, Joie vert…), pour la roue et les graphiques d'émotions seulement. Ailleurs, jamais de rouge ni de vert pour dire bien ou mal. Toujours vrai en v12 : le vert de l'accent dit « choisi » ou « agir », jamais une valeur (voir l'entrée v12.0.0).

### Appels du concepteur, à vérifier (spec §9)

- Le 2ᵉ niveau de la roue est sauté : famille, puis mot.
- Sérénité est une 7ᵉ famille, en turquoise, avec 8 mots (Calme, Apaisé, Détendu, Reposé, Tranquille, Serein, Posé, En sécurité).
- « Aversion » ne compte qu'une bulle.
- « Humeur » devient « Émotion » : le bouton de la bande du bas et l'écran « Émotion du moment ». Les relevés gardent leur nom technique (`humeurs`).
- Un épisode garde sa liste d'émotions actuelle (« Ça ressemblait plutôt à… ») : la roue sert à l'émotion du moment.
- Les anciennes notes de 1 à 10 restent affichées pour les jours qui en ont (« humeur 6 »), et ne servent plus aux graphiques d'émotions. Sur une période qui a des notes, Mes jours, En consultation et la Vue soignants gardent une rangée ou une ligne « Humeur (notes) ».
- Les réglages « Signal de ressemblance » et « Tendances » disparaissent avec ces analyses.
- Le Bien-être n'apparaît ni dans l'Export PSY, ni dans la Vue soignants.
- Les exercices sont rédigés pour Carnet et relus par l'utilisateur (plus bas). La lecture à voix haute est éteinte au départ ; voix allumée, les étapes avancent seules ; l'écran reste allumé pendant un exercice.
- La respiration de Moment difficile compte aussi comme une séance, avec son origine ; « Autour du Bien-être » ne la compte pas.
- Une famille seule (sans mot) est un relevé valable (`roue:<famille>`).
- L'onglet Bien-être a une icône de feuille.

### Refonte 2b (plan v6.2)

- Piste 2b, police système (`-apple-system`, aux tailles, graisses et interlignes du lot), couleurs du lot comparées une à une par un test, thème du système. Sélection commune à tous les choix : fond `-fill`, texte `-on`, 600 (700 pour un chiffre) et une coche, jamais la couleur seule (levé en v12 pour la couleur : l'aplat de l'accent vert, le texte en `--sur-accent`, la coche gardée ; voir l'entrée v12.0.0). Cibles de 44 pt au moins, animations de 200 ms au plus, supprimées avec « Réduire les animations ».
- **B1 · Icônes** : les 39 du lot, sans leurs métadonnées, au trait de 2, plus la feuille (Bien-être) et l'émotion. Pas d'icône dans les grilles de choix ; les icônes de lieu ne servent pas. Levé en v12 : les 5 icônes de l'onglet actif sont pleines (voir l'entrée v12.0.0, « Règles levées ou changées »).
- **B2 · Thème** : celui du système (`prefers-color-scheme`), sans réglage dans l'app.
- **B3 · Vue soignants et PDF** : la page reste claire. Les familles d'émotions s'y distinguent aussi par un motif et par l'ordre de la roue : la page se lit imprimée en noir et blanc.
- **B4 · Glissement** : sur Aujourd'hui et la page d'un jour, vers la droite la veille, vers la gauche le lendemain, jamais au-delà d'aujourd'hui ; au moins 60 px ou un geste rapide, avec |dx| > 1,5 × |dy| ; ignoré depuis un champ, une feuille, un parcours ou un élément qui défile de côté ; le défilement vertical reste celui d'iOS.
- **B5 · Couleurs** : une couleur par rubrique du soir et par parcours (Émotion du moment en rose, Épisode, Symptôme, Moment difficile) ; l'énergie (orange) pour pesé, rechargé et énergie basse ; les explosions en brun sourd. L'action (liens, Terminer, + Épisode, Retour, Passer) est en encre neutre ; onglets, segments et période aussi. Levé en v12 : plus de couleur par rubrique ni par parcours, et l'action, les onglets, les segments et la période passent à l'accent vert (voir l'entrée v12.0.0, « Règles levées ou changées »).
- **P5 et P6**, qui attendaient Claude Design depuis la v6.1, sont faits : la bande du bas avec « Émotion », le plus large (tâche 4), et les réponses près du pouce (tâches 3 et 8).

### Choix faits pendant la construction

- **Roue** (tâche 2) : vocabulaire figé dans `domain/roue.js`, identifiants écrits en dur (`roue:peur:sans-valeur`), hors du store `listes` : il ne se règle pas dans Réglages › Listes. Les teintes des familles viennent de la roue de l'utilisateur, ajustées pour AA, sur la recette du lot.
- **Émotion du moment** (tâche 3) : 7 bulles rondes en grappe 4-3 (rosace 2-3-2 en grand texte), puis les mots de la famille. Chaque toucher enregistre : retoucher le mot ramène à la famille, retoucher la famille efface l'émotion. Après un changement de vue, les bulles ignorent les touchers 350 ms (un double toucher choisissait un mot jamais vu). Le mot choisi s'affiche à droite du titre « Émotion ». L'écran se ferme seul une fois l'émotion et l'énergie choisies.
- **Aujourd'hui** (tâche 4) : le résumé sous le titre met les familles du jour en points de couleur ; « Ma journée » dit « Irrité · énergie moyenne » au point de la famille, un ancien relevé « humeur 6 » au point creux ; un épisode ou un symptôme a un petit carré, un relevé un rond.
- **Analyse** (tâche 5) : « Tes émotions » (une barre par famille, le nombre de relevés, sans pourcentage), rangée « Émotions » de Mes jours (un point par relevé), Ta journée par familles, les mots les plus notés ; Comprendre mesure les familles (après une nuit, selon le lieu, le jour, le mois, autour des explosions, autour du Bien-être). Seuils : 5 relevés, 3 heures, affichés par « Pourquoi ? ».
- **Exports** (tâche 6) : voir plus bas pour l'Export PSY. Vue soignants : « Émotions par famille (relevés) » en tête, barres empilées par semaine dans l'ordre de la roue, avec un motif par famille ; la page tient sur une page A4.
- **Parcours** (tâche 8) : en-tête « Fermer », le nom derrière un carré à la couleur du parcours, repère d'étape en points (jamais une barre) ; en grand texte, le repère passe sous le nom. Le toast d'un parcours se pose en haut, sous l'en-tête, pour ne pas couvrir les réponses.
- **Autres écrans** (tâche 9) :
  - Réglages et Réglages › Le soir en listes groupées, comme les réglages de l'iPhone : un carré d'icône de 28 à gauche de chaque rangée, filets décalés après le carré. Les carrés sont neutres, sauf Mon plan et Moment difficile (couleur de Moment difficile), Me ressourcer (couleur énergie, icône soleil) et, dans Le soir, chaque champ à la couleur de sa rubrique ;
  - Historique : « Semaine du… » en libellé de section (capitales), et des puces neutres où seule l'icône de la rubrique prend sa couleur, comme les pastilles du lot ;
  - plus de tirets : les replis (« La dernière fois » dans Soins et En consultation, par exemple) ont un filet plein, « + Ajouter » est une action sans cadre ;
  - « En consultation » : une pilule neutre avec un carré violet, comme les boutons de la bande du bas ; « Effet ressenti » d'une fiche de traitement a l'icône grise des autres champs (il prenait le rose d'Émotion du moment) ;
  - Bien-être : la carte de respiration est celle de Moment difficile (voir Bien-être, plus bas) ;
  - « Émotion du moment » partout où l'app nommait encore l'« humeur du moment » : Rappels (et le texte de la notification, qui renvoie au bouton « Émotion »), l'index des Listes, l'import d'une sauvegarde, « Tout effacer », « Effacer cette journée » ;
  - « Effacer définitivement » reste le seul bouton rouge de l'app : une action sans retour, jamais une valeur (AA en clair et en sombre). Le README 2b dit pourtant « Il n'y a pas de rouge » : ce choix attend l'utilisateur (plus bas) ;
  - le bandeau « Nouvelle version prête » a un filet en bas, sans hauteur en plus : le soir tient toujours sans défiler ;
  - des espaces insécables dans les guillemets du guide d'installation, de Rappels et de l'aide de Réglages (`pourAffichage`, dans `domain/typographie.js`, partagé avec les exercices) : un guillemet ne commence ni ne finit plus seul une ligne ; le rapport du Diagnostic se coupe en grand texte au lieu de déborder ;
  - le texte d'aide d'un champ vide (placeholder) est en texte secondaire : 6,0:1 sur `--surface-2` et 6,8:1 sur blanc en clair, 4,7:1 et 5,7:1 en sombre. Le gris de WebKit (#a9a9a9) n'avait que 2,1:1 sur `--surface-2` ;
  - Réglages › Le soir : un libellé coupé sur plusieurs lignes (grand texte) garde 8 px jusqu'aux filets ; sur une ligne, la rangée garde ses 52.
- **Contrôle global** (tâche 9) : un test parcourt les écrans principaux en clair et en sombre (37 écrans, données inventées) : tout texte visible, textes d'aide des champs compris, a au moins 4,5:1 sur son fond, aucun tiret ; à 390 px, au texte par défaut et en grand texte (23 px), rien ne sort de l'écran de côté.

#### Bien-être (tâche 7)

- **Onglets** : Aujourd'hui · Analyse · Bien-être · Soins · Réglages. L'Historique garde sa route et s'ouvre par sa porte en haut de l'Analyse ; il allume l'onglet Analyse et a un « Retour » vers elle.
- **Couleur** : Bien-être prend celle de la cohérence cardiaque (le bleu de Moment difficile). Aucune couleur nouvelle.
- **Un exercice commence par « Commencer »** : Safari ne parle qu'après un toucher, et l'écran d'avant permet d'allumer la voix avant de fermer les yeux. Puis une consigne par écran, « Précédent », « Suivant », « Terminer », et le temps qui reste à l'étape. Aucun repère « 3 sur 8 ».
- **Lecture à voix haute** : éteinte au départ, gardée sur l'iPhone (pas dans la sauvegarde) ; sans voix française, l'interrupteur n'apparaît pas. Allumée pendant une étape, elle lit l'étape et son temps repart.
- **Arrière-plan, écran verrouillé, page cachée** : l'exercice se met en pause (voix coupée, verrou d'écran rendu) et attend « Reprendre ». S'il a duré 60 s ou plus, la séance est notée dès la pause (l'app peut ne pas revenir) ; reprise et finie, c'est la même séance, dont la durée est mise à jour. En v10, cela vaut aussi pour le minuteur silencieux, mais ni pour les sons de fond ni pour le minuteur de concentration (voir l'entrée v10.0.0, « Règles levées ou changées »).
- **Une séance** commence à l'heure de « Commencer », et sa durée est celle de l'exercice actif, pauses exclues. « Terminer » avant la dernière étape, ou « Fermer », compte comme un arrêt (gardé à partir de 60 s). Un exercice n'est mené au bout que si sa dernière étape est atteinte après la moitié de sa durée au moins, en temps actif : parcourir les textes pour les relire ne crée pas de séance (la règle des 60 s joue alors seule).
- **La respiration** crée une séance dans Bien-être, dans Moment difficile et dans « Pour récupérer, je… », chacune avec son origine. « Noter mon émotion » ne paraît que dans Bien-être, une fois une séance notée. Seul le temps page visible compte : page cachée (écran verrouillé, autre app), le cercle s'arrête, le verrou d'écran est rendu et la séance est notée dès ce moment si elle a duré 60 s ; au retour, la respiration reprend là où elle en était, et c'est la même séance. Elle n'est menée au bout que si toute sa durée s'est écoulée page visible.
- **Dans une carte**, la respiration a la forme du rendu 2b de Moment difficile (tâches 8 et 9) : dans Moment difficile et dans Bien-être, « Cohérence cardiaque » seul, la durée et le rythme sur leurs puces (« 5 minutes ▾ », « 5 s · 5 s ▾ »), réglés au même endroit que Réglages › Moment difficile. Dans « Pour récupérer, je… », plus étroite, la durée passe sous « Cohérence cardiaque », sans « · ».
- **Mes jours** : la rangée « Bien-être » n'apparaît que sur une période qui a une séance (toutes origines) ; un repère par jour, par semaine ou par mois, toujours le même, sans nombre. Ni l'Export PSY ni la Vue soignants n'en parlent.
- **« Autour du Bien-être »** est le dernier graphique de l'onglet Énergie de Comprendre (seules les séances lancées depuis Bien-être), au seuil des autres vues d'émotions. Précisé en v10 : une séance lancée depuis « Pour ce moment : » garde l'origine `bien-etre` et compte aussi ; la règle et la phrase de VoiceOver le disent (voir l'entrée v10.0.0, « Relecture finale »).

### Relecture finale (22/10)

- **Respiration arrêtée** : un tic de la minuterie de 200 ms tombé entre le rendu d'« Arrêter » et le nettoyage de l'effet (Preact le fait après l'affichage) relançait le cercle. Le toucher était perdu, la séance n'était pas notée et le verrou d'écran restait pris. Le défaut existait en v6 ; il touchait les trois respirations (Moment difficile, Bien-être, « Pour récupérer, je… »). La minuterie ne fait plus rien une fois la respiration arrêtée. Un test appelle ce tic à la main, dans cette fenêtre.
- **Comprendre › « Selon le mois », mesure Émotions** : seuls les mois qui ont un relevé à émotion ont une ligne, comme dans « Voir en tableau ». Les mois d'avant la v7, qui n'ont que des notes, ne s'alignent plus vides au-dessus du premier mois à émotions. Les jours de la semaine gardent leurs sept lignes.
- **Analyse › Tous les chiffres** : les tuiles n'ont plus de cadre, comme celles de Ma semaine en 2b (fond `--surface` sur le fond de l'écran).
- **Les plus fréquents › Émotion du moment** : au-delà de trois mots à égalité, les trois premiers, séparés par des virgules, puis « … » (« à égalité : Irrité, Calme, Vide… · 2 relevés sur 40 »). La règle de classement ne change pas ; les autres listes disent toujours tous leurs ex aequo.
- **Questions d'un rendez-vous et Mes notes** (en consultation) : à l'affichage seulement, elles passent par `pourAffichage`. Une question écrite « décalé : est-ce gênant ? » ne coupe plus sa ligne juste avant « : ». Le texte enregistré, la sauvegarde et les exports ne changent pas.

### Le format de l'Export PSY change (à signaler)

Si l'assistant PSY de l'utilisateur attend « humeur 5 » par jour ou « humeur moyenne », ses consignes sont à mettre à jour :
- la ligne d'un jour dit « émotions : irrité, calme » (en minuscules, chacune une fois, dans l'ordre des heures ; une famille seule s'écrit « colère ») ;
- chaque relevé de la ligne « humeur du moment » porte son émotion (« 09:10 irrité (énergie basse) ») ;
- un jour qui a d'anciennes notes garde « humeur 6 », et ses relevés chiffrés restent tels quels ;
- dans COMPTEURS, « émotions : colère 2 · sérénité 2 », dans l'ordre de la roue, sans famille à zéro ; « humeur moyenne » ne reste que pour une semaine qui a des notes ;
- la section « Repères de l'app » est retirée.

### En attente de l'utilisateur

- **Pire cas du soir à 8 rubriques** (Humeur du soir et Explosions réaffichées, Contact et Sport séparés). La v4 l'exigeait sans défilement à 390 et 375 × 797. En cartes 2b, même resserrées, les 8 rubriques dépassent d'environ 270 px : aucune mise en page en cartes ne les fait tenir avec des cibles de 44. Deux voies : accepter que ce cas défile (c'est l'état actuel, le test le vérifie), ou une mise en page sans cartes au-delà de 6 rubriques. Les 6 rubriques par défaut tiennent, elles.
- **Aujourd'hui, écarts au lot 2b** pour garder P2 (Après coup sans défiler) et P3 (« J'ai fini » sans défiler) à 390 × 844, et le soir sans défilement à 390 × 797 après minuit ou avec le bandeau « Nouvelle version prête » : les choix des cartes font 44 de haut au lieu de 48, les cartes ont 8 de marge haute et basse, 4 entre la tête et les choix, et 6 entre deux blocs (4 avec le bandeau). À revoir sur l'iPhone.
- **La roue et les exercices** : l'utilisateur relit les mots de la roue (l'image était peu nette) et les textes des exercices (plus bas) avant la publication.
- **CLAUDE.md, vocabulaire de la roue** (plan v7, tâche 9) : la ligne suivante n'entre dans CLAUDE.md, sous « Règles qui priment sur tout », qu'avec l'accord de l'utilisateur : « **Le vocabulaire de la roue des émotions ne se lisse jamais non plus.** Il est dans `public/js/domain/roue.js`, figé une fois publié : un ajout se fait à la fin, jamais de renommage. »
- **« Effacer définitivement » en rouge** : le dernier pas de « Tout effacer » garde son bouton rouge (`--danger`, AA en clair et en sombre), seul rouge de l'app hors de la roue. Le README du lot 2b dit « Il n'y a pas de rouge ». À confirmer, ou à passer en encre neutre comme les autres actions. En v12, il reste rouge, comme sur iOS pour ce qui détruit (spec v12 §5.2), toujours à confirmer (voir l'entrée v12.0.0).
- **La rubrique du soir « Humeur »** (grille de 1 à 10, masquée par défaut depuis la v6) reste dans Réglages › Le soir avec son interrupteur, à côté de l'« Émotion du moment ». Réaffichée, elle remet une note de 1 à 10 dans la saisie du soir. Cette note nourrit ensuite « Humeur (notes) » dans Mes jours et la Vue soignants, et « humeur du soir 6 » dans l'Export PSY, pour chaque soir à venir. La spec dit que « la note de 1 à 10 disparaît » (§2) et que l'humeur du soir « reste masquée » (§4.3), sans trancher. Deux voies : retirer « Humeur » des champs réaffichables quand la base n'a aucune humeur du soir ; ou la renommer « Humeur du soir (note de 1 à 10) » et la garder comme reliquat voulu. Rien n'est changé en attendant.

### À essayer sur l'iPhone

- Les couleurs franches sur fond noir, le soir, et celles de la roue en clair et en sombre.
- La grappe de bulles sous le pouce, et le glissement d'un jour à l'autre à côté du défilement.
- La lecture à voix haute (voix française du système), le verrou d'écran pendant un exercice et une respiration, la pause écran verrouillé.
- Le grand texte d'iOS sur les nouveaux écrans (Émotion du moment, Bien-être, exercice).

### Exercices à relire (titres et étapes)

Rédigés pour Carnet selon la spec §6.2 : phrases courtes, tutoiement, ton neutre, aucune promesse d'effet ni conseil de santé. La durée de chaque étape sert quand la voix est allumée : l'étape passe seule à la suivante. Un texte se corrige dans `public/js/domain/exercices.js` ; les identifiants ne changent pas.

#### Respiration abdominale (3 min, `respiration-abdominale`)

Respirer avec le ventre, une main posée dessus.

1. Installe-toi assis ou allongé. Ferme les yeux si tu veux. *(15 s)*
2. Pose une main sur ton ventre, l'autre sur ta poitrine. *(15 s)*
3. Inspire par le nez. Laisse le ventre se gonfler sous ta main. *(20 s)*
4. Expire lentement par la bouche. Le ventre redescend. *(20 s)*
5. Garde ce rythme, sans forcer. La main sur la poitrine bouge peu. *(40 s)*
6. Inspire, le ventre se gonfle. Expire, il redescend. *(40 s)*
7. Laisse la respiration revenir à son rythme habituel. *(20 s)*
8. Quand tu veux, ouvre les yeux et bouge doucement. *(10 s)*

#### Respiration carrée (3 min, `respiration-carree`)

Inspirer, retenir, expirer, retenir : quatre temps chacun.

1. Installe-toi, le dos droit sans être raide. Les épaules restent basses. *(15 s)*
2. Vide doucement l'air de tes poumons. *(10 s)*
3. Inspire par le nez en comptant jusqu'à quatre. *(9 s)*
4. Retiens l'air en comptant jusqu'à quatre. *(9 s)*
5. Expire par la bouche en comptant jusqu'à quatre. *(9 s)*
6. Garde les poumons vides en comptant jusqu'à quatre. *(9 s)*
7. Recommence ces quatre temps, à ton rythme. Si retenir te gêne, compte jusqu'à deux. *(48 s)*
8. Inspire, quatre. Retiens, quatre. Expire, quatre. Retiens, quatre. *(48 s)*
9. Laisse ta respiration redevenir libre. *(15 s)*

Les étapes 3 à 6 durent 9 s : voix allumée, la consigne se dit en 2 à 2,5 s, puis il faut environ 4 s pour compter jusqu'à quatre avant que l'étape suivante soit lue.

#### Relaxation dynamique des épaules (5 min, `epaules`)

Hausser puis relâcher les épaules, avec la respiration.

1. Mets-toi debout ou assis, les pieds à plat, les bras le long du corps. *(20 s)*
2. Inspire et monte les deux épaules vers les oreilles. *(10 s)*
3. Garde-les en haut quelques secondes, en retenant l'air. *(10 s)*
4. Expire par la bouche et laisse-les retomber d'un coup. *(10 s)*
5. Observe les sensations dans tes épaules et tes bras. *(20 s)*
6. Recommence : inspire, monte les épaules, retiens. *(15 s)*
7. Expire et relâche. Laisse retomber. *(15 s)*
8. Observe de nouveau ce que tu sens. *(20 s)*
9. Une dernière fois : inspire, monte les épaules, retiens. *(15 s)*
10. Expire et relâche tout. *(15 s)*
11. Fais rouler les épaules vers l'arrière, lentement. *(30 s)*
12. Puis vers l'avant, lentement. *(30 s)*
13. Laisse les bras pendre. Remarque ce qui a changé, ou ce qui est pareil. *(40 s)*
14. Respire normalement quelques instants. *(30 s)*
15. Quand tu veux, reprends ce que tu faisais. *(20 s)*

#### Tension et détente (8 min, `tension-detente`)

Serrer un groupe de muscles, puis le relâcher, des pieds au visage.

1. Installe-toi assis ou allongé. Ferme les yeux si tu veux. *(20 s)*
2. Respire lentement quelques instants. *(20 s)*
3. Serre les orteils et contracte les pieds, sans forcer. Garde la tension. *(15 s)*
4. Relâche d'un coup. Observe la différence. *(30 s)*
5. Contracte les mollets en tirant les pointes de pied vers toi. *(15 s)*
6. Relâche. Observe les sensations dans les jambes. *(30 s)*
7. Serre les cuisses et les fesses. *(15 s)*
8. Relâche. Laisse les jambes posées. *(30 s)*
9. Rentre le ventre et contracte-le. *(15 s)*
10. Relâche. Laisse la respiration revenir dans le ventre. *(30 s)*
11. Serre les poings et contracte les bras. *(15 s)*
12. Relâche. Ouvre les mains. *(30 s)*
13. Monte les épaules vers les oreilles et serre. *(15 s)*
14. Relâche. Laisse les épaules redescendre. *(30 s)*
15. Serre la mâchoire, plisse les yeux et le front. *(15 s)*
16. Relâche le visage. Desserre les dents. *(30 s)*
17. Parcours ton corps des pieds à la tête. Remarque ce que tu sens. *(60 s)*
18. Respire tranquillement. *(35 s)*
19. Bouge les doigts, les pieds, puis ouvre les yeux quand tu veux. *(30 s)*

#### Scan corporel (10 min, `scan-corporel`)

Passer d'une partie du corps à l'autre, sans rien changer.

1. Installe-toi allongé ou assis. Ferme les yeux si tu veux. *(30 s)*
2. Remarque les points d'appui de ton corps : le sol, le siège ou le lit. *(40 s)*
3. Va vers tes pieds : les orteils, la plante, les talons. Remarque ce qui est là, ou rien de particulier. *(50 s)*
4. Monte vers les chevilles, les mollets, les genoux. *(45 s)*
5. Les cuisses, puis le bassin. *(45 s)*
6. Le ventre, qui bouge avec la respiration. *(45 s)*
7. Si ton esprit part ailleurs, reviens au corps, sans te juger. *(40 s)*
8. La poitrine, et le dos contre son appui. *(45 s)*
9. Les mains, les bras, jusqu'aux épaules. *(50 s)*
10. Le cou et la nuque. *(40 s)*
11. Le visage : la mâchoire, les joues, les yeux, le front. *(50 s)*
12. Le haut de la tête. *(30 s)*
13. Le corps entier, d'un seul coup, tel qu'il est maintenant. *(60 s)*
14. Bouge doucement les doigts et les pieds. Ouvre les yeux quand tu veux. *(30 s)*

#### Lieu ressource (8 min, `lieu-ressource`)

Imaginer un lieu, réel ou inventé, et le parcourir par les sens.

1. Installe-toi confortablement. Ferme les yeux si tu veux. *(20 s)*
2. Respire lentement, quelques fois. *(30 s)*
3. Choisis un lieu, réel ou imaginé, où tu aimes être. S'il n'en vient aucun, invente-le. *(40 s)*
4. Regarde autour de toi : les formes, les couleurs, la lumière. *(60 s)*
5. Écoute les sons de ce lieu, proches ou lointains. *(60 s)*
6. Remarque les odeurs, la température de l'air. *(50 s)*
7. Sens ce que tu touches : le sol sous tes pieds, une matière, un objet. *(60 s)*
8. Reste là un moment, sans rien faire de particulier. *(60 s)*
9. Ce lieu reste là : tu peux y revenir en pensée. *(30 s)*
10. Reviens doucement dans la pièce. Remarque les appuis de ton corps. *(40 s)*
11. Bouge les doigts, puis ouvre les yeux quand tu veux. *(30 s)*

#### Ancrage 5-4-3-2-1 (3 min, `ancrage-54321`)

Nommer ce que tu perçois autour de toi, un sens après l'autre.

1. Garde les yeux ouverts. Regarde autour de toi. *(10 s)*
2. Nomme cinq choses que tu vois. *(35 s)*
3. Nomme quatre choses que tu peux toucher. Touche-les si tu veux. *(35 s)*
4. Nomme trois sons que tu entends. *(30 s)*
5. Nomme deux odeurs. S'il n'y en a pas, deux odeurs que tu aimes. *(25 s)*
6. Nomme un goût, dans ta bouche en ce moment. *(20 s)*
7. Respire une fois, lentement. *(15 s)*
8. Reprends ce que tu faisais quand tu veux. *(10 s)*

#### Pause d'une minute (1 min, `pause-une-minute`)

Un arrêt bref, là où tu es.

1. Arrête ce que tu fais. Pose ce que tu as dans les mains. *(10 s)*
2. Sens tes pieds sur le sol. *(10 s)*
3. Inspire lentement par le nez. *(10 s)*
4. Expire plus longuement, par la bouche. *(10 s)*
5. Encore une fois : inspire, puis expire. *(15 s)*
6. Reprends quand tu veux. *(5 s)*

## 2026-10-26 : v8.0.0, émotion en carte, Bien-être en lecteur, programme

Source : les retours d'usage de l'utilisateur sur la v7 et ses réponses du 23 au 25/10, et les recherches du 24/10 (annexes `hwf-placement.md`, `programme-sophro.md` et `propositions.md`). Spec : `docs/superpowers/specs/2026-10-24-carnet-v8-design.md`, qui fait foi, avec son §7 bis (le sommeil, décision du 25/10) et son §12 (précisions après relecture). Plan : `docs/superpowers/plans/2026-10-25-carnet-v8.md`, en 9 tâches, une par commit, chacune relue puis corrigée. Version 8.0.0, publiée en une fois.

La base passe à `DB_VERSION` 6 (liste `sujetRdv`, `MIGRATIONS[6]`, copie avant migration) et la sauvegarde au `FORMAT_VERSION` 6 (`docs/format-sauvegarde.md`). Les sauvegardes des formats 1 à 5 restent importables, et rien n'y est transformé : une nuit ancienne garde son coucher, son lever et ses réveils, et une séance de la v7 n'est pas « Faite ».

### Décisions de l'utilisateur (spec §2, du 23 au 25/10)

- **Émotion du moment** : la carte de How We Feel. D'abord une tuile (l'énergie, sous « plutôt désagréable » ou « plutôt agréable »), puis un mot sur une carte de bulles, les mots agréables à droite. L'énergie est celle de la tuile, jamais devinée d'après le mot. La place des mots suit How We Feel, et l'utilisateur ne la relit pas.
- **Définitions** : une par mot, écrite par Carnet et corrigeable par l'utilisateur. Un appui long sur une bulle montre la définition sans choisir le mot.
- **Fermeture** : l'écran se ferme seul une fois rempli, et « Ce que je faisais » est replié à chaque ouverture.
- **Lecteur de Bien-être**, à la Petit BamBou :
  - un anneau qui montre le temps de tout l'exercice ;
  - des étapes qui avancent seules ;
  - un souffle continu pour respirer ;
  - à la fin, le lecteur se ferme seul et le message « Noter mon émotion » reste 6 s.
- **Son** : « Repères + souffle » au départ. En mode silencieux, il se tait par défaut, et un réglage permet de le forcer.
- **Programme** : 8 étapes et 17 séances. Une séance menée au bout porte une coche et « Faite le 12/10 ». Il n'y a pas de marquage à la main, et les étapes ne montrent que leur titre. L'onglet Bien-être ne garde que le Programme et la cohérence cardiaque ; Moment difficile garde sa cohérence cardiaque.
- **Sommeil** (25/10) : le nombre d'heures et la qualité. Coucher, lever et réveils ne se saisissent plus le soir, et Q16 (le temps d'endormissement) est abandonné.
- **Pistes retenues** :
  - Q5 : le détail du sport et du contact dans leur carte ;
  - Q15 : Mes nuits, aussi sur l'A4 des soignants ;
  - Q17 : l'énergie haute et l'hyperfocus avant la fatigue ;
  - Q18 : les émotions selon ce que je faisais ;
  - Q20 : l'Après coup quand la honte reste ;
  - Q22 : les sujets d'un rendez-vous.
- **Textes** : les 79 définitions et les séances nouvelles sont relues après la publication, dans l'app (voir « Textes à relire », plus bas).
- **Hors champ** : le petit modèle d'IA local. L'assistant IA reste prévu pour la V3.

### Règles levées à sa demande, et seulement là

- **Écran Émotion** : la carte range les mots en « plutôt agréable » et « plutôt désagréable ».
  - La position n'est ni enregistrée ni calculée, et l'Analyse ne parle jamais de côté ni de proportion.
  - « positif », « négatif », « bon » et « mauvais » n'apparaissent jamais, et il n'y a aucun score d'agréabilité.
- **Programme** : le suivi « Faite le 12/10 » existe, mais sans aucun compteur.
  - Il n'y a ni total, ni pourcentage, ni barre, ni anneau de progression.
  - Il n'y a ni série, ni date de départ, ni « semaine 3 », ni « en retard ».
  - Une séance pas faite n'affiche rien.

### Appels du concepteur, à vérifier (spec §10 et §12)

- Les mots qui ont un équivalent clair dans How We Feel en prennent le quadrant. Les autres gardent le tableau §9 de l'annexe. La correspondance retenue est plus bas (tâche 2). Le Mood Meter RULER n'a donné aucune carte lisible en texte.
- Les définitions se corrigent dans Réglages › Émotions.
- Le son du lecteur vaut « Repères + souffle » au départ, et seulement pour le lecteur de Bien-être (Programme et cohérence cardiaque de l'onglet). Moment difficile et « Respirer » gardent leur réglage : éteint au départ, avec les deux notes de la v7. Rien ne joue seul en pleine crise.
- Le lecteur se ferme 6 s après la fin.
- La séance qui vient suit la dernière faite. Après la dernière, on revient à la première. Levé en v10 : la séance qui vient est retirée (voir l'entrée v10.0.0, « Bien-être par besoin »).
- Une séance arrêtée en route compte pour Mes jours, mais pas dans le Programme. Seule une séance lancée depuis le Programme et menée au bout y porte une date.
- Respiration abdominale ouvre le Programme à la place de « Premiers pas », qui n'est pas écrite : il y a donc 8 séances nouvelles, et non 9.
- Q5 ne vaut plus que pour Sport et Contact. « Nuit en détail » est masqué, et se réaffiche dans Réglages › Le soir.
- Sur l'A4, Mes nuits passe de 4 à 2 semaines si la page ne tient pas, puis disparaît dans le cas extrême (tâche 6).
- Les chantiers de fiabilité du §8 sont inclus (tâche 8).

### Données (tâche 1)

- **`journal.heuresSommeil`** : un entier de 4 (« 4 h ou moins ») à 10 (« 10 h ou plus »). Il porte sur la nuit qui précède le jour, comme la qualité.
- **`seances.fin`** (menée au bout) et **`seances.programme`** (l'identifiant de la séance du Programme) : l'app les pose, l'utilisateur ne les saisit pas.
- **La liste `sujetRdv`** se règle dans Réglages › Listes, en tête de Soins, sous « Sujets d'un rendez-vous ».
- **La méta `definitionsRoue`** est sauvegardée et importée comme les autres clés de l'utilisateur.
- **Un témoin au format 5**, écrit par la v7.0.0, rejoint ceux des formats 1 à 4.

### Émotion du moment en carte (tâche 2)

**Placement des mots** (spec §4 et §12.5), dans `domain/carte-roue.js` : une colonne de 1 (le plus désagréable) à 6 (le plus agréable) et un rang d'énergie de 1 à 6 par mot. Les rangs 5-6 font la bande Haute, 3-4 la Moyenne, 1-2 la Basse.
- **Sources consultées le 24/10, en lecture seule** :
  - la liste de How We Feel en quatre zones de 36 mots (un paquet de cartes « How We Feel » en ligne, tenu par un utilisateur : High Unpleasant, Low Unpleasant, High Pleasant, Low Pleasant). Elle atteste le **quadrant** d'un mot : son côté, et la moitié haute ou basse. Elle ne donne pas sa place dans le quadrant : lire l'ordre du paquet comme la grille 6 × 6 de la zone reste une hypothèse ;
  - le Mood Meter RULER (Yale) : aucune carte complète lisible en texte (les grilles officielles sont des images). Une page de présentation (vhtc.org) confirme les zones et les coins (Enraged en haut à gauche, At ease en haut du vert, Serene en bas à droite) : elle sert de recoupement, sans placer de mot.
- **Règle retenue** (spec §12.5 : « sans source vérifiable, c'est le tableau §9 ») :
  - la colonne et le rang de chaque mot sont ceux du tableau §9 de l'annexe `hwf-placement.md` (« annexe ») ;
  - un mot qui a un équivalent clair dans la liste de How We Feel garde le quadrant de cette liste. L'annexe le lui donne déjà pour 31 des 33 ;
  - si l'annexe le met dans l'autre moitié, il prend le rang de son quadrant le plus proche de l'annexe : **Dégoût** (« disgusted », moitié basse) passe du rang 4 au rang 3, **Perplexe** (« confused », moitié haute) du rang 3 au rang 4. Tous deux restent dans la bande Moyenne ;
  - la bande d'énergie, qui décide sous quelle tuile on trouve un mot, est donc celle de l'annexe pour les 79 mots.
- **Relecture de la tâche 2** : une première version prenait aussi le rang et la colonne de l'ordre du paquet. Elle changeait de bande 10 mots par rapport à cette règle (Jaloux, Irrité, Fautif, Vulnérable, Espiègle, Optimiste, Curieux, Perplexe, Exclus, Calme). Écartée : la hauteur dans le quadrant n'est attestée par aucune source vérifiable, et l'utilisateur ne relit pas ces places (spec §2).
- **Les 33 mots qui ont un équivalent clair** :

| Mot | Famille | How We Feel | Quadrant de la liste | Carte (colonne, rang) | Bande |
|---|---|---|---|---|---|
| Embarrassé | Colère | embarrassed | haut gauche | 2, 4 | Moyenne |
| Insécurisé | Colère | insecure | bas gauche | 2, 3 | Moyenne |
| Jaloux | Colère | jealous | haut gauche | 2, 4 | Moyenne |
| Furieux | Colère | furious | haut gauche | 1, 6 | Haute |
| Enragé | Colère | enraged | haut gauche | 1, 6 | Haute |
| Irrité | Colère | irritated | haut gauche | 2, 4 | Moyenne |
| Répugnant | Dégoût | repulsed | haut gauche | 1, 4 | Moyenne |
| Dégoût | Dégoût | disgusted | bas gauche | 1, 3 (annexe : 1, 4) | Moyenne |
| Fautif | Tristesse | guilty | bas gauche | 2, 3 | Moyenne |
| Honteux | Tristesse | ashamed | bas gauche | 1, 3 | Moyenne |
| Impuissant | Tristesse | helpless | bas gauche | 1, 2 | Basse |
| Vulnérable | Tristesse | vulnerable | bas gauche | 2, 3 | Moyenne |
| Inspiré | Joie | inspired | haut droite | 5, 5 | Haute |
| Espiègle | Joie | playful | haut droite | 5, 5 | Haute |
| Optimiste | Joie | optimistic | haut droite | 5, 4 | Moyenne |
| Accompli | Joie | accomplished | haut droite | 6, 4 | Moyenne |
| Respecté | Joie | respected | bas droite | 5, 3 | Moyenne |
| Curieux | Joie | curious | haut droite | 4, 4 | Moyenne |
| Extasié | Joie | ecstatic | haut droite | 6, 6 | Haute |
| Confiant | Joie | confident | haut droite | 5, 4 | Moyenne |
| Énergique | Surprise | energized | haut droite | 5, 6 | Haute |
| Avide | Surprise | eager | haut droite | 4, 5 | Haute |
| Effrayé | Surprise | frightened | haut gauche | 2, 5 | Haute |
| Perplexe | Surprise | confused | haut gauche | 3, 4 (annexe : 3, 3) | Moyenne |
| Choqué | Surprise | shocked | haut gauche | 2, 5 | Haute |
| Terrifié | Peur | terrified | haut gauche | 1, 6 | Haute |
| Préoccupé | Peur | worried | haut gauche | 3, 4 | Moyenne |
| Exclus | Peur | excluded | bas gauche | 1, 3 | Moyenne |
| Calme | Sérénité | calm | bas droite | 5, 2 | Basse |
| Détendu | Sérénité | relaxed | bas droite | 5, 2 | Basse |
| Tranquille | Sérénité | tranquil | bas droite | 5, 1 | Basse |
| Serein | Sérénité | serene | bas droite | 6, 2 | Basse |
| En sécurité | Sérénité | safe | bas droite | 5, 2 | Basse |

- **Les 46 autres n'ont pas d'équivalent clair** et gardent l'annexe telle quelle : Dévasté, Amer, Défiant, Provocateur, Hostile, Mécontent, Retiré, Suspect, Sceptique, Sarcastique, Jugé, Aversion, Révolté, Détestable, Hésitant, Ignoré, Replié, Minable, Vide, Abandonné, Isolé, Amorphe, Indifférent, Ouvert, Sensible, Aimant, Provocant, Courageux, Important, Amusé, Libéré, Abasourdi, Désillusionné, Consterné, Craintif, Accablé (« overwhelmed » ou « écrasé », le plus ambigu), Incapable, Inférieur, Sans valeur, Inadéquat, Insignifiant, Non respecté, Ridiculisé, Apaisé, Reposé, Posé.
- **Les zones** comptent 9 et 8 mots (Haute), 27 et 12 (Moyenne), 17 et 6 (Basse), à gauche puis à droite : les comptes du §9.1 de l'annexe.

**Choix faits pendant la construction**
- **La carte** : six zones, celles des six tuiles (trois bandes, deux côtés), chacune large comme le panneau ; une tuile ouvre la carte sur sa zone entière. Dans une zone, les mots vont du plus haut au plus bas et du bord vers le centre, ceux d'une même famille côte à côte. Bulles rondes à la couleur de leur famille (`-tint-2` et `-text`, AA), d'un diamètre qui suit leur plus long mot (« Non respecté » sur deux lignes), 4 par ligne environ. Une petite légende (« Haute · plutôt désagréable ») en tête de chaque zone, en texte secondaire. « Toute la carte », un lien discret en texte secondaire au-dessus des tuiles, ouvre la carte au milieu : la bande Moyenne, de part et d'autre du centre.
- **Les tuiles** : le nom de l'énergie vient de la liste Énergie (il se renomme dans Réglages › Listes) ; deux ou trois mots d'exemple de la zone, de familles différentes quand elle en a, et **vus dès l'ouverture de la carte** : les zones Moyenne et Basse, plus hautes que le cadre, s'ouvrent sur leur haut, leurs exemples sont donc pris parmi leurs premiers mots (Préoccupé et Jugé ; Vide et Dévasté), vérifié à 390 × 844. Retoucher la tuile choisie efface l'énergie, comme tout choix ; l'autre tuile de la même énergie ne change que le côté, rien n'est écrit.
- **La fermeture** : 1,5 s après un mot. Un autre mot, un appui long, un doigt posé ou un glissement sur la carte relance le délai ; « ‹ Énergie » l'annule. Ouvrir « Maintenant ▾ » le suspend (l'écran ne se ferme pas sous la liste des heures) ; une heure choisie, ou la liste refermée, le relance. Supprimer un relevé du jour l'annule : l'écran reste, et « Relevé supprimé · Annuler » n'est pas remplacé par « Émotion du moment notée » ; un nouveau mot le réarme. Une tuile touchée quand un mot est déjà choisi rouvre la carte, et l'écran se ferme 1,5 s plus tard. « Fermer » dit « Émotion du moment notée » (avec « Annuler ») dès qu'un relevé existe, l'énergie seule comprise.
- **« Ce que je faisais » ouvert une fois pendant la saisie** suffit : l'écran ne se ferme plus seul, même replié ensuite. Ce repli et « C'était vers… » sont repliés à chaque ouverture ; les anciennes clés de l'iPhone (`carnet:moment:faisais`, `carnet:moment:vers`) ne sont plus lues.
- **Appui long** : 0,5 s ; la bulle montrée est cerclée à la couleur de sa famille, la définition s'affiche, rien n'est choisi. Seul le clic de pointeur qui suit l'appui est ignoré : un appui long levé hors de la bulle n'avale ni le clic suivant ni une activation au clavier. La garde de 350 ms vaut pour toute la vue (tuiles, carte, « ‹ Énergie », « Toute la carte »).
- **VoiceOver** : chaque zone est un groupe nommé par sa légende (« Basse · plutôt agréable »). Ouverte depuis une tuile, la carte met le focus sur la zone touchée, et ses mots viennent juste après ; depuis « Toute la carte », sur le titre « Émotion ».
- **La définition** s'affiche sous la carte : « Irrité : agacé par… », le mot à la couleur de sa famille. Les 79 textes sont dans `domain/definitions-roue.js` (figés) ; leur liste est plus bas, dans « Textes à relire ».
- **Réglages › Émotions** : dans « Ma saisie », après Listes, carré neutre comme ses voisins. Une carte par famille ; un toucher ouvre le champ du mot (le champ de texte de l'app, avec `aLaSortie` : il n'enregistre qu'à la sortie du champ, ou si l'app passe en arrière-plan, et la frappe reste dans le brouillon local ; vider le champ pour le réécrire ne retire donc pas la correction, et « Revenir au texte de Carnet » ne disparaît pas sous le doigt). Un champ vidé, ou remis au texte de Carnet, retire la correction. « Revenir au texte de Carnet » suit chaque mot corrigé.
- **La roue en familles de la v7** (`ui/composants/bulles.js`) est retirée avec ses styles.

### Lecteur de Bien-être (tâche 3)

**Choix faits pendant la construction**
- **Un seul lecteur** (`ui/composants/lecteur.js`) pour les séances du Programme et la cohérence cardiaque de l'onglet, plein écran, sans onglets. Avant : la durée et la posture, la description, un gros bouton lecture dans l'anneau, et les réglages du son dans une liste groupée dessous. Pendant : la consigne en grand en haut, l'anneau du temps de tout l'exercice et le bouton pause au milieu, « il reste 6:40 » dessous, puis Précédent, Suivant et « Terminer » en lien discret, près du pouce. Aucun repère « 3 sur 8 ».
- **Les sons sont fabriqués dans l'app** (`ui/composants/sons.js`, Web Audio), sans fichier ni réseau, et calés sur l'horloge audio : un bol de début d'environ 4 s, un bol d'étape plus court et plus doux, joué avant la voix, trois bols de fin à 1,2 s d'écart. Le souffle est un bruit rose filtré qui monte à l'inspiration et redescend à l'expiration ; il se tait pendant « Retiens ». Le son ne naît que dans un toucher (« Commencer », « Reprendre », le bouton lecture d'une carte).
- **Les réglages du lecteur** sont gardés sur l'iPhone (comme la voix en v7) : « Son : Aucun · Repères · Repères + souffle », « Jouer même en mode silencieux » (éteint : le son se tait en silencieux et se mêle à la musique ; allumé : il joue, et la musique se met en pause) et la lecture à voix haute, qui n'apparaît qu'avec une voix française. Ils ne valent que pour ce lecteur.
- **Pause, écran verrouillé, autre app ou sortie** coupent la voix et les sons et rendent le verrou d'écran ; « Reprendre » repart de l'étape, le souffle d'un début de cycle. Une seule séance par lecture.
- **La carte de la cohérence cardiaque** de Bien-être garde ses puces de durée et de rythme, réglées au même endroit que Moment difficile, et un bouton lecture qui la lance d'un toucher (`#/bien-etre/coherence`). Levé en v10 : la carte quitte l'accueil, et la durée et le rythme se règlent sur l'écran « avant » de la cohérence (voir l'entrée v10.0.0, « Bien-être par besoin »).

**Relecture de la tâche 3**
- **Une étape rythmée dure un nombre entier de cycles.** Les deux étapes rythmées de la respiration carrée passent de 52 à 48 s, soit trois cycles de 16 s ; leurs textes ne changent pas, et l'exercice dure 2:52 au lieu de 3:00. À 52 s, la première finissait sur une inspiration et la seconde repartait d'une inspiration : 8 s d'« Inspire » d'affilée.
- **Deux étapes rythmées au même rythme gardent le même cycle** : après une pause au milieu de la première (la reprise repart d'une inspiration), la seconde continue le cycle au lieu de repartir, et le souffle reste calé sur l'horloge audio d'une étape à l'autre.
- **En pause, l'écran garde la mise en page de la lecture** : « Reprendre » est à la place exacte de « Pause », et un second toucher au même endroit reprend. Les réglages du lecteur viennent sous l'écran de lecture : on les atteint en défilant.
- **La fin n'affiche que « Fin de l'exercice. »**, sans anneau : menée au bout ou non, rien ne dit ce qui a été fait.
- **Les textes de la cohérence cardiaque suivent les mots affichés**, pas le disque, qui ne bouge pas avec « Réduire les animations » : « Respire au rythme des mots, sans forcer. » et « Inspirer sur « Inspire », expirer sur « Expire ». ».

### Programme (tâche 4)

**Les étapes** (`domain/programme.js`, identifiants figés), dans l'ordre de l'annexe `programme-sophro.md` (§3), avec la spec §12.4 : Respiration abdominale ouvre le Programme à la place de « Premiers pas », qui n'est pas écrite. 8 étapes, 17 séances. L'écran ne montre que le titre des étapes, sans numéro.

| Étape (`id`) | Séances |
|---|---|
| Respirer (`respirer`) | Respiration abdominale · Pause d'une minute |
| Autour de toi (`autour-de-toi`) | Les sons · Ancrage 5-4-3-2-1 |
| Les cinq zones (`cinq-zones`) | Les cinq zones · Respiration carrée |
| Tendre et relâcher (`tendre-relacher`) | Relaxation dynamique des épaules · Mouvements lents |
| Zone par zone (`zone-par-zone`) | Tension et détente · Faire le point avec mon corps |
| Marcher, respirer en rythme (`marcher-rythme`) | Marche lente · Cohérence cardiaque (5 min) |
| Un lieu, un souvenir (`lieu-souvenir`) | Lieu ressource · Un bon moment passé · Un moment à venir |
| Le corps entier, ce qui compte (`corps-entier`) | Scan corporel · Ce qui compte pour moi |

**La présentation**, écrite une fois en tête de l'écran Programme : « Inspiré de la sophrologie et de la pleine conscience, de la respiration au corps entier. » et « Une façon de faire : une étape par semaine, une ou deux séances, si tu veux. Tu peux aller plus vite, plus lentement, sauter une étape ou revenir en arrière. » Ce rythme n'est jamais mesuré ni comparé.

**Choix faits pendant la construction**
- **8 séances nouvelles, et non 9** : la spec §6 en compte 9 avec « Premiers pas », que le §12.4 retire. Elles sont ajoutées à la fin de `domain/exercices.js`, avec les deux blocs « Arriver » (60 s) et « Revenir » (55 s), qui ouvrent et ferment Les sons, Les cinq zones, Un bon moment passé, Un moment à venir et Ce qui compte pour moi. Aucune n'a de rythme écrit : ni disque ni souffle.
- **Les exercices ne se lancent plus que depuis le Programme** (spec §2 et §3, « pas de séance hors du Programme, sauf la cohérence cardiaque ») : l'adresse `#/bien-etre/exercice/<id>` et son écran sont retirés, remplacés par `#/bien-etre/programme/<id>`. Une séance inconnue ramène au Programme. Levé en v10 : les exercices se lancent aussi hors du Programme, à l'adresse `#/exercice/<id>`, sans rien y dater (voir l'entrée v10.0.0, « Règles levées ou changées »).
- **« Faite le 12/10 »** : seule compte une séance lancée depuis le Programme et menée au bout (`programme` et `fin: true`, spec §12.2). La date est le jour de la séance (avant 4 h, la veille, comme partout), la plus récente ; l'année ne s'écrit que si ce n'est pas celle du jour (« Faite le 12/10/2025 »). Une coche à la couleur de Bien-être et le texte en secondaire, sous la durée. Une séance pas faite n'affiche rien.
- **`fin: true`** est posé sur toute séance menée au bout, d'où qu'elle vienne (Moment difficile, « Respirer », la carte de la cohérence) : le champ dit seulement « menée au bout ». Sans `programme`, elle ne date rien dans le Programme. Une séance notée en pause (après 60 s), puis reprise et menée au bout, reste une seule séance et prend `fin` à la fin.
- **La séance qui vient** : celle qui suit, dans l'ordre du Programme, la dernière séance faite (la plus récente, à l'heure près) ; au tout début, Respiration abdominale ; après Ce qui compte pour moi, de nouveau Respiration abdominale. Une séance sautée n'est jamais signalée. Levé en v10 : ce calcul est retiré (voir l'entrée v10.0.0, « Bien-être par besoin »).
- **La carte Programme de Bien-être** : un lien vers l'écran Programme (le carré à la feuille de Bien-être, « Programme › », la séance qui vient et « 5 min · assis ») et, à droite, le bouton lecture de 64, qui la lance d'un toucher ; le lecteur revient alors à Bien-être. Depuis l'écran Programme, un toucher sur une séance ouvre le lecteur, qui attend « Commencer », et revient au Programme : 1 toucher pour reprendre, 3 pour une séance au choix (la carte, la séance, lecture), comme dans l'annexe des propositions. Levé en v10 : la carte devient une entrée, sans lecture ; le Programme se prend en trois touchers (voir l'entrée v10.0.0, « Bien-être par besoin »).
- **La cohérence cardiaque du Programme** dure 5 min, au rythme réglé dans Réglages › Moment difficile. Celle de la carte de Bien-être, de Moment difficile et de « Respirer » ne compte pas.
- **Les textes de l'annexe, retouchés** pour les règles de l'app : « Garde l'attention sur… » devient « Continue de remarquer tes pieds. » et « remarque ta respiration » ; « Pense à… » devient « Cherche… » et « Imagine… » ; « Tu n'as pas besoin de les nommer » devient « Pas besoin de les nommer » ; « Tu vas passer par cinq zones » devient « Cinq zones du corps, l'une après l'autre ». « Tu peux t'arrêter à tout moment. » est ajouté à chaque séance nouvelle (à la fin du bloc « Arriver », sinon dans la première étape), comme le demande la spec §6 : la première étape de Faire le point avec mon corps passe de 10 à 15 s pour le dire.
- **Le son dans « Les sons »** (question 11 de l'annexe, non tranchée) : le bol d'étape, comme ailleurs ; « Son : Aucun » le coupe.

**Relecture de la tâche 4**
- **Une séance d'une seule étape n'est menée au bout qu'au bout de tout son temps.** La cohérence cardiaque est sur sa dernière étape dès le début : avec la règle de la moitié, « Terminer » à 2:31 sur 5:00 la disait menée au bout, et le Programme affichait « Faite le 15/10 ». Elle ne l'est plus qu'une fois ses 5 min écoulées, comme dans Moment difficile ; arrêtée en route après 60 s, elle reste une séance pour Mes jours, sans `fin`. Les séances de plusieurs étapes gardent la règle de la moitié (annexe `programme-sophro.md`, §6.8). La carte de la cohérence de Bien-être suit la même règle, comme en v7.
- **Le titre « Programme » de la carte de Bien-être est un titre de niveau 2**, comme celui de la carte de la cohérence, et reste dans le lien : le rotor « Titres » de VoiceOver passe par les deux cartes. L'apparence ne change pas. Levé en v10 : ces deux cartes ont quitté l'accueil, dont les titres de niveau 2 sont « Reprendre » et « Favoris » (voir l'entrée v10.0.0, « Bien-être par besoin »).

### Sommeil en heures, détails dans les cartes (tâche 5)

**Écart à la spec §7 bis : la Durée s'ouvre par « Durée › »** (prévu par la spec et le plan quand le soir ne tient plus). Mesuré dans WebKit à 390 × 797, la rangée Durée (4 + 44 px au moins) ne tient pas :
- avec le bandeau « Nouvelle version prête », la carte des points positifs n'a que 5,6 px de marge au-dessus de la bande du bas ;
- à 390 × 844, « J'ai fini pour ce soir » en a 6,6 avec le bandeau (P3), et la ligne Après coup 11,3 sans lui (P2).

Aucune carte ne se resserre davantage sans cibles de moins de 44. La carte Sommeil garde donc Mal · Moyen · Bien, et la Durée s'ouvre par le lien « Durée › » de sa tête, fermé au départ, à chaque ouverture de l'écran et à chaque changement de jour. Il ne s'ouvre jamais seul, même quand une durée est notée. La durée se note en 2 touchers au lieu d'un. Levé en v11 : la durée se note sur une roue toujours visible, et « Durée › » disparaît (voir l'entrée v11.0.0, « Règles levées ou changées »).

**Choix faits pendant la construction**
- **Le lien « Durée › »** dit la durée notée (« 6 h › », « 4 h ou moins › »). VoiceOver lit « Durée de la nuit : 6 h ». Ouverte, la rangée reste ouverte après un choix, pour qu'une erreur se corrige tout de suite (comme les rubriques du lot 2b). Elle se referme par le lien. Ouvert, le lien garde la largeur de la plus longue durée (« 4 h ou moins », par une copie invisible et muette) : en grand texte (21 px et plus), le titre passe sous le lien dès l'ouverture, et noter une durée ne le fait plus passer à la ligne (relecture : la carte grandissait de 26 à 34 px sous le doigt, et la rangée des durées descendait d'autant). Fermé, il n'a que sa largeur.
- **Les sept durées** sont sur deux rangées pleine largeur : 4 h ou moins à 7 h, puis 8 h à 10 h ou plus. Sept choix sur une rangée feraient 43 px de large. « ou moins » et « ou plus » passent en petit sous le nombre, en gris secondaire (--text-2), à la couleur du choix une fois choisi.
- **Un choix de durée ne change pas la mise en page**, à toutes les tailles de texte (relecture). Avec la coche devant les deux lignes, « 4 h ou moins » choisi passait sur trois lignes (« 4 h / ou / moins ») : la première rangée passait de 44 à 49,8 px et tout ce qui suit sautait au toucher. La correction proposée (coche plus serrée, « ou moins » sans retour à la ligne) faisait déborder le choix à 375 de large et en grand texte (19 à 25 px). La coche se met donc devant le nombre seul, qui passe en 600, et la précision garde toute la largeur du choix et sa graisse (400), choisi ou non : en 600, « ou moins » passait encore à la ligne au choix à 23 px. Elle passe à la ligne au besoin, choisie ou non, de la même façon.
- **En très grand texte**, quand la carte n'a plus 13,5 em (dès 26 px à 390 de large, 24 px à 375), les sept durées passent sur deux colonnes égales, comme Lieu (relecture : la grille de 12 gardait ses places de 3 et de 4, et les durées s'empilaient une par ligne, de deux largeurs).
- **« Détail › » et « Durée › »** sont en couleur action, 13/600, au bout de la première ligne du titre de la carte. Le titre passe dessous au besoin : « Contact / humain » et « Sport / mouvement » restent sur deux lignes, comme en v7. Le lien ne prend aucune hauteur. Sa cible fait 45 px de haut, mesurée par ce qu'on touche vraiment (elementFromPoint sur chaque point, au texte par défaut et de 21 à 28 px) : elle déborde sur les marges de la carte, 6 px plus haut que bas, et passe devant le titre. Relecture : centrée et derrière le titre, la boîte mesurait 44 mais « Bien » en prenait le bas (10 % de la cible de « Durée › ») et la 2e ligne de « Sport / mouvement », peinte après le lien flottant, 14 % de celle du Sport. Son bas reste au-dessus des choix de la carte, et son haut sous ceux de la carte du dessus : elle ne prend rien à aucun choix. Levé en v11 pour « Durée › », parti avec la roue ; « Détail › » reste (voir l'entrée v11.0.0, « Règles levées ou changées »).
- **Le détail du Sport et du Contact** est une carte de rubrique (« Sport en détail », « Contact en détail », à leur couleur) en pleine largeur sous la paire, ou sous la carte quand Contact et Sport ne se suivent pas. Les deux peuvent être ouverts ensemble, dans l'ordre de la paire. Leurs replis quittent la liste, qui garde « Ce qui a pesé · ce qui a rechargé », « Notes libres » et, pour une nuit déjà notée, « Nuit en détail ». Les résumés de ces deux replis (« Marche 30 à 60 min ») ne sont plus affichés sur le soir. Ils restent dans l'Historique, la page d'un jour et l'Export PSY.
- **« Nuit en détail » masqué par défaut** : il se réaffiche dans Réglages › Le soir (« Nuit en détail · coucher, lever, réveils », sous les champs). Comme l'Humeur du soir en v6, le masque s'ajoute aux champs masqués déjà réglés par la migration 6 de la base, la mise à niveau du format 5 et « Revenir » vers une copie d'avant la v8. Sans réglage, la valeur par défaut s'applique à la lecture. **La migration 6, figée à la tâche 1, est donc modifiée** (empreinte du verrou mise à jour) : elle n'a jamais été publiée (la v8 n'est pas en ligne, et le site n'a pas de déploiement de branche). Elle relit la méta avant de l'écrire, pour qu'une base de la v5 (version 3), migrée d'un coup, garde aussi l'Humeur masquée par la migration 4 (vérifié dans WebKit et dans les tests unitaires). Une nuit qui a un coucher, un lever ou des réveils garde son repli, masqué ou non, carte Sommeil masquée comprise.
- **La durée de la nuit se lit partout où se lit la qualité** : « nuit moyen · 6 h » dans le résumé du jour, les puces de l'Historique et le détail d'un jour de Mes jours ; « nuit Mal · 6 h » dans l'Export PSY.
- **`dureeNuit(entree)`** (`analyse/fenetres.js`) rend la durée en heures : celle notée le soir, sinon celle du coucher au lever d'une nuit ancienne (de 2 à 16 h, comme avant), sinon rien. La durée médiane (Analyse, Vue soignants) en vient. L'ancien calcul en minutes s'appelle `minutesCoucherLever` : `dureeNuit` s'en sert pour les nuits anciennes (« Tes nuits selon le jour » le gardait aussi, jusqu'à son retrait le 26/10).
- **Analyse › Tous les chiffres** : Réveils, Coucher et Lever n'ont leur tuile que pour une période qui en a. « Durée de nuit » reste, et le tableau des chiffres gagne sa ligne.
- **Vue soignants** : la ligne s'appelle « Durée de nuit (médiane) » tant qu'aucune colonne n'a de coucher ni de lever médians. Sinon elle reste « Coucher · lever · durée (médianes) », et une colonne sans coucher ni lever n'y donne que sa durée. La page garde le même nombre de lignes.

**Le format de l'Export PSY change (v8, à signaler)** : la nuit dit ses heures, « nuit Mal · 6 h » (« nuit 6 h » sans la qualité, « 4 h ou moins », « 10 h ou plus »). Les réveils (« nuit Mal (2 réveils) ») et « coucher 23:10 lever 06:40 » ne restent que pour les nuits anciennes qui en ont.

### Comprendre et A4 (tâche 6)

**Écart à la spec §7 : sur l'A4, « Nuit par nuit » peut disparaître.** La page essaie 4 semaines, puis 2 (spec), puis aucune : la règle des 273 mm passe avant. Dans le cas extrême des tests (8 médicaments, 6 longues questions, une longue prochaine étape, les émotions à 4 chiffres), la page fait déjà 266 mm sans la section, et son seul titre en prend 7. Le reste de la page ne change jamais d'un trait, avec ou sans la section. Avec des données ordinaires, les 4 semaines tiennent (270 mm au plus dans les tests).

**Choix faits pendant la construction**
- **Mes nuits** (Comprendre › Rythmes, entre « Autour d'un retour au bureau » et « Après une nuit » ; d'abord au-dessus de « Tes nuits selon le jour », retiré le 26/10) : une ligne par nuit notée (qualité ou durée), dans l'ordre des jours. Le jour à gauche (« lun 12/10 », le jour qui suit la nuit, comme partout), une barre de 0 à 12 h (plus loin si une nuit ancienne a duré davantage), le texte de la nuit à droite (« Mal · 6 h », « Bien », « 7 h 40 »). La barre prend la rampe du sommeil de Mes jours (README 2b : une teinte, trois pas) ; sans qualité, elle est creuse ; une nuit sans durée n'a que son texte. Toujours les 4 dernières semaines (`SEUILS.comprendre.nuitsSemaines`), quelle que soit la période choisie : le titre le dit à droite. Le graphique apparaît dès qu'une nuit de la fenêtre a sa durée.
- **Contraste de la rampe** : le pas clair (Mal) n'a que 1,5:1 sur la carte en clair (1,8:1 en sombre), sous le plancher de 2:1 du contrôle des rampes (skill dataviz). Les jetons 2b ne changent pas : dans Mes nuits, la barre « Mal » et sa case de légende ont un contour de 1 px au pas « Moyen » (`.g-mes-nuits`, 2,9:1 en clair, 3,8:1 en sombre), et leur longueur se lit. La barre creuse (qualité non notée) reste vide, avec son contour plus épais à la couleur de la rubrique : les deux ne se confondent pas. Chaque ligne écrit aussi sa qualité et sa durée, et « Voir en tableau » les reprend. Tous les textes ont au moins 4,5:1, le contour au moins 2:1 (test e2e, en clair et en sombre). Mes jours garde la rampe 2b telle quelle.
- **Nuit par nuit, sur l'A4** : entre l'évolution et « Ce qui revient le plus », en 4 colonnes lues de haut en bas, une nuit par ligne (jour, barre, texte), à la rampe imprimée de la frise. La légende, au bout du titre : « barre : heures dormies, de 0 à 12 h · date : le jour qui suit la nuit ». Rien sans durée sur la fenêtre.
- **Q17** : « Énergie haute notée » suit la règle de l'énergie basse (oui dès un relevé « haute », non avec des relevés d'énergie sans « haute », inconnue sans relevé). « Hyperfocus » (le symptôme, son id fait foi) est oui le jour d'une fiche Hyperfocus, non un jour qui a une saisie du soir ou une autre fiche de symptôme, inconnu sinon : comme les explosions, un jour de relevés seuls ne vaut jamais « non ». Les deux viennent après les facteurs de la v6, avant ce qui a pesé et rechargé.
- **Q18 · « Émotions selon ce que je faisais »** : dans Comprendre › Énergie, juste après l'énergie selon ce que je faisais. Une ligne par activité, dans l'ordre de sa liste, découpée par famille, en nombres de relevés (le graphique des autres vues d'émotions). Un relevé de deux activités compte pour chacune. Le seuil (5 relevés) compte les relevés qui ont une émotion et une activité, une fois chacun.

### Après coup et rendez-vous (tâche 7)

- **Q20** : « Une autre façon de voir » vient aussi quand Honte ou Regret est touché dans « Plus tard », quel que soit le type, juste après « Ce que ça a donné ».
- **Q22** : dans la fiche d'un rendez-vous, sous « Une question pour ce rendez-vous… », les sujets de la liste `sujetRdv`.
  - Un toucher pose « Parler de : sommeil », un second la retire.
  - Une question cochée « abordée » reste : le toucher le dit (« Question déjà abordée : elle reste »), et seul son ✕ la retire.
  - Une question se modifie sur place.

### Fiabilité (tâche 8)

**À trancher sur l'iPhone : le soir avec les zones sûres.** Les tests simulent celles de l'iPhone en 390 × 844 (spec §12.7) : 47 px en haut, 34 en bas, soit 763 px de hauteur utile. Mesuré dans WebKit, en clair comme en sombre, à 21 h comme à 01:30 :
- le soir tient : 28,3 px entre la carte des points positifs et la bande du bas ;
- « J'ai fini pour ce soir » passe 19,7 px sous la bande (P3), et la ligne Après coup 69,7 px (P2) ;
- avec le bandeau « Nouvelle version prête » (114 px, dont les 47 de la zone), le soir passe 28,4 px sous la bande (point de vigilance 3), et « J'ai fini » 74,4 px.

Les tests de la v7 restaient aux tailles d'avant (844 sans zones, 797), qui laissent 34 px de plus que l'iPhone : verts, ils ne protégeaient rien. Ils tournent maintenant avec les zones, et les quatre attentes qui ne tiennent pas sont marquées `test.fail()` (`v7-aujourdhui.spec.js` : P2, P3, « J'ai fini » avec le bandeau ; `v8-sommeil.spec.js` : vigilance 3 avec le bandeau). Une marque qui passe fait échouer la suite : on la retire quand la mise en page change.

Le Diagnostic donne les deux marges réelles, « Marge du soir » et « Marge de « J'ai fini » », prises sur le soir d'aujourd'hui seulement (un autre jour a « Revenir à aujourd'hui » en plus), détails fermés (relecture finale : voir plus bas).

Pistes à proposer, aucune appliquée :
- un bandeau d'une seule rangée de 44 px sur Aujourd'hui : environ 23 px de gagnés (67 sous la zone aujourd'hui), il resterait 5 px à trouver pour le soir avec le bandeau ;
- « Mémo vocal » et « J'ai fini » plus serrés, ou ailleurs : les cartes ne peuvent plus se resserrer sans cibles de moins de 44 ;
- ou garder le défilement pour ce qui suit la dernière carte (« J'ai fini », Après coup) : le soir lui-même tient.

**Étapes à venir d'un parcours** : un contour de 1,5 px en --text-2, sans fond (README 2b : « contour (2a) »), à 5,6:1 sur le fond en clair et 7,3:1 en sombre. En --line, elles restaient sous le 3:1 des éléments graphiques (1,45:1 en clair).

### Contrôle global (tâche 9)

- **Captures de tous les écrans**, à 390 × 844 avec les zones sûres de l'iPhone simulées, en clair et en sombre, au texte par défaut et à 23 px. Elles sont comparées au système 2b et gardées hors du dépôt.
- **Corrigé : les tuiles de l'écran Émotion.** Leur contenu part maintenant du haut. Centré, il décalait de 8 px les deux noms d'énergie d'une rangée quand les mots d'exemple d'une tuile tenaient sur deux lignes et ceux de l'autre sur une : en Haute, « Extasié Énergique / Amusé » face à « Furieux Terrifié Choqué ». Le test est dans `v8-emotion.spec.js`, au texte par défaut, à 21 et à 23 px, tuile choisie comprise.
- **Le test de contrôle** (`v7-controle.spec.js`) passe maintenant aussi par les écrans de la v8 :
  - la Durée et le détail du Sport, ouverts dans leurs cartes ;
  - la carte de l'Émotion : une zone et un mot, puis toute la carte et un sens montré par un appui long ;
  - le Programme et ses « Faite le » ;
  - le lecteur : avant de commencer, une étape rythmée, la pause et la fin ;
  - la cohérence cardiaque de l'onglet, avant et pendant ;
  - Mes nuits, en graphique et en tableau, avec une nuit sans qualité et une nuit sans durée ;
  - « Émotions selon ce que je faisais » (Q18), en graphique et en tableau : les relevés d'émotion versés ont maintenant ce que je faisais, une ou deux activités (relecture : sans eux, la carte restait sur « Pas encore assez de données », sans graphique à mesurer) ;
  - Réglages › Émotions, avec un sens corrigé ouvert dans son champ.

  Il compte 49 écrans, contre 41. Tout texte visible a au moins 4,5:1 sur son fond, aucun cadre n'est en tirets, et tout choix fait a sa coche. À 390 px, au texte par défaut et à 23 px, rien ne sort de l'écran de côté.
- **Un test instable stabilisé** : « deux touchers rapides » (point de vigilance 5) a échoué une fois sous la charge de `npm test`. Entre les deux touchers, à 120 ms d'écart sur l'horloge de la page, le temps réel s'ajoutait, et la garde de 350 ms expirait. L'horloge de la page est maintenant arrêtée pendant les deux touchers, puis relancée. Le test passe dans `npm test`, et il échoue toujours avec une garde de 100 ms.
- **Vu et laissé tel quel** :
  - le séparateur « · » des messages (« Fin de l'exercice. · Noter mon émotion »), au milieu de la place libre : c'est le message commun de l'app depuis la v6 ;
  - dans les graphiques, le texte des SVG ne grandit pas avec le grand texte, comme ailleurs dans Comprendre ;
  - le lecteur en très grand texte. Les 17 séances ont été mesurées étape par étape, avec les zones sûres. Au texte par défaut et à 19 px, rien ne défile. À 21 px, une étape défile de 2 px. À 23 px, 8 étapes de 6 séances défilent, de 6 à 72 px. Avec les consignes les plus longues, le bas de l'anneau et « il reste » passent alors sous Précédent et Suivant. La consigne reste entière en haut, la voix et les bols ne changent pas, et l'anneau revient en défilant. Réduire la consigne ou l'anneau en grand texte irait contre le grand texte, et c'est à juger sur l'iPhone (« À essayer sur l'iPhone »).

### Relecture finale

- **La marge du soir du Diagnostic est celle du soir, détails fermés.** Elle était reprise au dernier affichage du soir, détails ouverts compris. Or la durée se note chaque soir par « Durée › », et la rangée reste ouverte après le choix : après une saisie ordinaire, le Diagnostic disait « −71,7 px (le soir défile) » d'un soir qui tient (28,3 px fermé, dans WebKit avec les zones). Elle n'est plus prise, ni quand la fenêtre change de taille, tant que « Durée › » ou le « Détail › » du Sport ou du Contact est ouvert ; refermés, la mesure reprend. Test : `v8-fiabilite.spec.js` (Q27, détails fermés). Levé en v11 : la marge du soir quitte le Diagnostic avec la règle du soir sans défiler (voir l'entrée v11.0.0, « Règles levées ou changées »).
- **Le repère Bien-être de Mes jours est un losange plein.** Le contour arrondi de la v8 (Q29) faisait, sur 30 jours, un ovale de 5 × 8 px qui se lisait « 0 » : la rangée disait « 0  00 00 », comme un compteur à zéro. Le losange est plein, à la couleur de Bien-être (3,9:1 sur la carte en clair, 8,3:1 en sombre), de 8 px sur 7 jours et de 6 sur 30, avec 2 px entre deux jours voisins (1 au moins, par mois sur 5 ans). Il ne se confond ni avec « nuit bien », une barre du même bleu en sombre, ni avec un chiffre. Toujours le même repère, sans nombre.
- **Les légendes de la carte de l'Émotion sont rangées contre le centre**, comme les bulles : celle de gauche alignée à droite, celle de droite à gauche. « Toute la carte » s'ouvre au milieu et ne montre que la moitié de chaque zone Moyenne : les deux légendes étaient hors du cadre, et rien ne disait quel côté était désagréable et lequel agréable. Elles tiennent maintenant dans cette moitié, à la marge de la page du bord de l'écran. Quand la place manque, la légende passe à la ligne après l'énergie (« Moyenne · », puis « plutôt désagréable ») : à 390 de large au texte par défaut, seule « Moyenne · plutôt désagréable » le fait ; à 375, les trois de gauche ; en grand texte, davantage. La légende ne change pas de place entre « Toute la carte » et une tuile. Test : `v8-emotion.spec.js`, à 390 et 375 de large, au texte par défaut et à 23 px.
- **Un test instable stabilisé** : « la Vue soignants ouverte à froid lit la base une seule fois » (Q26) a échoué une fois dans une suite complète, avec deux lectures des rendez-vous. Aujourd'hui, ouvert au rechargement, lit les rendez-vous (le prochain) ; sous charge, sa lecture tombait après la pose des compteurs. Le test attend maintenant Aujourd'hui avant d'ouvrir la Vue soignants, comme son voisin.

### Le format de l'Export PSY change (v8, à signaler)

Si l'assistant PSY de l'utilisateur lit la nuit d'un jour, ses consignes sont à mettre à jour :
- la nuit dit ses heures : « nuit Mal · 6 h », « nuit 6 h » sans la qualité, « 4 h ou moins », « 10 h ou plus » ;
- les réveils (« nuit Mal (2 réveils) ») et « coucher 23:10 lever 06:40 » ne restent que pour les nuits anciennes qui en ont ;
- le Programme et le Bien-être n'y paraissent toujours pas.

### En attente de l'utilisateur

- **Le soir avec les zones sûres** (tâche 8). À 390 × 844, « J'ai fini pour ce soir » et la ligne Après coup passent sous la bande du bas, comme le soir avec le bandeau de mise à jour (point de vigilance 3). Les pistes sont plus haut. Les attentes sont marquées `test.fail()` en attendant la marge réelle de l'iPhone.
- **La Durée en deux touchers** : « Durée › » (tâche 5), un écart prévu par la spec.
- **Nuit par nuit sur l'A4** peut disparaître dans le cas extrême (tâche 6).
- **Les textes à relire** : les 79 définitions et les 8 séances nouvelles (plus bas), dans l'app, après la publication.
- **Deux titres voisins dans Comprendre › Énergie** : « Selon ce que tu faisais » (v6), puis « Émotions selon ce que je faisais » (le titre de la spec, Q18).
  - Ils se suivent avec deux personnes différentes. Le titre de la spec est gardé ; « Avant mes jours à énergie basse » et « Mes nuits » disent aussi « mes ».
  - À harmoniser si l'utilisateur le veut.
- **Les points en attente de la v7 restent ouverts** : le pire cas du soir à 8 rubriques, « Effacer définitivement » en rouge, la rubrique du soir « Humeur ». Seule la ligne de CLAUDE.md sur le vocabulaire de la roue a été ajoutée, le 22/10.

### Retiré à la demande de l'utilisateur (26/10)

- **« Tes nuits selon le jour »** (Comprendre › Rythmes) est retiré : « Mes nuits » le remplace. Ce graphique ne comptait que les nuits qui ont un coucher et un lever (`nuitsParSoir`, par `minutesCoucherLever`). Depuis la v8, le soir ne les propose plus (le sommeil se note en heures et en qualité, « Nuit en détail » est masqué par défaut) : seules les nuits anciennes l'alimentaient, et en « 3 mois » il aurait toujours fini sur « Pas encore assez de données pour le dire ». Des trois choix laissés à la relecture finale (le garder, le masquer sans nuit, le retirer), l'utilisateur a pris le dernier.
  - Retirés avec lui : `nuitsParSoir` (`analyse/comprendre.js`), `GrapheNuits` et sa géométrie (`geometrieNuits`, `DIM_NUITS`, `AXE_NUITS`), sa règle « Pourquoi ? » (`REGLES_COMPRENDRE.nuits`), ses classes (`.g-nuit`, `.g-pointille`, `.g-marque`) et ses tests.
  - Restent : `minutesCoucherLever`, dont `dureeNuit` tire la durée des nuits anciennes (Mes nuits, Analyse, Vue soignants) ; les seuils `minValeurs` et `minColonnes`, qui servent aux colonnes. Les nuits anciennes gardent leur coucher et leur lever, que l'Analyse et l'Export PSY lisent toujours.
  - Rythmes montre désormais, dans l'ordre : selon le jour de la semaine, selon le lieu, autour d'un retour au bureau, Mes nuits, après une nuit, selon le mois.
  - Tests : `v6-comprendre.spec.js` (la carte n'est plus là ; les nuits anciennes des 180 jours paraissent dans Mes nuits) et `v8-comprendre.spec.js` (Mes nuits entre « Autour d'un retour au bureau » et « Après une nuit »).

### À essayer sur l'iPhone

- **Les sons en mode silencieux.**
  - « Jouer même en mode silencieux » éteint : le lecteur se tait en silencieux et se mêle à la musique.
  - Allumé : il joue, et la musique se met en pause.
  - Moment difficile et « Respirer » restent muets au départ.
- **Le souffle** : un bruit doux qui monte pendant l'inspiration et redescend à l'expiration, calé sur le disque. À essayer : son volume, sa douceur, et les bols de début, d'étape et de fin.
- **La marge réelle du soir.** Le Diagnostic (appui long sur la version, dans Réglages) donne la hauteur utile, les zones sûres, la « Marge du soir » et la « Marge de « J'ai fini » » de l'app installée. Elles sont prises sur le soir d'aujourd'hui, détails fermés : « Durée › » ouverte, le soir défile, et ce n'est pas sa marge. Elles sont à comparer aux valeurs simulées : 28,3 px et −19,7 px (tâche 8). Levé en v11 : la marge du soir quitte le Diagnostic avec la règle du soir sans défiler (voir l'entrée v11.0.0, « Règles levées ou changées »).
- **La carte de l'Émotion sous le pouce** : le glissement, l'appui long (0,5 s) à côté du défilement, la taille des bulles.
- **Le lecteur écran verrouillé**, la voix française du système, et le grand texte d'iOS sur la carte, le lecteur et le Programme.

### Textes à relire après la publication

Écrits pour Carnet (spec §4 et §6) : des phrases courtes, au tutoiement pour les séances, sans jugement, sans promesse d'effet ni conseil de santé. L'utilisateur les relit dans l'app, après la publication (spec §2).

**Les 79 définitions** (`public/js/domain/definitions-roue.js`, figées comme la roue). L'app les affiche après le mot et les deux-points, en minuscule (« Irrité : agacé par… »). Une définition se corrige dans Réglages › Émotions ; « Revenir au texte de Carnet » retire la correction. Le texte de Carnet ne change que par une nouvelle version.

#### Colère (16)

- **Embarrassé** : Gêné devant les autres, au point d'en rougir.
- **Dévasté** : Bouleversé, comme si tout s'était effondré d'un coup.
- **Insécurisé** : Pas sûr de soi ni de sa place, sur le qui-vive.
- **Jaloux** : Contrarié de voir un autre avoir ce qu'on voudrait, ou de craindre de perdre quelqu'un.
- **Amer** : Plein de rancœur après une déception ou une injustice.
- **Défiant** : Qui tient tête, prêt à s'opposer.
- **Furieux** : En très grande colère, avec du mal à se contenir.
- **Enragé** : Submergé par la colère, au point de ne plus penser à autre chose.
- **Provocateur** : Qui cherche à piquer les autres ou à les faire réagir.
- **Hostile** : Fermé, prêt à se défendre ou à attaquer face à quelqu'un.
- **Mécontent** : Pas satisfait de ce qui se passe ou de ce qu'on a reçu.
- **Irrité** : Agacé par quelque chose qui gêne ou qui se répète.
- **Retiré** : En retrait, à distance des autres.
- **Suspect** : Soupçonneux, sur ses gardes, on doute des intentions des autres.
- **Sceptique** : Qui doute, pas convaincu par ce qu'on entend.
- **Sarcastique** : Qui se moque avec des mots piquants, souvent pour dire un agacement.

#### Dégoût (7)

- **Jugé** : Regardé et évalué par les autres, comme sous un examen.
- **Aversion** : Une forte envie de s'éloigner de quelque chose ou de quelqu'un.
- **Répugnant** : Écœuré par quelque chose qui repousse.
- **Révolté** : Choqué par ce qui paraît injuste, au point de vouloir s'y opposer.
- **Dégoût** : Un écœurement, l'envie de se détourner de quelque chose.
- **Détestable** : On se trouve, ou on trouve une chose, difficile à supporter.
- **Hésitant** : Partagé entre plusieurs choix, du mal à se décider.

#### Tristesse (12)

- **Fautif** : Avec le sentiment d'avoir fait du tort ou d'être responsable de ce qui arrive.
- **Honteux** : L'envie de se cacher, de disparaître du regard des autres.
- **Ignoré** : Ni vu ni entendu par les autres, comme si on n'était pas là.
- **Replié** : Refermé sur soi, sans envie d'aller vers les autres.
- **Impuissant** : Sans prise sur ce qui arrive, rien ne semble possible.
- **Vulnérable** : Exposé, à découvert, facile à blesser.
- **Minable** : Petit et piteux à ses propres yeux.
- **Vide** : Plus rien à l'intérieur, comme engourdi.
- **Abandonné** : Laissé seul par quelqu'un sur qui on comptait.
- **Isolé** : Seul, à l'écart, loin des autres.
- **Amorphe** : Sans élan, le corps et l'esprit au ralenti.
- **Indifférent** : Rien ne touche ni n'intéresse vraiment, pour le moment.

#### Joie (16)

- **Inspiré** : Plein d'idées et d'élan, l'envie de créer ou d'agir.
- **Ouvert** : Disponible, prêt à accueillir les autres et ce qui vient.
- **Espiègle** : D'humeur joueuse, l'envie de taquiner gentiment.
- **Sensible** : Touché, réceptif à ce qui se passe et aux autres.
- **Optimiste** : Confiant dans la suite de ce qui se passe.
- **Aimant** : Plein d'affection pour quelqu'un.
- **Provocant** : Audacieux et taquin, qui ose.
- **Courageux** : Prêt à faire face à quelque chose de difficile.
- **Accompli** : Satisfait d'avoir mené quelque chose au bout.
- **Respecté** : Pris au sérieux et considéré par les autres.
- **Important** : Compter pour les autres, avoir sa place.
- **Curieux** : L'envie de découvrir, de comprendre, d'en savoir plus.
- **Amusé** : Quelque chose fait sourire ou rire.
- **Extasié** : Émerveillé, transporté de joie.
- **Libéré** : Soulagé d'un poids, plus léger.
- **Confiant** : Sûr de soi ou des autres, on peut compter dessus.

#### Surprise (8)

- **Énergique** : Plein d'élan, le corps prêt à bouger.
- **Avide** : Impatient, plein d'envie pour ce qui arrive.
- **Effrayé** : Saisi d'un coup, le sursaut de la peur.
- **Abasourdi** : Sonné par une nouvelle inattendue, sans voix.
- **Perplexe** : Sans savoir quoi penser, les idées s'embrouillent.
- **Désillusionné** : Ce qu'on espérait ne s'est pas réalisé, l'élan retombe.
- **Consterné** : Abattu et sans voix devant ce qui arrive.
- **Choqué** : Secoué par quelque chose de brutal ou d'inattendu.

#### Peur (12)

- **Terrifié** : Envahi par une peur très forte.
- **Craintif** : Inquiet de ce qui pourrait arriver, sur la réserve.
- **Accablé** : Écrasé par trop de choses à la fois.
- **Préoccupé** : L'esprit pris par un souci qui revient.
- **Incapable** : Avec l'impression de ne pas pouvoir y arriver.
- **Inférieur** : Moins que les autres, à ses propres yeux.
- **Sans valeur** : Avec l'impression de ne compter pour rien.
- **Inadéquat** : Pas à la hauteur de ce qui est attendu.
- **Insignifiant** : Tout petit, comme si on ne comptait pas.
- **Exclus** : Laissé en dehors d'un groupe ou de ce qui se fait.
- **Non respecté** : Pas considéré : ses limites ou sa parole sont mises de côté.
- **Ridiculisé** : Moqué devant les autres, rendu ridicule.

#### Sérénité (8)

- **Calme** : Rien ne s'agite, ni dedans ni autour.
- **Apaisé** : La tension est retombée, le corps se relâche.
- **Détendu** : Les muscles et l'esprit relâchés.
- **Reposé** : Le corps a récupéré, l'énergie est revenue.
- **Tranquille** : Sans souci pour l'instant, rien ne presse.
- **Serein** : En paix avec ce qui est, sans inquiétude.
- **Posé** : Stable et réfléchi, on prend son temps.
- **En sécurité** : À l'abri, rien ne menace.

**Les 8 séances nouvelles** (titres et étapes, avec la durée de chaque étape). Un texte se corrige dans `public/js/domain/exercices.js` ; les identifiants ne changent pas. Les blocs communs « Arriver » et « Revenir » y sont recopiés. Les 8 séances de la v7 gardent leurs textes (« Exercices à relire », à l'entrée v7).

#### Les sons (5 min, `les-sons`)

Écouter les sons proches, puis plus loin, sans les nommer. Posture : assis.

1. Installe-toi assis, les pieds à plat. Debout ou allongé, c'est possible aussi. *(15 s)*
2. Garde les yeux ouverts, posés sur un point, ou ferme-les. Les deux vont. *(10 s)*
3. Sens les endroits où ton corps touche le siège, le sol ou le lit. *(20 s)*
4. Laisse ta respiration comme elle est, sans rien changer. Tu peux t'arrêter à tout moment. *(15 s)*
5. Écoute les sons proches : dans la pièce, sur toi, ta respiration. *(40 s)*
6. Écoute les sons plus loin : le bâtiment, la rue, dehors. *(40 s)*
7. Pas besoin de les nommer. Remarque quand un son commence et quand il s'arrête. *(45 s)*
8. Si un son te gêne, tu peux te boucher les oreilles, changer de pièce ou t'arrêter. *(15 s)*
9. Remarque les moments plus calmes entre deux sons, s'il y en a. *(30 s)*
10. Écoute tous les sons à la fois, sans en choisir un. *(30 s)*
11. Inspire un peu plus fort. Bouge les doigts et les orteils. *(15 s)*
12. Étire-toi comme tu en as envie : les bras, le dos, le cou. *(15 s)*
13. Si tes yeux sont fermés, ouvre-les. Regarde trois choses autour de toi. *(15 s)*
14. Reprends ce que tu faisais quand tu veux. *(10 s)*

#### Les cinq zones (6 min, `cinq-zones`)

Passer par cinq zones du corps, puis le corps entier. Posture : assis ou allongé.

1. Installe-toi assis, les pieds à plat. Debout ou allongé, c'est possible aussi. *(15 s)*
2. Garde les yeux ouverts, posés sur un point, ou ferme-les. Les deux vont. *(10 s)*
3. Sens les endroits où ton corps touche le siège, le sol ou le lit. *(20 s)*
4. Laisse ta respiration comme elle est, sans rien changer. Tu peux t'arrêter à tout moment. *(15 s)*
5. Cinq zones du corps, l'une après l'autre. Dans chacune, remarque ce qui est là, ou rien. *(15 s)*
6. La tête et le visage : le front, les yeux, la mâchoire. *(30 s)*
7. Si la mâchoire est serrée, laisse les dents se séparer un peu. *(15 s)*
8. Le cou, les épaules, les bras, jusqu'aux mains. *(35 s)*
9. La poitrine et le dos. Remarque le dos contre son appui, s'il y en a un. *(35 s)*
10. Le ventre, qui bouge avec la respiration. *(30 s)*
11. Le bassin, les jambes, jusqu'aux pieds. *(35 s)*
12. Le corps entier, d'un coup, tel qu'il est maintenant. *(30 s)*
13. Inspire un peu plus fort. Bouge les doigts et les orteils. *(15 s)*
14. Étire-toi comme tu en as envie : les bras, le dos, le cou. *(15 s)*
15. Si tes yeux sont fermés, ouvre-les. Regarde trois choses autour de toi. *(15 s)*
16. Reprends ce que tu faisais quand tu veux. *(10 s)*

#### Mouvements lents (4 min, `mouvements-lents`)

Tourner la tête et le buste, hausser les épaules, lentement. Posture : debout ou assis.

1. Mets-toi debout, les pieds écartés, les genoux souples. Assis, c'est possible aussi. Tu peux t'arrêter à tout moment. *(20 s)*
2. Tourne lentement la tête vers la droite, puis vers la gauche, sans forcer. Trois fois. *(30 s)*
3. Remets la tête au milieu. Remarque ce que tu sens dans le cou. *(20 s)*
4. Laisse les bras pendre. Tourne doucement le haut du corps à droite, puis à gauche. Les bras suivent sans effort. *(45 s)*
5. Arrête-toi au milieu. Remarque ce que tu sens dans le dos et les bras. *(20 s)*
6. Inspire et monte les épaules. Expire et laisse-les retomber. Trois fois, à ton rythme. *(40 s)*
7. Laisse les bras le long du corps. Remarque les épaules et les mains. *(25 s)*
8. Fais quelques pas sur place. Sens le poids passer d'un pied à l'autre. *(30 s)*
9. Reste immobile. Respire comme d'habitude. *(20 s)*
10. Reprends ce que tu faisais quand tu veux. *(10 s)*

#### Faire le point avec mon corps (3 min, `point-corps`)

Une question à la fois : faim, soif, chaud ou froid, fatigue. Posture : là où tu es.

1. Fais une pause là où tu es, les yeux ouverts si tu veux. Tu peux t'arrêter à tout moment. *(15 s)*
2. As-tu faim ? Un peu, beaucoup, pas du tout ou « je ne sais pas » : tout se vaut. *(20 s)*
3. As-tu soif ? *(15 s)*
4. As-tu besoin d'aller aux toilettes ? *(15 s)*
5. As-tu chaud, froid, ou ni l'un ni l'autre ? *(15 s)*
6. Y a-t-il un endroit tendu ou douloureux : la mâchoire, les épaules, le ventre ? *(25 s)*
7. Es-tu fatigué ? *(15 s)*
8. Y a-t-il trop de bruit, de lumière ou de monde autour de toi ? *(20 s)*
9. Si quelque chose est apparu, tu peux t'en occuper maintenant : boire, manger, te couvrir, sortir. *(25 s)*
10. Reprends quand tu veux. *(10 s)*

#### Marche lente (5 min, `marche-lente`)

Marcher lentement, en remarquant chaque pas. Posture : en marchant.

1. Trouve un endroit pour faire quelques pas : un couloir, une pièce, un chemin calme. Tu peux t'arrêter à tout moment. *(20 s)*
2. Debout, sens le poids du corps sur tes deux pieds. *(20 s)*
3. Marche plus lentement que d'habitude. Les bras comme tu veux. *(30 s)*
4. Remarque le talon qui touche le sol, puis la plante du pied, puis les orteils. *(60 s)*
5. Au bout de l'espace, arrête-toi, puis fais demi-tour. *(15 s)*
6. Remarque le pied qui se lève, avance, puis se pose. *(60 s)*
7. Si ton esprit part ailleurs, reviens aux pieds, sans te juger. *(20 s)*
8. Si marcher lentement te gêne, marche à ton pas habituel. Continue de remarquer tes pieds. *(60 s)*
9. Arrête-toi. Sens tes deux pieds sur le sol. *(20 s)*
10. Reprends ce que tu faisais quand tu veux. *(10 s)*

#### Un bon moment passé (6 min, `bon-moment-passe`)

Retrouver un moment passé, même petit, par les sens et les gestes. Posture : assis ou allongé.

1. Installe-toi assis, les pieds à plat. Debout ou allongé, c'est possible aussi. *(15 s)*
2. Garde les yeux ouverts, posés sur un point, ou ferme-les. Les deux vont. *(10 s)*
3. Sens les endroits où ton corps touche le siège, le sol ou le lit. *(20 s)*
4. Laisse ta respiration comme elle est, sans rien changer. Tu peux t'arrêter à tout moment. *(15 s)*
5. Choisis un moment passé qui s'est bien passé, même petit : un repas, un trajet, une conversation. *(40 s)*
6. Si rien ne vient, prends un moment neutre et récent : ce matin, un café, une douche. *(15 s)*
7. Où étais-tu ? Regarde le lieu : les formes, les couleurs, la lumière. *(45 s)*
8. Écoute les sons de ce moment. Remarque les odeurs, la température. *(45 s)*
9. Que faisais-tu ? Repasse les gestes, un par un. *(45 s)*
10. Si un souvenir pénible arrive, ouvre les yeux et regarde autour de toi. Tu peux t'arrêter là. *(15 s)*
11. Remarque ton corps maintenant : les épaules, le ventre, la respiration. Il peut y avoir quelque chose, ou rien. *(40 s)*
12. Laisse ce moment. Reviens aux appuis de ton corps. *(20 s)*
13. Inspire un peu plus fort. Bouge les doigts et les orteils. *(15 s)*
14. Étire-toi comme tu en as envie : les bras, le dos, le cou. *(15 s)*
15. Si tes yeux sont fermés, ouvre-les. Regarde trois choses autour de toi. *(15 s)*
16. Reprends ce que tu faisais quand tu veux. *(10 s)*

#### Un moment à venir (6 min, `moment-a-venir`)

Imaginer un moment simple des prochains jours, par les sens. Posture : assis ou allongé.

1. Installe-toi assis, les pieds à plat. Debout ou allongé, c'est possible aussi. *(15 s)*
2. Garde les yeux ouverts, posés sur un point, ou ferme-les. Les deux vont. *(10 s)*
3. Sens les endroits où ton corps touche le siège, le sol ou le lit. *(20 s)*
4. Laisse ta respiration comme elle est, sans rien changer. Tu peux t'arrêter à tout moment. *(15 s)*
5. Choisis un moment simple des prochains jours : un repas, une promenade, un moment seul. *(40 s)*
6. Prends un moment qui ne t'inquiète pas. Si celui-ci te tend, choisis-en un plus petit. *(15 s)*
7. Où seras-tu ? Regarde le lieu : les formes, les couleurs, la lumière. *(45 s)*
8. Qu'y aura-t-il autour de toi : les objets, les sons, la température ? *(45 s)*
9. Que feras-tu ? Repasse les gestes, un par un. *(45 s)*
10. Remarque ton corps maintenant, pendant que tu y penses : les épaules, le ventre, la respiration. *(40 s)*
11. Laisse ce moment. Reviens aux appuis de ton corps. *(20 s)*
12. Inspire un peu plus fort. Bouge les doigts et les orteils. *(15 s)*
13. Étire-toi comme tu en as envie : les bras, le dos, le cou. *(15 s)*
14. Si tes yeux sont fermés, ouvre-les. Regarde trois choses autour de toi. *(15 s)*
15. Reprends ce que tu faisais quand tu veux. *(10 s)*

#### Ce qui compte pour moi (6 min, `ce-qui-compte`)

Choisir un mot qui compte pour toi, et une chose qui va avec. Posture : assis.

1. Installe-toi assis, les pieds à plat. Debout ou allongé, c'est possible aussi. *(15 s)*
2. Garde les yeux ouverts, posés sur un point, ou ferme-les. Les deux vont. *(10 s)*
3. Sens les endroits où ton corps touche le siège, le sol ou le lit. *(20 s)*
4. Laisse ta respiration comme elle est, sans rien changer. Tu peux t'arrêter à tout moment. *(15 s)*
5. Voici des mots : calme, honnêteté, curiosité, justice, liberté, ordre, création, lien. Choisis-en un, ou un autre à toi. *(40 s)*
6. Si aucun mot ne vient, remarque ta respiration jusqu'à la fin. *(15 s)*
7. Cherche une chose faite ces derniers jours qui va avec ce mot, même petite. *(45 s)*
8. Où étais-tu ? Que faisais-tu, geste par geste ? *(45 s)*
9. Remarque ton corps en y pensant : les épaules, le ventre, la respiration. *(40 s)*
10. Imagine une petite chose des prochains jours qui irait avec ce mot. Tu n'as rien à décider. *(40 s)*
11. Laisse le mot. Reviens aux appuis de ton corps. *(20 s)*
12. Inspire un peu plus fort. Bouge les doigts et les orteils. *(15 s)*
13. Étire-toi comme tu en as envie : les bras, le dos, le cou. *(15 s)*
14. Si tes yeux sont fermés, ouvre-les. Regarde trois choses autour de toi. *(15 s)*
15. Reprends ce que tu faisais quand tu veux. *(10 s)*

## 2026-10-30 : v9.0.0, l'émotion comme How We Feel, en plein écran

Source : les retours de l'utilisateur sur l'écran Émotion de la v8 (carte trop petite, bulles ternes, 26 mots agréables pour 53 désagréables) et ses captures de How We Feel, avec ses choix du 28/10. Spec : `docs/superpowers/specs/2026-10-28-carnet-v9-design.md`, qui fait foi, avec son §13 (précisions après relecture), et ses annexes (`visuel-hwf.md` pour les mesures et les couleurs, `carte-proposee.json` pour les 144 mots, `apercu-carte.html`, la maquette validée). Plan : `docs/superpowers/plans/2026-10-28-carnet-v9.md`, en 8 tâches, une par commit, chacune relue puis corrigée. Version 9.0.0, publiée en une fois.

La base reste en `DB_VERSION` 6 : aucun magasin ne change, les mots à soi vivent dans une méta. La sauvegarde passe au `FORMAT_VERSION` 7 (`docs/format-sauvegarde.md`). Les sauvegardes des formats 1 à 6 restent importables, et aucun relevé n'est réécrit : un ancien relevé garde son mot, sa famille seule, sa note ou son énergie.

### Décisions de l'utilisateur (spec §2, 28/10)

- **Comme How We Feel, en plein écran** : l'enchaînement, la forme et l'esthétique, sauf les écarts de la spec §3. D'abord une couleur, puis des mots voisins à comparer, avec leur définition.
- **Couleurs de zone** : rouge (énergie haute, désagréable), jaune (haute, agréable), bleu (basse, désagréable), vert (basse, agréable), en dégradé. Un mot a la couleur de sa zone partout dans l'app.
- **144 mots, 36 par zone**, comme How We Feel : les 79 mots de la roue, plus 65 mots de How We Feel traduits.
- **Fatigué et Épuisé sans famille** : ils ne comptent que par zone. Survolté prend la case de « Hyper » (rouge). Libéré prend le sens de « libre », et Soulagé est ajouté. Insouciant remplace Ensommeillé, qui ne venait pas de How We Feel.
- **Après la flèche** : « Ce que je faisais » en plein écran, facultatif, puis fermeture.
- **Analyse** : une vue par zone, à côté des familles qui restent ; 4 bulles avec le nombre de relevés, et une barre par semaine.
- **Mot à soi** : un nom, une zone, une famille et une définition facultative.
- **Exports** : une ligne de zones dans l'Export PSY et sur la page A4 des soignants.
- **Bien-être façon « Tools »** : plus tard, hors de la v9.

### Appels du concepteur, à vérifier (spec §11 et §13)

- Fond noir aussi en thème clair, pour tous les écrans du relevé. Levé en v11 : ils suivent le thème, sur le gris clair d'Aujourd'hui en clair, noirs en sombre (voir l'entrée v11.0.0, « Règles levées ou changées »).
- Titre de l'écran 1 en phrase, « Touche la couleur la plus proche de ce moment » ; « Maintenant ▾ » sous les bulles.
- Toucher une couleur n'écrit rien ; toucher un mot écrit. Retoucher le mot choisi l'efface, énergie comprise (règle de Carnet, pas de How We Feel).
- Un relevé se rouvre depuis Ma journée de n'importe quel jour, Historique compris, directement sur l'écran 3 ; il s'y supprime.
- « Aucune » parmi les familles d'un mot à soi.
- Énergie d'un mot : rangs 1 à 4 basse, 5 à 8 moyenne, 9 à 12 haute (son effet est à trancher : « En attente de l'utilisateur »).
- Les graphiques par famille gardent leurs couleurs de famille ; ce qui montre des relevés ou des mots prend la couleur de zone.
- Ligne de zones nommée par couleurs (rouge, jaune, bleu, vert), avec une légende sur la page A4.
- `FORMAT_VERSION` 7.

### Identifiants (plan)

- **Mot de la roue** : `roue:<famille>:<slug>`, inchangé. Les 79 mots de la v8 gardent identifiant, libellé et famille ; les 65 ajouts vont à la fin de chaque famille, dans l'ordre de `carte-proposee.json`, et sont figés à leur tour.
- **Mots sans famille** : `roue:aucune:fatigue` et `roue:aucune:epuise`. `aucune` est un préfixe réservé, absent des familles : `familleDe` rend `null`.
- **Mot à soi** : `roue:perso:u-<8 chiffres hexadécimaux>`, comme un élément de liste créé par l'utilisateur. Son libellé, sa zone, sa famille et sa définition sont dans la méta `motsPerso`, jamais dans l'identifiant : renommé ou changé de zone, il garde ses relevés.
- Toute fonction qui lit un mot (libellé, famille, zone, énergie, définition) prend en dernier paramètre facultatif la méta `motsPerso`. Les domaines restent purs.

### Les mots et la carte (tâche 1)

- **La grille 12 × 12** (`domain/carte-roue.js`) remplace celle de 6 × 6 de la v8 : colonne 1, la plus désagréable, à 12, la plus agréable ; rang 1, l'énergie la plus basse, à 12, la plus haute. Rouge : colonnes 1 à 6, rangs 7 à 12 ; jaune : 7 à 12 et 7 à 12 ; bleu : 1 à 6 et 1 à 6 ; vert : 7 à 12 et 1 à 6. 144 cases toutes différentes, 36 par zone. Un seul mot de la v8 change de zone : Accablé passe du bleu au rouge (« Overwhelmed »).
- **L'énergie** d'un relevé se déduit du rang du mot, au toucher. Un mot à soi prend « haute » en rouge ou en jaune, « basse » en bleu ou en vert. Les relevés existants gardent l'énergie saisie.
- **Les mots à soi sur la carte** : hors du carré, du côté extérieur de leur zone (rouge et bleu à gauche, jaune et vert à droite), colonne par colonne vers l'extérieur, en partant du bord d'énergie extérieur, dans l'ordre de création. Ils prennent la couleur de la case du bord de leur zone, sur leur rang.
- **Les définitions** (`domain/definitions-roue.js`) : 144. Les 64 ajouts de la proposition gardent leur texte ; celui d'Insouciant est écrit pour Carnet. Six textes de Carnet changent (plus bas, « Textes à relire »).
- **Relecture** : les mots sans famille ne comptent dans aucune vue par famille (Mes jours par semaine et par mois, la page A4, Comprendre, « Émotions selon ce que je faisais ») : plus de clé « null », plus de relevé compté en trop. Réglages › Émotions gagne une section « Sans famille » (Fatigué, Épuisé), au point creux. Tranquille garde le « rien ne presse » de la v8 et laisse « sans souci » à Insouciant.
- **Rupture de vocabulaire (30/10/2026)**, comme le demande la proposition validée (`carte-proposee.json`, règle 4) : à partir de cette date, les comptes par famille (Ma semaine, Comprendre « Selon le mois », la Vue soignants, les COMPTEURS de l'Export PSY) mêlent deux vocabulaires, celui de la v8 avant, celui de la v9 après. La Joie passe de 16 à 51 mots ; dans la zone verte, 21 mots de joie pour 15 de sérénité (v8 : 4 pour 8 dans la moitié basse agréable de la carte). Concentré, Productif, Compétent, Fort et Déterminé sont en joie : une longue concentration notée « Concentré » compte en Joie. Fatigué et Épuisé, nouveaux, ne comptent dans aucune famille. Une hausse de la Joie après le 30/10 peut donc venir du vocabulaire seul. L'énergie, elle aussi, se lit autrement : elle vient du rang du mot (« En attente de l'utilisateur », plus bas).

### Mots à soi, validation et sauvegarde (tâche 2)

- **`domain/mots-perso.js`**, pur : création (le nom et la zone suffisent ; un nom déjà sur la carte, sans tenir compte des accents ni de la casse, est refusé), modification, mise de côté, effacement (refusé si le mot sert dans un relevé), mots actifs.
- **Validation** : un relevé qui cite un mot à soi n'est accepté que si ce mot est dans `motsPerso`, lue dans la même transaction à l'écriture, prise dans le fichier à l'import. « Vérifier mes données » les reconnaît.
- **Import** : un relevé qui cite un mot à soi absent du fichier recrée ce mot, mis de côté, « Mot sans libellé », sans zone : rien n'est perdu (point de vigilance 4). L'aperçu d'import nomme « les mots ajoutés à la carte des émotions ».
- **Format 7** : une sauvegarde au format 6 y passe sans aucun changement. Un témoin au format 6, écrit par le tag v8.0.0 (énergie seule, Accablé, définitions corrigées, séance « Faite »), rejoint ceux des formats 1 à 5.
- **Relecture** : les mots actifs (la loupe) sont ceux de la carte, une seule règle. Un mot recréé à l'import puis remis en service sans couleur n'y entre pas.

### Couleurs de zone (tâche 3)

- **Jetons** `--c-zone-rouge`, `-jaune`, `-bleu`, `-vert`, avec les six rôles du système 2b, en clair et en sombre (`tokens.css`) ; `-fill` est la couleur médiane de la bulle de How We Feel (visuel §1.5). Classes `.zone-*`.
- **Points** : un relevé a le point de la zone de son mot dans Ma journée ; l'en-tête d'Aujourd'hui, l'Historique et Après coup ont un point par zone présente, sans doublon, dans l'ordre rouge, jaune, bleu, vert. Un ancien relevé sans zone (famille seule de la v7, note de 1 à 10, énergie seule) a un point creux neutre.
- **Mes jours, en mode jour** : les points par zone, avec la légende des 4 zones (« Énergie haute · désagréable »…). Les graphiques par famille ne changent pas.
- **Relecture** : les mots à soi passent dans toute l'Analyse, Comprendre, En consultation, la Vue soignants et l'Export PSY (leur nom, leur zone, leur famille s'ils en ont une). Aucun identifiant `roue:perso:…` n'est affiché.

### Écrans 1 et 2 : les quatre bulles et la carte (tâche 4)

- **Plein écran noir**, dans les deux thèmes, sans barre d'onglets ni en-tête de Carnet ; la route reste `#/moment`. Levé en v11 : le plein écran suit le thème, noir en sombre seulement (voir l'entrée v11.0.0, « Règles levées ou changées »).
- **Écran 1** : ✕ et la loupe en verre (48 × 44), le titre en gras (`ui-serif` en v9, police système depuis la v10), les quatre bulles en dégradé vertical sur trois halos de leur couleur médiane qui tournent lentement, « Maintenant ▾ » dessous (les heures de « C'était vers… »). Mesures et couleurs de `visuel-hwf.md` §1.
- **Toucher une couleur** ouvre la carte sur le milieu de sa zone, sans rien écrire. La carte s'y arrête au bord des bulles : des bulles jusqu'aux bords de l'écran, jamais de noir vide sur le côté.
- **Écran 2, la carte** : les 144 mots et les mots à soi, en bulles de 96 à la couleur de leur case (visuel §2.5, extrapolation bridée au-delà du 3ᵉ pas), texte noir en gras (`ui-serif` en v9, police système depuis la v10), corps = diamètre / 8, AA vérifié pour chaque case. Elle défile dans les deux sens, dans son cadre ; la page ne défile jamais de côté. Un voile noir en haut.
- **Toucher un mot** écrit le relevé tout de suite (le mot et l'énergie de sa case) : la bulle devient la double capsule de 156, recentrée au milieu de l'écran, ses voisines passent à 120 puis 108, et la carte du bas monte (le mot dans la couleur de sa case, éclaircie jusqu'à 4,5:1 sur le gris, sa définition, le rond blanc et la flèche « Continuer »). Un autre mot remplace le premier, énergie comprise ; retouché, le mot s'efface avec son énergie, et le relevé part s'il ne reste rien.
- **Garde de 350 ms** après chaque changement de vue (point de vigilance 5). « Réduire les animations » fige tout : halos à leurs décalages mesurés, recentrage d'un coup. En très grand texte, les libellés se réduisent jusqu'à un plancher et passent à la ligne dans leur bulle ; la carte du bas grandit au lieu de couper la définition (point de vigilance 2).
- **Relecture** : la garde vaut aussi après un mot choisi, pendant que la carte glisse jusqu'à lui (un second toucher rapide tombait sur un autre mot). ← vient avant la carte pour VoiceOver et le clavier. Spec §13.5 à la lettre : le mot effacé, une heure « vers » garde le relevé, qui se lit « Aucun mot ».

### Écran 3 et relevé rouvert (tâche 5)

- **Écran 3**, après la flèche : le mot en rappel dans sa couleur ; « Pour récupérer, je… » d'abord si la règle « Me ressourcer » joue ; « Ce que je faisais », les pastilles écrites au toucher ; « Terminer » et ✕ ferment avec « Émotion du moment notée ». Garde de 350 ms : un second toucher sous la flèche ne tombe pas sur « Terminer ».
- **`#/moment/ID`** : un relevé rouvert s'ouvre sur l'écran 3, avec son mot, ou « Aucun mot » pour un ancien relevé, son jour et son heure, « Changer le mot » (la carte, son mot choisi), « Ce que je faisais » et « Supprimer ce relevé » (confirmation, puis « Relevé supprimé · Annuler »). Ni « Maintenant ▾ » ni « Pour récupérer, je… ». Un identifiant inconnu renvoie sur Aujourd'hui.
- **Ma journée** : chaque ligne de relevé est un lien avec son chevron, pour tous les jours, Historique compris.
- **Relecture** : à l'ouverture, le message de l'écran d'avant se ferme. Rouvert aussitôt après « Terminer », le relevé avait « Émotion du moment notée · Annuler » par-dessus son mot, et cet Annuler retirait de la base le relevé affiché.

### La loupe et le mot à soi (tâche 6)

- **La loupe**, en haut à droite des écrans 1 et 2 : une recherche plein écran, champ actif (une amorce prend le focus pendant le toucher, pour que l'iPhone ouvre le clavier). Elle cherche sans accents ni casse dans les noms, puis dans les définitions, corrections comprises : les noms qui commencent par le texte, puis ceux qui le contiennent, puis les définitions. Chaque résultat montre le mot à la couleur de sa zone et le début de sa définition. Le toucher choisit le mot comme sur la carte (la loupe ne l'efface jamais), puis la carte s'ouvre centrée sur lui.
- **« Ajouter mon mot « … » »**, sans résultat ou sous les résultats, sauf si un mot de la carte porte ce nom : l'écran du mot à soi, nom prérempli, les quatre bulles en petit. Le mot naît au premier choix de couleur et entre aussitôt dans le relevé, avec l'énergie de sa zone ; famille (7 et « Aucune ») et définition le complètent au toucher. La couleur choisie a un anneau autour de sa bulle. La flèche ouvre la carte, centrée sur lui, hors du carré de sa zone.
- **Réglages › Émotions › « Mes mots »** : les mots de la carte, puis ceux mis de côté. Une rangée touchée devient le même formulaire. « Mettre de côté » si le mot sert dans un relevé, « Effacer » sinon (avec confirmation, vérifié dans la transaction), « Remettre sur la carte » s'il a une couleur. Les relevés ne sont jamais réécrits.
- **Relecture** : le message d'un nom refusé reste tant que le champ montre ce nom ; aucune famille n'est cochée d'avance ; l'aide et la confirmation d'effacement suivent l'état du mot.

### Tes zones et exports (tâche 7)

- **Analyse, « Tes zones »**, juste après « Tes émotions » : les quatre bulles en petit, chacune avec « N relevés » sur la période choisie ; dessous, la barre par semaine sur les 12 dernières semaines, en 4 couleurs empilées, avec sa phrase-résumé et « Voir en tableau ». Sous 5 relevés avec un mot, « Pas encore assez de données pour le dire. » ; « Pourquoi ? » dit que seuls comptent les relevés qui ont un mot. Ni pourcentage ni zone mise en avant.
- **Export PSY** : sous chaque semaine des COMPTEURS, « zones : rouge 3 · jaune 2 · bleu 9 · vert 5 », zones à zéro omises, absente sans relevé à zone.
- **Page A4** : « Émotions par zone (relevés) » sous les familles, une valeur par colonne, et la légende des zones au bout du titre « Indicateurs ». Le cas extrême tient sous 273 mm.
- **Relecture** : dans le détail d'une semaine touchée, le premier « · » tient au nom de la semaine par une espace insécable ; même correction pour Mes jours, Ta journée et la barre touchée de Comprendre (Q29).

### Contrôle global (tâche 8)

- **Captures**, dans WebKit à 390 × 844 avec les zones sûres de l'iPhone simulées, en clair et en sombre, gardées hors du dépôt : écran 1, carte sans mot et avec un mot choisi (Calme, la case de « Calm »), écran 3, loupe (un résultat, puis aucun), création d'un mot (avant et après sa couleur), « Tes zones », Aujourd'hui et sa liste du jour, Historique, Réglages › Émotions › « Mes mots » (fermé et ouvert). Comparées à `apercu-carte.html` et aux captures de How We Feel : rien à corriger. Les écrans du relevé sont les mêmes dans les deux thèmes, sur leur fond noir.
- **Le test de contrôle** (`v7-controle.spec.js`) passe aussi par la loupe (un mot trouvé), l'écran du mot à soi (une couleur choisie), ce mot sur la carte, « Tes zones » en tableau et « Mes mots » (un mot ouvert), avec un mot à soi et Fatigué dans les relevés versés : 56 écrans, contre 49 en v8. Tout texte visible a au moins 4,5:1 sur son fond, rien n'est en tirets, rien ne sort de l'écran à 390 px (au texte par défaut et à 23 px), et il vérifie maintenant aussi qu'aucune violation de la CSP ne survient sur tout le parcours.
- **Choix fait sans coche** : la couleur choisie d'un mot à soi est marquée par un anneau autour de sa bulle (une forme, pas la couleur seule), comme le mot choisi de la carte l'est par sa double capsule. Le contrôle l'accepte sans coche si cet anneau se voit : un contour plein d'au moins 2 px, à 2 px au moins du disque, à 3:1 au moins sur son fond (blanc sur le noir du relevé, couleur du texte dans Réglages).
- **Mots interdits** : tous les textes de l'app passent `trouverInterdits` (`ton.test.js`), les 144 définitions aussi (`definitions-roue.test.js`).
- **Version 9.0.0** (package.json, precache).
- **CLAUDE.md** : la règle du vocabulaire de la roue vaut pour les 144 mots ; préfixe réservé `roue:aucune:` des mots sans famille, identifiant `roue:perso:u-<8 hexa>` des mots à soi, dont le libellé, la zone et la famille vivent dans `motsPerso` (ajouté le 30/10, avec l'accord de l'utilisateur).

### Relecture finale (trois relecteurs : écrans, données, règles)

- **Couleurs de zone en clair** : l'accent assombri pour le 3:1 rendait le jaune olive (voisin de la Tristesse), le rouge et le bleu voisins de la Colère et de la Surprise, alors que les bulles de la même carte gardaient les couleurs de How We Feel. Une marque de zone (point du jour, rond d'un relevé, point de Mes jours, barre de Tes zones, rond de légende) est maintenant peinte à la couleur des bulles (`-fill`), dans les deux thèmes, avec un liseré à l'accent qui porte le 3:1 sur le fond clair ; en sombre, il s'y fond.
- **La carte du bas** : le mot et sa définition au même corps, 17 sur 18,3 (visuel §2.8, au lieu de 17 et 15,5 de la maquette) ; le mot et trois lignes tiennent dans la capsule de 100 pt (au texte par défaut, seule la définition de Jaloux la fait grandir).
- **La carte autour du mot choisi** : la fenêtre visible (deux colonnes et quatre rangs de chaque côté, et sa transposée) reprend la table mesurée de visuel §2.2 ; au-delà, les colonnes restent droites, au pas de 106. Les colonnes se resserrent comme sur la capture de How We Feel.
- **Ouverte sur le rouge ou le jaune**, la carte vient au milieu de la zone et laisse la place du voile et des boutons : les mots du rang 12 (Terrifié, Paniqué, Euphorique…) ne passent plus sous ← et la loupe.
- **Au clavier**, le contour d'une grande bulle de l'écran 1 passe au-delà de ses halos (16 pt) et au-dessus des voisines.
- **Écran 3** : une activité choisie a la couleur de la case du mot, la même que le mot en rappel (Vide : un seul bleu).
- **Ma journée en très grand texte** : la colonne de l'heure suit le corps, « vers 12 h » ne passe plus sous le point de zone.
- **L'écran de l'émotion laissé ouvert** (l'iPhone verrouillé après un mot, rouvert le lendemain) : après plus de 30 min d'absence, il se ferme comme les autres écrans. Avant, un mot touché le matin réécrivait le relevé de la veille.
- **L'identifiant d'un relevé neuf** est tiré une seule fois, avant les essais d'écriture, comme en v8 : un essai qui a écrit sans réponse ne laisse plus de doublon.
- **Import** : la méta `motsPerso` d'un fichier écrit à la main est remise dans la forme que l'app écrit (`normaliserPerso`) : libellé coupé à 40 signes, zone, famille et définition lisibles, seul `true` met de côté, un nom déjà pris sur la carte met le mot de côté. Aucun relevé n'est perdu.
- **Contre-relecture, mot sans couleur** : un mot à soi importé sans zone de la carte est aussi mis de côté, comme un mot recréé. Il revient en deux temps (sa couleur, puis « Remettre sur la carte », qui refuse un nom déjà pris) : avant, il restait « pas mis de côté » sans être sur la carte, et le choix de sa couleur l'y faisait entrer sans vérifier son nom (deux bulles « Calme »). `modifierMot` vérifie aussi le nom d'un tel mot quand une couleur l'y fait entrer.
- **Réglages › Me ressourcer** dit ce qui fait jouer la règle depuis la v9 : un mot d'énergie basse (les quatre rangs du bas de la carte, ou un mot à soi bleu ou vert), et non la bulle « Énergie basse » seule.

### Le format de l'Export PSY change (v9, à signaler)

Si l'assistant PSY de l'utilisateur lit les COMPTEURS, ses consignes sont à mettre à jour :
- sous chaque semaine, une ligne « zones : rouge 3 · jaune 2 · bleu 9 · vert 5 » : rouge = énergie haute, désagréable ; jaune = haute, agréable ; bleu = basse, désagréable ; vert = basse, agréable. Zones à zéro omises, ligne absente sans relevé à zone ;
- les 65 mots nouveaux et les mots à soi apparaissent par leur nom dans les lignes du jour (« émotions : … », « humeur du moment ») ;
- Fatigué, Épuisé et un mot à soi sans famille n'entrent dans aucun compte par famille des COMPTEURS (« émotions : colère 2 · … ») ; ils comptent dans la ligne des zones ;
- un relevé dont le mot a été effacé, mais qui garde son heure « C'était vers… », reste (spec §13.5 ; de la v6 à la v8, il était supprimé) : il se lit « vers 12 h » seul dans « humeur du moment », sans mot ni énergie, et son jour paraît même sans autre saisie ;
- les comptes par famille changent de vocabulaire le 30/10/2026 (« Rupture de vocabulaire », plus haut) : une hausse de la Joie peut venir des mots seuls.

### En attente de l'utilisateur

- **Les textes à relire** (plus bas), dans l'app, après la publication : Réglages › Émotions, où une définition se corrige.
- **L'énergie déduite du rang du mot** (spec §7 et §11) : les 48 mots des rangs 5 à 8 enregistrent « énergie moyenne », alors que leur bulle dit « Énergie haute » ou « Énergie basse » : Fatigué et Calme sont sous « Énergie basse », Inquiet et Concentré sous « Énergie haute ». Ma journée affiche « Fatigué · énergie moyenne ». La règle « Me ressourcer » ne joue pas pour Fatigué ni pour Calme, mais joue pour Reconnaissant ou Serein (Réglages › Me ressourcer le dit maintenant) ; Comprendre « Avant mes jours à énergie basse », la rangée « Énergie basse » de Mes jours et Ta journée ne comptent pas un jour qui n'a que Fatigué, et comptent un jour avec Reconnaissant. Deux voies : garder les trois bandes (spec §7, l'état actuel), ou suivre les bulles (rangs 1 à 6 basse, 7 à 12 haute). La seconde change `energieDe` (`domain/carte-roue.js`) et ses tests ; les relevés déjà notés gardent l'énergie enregistrée.
- **Un relevé « vers » dont le mot est effacé** : garder la règle de la spec §13.5 (il reste, « Aucun mot » dans Ma journée, « vers 12 h » seul dans l'Export PSY), ou revenir à celle des v6 à v8 (il part avec son mot). Pour revenir : `CONTEXTE.humeurs = ['vers']` dans `domain/champs.js`, retirer « Aucun mot » de `texteReleve` (`domain/releves.js`), et reprendre les tests du commit b10fe4f (champs, repository, releves, v6-saisie, v9-emotion).
- **Les points en attente de la v7 et de la v8 restent ouverts** (le soir avec les zones sûres, « Durée › » en deux touchers, Nuit par nuit sur l'A4, les deux titres voisins de Comprendre › Énergie…).

### À essayer sur l'iPhone

- **La barre d'état en thème clair au-dessus des écrans noirs** (spec §12) : rien n'est réglé. Si elle reste claire au-dessus du noir, une piste est de passer `theme-color` en noir le temps du relevé. Levé en v11 : en clair, les écrans de l'émotion ne sont plus noirs, et `theme-color` vaut `#e7eaee` en clair, `#000000` en sombre (voir l'entrée v11.0.0, « Règles levées ou changées » et « L'icône et « Revenir » (tâche 10) »). Levé en v13 (17/12) : `theme-color` prend le fond de l'écran tant qu'il est ouvert (`useBarreEtat`, voir l'entrée v13.0.0, « Défauts mineurs corrigés (17/12) ») ; reste à voir sur l'iPhone.
- **La police** : levé en v10, la police système remplace New York partout (« Utilise la police iPhone »), carte des émotions comprise ; il n'y a plus de corps à caler pour elle.
- **La carte sous le doigt** : le défilement dans les deux sens, sa fluidité sur l'iPhone 13 Pro, le recentrage doux après un mot, les halos qui tournent, et « Réduire les animations ».
- **La loupe** : le clavier qui s'ouvre dès le toucher.
- **Le grand texte d'iOS** sur les bulles, la carte du bas et l'écran du mot à soi.

### Textes à relire après la publication

Écrits pour Carnet (spec §6 et §13.3) : des phrases courtes, neutres, sans le mot d'une autre bulle. Une définition se corrige dans Réglages › Émotions ; « Revenir au texte de Carnet » retire la correction. Le texte de Carnet ne change que par une nouvelle version.

**Les six textes de Carnet qui changent** (le texte de la v8, puis celui de la v9) :

- **Mécontent** : « Pas satisfait de ce qui se passe ou de ce qu'on a reçu. » devient « Ce qui se passe, ou ce qu'on a reçu, ne convient pas. »
- **Accompli** : « Satisfait d'avoir mené quelque chose au bout. » devient « Ce qu'on avait entrepris est achevé, on en voit le résultat. »
- **Extasié** : « Émerveillé, transporté de joie. » devient « Transporté par une joie immense. »
- **Libéré** : « Soulagé d'un poids, plus léger. » devient « Libre de ses mouvements, plus rien ne retient. »
- **Craintif** : « Inquiet de ce qui pourrait arriver, sur la réserve. » devient « Sur la réserve, on redoute ce qui pourrait arriver. »
- **Tranquille** : « Sans souci pour l'instant, rien ne presse. » devient « Le temps s'écoule doucement, sans hâte ni agitation. »

**Les définitions des 65 ajouts**, à la fin de leur famille, dans l'ordre de `domain/roue.js`. Celle d'Insouciant est écrite pour Carnet ; les 64 autres viennent de la proposition.

#### Colère (2)

- **En colère** : Remonté contre quelqu'un ou quelque chose, ça chauffe à l'intérieur.
- **Frustré** : Empêché d'arriver à ce qu'on voulait, l'envie reste coincée.

#### Dégoût (1)

- **Mépris** : On regarde quelqu'un ou quelque chose de haut, avec froideur.

#### Tristesse (4)

- **Ennui** : Le temps paraît long, rien n'accroche.
- **Triste** : Le cœur lourd, avec parfois l'envie de pleurer.
- **Découragé** : Plus le cœur à continuer, l'effort semble ne mener à rien.
- **Désespéré** : Plus aucun espoir que les choses s'arrangent.

#### Joie (35)

- **Euphorique** : Une joie vive, un peu étourdissante.
- **Électrisé** : Un frisson de joie qui parcourt tout le corps.
- **Aux anges** : Débordant de bonheur, comme en apesanteur.
- **Déterminé** : Décidé à aller au bout de ce qu'on a choisi.
- **Fort** : Avec prise sur ce qui arrive, on peut agir.
- **Enthousiaste** : Plein d'ardeur pour ce qu'on est en train de faire.
- **Joyeux** : Le sourire facile, une joie qui se voit.
- **Productif** : Les choses avancent, on fait ce qu'on voulait faire.
- **Fier** : La tête haute pour ce qu'on a fait ou ce qu'on est.
- **Heureux** : La vie paraît belle en ce moment, on en profite.
- **Motivé** : Prêt à s'y mettre, avec l'envie de le faire.
- **Gai** : Une humeur légère et agréable, sans raison particulière.
- **Concentré** : L'esprit tout entier pris par ce qu'on fait.
- **Vivant** : Plein de vie, présent dans son corps et dans le moment.
- **Stimulé** : Tiré vers le haut par quelque chose d'exigeant.
- **Réjoui** : Une petite joie, quelque chose fait plaisir.
- **Ravi** : Enchanté par ce qui arrive, la joie est franche.
- **Compétent** : Capable de faire ce qu'on a à faire, et on le sent.
- **Compris** : Ce qu'on vit ou ce qu'on pense est saisi par quelqu'un d'autre.
- **Épanoui** : Avec le sentiment de grandir et d'être pleinement soi.
- **Comblé** : Un bonheur plein et doux, qui enveloppe tout.
- **Apprécié** : Ce qu'on fait ou ce qu'on est plaît aux autres, et ils le montrent.
- **Soutenu** : Quelqu'un est là, sur qui s'appuyer.
- **Aimé** : Avec la sensation de recevoir l'affection de quelqu'un.
- **Relié** : Proche des autres, quelque chose passe entre eux et soi.
- **Compatissant** : La peine d'un autre résonne en soi, avec l'envie de l'aider.
- **Inclus** : Accueilli dans un groupe, on en fait partie.
- **Reconnaissant** : L'envie de dire merci pour ce qu'on a reçu.
- **Bienveillant** : Tourné vers les autres avec douceur, sans arrière-pensée.
- **Écouté** : Ce qu'on dit est entendu et pris en compte.
- **Content** : Ce qu'on a suffit, sans chercher plus loin.
- **Accepté** : Reçu tel qu'on est, sans avoir à changer.
- **Ému** : Le cœur chaviré par quelque chose de beau ou de tendre.
- **Chanceux** : La vie a été généreuse, on le mesure.
- **Satisfait** : Ce qu'on attendait est arrivé, tel qu'on le voulait.

#### Surprise (4)

- **Surpris** : Pris de court par quelque chose d'inattendu.
- **Émerveillé** : Saisi par quelque chose de grand ou de beau, qui dépasse.
- **Emballé** : Conquis par une idée ou un projet, l'envie de s'y lancer tout de suite.
- **Épaté** : Impressionné par quelque chose qu'on n'aurait pas cru possible.

#### Peur (10)

- **Paniqué** : La peur fait perdre ses moyens, on ne sait plus quoi faire.
- **Survolté** : Trop d'énergie, le corps et la tête n'arrivent plus à ralentir.
- **Stressé** : Mobilisé sans relâche, sans pouvoir souffler.
- **Sous pression** : Poussé par ce que les autres attendent ou par un délai qui approche.
- **Anxieux** : Une peur sans objet précis, qui serre la gorge ou le ventre.
- **Agité** : Impossible de tenir en place, le corps a besoin de bouger.
- **Apeuré** : Face à quelque chose ou à quelqu'un qui fait peur.
- **Tendu** : Les muscles crispés, le corps prêt à réagir.
- **Inquiet** : Dans l'attente, on se demande comment ça va tourner.
- **Mal à l'aise** : Pas bien dans la situation, quelque chose cloche.

#### Sérénité (7)

- **À l'aise** : Bien dans la situation, rien ne gêne.
- **Bien** : Ça va, tout simplement.
- **Pensif** : Absorbé par ses pensées, calmement, sans qu'elles tournent en rond.
- **Équilibré** : Chaque chose à sa place, ni trop ni trop peu.
- **Solide** : D'aplomb, sur des bases qui tiennent.
- **Insouciant** : L'esprit léger, sans aucun souci en tête.
- **Soulagé** : Ce qui pesait ou faisait mal vient de s'arrêter.

#### Sans famille (2)

- **Fatigué** : Le corps ou la tête demandent du repos.
- **Épuisé** : À bout de forces, même les petites choses coûtent.

## 2026-11-03 : v10.0.0, des exercices pour chaque moment

Source : une recherche sur Headspace, demandée par l'utilisateur après la v9, dont il a retenu cinq pistes d'un coup (A à E), et ses deux retours sur la carte de la v9. Spec : `docs/superpowers/specs/2026-10-30-carnet-v10-design.md`, qui fait foi, avec son §14 (précisions après relecture). Plan : `docs/superpowers/plans/2026-10-30-carnet-v10.md`, en 9 tâches, une par commit, chacune relue puis corrigée. Version 10.0.0, à publier en une fois, avec l'accord de l'utilisateur.

La base reste en `DB_VERSION` 6 et la sauvegarde au `FORMAT_VERSION` 7 : ni magasin, ni champ, ni origine de séance nouveaux. Les favoris sont une méta (`docs/format-sauvegarde.md`) ; « Reprendre », les durées retenues et les réglages des minuteurs et des sons restent sur l'appareil. Les exercices et le vocabulaire figé (roue, `declencheur`, `dessous`) gardent leurs identifiants et leurs libellés.

### Décisions de l'utilisateur (spec §2, 30/10)

- **Les pistes A à E, d'un coup.**
- **La carte des émotions** : pendant qu'on la fait glisser, le mot qui passe au milieu de l'écran grossit « comme si on appuyait dessus », ses voisins un peu, puis il reprend sa taille. Toucher reste le seul geste qui enregistre : glisser n'écrit jamais rien. Des cercles : pas de forme propre à chaque émotion.
- **La police** : « Utilise la police iPhone ». La police système partout, carte des émotions comprise.
- **A. Moment difficile** : quatre boutons en haut, Panique, Colère, Trop-plein, Réveil la nuit, chacun un seul exercice court ; la respiration, « Une chose à la fois » et Mon plan restent en dessous.
- **C. Après une émotion notée** : deux ou trois exercices sur une ligne discrète, pour toutes les couleurs.
- **D. Bien-être** : « Reprendre » et les favoris en tête, puis quatre entrées : Me calmer vite, Dormir ou me rendormir, Me concentrer, Programme. Levé en v11 : une cinquième entrée, Mes refuges, après le Programme (voir l'entrée v11.0.0, « Règles levées ou changées »).
- **E. Sons de fond fabriqués par l'iPhone** (bruit brun, bruit rose, vagues, pluie douce) : rien à télécharger.

### Appels du concepteur, à vérifier (spec §13 et §14)

Spec §13 :
1. Pas de choix de durée pour les exercices de crise.
2. Durée au choix (1, 3 ou 5 min) seulement pour le soupir, l'expiration longue et le noting ; les minuteurs et les sons ont leurs propres durées.
3. La cohérence cardiaque quitte l'accueil de Bien-être pour « Me calmer vite ».
4. Les favoris sont dans la méta, donc dans la sauvegarde ; « Reprendre » et les durées restent sur l'appareil. Une écriture de favori ne compte pas comme une saisie.
5. Un exercice du Programme relancé ailleurs (favori, « Reprendre ») ne date rien : seul le Programme écrit « Faite le ».
6. La table « Pour ce moment : » (plus bas, à relire), dont « Savourer » pour le jaune et le vert.
7. Après un exercice lancé depuis l'écran 3, pas de message « notée » ; la séance garde l'origine `bien-etre`, le format ne change pas. L'Analyse « Autour du Bien-être » compte donc ces séances, avec l'émotion qui les précède.
8. Le minuteur silencieux est une séance ; le minuteur de concentration et les sons de fond n'en sont pas.
9. Les sons de fond jouent en session `playback` pour continuer écran verrouillé (le son joue aussi en mode silencieux et met la musique en pause : l'écran le dit en une ligne), ce qui reste à vérifier par le Diagnostic.
10. Mouvement réduit : la lentille ne suit pas le glissement, seul le mot touché prend sa taille.

Spec §14 :
- **§14.1, les sons vivent sur leur écran** : un écran plein, sans état audio global ni indicateur ailleurs. Quitter l'écran (« Fermer », retour) arrête le son, en fondu court. Verrouiller l'iPhone ou passer à une autre app ne le quitte pas, et le retour à Aujourd'hui après 30 min d'absence ne s'y applique pas.
- **§14.2, une seule version** : `playback`, sans garder l'écran allumé, et l'entrée « Son de fond, écran verrouillé » du Diagnostic. Si le son s'arrête au verrouillage, un correctif 10.0.1 passera à l'écran noir gardé allumé pendant la minuterie : pas de double comportement construit d'avance.
- **§14.3, les deux minuteurs** : le silencieux se comporte comme le lecteur (écran gardé allumé, pause page cachée, session `ambient`). Celui de concentration calcule son heure de fin une fois, au départ, à l'horloge murale : écran gardé allumé, session `ambient`, pas de pause. Si Carnet n'est plus à l'écran à la fin, le bol ne sonne pas, et l'écran dit au retour « Le temps est passé. », sans chiffre.
- **§14.4, épingle, favoris et « Reprendre »** : l'épingle est sur chaque ligne des quatre entrées et sur l'écran de départ de tout élément de Bien-être (Programme et Savourer compris, minuteurs et sons aussi). « Reprendre » retient le dernier élément lancé, d'où qu'il vienne sauf Moment difficile : entrées, favoris, Programme, ligne « Pour ce moment : ». **Dérogation au §14.4**, qui dit que « le bouton lecture d'un favori ou de « Reprendre » ouvre l'écran de départ de l'élément » : pour un exercice et la cohérence, ce bouton démarre aussitôt, depuis le début, sans passer par l'écran « avant » (choix de la tâche 7, appuyé sur le §3 : « en un toucher »). Les minuteurs et les sons ouvrent bien leur écran. C'est à trancher : « En attente de l'utilisateur ».
- **§14.5, un toucher démarre** : toucher Panique démarre l'exercice aussitôt, puisque c'est l'utilisateur qui le demande. Le son et la voix suivent Réglages › Moment difficile : le « Signal sonore » existant vaut aussi pour ces exercices (un repère discret à chaque changement d'étape, rien d'autre), « Lire les consignes à voix haute » s'y ajoute, éteint au départ. En pause, on peut les changer pour cette fois. « Réveil la nuit » ignore le signal : seule la voix peut y parler.

### Règles levées ou changées

- **Des séances hors du Programme.** En v8, « les exercices ne se lancent plus que depuis le Programme ». La v10 lève cette règle : tout exercice se lance aussi depuis une entrée, un favori, « Reprendre » ou « Pour ce moment : », à l'adresse `#/exercice/<id>`. La séance n'y porte pas `programme` et ne date rien. Le test qui verrouillait l'absence de cette adresse est mis à jour. Le Programme lui-même ne change ni de semaine ni de séance.
- **L'écran Moment difficile défile.** Les quatre boutons sont en tête, à l'écran sans défiler au texte normal, au-dessus de la respiration. « Une chose à la fois » et Mon plan peuvent passer plus bas, et le pied « Noter un épisode » reste à sa place.
- **Les sons de fond ne se mettent pas en pause page cachée.** La pause du lecteur (v8, « Arrière-plan, écran verrouillé, page cachée ») vaut toujours pour les exercices, de crise ou non, et pour le minuteur silencieux. Un son de fond, lui, continue : c'est ce qu'on lui demande la nuit. Sa minuterie et son fondu sont programmés d'avance sur l'horloge audio, le JavaScript étant suspendu.
- **Le minuteur de concentration continue page cachée.** C'est un outil de travail : le temps passe, le bol seulement si Carnet est à l'écran.
- **Rien ne joue seul en pleine crise (v8), précisé.** La règle tient : son éteint au départ, session `ambient`. Un toucher sur un des quatre boutons démarre l'exercice parce qu'il le demande ; ouvert autrement (par son adresse), il attend « Commencer ».
- **Le « Signal sonore » de Réglages › Moment difficile** ne parlait que de la cohérence cardiaque ; il vaut aussi pour les exercices courts, comme le dit son texte d'aide.
- **La cohérence, la séance qui vient et la carte Programme** quittent l'accueil de Bien-être : voir « Bien-être par besoin », plus bas.

### Identifiants (plan)

- **Exercices ajoutés à la fin de `EXERCICES`**, dans cet ordre : `soupir`, `expiration-longue`, `noting`, `ancrage-court`, `scan-court`, `savourer`, `panique`, `colere`, `trop-plein`, `reveil-nuit`.
- **Éléments de Bien-être hors `EXERCICES`** : `coherence` (existant), `minuteur`, `concentration`, `sons-de-fond`.
- **Routes** : `#/crise/:id` (onglet Aujourd'hui) ; `#/bien-etre/calmer`, `#/bien-etre/dormir`, `#/bien-etre/concentrer`, `#/exercice/:id`, `#/minuteur`, `#/concentration`, `#/sons` (onglet Bien-être). Les routes existantes ne changent pas.
- **Méta** : `favorisBienEtre` ; `respiration` gagne `voix`.
- **Sur l'appareil**, écrit seulement quand la valeur change : `carnet:bien-etre:dernier`, `carnet:duree:<id>`, `carnet:minuteur`, `carnet:concentration`, `carnet:sons`.
- **Séances** : `exercice` vaut l'identifiant ci-dessus, `minuteur` pour le minuteur silencieux ; `origine` vaut `moment-difficile` pour les exercices de crise, `bien-etre` pour le reste.

### Une seule police (tâche 1)

- **New York (`ui-serif`) disparaît de `public/`**, commentaires compris : `--police-serif` est retiré, et ses sept usages passent à la police système, en gras 700.
- **La largeur de 126 des libellés des quatre bulles est gardée** : « Énergie basse » demande 109 en police système, le corps n'est pas réduit au texte normal, et chaque ligne tient encore sur une ligne à 19 px.

### La carte suit le glissement (tâche 2)

- **Le mot du milieu** se calcule sur les places régulières (`motDuMilieu`, `ui/carte-geometrie.js`) ; l'hystérésis est de 15 % du pas (appel du constructeur, spec §12), et l'égalité entre quatre mots va au plus haut, puis au plus à gauche.
- **Technique** (spec §12) : un écouteur de défilement passif et une pose par image au plus, seulement quand le centre change, par CSSOM, sans rendu des 144 bulles. La transition reste celle de la v9, 450 ms.
- **Un toucher choisit le mot sous le doigt quand il se pose**, et il est ignoré si un autre le remplace quand il se lève : jamais un voisin venu se placer là (point de vigilance 1).
- **Pendant un recentrage doux**, la lentille reste sur le mot touché ; seul un défilement qui prend la main la libère, ou 1,2 s. Un second toucher, que la garde ignore, ne la fait pas repasser par les mots croisés.
- **À l'ouverture**, la lentille se pose aussi sur le mot du milieu, et les mots du rang 12 du rouge et du jaune ne passent toujours pas sous le voile et les boutons. Deux tests de la v9 suivent cette lentille posée à l'ouverture.

### Le contenu : exercices, souffle, propositions, favoris, entrées (tâche 3)

- **10 exercices ajoutés à la fin de `EXERCICES`** (les 16 identifiants d'avant ne bougent pas) : six pour Bien-être et l'écran 3, puis les quatre de Moment difficile. Ils n'entrent pas dans le Programme, qui ne change pas.
- **Le soupir** : le souffle gagne un temps, `inspi2` (absent, il vaut 0 : les souffles d'avant la v10 ne changent pas ; sinon 3 s au plus), avec la phase `inspire-encore` et le mot « Encore un peu ». Le disque, le mot et le son le suivent.
- **Durée au choix** (1, 3 ou 5 min) : l'étape marquée `repete` s'allonge ou se raccourcit, en cycles entiers si elle est rythmée, et l'arrivée et la fin ne changent pas. **3 min au départ**, tant que rien n'est retenu. Le temps des étapes fixes (27 s pour le soupir, 30 s pour les deux autres) est choisi pour que tout tombe juste à 3 min, et pour qu'à 1 min, la durée qu'on choisit quand on est pressé, l'étape qui se répète garde au moins la moitié du temps : 4 soupirs (36 s sur 63), 3 longues expirations (30 s sur 60), 30 s sur 60 pour le noting. Aucune étape ne répète la posture : l'écran « avant » dit déjà « là où tu es ». L'expiration longue et le noting font exactement 1, 3 et 5 min ; le soupir, en cycles de 9 s, fait 63 s, 180 s et 297 s.
- **Les exercices de Moment difficile ont des étapes rythmées** (trois soupirs, longues expirations) : le disque et le mot de la phase y guident, sans son de souffle. Ils font 2 min, 3 pour « Réveil la nuit ». Chacun dit qu'on peut bouger et passer une étape : le bouton « Suivant » du lecteur le permet déjà.
- **« Poser l'attention » n'est pas écrit** : « attention » est un mot interdit de l'app (`tests/aides/mots-interdits.js`). « Réveil la nuit » dit « Sens tes pieds. », et ne parle pas de sommeil (liste `PROMESSES`).
- **`voix`** s'ajoute à la méta `respiration` (booléen, faux au départ) : une méta écrite avant la v10 reste valide. L'interrupteur est dans Réglages › Moment difficile.
- **Favoris** : `normaliserFavoris` ignore un identifiant inconnu, un doublon et ce qui n'est pas une liste ; rien n'est tiré de la liste, aucun nombre. `basculerFavori` n'ajoute pas un identifiant inconnu.
- **Trois modules nouveaux dans `domain/`** : `propositions.js`, `favoris.js`, `entrees-bien-etre.js`. Purs, ils portent la table, les favoris et les entrées.

**La table « Pour ce moment : »** (spec §8), à relire, dans `domain/propositions.js` :

| zone | exercices proposés |
|---|---|
| rouge | Le soupir · Ancrage court · Expiration longue |
| jaune | Savourer · Noter ce qui passe |
| bleu | Scan court · Expiration longue · Noter ce qui passe |
| vert | Savourer · Expiration longue |

### Le lecteur (tâche 4)

- **Un seul lecteur, deux modes** : `bien-etre` (comme avant) et `crise` : ni anneau, ni « il reste », ni bols, ni souffle sonore, ni « Noter mon émotion », ni épingle. La séance prend l'origine `moment-difficile`.
- **Le toucher prépare le son et la voix sans bruit** (session `ambient`, parole muette) ; le réglage de la méta se lit après lui, et le lecteur laisse le son se rendormir s'il ne le demande pas. La voix garde la session `ambient` en crise, le signal éteint et la nuit comprise.
- **Noting** : un toucher fait briller une étiquette 600 ms ; rien n'est écrit, et le temps avance seul.
- **« Réveil la nuit »** : le fond noir des écrans de l'émotion, dans les deux thèmes, mais rien n'y éclaire la chambre : texte gris, 4,5:1 au moins, teinte éteinte. Dans Bien-être, il suit les réglages du lecteur (spec §7.2) ; en crise, il reste muet sauf la voix.
- **Le pied du lecteur** : « Précédent » et « Suivant » à parts égales tant que le mot tient, puis l'un sous l'autre : « Suivant » ne sort plus de l'écran à 33 px.
- **L'aperçu d'import** nomme les exercices épinglés ; une liste vide n'annonce rien à remplacer.

### Moment difficile par état (tâche 5)

- **`#/crise/:id`** n'ouvre que l'un des quatre exercices ; une autre valeur, un autre exercice compris, ramène à Moment difficile. Le lecteur revient à Moment difficile à la fin, et le bouton touché n'est pas une donnée.
- **« Lire les consignes à voix haute »** est sous « Signal sonore », et absent sans voix française. La cohérence cardiaque ne lit rien à voix haute : un test l'épingle, et le texte d'aide le dit (« et la voix pour eux seuls »).
- **Une respiration en cours, quittée par un de ces touchers**, garde le son éveillé pour l'exercice qui s'ouvre.
- **En très grand texte**, « Commencer » et « Recommencer » restent dans leur carte : leur texte se borne à 44 px, et rien ne change jusqu'à 40 px.

### Sons de fond et minuteurs (tâche 6)

- **La recette des sons** (spec §12) : un tampon de plus de 10 s par son (13, 11, 17 et 15 s), dont la fin revient en fondu sur le début. Deux sources le jouent, une par oreille, à des vitesses à peine différentes (1 et 0,94) : la répétition ne s'entend pas. Puis des filtres et une houle lente, branchée sur les paramètres : tout tourne dans le moteur audio, sans JavaScript.
- **Volume et fondus ont chacun leur gain** : l'un ne dérange pas l'autre. Le volume bouge le son pendant le geste et n'est retenu qu'au lâcher.
- **Une minuterie finie pendant que l'app dormait** : l'écran revient à son début au retour, et un contexte interrompu ne rejoue rien.
- **Le son de fond de concentration** reprend le volume de l'écran des sons, en session `ambient`.
- **Un bol ou un souffle programmé puis coupé avant son départ** ne sort plus plus fort que joué seul : leur volume est posé tout de suite, et non à l'instant futur (mesuré dans le moteur audio de WebKit).
- **Après le fondu de sortie**, le contexte dort : la session audio est rendue à iOS, et la musique peut repartir.
- **Les valeurs de départ** (rien n'est écrit tant qu'on ne les change pas) : pour les sons de fond, le bruit brun, 30 min et un volume de 0,5 ; pour le minuteur silencieux, 5 min, sans son chaque minute ; pour la concentration, 25 min, sans son.
- **Le message « Noter mon émotion »** paraît à la fin du minuteur silencieux, si la séance est notée, et reste 6 s, comme à la fin du lecteur. La règle de la v7 le permet : il paraît dans Bien-être, une fois une séance notée. La concentration et les sons, qui ne sont pas des séances, n'en ont pas.

### Bien-être par besoin (tâche 7)

- **La reprise du Programme en un toucher et la séance qui vient sont retirées** : l'accueil ne pousse aucune séance, et les entrées gardent des places fixes (spec §7.1). `suivante` et `derniereFaite` quittent `domain/programme.js`, avec leurs tests ; `faitesLe` et `texteFaite` restent pour « Faite le ». Le Programme se prend désormais en trois touchers : l'entrée Programme, la séance, « Commencer ». « Reprendre » relance la dernière séance lancée, sans la dater : seul l'écran Programme écrit `programme`.
- **La cohérence cardiaque quitte l'accueil pour « Me calmer vite »** (spec §7.1), et ses puces de durée et de rythme pour son écran « avant », où elles se règlent au même endroit que Moment difficile. Les mentions de « la carte de la cohérence » dans l'entrée v8 se lisent désormais « la cohérence de Me calmer vite » : elle ne date toujours rien dans le Programme.
- **Une ligne a deux gestes** : le bouton lecture démarre aussitôt, le son et la voix préparés dans ce toucher ; le reste de la ligne ouvre l'écran « avant », qui attend « Commencer ». Les minuteurs et les sons de fond ouvrent leur écran dans les deux cas, et il attend son propre « Commencer ».
- **Ce que « Reprendre » retient** : un exercice au moment où il commence, jamais sur un coup d'œil à son écran « avant » ; un minuteur ou les sons au toucher sur leur ligne, puisque leur écran peut rester sans suite. La clé n'est écrite que si la valeur change.
- **L'épingle sur chaque ligne du Programme** : le §14.4 de la spec (« chaque ligne des quatre entrées ») prime sur « Programme inchangé » du §7.1. Elle est à côté du lien, jamais dedans ; « Faite le », la présentation et le lien ne changent pas, et il n'y a pas de bouton lecture. Si l'écran est préféré sans elle, il faudra noter ici cette dérogation au §14.4.
- **L'accueil attend les favoris** : tant qu'ils ne sont pas lus, rien sous « Reprendre ». Les entrées arrivent ensemble, à leur place, et ne sautent pas sous le doigt.
- **En très grand texte**, le bouton lecture et l'épingle passent sous leur lien, à droite. Les menus de réglage (`.puce-reglage`, depuis la v8) se bornent à leur carte : à partir de 45 px de texte, « Repères + souffle » se coupe avant le chevron, et le menu reste touchable.
- **Le contrôle global** parcourt aussi l'accueil plein et une épingle allumée, sur le fond de sa teinte et sur le noir de « Réveil la nuit » : son dessin garde au moins 3:1, en clair et en sombre.

### « Pour ce moment : » après une émotion (tâche 8)

- **Où** : sur l'écran 3 d'un relevé neuf dont le mot a une zone (un relevé « vers » et un mot à soi compris), après « Ce que je faisais » et « Pour récupérer » : du texte et un contour, aucun fond, aucune couleur de zone, les mêmes dans les deux thèmes.
- **Le toucher** prépare le son et la voix, attend la fin de la file d'écriture, puis ouvre le lecteur de Bien-être, qui revient à Aujourd'hui. Le relevé est donc complet en base avant que le lecteur démarre (point de vigilance 2). Une seule fois : un second toucher ne relance rien.
- **Le délai de 3 s** n'est contrôlé qu'à l'ouverture du lecteur. Passé ce délai, ou dans une page cachée (l'iPhone verrouillé pendant l'écriture), le lecteur attend « Commencer », et sait toujours où revenir. Il ne démarre jamais seul dans une page cachée.
- **Le pied de l'écran 3 monte** à la hauteur de la flèche de l'écran 2 : pour une carte de hauteur minimale, rien du corps ne passe sous elle. Quand la carte grandit (longue définition, très grand texte), la flèche monte aussi, et c'est la garde de 350 ms qui protège d'un second toucher.

### Contrôle global (tâche 9)

- **Le test de contrôle** (`v7-controle.spec.js`) passe aussi par 27 écrans de la v10 : les quatre boutons de Moment difficile, Panique et « Réveil la nuit » (avant, étape rythmée, en pause), l'accueil de Bien-être plein, les trois listes, le soupir et le noting (avant, en cours, une étiquette touchée), les sons de fond, les deux minuteurs (avant, en cours, en pause ou le temps passé), l'écran 3 avec « Pour ce moment : » et Réglages › Moment difficile, où la voix s'ajoute : 83 écrans en tout, contre 56 en v9. Tout texte visible a au moins 4,5:1 sur son fond, en clair et en sombre, rien n'est en tirets, rien ne sort de l'écran à 390 px (au texte normal et à 23 px), et aucune violation de la CSP ne survient.
- **Sur ces 27 écrans, cinq vérifications de plus**, en clair et en sombre, avec « Réduire les animations » allumé :
  - **cibles de 44 pt** : un doigt de 44 pt visé au centre de chaque élément à toucher ne rencontre que lui. Ce test vise pour de bon, plutôt que de mesurer une boîte : l'interrupteur de 31 de haut, qui touche sur 47 par son pseudo-élément, passe, et un élément recouvert échoue ;
  - **aucun mot interdit**, dans le texte de l'écran et dans ce qu'entend VoiceOver ;
  - **aucune police à empattements**, pseudo-éléments compris ;
  - **rien de téléchargé** : aucun fichier son ni police, aucune requête vers une autre origine ;
  - **rien qui bouge** : aucune animation ni transition ne démarre en arrivant sur ces écrans, pas même une courte, finie quand le contrôle regarde (les départs sont écoutés dès le chargement), aucune n'est en cours, et le disque du souffle est à sa taille fixe.

  Chacune a été essayée sur ces écrans abîmés exprès (une cible réduite, un mot interdit, une police à empattements, un fichier son demandé, une animation) : elle échoue. Sans la règle globale du mouvement réduit (`base.css`, `tokens.css`), « rien qui bouge » échoue sur 6 écrans : le disque du souffle et « Pour ce moment ». Aucune de ces vérifications n'a trouvé de faute dans l'app.
- **Captures**, dans WebKit à 390 × 844 avec les zones sûres de l'iPhone simulées, en clair et en sombre, gardées hors du dépôt : ces écrans, Réglages › Moment difficile et le Diagnostic. Rien à corriger.
- **Version 10.0.0** (package.json, precache).
- **CLAUDE.md** ne change pas : aucune règle ne bouge.

### Relecture finale (trois relecteurs : écrans, données, règles)

- **Les interrupteurs de Réglages** : la zone de toucher de 47 pt n'existait que dans le lecteur. Elle vaut pour tout interrupteur d'une rangée, et Réglages › Moment difficile entre dans le contrôle des 44 pt.
- **Le mot de phase en très grand texte** : à 47 et 53 px, « Encore un peu » passait sur deux lignes, et l'anneau descendait de 82 à 93 pt, puis remontait, à chaque cycle du soupir. Son corps se borne à 54 px : une ligne, un anneau immobile, et rien ne change jusqu'à 40 px.
- **Les étiquettes du noting** passent l'une sous l'autre au-delà de 40 px : « Pensée » et « Émotion » étaient coupés au milieu du mot, sans rien déborder de côté.
- **Les libellés des quatre bulles** (hérité de la v9) : leur interligne, en rem, ne suivait pas le corps réduit par `ajusterEtiquettes`. Plus le texte réglé grandissait, plus le libellé rapetissait et plus ses lignes s'écartaient, jusqu'à 16 sur 59 à 53 px. L'interligne est relatif et chaque ligne reste une ligne : 19 sur 22 à l'écran 1, de 21 à 53 px, et rien ne change à 17 et 19 px.
- **La tête d'un graphique** (hérité) : à 53 px, « 12 dernières semaines » sortait de Tes zones, et la page défilait de côté. Elle passe à la ligne.
- **Une lecture préparée qui ne démarre pas seule** (l'écriture de l'écran 3 a passé 3 s, ou l'iPhone s'est verrouillé entre-temps) : le contexte restait éveillé et la session `playback` gardait la musique en pause, alors que rien ne jouait. Le son se rendort, et « Commencer » le relance dans son toucher.
- **« Autour du Bien-être »** : la règle et la phrase de VoiceOver disaient « lancée depuis Bien-être », alors qu'une séance lancée depuis « Pour ce moment : » compte (appel 7). Elles le disent, et la ligne de la v7 est précisée.
- **Les retours après plus de 30 min** : le minuteur de concentration et le minuteur silencieux restent sur leur écran, comme les sons (§14.1). Le comportement était juste, mais seuls les sons avaient ce test, alors que c'est le cas normal d'une concentration de 45 min. Deux tests le verrouillent.
- **Trois textes** ont été reformulés : voir « En attente de l'utilisateur ». Le comportement du §14.4, et les réserves qui n'avaient été notées nulle part, y sont aussi.
- **Les journaux de version** : `docs/v6-specification.md` et `docs/design/integration.md` ont leur section v10.
- **Restes retirés** : la prop `origineSeance` du lecteur, qu'aucun appelant ne passait ; un import et un tri inutiles dans les tests. Les commentaires de `champs.js` et de `seances.js` disent que `exercice` peut valoir `minuteur`.

### Contre-relecture

- **L'Analyse et Comprendre en très grand texte** (hérité) : la relecture finale avait corrigé « 12 dernières semaines », pas le symptôme. L'Analyse défilait encore de côté à 40 px et plus : par « Tes points positifs » et sa flèche (page de 395, 445 puis 488 px pour 390), par le tableau de Tes zones (417, 479 puis 532), et, repli ouvert, par « Tous les chiffres » (« mouvement » plus large que sa demi-tuile dès 40 px, son tableau à 53 px). Comprendre défilait de même, tableau ouvert, dès 33 px (491 px sur Énergie). Le titre passe à la ligne, les tuiles passent sur une colonne à partir de 40 px, et un tableau plus large que sa carte ou son repli y défile, ses en-têtes sur une ligne (pas de coupure au milieu d'un mot : « Relevés » se couperait sur 6 lignes à 47 px). Comparaison de captures, graphiques puis tableaux ouverts : rien ne change à 17 et 23 px sur l'Analyse et les trois onglets de Comprendre, et, à 33 px, seul change le tableau d'Énergie qui débordait.
- **Ce qui défile de côté coupe ce qui dépasse** : Tes zones n'avait pas de retrait, et la queue d'un « j » en début de ligne y perdait un pixel à 33 px. Un retrait de 4, compensé par sa marge, le rend, avec l'anneau du focus. Le défilement du repli se limite pour la même raison à « Tous les chiffres » : « Tes points positifs » n'a pas de retrait non plus.
- **Les interrupteurs de Réglages › Le soir** (hérité de la v6.1) : la zone de toucher de 47 pt ne valait que pour `.ligne-interrupteur`. Ils sont dans `.ligne-champ-reglage` : à 21 pt du centre, une touche tombait sur la rangée, qui ne bascule rien. La zone vit maintenant sur le composant (`.interrupteur::after`), et tout interrupteur l'a.
- **Le contrôle des 44 pt passe par cet écran**, dans un test à lui : l'écran n'est pas de la v10, et les 27 écrans plus haut ne changent pas. Il y a relevé les flèches « Monter », à tort : deux flèches de 44 collées (de 213 à 257, de 257 à 301) se volaient le point visé à 256,5, parce que WebKit donne un point fractionnaire au pixel d'après. Les points visés tombent maintenant sur un pixel entier, du côté du centre. Il voit toujours : une flèche de 42 et un interrupteur sans sa zone échouent, dans le test lui-même.
- **Un test de plus** : l'Analyse et Comprendre, tous les replis et tous les tableaux ouverts, de 33 à 53 px, ne débordent nulle part et aucune carte n'y défile en hauteur. Il échoue sur le CSS d'avant.
- **Les écrans hérités qui débordent encore** ne sont pas corrigés : voir « En attente de l'utilisateur ».

### En attente de l'utilisateur

- **Les exercices à relire** (plus bas) et **la table « Pour ce moment : »** (plus haut). Un texte se corrige dans `public/js/domain/exercices.js`, la table dans `public/js/domain/propositions.js`.
- **Trois textes reformulés à la relecture finale**, à relire d'abord. Ancrage court, étape 1 : « Si un sens ne répond pas, passe au suivant. » devient « Si tu ne trouves rien pour un sens, passe au suivant. » (un sens ne « répond » pas). Savourer, étape 6 : « Garde ça encore quelques souffles » devient « Reste avec ce moment encore quelques souffles » (« ça » ne désignait rien de précis). Trop-plein, description : « une pression » devient « les mains qui appuient » (« une pression » peut se lire comme une pression psychologique). Les durées ne changent pas.
- **Le bouton lecture d'un favori ou de « Reprendre »** (dérogation au §14.4 de la spec, voir « Appels du concepteur ») : il démarre aussitôt un exercice ou la cohérence, en un toucher. L'autre lecture possible, celle du §14.4 : il ouvrirait l'écran « avant », où se règlent le son et la durée, et il faudrait un toucher de plus. Le cas à juger : « Réveil la nuit » épinglé, lancé à 3 h, où le bol et le souffle partent sans passer par cet écran. Pour changer : `lancerElement` (`ui/composants/ligne-element.js`) et `ui/ecrans/bien-etre.js`.
- **La fin de « Réveil la nuit » en thème clair** : le fond reste noir jusqu'à « Fin de l'exercice. », puis l'écran revient 6 s plus tard à Moment difficile, en clair, en pleine nuit. À juger la nuit.
- **Les quatre boutons de Moment difficile en thème sombre** (réserve de la tâche 5) : à la couleur du parcours (`-fill`), ils restent lumineux, même en thème sombre. À juger la nuit, avec le point d'avant.
- **L'épingle sur les lignes du Programme**, si l'écran est préféré sans elle (« Bien-être par besoin »).
- **Des écrans hérités sortent de l'écran en très grand texte**, à décider : ils ne sont pas corrigés dans la v10. Ce n'est pas une régression : aucun n'est un écran de la v10, et aucune règle en cause ne change en v10. Le plus gênant, **l'étape 1 de l'Épisode** : dès 33 px, 6 pastilles sur 13 sortent de l'écran (bord droit à 425 px pour 390, 498 à 40 px, 634 à 53 px), et son corps ne défile pas de côté : elles ne s'atteignent pas. Ailleurs, la page défile de côté, et tout s'atteint. À 47 puis 53 px, page pour 390 : Aujourd'hui 449 et 496, Rendez-vous 418 et 462, Traitement 431 et 479, Soins › Traitement 454 et 506, Vue soignants 418 et 462. À 53 px seulement : Réglages 400, Rappels 408. Dès 40 px, de quelques pixels : Aujourd'hui 395, Soins › Traitement 394. En cause : `button.pastille`, `.libelle-choix` et `.rubrique-sous`, entre autres. La recette le dit aussi (`docs/recette-iphone.md`, « Design »).
- **Les points en attente de la v7, de la v8 et de la v9 restent ouverts** (le soir avec les zones sûres, « Durée › » en deux touchers, Nuit par nuit sur l'A4, les deux titres voisins de Comprendre › Énergie, l'énergie déduite du rang du mot, le relevé « vers » dont le mot est effacé).
- **Hors de la v10** (spec §3) : les pistes F (prévenir avant que la voix revienne, « Ma voix » enregistrée) et G (« À essayer d'ici le prochain rendez-vous », amorces de note), et la barre d'état noire au-dessus des écrans de l'émotion, qui attend le retour de l'utilisateur sur l'iPhone.

### À essayer sur l'iPhone

Le détail, à cocher, est dans `docs/recette-iphone.md`, « v10 ».

- **Le son de fond écran verrouillé**, d'abord par l'entrée du Diagnostic. C'est la seule inconnue technique de la v10 : si le son s'arrête, un correctif 10.0.1 (spec §14.2).
- **La lentille de la carte pendant l'élan** : sa fluidité sur l'iPhone 13 Pro, et un toucher juste après.
- **« Réveil la nuit » la nuit** : assez sombre, assez lisible, et l'écran qui reste allumé. En thème clair, la barre d'état ne doit pas faire de bande claire au-dessus du noir : `theme-color` n'y change pas, et WebKit sous Playwright n'a pas de barre d'état, ce qui reste donc à constater. Si la bande existe, passer `theme-color` à `#000000` tant qu'un `CadreParcours` `noir` est ouvert, et le rétablir à la sortie (la piste notée pour les écrans de l'émotion en v9, qui restent hors de la v10). Levé en v13 (17/12) : `theme-color` prend le fond de l'écran tant qu'il est ouvert (`useBarreEtat`, voir l'entrée v13.0.0, « Défauts mineurs corrigés (17/12) ») ; reste à voir sur l'iPhone.
- **Le minuteur de concentration** après un passage en arrière-plan, et l'écran gardé allumé des deux minuteurs.

### Exercices à relire (titres et étapes)

Écrits pour Carnet, à relire par l'utilisateur : une consigne par écran, phrases courtes, tutoiement, ton neutre, aucune promesse d'effet ni conseil de santé. Ce sont des techniques communes : aucun texte, aucun nom de séance n'est repris d'une autre app. Un texte se corrige dans `public/js/domain/exercices.js` ; les identifiants ne changent pas.

#### Le soupir (1, 3 ou 5 min, `soupir`)

Une inspiration, une petite en plus, une longue expiration. Posture : là où tu es.

1. Inspire par le nez. Puis une petite inspiration en plus, sans expirer entre les deux. *(8 s)*
2. Expire longuement par la bouche, jusqu'au bout, sans forcer. *(8 s)*
3. Inspire, encore un peu, puis expire longuement. Sans forcer. *(153 s)* : l'étape qui s'allonge ou se raccourcit, ici à 3 min (36 s à 1 min, 270 s à 5 min).
4. Laisse ta respiration redevenir libre. *(5 s)*
5. Reprends ce que tu faisais quand tu veux. *(6 s)*

#### Expiration longue (1, 3 ou 5 min, `expiration-longue`)

Inspirer sur quatre temps, expirer sur six. Posture : là où tu es.

1. Inspire par le nez, sur quatre temps. *(8 s)*
2. Expire par la bouche, sur six temps, sans forcer. *(10 s)*
3. Inspire, quatre temps. Expire, six temps. Sans forcer. *(150 s)* : l'étape qui s'allonge ou se raccourcit, ici à 3 min (30 s à 1 min, 270 s à 5 min).
4. Laisse ta respiration redevenir libre. *(6 s)*
5. Reprends ce que tu faisais quand tu veux. *(6 s)*

#### Noter ce qui passe (1, 3 ou 5 min, `noting`)

Toucher l'étiquette de ce qui passe, puis revenir au souffle. Posture : là où tu es.

1. Sens l'air qui entre et qui sort, sans rien changer. *(7 s)*
2. Quelque chose passe ? Une pensée, le corps, un son, une émotion. *(9 s)*
3. Touche l'étiquette de ce qui passe, puis reviens au souffle. Rien n'est gardé. *(150 s)* : l'étape qui s'allonge ou se raccourcit, ici à 3 min (30 s à 1 min, 270 s à 5 min), avec les étiquettes Pensée, Corps, Son, Émotion.
4. Laisse les étiquettes. Sens encore une fois l'air qui entre et qui sort. *(8 s)*
5. Reprends ce que tu faisais quand tu veux. *(6 s)*

#### Ancrage court (2 min, `ancrage-court`)

Trois choses vues, deux sons, une chose touchée. Posture : là où tu es.

1. Garde les yeux ouverts. Si tu ne trouves rien pour un sens, passe au suivant. *(10 s)*
2. Nomme trois choses que tu vois. *(35 s)*
3. Nomme deux sons que tu entends. *(30 s)*
4. Nomme une chose que tu touches. Touche-la si tu veux. *(25 s)*
5. Respire une fois, lentement. *(10 s)*
6. Reprends ce que tu faisais quand tu veux. *(10 s)*

#### Scan court (3 min, `scan-court`)

Les pieds, les mains, le ventre, les épaules, la mâchoire. Posture : assis ou allongé.

1. Installe-toi assis ou allongé. Les yeux ouverts ou fermés, les deux vont. *(15 s)*
2. Tes pieds : remarque ce qui est là. « Rien de spécial » est une réponse normale. *(30 s)*
3. Tes mains : les doigts, les paumes. *(30 s)*
4. Ton ventre, qui bouge avec la respiration. *(30 s)*
5. Tes épaules : hautes ou basses, sans rien changer. *(30 s)*
6. Ta mâchoire. Si elle est serrée, laisse les dents se séparer un peu. *(30 s)*
7. Bouge les doigts. Reprends ce que tu faisais quand tu veux. *(15 s)*

#### Savourer (2 min, `savourer`)

Remarquer trois détails de ce moment, et où il se sent dans le corps. Posture : là où tu es.

1. Reste là où tu es, les yeux ouverts. *(10 s)*
2. Remarque un détail de ce moment : une lumière, un son, une matière. *(25 s)*
3. Remarque un deuxième détail. *(20 s)*
4. Remarque un troisième détail. *(20 s)*
5. Où ce moment se sent-il dans ton corps ? La poitrine, le ventre, les mains, ou nulle part. *(20 s)*
6. Reste avec ce moment encore quelques souffles, sans rien y changer. *(15 s)*
7. Reprends ce que tu faisais quand tu veux. *(10 s)*

#### Panique (2 min, `panique`)

Les pieds au sol, trois soupirs, ce qu'il y a autour de toi. Posture : là où tu es.

1. Pose les pieds bien à plat et appuie. Tu peux bouger, ou passer une étape, quand tu veux. *(12 s)*
2. Trois soupirs : inspire, une petite inspiration en plus, une longue expiration. *(27 s)*
3. Regarde autour de toi. Nomme trois choses que tu vois. *(20 s)*
4. Nomme deux sons que tu entends. *(18 s)*
5. Touche une chose près de toi. Nomme-la. *(12 s)*
6. Encore deux longues expirations : inspire, puis souffle lentement. *(20 s)*
7. Reste là, ou bouge, comme tu veux. *(11 s)*

#### Colère (2 min, `colere`)

S'éloigner, serrer les poings puis relâcher, expirer longuement. Posture : debout ou en marchant.

1. Éloigne-toi si tu peux. Sinon, tourne-toi. Marcher, bouger ou passer une étape est permis tout du long. *(15 s)*
2. Serre les poings fort, cinq secondes. *(8 s)*
3. Relâche. Ouvre les mains. *(7 s)*
4. Serre encore, cinq secondes. *(8 s)*
5. Relâche. Ouvre les mains. *(7 s)*
6. Une dernière fois : serre, cinq secondes. *(8 s)*
7. Relâche tout. Secoue les mains si tu veux. *(7 s)*
8. Longues expirations : inspire, puis souffle lentement par la bouche. *(40 s)*
9. Marche, ou reste là, comme tu veux. *(15 s)*
10. Reprends quand tu veux. *(5 s)*

#### Trop-plein (2 min, `trop-plein`)

Moins de choses qui entrent, les mains qui appuient, de longues expirations. Posture : là où tu es.

1. Regarde un seul point devant toi : un mur, le sol, un objet. Tu peux bouger, ou passer une étape. *(20 s)*
2. Couvre-toi les oreilles si le bruit est de trop. *(12 s)*
3. Croise les bras et serre. Ou pose les mains à plat, sur la poitrine ou les cuisses. *(15 s)*
4. Appuie un peu plus fort. Garde cette pression. *(13 s)*
5. Longues expirations : inspire, puis souffle lentement. *(30 s)*
6. Reste là. Il n'y a rien à faire. *(25 s)*
7. Reprends quand tu veux. *(5 s)*

#### Réveil la nuit (3 min, `reveil-nuit`)

Une expiration longue, puis le corps, des pieds à la mâchoire. Posture : allongé. Écran noir ; dans Moment difficile, muet sauf la voix ; dans Bien-être, les réglages du lecteur.

1. Reste là où tu es, allongé. Tu peux bouger, ou passer une étape. *(10 s)*
2. Inspire sur quatre temps. Expire sur six temps, sans forcer. *(50 s)*
3. Sens tes pieds. *(20 s)*
4. Sens tes mains. *(20 s)*
5. Sens ton ventre, qui monte et qui descend. *(20 s)*
6. Sens tes épaules, là où elles touchent le lit. *(20 s)*
7. Sens ta mâchoire. Les dents peuvent se séparer un peu. *(20 s)*
8. Reste là. Il n'y a rien à attendre. *(20 s)*

## 2026-11-07 : le nom Emozio

Choix de l'utilisateur le 07/11, pendant la construction de la v11. Le nom entre dans la v11.0.0, après la construction et ses relectures, avant la publication : une seule réinstallation sur l'iPhone, pour l'icône et pour le nom.

- **Pourquoi** : « Carnet » était banal. Il sonnait comme un devoir à remplir et ne disait pas ce qu'est l'app.
- **Ses critères** : un nom que personne n'utilise déjà, court, qui dise le thème (les émotions, le TDAH et l'autisme ; les images du refuge et de la météo intérieure), sans demander de discrétion.
- **Écartés** : « Feels », qui lui plaisait, est pris par une app de rencontre française connue ; « Emozione » est pris (un parfum, des coffrets cadeaux).
- **Emozio** : quasi libre. C'est le mot basque pour « émotion » ; aucune app ne porte ce nom, seulement une petite agence web néerlandaise (et une agence de marketing au Mexique). Prononciation : « é-mo-zio ».
- **Un nom propre, sans article** : « Emozio s'ouvre depuis l'écran d'accueil », « reviens dans Emozio ». Là où « Carnet » servait de nom commun, la phrase est réécrite plutôt que le mot remplacé : « l'ancien Carnet » devient « l'ancienne app », « un Carnet vide » « une base vide », « si Carnet est à l'écran » « si l'app est à l'écran ».

### Ce qui change : ce que l'utilisateur voit

- `index.html` (`<title>`, `apple-mobile-web-app-title`, `application-name`, le texte d'attente, le `<noscript>`) et le manifest (`name`, `short_name`) : « Emozio ». Le nom sous l'icône ne change qu'avec une nouvelle icône (spec v11 §10).
- Les textes de l'app : le guide d'installation (`?forcer-guide`), Réglages et l'import (« dossier Emozio »), l'Aide iPhone, les Rappels, le Diagnostic, Mes refuges, la page du code de Spotify, le minuteur de concentration, Réglages › Émotions, et les messages de l'import et de la base (« une sauvegarde d'Emozio », « une version plus récente d'Emozio »).
- **Les fichiers exportés** : `emozio-sauvegarde-AAAA-MM-JJ-HHMM.json` (ou `.zip`, ou `-partie-N-sur-T.zip`, et sa variante `.txt`), `emozio-consultation-AAAA-MM-JJ.pdf` (vue soignants), `emozio-test.json`, `.zip` et `.pdf` (Diagnostic). L'import ne lit jamais le nom d'un fichier : une sauvegarde `carnet-sauvegarde-…` s'importe telle quelle (`docs/format-sauvegarde.md`).
- **L'Aide iPhone, « Changer d'icône sans rien perdre »** : les 5 étapes de la spec v11 §10 suivent le nouveau nom. L'accord de l'utilisateur prime sur le « mot pour mot » de la spec pour ce seul nom : le nom « Emozio » se vérifie avec l'icône (étapes 1 et 3), « l'ancienne app » et « la nouvelle app, Emozio » remplacent « l'ancien » et « le nouveau Carnet ». Comme avant, rien n'est supprimé avant la dernière étape.
- `.gitignore` ajoute `emozio-*.json`, `.zip`, `.pdf` et `.txt` à côté des motifs `carnet-*`, gardés pour les anciens fichiers. `CLAUDE.md` prend le nom, cite `emozio-*.zip` parmi les fichiers à ne jamais lire et dit que le nom interne reste `carnet`. `package.json` : la description commence par « Emozio ».
- La documentation vivante suit : le README, l'installation, le déploiement (« Emozio TEST »), le rappel du soir, la recette de l'iPhone, le format de sauvegarde, `docs/v6-specification.md` et `docs/design/integration.md`.

### Ce qui garde le nom interne `carnet`, et pourquoi

- **La base IndexedDB `carnet`** (`db/repository.js`, `db/migrations.js`) : renommée, l'app ouvrirait une base neuve et croirait repartir de zéro.
- **`FORMAT = 'carnet-sauvegarde'`** (`db/sauvegarde.js`) : les anciennes sauvegardes doivent rester importables, et les nouvelles gardent cet identifiant, que l'import vérifie.
- **Le préfixe de cache `carnet-` de `sw.js`** : le nettoyage des anciens caches continue de les retrouver.
- **Les clés `localStorage` `carnet:…`** (brouillons, réglages du lecteur et des minuteurs, replis, demande de connexion à Spotify en attente) et les identifiants internes (`window.__carnet` des tests, la classe `revenir-carnet`, le marqueur `carnet-test` du fichier de test du Diagnostic, jamais importé) : les renommer ferait perdre ces repères, sans rien changer à l'écran.
- **Le champ `name` de `package.json`** (`suivi-audhd`), le dépôt et le site Netlify : l'adresse ne change jamais, le stockage de l'iPhone y est lié.
- **Les traces de leur temps** gardent « Carnet » : les entrées de ce journal avant la v11, les spécifications v4 et v5, les maquettes et prompts de Claude Design, les specs et plans de `docs/superpowers/`.

### Textes à relire après la publication

- La notification du soir des Rappels (`ui/ecrans/rappel.js`, `docs/rappel-du-soir.md`) : « Le soir dans Emozio, si tu veux. », à la place de « Carnet du soir, si tu veux. ».
- Réglages › Émotions : « Revenir au texte d'Emozio ».
- Le minuteur de concentration : « Le temps restant s'affiche, et continue si tu quittes Emozio. Un bol à la fin, si l'app est à l'écran. ».
- L'Aide iPhone, « Changer d'icône sans rien perdre » : « Redémarrer l'iPhone : l'icône a peut-être changé. Si oui, et si son nom est « Emozio », c'est fini. », « Dans l'ancienne app : … », « … s'il montre la nouvelle icône et le nom « Emozio », Ajouter. … », « Ouvrir la nouvelle app, Emozio, qui doit être vide : … », « Ranger l'ancienne app dans un dossier, et ne plus y écrire. La supprimer plus tard, ou jamais. ».

Test : `tests/unit/nom-emozio.test.js` (le manifest et `index.html`, aucun « Carnet » à l'écran, le nom interne gardé, les fichiers en `emozio-`, l'import d'un ancien nom, `.gitignore`, `CLAUDE.md`).

## 2026-11-08 : v11.0.0, six retours après la v10

Source : les premiers retours d'usage après la v10 (04/11), puis ses réponses aux formulaires (04 et 05/11). Spec : `docs/superpowers/specs/2026-11-05-carnet-v11-design.md`, qui fait foi. Plan : `docs/superpowers/plans/2026-11-05-carnet-v11.md`, en 11 tâches, une par commit, chacune relue puis corrigée. Version 11.0.0, à publier en une fois, avec l'accord de l'utilisateur.

La sauvegarde passe au `FORMAT_VERSION` 8 (`docs/format-sauvegarde.md`). La base reste en `DB_VERSION` 6, confirmé : aucun magasin ni transformation, `gratitudes` arrive par `normaliserJournee`, et `migrations.lock.json` ne change pas. Les vocabulaires figés (roue, `declencheur`, `dessous`, clés d'`APRES_COUP`) et les 144 couleurs de la carte ne changent pas.

L'app y prend aussi son nom, **Emozio** (entrée « 2026-11-07 : le nom Emozio », plus haut) : seuls ce que l'utilisateur voit et le nom des fichiers exportés changent ; le nom interne reste `carnet`.

### Décisions de l'utilisateur (spec §2, 04 et 05/11)

- **La roue** : la durée de la nuit sur une roue couchée, dans la carte Sommeil, **toujours visible**, à la demi-heure. Il a vu le coût : le soir défile davantage. Le sport (4 tranches) et le contact humain (« Comment c'était ») ont la même roue, dans leur carte.
- **Mes gratitudes** : « les deux », ce pour quoi il est reconnaissant et à qui il dit merci, dans une carte sous « Mes points positifs », toujours visible.
- **Les épisodes** : « Relire et compléter » et « Écrire ce que j'en retiens », depuis l'Analyse. Ni « Voir les fois semblables », ni « Préparer pour le psy ».
- **Mes refuges** : sa liste de titres **et** ses playlists, dans Moment difficile et dans Bien-être, avec la **connexion à son compte Spotify**, coût affiché (une app à créer chez Spotify, la règle « zéro réseau » levée pour cela). Informé de Premium, de la reconnexion et du retour incertain sur iPhone : « Ca peut fonctionner en 5G si besoin. Et j'ai un compte premium ».
- **Les écrans de l'émotion en thème clair** : le fond passe en clair comme le reste de l'app, le mot choisi sur une capsule de sa couleur. « Réveil la nuit » reste noir dans les deux thèmes.
- **L'icône** : la piste B, « Les quatre zones ».
- **Le geste de retour** : sur les écrans à « Retour », le doigt vers la droite revient en arrière ; l'onglet des jours garde son sens ; Analyse, Bien-être, Soins et Réglages : rien. Par-dessus l'app, seulement là où l'on relit.
- **« Revenir à l'état d'avant l'import »** demande confirmation.
- **L'Export PSY** : ni les gratitudes, ni « ce que j'en retiens ».

### Appels du concepteur, à vérifier (spec §5 à §11)

1. **Les gratitudes** sont citées sous « J'ai fini pour ce soir », visibles dans l'Historique et sa recherche, et relues dans un repli fermé « Tes gratitudes » de l'Analyse : les 2 plus récentes de la semaine, avec leur jour, sans nombre. Jamais dans la vue soignants (spec §6).
2. **« Ce que j'en retiens »** reste dans l'app : ni Export PSY, ni vue soignants, ni feuille « Voir » d'En consultation, pour rester cohérent (spec §7).
3. **Trois playlists au plus** dans Mes refuges (spec §8.1).
4. **Aucun jeton gardé** : on se connecte, Emozio lit la liste des playlists, il en choisit jusqu'à 3, et le jeton est jeté. Rien à voler ni à renouveler ; chaque mise à jour repasse par la page de Spotify (spec §8.3).
5. **Le passage d'icône en pas-à-pas fixe** dans Réglages › Aide iPhone (spec §10).

### Règles levées ou changées (spec §13)

- **Le soir ne tient plus sans défiler** à 390 × 844 (P2 et P3) : les roues ajoutent environ 54 px au Sommeil et à la rangée Contact et Sport, la carte des gratitudes environ 111 px. C'est son choix. Les tests qui l'exigeaient disent maintenant « atteignable », sans être affaiblis ailleurs, et « J'ai fini pour ce soir » passe au-dessus de la bande en défilant. Les 4 `test.fail()` de la v8 sont retirés, et le Diagnostic n'a plus « Marge du soir » ni « Marge de « J'ai fini » » : **la décision ouverte de la v8 sur le soir avec les zones sûres est close**. « Durée › » en deux touchers disparaît avec la roue. Contrôlé à la tâche 11 : aucun `test.fail`, aucun « tient sans défiler » exigé du soir, aucune « Marge du soir » ne reste.
- **« Une seule zone, pas trois »** pour le texte du soir (cahier §4) : levée pour les gratitudes.
- **« Quatre entrées » de Bien-être** (v10) : cinq. **Dérogation** : Mes refuges vient après le Programme.
- **Les écrans de l'émotion noirs dans les deux thèmes** (appel du concepteur en v9) : levé. Ils suivent le thème ; en sombre, rien ne change.
- **« Zéro réseau, aucun appel sortant »** (`CLAUDE.md`, cahier §2 et §8) : levée pour la seule connexion à Spotify, à son toucher (plus bas). « Hors ligne : obligatoire » reste vrai pour tout le reste.

### L'exception réseau : la connexion à Spotify (spec §8.3)

- **Ce qui s'ouvre** : `connect-src` gagne exactement `https://accounts.spotify.com` et `https://api.spotify.com` (`netlify.toml`). `script-src`, `img-src` et le reste ne bougent pas : ni pochette, ni script de Spotify, ni lecture dans Emozio.
- **Quand** : uniquement au toucher sur « Choisir dans mon compte », dans Mes refuges. Jamais à l'ouverture de l'app ni dans Moment difficile, où l'heure d'une demande dirait à Spotify l'heure d'un moment difficile. La garde réseau des tests reste active partout ailleurs (`tests/aides/gardes.js`).
- **Comment** : la connexion PKCE de Spotify, sans secret, avec le seul droit `playlist-read-private`. Le Client ID (qui n'est pas un secret, donné le 05/11) est écrit dans `public/js/plateforme/spotify.js`, seul fichier réseau hors de `sw.js` ; `tests/unit/architecture.test.js` a une exception étroite pour ce fichier et ces deux hôtes. Un jeton n'entre jamais dans `meta` ni dans une sauvegarde, et un test le vérifie.
- **Ce que Spotify apprend** : l'usage de cette app par son compte, l'adresse d'Emozio, son adresse IP et l'heure de ces demandes. Aucune requête ne contient de donnée du journal, des émotions ou des épisodes.
- **Le risque accepté** : jusqu'ici, un script malveillant ne pouvait rien envoyer en silence. Avec cette ouverture, il pourrait écrire vers un compte Spotify. Cela suppose qu'un script hostile tourne déjà dans Emozio : `script-src` reste `'self'`, et l'app ne charge aucun script tiers.
- **`CLAUDE.md`**, ligne « Zéro réseau » : elle dit l'exception (au seul toucher, `plateforme/spotify.js` seul fichier réseau hors de `sw.js`, aucun jeton gardé, deux hôtes dans `connect-src`). Le reste de la règle ne change pas.

### Identifiants (plan)

- **Journal** : `heuresSommeil` de 4 à 10 par demi-heure (13 valeurs, bornes de la v8), `gratitudes` (texte), juste après `positifs` dans l'ordre du soir. **Épisode** : `ceQueJeRetiens` (texte, hors d'`APRES_COUP`).
- **Méta `refuges`** : `{ titres, playlists: [{ nom, lien, source }] }`, 3 playlists au plus, `source` vaut `'spotify'` ou `null`.
- **Route** : `#/refuges`, onglet Bien-être. **État d'app** : `retourSpotify`.
- **Sur l'appareil** : `carnet:spotify:attente` (`{ verifier, state, creeLe }`, jamais de jeton, oubliée après une heure), `carnet:brouillon:refuges:<champ>`.
- **Composants et classes** : `ui/composants/roue-choix.js` (`.roue-choix`, `.roue-valeur`), `.relecture` (là où le geste fait comme « Fermer »), jetons `--moment-*` (`tokens.css`). Icônes `sortie` et `musique` (`ui/icones.js`).
- **Icônes de l'app** : `icons/v11-apple-touch-icon.png`, `v11-icone-192.png`, `v11-icone-512.png`, `v11-icone-maskable-512.png`.

### Données (tâche 1)

- Le témoin `tests/fixtures/temoins/format-7.json`, écrit par la v10.0.0 avant tout changement de format ; les témoins 1 à 6 restent identiques à l'octet. Une sauvegarde v10 s'importe en v11 sans transformation ; une sauvegarde v11 est refusée par une app plus ancienne.
- Une demi-heure s'écrit « 7 h 30 », jamais « 7,5 », partout où la durée s'affiche, l'Export PSY compris : c'est son seul changement.
- `domain/refuges.js`, pur : liens `https:`, `spotify:` et `music:` seuls, à la saisie et à la lecture d'une sauvegarde ; « ?si=… » retiré ; un lien reçu de Spotify n'est gardé que s'il vient de `open.spotify.com`, sinon il perd aussi sa source. Un nom est coupé à 200 signes, un emoji comptant pour un. Une méta abîmée ou écrite à la main est remise en forme sans erreur (point de vigilance 4).

### La roue (tâches 2 et 3)

- **Une bande de vrais boutons** (`aria-pressed`, 44 × 44 au moins), sans curseur ARIA fait main. Vide : rien de marqué, centrée sur 7 h (le milieu de la liste pour le sport et le contact), en teinte neutre, jamais la valeur de la veille. Toucher note et centre, retoucher efface. Un glissement du doigt note la valeur au centre 150 ms après l'arrêt, sans dépendre de `scrollend`.
- **Ce qui n'est pas un glissement n'écrit rien** (point de vigilance 1) : un toucher sans défilement, la page qui défile le doigt posé sur la bande, un défilement sans doigt (centrage, VoiceOver), la valeur déjà notée. Jamais de bascule. Une valeur en attente s'écrit tout de suite sur son jour, au changement de jour ou au passage en arrière-plan.
- **Le fondu des bords** épargne les deux voisines de la valeur du milieu, cibles visibles, qui gardent 4,5:1 (relecture de la tâche 2).
- **Sport et Contact** : sous Oui / Non, la durée de la première activité et l'effet du premier contact (`changerPremiereLigne`, pur). Une valeur notée sur rien de noté met Oui, un Non reste un Non. Le détail règle la durée et l'effet sur la même roue. Côte à côte, chaque valeur prend toute la bande, et la marge grise vise la valeur du milieu, celle qui se voit (relecture de la tâche 3 : elle écrivait une voisine invisible).

### Mes gratitudes (tâche 4)

- La carte, sa consigne, la dictée et l'enregistrement seul, juste sous « Mes points positifs » ; `normaliserJournee` la place juste après eux dans un ordre réglé sans elle (une app déjà installée). Réglages › Le soir : son carré à la couleur des points positifs.
- **Point de vigilance 3** : une journée qui n'a que des gratitudes n'existe pas pour l'Export PSY et la vue soignants (`sansGratitudesSeules`) : ni texte, ni ligne, ni « explosions 0 », ni date de début. Une journée qui n'a que le traitement pris garde sa ligne.
- **Correctif hérité** : « Effacer cette journée » puis « Annuler » perdait les textes du soir (points positifs, notes) : la zone vidée enregistrait ce vide en partant. L'entrée est désormais posée avec la génération.

### Revenir sur ses épisodes (tâche 5)

- Une porte « Épisodes » à côté d'« Historique », en haut de l'Analyse, qui passe dessous en grand texte. Elle ouvre l'Historique forcé sur le segment « Épisodes » : aucune liste nouvelle, un épisode en 3 touchers depuis l'onglet ; filtres et position remis à zéro venant d'un autre segment, gardés sinon.
- « Ce que j'en retiens » sous la carte Après coup de l'épisode rouvert, même ancien, même sans Après coup : sans consigne ni « facultatif », rien d'écrit à côté quand il est vide. L'écrire ne touche pas à `apresCoup.jour` : un vieil épisode ne repart pas vers l'Export PSY (prouvé à l'octet).

### Mes refuges et la connexion à Spotify (tâches 6 et 7)

- L'écran, ouvert depuis la cinquième entrée de Bien-être et depuis Réglages › Mon plan : ses titres, un par ligne, et trois playlists, chacune un nom et un lien, écrits seuls au fil de la frappe. Un lien refusé n'est pas gardé, sans message.
- Une playlist qui a un lien s'écoute d'un toucher, dans Mes refuges et dans Moment difficile, sous « Une chose à la fois » : un lien qui sort d'Emozio, avec l'icône de sortie au trait (pas le caractère ↗, compté comme emoji). Les titres rejoignent Mon plan dans Moment difficile seulement. Sans playlist ni titre, rien n'apparaît.
- Le Diagnostic, « Ouvrir une playlist », essaie trois formes du lien (`formesDuLien`) : lien web, lien web dans une nouvelle fenêtre, lien direct vers l'app, sans lien dans le rapport.
- **Le retour de Spotify** (`?code=`, `?state=`, `?error=`) est lu et retiré de l'adresse tout en haut de `main.js`, avant le guide d'installation et le retour sur Aujourd'hui. Dans l'app, la connexion se finit dans Mes refuges ; hors de l'app installée, une page montre le code à coller dans Mes refuges.
- **Point de vigilance 5** : un `state` qui ne correspond pas, un refus, un retour sans demande, 401 et 403, réseau coupé, une réponse d'une autre forme, un nom piégé, un élément `null`, un lien d'un autre hôte : aucun plantage, aucun jeton, les refuges déjà notés intacts. Réseau coupé au retour : le code est gardé dans le champ, et « Finir la connexion » le relance.
- « Retirer ces playlists » a son « Annuler », qui ne défait que le retrait : une écriture venue d'ailleurs entre-temps n'est pas remplacée.
- **Constante vide** (`SPOTIFY_CLIENT_ID`) : ni bouton ni champ de code. Le correctif 11.0.1 qui retirerait la connexion tient en ce changement.

### Les écrans de l'émotion en clair (tâche 8)

- Les écrans 1, 2 et 3, la loupe, Mon mot et un relevé rouvert passent par les jetons `--moment-*` : en clair, le gris d'Aujourd'hui et des cartes blanches, comme le prototype ; en sombre, les valeurs d'avant, et le style calculé de chaque élément est identique à celui de la v10. Les bulles ne bougent pas.
- En clair, le mot choisi s'écrit en noir sur une capsule de sa couleur, à la carte du bas et à l'écran 3. Rien n'est recalculé si le thème change, écran ouvert.
- « Réveil la nuit » garde `.ecran-noir`, seul.

### Le geste de retour (tâche 9)

- Sur un écran à « Retour », le doigt vers la droite fait comme ce bouton, au lâcher, aux seuils du changement de jour (`ecouterGlissement`). Là où l'on relit (`.relecture` : un épisode ou un symptôme rouvert, le récapitulatif de l'Après coup, un relevé rouvert), il fait comme « Fermer ». Une saisie, un exercice, un minuteur, les écrans de l'émotion et En consultation n'en ont pas.
- **Point de vigilance 2** : `touch-action: pan-y pinch-zoom` sur ces écrans et sur leurs zones qui défilent (corps des parcours, graphes de Comprendre, aperçu de l'Export PSY), sans quoi WebKit repart de `auto` à chaque zone qui défile et iOS prendrait le geste. Un graphe montré en tableau garde son défilement de côté. Le geste au doigt reste à vérifier sur l'iPhone.
- **Une page plus large que l'écran garde son défilement de côté** (relecture finale) : en très grand texte, des écrans hérités à « Retour » débordent déjà (Rendez-vous, Traitement, Soins › Traitement, la Vue soignants, Rappels), et `pan-y pinch-zoom` sur `.app` leur ôtait au doigt ce défilement : ce qui dépasse à droite ne s'atteignait plus. Une telle page porte `.deborde-de-cote` (`useDebordeDeCote`, `ui/composants/geste-retour.js`, mesuré au montage, à `resize`, à la page revue, quand la taille du texte change et quand le contenu change ; voir « Contre-relecture ») et garde `auto`. Le coût : sur ces pages, iOS peut prendre le geste de retour pour lui, comme depuis un graphe montré en tableau ; le bouton « Retour » reste. Test : `v11-geste.spec.js`, à 53 px.

### L'icône et « Revenir » (tâche 10)

- `icone.svg` reprend la piste B ; `npm run icones` rend les PNG sous des noms `v11-`, sur fond noir : plus de cadre bleu sur l'icône masquable. **Le rouge et le vert des émotions sortent ici de leurs écrans** : c'est son choix (spec §10).
- `theme-color` : `#e7eaee` en clair, `#000000` en sombre ; le manifest prend les couleurs du clair. Pas d'activation d'office d'une nouvelle version dans `sw.js`.
- Aide iPhone : « Changer d'icône sans rien perdre », les 5 étapes de la spec, mot pour mot sauf le nom Emozio et sa vérification sous l'icône (étapes 1 et 3 ; entrée « 2026-11-07 : le nom Emozio »), et ce que la copie ne garde pas. Aucune étape ne fait supprimer quoi que ce soit avant la dernière.
- « Revenir à l'état d'avant l'import » passe par une confirmation qui dit ce qui sera remplacé, lue par VoiceOver. Un import sur une base vide (`estBaseVide`) ne prend plus de copie : la ligne n'apparaît pas après le passage à la nouvelle icône.

### Contrôle global (tâche 11)

- **Le test de contrôle** (`v7-controle.spec.js`) passe aussi par 14 écrans de la v11 (`ECRANS_V11`) : le soir et ses trois roues, vides puis notées, Sport et Contact en détail, Mes gratitudes écrites ; l'Analyse et « Tes gratitudes » ouvert ; l'Historique par la porte Épisodes ; l'épisode rouvert et « Ce que j'en retiens » ; Mes refuges vide et plein ; Moment difficile avec ses playlists et ses titres ; Bien-être et ses cinq entrées ; le Diagnostic et « Ouvrir une playlist » ; la confirmation de « Revenir » ; l'Aide iPhone : 97 écrans en tout, contre 83 en v10. En clair et en sombre : contraste 4,5:1, ni tirets, aucun choix fait sans coche, aucune violation de la CSP ; rien ne sort de l'écran à 390 px, au texte par défaut et à 23 px.
- **Sur ces 14 écrans, en plus**, en clair et en sombre, avec « Réduire les animations » : cibles de 44 pt au doigt, aucun mot interdit, aucune police à empattements, rien de téléchargé ni aucune requête sortante, rien qui bouge. Sous la boîte de confirmation, seule la boîte se touche : l'écran du dessous, sous son voile, n'est pas compté (`ciblesPetites`, paramètre `racine`). Les écrans de la connexion à Spotify ont leur propre contrôle (`v11-spotify.spec.js`), à cause de sa garde réseau.
- **Le correctif que ce contrôle exigeait** (hérité de la v10) : sur le soir, la cible de « Jour précédent » perdait son bas. `.sous-jour` et sa marge de −6 px remontaient dessous : le point visé tombait sur le résumé au repos, sur « Enregistré » après un toucher. `.sous-jour` laisse passer les touchers (`pointer-events: none`), car elle n'a que du texte ; le message d'échec reste lisible.
- **Très grand texte (33 à 53)** : Mes refuges plein ne sort pas de l'écran de côté, page comprise. Le soir non plus à 33 px, en entier, page comprise. À partir de 40 px, seules les trois roues notées et la carte Mes gratitudes sont contrôlées sur le soir : le reste y déborde encore (« nuit dernière », « Télétravail », le résumé d'un relevé), à l'identique de la v10 (page de 395, 449 puis 496 px). C'est un écran hérité, hors de la v11 (spec §3), que le test ne contrôle pas à ces tailles.
- **Captures**, dans WebKit à 390 × 844, en clair et en sombre, gardées hors du dépôt : le soir (roues vides et notées, gratitudes), l'Analyse, Mes refuges, Moment difficile, Bien-être, le Diagnostic, la confirmation, l'Aide iPhone, et le soir et Mes refuges à 40 px. Rien à corriger.
- **Version 11.0.0** (package.json, precache).

### Relecture finale

Trois relectures de la v11 entière (écrans, données, règles), corrigées dans un commit, chaque correction épinglée par un test.

- **La roue : un défilement du code n'est plus un glissement** (point de vigilance 1). Retoucher la valeur notée l'effaçait, et un doigt posé sur la bande pendant son recentrage en douceur, immobile ou la page qui défile, prenait les `scroll` du code pour un geste : au lever, la valeur du milieu s'écrivait (7 h, Neutre). Seul un `scroll` reçu après que le doigt a bougé de côté (`touchmove`, plus de 6 px, plus en largeur qu'en hauteur) marque le geste ; le recentrage en douceur est ignoré jusqu'à sa cible, sauf si le doigt reprend la main ; le doigt levé sans geste, la bande revient sur sa valeur, sans rien écrire. L'aide de test `glisserRoue` pose de vrais points de contact.
- **La roue suit la taille du texte changée écran ouvert** (Centre de contrôle, sans `resize`) : en rapetissant, la fenêtre teintée montrait « 10 h ou plus » pour une nuit de 7 h 30. Un `ResizeObserver` sur la largeur de la première valeur recale la roue à l'image suivante, sans rien écrire.
- **La paire Contact et Sport a une seule fenêtre** : la bande moins 8 px de chaque côté, dans les deux roues. Celle du Sport, à la largeur de « Moins de 15 min », ne laissait que 2 px de gris (deux fins croissants), et à vide en clair un rectangle blanc sur la carte blanche. Le texte garde 6 px jusqu'au bord de la fenêtre : « Moins de 15 min » passe à la ligne, en deux lignes équilibrées, sans rien changer à la hauteur, déjà de deux lignes côte à côte.
- **Les confirmations défilent** : en très grand texte, la boîte « Revenir à l'état d'avant l'import ? » sortait de l'écran (titre coupé dès 47 px, ses deux boutons hors d'atteinte du doigt à 53 px). Le voile défile (`.voile-boite`), la boîte part du haut quand elle n'y tient plus et garde 24 px au-dessus de la barre d'accueil ; au texte par défaut, elle reste au milieu. Ses deux boutons passent l'un sous l'autre quand le mot de l'un ne tient plus dans sa moitié (« Revenir » dès 47 px), au lieu d'être coupés par la boîte. La feuille garde son voile.
- **Un texte sans espace passe à la ligne** (un lien collé, 70 signes) : dans Mon plan de Moment difficile (« Mes titres », les rubriques et les « Si… alors… »), sous « J'ai fini pour ce soir » et dans « Tes points positifs » et « Tes gratitudes » de l'Analyse, qui défilaient de côté.
- **Le défilement de côté rendu aux pages qui débordent** en très grand texte : voir « Le geste de retour (tâche 9) ».
- **Le Client ID de Spotify n'est écrit que dans `plateforme/spotify.js`** : le test unitaire le citait, et exigeait une constante remplie. Vidée (le correctif 11.0.1), la suite reste verte : vérifié avec les tests unitaires et les e2e de Mes refuges, de la connexion, des gratitudes et du contrôle global.
- **Les règles levées sont annotées** « Levé en v11 » dans leurs entrées d'origine (v6.1, v8, v9, v10), comme la v10 l'avait fait.

### Contre-relecture

Une relecture des corrections de la relecture finale. Six constats, tous vérifiés et corrigés dans un commit, chacun épinglé par un test.

- **Plus d'erreur « ResizeObserver loop » par intermittence.** `useDebordeDeCote` observait `body`, dont la hauteur suit le chargement des données : elle changeait encore après le rappel, dans la même image, et WebKit levait « ResizeObserver loop completed with undelivered notifications », une erreur de page que la garde des e2e compte (v11-refuges, « Diagnostic, Ouvrir une playlist » : 2 fois sur 40 sous charge, 4 processus en parallèle). Seul un témoin est observé : un `span` caché de l'Entete, hors flux, de 1em de large, dont la taille ne suit que celle du texte (il ne déborde jamais : 53 px au plus grand texte). Le contenu se suit par un `MutationObserver`, qui n'a pas cette boucle, et la mesure attend l'image suivante, une fois par image au plus ; `resize` et la page revue restent. Après correction : 0 sur 40 dans les mêmes conditions. Tests : `v11-geste.spec.js` (ni `body` ni `html` observés ; un débord né après l'ouverture rend le défilement de côté, et le geste revient quand il part ; les 53 px de Traitement, Rendez-vous et la Vue soignants inchangés).
- **La roue n'écrit plus le doigt posé quand il rattrape la bande en élan.** Un second glissement moins de 150 ms après le premier (le geste encore marqué) : sur l'iPhone, la bande en élan suit le doigt sans seuil, et un `scroll` reçu avant 6 px relançait la fin, qui écrivait 150 ms plus tard, le doigt encore posé (5 h 30, puis 5 h au lâcher). Le doigt posé, un `scroll` ne fait plus que marquer le geste (s'il a bougé de côté) ; la fin part du lâcher. Test : `v11-roue.spec.js`, aucune écriture avant le `touchend`, puis une seule.
- **La confirmation s'ouvre sur sa question en très grand texte.** La taille déjà réglée dans iOS, le focus initial sur « Annuler » faisait défiler le voile jusqu'en bas : à 53 px, le titre de « Revenir à l'état d'avant l'import ? » était hors de l'écran (de −402 à −143 px). Le focus ne fait plus défiler (`preventScroll`) : la boîte part du haut, VoiceOver reste sur « Annuler » et lit toujours le texte. Test : `sauvegarde.spec.js`, la boîte ouverte à 53 px.
- **Le voile d'une confirmation garde la zone sûre du haut sous le bandeau « Nouvelle version prête ».** La boîte est rendue dans `main`, où le bandeau remet `--zone-haut` à 0 ; le voile, fixe sur tout l'écran, n'avait plus que 24 px en haut, et en très grand texte la boîte passait sous l'heure. Il prend `--zone-haut-ecran`, résolue sur la racine (`tokens.css`), que le bandeau ne touche pas : les zones sûres restent lues dans `tokens.css` seulement, et les tests les simulent toujours. Le bas n'a pas changé : `--zone-bas` n'est remise à 0 nulle part. Test : `sauvegarde.spec.js`, zones simulées, bandeau affiché, au texte par défaut et à 53 px.
- **Une déclaration morte retirée** : `min-width: min(100%, max-content)` sur les boutons du pied des confirmations est invalide dans WebKit (un mot-clé intrinsèque n'est pas admis dans `min()`), donc ignorée. C'est la largeur minimale d'un élément flex (son mot le plus long) qui fait passer les boutons l'un sous l'autre ; chaque action tient en un mot. Rien ne change à l'écran : le test de la relecture finale reste vert.
- **L'éditeur de Mon plan : un « si » sans espace passe à la ligne** (défaut antérieur à la v11, de la même famille que celui de Moment difficile). Un « si » de 70 signes élargissait la ligne à 602 px pour 362, et la carte, qui coupe ce qui dépasse, rejetait « Retirer » hors de l'écran : la ligne ne se retirait plus au doigt. Test : `v11-refuges.spec.js`, rien hors de la carte, « Retirer » atteint et la ligne retirée.

### Écarts au texte de la spec

- **§8.3, « Oublier »** : le mot répond à `oubli*`, interdit (`tests/aides/mots-interdits.js`, spec §4). L'app dit « Retirer ces playlists » et « Une seule lecture : Emozio ne garde pas la connexion. ». Le filtre n'a pas changé.
- **§13, le très grand texte du soir** : le soir entier est contrôlé à 33 px ; à partir de 40 px, seul ce que la v11 y ajoute (voir « Contrôle global »).

### En attente de l'utilisateur

- **Avant d'essayer la connexion à Spotify**, de son côté, une fois :
  - vérifier l'adresse de retour inscrite dans l'app créée chez Spotify : exactement celle du site de production, `https://<site>.netlify.app/`, **barre finale comprise** (Emozio envoie l'adresse de l'app sans paramètres ni `#`) ;
  - si Spotify répond 403 (« Spotify refuse cette connexion »), s'ajouter à la liste d'utilisateurs de l'app, chez Spotify : elle reste en mode développement ;
  - préparer ses playlists dans Spotify ;
  - **jamais son mot de passe** : la connexion, c'est lui seul qui la fait, sur la page de Spotify.
- **Le correctif 11.0.1** (spec §8.5), selon ce que l'iPhone montre :
  - si ni le retour dans l'app ni le code à coller ne marchent, il retire la connexion (la constante vidée), et les liens collés restent ;
  - si le lien web s'ouvre dans une page Safari au-dessus d'Emozio plutôt que dans l'app de musique, il passe à la forme du Diagnostic qui marche mieux. La v11 sort avec le lien web.
- **Les limites assumées, à lui dire** (spec §8.5) : si iOS a fermé Emozio pendant l'écoute, il se rouvre sur Aujourd'hui ; lancer un exercice ou un son de fond peut couper la musique ; sans réseau, la connexion et l'ouverture d'une playlist ne marchent pas, mais la liste écrite et les liens notés restent lisibles ; Spotify a changé ces règles trois fois en 2026, et l'app, en mode développement, est à la merci d'un prochain changement.
- **Le passage à la nouvelle icône** (spec §10), à lui donner après la publication : les 5 étapes, aussi dans Réglages › Aide iPhone. Une icône déjà sur l'écran d'accueil ne change sans doute pas seule, et supprimer l'ancienne efface ses données : rien n'est à supprimer avant d'avoir vérifié la copie dans la nouvelle app. Dans Safari, l'ancien service worker sert encore l'ancienne page tant que l'onglet n'est pas fermé (étape 3).
- **Le nom Emozio** (entrée du 07/11) : il n'apparaît sous l'icône qu'avec la nouvelle icône (le passage ci-dessus) ; l'ancienne garde « Carnet ». Facultatif, de son côté : renommer son app dans le tableau de bord développeur de Spotify, car ce nom s'affiche sur la page d'autorisation ; renommer son dossier iCloud Drive « Carnet » en « Emozio », le nom que l'app lui donne désormais. Les anciennes sauvegardes (`carnet-sauvegarde-…`) restent importables, quel que soit leur dossier.
- **Les textes nouveaux** (plus bas) sont des propositions, à relire après la publication.
- **Les points de la v10 restent ouverts** (spec §3) : le ▶ d'un favori ou de « Reprendre », l'épingle sur les lignes du Programme, les écrans hérités qui débordent en très grand texte (le soir compris, voir plus haut), la fin de « Réveil la nuit » en thème clair, les quatre boutons de Moment difficile en sombre, les exercices et la table « Pour ce moment : » à relire. Ceux de la v7 à la v9 aussi : Nuit par nuit sur l'A4, les deux titres voisins de Comprendre › Énergie, l'énergie déduite du rang du mot, le relevé « vers » dont le mot est effacé. Le soir avec les zones sûres et « Durée › » en deux touchers sont clos (voir « Règles levées ou changées »).
- **Hors de la v11** (spec §3) : les fois semblables, la préparation pour le psy, de nouveaux filtres, le sport en minutes, un « Dit » ou un rappel sur les gratitudes, écouter de la musique dans Emozio, et ce qui a été proposé le 05/11 sans être retenu.

### À essayer sur l'iPhone

Le détail, à cocher, est dans `docs/recette-iphone.md`, « v11 » : le geste de retour au doigt, et le défilement de côté des pages qui débordent en très grand texte ; le glissement de la roue, sa fin, la page qui défile dessous, le doigt posé pendant un recentrage, la taille du texte changée au Centre de contrôle, et les Oui / Non de Contact et de Sport un cran au-dessus du texte par défaut ; le soir encore en moins de 30 s avec ses trois roues ; la connexion à Spotify et son retour ; l'ouverture d'une playlist (Diagnostic) et le retour dans Emozio ; la nouvelle icône et le passage sans perte, et la boîte « Revenir » lue par VoiceOver ; les bulles pâles au soleil et la barre du haut en clair.

### Textes nouveaux à relire après la publication

Écrits pour Emozio, d'après la spec et le plan. Un texte se corrige dans le fichier indiqué ; les identifiants ne changent pas.

- **Le soir** (`ui/ecrans/aujourdhui.js`) : la carte « Mes gratitudes », consigne « Ce pour quoi je suis reconnaissant. À qui je dis merci. ». Les roues, pour VoiceOver : « Durée de la nuit », « Durée du sport », « Comment c'était » ; dans les détails, « Activité 1 : durée », « Contact 1 : comment c'était ». Les valeurs sont celles des listes (« 4 h ou moins », « 4 h 30 », … « 10 h ou plus »).
- **L'Analyse** (`ui/ecrans/analyse.js`) : la porte « Épisodes », le repli « Tes gratitudes ».
- **L'épisode rouvert** (`ui/ecrans/parcours-fiche.js`) : « Ce que j'en retiens ».
- **Mes refuges** (`ui/ecrans/refuges.js`, `ui/composants/refuges.js`) : « Mes refuges », « Mes titres » (« Un titre par ligne. »), « Mes playlists », « Nom », « Lien », « Playlist 2 » pour une playlist sans nom ; « Choisir dans mon compte », « Une seule lecture : Emozio ne garde pas la connexion. », « Code de Spotify », « Finir la connexion », « Spotify », « Aucune playlist dans ce compte. », « Retirer ces playlists », puis « Playlists de Spotify retirées » et « Annuler » ; les échecs « La connexion n'a pas abouti. Tes liens notés restent. » et « Spotify refuse cette connexion. Tes liens notés restent. ».
- **La page du code** (`ui/ecrans/code-spotify.js`) : « Code de Spotify », « Copie ce code, reviens dans Emozio, puis colle-le dans Mes refuges. », « Copier le code », « Copié. », « La copie n'a pas marché : sélectionne le code. ».
- **Bien-être et Mon plan** : l'entrée « Mes refuges » ; dans Moment difficile, la rubrique « Mes titres » de Mon plan. L'aperçu de l'import nomme « les refuges ».
- **Le Diagnostic** (`ui/ecrans/diagnostic.js`) : « Ouvrir une playlist », « Note d'abord une playlist dans Mes refuges. », « Lien web », « Lien web, nouvelle fenêtre », « Lien direct vers l'app », « À noter : où ça s'ouvre, où on revient. ».
- **Réglages** (`ui/ecrans/reglages.js`, `ui/ecrans/aide-iphone.js`) : la confirmation « Revenir à l'état d'avant l'import ? », « Ce qui est noté ici sera remplacé par ce qu'il y avait avant l'import du … Les mémos vocaux d'avant l'import ne reviennent pas. », action « Revenir » ; l'Aide iPhone, son introduction et « Changer d'icône sans rien perdre », dont la note « La copie ne garde pas les brouillons en cours, les réglages du lecteur ni les replis ouverts. Le micro sera sans doute à réautoriser. ».

## 2026-11-09 : v12.0.0, la musique de Détente et un design simple

Source : ses retours d'usage après la v11, puis ses réponses des 08 et 09/11. Spec : `docs/superpowers/specs/2026-11-09-emozio-v12-design.md`, qui fait foi. Plan : `docs/superpowers/plans/2026-11-09-emozio-v12.md`, en 9 tâches, une par commit, chacune relue puis corrigée, construites du 09 au 13/11. Repérages et maquettes, hors dépôt : `.superpowers/v12/`. **Version 12.0.0**, à publier en une fois, avec l'accord de l'utilisateur.

La sauvegarde passe au `FORMAT_VERSION` 9 (`docs/format-sauvegarde.md`). La base reste en `DB_VERSION` 6, confirmé : les morceaux vivent dans la méta `refuges`, et `migrations.lock.json` ne change pas. Les vocabulaires figés (roue, `declencheur`, `dessous`) et les 144 couleurs de la carte ne changent pas. Le nom interne reste `carnet`.

### Décisions de l'utilisateur (spec §2, 08 et 09/11)

- **Ses retours** : écouter sa playlist « Détente » d'un toucher (« Je voulais juste pouvoir cliquer sur les musiques et que ça joue dessus »), et un design général à reprendre : l'interface du soir « froide », sans cohérence de couleurs, ni avec la carte des émotions.
- **Le lien** : toucher la carte Détente n'ouvrait rien. Au Diagnostic, seul « Lien direct vers l'app » (`spotify:playlist:ID`) ouvrait Spotify sur son iPhone. Il a refusé un correctif 11.0.1 : la correction attendait la v12.
- **« Voir les morceaux »**, la proposition acceptée telle quelle (« Oui, ça me va ») : Mes refuges devient une simple liste, Détente en haut, ses morceaux dessous, un toucher sur l'un d'eux ouvre Spotify dessus ; la liste est lue une fois à la connexion, avec « Mettre à jour la liste » ; les réglages passent dans un coin discret ; la même liste vient dans Moment difficile. Il a Spotify **Premium**, et n'utilise que Détente.
- **Le design** : il a écarté six pistes, puis trois, puis les couleurs chaudes (« Je veux quelque chose de simple et épuré et facile d'utilisation »). Ce qui gêne : « Trop de couleurs » ; il veut « une unité », sur le modèle des apps d'Apple. Les rubriques du soir qu'il utilise : « tout », donc **rien n'est replié ni caché**. La proposition finale : « Oui, on part là-dessus. » L'accent : « Vert iPhone », puis le rendu **B** parmi trois.
- **La confiance et l'estime de soi : annulées.** L'icône de la v11 est réglée chez lui : Safari gardait l'ancienne version ; il a fallu toucher « Nouvelle version prête » (le bandeau de l'app installée, qui n'existe pas dans Safari) avant « Sur l'écran d'accueil » (voir « La nouvelle version dans Safari »).

### Appels du concepteur, à relire (spec §10)

Ce sont les choix de la spec, non les siens :
1. **Le jeton** : en mémoire, 10 minutes au plus, à usage unique (la voie D, plus bas).
2. **Un choix de playlist qui échoue** ne fait rien perdre, et « Annuler » suit tout choix écrit.
3. **Les droits Spotify** : `playlist-read-collaborative` s'ajoute à `playlist-read-private`.
4. **Le vert** n'est jamais un point ni un disque ; les repères d'étapes sont à l'encre.
5. **Moment difficile** : les morceaux viennent après Mon plan.
6. **Mes refuges** : « Mettre à jour la liste » est dans les réglages ; « Mes titres » est en lecture seule sur l'écran principal.
7. **Le plafond** : 200 morceaux. **Le lien par défaut** d'un morceau : le morceau seul.
8. **Le design** : la coche gardée ; les écrans de l'émotion sans accent ; les graphiques à l'encre ; les 7 familles gardées dans l'Analyse ; `--danger` rouge ; les épisodes neutres ; la page du soir à +120 px au plus.
9. **Safari** : une nouvelle version s'applique seule hors de l'app installée, et l'aide dit de fermer l'onglet puis de rouvrir l'adresse, non de toucher le bandeau.

### Règles levées ou changées

- **La palette 2b prend fin** (« couleurs de Claude Design telles quelles », v7 ; « B5 · Couleurs » ; les couleurs de rubrique validées le 2 octobre, `docs/design/integration.md`) : plus aucune couleur par rubrique du soir ni par parcours. Les 12 couleurs du lot (lieu, sommeil, contact, sport, traitement, positifs, humeur, épisode, symptôme, difficile, énergie, explosions), la rampe `--chart-sommeil-*`, les `.teinte-*` et `--r-icone` sont retirés. L'action, les onglets, les segments et la période, en encre neutre depuis la v7, passent à l'accent vert.
- **B1 · Icônes** (v7 : toutes au trait, seul « arrêt » plein) : les 5 icônes de l'onglet actif sont pleines, comme les SF Symbols « .fill » : la forme change avec la couleur.
- **La sélection 2b** (fond `-fill` de la rubrique, texte `-on`, 600, et une coche) : l'aplat de l'accent, le texte en `--sur-accent` 600, et **la coche gardée** (« jamais la couleur seule »), contre la maquette. Le rebond `scale(1.07)` d'une pastille choisie est retiré : rien ne change de taille au toucher.
- **« Jamais de rouge ni de vert pour dire bien ou mal »** (v7) : toujours vrai. Le vert de l'accent dit « choisi » ou « agir », jamais une valeur, ni « fait », ni « réussi ».
- **`--danger`** (v7, « À confirmer ») : il reste rouge, comme sur iOS pour ce qui détruit (spec §5.2). Toujours à confirmer.
- Les règles levées sont annotées « Levé en v12 » dans leurs entrées d'origine (v7).

### Les jetons (spec §5.2 et §5.3, tâche 3)

- **La base, neutre comme iOS** (clair / sombre) : `--bg` #F2F2F7 / #000000, `--surface` #FFFFFF / #1C1C1E, `--surface-2` #EEEEF0 / #2C2C2E (un remplissage discret, jamais un choix), `--line` #C6C6C8 / #38383A (filets de 0,5 px), `--text` #000000 / #FFFFFF, `--text-2` #6C6C70 / #98989F. Ni crème ni dégradé.
- **Les jetons nouveaux** : `--barre` #F9F9F9 / #161618 (la bande du bas et les onglets) ; `--contour` #86868B / #7C7C80 (choix non faits, champs, roues : 3:1 au moins sur le fond, la carte et `--surface-2`) ; `--desactive` #C7C7CC / #48484A ; `--piste` #EEEEF0 / #111113 et `--fenetre` #FFFFFF / #48484C (la roue) ; `--donnee` #48484A / #AEAEB2 et la rampe `--donnee-1..3` (les graphiques) ; `--accent`, `--sur-accent`, `--accent-texte`.
- **Les alias gardés** : `--action` et `--action-on` valent `--accent` et `--sur-accent` ; `--fond-choix` est transparent, le contour passant par `box-shadow: inset`.
- **Les formes** : cartes au rayon 16, marge 16, grand titre 34/41 en 700, titre de section 22/28 en 700, sur-titre de 13 px en 600, en capitales, libellé d'onglet de 10 px.
- **Gardés tels quels** : `--c-emo-*`, `--c-zone-*` et leurs classes, `--danger`. `--moment-*` suivent la base en clair. `theme-color` : #F2F2F7 en clair, #000000 en sombre.

### L'accent B et sa règle de sens (spec §5.3)

- **Les valeurs** : en clair, l'aplat #1C7D36, texte et coche blancs (5,20:1), liens #1C7D36 (4,66:1 sur le fond, 5,20:1 sur la carte, 4,94:1 sur la barre) ; en sombre, l'aplat #30D158, texte noir (10,39:1), liens #30D158 (8,42:1 sur la carte). Recalculés par `jetons.test.js`.
- **Le sens** : « choisi » ou « agir », jamais une valeur. Il marque un choix fait, le bouton principal, l'onglet actif, les liens et les icônes qui ouvrent quelque chose. Les questions abordées de Soins et « Faite le… » du Programme sont à l'encre.
- **La forme** : en sombre, le vert est proche de la menthe des zones (ΔE OKLab ≈ 0,07). C'est la forme qui les sépare : l'accent n'est jamais un rond ni un point, qui appartiennent aux émotions. Un choix fait est un rectangle arrondi, avec son texte et sa coche. Seuls un bouton rond qui porte une icône (▶ du lecteur, « Continuer » hors des écrans de l'émotion) et la partie remplie du volume peuvent le porter. Un test le garde, sur chaque écran du contrôle global.
- **Un lien vert ne se pose jamais sur `--surface-2` en clair** (4,49:1, sous 4,5) : le détail d'un jour de Mes jours et le panneau d'édition du traitement passent sur le fond.
- **Les écrans de l'émotion (`.moment-plein`) n'ont pas d'accent** : leurs actions restent à l'encre, comme en v11, `--accent*` et `--action*` y pointant sur `--moment-plein`. Sinon un mot sans zone peindrait ses activités choisies en vert, et on lirait « zone verte » à tort. « Réveil la nuit » (`.ecran-noir`) redéclare l'accent à l'encre : la nuit ne s'éclaire jamais en vert.

### La règle des graphiques (spec §5.5, tâche 5)

- La couleur y dit une émotion, et seulement une émotion : les zones pour un relevé (Mes jours, Tes zones), les familles pour les comptes par famille.
- Tout le reste est à l'encre neutre `--donnee*` : nuits, énergie, explosions, épisodes, Bien-être, lieu, contact, mouvement. L'accent n'entre jamais dans un graphique ; il reste sur les contrôles autour (période, mesure, « Voir en tableau »).
- Les séries restent distinctes par leur place, leur forme (point, anneau, trait, barre, encoche, losange) et une rampe à 3 pas, dont le pas le plus discret a un contour à 3:1. « Peu de valeurs » passe en barre creuse au contour à 3:1.

### Les écrans (tâches 4 et 5)

- **Aujourd'hui** : l'en-tête façon App Store, la date en sur-titre (« JEUDI 15 OCTOBRE ⌄ », ou le mois un autre jour) au-dessus du grand titre (« Aujourd'hui », ou « Mercredi 14 »), plafonné à 48 px en très grand texte ; le titre entier ouvre le choix de la date. Le nom accessible ne change pas (« Aujourd'hui, Jeudi 15 octobre »). ‹ › sont dans des ronds neutres, ensemble.
- **Les cartes du soir** : rayon 16, l'icône de la rubrique en `--text-2`, sans carré coloré ; cartes resserrées (12/14, 10 entre deux cartes). **La page du soir grandit de 105 px** depuis la v11 (1716 px contre 1611, à 390 × 844), sous la cible de +120, et de 107 px « Sport en détail » ouvert (2022 contre 1915) : la carte du détail a les 12 px de côté de la paire, et ses 7 types d'activité les 3 rangées de la v11 (relecture finale : 14 px de côté mettaient « Autre » seul sur une 4e rangée, +157 px) ; rien n'a changé de place ; les 30 s restent à vérifier sur l'iPhone (recette v12, « La page du soir »).
- **La bande du bas** sur `--barre` : « Émotion » seul en aplat d'accent, « Moment difficile » et « + Épisode » neutres au contour. **Les onglets** sur `--barre` : l'actif en vert, son icône pleine et son libellé en 600, sans pilule.
- **Ma journée** : un titre en 22/28 ; les épisodes et les symptômes en petit carré neutre ; les relevés gardent le point de leur zone.
- **Les autres écrans** : plus de carré coloré dans les listes ; l'icône d'une rangée est à l'accent quand elle ouvre quelque chose, en `--text-2` quand elle nomme une rubrique ; chevrons en `--contour`. Les parcours : repères faits et en cours à l'encre, l'étape en cours cerclée de `--contour`. L'Analyse : portes à l'icône d'accent, tuiles sans point. Bien-être : « Reprendre » seul aplat, les ▶ des listes en icônes d'accent sans fond, le cercle et le disque de la respiration neutres. Moment difficile : « Commencer » seul aplat. Réglages : interrupteurs au rail d'accent et au bouton blanc.

### La musique (tâches 1, 2, 6 et 7)

- **Les liens** (`lienAOuvrir`, pur, à l'affichage seulement) : un lien `https://open.spotify.com/…` devient `spotify:{type}:ID` ; `spotify:` et `music:` restent ; `https://music.apple.com/…` devient `music://…`. Les données gardent le lien noté. Un autre lien https reste tel quel, avec une note dans les réglages.
- **Mes refuges** (`#/refuges`) : « Modifier » à droite, vers ses réglages ; la carte de la playlist suivie en tête, qui ouvre Spotify d'un toucher, puis les autres ; « Un toucher ouvre Spotify. » ; ses morceaux, façon liste d'Apple, le titre puis l'artiste, sans pochette ni icône, chacun un lien `spotify:track:ID` ; « La suite est dans Spotify. » au-delà de 200, sans nombre ; « Mes titres » en lecture seule. Vide : une phrase, « Choisir dans mon compte » et « Coller un lien ».
- **Ses réglages** (`#/refuges/reglages`, onglet Bien-être) reprennent la saisie de la v11 : « Mettre à jour la liste » et « Changer de playlist » quand une playlist est suivie, sinon « Choisir dans mon compte » ; le code ; la liste du compte ; « Retirer ces playlists ». Le retour, geste compris, mène à Mes refuges.
- **La lecture des morceaux** : `GET v1/playlists/{id}/items`, l'identifiant vérifié (22 signes) avant l'adresse, pages de 50, 4 au plus, `next` jamais suivi, `suite: true` au-delà. Une entrée `null`, un fichier local, un épisode, un identifiant invalide ou un morceau sans titre sont écartés ; titre et artiste coupés à 200 signes, du texte, jamais du HTML. « Mettre à jour la liste » relit les morceaux de la playlist suivie, sans relire la liste du compte.
- **Les erreurs nouvelles** : `morceaux` (403, ou 200 sans `items` : une playlist qui n'est pas à lui ; la playlist reste notée), `expiree`. Les messages de la v11 disent « Ta liste reste ».
- **Moment difficile** : la carte de la playlist reste à sa place ; les morceaux viennent après Mon plan, sous le nom de la playlist, avec la même liste. Aucune requête, rien pour mettre à jour.
- **Le Diagnostic** : « Ouvrir un morceau » remplace « Ouvrir une playlist », avec deux formes du premier morceau gardé (`formesDuMorceau`) : « Morceau seul » (`spotify:track:ID`) et « Morceau dans sa playlist » (`…?context=spotify%3Aplaylist%3APID`). Le rapport ne note que le nom de la forme touchée.
- **Ni l'Export PSY ni la vue soignants** ne lisent les morceaux ; ils vont dans la sauvegarde.

### La voie D du jeton (spec §6.4, tâches 2 et 6)

- Pour lire les morceaux d'une playlist touchée **après** l'affichage de la liste du compte, `finirConnexion` rend `{ liste, lireMorceaux }`. `lireMorceaux(id)` est une fermeture qui détient le jeton : elle ne sert qu'**une fois**, expire après **10 minutes**, et l'écran l'oublie en se démontant. **Le jeton n'est jamais écrit** : ni en base, ni dans `localStorage`, ni dans `etatApp`, ni dans une sauvegarde.
- **Rien n'est écrit avant la réponse des morceaux.** Avec des morceaux : la playlist touchée est notée avec eux (`choisirSpotify`). `morceaux` : elle est notée sans eux, avec le message. Une coupure du réseau ou une réponse d'une autre forme : rien n'est écrit, la fermeture reste valable, on peut retoucher. `expiree` ou `refus` : rien n'est écrit, le message invite à recommencer. Après tout choix écrit, « Annuler » rend les refuges d'avant ; quitter les réglages ferme ce toast.
- Le but de la connexion (`choisir` ou `maj`) et la playlist d'une mise à jour vont dans l'attente PKCE, `carnet:spotify:attente` ; une attente sans but vaut `choisir`.
- **Un code ne sert qu'une fois** (RFC 6749, §4.1.2). Seule une coupure du réseau pendant l'échange du code garde l'attente, et le code dans le champ, pour le relancer d'un toucher. Une coupure après l'échange (une page de la liste du compte, ou des morceaux d'une mise à jour) retire l'attente : l'erreur porte `codeUtilise`, le champ part, le message « La connexion n'a pas abouti. Ta liste reste. » reste, et on relance par « Mettre à jour la liste » ou « Changer de playlist » (relecture finale : « Finir la connexion » redemandait un jeton avec le code déjà servi, et échouait toujours).
- **`CLAUDE.md`**, ligne « Zéro réseau » : l'exception dit « Mettre à jour la liste » et `v1/playlists/{id}/items`, et « aucun jeton n'est gardé (jamais écrit ; en mémoire le temps de choisir une playlist, 10 min au plus) ». Une ligne nouvelle dit l'accent vert et les couleurs réservées aux émotions.

### Le format 9 (tâche 1)

- `morceaux: [{ id, titre, artiste }]` et `suite: true`, sur **une seule** ligne de `refuges.playlists`, la première qui en a et dont le lien est une playlist Spotify, présents seulement s'ils ne sont pas vides ; 200 morceaux au plus ; une clé inconnue est perdue. Un lien changé vers une autre playlist perd les morceaux ; un nom changé, ou le même lien recollé, les garde. Dans les réglages, le lien ne s'écrit qu'à la sortie de son champ (et en arrière-plan), comme un sens de mot dans Réglages › Émotions : une valeur de passage (le champ vidé puis le même lien recollé, une faute corrigée) n'est jamais écrite, et ne fait rien perdre (relecture finale).
- `FORMAT_VERSION = 9`, `MISES_A_NIVEAU[8]` ne transforme rien. Le témoin `format-8.json` est écrit par la v11.0.0 ; les témoins 1 à 7 restent identiques. Les formats 1 à 9 s'importent ; une sauvegarde abîmée ou écrite à la main est remise en forme sans erreur (point de vigilance 2).

### La nouvelle version dans Safari (tâche 8)

- Hors de l'app installée (`estModeApp()` faux), sur le guide, une nouvelle version qui attend s'applique seule (`appliquerMaj()`) : une fois, puis un seul rechargement, jamais en boucle. Jamais sur la page du code de Spotify, où un rechargement perdrait le code. Dans l'app installée, rien ne change : le bandeau reste.
- Ce correctif ne joue qu'à partir de la v12 : une page de la v11 encore ouverte dans Safari ne l'a pas.
- **L'Aide iPhone**, « Changer d'icône sans rien perdre » : l'étape Safari commence par « Dans Safari, ferme l'onglet d'Emozio s'il est ouvert, puis rouvre l'adresse : la page se met à jour. », au lieu de toute mention du bandeau. Le texte de la spec v12, accepté par l'utilisateur, l'emporte sur les étapes de la spec v11 (commentaire de `aide-iphone.js`).

### Contrôle global (tâche 9)

- **Le test de contrôle** (`v7-controle.spec.js`) parcourt 99 écrans, contre 97 en v11 (s'ajoutent les réglages de Mes refuges et un jour de Mes jours touché ; Mes refuges, Moment difficile et le Diagnostic y ont leurs morceaux). En clair et en sombre : contraste 4,5:1, ni tirets, aucun choix fait sans coche, aucun rond à l'accent, aucune trace d'accent dans les graphiques, les écrans de l'émotion et « Réveil la nuit », aucun lien vert sur `--surface-2` en clair, aucune violation de la CSP.
- **Le débordement de côté, tous les écrans, en clair et en sombre**, au texte par défaut, en grand texte (23 px) et en très grand texte (33, 40, 47 et 53 px) : rien ne sort de l'écran, sauf sur 22 écrans hérités, et seulement à partir de la taille où ils débordaient déjà en v11 (`HERITES`). Relevé avec le même test sur le code de la v11 : la v12 n'en ajoute aucun ; Aujourd'hui et le soir (six écrans) ne débordent plus qu'à partir de 47 px, contre 40, Réglages › Rappels plus du tout (tâche 8), et Réglages (avec le bandeau ou la confirmation « Revenir ») qu'à 53 px, contre 40. La liste est exacte : un écran qui se met à déborder, ou plus tôt, fait échouer le test.
- **Le premier correctif que ce contrôle exigeait** : à 53 px, le titre « Avec qui, comment c'était · Mouvement » de l'Analyse sortait de l'écran (page de 399 px). Le titre de section de Ma journée, en 22/28 et 700 (spec §5.2), vaut aussi pour l'Analyse, plus large que le 600 de la v11 : « Mouvement » ne tenait plus. Un mot qui ne tient plus sur une ligne entière s'y coupe (`overflow-wrap: anywhere`) : à 53 px, « Mouveme » puis « nt ». Rien ne change aux tailles où le mot tient.
- **Le second correctif** : dans Réglages › À propos, la ligne « Version » (« 12.0.0 · » et l'empreinte de la version) sortait de l'écran à partir de 40 px, de 4 px en v11. Les lettres de l'empreinte n'ont pas la largeur fixe des chiffres : selon l'empreinte, la ligne débordait à 40 ou à 47 px, et le contrôle aurait changé à chaque version. Elle passe à la ligne (`overflow-wrap: anywhere`) ; Réglages ne déborde plus qu'à 53 px, par son grand titre, comme en v11. Les autres valeurs d'À propos collaient à leur libellé dès 40 px (« Stockage protégé » et « non ») : chaque valeur en reste à 8 px au moins. Un test essaie les empreintes des plus étroites aux plus larges, de 33 à 53 px, et mesure ces écarts.
- **Aucune trace des 12 couleurs de rubrique** dans `public/` : ni leurs 126 valeurs de la v11 (hors deux, partagées avec Dégoût et Peur), ni leurs noms, ni une classe `teinte-` (`jetons.test.js`).
- **Captures**, dans WebKit à 390 × 844, en clair et en sombre, gardées hors du dépôt, comparées aux maquettes : Aujourd'hui, Mes refuges et ses réglages, Moment difficile, Bien-être, l'Analyse, Réglages, un épisode rouvert, la carte des émotions sans accent, l'Analyse à 53 px, son titre passé à la ligne, et Réglages › À propos à 40 et 53 px, la version passée à la ligne, chaque valeur à distance de son libellé. La maquette est en violet, l'app en vert, avec la coche : c'est la spec. Rien d'autre à corriger.
- **Version 12.0.0** (package.json, precache) ; `node scripts/temoins.mjs --verifier` passe.

### Écarts au texte de la spec

- **§6.3, `fields`** : la page des morceaux est demandée sans `fields`. La référence de Spotify « Get Playlist Items » ne montre aucun exemple de `item(…)` ; dans le doute, la lecture reste tolérante (`entree.item ?? entree.track`) et ne filtre pas.
- **§6.2, la note sous un lien incertain** : « Ce lien peut ne rien ouvrir depuis Emozio. », au lieu de « risque » (`tests/aides/mots-interdits.js`, spec §4).
- **§6.1, « Coller le code de Spotify »** : tant qu'une demande de connexion attend son retour, Mes refuges, vide ou plein, montre ce lien vers le champ du code des réglages : la page du code (« colle-le dans Mes refuges ») mène ainsi quelque part (relecture de la tâche 6).
- **Le très grand texte des écrans hérités** (spec §3) : hors de la v12, il n'est pas corrigé (voir « Contrôle global »).

### En attente de l'utilisateur

- **La recette de l'iPhone**, « v12 » : Détente et un morceau, la lecture, ce qui joue après, la forme « dans sa playlist », « Mettre à jour la liste », le vert, la page du soir, l'ajout depuis Safari.
- **Spotify** : à la première connexion de la v12, la page de Spotify peut redemander son accord, car la v12 demande aussi le droit de lire les playlists collaboratives. Si Détente n'est pas à lui, Spotify ne donne pas ses morceaux : le message le dit, la playlist reste notée et s'ouvre toujours ; il peut la copier dans une playlist à lui. L'app reste en mode développement chez Spotify (5 utilisateurs au plus, son propriétaire doit avoir Premium), à la merci d'un prochain changement de règles.
- **La forme d'un morceau** : si « Morceau dans sa playlist » enchaîne sur Détente au Diagnostic, une version suivante pourra la prendre par défaut.
- **Installer la v12** : une page de la v11 encore ouverte dans Safari n'a pas le correctif ; fermer l'onglet puis rouvrir l'adresse.
- **`--danger`** rouge, et les autres appels du concepteur (plus haut), à relire.
- **Les textes nouveaux** (plus bas) sont des propositions, à relire après la publication.
- **Les points de la v10 et de la v11 restent ouverts** (spec §3) : le ▶ d'un favori, l'épingle du Programme, le très grand texte des écrans hérités (la liste `HERITES`), et les autres points de l'entrée v11.0.0.
- **Hors de la v12** (spec §3) : la confiance et l'estime de soi, jouer la musique dans Emozio ou commander Spotify, les pochettes, un réglage de couleur d'accent, l'export PDF et la page A4 (palette claire, B3), ce qui touche à une commercialisation, les pistes créatives écartées.

### À essayer sur l'iPhone

Le détail, à cocher, est dans `docs/recette-iphone.md`, « v12 ».

### Textes nouveaux à relire après la publication

Écrits pour Emozio, d'après la spec et le plan. Un texte se corrige dans le fichier indiqué ; les identifiants ne changent pas.

- **Mes refuges** (`ui/ecrans/refuges.js`, `ui/composants/refuges.js`) : « Modifier », « Un toucher ouvre Spotify. », « La suite est dans Spotify. », « Choisis ta playlist dans ton compte Spotify, ou colle son lien. », « Coller un lien », « Coller le code de Spotify » ; pour VoiceOver, « Morceaux de Détente » (le nom de la playlist).
- **Ses réglages** (`ui/ecrans/refuges-reglages.js`) : « Réglages de Mes refuges », « Changer de playlist », « Mettre à jour la liste », « Ce lien peut ne rien ouvrir depuis Emozio. », « Playlist choisie » et « Annuler ».
- **Les messages de Spotify** (`ui/composants/refuges.js`) : « Spotify ne donne pas les morceaux de cette playlist : seule une playlist à toi les donne. Elle reste notée. Dans Spotify, tu peux la copier dans une playlist à toi. », « La connexion a expiré : touche « Choisir dans mon compte » de nouveau. » (ou « Changer de playlist »), « La connexion n'a pas abouti. Ta liste reste. », « Spotify refuse cette connexion. Ta liste reste. ».
- **Le Diagnostic** (`ui/ecrans/diagnostic.js`, `domain/refuges.js`) : « Ouvrir un morceau », « Morceau seul », « Morceau dans sa playlist », « Le premier morceau de Mes refuges. À noter : où ça s'ouvre, si la lecture démarre, ce qui joue ensuite, où on revient. », « Aucun morceau noté dans Mes refuges. ».
- **L'Aide iPhone** (`ui/ecrans/aide-iphone.js`) : « Dans Safari, ferme l'onglet d'Emozio s'il est ouvert, puis rouvre l'adresse : la page se met à jour. Ensuite, Partager › Sur l'écran d'accueil. Le nom, « Emozio », reste modifiable dans l'aperçu. Si l'aperçu montre la nouvelle icône, Ajouter. Sinon, annule et recommence. ».
- **Aujourd'hui** (`ui/composants/entete-jour.js`) : la date en capitales au-dessus du grand titre, et pour un autre jour, « Mercredi 14 » sous le mois.

## 2026-11-13 : v12.0.1, les barres « Émotions » d'En consultation à l'encre des données

Source : ses réponses du 13/11 à deux points de la relecture finale laissés « En attente de l'utilisateur » dans l'entrée v12.0.0. **Version 12.0.1**, un correctif : ni le format de sauvegarde (`FORMAT_VERSION` 9) ni la base (`DB_VERSION` 6) ne changent.

### Décisions de l'utilisateur (13/11)

- **Les barres « Émotions » d'En consultation** (`#/consultation/<id>`, carte « 30 derniers jours ») passent à l'encre des données (`--donnee`), comme les autres comptes hors de l'Analyse. Elles étaient aux 7 couleurs des familles depuis la v7, par le même composant que l'Analyse. La règle de `CLAUDE.md` reste telle quelle : les 7 familles ne colorent que les agrégats de l'Analyse et Réglages › Émotions.
- **`CLAUDE.md`** : « oui, on garde ». La ligne « Une seule couleur d'accent, le vert (v12) », sous « Règles qui priment sur tout », et l'exception réseau étendue (« Changer de playlist », « Mettre à jour la liste », le jeton en mémoire 10 min au plus), écrites d'après le plan v12 (tâche 9), sont validées telles quelles. `CLAUDE.md` ne change pas.

### Ce qui change

- **`BarresFamilles`** (`ui/ecrans/analyse.js`) prend `encre` : En consultation l'appelle avec, ses barres sont des `.g-barre` (`--donnee`) et ses lignes n'ont plus de classe `.emo-*`. Une seule encre : le nom de la famille, écrit devant chaque barre, et son nombre, derrière, les distinguent, dans l'ordre de la roue. « Tes émotions », dans Ma semaine de l'Analyse, garde les couleurs des familles ; Réglages › Émotions ne change pas.
- **Le contrôle global** (`v7-controle.spec.js`, en clair et en sombre) épingle les écrans du parcours où une couleur des familles est peinte, `ECRANS_FAMILLES` : 10 écrans de l'Analyse, de Comprendre et de Réglages › Émotions, et eux seuls, dans l'ordre du parcours. Les couleurs cherchées sont les six rôles des 7 familles, lus dans `tokens.css`, hors de ceux qu'une zone partage (une zone dit un relevé, et a sa place ailleurs) : texte, fond, bord, contour, ombre, remplissage et trait, pseudo-éléments compris. Un écran qui en peint hors de la liste, ou un écran de la liste qui n'en montre plus, fait échouer le test ; seul un écran de l'Analyse, de Comprendre ou de Réglages › Émotions peut y entrer. Sur le code de la v12.0.0, il échoue sur « En consultation » seul, en clair comme en sombre (`rect.g-emo`, remplie à la couleur d'une famille). La Vue soignants dessine les familles dans sa page A4 (canvas, B3), que ce contrôle des styles ne lit pas.
- **Captures** d'En consultation, dans WebKit à 390 × 844, en clair et en sombre, au texte par défaut, gardées hors du dépôt : les barres à l'encre, nettes sur la carte, sans couleur de famille, de zone ni d'accent.
- **Version 12.0.1** (package.json, precache).

### En attente de l'utilisateur

- **Les huit points d'attente de l'entrée v12.0.0 restent ouverts**, tels qu'ils y sont écrits : la recette de l'iPhone « v12 » ; Spotify (l'accord que sa page peut redemander, et Détente si elle n'est pas à lui) ; la forme d'un morceau ; « Installer la v12 » ; `--danger` rouge et les appels du concepteur ; les textes nouveaux ; les points de la v10 et de la v11, dont le très grand texte des écrans hérités (`HERITES`) ; « Hors de la v12 ».
- **En consultation, en très grand texte** (un écran de `HERITES`, qui déborde à partir de 40 px) : à 47 et 53 px, le nom de la famille (5,6em) et son nombre (2,2em) prennent toute la largeur de la ligne, et la barre « Émotions », entre eux, tombe à zéro de large ; le nom et le nombre restent lisibles. À 53 px, les chiffres du dessus se chevauchent aussi. C'est ainsi depuis la v7 (la grille `.barres-familles` de `ecrans.css`, que la v12.0.1 ne touche pas), en clair comme en sombre. À reprendre avec le très grand texte des écrans hérités : par exemple, à partir de 40 px, la barre sur sa propre ligne, pleine largeur, sous le nom et le nombre, et les chiffres sur deux colonnes.

## 2026-11-14 : v12.1.0, la palette « 3a » : le bleu pétrole, le bandeau et les pilules

Source : ses retours sur les couleurs de la v12 (l'accent vert, le fond gris et blanc, « un ensemble triste »), le retour de Claude Design (`docs/design/retour-claude-design-v3/`, demandé avec `docs/design/prompt-claude-design-v3.md` et les captures `docs/design/v12-captures/`) et ses réponses du 14/11. Spec : `docs/superpowers/specs/2026-11-14-emozio-v12-1-design.md`, qui fait foi ; celle de la v12 vaut encore là où elle ne la contredit pas. Trois tâches, chacune relue : A (les jetons et les formes) et B (la ligne du jour et le mot choisi), chacune en un commit suivi de ses corrections de relecture ; C (la documentation et la version). Le 16/11, sur sa décision, les formes reviennent à la lettre de la planche (« Les formes de la planche, à la lettre »). **Version 12.1.0**, construite sur la v12.0.1 (non publiée), à publier en une fois, avec l'accord explicite de l'utilisateur. Ni le format de sauvegarde (`FORMAT_VERSION` 9) ni la base (`DB_VERSION` 6) ne changent ; les vocabulaires figés et les 144 couleurs de la carte non plus.

### Décisions de l'utilisateur (spec §2, 14/11)

- **Tout 3a**, « Bandeau, tout en rondeur », parmi trois palettes puis quatre variantes : une base presque blanche, des surfaces teintées d'un bleu pétrole pâle, un seul accent pétrole, des formes plus douces. Ses changements de structure sont pris avec : l'en-tête d'Aujourd'hui en bandeau teinté, les rubriques à plat séparées d'un filet (plus de cartes), des pilules pour tout ce qui se touche, un grand titre plus gros. C'est le seul changement de structure décidé ; aucun autre sans son accord.
- **Sous « Aujourd'hui », la ligne du jour disparaît** (« enlève le résumé sous "Aujourd'hui" ») : les points de couleur des zones, le résumé de la journée (« Bureau · nuit moyen · 7 h 30 … ») et « Enregistré ». Restent « Encore jeudi jusqu'à 4 h. » avant 4 h et le message d'échec d'écriture : on ne perd jamais une saisie sans le savoir. « Enregistré » reste annoncé aux lecteurs d'écran (une région `role="status"`, masquée à l'écran), puisqu'il n'a plus de retour visuel.
- **Carte des émotions** (« laisse en bulle grossie, enlève la forme bizarre ») : le mot choisi reste un **disque agrandi**, plus gros que ses voisines, son libellé dessus. Plus de « double capsule » (deux demi-disques qui devenaient un rectangle arrondi de 156 pt). La lentille (voisines à 120 puis 108 pt) et le centrage sur le mot choisi restent.
- **Tout dans la v12.1**, sur la v12.0.1 ; publier seulement avec son accord explicite.

### Les jetons 3a (spec §3.1, tâche A)

Reportés à l'identique de `tokens-3a.css` dans `public/css/tokens.css` (clair / sombre) :
- **La base** : `--bg` #f8f9fa / #080b0d, `--surface` #e8f1f4 / #10252c (les cartes, le bandeau, le fond d'un choix non fait), `--surface-2` #dae8ed / #19353f, `--barre` #f1f6f8 / #0c181d, `--line` #c3d6dd / #24434e, `--contour` #627a83 / #6c8c97, `--text` #0a1c22 / #f3f8f9, `--text-2` #40535a / #9fb7bf, `--desactive` #b7c9d0 / #33505a.
- **La roue et les ronds** : `--piste` #e8f1f4 / #10252c, `--fenetre` #ffffff / #2f5563, `--rond` #ffffff / #19353f.
- **L'accent** : `--accent` #2e7f99 / #62cbe8, `--sur-accent` #ffffff / #04161c, `--accent-texte` #1f6c85 / #62cbe8. `--action` et `--action-on` restent ses alias.
- **Les graphiques** : `--donnee` #3c525c / #a8bec6, `--donnee-1` #bdcfd6 / #2b4751, `--donnee-2` #657e87 / #7a939c, `--donnee-3` #1f343c / #e2edf0.
- **`--fond-choix`** vaut `--surface` (transparent en v12) : sur une carte, un choix non fait a la couleur de la carte, seul son contour le détache ; c'est voulu. `.ecran-noir` garde `transparent`.
- **Les écrans de l'émotion** : l'encre et le voile des `--moment-*` suivent la nouvelle base, dans les deux thèmes. En sombre, la carte du bas prend `--moment-carte-bas` (#19353f), et `FOND_CARTE_DU_BAS` (`ui/carte-geometrie.js`) le suit, pour que le mot de la carte du bas garde 4,5:1.
- **Les formes** : `--r-carte` 24 (16 en v12) ; le grand titre `min(2.35rem, 48px)` / `min(2.75rem, 58px)`, soit 40/47 en 700 (34/41 en v12).
- `theme-color` : #f8f9fa en clair, #080b0d en sombre ; le manifest prend le clair.
- **Inchangés** : les 4 zones, les 7 familles, `--danger` (#9E3B2F / #E8A195), la typographie hors du grand titre, les espacements, les cibles (44 pt au moins), `.ecran-noir`.

**Les contrastes**, recalculés depuis `tokens.css` par `jetons.test.js` (WCAG, clair / sombre), sont ceux du README :
- `--text` : 16,57:1 / 18,43:1 sur le fond, 15,24:1 / 14,82:1 sur `--surface`.
- `--text-2` : 7,65:1 / 9,40:1 sur le fond, 7,04:1 / 7,56:1 sur `--surface`, 6,43:1 / 6,16:1 sur `--surface-2`.
- `--sur-accent` sur `--accent` : **4,55:1** / 9,88:1. En clair, juste au-dessus de 4,5 : ne jamais éclaircir `--accent` sans passer `--sur-accent` au foncé.
- `--accent-texte` : 5,62:1 / 10,55:1 sur le fond, 5,17:1 / 8,49:1 sur `--surface`, 4,73:1 / 6,92:1 sur `--surface-2`, 5,44:1 / 9,64:1 sur la barre. Un lien sur `--surface-2` en clair tient donc 4,5:1 (4,49:1 en v12) ; la règle « jamais sur `--surface-2` » est gardée, par prudence, et le contrôle global la vérifie encore.
- `--contour` (3:1 au moins pour un choix non fait) : 4,30:1 / 5,48:1 sur le fond, 3,96:1 / 4,41:1 sur `--surface`, 3,62:1 / 3,60:1 sur `--surface-2`.
- `--donnee-2` sur `--surface` : 3,75:1 / 4,90:1.
- L'aplat `--accent` n'a que 4,32:1 sur le fond clair (3,97:1 sur `--surface`) : il ne porte jamais de texte posé sur le fond. Un texte d'action (« Retour », « Fermer », « Modifier », « + Ajouter », les liens, `a`) passe de `--action` à `--accent-texte`.

### Les règles de sens (spec §3.2, inchangées)

- Un seul accent, le bleu pétrole : « choisi » ou « agir », jamais une valeur, jamais « fait ». Jamais un rond ni un point sans icône : ronds et bulles appartiennent aux émotions ; seul un bouton rond qui porte une icône, comme le ▶ du lecteur, peut le porter.
- Pas d'accent sur les écrans de l'émotion ni sur « Réveil la nuit ». En v12.1, un mot sans zone peindrait sinon ses activités choisies d'un bleu voisin de la zone bleue.
- Les graphiques sont à l'encre (`--donnee*`), jamais à l'accent. Un choix fait garde sa coche ; un choix non fait garde son contour.
- Les couleurs des zones et des familles ne servent qu'aux émotions (les familles : les agrégats de l'Analyse et Réglages › Émotions) ; `--danger`, à ce qui détruit.
- **`CLAUDE.md`** : la ligne « Une seule couleur d'accent, le vert (v12) » devient « Une seule couleur d'accent, le bleu pétrole (v12.1) » ; le reste de la ligne, et du fichier, ne change pas.

### Les formes (spec §3.1, tâche A)

- **Le bandeau d'Aujourd'hui** (`.entete-jour`) : fond `--surface`, bord à bord et jusqu'en haut de l'écran, barre d'état comprise (marges négatives : la zone sûre du haut, et `--marge` sur les côtés), marges intérieures zone sûre + 10 / `--marge` / 18, coins du bas à 30, 8 sous lui. La date (`.sur-titre`) en capsule `--bg` (5 × 12, rayon 999, capitales 13/600, interlettrage .03em), 6 au-dessus du grand titre ; ‹ › gardent leurs ronds `--rond`. Avec « ‹ Retour », la barre de retour est dans le bandeau ; sous le bandeau « Nouvelle version prête » (qui prend la zone sûre), il part juste sous lui. En très grand texte, ‹ › passent à la ligne comme en v12, et la capsule de la date sur deux lignes, en ovale (voir « Les formes de la planche, à la lettre »).
- **Les rubriques du soir** (`.carte-champ`) : plus de carte, ni fond ni rayon ; 14 au-dessus, 8 dessous, rien sur les côtés ; un filet `--line` de 1 au-dessus (`box-shadow`, sans hauteur), sauf la première sous le bandeau (6 au-dessus) ; le titre de rubrique en 700. Contact et Sport restent côte à côte, et « Détail › » s'arrête au bord de sa rubrique, qui n'a plus de marge sur les côtés.
- **Les pilules** : `.pastille`, `.segmente button`, `.btn` (« En consultation », `.pilule`, compris), `.fab`, `.action-bande`, `.roue-choix` et sa fenêtre, `.puce-reglage select`, les exercices courts et la capsule de la date au rayon 999 de `formes-3a.css` ; la pilule est posée aussi là où une règle plus forte la défaisait (la bande du bas, le segmenté « petit »), comme sur la planche de référence. Les pastilles, les boutons de segmenté, la capsule de la date et « En consultation » ont eu un autre rayon jusqu'au 16/11 : voir « Les formes de la planche, à la lettre ». Les tuiles de l'Analyse gardent leur rayon (`--r-bouton`, 12) ; les cartes des autres écrans prennent `--r-carte` (24).
- **Les choix** : non fait, fond `--surface`, contour `inset 0 0 0 1px var(--contour)`, texte 400 ; fait, aplat `--accent`, texte et coche `--sur-accent`, 600 (700 pour un chiffre). Rien ne change de taille.
- **Moment difficile** : les exercices courts (`.exercice-court`) en pilules `--surface` au contour, grille 2 × 2 inchangée ; la respiration (`.carte-respiration`) dans un bandeau `--surface` bord à bord, rayon 34, marges 18 × 32, cercle de 176, « Commencer » en pilule d'accent sur toute la largeur ; « Une chose à la fois » et « Mon plan » sans fond, au contour `--line`, rayon 24.
- **Les autres écrans** (Émotion, Épisode, Analyse et ceux que la planche ne dessine pas) n'ont pas de règle propre : ils prennent les jetons, les cartes de 24 et les pilules. Les bulles de l'émotion et leur texte noir ne changent pas.

### La ligne du jour et le mot choisi (spec §2 points 2 et 3, §3.3, tâche B)

- **Sous le titre d'Aujourd'hui** (`ui/composants/entete-jour.js`) : plus rien, sauf « Encore jeudi jusqu'à 4 h. » avant 4 h (`veille`), ou le message d'échec d'écriture, qui prend sa place, visible, dans le bandeau. La ligne n'a plus de place gardée : quand le message paraît ou repart, la page défile de sa hauteur dans le même rendu, et rien ne bouge sous le doigt (relecture finale ; avant, les rubriques descendaient de 40 px le temps de la panne, puis remontaient). La région `role="status"` (`aria-live="polite"`) est toujours là, masquée (`.visuellement-cache`) : elle porte « Enregistré » après une écriture réussie, pour VoiceOver, et devient elle-même la ligne visible après un échec. Aujourd'hui ne calcule plus ni le résumé ni les zones du jour ; `PointsZones` perd sa variante lue, et `zonesDuJour` son libellé, qui ne servaient qu'à elle. L'Historique et l'Après coup gardent leurs points de zone. « J'ai fini pour ce soir » replie toujours la soirée, sa phrase n'est plus reprise sous le titre.
- **Le mot choisi de la carte** (`.bulle-mot`, `ui/carte-geometrie.js`, `ui/composants/carte-emotions.js`) : la bulle elle-même est un disque à la couleur de sa case, agrandi à 156 pt par la lentille (× 1,625), plus gros que ses voisines (120 puis 108), à 4 pt d'elles, son libellé noir ajusté au disque. Plus de demi-disques ni de transition de forme : seules la place et la taille changent. Le même en clair et en sombre, et avec « Réduire les animations ». La lentille, le centrage, la garde de 350 ms, `aria-pressed`, la cible et le nom accessible ne changent pas.

### Ce qui disparaît

- Le vert de l'accent : #1C7D36 et #30D158 n'apparaissent plus nulle part dans `public/` ; le vert n'y dit plus que la zone verte ou la famille Joie.
- Le fond gris (#F2F2F7) et les cartes blanches de la v12, et les cartes des rubriques du soir.
- Sous « Aujourd'hui », les points des zones, le résumé de la journée et « Enregistré » à l'écran.
- La double capsule du mot choisi de la carte des émotions.

### Écarts au retour de Claude Design

- **Plus aucun écart de forme depuis le 16/11** : les pastilles et les boutons de segmenté (rayon `calc(var(--cible-bouton) / 2)`, soit 26, depuis la relecture de la tâche A, pour que « Congé / repos » sur deux lignes reste un rectangle arrondi), la capsule de la date (`calc(0.625em + 5px)`, depuis la relecture finale) et « En consultation » (26) reprennent le rayon 999 de la planche, par décision de l'utilisateur : voir « Les formes de la planche, à la lettre ». Restent les deux écarts de lisibilité ci-dessous, qu'il n'a pas remis en cause.
- **Le texte d'action à `--accent-texte`** au lieu de `--action` (l'aplat, 4,32:1 sur le fond clair) : le README le demande pour les liens ; il vaut ici pour tout texte d'action posé sur le fond ou une surface.
- **La cible de « Détail › »** s'arrête au bord droit de sa rubrique (plus de marge intérieure ni de marge négative à droite) : à plat, sans marge sur les côtés, celle de Contact aurait mordu sur la rubrique Sport, à 8 px d'elle. La planche ne la dessine pas.
- **« Mémo vocal » et « Arrêter »** (`.btn-memo`, `.btn-arreter`) gardent leur rayon (12 et 8) : la planche ne les nomme pas parmi les pilules. Ce n'est pas un écart : ce qu'elle ne nomme pas reste comme il était.

### La relecture finale (15/11)

- **Rien ne bouge sous le doigt quand une écriture échoue** (`ui/composants/entete-jour.js`) : le message d'échec, sur deux lignes, faisait descendre toute la page de 40 px (18 en v12.0.1), puis remonter 1,5 s plus tard, pendant le toucher suivant, qui écrivait la valeur de la rangée du dessus (« Télétravail » au lieu de « Clinique ») ou se perdait entre deux rangées. La page défile désormais de la hauteur du message, dans le même rendu, avant d'être peinte : le message garde sa place (sous le titre, dans le bandeau, spec §2 point 2), et rien d'autre ne bouge, en haut de la page comme plus bas ; avant 4 h, il remplace « Encore jeudi » (18 px de plus), de la même façon. Le défilement d'avant est lu au rendu, et arrondi (WebKit le tronque au pixel).
- **Les barres de « Tes émotions »** (Analyse › Ma semaine), posées sur `--surface-2` : en clair, Joie (2,95:1) et Sérénité (3,00:1) y passaient sous le 3:1 d'un graphique depuis les jetons 3a (3,19 et 3,24:1 en v12). Les jetons des familles restent figés ; un liseré de 1 px au `-text` de la famille, comme celui des marques de zone, porte le 3:1 (5,32 et 5,43:1 ; il se fond dans la barre en sombre).
- **Ce qui se touche, en pilule ; une carte, à 24** : « Ajouter » (Réglages › une liste, un `.btn` dont la règle défaisait la pilule) ; « En consultation » (`.pilule`, au rayon des pastilles, 999 depuis le 16/11) ; la loupe de l'Historique, un rond de 44 au contour `--contour` (`--line` avant) ; les étiquettes du noting, au rayon de la moitié de leurs 60 ; la carte des questions d'un rendez-vous et la carte « Après coup · TCC » d'un épisode, au rayon des cartes (12 avant, à côté de cartes à 24).
- **La capsule de la date sur deux lignes** (très grand texte) : au rayon 999, un ovale, dont sortaient les lettres droites qui ouvrent ses lignes (le « L » de LUNDI, le « N » de NOVEMBRE, à 47 et à 53 px). Son rayon devenait la moitié de sa hauteur sur une ligne ; le 16/11, il reprend le 999 de la planche, et l'ovale avec lui : voir « Les formes de la planche, à la lettre ».
- **Les tests** : la page du soir mesurée aussi à 01:30 (`v12-design.spec.js`) ; rien ne bouge pendant une panne, en haut, défilée de 600 px et avant 4 h ; la capsule du lundi 16 novembre sur deux lignes, à 47 et à 53 px, à 390 et à 375 ; le 3:1 des barres de famille sur `--surface-2` et les rayons des éléments ci-dessus (`jetons.test.js`), avec un garde-fou sur l'écart de l'accent à Sérénité (plus bas). Les deux tests de `carte-geometrie.test.js` qui se présentaient comme la preuve du disque du mot choisi sont rendus à ce qu'ils gardent, la lentille (ils passaient sur la double capsule) ; la preuve de la forme est l'e2e « v12.1 (B) ». Le test des formes de Moment difficile attend « Mon plan », lu en base après l'ouverture : la suite complète l'a vu partir avant, une fois, en sombre.

### Contrôle et mesures (tâches A, B et C)

- **La page du soir**, remplie comme le contrôle global, à 390 × 844 au texte par défaut, dans WebKit : **1729 px**, en clair comme en sombre (1716 en v12, 1611 en v11 : +118, sous la cible de +120 de la spec v12 §5.4) ; **2033 px** avec « Sport en détail » ouvert (+118 sur 1915), ses 7 types d'activité sur 3 rangées. Le bandeau et le grand titre de 40 l'allongeaient de 35 px (1751, +140, à la fin de la tâche A) ; la ligne du jour retirée lui rend 22 px. Le test (`v12-design.spec.js`) n'a pas été desserré. Rien n'a changé de place ; les 30 s restent à vérifier sur l'iPhone (recette v12.1). **Avant 4 h** (relecture finale), « Encore jeudi jusqu'à 4 h. » a sa ligne sous le titre (4 + 18 px), que la ligne du résumé accueillait sans hauteur de plus en v12 : **1751 px** fermée et **2055 px** avec « Sport en détail » ouvert, en clair comme en sombre, +140 sur la v11, au-delà des +120 (la v12.0 restait à 1716 à toute heure). Le test mesure aussi ce passage, à 01:30 : il n'y tolère que la hauteur de cette ligne en plus, et rien d'autre ; voir « En attente de l'utilisateur ».
- **Le contrôle global** (`v7-controle.spec.js`), en clair et en sombre, sur tout le parcours : contraste 4,5:1, aucun choix fait sans coche (le mot choisi de la carte n'en est exempté que s'il est le plus gros disque de la carte), l'accent à sa place, les couleurs des familles dans l'Analyse et Réglages › Émotions seulement, aucune violation de la CSP ; le débordement de côté, du texte par défaut à 53 px. La liste `HERITES` ne change pas : la v12.1 n'ajoute aucun débordement.
- **Les tests nouveaux** : les valeurs et les contrastes 3a, les formes fondues et leurs rayons, le fond des choix non faits (`jetons.test.js`) ; les formes 3a d'Aujourd'hui et de Moment difficile, « Congé / repos » de 17 à 53 px à 390 et à 375, la ligne disparue et « Enregistré » annoncé, le disque du mot choisi (`v12-design.spec.js`). Ceux du résumé, d'« Enregistré » sous le titre et de la double capsule sont adaptés.
- **Captures**, dans WebKit à 390 × 844, en clair et en sombre, gardées hors du dépôt : Aujourd'hui (le bandeau, les rubriques à plat, les pilules), en très grand texte aussi, Moment difficile, la carte des émotions et son mot choisi.
- **Version 12.1.0** (package.json, precache).

### Les formes de la planche, à la lettre (décision du 16/11)

- **Sa décision** : « niveau design, fais comme Claude Design a défini ». Sur toute question de forme, `formes-3a.css` et le README de Claude Design font autorité : on suit la planche à la lettre, même là où un rayon borné gardait mieux le très grand texte.
- **Ce qui change** : la pastille, le bouton de segmenté et la capsule de la date (`.sur-titre`) reprennent le rayon 999 (26, puis la moitié de la hauteur d'une ligne pour la capsule, avant) ; « En consultation » (`.pilule`) aussi, comme un `.btn`. Les rayons bornés et leurs commentaires quittent `composants.css`, `ecrans.css` et `tokens.css`. Au texte par défaut, rien ne se voit : à 44, 48 ou 52 de haut, le navigateur ramène 26 comme 999 à la moitié de la hauteur. Les captures d'Aujourd'hui (l'écran et la page entière), de Moment difficile et de Réglages, à 390 × 844, en clair et en sombre, sont identiques au pixel près avant et après.
- **Ce que la planche ne nomme pas reste comme il était** : « Mémo vocal » (12) et « Arrêter » (8), en rectangles arrondis ; les tuiles de l'Analyse (12) ; les rayons posés à la relecture finale sur des éléments qu'elle ne nomme pas, la loupe de l'Historique (un rond de 44), les étiquettes du noting (30), la carte des questions d'un rendez-vous et « Après coup · TCC » (24).
- **Relu une à une contre la planche** : les 62 valeurs de `tokens-3a.css` (clair et sombre) sont celles de `tokens.css` ; chaque déclaration de `formes-3a.css` est dans une règle de ses sélecteurs, sans écart ; `theme-color` et le manifest (#f8f9fa, #080b0d) ; le rayon de carte (24) ; le grand titre (40/47 en 700) ; le bandeau (zone sûre + 10 / 16 / 18, coins du bas à 30, 8 sous lui) ; la capsule (5 × 12, rayon 999, 13/600 en `--text-2`, .03em, 6 au-dessus du titre) ; les rubriques à plat (14 / 0 / 8, filet `--line`, aucun sous le bandeau, titre en 700) ; les choix (non faits sur `--surface` au contour, en 400 ; faits en aplat d'accent, en 600) ; la respiration en bandeau (34, 18 × 32, 10 entre ses éléments, cercle de 176, « Commencer » sur toute la largeur) ; les exercices en pilules `--surface` au contour ; « Une chose à la fois » et « Mon plan » au contour `--line`, rayon 24. Aucun autre écart : seuls restent le texte d'action à `--accent-texte` et la cible de « Détail › » (« Écarts au retour de Claude Design »).
- **Le défaut connu, accepté** : en très grand texte, le rayon 999 fait d'un libellé sur deux lignes un ovale, dont le bord arrondi touche les lettres. « Congé / repos » (choisi, avec sa coche) : à 36 px, l'ovale tient encore son texte ; dès 40 px, son bord touche le libellé ; à 47 et à 53 px (trois lignes dans un disque, à 53), il coupe l'« é » et le « s ». « Clinique », sur une ligne, touche les côtés arrondis à partir de 47 px. La capsule de la date sur deux lignes (le lundi 16 novembre, dès 38 px à 375 et 40 px à 390) : le « L » de LUNDI et le « N » de NOVEMBRE sortent de sa courbe, de 40 à 53 px. C'est un défaut de la planche, accepté par sa décision, dans la plage de très grand texte où Aujourd'hui déborde déjà (« Télétravail », d'un seul mot, sort de sa pastille au-delà de 40 px, comme en v11 ; Aujourd'hui est hérité à partir de 47 px dans `HERITES`). Le texte ne sort ni de la boîte de sa pastille, ni de sa rubrique, ni de l'écran ; rien ne change de place ; la page du soir garde sa hauteur ; la liste `HERITES` ne change pas. À regarder sur l'iPhone, taille du texte au plus grand (recette v12.1).
- **Les tests** : `jetons.test.js` veut le rayon 999 dans les règles de la pastille, du segmenté, de la capsule, de `.pilule` et de `.btn`, et aucun autre rayon dans une règle d'un élément que la planche met en pilule ; il garde « Mémo vocal » et « Arrêter » à 12 et 8. Le contrôle global (`v7-controle.spec.js`, le parcours du contraste) vérifie en plus, sur chaque écran, en clair et en sombre, que tout ce que la planche met en pilule a ses quatre coins à 999, quelle que soit la règle d'une autre de ses classes ; un test met ce contrôle à l'épreuve. `v12-design.spec.js` : « Congé / repos » à 999 de 17 à 53 px, la capsule du bandeau à 999, et la capsule du lundi 16 novembre, une pilule sans lettre dehors sur une ligne, un ovale dans le bandeau sur deux lignes (les lettres qui touchent sa courbe sont notées dans les annotations du test). La limite du très grand texte est mesurée comme avant.

### Les bulles des parcours, libellé centré (v12.1.1, 16/11)

- **Sa demande** : après la recette de la v12.1 (« les points sont ok »), un seul changement : le texte n'est pas centré dans les bulles de « Ce qui a pesé / rechargé » ; pareil pour l'épisode ; « à chaque fois, centre le texte ». Publiée dans la foulée.
- **Ce qui change** (`composants.css`, `.pastilles.grille-choix`) : le libellé est centré dans sa bulle (il était aligné à gauche, comme « grilles des parcours »), sur une ou deux lignes. Ce sont les grilles de « Ce qui a pesé » et « Ce qui a rechargé » (Aujourd'hui), du déclencheur et de ce qui est dessous (épisode, après coup). Choisi, la coche et le libellé sont centrés ensemble ; non choisi, le libellé garde la place de la coche dans ses marges (`--demi-coche` à 12 : coche 16 + écart 8, sur deux), comme les pastilles souples, pour que la bulle ne change pas. Les chiffres (intensité) étaient déjà centrés.
- **Ce qui ne change pas** : la liste des morceaux Spotify (Réglages › Mes refuges), qui reste alignée à gauche : c'est une liste de titres, pas des choix. Aucune autre règle, aucun jeton.
- **Les tests** : `v12-design.spec.js` mesure l'écart du libellé (avec sa coche, s'il est choisi) au centre de la bulle, dans les deux grilles d'Aujourd'hui et dans la première grille de l'épisode, clair et sombre, avant et après un choix, et que la bulle ne change pas de taille.
- **Version 12.1.1** (package.json, precache).

### Les titres en gras (v12.1.2, 16/11)

- **Sa demande** : certains textes ne sont pas en gras, par exemple « Ce qui a pesé » et « Ce qui a rechargé » (Aujourd'hui, repli « Ce qui a pesé · ce qui a rechargé ») ; tout vérifier. La règle : tout texte qui nomme quelque chose (une rubrique, un groupe de choix, un champ, une carte, une section, un repli, un écran) est en gras, de la graisse des titres de rubrique d'Aujourd'hui (`.titre-rubrique`, **700**, lue dans `ecrans.css`). Restent en graisse normale les valeurs, les descriptions, les notes, les aides, le corps du texte, les mentions secondaires, les choix non faits et les textes de liste ; les chiffres, les graphiques et les écrans de l'émotion (la carte, Moment difficile, « Réveil la nuit ») gardent leur typographie, sauf un titre en graisse normale qui nomme un groupe. Deux relevés indépendants (le CSS lu, puis l'app parcourue écran par écran), réunis, puis vérifiés un à un dans le code.
- **La cause** : `.etiquette`, l'étiquette d'un champ ou d'un groupe de choix, était en 400 ; le titre d'un repli en 500 (les replis d'Aujourd'hui, les replis en carte de l'Analyse), sans graisse (400) ailleurs ; une douzaine de libellés n'avaient pas de graisse (400) ; les titres d'écran, de carte et de section étaient en 600, sous le 700 des titres de rubrique et du grand titre « Aujourd'hui ».
- **Passent en 700, depuis 400 ou 500** : une déclaration dans la règle partagée de chacun, ni la taille ni la couleur ne changent.
  - `.etiquette` (400) : sur Aujourd'hui, « Ce qui a pesé », « Ce qui a rechargé », « Réveils », « Coucher », « Lever », « Contact 1 »… et « Activité 1 »… ; chaque champ de texte nommé : la fiche Rendez-vous et En consultation (« Ce qui a été dit / décidé », « Prochaine étape »), la fiche Traitement (« Changement / ajustement », « Notes »), le récapitulatif de l'épisode et du symptôme (« Situation », « Ce qui a aidé », « Contexte », « Note », « Ce que j'en retiens »), les étapes de l'Après coup (« Ce qui s'est passé », « Autre chose », « Avec mes mots », « Une autre façon de voir », « Si je remarque… », « …alors je »), l'éditeur de Mon plan (ses cinq rubriques), la feuille « En parler au rendez-vous » (« Question »), les réglages de Mes refuges (« Nom », « Lien », « Code de Spotify », et « Spotify », un `h3` que `.etiquette` ramenait à 400), le mot à soi (« Nom », « Couleur », « Famille », « Définition », sur l'écran de l'émotion comme dans Réglages › Émotions) et le sens d'un mot ouvert dans Réglages › Émotions (sa surcharge en 600, `.champ-definition .etiquette`, est retirée).
  - `.repli-titre` : « Nuit en détail », « Ce qui a pesé · ce qui a rechargé », « Notes libres » (Aujourd'hui) et « Tes points positifs », « Tes gratitudes » (Analyse › Ma semaine), en 500 ; « Tous les chiffres » (Analyse), « La dernière fois · … » (Rendez-vous, En consultation) et « Mes notes » (En consultation), en 400. Les deux surcharges en 500 sont retirées ; le résumé sous le titre reste en 400.
  - `.libelle-champ` : « Date », « Heure », « Professionnel », « Questions » (fiche Rendez-vous), « Date », « Effets secondaires », « Effet ressenti » (fiche Traitement), « Pour qui », « Prénom sur la page » (Vue soignants) ; `.libelle-sujets` : « Parler de… » ; `.libelle-carte` : « Médicament », « Depuis le » (Mon traitement actuel), « Durée », « Rythme » (Réglages › Moment difficile) ; `.dose-moment > span` : « Matin », « Midi », « Après-midi », « Soir », « Coucher », au-dessus des doses ; `.reglage-volume > span` : « Volume » (Sons de fond).
  - `.titre-filtre` : les titres des filtres de l'Historique (« Période », « Lieu », « Humeur (notes) », « Avec », « Émotion », « Déclencheur », « En dessous », « Réaction », « Intensité », « Symptôme »).
  - `.recap-nom` : les noms des récapitulatifs de l'épisode (« Déclencheur », « Émotion », « Intensité », « En dessous », « Réaction »), du symptôme (« Symptôme », « Intensité », « Durée ») et de l'Après coup (« C'était plutôt », « Ce qui me fragilisait », « Le déclencheur »…) ; `.ligne-lecture dt`, les mêmes noms dans la feuille « Voir » d'En consultation. Leur valeur reste en 400.
  - Un titre en 400 qui nomme un groupe, parmi les chiffres : `.tuile-emotions .tuile-titre` (« Tes émotions », Analyse › Ma semaine), `.nom-classement` (« Tes moments, étape par étape » et « Les plus fréquents » : « Déclencheur », « Émotion du moment »…), `.legende-chiffres` (« 30 derniers jours », « Émotions », En consultation).
  - Sur l'écran de l'émotion, son seul titre en 400 qui nomme un groupe : `.titre-pour-ce-moment` (« Pour ce moment : », au-dessus des exercices proposés), gardé en gris et en 15.
- **Passent en 700, depuis 600** : les titres d'écran et d'onglet (`.titre-onglet`, `.titre-ecran`, `.titre-consultation`, et « Emozio » au démarrage, `.chargement`), la question d'une étape (`.titre-question`), les titres de carte et de feuille (`.titre-carte`, « Reprendre » de Bien-être compris), le nom d'un parcours et le titre en grand du lecteur (`.parcours-tete .nom`, `.titre-parcours`), les libellés de section en capitales (`.libelle-section`, « Semaine du… » `.titre-semaine`, les sections du Diagnostic `.section > h2`), les titres des groupes de l'Après coup (`.sous-titre-etape`, « Ça ressemble à… ») et « Mis de côté » (`.sous-titre-mes-mots`). La première règle de `.titre-section` (en 600, recouverte par celle en 700) suit.
- **Restent en 400** : ce qui suit un nom sans en être un, « (facultatif) » et « la veille » (`.facultatif` porte désormais son 400, pour ne pas hériter du gras de son étiquette) ; le résumé d'un repli, les choix non faits, les valeurs, les notes et les aides ; les rangées des listes (les entrées de Bien-être, les rangées à interrupteur des réglages, celles d'À propos) et « Pour mes soignants : », début d'une phrase sur la ligne de deux liens ; le libellé d'un seul chiffre (les autres tuiles de l'Analyse, les chiffres d'En consultation), la première colonne du tableau de « Tous les chiffres », les graphiques et leurs légendes ; le Diagnostic (ses `dt`, « Champ de test pour Dicter »), page technique.
- **Restent en 600** : Moment difficile, Une chose à la fois, ses exercices courts (Panique, Colère, Trop-plein, dans le lecteur en mode crise ; ajoutés à la contre-relecture, plus bas) et « Réveil la nuit », qui gardent leur typographie (deux règles les y retiennent : `.moment-difficile .libelle-section`, ses rubriques du plan et le nom de la playlist suivie, et le nom et le titre en grand de leurs parcours) ; les rangées en 600 des listes (la date d'un jour de l'Historique, le prochain rendez-vous, les exercices, les portes de l'Analyse, les mots de Réglages › Émotions, « Après coup · TCC ») ; le titre d'une boîte de confirmation, qui est une question ; les titres et les en-têtes des graphiques et des tableaux ; « Pour récupérer, je… » et « Mon plan » (l'émotion, Moment difficile) ; la date en capsule ; l'onglet actif (500, 600 choisi) ; les boutons et les liens.
- **Les mesures** : la page du soir, remplie comme le contrôle (390 × 844, texte par défaut, WebKit) : **1729 px**, et **2033 px** avec « Sport en détail » ouvert, comme en v12.1.1 : rien ne passe à la ligne de plus. Aucun mot des noms des récapitulatifs ne dépasse sa colonne de 6,4 em, au texte par défaut, à 23 et à 33 px. Un nom en gras est plus large : « (facultatif) » sortait de l'écran à côté de « Changement / ajustement » (fiche Traitement, dès 40 px) et de « Définition » (le mot à soi, à 53 px). `.etiquette-icone` passe donc à la ligne (`flex-wrap: wrap`, sans écart entre les lignes) : « (facultatif) » va sous le nom quand la ligne est pleine, et rien ne change tant qu'elle ne l'est pas. Ce débordement existait déjà, plus tard : Traitement (hérité à partir de 47 px) et Réglages › Émotions, Mes mots (à 53 px) ne débordent plus du tout, et quittent la liste `HERITES` de `v7-controle.spec.js` (20 écrans, 22 jusque-là) ; aucune plage n'est élargie. Le contrôle global, en clair et en sombre, à 390, du texte par défaut à 53 px : aucun débordement nouveau sur les écrans qu'il parcourt. Il ne voyait ni les étapes des parcours au-delà de la première de l'Épisode, ni « La dernière fois » : là, le gras faisait sortir des titres de l'écran (corrigé à la contre-relecture, plus bas). Le même contrôle à 375 × 812, en clair, sur la v12.1.1 puis sur la v12.1.2 : la v12.1.2 n'en ajoute aucun, et retire ceux de « (facultatif) » ; ce qui déborde à 375 sans déborder à 390 (les puces de l'Historique à 47 px, l'en-tête de Traitement à 53 px, le halo des bulles de l'émotion) est le même avant et après.
- **Les cas limites, à son choix** (rien n'est changé de plus) : les titres en 600 sont passés en 700 parce que la règle demande la même graisse ; les remettre en 600 tient en une déclaration par règle. « Pour ce moment : » voulait rester discret (spec v10 §8, « rien n'invite, rien n'insiste ») : il garde son gris et sa taille, seule sa graisse change. Les noms des récapitulatifs (`.recap-nom`, `.ligne-lecture dt`) passent en gras, mais pas les clés d'À propos (« Version », « Stockage protégé »…), lues comme des rangées de liste. « Pour mes soignants : », le Diagnostic et le titre d'une confirmation gardent leur graisse.
- **Les tests** : `jetons.test.js` lit la graisse de `.titre-rubrique` (700), la veut dans chaque règle partagée de ce qui nomme, et refuse toute autre graisse sur ces classes, hors des deux règles de Moment difficile et de « Réveil la nuit » (600) ; `.facultatif` et `.etiquette .discret` restent en 400. `v12-design.spec.js` : sur Aujourd'hui, repli ouvert, « Ce qui a pesé », « Ce qui a rechargé », « Coucher », « Lever », « Réveils » et les titres des trois replis ont la graisse de « Lieu » ; « la veille », les résumés et les choix non faits, 400 ; un second test voit les règles partagées à l'écran : le titre d'onglet et les libellés de section de Réglages, le nom et la question de l'Épisode, le titre en grand du lecteur, en 700 ; dans Moment difficile, le nom du parcours et les rubriques du plan, puis Une chose à la fois et « Réveil la nuit » (avant et en cours), en 600. Le test des replis d'Aujourd'hui (`v7-aujourdhui.spec.js`, 500) et celui de « Semaine du… » (`v7-controle.spec.js`, 600) attendent 700 ; `HERITES` perd Traitement et Réglages › Émotions, Mes mots. Le test de `v11-geste.spec.js` sur une page plus large que l'écran (« vigilance 2 », à 53 px) ne passe plus par la fiche Traitement, qui ne déborde plus : restent Rendez-vous et la Vue soignants, et « Un onglet, ensuite » part de Rendez-vous.
- **Corrections de la contre-relecture (17/11)** :
  - **`npm test` échouait** : le test de `v11-geste.spec.js` attendait la fiche Traitement plus large que l'écran à 53 px. Elle ne déborde plus (voir « Les mesures ») : le test garde Rendez-vous et la Vue soignants (voir « Les tests »).
  - **Des titres sortaient de l'écran, en très grand texte**, là où les parcours et En consultation ne défilent pas de côté : la fin du mot était perdue. Le gras les élargissait : à 390, « Ça ressemblait plutôt à… » (Épisode) et « Maintenant, en y repensant, c'est à… » (Après coup) dès 40 px (47 avant), « Pour la prochaine fois » dès 47 (53 avant), « Et en dessous, il y avait peut-être… » et « Mes premiers signes » à 53 ; à 375, « Intensité » (Épisode, Symptôme) à 53, « Quand j'ai remarqué que ça montait… » dès 47 (53 avant), « La dernière fois · … » (Soins › Rendez-vous, En consultation) dès 33 (40 avant). D'autres sortaient déjà en v12.1.1, aux mêmes tailles : « Récapitulatif » et « Le déclencheur » dès 40, « Quel symptôme ? » et le nom du soignant en tête d'En consultation (« Psychiatre ») dès 47, « Combien de temps ? », « Ce jour-là, ce qui me fragilisait déjà… » et « Traitement actuel » à 53. La question d'une étape (`.titre-question`), le nom du soignant (`.titre-consultation`) et les titres des cartes d'En consultation passent à la ligne au milieu d'un mot qui ne tient pas (`overflow-wrap: anywhere`, comme le titre d'un écran) ; le titre d'un repli rétrécit et passe à la ligne, sa flèche dans l'écran (`flex: 0 1 auto`, `min-width: 0`, `overflow-wrap: anywhere`, la règle des replis de l'Analyse, qui devient celle de tous). Rien ne change tant que le mot tient : au texte par défaut, la page du soir garde ses 1729 px, et 2033 avec « Sport en détail » ouvert, en clair et en sombre.
  - **Le contrôle** : un test de `v12-design.spec.js` parcourt chaque étape de l'Épisode (5), du Symptôme (3) et de l'Après coup (8), leurs récapitulatifs (fiche neuve et rouverte), Soins › Rendez-vous et En consultation avec « La dernière fois », à 390 × 844 et à 375 × 812, du texte par défaut à 53 px : aucun nom (une question, un titre de repli ou de carte, une étiquette, un nom de récapitulatif…) ne sort de l'écran, ni sa boîte ni une ligne de son texte. Il échoue sur la v12.1.1 (titres déjà hors de l'écran) comme sur la v12.1.2 d'avant la contre-relecture, et passe depuis. Ces écrans n'entrent pas dans le contrôle global : leurs choix et leurs champs débordent depuis la v11 (l'étape 1 de l'Épisode, héritée dès 33 px), et le test s'en tient aux noms, ce que le gras a changé.
  - **Les exercices courts de Moment difficile** (Panique, Colère, Trop-plein) passaient en 700, avec le lecteur de Bien-être qu'ils partagent ; « Réveil la nuit », le quatrième, gardait son 600. La règle de la demande les range dans Moment difficile, qui garde sa typographie : `CadreParcours` pose `.lecteur-crise` sur le lecteur en mode crise, et la règle du 600 (`composants.css`) l'inclut. Leurs graisses, relevées texte par texte avant de commencer, en cours, en pause et à la fin, sont celles de la v12.1.1. Le second test v12.1.2 de `v12-design.spec.js` ouvre les quatre par leur adresse et les veut en 600, avant de commencer et en cours, et le lecteur de Bien-être en 700, en cours aussi ; `jetons.test.js` veut `.lecteur-crise` dans la règle du 600. Les passer en 700 avec Bien-être tient en un retrait du sélecteur.
  - **Accessoirement**, « Nuit en détail » ouvert, le ✕ de « Coucher » sort de l'écran dès 47 px à 390 (53 avant) : à cette taille, Aujourd'hui défile déjà de côté (hérité à partir de 47 px), le ✕ s'atteint. Rien n'est changé.
  - **La recette** (`docs/recette-iphone.md`) ne compte plus la fiche Traitement parmi les écrans qui défilent de côté au plus grand texte.
- **Version 12.1.2** (package.json, precache).

### En attente de l'utilisateur

- **La recette de l'iPhone**, « v12.1 » (`docs/recette-iphone.md`) : les couleurs au soleil et la nuit, le bandeau, les pilules, la page du soir en moins de 30 s, le mot choisi, plus rien sous le titre, « Enregistré » annoncé par VoiceOver.
- **Publier la v12.1** : seulement avec son accord explicite (spec §2 point 4). Elle emporte la v12.0.1, jamais publiée.
- **Les formes de la planche, en très grand texte** : tranché le 16/11, on suit Claude Design à la lettre (« Les formes de la planche, à la lettre ») : les pastilles, les segmentés, la capsule de la date et « En consultation » au rayon 999. En très grand texte, le bord arrondi touche les libellés sur deux lignes (« Congé / repos » à partir de 40 px, « Clinique » à partir de 47, la capsule de la date sur deux lignes) : un défaut accepté de la planche, dans la plage déjà héritée d'Aujourd'hui. Reste à le regarder sur l'iPhone, taille du texte au plus grand (recette v12.1).
- **La page du soir avant 4 h** (relecture finale) : 1751 px fermée, 2055 avec « Sport en détail » ouvert, +140 sur la v11 quand la spec v12 §5.4 en permet +120 ; les 22 px de trop sont la ligne « Encore jeudi jusqu'à 4 h. », qu'il a gardée (spec §2 point 2), et que la ligne du résumé accueillait sans hauteur de plus. Deux issues, à son choix : l'accepter (entre minuit et 4 h seulement), ou resserrer le bandeau quand la ligne est là (ses marges 3a, définitives, changeraient alors : 22 px à reprendre sur ses marges du haut et du bas, ou sur les 8 sous lui). Rien n'est changé ; le test borne ce passage à la seule hauteur de la ligne.
- **L'accent et Sérénité** (relecture finale) : l'accent pétrole se distingue de la zone verte (ΔE OKLab de 0,134 au moins pour l'aplat, 0,110 entre le texte d'action et le -text de la zone en clair, 60° de teinte au moins), mais il est voisin de Sérénité, surtout en sombre : ΔE OKLab de 0,048 à 0,055 (accent #62cbe8 contre Sérénité #3dcfcb, -fill #46d6d1, -text #63d3cf), 26° de teinte d'écart et la même clarté ; en clair, 0,066 (accent contre Sérénité), 0,108 (accent contre son -text) et 0,058 (texte d'action contre son -text). On voit deux cyans voisins sur un même écran en sombre : dans l'Analyse (les portes et « Tes points positifs » à l'accent, autour de la barre Sérénité) et dans Comprendre › Rythmes (la légende « ● Sérénité » au-dessus de « Voir en tableau »). Ce sont la forme et les lieux qui les séparent : l'accent n'est jamais une marque de graphique, Sérénité jamais un contrôle. Les jetons 3a sont définitifs (spec §3.1), et la règle des 40° de la zone bleue empêche d'éloigner l'accent de Sérénité par la seule teinte : il faudrait jouer sur sa clarté ou sa saturation. Rien n'est changé ; `jetons.test.js` fige ces écarts (0,055 au moins en clair, 0,045 en sombre), pour qu'ils ne rétrécissent pas.
- **Moment difficile avec des refuges** (relecture finale) : dans la même colonne, les traitements alternent entre éléments de même niveau : « Une chose à la fois » au contour sans fond (3a), puis les lignes des playlists (« Pour souffler », « Pour marcher ») pleines, sans contour, puis « Mon plan » de nouveau au contour, puis la carte des morceaux, pleine. La planche 3a ne dessinait pas les refuges. Deux issues, à son choix : les refuges au contour, sans fond, comme « Une chose à la fois » et « Mon plan » ; ou « Une chose à la fois » et « Mon plan » pleins, comme les playlists. Rien n'est changé.
- **« Mémo vocal » et « Arrêter »** en pilule ou non : la planche ne les nomme pas parmi les pilules ; suivie à la lettre (16/11), elle les laisse à leur rayon (12 et 8), sauf s'il les veut en pilule. Sur la page du soir, « Mémo vocal » garde ses angles au milieu des pilules.
- **Le disque de 156 n'est pas propre au mot choisi** (relecture de la tâche B) : c'est le centre de la lentille, qui suit le glissement (v10, spec §4.1). Sans la double capsule, la taille seule distingue le mot choisi : à l'ouverture sans mot choisi, après un glissement, ou une fois le mot choisi effacé, une bulle non choisie a l'air choisie ; seule la carte du bas dit alors le mot choisi. Pas avec « Réduire les animations », où seul le mot choisi est agrandi. Le corriger changerait un comportement de la v10 qu'il a validé : rien n'est changé sans son accord. Un cas de plus (relecture finale) : toucher le mot du milieu, déjà à 156 par la lentille, ne change pas la taille de sa bulle ; seul son libellé change, et il rapetisse (126,8 × 20 px avant, 117 × 18,5 après, pour « Compatissant » : le libellé du mot choisi est réduit à × 0,923). Le seul signe visible sur la bulle va donc à l'envers ; la carte du bas et le recentrage restent les vrais signes. Une option, à son choix : retirer cette réduction (`.bulle-mot.choisi .etiquette-mot`, ecrans.css), le libellé du mot choisi passant à 19,5 pt comme le centre de la lentille (`LIBELLE_CHOISI` à 1 dans `carte-emotions.js`, et une hauteur de 1,6 au lieu de 1,5 dans `v9-emotion.spec.js`).
- **Les points d'attente des entrées v12.0.0 et v12.0.1 restent ouverts**, tels qu'ils y sont écrits.

## 2026-12-14 : v13.0.0, Apple Design, la palette verte A et des choix sans coche

Source : ses retours (l'app « un peu froide », des changements difficiles à voir d'une version à l'autre), sa demande d'appliquer Apple Design à toute l'interface sauf la carte des émotions et d'essayer des verts, la maquette interactive qui a servi à choisir (`docs/design/apple-design/maquette.html`, avec la capture d'avant, `avant-aujourdhui.jpg`), sa contre-relecture par trois relecteurs indépendants et ses réponses du 14/12. Spec : `docs/superpowers/specs/2026-12-14-emozio-v13-design.md`, qui fait foi ; celles de la v12 et de la v12.1 valent encore là où elle ne les contredit pas (« Les règles remplacées »). Plan : `docs/superpowers/plans/2026-12-14-emozio-v13.md`, avec les cinq cartes du code faites avant d'écrire (`docs/superpowers/plans/2026-12-14-v13-cartes/` : couleurs, structure, interactions, coche, tests-docs). Six tâches, chacune relue puis corrigée avant son commit : 1 (la palette A, les écrans de l'émotion gelés, les choix sans coche), 2 (le grand titre en verre, les capsules flottantes), 3 (le ressort, l'appui, le pouce, la feuille tirée), 4 (les listes groupées, la typographie), 5 (le verre calme, le contraste, le contrôle global), 6 (la documentation et la version). Cette entrée a été tenue au fil de la construction, depuis la tâche 2 ; la tâche 6 l'a complétée. **Version 13.0.0**, construite sur la v12.1.2, à publier en une fois, avec l'accord explicite de l'utilisateur. Ni le format de sauvegarde (`FORMAT_VERSION` 9) ni la base (`DB_VERSION` 6) ne changent ; les vocabulaires figés, les 144 couleurs de la carte, les 4 zones et les 7 familles non plus.

### Décisions de l'utilisateur (spec §2, 14/12)

- **Palette A telle quelle** (Atelier : citron et sapin), alors que la contre-relecture a signalé deux conflits (spec §5.1 : le citron voisin du jaune des zones, le vert du texte d'action voisin du texte de la zone verte). Il les accepte ; ils se traitent par des mesures, pas par un changement de palette (« Mesures et écarts de la tâche 1 »).
- **La coche d'un choix fait est retirée pour de bon** : un choix fait se lit à son aplat d'accent et à sa graisse. La règle écrite (`CLAUDE.md`, spec v12.1 §3.2) change (« Les règles remplacées »).
- **Capsules flottantes en verre** pour le bas d'écran (les actions et les onglets) : le contenu défile dessous.
- **Appliquer Apple Design à l'interface, sauf la carte des émotions** : un grand titre qui se range dans une barre en verre, le retour dès l'appui, un pouce glissant au ressort, la feuille du bas tirée au doigt, des listes groupées, une typographie resserrée, des versions calmes pour les réglages d'accessibilité.
- **Pas de publication sans son accord explicite** : la limite gratuite de déploiements Netlify est atteinte, et la v12.1.2 est encore « Skipped ».

### Mes choix (spec §2.1, à relire)

La cartographie avait laissé douze questions ouvertes ; chaque choix a été pris faute de réponse, et l'utilisateur peut le renverser sans refonte.

- **a · Les écrans de l'émotion** (`.moment-plein`) : **gelés aux valeurs v12.1** (fond, surfaces, textes), en clair et en sombre. Sans gel, ils lisaient `--bg`, `--surface`… et devenaient verts ; la demande excluait la carte des émotions. Fait à la tâche 1, et un test fige leurs couleurs.
- **b · La coche dans ces écrans** : **gardée**, dans `.moment-plein` seulement (« C'était vers… », « Ce que je faisais », la famille d'un mot à soi), par la propriété `coche` de `Pastilles` et `PastillesMultiples`, fausse par défaut.
- **c · Le pouce des segments** : **citron avec anneau**, il glisse au ressort sous les segments (tâche 3 ; au repos, le choix fait se peint lui-même, « Mesures et écarts de la tâche 3 »).
- **d · Les actions du bas** : **sur Aujourd'hui seulement**, comme avant ; la maquette les montrait partout pour la démonstration.
- **e · La marge basse des capsules** : `max(14px, calc(var(--zone-bas) - 12px))` (`--bas-capsules`), soit 22 px sur l'iPhone ; vue sur capture à la tâche 2, à juger sur l'iPhone.
- **f · Les trous entre capsules et le dégradé du bas** : **ils bloquent les touchers** ; un toucher enregistre, et un geste perdu sous une capsule est pire qu'un trou.
- **g · Les rayons** : **cartes, pastilles : inchangés** (24 et la pilule) ; les capsules de verre : 32. La liste groupée garde 24 (22 dans la maquette).
- **h · Le retour par glissement du bord, suivi 1:1** : **hors v13** ; le geste de retour n'agit qu'au lâcher, comme avant, pour ne pas entrer en conflit avec le retour d'iOS.
- **i · La police des titres** : **police actuelle**, avec l'interlettrage de −0,022 em sur le grand titre (et sur les titres d'onglet et d'écran poussé, tâche 4).
- **j · L'enfoncement à l'appui** (échelle 0,955) : **gardé**, malgré « rien ne change de taille » (v12.1), qui visait la carte des émotions et ses bulles ; jamais sur `.moment-plein`.
- **k · Le plancher d'écart entre le citron et le jaune de zone** : **0,10** au lieu de 0,12, pour ce seul couple ; mesuré à 0,106. L'anneau sapin distingue un choix d'une émotion ; les autres couples gardent 0,12.
- **l · Moment difficile et les parcours en feuille tirée** : **hors v13**, ils n'étaient pas dans la demande.

### Décisions complémentaires (14 et 16/12)

Prises après un premier arrêt de la tâche 1 (14/12), puis pendant la construction (16/12).

- **L'anneau sur l'aplat d'une zone ou d'une famille** : `--anneau-choix` s'applique aussi quand un choix prend la couleur d'une zone ou d'une famille (`--c-fill`, Réglages › Émotions). En clair, le jaune n'a que 1,32:1 sur `--surface` ; l'anneau sapin a 8,54:1 sur lui.
- **L'interrupteur allumé** : un rail citron et un bouton `--action-on` (le sapin #0e3b2e, 9,76:1 sur le citron) bordé de `--anneau-choix`. L'ancien bouton blanc (1,28:1 sur le citron) disparaît, et `jetons.test.js` est réécrit en conséquence.
- **Le gel des écrans de l'émotion, en valeurs** : en clair, `--moment-gris`, `--moment-choix`, `--moment-contour` et `--moment-filet` étaient des `var()` résolus sur la racine, donc au vert de la v13. Ils sont écrits aux valeurs de la v12.1 (#40535a, #e8f1f4, #627a83, #c3d6dd) : redéclarer `--text-2`, `--surface`… dans `.moment-plein` ne suffisait pas. Le fond prend `--moment-fond`.
- **Les tests hors de la liste du plan**, mis à jour avec la tâche 1 : les e2e qui comparaient le fond de `.moment-plein` à `--bg` (v9-emotion, v9-mot-perso, v10-apres-emotion, v11-emotion-clair : ils lisent désormais `--moment-fond`), v7-parcours (qui attendait la coche d'un choix fait) et `v12-documentation.test.js` (qui comparait la documentation de la v12.1 aux jetons courants).
- **Les valeurs de la base A** : `jetons.test.js` lit le tableau du §3.1 de la spec, qui fait foi, plutôt qu'un second fichier de référence (le `tokens-a.css` que proposait la carte tests-docs n'est pas créé).
- **`npm test` complet, une seule fois, à la fin** (16/12 ; décision de l'utilisateur, pour les tâches 4 à 6 de la v13 seulement) : à partir de la tâche 4, une tâche ne passe que le contrôle du précache, les tests unitaires (Paris) et ses fichiers e2e ; `v7-controle.spec.js` (7 min) et la suite entière sont lancés après la tâche 6. La règle de `CLAUDE.md` (`npm test` avant tout commit qui touche `public/`) reste la règle.

### La palette A (spec §3.1, tâche 1)

Valeurs de la spec, reportées à l'identique dans `public/css/tokens.css` (clair / sombre) ; les dérivés (`--barre`, `--desactive`, `--piste`, `--rond`, `--donnee-1` à 3) viennent de la carte couleurs, recalculés à la tâche 1.

- **La base** : `--bg` #fdfefc / #0a2c22, `--surface` #eef6ea / #0e3b2e, `--surface-2` #e1eed9 / #134a3a, `--barre` #f6faf3 / #0c3428, `--line` #d3e3cc / #1b5442, `--contour` #5d7f6b / #6f9f89, `--text` #0e3b2e / #eef6ea, `--text-2` #3a6656 / #b9d3c4, `--desactive` #c0ccc7 / #456156, `--piste` #eef6ea / #0e3b2e, `--fenetre` #ffffff / #276651, `--rond` #ffffff / #134a3a.
- **L'accent** : `--accent` #c6f36b / #c6f36b (le citron, dans les deux thèmes), `--sur-accent` #0e3b2e / #0e3b2e, `--accent-texte` #1b7447 / #c6f36b. En clair, l'aplat est citron et le texte d'action vert : deux couleurs qui disent la même chose (« choisi » ou « agir »), le propre d'Atelier (spec §5.1). `--action` et `--action-on` restent ses alias.
- **L'anneau et le focus** : `--anneau-choix` #0e3b2e / transparent (en sombre, le citron tient seul ; 3 px en `--text` avec « Augmenter le contraste »), `--focus` #0e3b2e / #c6f36b.
- **Les graphiques** : `--donnee` #32584d / #86a898, `--donnee-1` #c7d2ce / #2a5245, `--donnee-2` #66837a / #738f82, `--donnee-3` #0e3b2e / #d4e1d4. Jamais l'accent.
- **Le verre** : `--verre` (fin, 70 % en clair, 66 % en sombre), `--verre-epais` (84 % et 82 %), `--verre-barre` (90 % et 72 %, la barre du haut, tâche 5), `--verre-bord` (le liseré), `--ombre` (portée), `--scrim` (le voile d'une feuille ou d'une confirmation).
- **Le bas d'écran et le titre** : `--bas-capsules`, `--reserve-onglets`, `--reserve-actions` remplacent les sept calculs de réserve de bas de page et la place du message du bas ; `--p-titre` (0 à 1) dit où en est le titre qui se range.
- `theme-color` : #fdfefc en clair, #0a2c22 en sombre ; le manifest prend le clair. L'icône ne change pas.
- **Inchangés** : les 4 zones et les 7 familles, `--danger`, `.ecran-noir` (« Réveil la nuit » reste noir, à l'encre, sans anneau), les rayons des cartes et des pastilles, la police.

**Les contrastes**, recalculés depuis `tokens.css` (WCAG, clair / sombre) :
- `--text` sur `--bg` : 12,33:1 / 13,61:1 ; `--text` sur `--surface` : 11,29:1 / 11,29:1.
- `--text-2` sur `--bg` : 6,46:1 / 9,44:1 ; `--text-2` sur `--surface` : 5,91:1 / 7,83:1 ; `--text-2` sur `--surface-2` : 5,42:1 / 6,37:1.
- `--sur-accent` sur `--accent` : 9,76:1 / 9,76:1.
- `--accent-texte` sur `--bg` : 5,71:1 / 11,77:1 ; `--accent-texte` sur `--surface` : 5,23:1 / 9,76:1 ; `--accent-texte` sur `--surface-2` : 4,79:1 / 7,95:1 (4,73:1 en v12.1 ; la règle « jamais sur `--surface-2` » est gardée, par prudence).
- `--contour` sur `--bg` : 4,40:1 / 5,01:1 ; `--contour` sur `--surface` : 4,03:1 / 4,16:1 ; `--contour` sur `--surface-2` : 3,70:1 / 3,38:1.
- `--donnee` sur `--surface` : 7,20:1 / 4,79:1 ; `--donnee-2` sur `--surface` : 3,73:1 / 3,55:1.
- Le citron seul n'a que 1,26:1 sur le fond clair et 1,16:1 sur `--surface` (1,06:1 sur `--surface-2`) : en clair, il n'est jamais un trait, un bord, un focus ni un indicateur, et son aplat porte toujours l'anneau, qui a 9,76:1 sur le citron et 8,54:1 sur le jaune d'une zone. En sombre, le citron a 9,76:1 sur `--surface`.

### Les règles remplacées (spec §4)

- **La ligne de l'accent de `CLAUDE.md`** : « Une seule couleur d'accent, le bleu pétrole (v12.1) » devient « Une seule couleur d'accent, le citron (v13) ». Son sens ne change pas : « choisi » ou « agir », jamais une valeur ni « fait » ; jamais un rond ni un point sans icône (seul un bouton rond qui porte une icône, comme le ▶ du lecteur, peut le porter) ; rien de lui sur les écrans de l'émotion, dans les graphiques ni sur « Réveil la nuit ». Elle dit en plus le texte d'action en `--accent-texte` (en clair, le citron n'est qu'un aplat) et la fin de la coche. Le reste de `CLAUDE.md` ne change pas.
- **« Un choix fait garde sa coche »** (spec v12.1 §3.2, point 4 ; spec v12 §5.4, « coche ✓ gardée ») et **« jamais la couleur seule »** au sens de la coche (entrées v12.0.0 et v12.1.0, plus haut) sont remplacés par la spec v13 §3.3 : un choix fait se lit à son aplat, à sa graisse (600, 700 pour un chiffre ; `libelleChoix` empêche le gras d'élargir le bouton), à `aria-pressed` (VoiceOver dit « sélectionné ») et à son anneau de 2 px ; un choix non fait garde son contour de 1 px `--contour`. La couleur ne dit donc toujours pas seule le choix. Seuls les écrans de l'émotion gardent la coche.
- **« Rien ne change de taille »** (v12.1) ne vaut plus que pour la carte des émotions et les écrans de l'émotion : ailleurs, ce qui se touche s'enfonce à 0,955 sous le doigt, jamais l'état choisi.
- **Le vert de la v12** (#1C7D36, #30D158) reste banni. Le vert de la v13 est un autre vert, sur une base verte : l'utilisateur sait que c'est un retour au vert, il l'a demandé.

### Mesures et écarts de la tâche 1 (palette A, écrans de l'émotion gelés, choix sans coche)

- **Le citron et le jaune des zones** : ΔE OKLab 0,106 entre le citron et `--c-zone-jaune-fill`, sous le plancher de 0,12 des autres couples ; plancher **0,10** pour ce seul couple (§2.1 k), écrit avec sa valeur et sa raison dans `jetons.test.js`. Les autres tiennent 0,12 (Joie à 0,126, Tristesse à 0,121). À vérifier sur capture et sur l'iPhone : en Réglages › Émotions, les aplats des zones et le citron ne se confondent pas (l'anneau les sépare).
- **Le texte d'action et la zone verte** : `--accent-texte` #1b7447 est à 0,038 du texte de la zone verte (#006941). Ils ne se côtoient pas (l'un est une action, l'autre une émotion) ; un plancher explicite à **0,035** est écrit dans `jetons.test.js`, avec la valeur mesurée (spec §5.1).
- **La rampe des graphiques en sombre**, recalculée sur l'axe sapin : `--donnee` (#86a898, celui de la maquette) n'a que 4,79:1 sur la carte (8,20 en v12.1) ; la rampe se resserre pour garder les écarts de la v12.1 entre ses pas (le détail est dans `tokens.css`).
- **« Augmenter le contraste »** : l'anneau d'un aplat passe à 3 px en `--text`, dans les deux thèmes (spec §3.3). Les écrans de l'émotion et « Réveil la nuit » gardent leur anneau transparent.
- **Les jetons du gel** : `--moment-fond`, `--moment-surface`, `--moment-surface-2`, `--moment-texte-2` et `--moment-ligne` sont ajoutés (`--moment-texte` et `--moment-focus` existaient). `--moment-contour-fixe`, nommé par le plan, n'est pas créé : ces écrans n'ont pas de contour (`--contour: transparent` dans `.moment-plein`, comme en v12.1).
- **Le lien sur `--surface-2`** en clair : 4,79:1 (4,73:1 en v12.1), écrit dans `tokens.css` et le contrôle.

### Mesures et écarts de la tâche 2 (grand titre, fin du bandeau, capsules flottantes)

- **La page du soir**, remplie comme le contrôle global, à 390 × 844 au texte par défaut, dans WebKit, en clair comme en sombre : **1731 px** (+120 sur la v11 : la limite de la spec v12 §5.4, tout juste ; 1729 en v12.1), **1985 px** avec « Sport en détail » ouvert (+70 ; ses 7 types sur 2 rangées depuis la tâche 1) ; à 01:30, **1753** et **2007 px** (+22, la ligne « Encore jeudi jusqu'à 4 h. »). Le bandeau parti rend sa hauteur, que la réserve du bas reprend (--reserve-actions : 156 px sans zones sûres, 164 sur l'iPhone). Les limites du test (`v12-design.spec.js`) ne bougent pas : une tâche qui ajoute 1 px à la page fermée les dépasse.
- **Le titre compact en très grand texte** (relecture de la tâche 2) : à 53 px, « Le soir » passait sur « ‹ Retour ». Sa boîte s'arrête désormais à la place mesurée de « Retour » et du côté droit (« Modifier », « Enregistré »), qui grandissent avec le texte ; sa taille s'arrête à 20 px (le `h1`, lui, suit le texte) ; plus étroite que trois lettres, elle ne montre rien plutôt qu'une ellipse seule. Le `h1` et son nom accessible ne changent pas.
- **Le message du bas** (toast) : 8 px au-dessus de la réserve de la page (--reserve-onglets, --reserve-actions sur Aujourd'hui), donc du dégradé, comme le plan et sa carte le disent : 24 px au-dessus de la capsule la plus haute (8 avant la relecture).
- **Le dégradé du bas** monte de 16 px au-dessus de la capsule la plus haute (34 dans la maquette) : 16 garde la page du soir sous sa limite de hauteur ; le flou des capsules et de la barre ne se voit pas dans les captures (WebKit sans écran ne le peint pas), il reste à juger sur l'iPhone.
- **La rangée d'actions d'Aujourd'hui reste en flex**, comme en v12.1, au lieu de la grille à trois colonnes de la maquette (1fr, 1,05fr, 1fr) : ses mesures sont en em de la rangée, et deux paliers mesurés dans WebKit (des requêtes de conteneur à 20,9 em et 14,5 em de large) lui font perdre des libellés en très grand texte, « Moment difficile » d'abord (à 375 de large, dès le texte par défaut, comme en v12.1), puis « Pas à pas » et « + Épisode », qui gardent leur icône et leur nom accessible, dans 44 px au moins. « Émotion » garde son nom en toutes lettres et reste le plus large, comme en v12.1.
- **`--barre`** est gardé dans la base (#f6faf3 / #0c3428), mais plus rien ne le peint : la bande du bas et les onglets qu'il colorait sont devenus des capsules de verre. Il reste une couleur de la base, que `jetons.test.js` garde ; le retirer serait un nettoyage à part (« En attente de l'utilisateur »).

### Mesures et écarts de la tâche 3 (ressort, pouce glissant, feuille tirée au doigt, retour à l'appui)

- **Le ressort** (`ui/ressort.js`) : la formule exacte (sous-amorti, critique, sur-amorti), jouée par l'API Web Animations en 60 images (`ui/animer.js`), interruptible à la position affichée et à la vitesse du moment. Contre la boucle de la maquette à pas fin (0,1 ms), l'écart reste sous 1 px (0,49 px au plus) ; contre la même boucle à ses pas de 4 ms, il monte à 6,53 px à 83 ms pour une feuille de 420 px qui s'ouvre (7,06 px avec le ressort .42/.86 de la maquette) : c'est l'erreur d'intégration de la maquette, pas celle de la formule. Le test (`ressort.test.js`) porte les deux chiffres. Le pouce : 0,18 px à 200 ms. Tous les ressorts sont sans rebond (amortissement 1, spec §3.5), sauf le retour d'une feuille lancée (0,8) : la maquette ouvrait la feuille et faisait glisser le pouce à 0,86.
- **Le pouce d'un segmenté** : au repos, le choix fait se peint lui-même (aplat, anneau, 600), ce que lisent VoiceOver et les contrôles ; le rail porte le fond et le contour. Le pouce ne se montre que le temps de glisser, avec une copie des libellés dans son aplat : en sombre, aucun libellé ne passe sur le citron dans la couleur du texte. Chaque libellé copié garde la graisse de son bouton (600 le choix fait, 400 les autres) : à cheval sur le bord du pouce, un libellé ne change que de couleur (vu en capture : la copie, toute en 600, coupait « Notes » en « Not » maigre et « es » gras). Passer à la veille, dont le sommeil est autre, ne le fait pas glisser : le choix change d'un coup (le test le garde). Sur plusieurs lignes (très grand texte), des pilules séparées, sans pouce, comme avant.
- **Le pouce des onglets** : neutre (`--surface-2`), comme la maquette ; le citron reste aux choix (§2.1 c ne parle que des segments).
- **L'appui** : au doigt (et au stylet) seulement, jamais à la souris ; posé après 60 ms, annulé au-delà de 10 px (un défilement) ; un toucher plus bref s'enfonce 90 ms. Jamais dans les écrans de l'émotion, ni sur la valeur d'une roue, ni sur un bouton désactivé. L'onglet : son icône seule, à 0,9.
- **« Réduire les animations »** : la feuille s'ouvre et se ferme en fondu court (l'opacité seule, 200 ms, `jouerFondu` d'`ui/animer.js`), jamais en glissant ; tirée, elle suit toujours le doigt, et lâchée sans se fermer, elle revient d'un coup. Le pouce, lui, ne glisse pas : le choix change d'un coup (le choix fait se peint lui-même, rien n'arrive ni ne part). L'appui devient une opacité de 0,7, sans transition. Le contrôle global (`v7-controle`) refuse encore toute animation avec cette préférence : aucun de ses écrans n'ouvre de feuille aujourd'hui ; la tâche 5, qui les ajoute, doit lui faire accepter un fondu d'opacité seule.
- **La feuille** : le voile prend `--scrim` (la confirmation aussi), et s'éclaircit à mesure qu'elle descend ; elle garde son fond `--surface`, sans verre. La poignée (38 × 5) est posée dans son padding : la mise en page ne bouge pas. Tirée vers le haut, elle ne laisse aucun trou dessous (la maquette, flottante, en laisse un) : son fond se prolonge par des ombres pleines de sa couleur, de 90 en 90 px jusqu'à 540 px, plus que l'élastique ne monte (moins de 0,55 fois le doigt).
- **Le contenu qui arrive en route** (ajouté à la maquette) : Mon plan est lu dans la base après l'ouverture ; la feuille partait pour 98 px de course, puis prenait d'un coup 224 px de haut (son haut bondissait de 200 px en une image). Sa hauteur qui change pendant son ressort : son haut reste où il est (elle descend d'autant) et elle reprend sa course de là, à sa vitesse ; tenue au doigt, elle ne bouge pas sous lui, et ce qu'elle a pris de hauteur ne compte pas comme tirée. Arrêté en route, un ressort rend la position affichée, lue sur l'élément (WebKit arrondit l'horloge d'une animation : jusqu'à 2 ms et 1 px d'écart mesurés), ou à défaut l'interpolation de ses images (`interpoler`).
- **Un toucher n'est pas un tirage** (ajouté à la maquette) : un doigt qui ne va pas à 10 px de haut en bas ne ferme jamais la feuille, même s'il la rattrape basse pendant qu'elle s'ouvre ; elle reprend sa course. Sans cela, un glissement de côté posé sur une feuille qui s'ouvrait la refermait (`v11-geste`, « pas depuis une feuille »).
- **Ce qui ne change pas** : la confirmation (`confirmation.js`) n'a pas d'entrée animée (la carte `interactions` la proposait ; ni la spec §3.5 ni le plan ne la demandent, et ses boutons ont déjà l'appui) ; `base.css` et `carte-du-bas.js` restent tels quels : la règle « Réduire les animations » de `base.css` ne touche pas l'API Web Animations (les ressorts et le fondu de la feuille s'y règlent dans le code), et la carte du bas, dans `.moment-plein`, n'est atteinte par aucun des nouveaux sélecteurs. `ui/appui.js` a son test unitaire (`tests/unit/appui.test.js`, horloge et racine simulées), en plus du test e2e.
- **Le test « grand texte » de `v7-fondations.spec.js`** : son délai passe de 30 à 90 s, mesuré à 28 s, tout près de l'ancienne limite. La cause : chaque toucher d'un segmenté attend le glissement du pouce, de 333 à 400 ms par toucher. Rien n'y est vérifié de moins. Les autres tests que le mouvement cassait ont été adaptés (ils attendent la fin d'un ressort avant de mesurer), sans être affaiblis.
- **Le voile de « Supprimer ce relevé ? »**, une confirmation rendue sur les écrans de l'émotion, garde celui de la v12.1 : `--scrim` y vaut rgba(10, 9, 8, .38), le même dans les deux thèmes, et non le voile sapin de la palette A. Ces écrans sont gelés (§2.1 a).

### Mesures et écarts de la tâche 4 (listes groupées, typographie resserrée)

- **Une classe, `.groupe`** : la liste groupée s'appelait `.carte-groupe` jusqu'à la v12.1. Elle est renommée partout (21 fichiers d'écran ou de composant, 38 endroits, et les sélecteurs de 4 tests) ; les éléments gardent `.carte`. Les listes de Réglages, Soins, Bien-être et de l'Analyse étaient déjà des groupes arrondis sur `--surface` (v12) : la tâche n'en crée pas, elle en change les filets et l'appui. Rayon 24 gardé (§2.1 g ; 22 dans la maquette).
- **Les filets** : 0,5 px en boîte (`::before`), décalés de 16 depuis le bord (52 après une icône, `--filet-retrait` sur `.avec-carres`), au lieu d'une bordure de 1 px sur toute la largeur. Aussi au-dessus de la première rangée quand un texte du groupe la précède (Sauvegarde, À propos, titres d'étape du Programme et des Favoris) ; jamais en haut d'un groupe. Les règles propres aux morceaux de Mes refuges et aux listes à icônes s'y fondent. Les récapitulatifs des parcours (`.recap`, filets de 1 px) et les replis d'Aujourd'hui (filets de 52, déjà en boîte) ne changent pas.
- **Les rangées ne prennent plus les touchers, leur contenu si** (`pointer-events`) : positionnée pour porter son filet, une rangée recevait de WebKit toute la ligne de pixels où elle commence, et volait le bas de la cible d'au-dessus quand celle-ci, de 44 tout juste, était posée à une fraction de pixel (« Rechercher une mise à jour », à 390 et 23 px de texte : le contrôle global l'a vu). Le même réglage corrige un défaut hérité : à 375, au texte par défaut, la même rangée perdait déjà une ligne de pixels.
- **L'appui dans une liste groupée** : la rangée s'éclaire (`--surface-2`, la maquette `.ligne:active`) au lieu de rétrécir dans son groupe, puis s'éteint sur la courbe de sortie ; en mouvement réduit, l'éclairage seul, sans l'opacité de 0,7.
- **La typographie** : le grand titre de chaque écran (Aujourd'hui, un onglet, un écran poussé) prend l'interlettrage de la maquette, −0,022 em (+0,01 em sur celui d'Aujourd'hui en v12.1, 0 ailleurs), et un interligne serré en part de sa taille : 1,05 pour Aujourd'hui (40 / 42 ; 47 avant), 1,1 pour les autres (30 / 33 ; 38 avant). Tailles inchangées, toujours en rem. La question d'un parcours et le titre d'En consultation gardent 30 / 38 ; le corps garde un interlettrage de 0.
- **La page du soir** (mesurée comme à la tâche 2) : **1727 px** (−4), **1981** avec « Sport en détail », **1749** et **2003** à 01:30. Les limites du test ne bougent pas.
- **Le contrôle global des listes** (`v7-controle`, nouveau) : 16 écrans de listes, de 17 à 53 px, à 390 et 375, en clair et en sombre (débordement, contraste, cibles de 44). Aucun défaut ajouté ; les défauts hérités, tous déjà là avant la v13 et relevés sur le code d'avant la tâche, y sont listés avec la taille où ils commencent. À 390, le débordement de côté de l'Historique dès 53 px, de Réglages dès 53, de Soins › Rendez-vous dès 47 et de Soins › Traitement dès 40 ; les cibles trop petites de Réglages › une liste (les flèches « Monter ») dès 23 px. À 375, seul l'Historique change : il déborde dès 47 px. Aucune valeur n'a été desserrée.
- **Les titres des onglets et des écrans poussés gardent 30** (interligne 33), au lieu des 40 de la maquette ; seul Aujourd'hui a le grand titre de 40. Raison : le plan demande l'interlettrage de −0,022 em et un interligne serré, sans changer les tailles ; 40 partout changerait la mise en page et le budget de hauteur de chaque écran.
- **Le grand titre d'Aujourd'hui** : son interligne passe de 47 à 42 (40 / 42, −0,022 em). `v7-aujourdhui.spec.js` attend 42 au lieu de 47, `v12-design.spec.js` et `jetons.test.js` 40 / 42 et −0,022 : c'est le changement voulu par le plan, et la raison est écrite dans les tests. « Congé / repos » y gagne une assertion (une ou deux lignes, une pilule de 44 au moins).
- **Ma journée** (`.liste-evenements`, sur Aujourd'hui) est bien un `.groupe`, mais garde ses filets de 1 px presque pleine largeur (retrait de 14) au lieu du filet de 0,5 px : Aujourd'hui n'est pas dans la liste d'écrans du plan, et ses tests de hauteur sont serrés.
- **En attente de l'utilisateur** (non faits, la tâche ne change aucun ordre, libellé ni fonction) : les cinq portes de l'Analyse (Historique, Épisodes, Explosions, Énergie, Rythmes) restent des tuiles, que la maquette dessine en liste groupée ; la ligne « Pour mes soignants : Export PSY · Vue soignants » de Soins, « Tous les chiffres » de l'Analyse et les cartes des playlists de Mes refuges restent à plat ou en cartes séparées ; les titres de section restent au bord (la maquette les décale de 16).

### Mesures et écarts de la tâche 5 (verre calme, contraste, contrôle global)

- **Le verre de la barre du haut (écart à la spec §3.4)** : la barre rangée prend son verre à elle, `--verre-barre`, à **90 % en clair et 72 % en sombre**, au lieu du verre fin (70 et 66 %), que les capsules du bas gardent. Le texte de la barre se pose à même le verre, sans le dégradé des capsules, et la spec veut 4,5:1 sur tout ce qui défile dessous. Mesuré sur le verre fin, la page défilée, un aplat noir puis blanc posé sous le verre (le blanc et le noir bornent tout ce que le contenu peut y faire passer) : « ‹ Retour » et « Modifier » (`--accent-texte`) n'avaient que **2,71:1** en clair au-dessus du noir (3,19 au-dessus du sapin `#0e3b2e`, l'aplat le plus sombre du thème) et **3,93:1** en sombre au-dessus du blanc. À 90 % en clair : 4,57:1 au-dessus du noir, 4,78 au-dessus du sapin ; à 72 % en sombre : 4,78:1 au-dessus du blanc (le titre compact, `--text`, 5,52). Le verre épais (84 et 82 %) et le verre fin des onglets, posés sur le dégradé du bas, passent tels quels.
- **« Augmenter le contraste »** : le verre presque plein, le fond de la page à **95 %** (les trois verres, dans les deux thèmes : `color-mix` suit `--bg`) ; un contour net de 1,5 en `--text-2` autour de la capsule des onglets, des capsules neutres de la rangée d'actions et de la feuille (en haut et sur les côtés, ses prolongements gardés), un filet de 1,5 sous la barre rangée ; l'anneau d'un aplat à 3 px (tâche 1). « Émotion », un aplat de citron, garde son anneau sans contour. WebKit lit le mélange `color-mix(in srgb, var(--bg) 95%, transparent)` sous la forme `color(srgb …)`, que les tests savent lire.
- **« Réduire la transparence »** : les trois verres deviennent le fond de la page, sans flou. Défaut trouvé : la rangée d'actions d'Aujourd'hui gardait son flou (la règle de `composants.css` perdait contre celle d'`ecrans.css`, de même poids et chargée après) ; sa règle passe dans `ecrans.css`, après celle des capsules. **Le WebKit des tests (Safari 26) ne connaît pas cette requête** : les tests l'émulent : les règles `@media (prefers-reduced-transparency: reduce)` passent à « all » le temps du test, par le CSSOM, car `emulateMedia` n'a pas d'option pour elle ; un navigateur qui l'ignore garde le verre, avec son contraste mesuré.
- **« Réduire les animations »** : vérifié (un segment, un onglet, la barre au défilement, la feuille) ; rien ne glisse, seule la feuille fond (l'opacité, 200 ms). Le contrôle du mouvement (`controle.js`) admet désormais ce fondu court lancé par le code, et lui seul : l'opacité, 200 ms au plus, une fois, noté à part (`window.__fondus`) ; une animation ou une transition CSS, ou une opacité plus longue, reste un mouvement. Son auto-test le vérifie : un fondu de 300 ms est refusé, et l'animation lancée par le code qu'il doit voir (essai-c) passe de l'opacité à un glissement.
- **Le contrôle global sur chaque écran routé** (`v7-controle`, `ECRANS_V13`) : les 44 routes, la page défilée sous la barre en verre, plus la feuille ouverte puis tenue à mi-tirage, un segment touché, un onglet touché dans sa capsule, et le contraste augmenté ; en clair et en sombre, en mouvement réduit ; de 17 à 53 px à 390 (débordement, contraste, cibles de 44, capsules comprises). Aucun défaut ajouté. Les défauts hérités y sont listés : ceux de `HERITES`, et ceux des écrans que le parcours ne voyait pas encore (un autre jour, un jour de l'Historique, le symptôme, Soins par défaut). « Manque de sommeil », libellé figé des déclencheurs (`vocabulaire.js`), est le seul texte que le contrôle des mots interdits retire de ce qu'il lit, là où il s'affiche (son « manque » n'est pas celui d'un jour manqué) ; tout autre « manque » reste une faute.
- **Le texte sur le verre**, un contrôle à part (sa capture passe outre la CSP) : sur chaque écran d'`ECRANS_V13`, à 17, 33 et 53 px, en clair et en sombre, au contraste normal et augmenté, chaque texte du verre garde 4,5:1 et chaque icône 3:1 sur le pire pixel vu sous son encre, l'aplat blanc puis noir posé sous le verre.
- **Le grand titre au bout d'une page courte** (relecture de la tâche 5 ; un défaut de la tâche 2, pas un défaut hérité : la v12.1.2 n'a pas ce fondu) : une page qui ne défilait que de 14 à 47 px laissait au bout les deux titres à mi-fondu. « Tout effacer » à 47 px en 390 × 844 : 33 px de défilement possible, le grand titre à 0,63 de son effacement, soit 2,08:1 en clair et 3,07:1 en sombre. Vus aussi à la sonde, de 17 à 53 px : Soins à 26 px, Bien-être à 44, Export PSY à 36, Après coup à 50 (390 × 844) ; Sauvegarde à 36, Me calmer vite à 20 (375 × 667). Correction (`grand-titre.js`) : de 14 à 48 px de défilement possible, les quatre seuils (de 14 à 44 px pour le grand titre, de 30 à 48 pour la barre) se resserrent dans ce défilement, au même rythme ; au bout de la page, le grand titre est effacé et la barre pleine. Sous 14 px de défilement possible (rien à défiler compris), rien ne bouge et le grand titre reste entier, comme avant la correction (seconde relecture) : resserrés jusque-là, les seuils l'effaçaient en 1 à 7 px de poussée, et en très grand texte, où le titre compact d'un écran poussé se tait (moins de 3 em de place), l'écran restait sans aucun titre, un grand blanc à sa place (Après coup à 49 px et Sauvegarde à 42 px en 390 × 844, 2 et 7 px de défilement possible ; Après coup à 40 px en 375 × 667 ; Après coup à 47 px et Sauvegarde à 40 px en 375 × 812). Le défilement possible se relit à chaque mesure : la hauteur de la page moins la plus grande des deux hauteurs de l'écran, max(innerHeight, clientHeight), car sur iOS la fenêtre visible peut dépasser la mise en page ; compté trop court, il ferait finir les fondus après le bout de la page. La mesure se refait quand la taille du texte change (un ResizeObserver sur le h1) ou le contenu (un MutationObserver sur `.app`), jamais par un observateur de taille sur body ni sur html (`v11-geste.spec.js` l'interdit : « ResizeObserver loop », la leçon de la v11). « Tout effacer » sort des défauts hérités du contrôle global ; un test le garde (`v13-design.spec.js`), à chaque taille de 17 à 53 px, en 390 × 844 et 375 × 667.
- **Le titre compact muet** (troisième relecture de la tâche 5) : la correction d'avant ne tenait que sous 14 px de défilement possible. Au-delà, en très grand texte, le grand titre s'effaçait toujours alors que le titre compact d'un écran poussé se tait (moins de 3 em de place dans la barre : dès 40 px de texte en 390 de large, dès 37 px en 375), et l'écran restait sans aucun titre : Après coup, la liste, à 50 px au bout de la page (16 px de défilement possible, 390 × 844) ; l'Historique à 53 px défilé de 60 px, quand 152 px du grand titre restaient sous la barre ; Réglages › Listes à 53 px (49 px). Le test de `v13-design.spec.js` l'acceptait : il lisait l'opacité du titre compact, pas si son texte s'affichait. Correction (`grand-titre.js`) : à chaque mesure, le hook regarde si le titre compact se tait (son texte caché, ou sa boîte de 3 em au plus) ; muet, le grand titre ne s'efface pas (`progresTitre`, son troisième argument) et passe entier sous la barre en verre, comme sur iOS. La barre prend son verre comme avant, et un seul titre se voit. La mesure se refait déjà quand la taille du texte change (le h1 observé) et à `resize`. Le test vérifie, de 17 à 53 px, en 390 × 844 et 375 × 667, sur les sept écrans courts et sur deux écrans poussés longs (l'Historique, Réglages › Listes) : l'état suit `progresTitre(défilement, défilement possible, titre compact muet)`, et à 60 px (au bout d'une page plus courte) un titre se voit toujours, le h1 entier et en partie sous la barre, ou le titre compact affiché et plein. Reste, sans changement : loin dans une page longue, en très grand texte, aucun titre ne se voit (le grand titre est passé au-dessus, le titre compact se tait).
- **La feuille tenue à mi-tirage, dans les tests** (troisième relecture de la tâche 5) : le test « le texte sur le verre » échouait 2 fois sur 3. L'écran d'avant (la feuille ouverte) remettait le texte à sa taille par défaut, la feuille passait de 717 à 417 px, et le doigt simulé se posait avant que son observateur de taille (`feuille.js`) l'ait vu : il la croyait changée sous le doigt et la recalait de −300 px, au-dessus de sa place. Pas un défaut de l'app (sur l'iPhone, l'observateur passe à l'image suivante, avant le doigt), mais `stabiliser` ne l'attendait pas : son `requestAnimationFrame` est celui de l'horloge simulée, qui ne suit pas les images. `tenirFeuille` (`v7-controle.spec.js`) attend donc une vraie image (un ResizeObserver neuf) avant de poser le doigt, et le test du texte sur le verre ne change plus la taille du texte sur les deux écrans de feuille, où rien n'est mesuré sous le voile. Sonde : 14 échecs sur 20 avant, aucun sur 10 avec l'attente.
- **Vu en passant, non corrigé** (hors de la tâche) : les boutons en verre des écrans de l'émotion, gelés à la v12.1, gardent leur flou avec « Réduire la transparence ».

### Corrections de la relecture finale (17/12)

- **La roue de choix, bande décalée** : le citron d'une roue notée était peint dans la fenêtre du milieu, fixe, et non sur la valeur notée. Dès que la bande glissait (une durée corrigée au doigt, VoiceOver), la valeur au milieu se lisait en `--text` sur le citron (1,16:1 en sombre) et la valeur notée, sortie de la fenêtre, en `--sur-accent` sur la piste (1,00:1 en sombre, invisible) ; en clair, une valeur non notée portait l'aplat et l'anneau d'un choix fait. L'aplat et son anneau sont désormais à la valeur notée (son `::before`, au même retrait de 3 px, 8 dans la paire Contact et Sport) et partent avec elle ; la fenêtre reste toujours `--fenetre`. Au repos, l'aplat couvre la fenêtre et rien ne change de place ; la fenêtre d'une roue notée a un filet de 0,5 px au lieu de son ombre portée, qui aurait dépassé autour de l'aplat. Le contrôle global (`contrastesFaibles`) mesure maintenant chaque valeur sur ce qui est vraiment dessous : son aplat, la fenêtre ou la piste. Test dans `v11-roue.spec.js` : les trois roues, bande décalée d'une valeur, en clair et en sombre, 4,5:1 pour la valeur au milieu et pour la valeur notée.
- **Soins › Traitement, sous le pied collant** : le pied « Ce journal sert à préparer… » s'arrête 16 px au-dessus de la capsule des onglets, et ce qui défile réapparaissait, coupé, entre les deux puis sous la capsule (dès l'ouverture à 375 × 667). Son fond se prolonge jusqu'au bas de l'écran (`.pied-collant::after`, la hauteur de `--reserve-onglets`), sous la capsule, sans allonger la page. Test dans `v13-design.spec.js` : sous le pied, l'écran est le même au pixel près avec et sans le contenu, à 390 et 375, en clair et en sombre, à 17 et 33 px de texte, à quatre hauteurs de défilement.
- **Un test instable stabilisé** : « point de vigilance 2 » de `v9-mot-perso.spec.js` (en très grand texte, les libellés tiennent dans leur disque) échouait par moments chez les relecteurs. `QuatreBulles` ajuste le corps des libellés dans un effet, juste après le premier affichage : à 16,2 px d'abord, les quatre débordent, puis à 12,5 px, 14 ms plus tard, tous tiennent. Le test mesurait une seule fois, parfois entre les deux ; l'app est juste. Les trois mesures (la loupe, le mot à soi, Mes mots) attendent maintenant l'ajustement (`expect.poll`), avec la même exigence, zéro débordement. L'échec n'est pas revenu tout seul ici (18 passages sur 18, dont 8 sous charge) ; l'ajustement retardé de 120 ms, l'ancien test échoue et le nouveau passe ; l'ajustement retiré, le nouveau échoue toujours.
- Aucune valeur de test n'a été desserrée pour ces corrections, et aucun texte visible n'a changé.

### Défauts mineurs corrigés (17/12)

Deux relectures avaient laissé douze défauts mineurs ; l'utilisateur a demandé de les corriger. Au texte par défaut, les écrans n'ont pas bougé d'un pixel (96 captures WebKit comparées, 12 écrans ; seul change le numéro de construction, dans Réglages). Aucun texte visible n'a changé, et aucun test n'a été desserré.

Dans l'app :

- **La barre d'état des écrans de l'émotion et de « Réveil la nuit »** : dans l'app installée, c'est iOS qui peint la bande de l'heure, à la couleur de `theme-color` (`index.html` n'a pas d'`apple-mobile-web-app-status-bar-style`). Elle gardait la couleur de l'app : une bande sapin (`#0a2c22`) au-dessus de `#080b0d` et du noir en sombre, une bande claire au-dessus de « Réveil la nuit » en thème clair (la réserve de la v10). Tant que l'un de ces écrans est ouvert, les deux balises prennent son fond (`useBarreEtat`, `parcours.js`). Elles retrouvent le leur à la sortie, par tous les chemins. Il y a une balise par thème, et c'est le système qui choisit : un changement de thème en route est suivi sans écouteur. `jetons.test.js` tient ces valeurs égales aux jetons. Non vérifié sur un iPhone : des développeurs rapportent que Safari 26 ne lit plus `theme-color`, mais le fond de l'élément fixe du haut. Ces écrans, fixes et opaques, y auraient alors déjà la bonne couleur.
- **Ce qui se cale sous la barre, en très grand texte** : dès 35 px de texte, « ‹ Retour » fait grandir la barre au-delà de 44 px. Le sélecteur de période de Comprendre, calé à 44, passait dessous (de 7 px à 40 px de texte, 16 à 47, 23 à 53), et un contrôle qui reçoit le focus aussi. Sur un écran poussé, `--h-barre-haut` suit maintenant la ligne de « ‹ Retour », en CSS seul, sans observateur (`composants.css`). Pour le focus, la hauteur est en `em` : sur la racine, WebKit compte un `rem` à 16 px quelle que soit la taille du texte.
- **La feuille rattrapée pendant le retour de l'élastique** : elle sautait au premier mouvement du doigt (de −46 à −23 px pour 1 px de doigt), car l'élastique freinait une seconde fois la position affichée. Le doigt repart du tirage qui donne cette position (`inverseElastique`, `ressort.js`). Même calcul quand le contenu arrive pendant que le doigt la tient au-dessus de sa place : elle sautait de 80 px au mouvement suivant.
- **La tête de la feuille ne se sélectionne plus** : tirée à la souris par son titre, la feuille surlignait « Mon plan ». La poignée et la tête seules sont concernées (`user-select`, et l'appui long d'iOS). Le texte du contenu se sélectionne toujours.
- **Le focus au clavier, hors d'Aujourd'hui** : un contrôle atteint à la touche Tab restait caché sous la capsule des onglets (dans WebKit, 4 dans Réglages, 139 dans Réglages › Émotions, 6 dans l'Analyse). Les écrans à capsule gardent maintenant la réserve des onglets (`scroll-padding-bottom`, `--reserve-onglets`). Aujourd'hui garde la sienne, plus haute ; un parcours, sans capsule, n'a rien. Reste, dans WebKit, qu'un champ de texte n'est aligné que sur son curseur : le bas d'un grand champ peut encore passer sous la capsule.

Dans les commentaires du code :

- **Le fond des écrans de l'émotion** (`ecrans.css`, `moment.js`) : deux commentaires disaient encore que c'est celui de l'app. C'est celui de la v12.1 (`--moment-fond`), gelé depuis la v13. Les suivre aurait rebranché ces écrans sur `--bg` et cassé le gel.
- **Le focus des champs** (`composants.css`) : le commentaire disait « un anneau d'accent ». C'est `--focus`, vert sapin en clair et citron en sombre : en clair, le citron n'est jamais un focus.

Dans les tests :

- **Le haut de l'en-tête d'Aujourd'hui** (`v8-fiabilite.spec.js`) : il était attendu au pixel en v12.1, et seulement « 47 px au moins » depuis la v13. Il est de nouveau attendu au pixel, à 47 px, et cette cote est dite plus bas (« Les valeurs de test qui suivent la forme »).
- **Le retour à l'appui** (`v13-design.spec.js`) : le test a échoué une fois, sur une machine chargée. Le doigt était posé puis bougé par deux appels ; s'il passait plus de 60 ms entre les deux, l'app enfonçait le bouton, à raison. Les deux gestes partent maintenant d'un seul appel. L'attente ne change pas : rien ne s'enfonce.
- **La ligne de l'accent de `CLAUDE.md`** (`v12-documentation.test.js`) : une vérification comparait la ligne à elle-même, donc elle était toujours vraie. Elle vérifie maintenant que cette ligne est bien celle de l'accent.
- **Deux mesures prises trop tôt** (`v9-emotion.spec.js`, `v10-police.spec.js`), un ajout hors des douze défauts : les libellés des bulles s'ajustent juste après le premier affichage, et le test pouvait mesurer avant, comme dans `v9-mot-perso.spec.js`. Il attend maintenant l'ajustement, avec la même exigence. Vérifié sur une copie : l'ajustement retardé de 120 ms, les anciens tests échouent et les nouveaux passent ; l'ajustement retiré, les nouveaux échouent.

Dans les documents :

- **L'en-tête de la recette v13** : il citait quatre points d'avant que la v13 remplace. Ils sont six : « La page du soir » de la v12 et celle de la v12.1 donnaient encore les anciennes hauteurs.
- **`npm test` une seule fois, à la fin** : la puce du 16/12 ne disait ni de qui vient la décision, ni qu'elle est une exception limitée aux tâches 4 à 6. Elle le dit, et rappelle que la règle de `CLAUDE.md` n'a pas changé.

### Mesures finales (tâche 6)

- **La page du soir**, remplie comme le contrôle global, à 390 × 844, au texte par défaut, dans WebKit, en clair comme en sombre : **1727 px** (+116 sur la v11, 1611 ; 2 de moins que la v12.1, 1729), **1981 px** avec « Sport en détail » ouvert (+66 sur la v11, 1915 ; 52 de moins que la v12.1, 2033 : ses 7 types d'activité tiennent sur 2 rangées sans la place de la coche). À 01:30, **1749** et **2003 px** : la ligne « Encore jeudi jusqu'à 4 h. » ajoute ses 22 px, et rien d'autre ; +138 sur la v11, toujours au-delà des +120 de la spec v12 §5.4, comme en v12.1 (« En attente de l'utilisateur »). Le bandeau parti a rendu sa hauteur, que la réserve des capsules du bas reprend (`--reserve-actions`). Les limites du test (`v12-design.spec.js`, 120 px sur la v11, et la seule ligne de la veille à 01:30) n'ont pas bougé de toute la v13 ; aucun test n'a été desserré pour elles. La page n'est pas chronométrée : les 30 s restent à vérifier sur l'iPhone (recette v13).
- **Les valeurs de test changées** pendant la v13, chacune avec son chiffre mesuré et sa raison écrite dans le test : le plancher d'écart entre le citron et le jaune des zones, 0,10 (mesuré 0,106), les autres couples gardant 0,12 ; celui du texte d'action et du texte de la zone verte, 0,035 (mesuré 0,038) ; le délai du test « grand texte » de `v7-fondations.spec.js`, de 30 à 90 s (mesuré 28 s), à cause du glissement du pouce ; l'interligne du grand titre d'Aujourd'hui, de 47 à 42 (`v7-aujourdhui.spec.js`, voulu par le plan) ; le contrôle du mouvement, qui admet le seul fondu d'opacité lancé par le code, 200 ms au plus, une fois ; le contrôle des mots interdits, qui laisse passer « Manque de sommeil » ; le verre de la barre du haut, attendu à l'alpha de `--verre-barre` (`v13-design.spec.js`) ; le débord admis de la capsule de la date hors de son en-tête, en très grand texte (`v12-design.spec.js`), de 0,5 à 16,5 px à droite (mesuré 4 px dès 40 px de texte, 378 contre 374 à 390 de large, 363 contre 359 à 375), en clair et en sombre : l'en-tête n'est plus un bandeau bord à bord, il s'arrête à la marge de 16 de la page, où la capsule déborde sans en sortir ; le filtre « couleur de la base » (`jetons.test.js`, et sa copie pour l'encre des graphiques dans `v12-design.spec.js`), de 0,05 à 0,08 de saturation et de 15° (215 à 230) à 60° (120 à 180) de teinte : la base sapin est plus saturée et plus étalée que la base pétrole (mesuré 0,074 au plus, `--fenetre` en sombre, et de 133 à 174° pour les couleurs au-dessus de 0,02 ; 0,049 et de 220 à 228° en v12.1). Élargi, il laisse passer cinq teintes pâles des émotions (les `-tint` et `-tint-2` de Joie et de la zone verte, le `-on` de celle-ci), jamais un plein ni un texte d'émotion, ni l'accent : `jetons.test.js` le vérifie ; la teinte attendue de l'accent et du texte d'action (`jetons.test.js`), de 15° (215 à 230) à 40° (120 à 160) : ils n'ont plus la même (mesuré 125° pour le citron, 156° pour le vert du texte d'action) ; leur saturation minimale, elle, monte de 0,08 à 0,10 (mesuré 0,109). Tout le diff des tests depuis la v12.1.2 a été relu pour cette liste (17/12) : aucune autre valeur n'a été desserrée.
- **Les valeurs de test qui suivent la forme**, sans rien desserrer (la nouvelle cote est attendue au pixel près, comme l'ancienne) : le haut de l'en-tête d'Aujourd'hui, de 0 à 47 px avec la fin du bandeau, qui montait jusqu'en haut de l'écran (`v8-fiabilite.spec.js`, les zones sûres de l'iPhone simulées) ; la marge du bas de cet en-tête, de 18 à 8 px, donc la place gardée sous « Encore jeudi jusqu'à 4 h. », de 10 à 8 px (mesuré 8, toute la marge : `v7-aujourdhui.spec.js`), et sous le message d'échec d'écriture, de 17,5 à 7,5 px (mesuré 8, toujours à 0,5 près : `v12-design.spec.js`) ; les capsules du bas (les onglets, de 50 à 64 ; la rangée d'actions, de 64 à 52, et 10 au-dessus d'eux au lieu de collée ; ses boutons, de 48 à 52) ; ce qui se cale sous la barre du haut (un repli ouvert à 52 px au lieu de 8, le sélecteur de l'Analyse à 44 au lieu de 0) ; les types d'activité, de 3 à 2 rangées sans la place de la coche ; le contraste des libellés d'onglets, toujours à 4,5:1, lu sur `--bg` au lieu de `--barre`, et sur le verre lui-même par le contrôle global ; le contrôle « jamais la couleur seule » (`v7-controle.spec.js`), qui demande, hors des écrans de l'émotion, une graisse de 600 et un aplat ou un anneau à 3:1 de son fond au lieu de la coche (§2.1 b). Les couleurs et les contrastes attendus sont ceux de la palette A.
- **Les écrans de l'émotion** : leurs couleurs calculées sont celles de la v12.1, en clair et en sombre, « C'était vers… », l'écran 3 et « Ce que je faisais » compris (le test du gel, `v13-design.spec.js`), et leurs choix faits gardent leur coche.
- **Version 13.0.0** : `package.json`, puis `npm run precache`, qui réécrit `sw.js` et `js/version.js` ; le cache garde son préfixe `carnet-`. La suite entière (`npm test`) est lancée une fois, après cette tâche (décision du 16/12).
- **Un chemin du plan corrigé** : le plan et la spec §6 nomment `docs/design/v6-specification.md`, qui n'existe pas ; le journal de version est `docs/v6-specification.md`, et c'est lui qui reçoit la section 22.

### Textes nouveaux à relire

Aucun texte nouveau visible dans l'app : la v13 change la forme, pas les mots. Les libellés des boutons et des titres, « Enregistré », le message d'échec d'écriture et « Encore jeudi jusqu'à 4 h. » sont ceux de la v12.1 ; seuls des noms accessibles déjà là ont changé de place (« ‹ Retour » passe dans la barre du haut, sans être copié). Les nouveautés écrites sont dans la documentation : la recette de la v13 et cette entrée.

### En attente de l'utilisateur

- **La recette de la v13** (`docs/recette-iphone.md`, « v13 ») : ce que les captures ne montrent pas, le flou du verre (WebKit sans écran ne le peint pas), le ressort, l'élan de la feuille, l'appui au doigt, le citron au soleil.
- **Publier la v13** : en une fois, avec son accord explicite. La limite gratuite de Netlify est atteinte (la v12.1.2 est encore « Skipped »).
- **La bande de l'heure au-dessus des écrans de l'émotion et de « Réveil la nuit »** : à regarder sur l'iPhone, en thème sombre surtout, où elle était sapin (recette, « Les écrans de l'émotion inchangés »). Aucun essai sans appareil ne la montre.
- **Le doigt tenu sur le titre d'une feuille** : à essayer sur l'iPhone, une seconde, puis tirer (recette, « La feuille tirée au doigt »). Si la loupe d'iOS s'ouvre, le tirage est perdu.
- **Mes choix du §2.1** (a à l) : chacun se renverse sans refonte, en particulier la coche gardée par les écrans de l'émotion (b), le pouce citron (c), la marge basse des capsules (e) et le plancher de 0,10 (k).
- **Ce que la tâche 4 a laissé tel quel**, des changements de structure hors du plan : les cinq portes de l'Analyse en tuiles (une liste groupée dans la maquette), « Tous les chiffres » à plat, la ligne « Pour mes soignants », les cartes des playlists de Mes refuges, les titres de section au bord (décalés de 16 dans la maquette), les titres des onglets et des écrans poussés à 30 (40 dans la maquette), Ma journée avec ses filets de 1 px.
- **Le dégradé du bas**, de 16 px au lieu de 34 : à juger sur l'iPhone ; plus haut, la page du soir dépasserait sa limite.
- **La page du soir avant 4 h** : 1749 px, +138 sur la v11, au-delà des +120 ; en attente depuis la v12.1 (+140 alors).
- **Loin dans une page longue, en très grand texte**, aucun titre ne se voit : le grand titre est passé au-dessus, et le titre compact d'un écran poussé se tait (moins de 3 em de place dans la barre).
- **« Réduire la transparence » sur les écrans de l'émotion** : leurs boutons en verre, gelés à la v12.1, gardent leur flou (vu à la tâche 5, non corrigé : ces écrans ne changent pas en v13).
- **`--barre`**, que plus rien ne peint : à garder ou à retirer.
- Les points en attente des entrées v12.0.0, v12.0.1 et v12.1.0 restent ouverts ; rien n'y est changé sans son accord.
