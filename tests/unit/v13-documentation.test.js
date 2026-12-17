import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { RACINE, lire } from '../aides/fichiers.js';
import { jetons, contraste, ecartOklab, oklch } from '../aides/couleurs.js';

// v13 (tâche 6) · Ce que la v13 laisse écrit (plan 2026-12-14, tâche 6 ; spec 2026-12-14 §4 et §6) : la ligne de l'accent
// de CLAUDE.md passe au citron et dit la fin de la coche hors des écrans de l'émotion ; l'entrée v13.0.0 de docs/decisions.md
// (les décisions du §2 et les choix du §2.1, tels que la spec les écrit, les décisions complémentaires, la palette A et ses
// contrastes recalculés depuis tokens.css, les règles remplacées, les écarts de chaque tâche avec leur raison, les mesures
// finales, ce qui attend l'utilisateur) ; la section v13 de integration.md et du journal de version ; la recette de la v13 ;
// la version 13.0.0. Ce qui reste vrai de la v12 et de la v12.1 est gardé par v12-documentation.test.js.
const doc = (...p) => lire(join(RACINE, ...p));
const entrees = () => doc('docs', 'decisions.md').split(/^(?=## )/m);
const TITRE_V13 = '## 2026-12-14 : v13.0.0, Apple Design, la palette verte A et des choix sans coche';
const entreeV13 = () => entrees().find((e) => e.startsWith(`${TITRE_V13}\n`));
const SPEC = doc('docs', 'superpowers', 'specs', '2026-12-14-emozio-v13-design.md');
// La ligne de l'accent de CLAUDE.md : le vert en v12, le bleu pétrole en v12.1, le citron depuis la v13 (spec v13 §4).
const DEBUT_ACCENT = '- **Une seule couleur d\'accent, le citron (v13).**';
const section = (entree, titre) => {
  const i = entree.indexOf(`### ${titre}\n`);
  assert.ok(i > 0, `${titre} absent`);
  return entree.slice(i).split('\n### ')[0];
};
const puces = (texte) => texte.split('\n').filter((l) => l.startsWith('- '));
const deux = (n) => n.toFixed(2).replace('.', ',');
const trois = (n) => n.toFixed(3).replace('.', ',');

test('CLAUDE.md : la ligne de l\'accent passe au citron (v13), juste avant « Zéro réseau » ; elle dit l\'anneau, le texte d\'action et la fin de la coche hors des écrans de l\'émotion ; plus de « bleu pétrole » ni de « garde sa coche »', () => {
  const claude = doc('CLAUDE.md');
  const lignes = claude.split('\n');
  const reseau = lignes.findIndex((l) => l.startsWith('- **Zéro réseau, zéro CDN.**'));
  assert.ok(reseau > 0, 'règle « Zéro réseau » absente de CLAUDE.md');
  const accent = lignes[reseau - 1];
  assert.ok(accent.startsWith(DEBUT_ACCENT), accent);
  // Son sens ne change pas (spec §4) : « choisi » ou « agir », la forme et son exception, rien sur l'émotion, les graphiques ni
  // la nuit, les couleurs réservées aux émotions, --danger.
  for (const x of ['« choisi » ou « agir », jamais une valeur ni « fait »',
    'jamais un rond ni un point sans icône (seul un bouton rond qui porte une icône, comme le ▶ du lecteur, peut le porter)',
    'rien de lui sur les écrans de l\'émotion, dans les graphiques ni sur « Réveil la nuit »',
    'Les couleurs des 4 zones (et des 7 familles, dans les agrégats de l\'Analyse et Réglages › Émotions) sont réservées aux émotions',
    '`--danger` à ce qui détruit', 'les rubriques n\'ont plus de couleur']) {
    assert.ok(accent.includes(x), `CLAUDE.md, accent : ${x}`);
  }
  // Ce qui change (spec §3.2 et §3.3, carte « coche ») : le citron seulement en aplat en clair, le texte d'action en
  // --accent-texte, plus de coche, l'anneau, et la coche gardée par les seuls écrans de l'émotion.
  for (const x of ['`--accent-texte`', 'Un choix fait n\'a plus de coche (v13)', 'à sa graisse (600, 700 pour un chiffre)', '`aria-pressed`',
    'anneau de 2 px (`--anneau-choix`', 'vert sapin en clair', 'l\'aplat d\'une zone ou d\'une famille', 'jamais à la couleur seule',
    'seuls les écrans de l\'émotion gardent la coche de leurs choix']) {
    assert.ok(accent.includes(x), `CLAUDE.md, accent : ${x}`);
  }
  assert.doesNotMatch(claude, /bleu pétrole/, 'CLAUDE.md dit encore « bleu pétrole »');
  assert.doesNotMatch(claude, /garde sa coche/, 'CLAUDE.md dit encore « garde sa coche »');
  // Le vert de la v12 reste banni (spec §4).
  assert.doesNotMatch(accent, /#1c7d36|#30d158/i);
  // « Rien d'autre » (plan, tâche 6) : les neuf règles qui priment sur tout restent neuf.
  const regles = claude.slice(claude.indexOf('## Règles qui priment sur tout')).split(/\n(?=## )/)[0];
  assert.equal(puces(regles).length, 9);
});

test('docs/decisions.md : l\'entrée v13.0.0, la dernière, ses sources et sa version ; les cinq décisions du §2 et les douze choix du §2.1, tels que la spec les écrit', () => {
  const v13 = entreeV13();
  assert.ok(v13, 'entrée v13.0.0 absente');
  const titres = entrees().map((e) => e.split('\n', 1)[0]);
  assert.equal(titres.at(-1), TITRE_V13);
  assert.equal(titres.at(-2), '## 2026-11-14 : v12.1.0, la palette « 3a » : le bleu pétrole, le bandeau et les pilules');
  assert.deepEqual(entrees().filter((x) => x.includes('**Version 13.0.0**')).map((x) => x.split('\n', 1)[0]), [TITRE_V13]);
  assert.doesNotMatch(v13, /en construction/);
  for (const x of ['docs/superpowers/specs/2026-12-14-emozio-v13-design.md', 'docs/superpowers/plans/2026-12-14-emozio-v13.md',
    'docs/superpowers/plans/2026-12-14-v13-cartes/', 'docs/design/apple-design/maquette.html', '`FORMAT_VERSION` 9', '`DB_VERSION` 6',
    'construite sur la v12.1.2', 'avec l\'accord explicite de l\'utilisateur']) {
    assert.ok(v13.includes(x), x);
  }
  // Les cinq décisions du §2, dans l'ordre : chacune reprend le début en gras de la spec (le dernier point n'en a pas).
  const spec2 = SPEC.slice(SPEC.indexOf('## 2. '), SPEC.indexOf('### 2.1'));
  const debuts = [...spec2.matchAll(/^\d\. (?:\*\*(.+?)\.?\*\*|(Pas de publication sans son accord explicite))/gm)].map((m) => m[1] || m[2]);
  assert.equal(debuts.length, 5);
  const decisions = puces(section(v13, 'Décisions de l\'utilisateur (spec §2, 14/12)'));
  assert.equal(decisions.length, 5);
  debuts.forEach((d, i) => assert.ok(decisions[i].startsWith(`- **${d}`), `décision ${i + 1} : ${d}`));
  [['citron et sapin', 'deux conflits', 'des mesures, pas par un changement de palette'], ['aplat', 'graisse', '`CLAUDE.md`', 'spec v12.1 §3.2'],
    ['le contenu défile dessous'], ['grand titre', 'pouce glissant', 'feuille du bas tirée au doigt', 'listes groupées', 'réglages d\'accessibilité'],
    ['Netlify', '« Skipped »']].forEach((mots, i) => { for (const x of mots) assert.ok(decisions[i].includes(x), `décision ${i + 1} : ${x}`); });
  // Les douze choix du §2.1 (a à l) : la ligne de chaque lettre reprend le choix de la spec (sa part en gras, ou la valeur).
  const lignes = [...SPEC.slice(SPEC.indexOf('### 2.1'), SPEC.indexOf('## 3. ')).matchAll(/^\| ([a-l]) \| [^|]+ \| ([^|]+) \|/gm)];
  assert.deepEqual(lignes.map((m) => m[1]), [...'abcdefghijkl']);
  const choix = puces(section(v13, 'Mes choix (spec §2.1, à relire)'));
  assert.equal(choix.length, 12);
  for (const [, lettre, colonne] of lignes) {
    const ligne = choix.find((l) => l.startsWith(`- **${lettre} · `));
    assert.ok(ligne, `choix ${lettre} absent`);
    const attendu = (/\*\*(.+?)\*\*/.exec(colonne) || [, colonne.trim()])[1];
    assert.ok(ligne.replaceAll('**', '').toLowerCase().includes(attendu.toLowerCase()), `choix ${lettre} : ${attendu}`);
  }
  // Les décisions prises après le premier arrêt de la tâche 1 (14/12) et celle du 16/12.
  const complement = section(v13, 'Décisions complémentaires (14 et 16/12)');
  for (const x of ['`--c-fill`', '1,32:1', '`--action-on`', '1,28:1', '#40535a', '#e8f1f4', '#627a83', '#c3d6dd', '`--moment-fond`', 'v9-emotion', 'v9-mot-perso',
    'v10-apres-emotion', 'v11-emotion-clair', 'v7-parcours', '`v12-documentation.test.js`', 'le tableau du §3.1 de la spec', '**`npm test` complet, une seule fois, à la fin**',
    // Relecture finale (17/12) : une exception de l'utilisateur, pour trois tâches ; la règle de CLAUDE.md n'a pas changé.
    'décision de l\'utilisateur, pour les tâches 4 à 6 de la v13 seulement', 'La règle de `CLAUDE.md` (`npm test` avant tout commit qui touche `public/`) reste la règle']) {
    assert.ok(complement.includes(x), `décisions complémentaires : ${x}`);
  }
});

test('l\'entrée v13.0.0 : la palette A, ses jetons et leurs contrastes recalculés depuis tokens.css, les écarts de couleur mesurés, les règles remplacées', () => {
  const v13 = entreeV13();
  const { clair, sombre } = jetons(doc('public', 'css', 'tokens.css'));
  const palette = section(v13, 'La palette A (spec §3.1, tâche 1)');
  for (const n of ['bg', 'surface', 'surface-2', 'barre', 'line', 'contour', 'text', 'text-2', 'desactive', 'piste', 'fenetre', 'rond', 'accent', 'sur-accent',
    'accent-texte', 'anneau-choix', 'focus', 'donnee', 'donnee-1', 'donnee-2', 'donnee-3']) {
    assert.ok(palette.includes(`\`--${n}\` ${clair[n]} / ${sombre[n]}`), `palette : --${n} ${clair[n]} / ${sombre[n]}`);
  }
  for (const x of ['`--verre`', '`--verre-epais`', '`--verre-barre`', '`--verre-bord`', '`--ombre`', '`--scrim`', '70 %', '84 %', '66 %', '82 %',
    '#fdfefc en clair, #0a2c22 en sombre', 'L\'icône ne change pas', '`.ecran-noir`', 'les 4 zones et les 7 familles']) {
    assert.ok(palette.includes(x), `palette : ${x}`);
  }
  // Les contrastes, recalculés (WCAG) : « clair / sombre », chacun tel que les jetons le donnent.
  const contrastes = palette.slice(palette.indexOf('**Les contrastes**')).replaceAll('**', '');
  const paire = (a, b) => `${deux(contraste(clair[a], clair[b]))}:1 / ${deux(contraste(sombre[a], sombre[b]))}:1`;
  for (const [a, b] of [['text', 'bg'], ['text', 'surface'], ['text-2', 'bg'], ['text-2', 'surface'], ['text-2', 'surface-2'], ['sur-accent', 'accent'],
    ['accent-texte', 'bg'], ['accent-texte', 'surface'], ['accent-texte', 'surface-2'], ['contour', 'bg'], ['contour', 'surface'], ['contour', 'surface-2'],
    ['donnee', 'surface'], ['donnee-2', 'surface']]) {
    assert.ok(contrastes.includes(`\`--${a}\` sur \`--${b}\` : ${paire(a, b)}`), `contrastes : --${a} sur --${b}, ${paire(a, b)}`);
  }
  // Le citron seul sur la base claire, sous 3:1 : la raison de l'anneau ; l'anneau sur le citron et sur le jaune d'une zone.
  for (const x of [`${deux(contraste(clair.accent, clair.bg))}:1 sur le fond clair`, `${deux(contraste(clair.accent, clair.surface))}:1 sur \`--surface\``,
    `${deux(contraste(clair['anneau-choix'], clair.accent))}:1 sur le citron`, `${deux(contraste(clair['anneau-choix'], clair['c-zone-jaune-fill']))}:1 sur le jaune`]) {
    assert.ok(contrastes.includes(x), `contrastes : ${x}`);
  }
  assert.ok(contraste(clair.accent, clair.bg) < 3);
  // Les deux conflits de la spec §5.1, mesurés, avec leur plancher (jetons.test.js).
  const ecarts = section(v13, 'Mesures et écarts de la tâche 1 (palette A, écrans de l\'émotion gelés, choix sans coche)');
  for (const x of [trois(ecartOklab(clair.accent, clair['c-zone-jaune-fill'])), '**0,10**', trois(ecartOklab(clair.accent, clair['c-emo-joie-fill'])),
    trois(ecartOklab(clair['accent-texte'], clair['c-zone-vert-text'])), '**0,035**', 'la rampe', '3 px en `--text`', '`--moment-fond`', '`--moment-surface`',
    '`--moment-surface-2`', '`--moment-texte-2`', '`--moment-ligne`', '`--moment-contour-fixe`']) {
    assert.ok(ecarts.includes(x), `écarts de la tâche 1 : ${x}`);
  }
  assert.equal(trois(ecartOklab(clair.accent, clair['c-zone-jaune-fill'])), '0,106');
  // Les règles remplacées (spec §4), chacune avec ce qui la remplace.
  const regles = section(v13, 'Les règles remplacées (spec §4)');
  for (const x of ['« Une seule couleur d\'accent, le bleu pétrole (v12.1) »', '« Une seule couleur d\'accent, le citron (v13) »', '« Un choix fait garde sa coche »',
    'spec v12.1 §3.2', 'spec v12 §5.4', '« jamais la couleur seule »', '« Rien ne change de taille »', '#1C7D36', '#30D158', 'reste banni']) {
    assert.ok(regles.includes(x), `règles remplacées : ${x}`);
  }
});

// Les écarts de chaque tâche, chacun écrit avec sa raison, dans la section de sa tâche (consigne de la tâche 6).
test('l\'entrée v13.0.0 : les écarts des tâches 2 à 5, chacun avec sa raison', () => {
  const v13 = entreeV13();
  const attendus = {
    'Mesures et écarts de la tâche 2 (grand titre, fin du bandeau, capsules flottantes)': ['16 px', '34 dans la maquette', 'sa taille s\'arrête à 20 px',
      'en flex', '20,9 em', '14,5 em', 'à 375 de large, dès le texte par défaut, comme en v12.1', '« Émotion » garde son nom', '**`--barre`**', 'plus rien ne le peint'],
    'Mesures et écarts de la tâche 3 (ressort, pouce glissant, feuille tirée au doigt, retour à l\'appui)': ['de 30 à 90 s', '28 s', 'de 333 à 400 ms',
      '`carte-du-bas.js`', '`confirmation.js`', '`base.css`', '`ui/animer.js`', '`tests/unit/appui.test.js`', 'neutre (`--surface-2`)', 'rgba(10, 9, 8, .38)',
      'sans être affaiblis'],
    'Mesures et écarts de la tâche 4 (listes groupées, typographie resserrée)': ['`.groupe`', '0,5 px', 'pointer-events', '`--surface-2`', '40 / 42',
      'de 47 à 42', '**Les titres des onglets et des écrans poussés gardent 30**', '40 de la maquette', 'les cinq portes de l\'Analyse', '« Tous les chiffres »',
      '« Pour mes soignants', 'les titres de section restent au bord', '**Ma journée**', 'retrait de 14', 'dès 53 px', 'dès 47', 'dès 40', 'dès 23 px',
      'À 375, seul l\'Historique change'],
    'Mesures et écarts de la tâche 5 (verre calme, contraste, contrôle global)': ['`--verre-barre`', '**90 % en clair et 72 % en sombre**', '2,71:1', '3,19',
      '3,93:1', '`window.__fondus`', 'un fondu de 300 ms', '(essai-c)', '« Manque de sommeil »', '`vocabulaire.js`', 'CSSOM', '`emulateMedia`',
      '`color(srgb …)`', 'max(innerHeight, clientHeight)', 'un ResizeObserver', 'un MutationObserver sur `.app`', 'ni sur html', '`v11-geste.spec.js`',
      'Sous 14 px de défilement possible'],
  };
  for (const [titre, mots] of Object.entries(attendus)) {
    const s = section(v13, titre);
    for (const x of mots) assert.ok(s.includes(x), `${titre} : ${x}`);
  }
});

test('l\'entrée v13.0.0 : les mesures finales (la page du soir, sous son budget, aucun test desserré en silence), les textes nouveaux, ce qui attend l\'utilisateur', () => {
  const v13 = entreeV13();
  const finales = section(v13, 'Mesures finales (tâche 6)');
  for (const x of ['**1727 px**', '**1981 px**', '**1749**', '**2003 px**', '+116', '1611', '1729', '2033', '+138', 'Les limites du test', 'n\'ont pas bougé',
    'les 30 s restent à vérifier sur l\'iPhone (recette v13)', '`npm run precache`', 'préfixe `carnet-`', '**Version 13.0.0**',
    // L'écart au plan de la tâche 6 : le journal de version n'est pas dans docs/design/.
    '`docs/design/v6-specification.md`', '`docs/v6-specification.md`']) {
    assert.ok(finales.includes(x), `mesures finales : ${x}`);
  }
  assert.doesNotMatch(v13, /se remplit (toujours )?en moins de 30 s/);
  // Les valeurs de test changées pendant la v13, chacune avec son chiffre mesuré.
  const changes = finales.split('\n').find((l) => l.startsWith('- **Les valeurs de test changées**'));
  assert.ok(changes, 'valeurs de test changées absentes');
  for (const x of ['0,10 (mesuré 0,106)', '0,035 (mesuré 0,038)', 'de 30 à 90 s (mesuré 28 s)', 'de 47 à 42', '200 ms au plus', '« Manque de sommeil »', '`--verre-barre`',
    // Relecture de la tâche 6 : la liste se disait complète sans ces trois-là.
    'de 0,5 à 16,5 px à droite (mesuré 4 px dès 40 px de texte, 378 contre 374 à 390 de large, 363 contre 359 à 375)',
    'de 0,05 à 0,08 de saturation et de 15° (215 à 230) à 60° (120 à 180) de teinte', 'de 15° (215 à 230) à 40° (120 à 160)']) {
    assert.ok(changes.includes(x), `valeurs changées : ${x}`);
  }
  // Les chiffres mesurés des deux filtres de couleur (jetons.test.js), recalculés depuis les jetons.
  const { clair, sombre } = jetons(doc('public', 'css', 'tokens.css'));
  const base = [clair, sombre].flatMap((t) => Object.entries(t)
    .filter(([n, v]) => /^#[0-9a-f]{6}$/i.test(v) && !/^c-(emo|zone)-|^moment-|^(accent|accent-texte|action|focus|danger)$/.test(n)).map(([, v]) => oklch(v)))
    .filter((o) => o.C >= 0.02);
  const [c, h] = [base.map((o) => o.C), base.map((o) => o.H)];
  assert.ok(changes.includes(`mesuré ${trois(Math.max(...c))} au plus, \`--fenetre\` en sombre, et de ${Math.round(Math.min(...h))} à ${Math.round(Math.max(...h))}°`), 'le filtre de la base');
  const [citron, vert] = [clair.accent, clair['accent-texte']].map(oklch);
  assert.ok(changes.includes(`mesuré ${Math.round(citron.H)}° pour le citron, ${Math.round(vert.H)}° pour le vert du texte d'action`), 'le filtre de l\'accent');
  assert.ok(changes.includes(`de 0,08 à 0,10 (mesuré ${trois(Math.min(citron.C, vert.C))})`), 'la saturation de l\'accent');
  // La liste dit les tolérances que les tests portent : la capsule (v12-design.spec.js), les deux filtres (jetons.test.js et sa copie).
  const [e2e, unit] = [doc('tests', 'e2e', 'v12-design.spec.js'), doc('tests', 'unit', 'jetons.test.js')];
  assert.ok(e2e.includes('r.right <= b.right + 16.5'), 'la capsule de la date');
  for (const t of [e2e, unit]) assert.ok(t.includes('o.C < 0.02 || (o.C < 0.08 && o.H >= 120 && o.H <= 180)') && t.includes('0,074'), 'le filtre de la base et son chiffre mesuré');
  // Ce qui suit la forme sans rien desserrer est dit à part : la marge du bas de l'en-tête, et les cotes que le plan a changées.
  const suivent = finales.split('\n').find((l) => l.startsWith('- **Les valeurs de test qui suivent la forme**'));
  assert.ok(suivent, 'valeurs qui suivent la forme absentes');
  for (const x of ['le haut de l\'en-tête d\'Aujourd\'hui, de 0 à 47 px', 'de 18 à 8 px', 'de 10 à 8 px (mesuré 8', 'de 17,5 à 7,5 px (mesuré 8', 'de 3 à 2 rangées', '3:1']) assert.ok(suivent.includes(x), `valeurs qui suivent la forme : ${x}`);
  assert.match(section(v13, 'Textes nouveaux à relire'), /Aucun texte nouveau/);
  const attente = section(v13, 'En attente de l\'utilisateur');
  for (const x of ['`docs/recette-iphone.md`', '**Publier la v13**', '**Mes choix du §2.1**', '**Ce que la tâche 4 a laissé tel quel**', '**La page du soir avant 4 h**',
    '**Loin dans une page longue, en très grand texte**', '**« Réduire la transparence » sur les écrans de l\'émotion**', 'v12.0.0, v12.0.1 et v12.1.0 restent ouverts',
    // Ce que seul l'iPhone montre, des défauts mineurs du 17/12.
    '**La bande de l\'heure au-dessus des écrans de l\'émotion et de « Réveil la nuit »**', '**Le doigt tenu sur le titre d\'une feuille**']) {
    assert.ok(attente.includes(x), `en attente : ${x}`);
  }
});

// Les défauts mineurs des deux relectures (17/12), corrigés à la demande de l'utilisateur : une puce par défaut, et une pour les
// deux tests qui pouvaient mesurer trop tôt.
test('l\'entrée v13.0.0 : les douze défauts mineurs corrigés (17/12), chacun avec sa raison', () => {
  const mineurs = puces(section(entreeV13(), 'Défauts mineurs corrigés (17/12)'));
  const attendus = [['`theme-color`', '`useBarreEtat`', 'Non vérifié sur un iPhone'], ['`--h-barre-haut`', '« ‹ Retour »'], ['`inverseElastique`', 'le contenu arrive'], ['`user-select`', '« Mon plan »'],
    ['`scroll-padding-bottom`', '`--reserve-onglets`'], ['`--moment-fond`', 'cassé le gel'], ['`--focus`', 'jamais un focus'], ['`v8-fiabilite.spec.js`', '47 px'],
    ['60 ms', '`v13-design.spec.js`'], ['`v12-documentation.test.js`', 'toujours vraie'], ['`v9-emotion.spec.js`', '`v10-police.spec.js`', '120 ms', 'hors des douze défauts'],
    ['« La page du soir »', 'six'], ['`npm test`', 'exception']];
  assert.equal(mineurs.length, attendus.length);
  attendus.forEach((mots, i) => { for (const x of mots) assert.ok(mineurs[i].includes(x), `défaut mineur ${i + 1} : ${x}`); });
  // Les deux réserves d'origine sur la barre d'état (v9, v10) disent qu'elles sont levées.
  for (const debut of ['- **La barre d\'état en thème clair au-dessus des écrans noirs**', '- **« Réveil la nuit » la nuit**']) {
    const ligne = doc('docs', 'decisions.md').split('\n').find((l) => l.startsWith(debut));
    assert.ok(ligne && ligne.includes('Levé en v13 (17/12)') && ligne.includes('`useBarreEtat`'), debut);
  }
});

// La règle de forme a son exception, partout où elle est écrite (v12-documentation.test.js) : l'entrée v13 aussi.
test('« jamais un rond ni un point » dit son exception dans l\'entrée v13.0.0 et dans la section v13 de integration.md', () => {
  const design = doc('docs', 'design', 'integration.md');
  for (const [nom, texte] of Object.entries({ 'entrée v13.0.0': entreeV13(), 'integration.md, v13': design.slice(design.search(/^## v13 : /m)) })) {
    const plat = texte.replace(/\s+/g, ' ');
    for (const o of plat.matchAll(/jamais un rond ni un point/gi)) {
      assert.ok(plat.slice(o.index, o.index + 300).includes('bouton rond qui porte une icône'), `${nom} : la règle sans son exception`);
    }
  }
});

test('la section v13 de integration.md (après la v12.1, le haut du fichier y renvoie) et du journal de version', () => {
  const design = doc('docs', 'design', 'integration.md');
  const titre = design.match(/^## v13 : .*\(14\/12\)$/m);
  assert.ok(titre, 'section v13 absente de docs/design/integration.md');
  assert.ok(titre.index > design.search(/^## v12\.1 : /m), 'la section v13 suit la section v12.1');
  const v13 = design.slice(titre.index);
  for (const x of ['docs/superpowers/specs/2026-12-14-emozio-v13-design.md', 'docs/decisions.md', 'docs/design/apple-design/maquette.html', '#fdfefc', '#0a2c22',
    '#c6f36b', '#1b7447', '`--anneau-choix`', '**Un choix fait, sans coche**', '**Le grand titre qui se range**', '**Le bas d\'écran en capsules**',
    '**Le mouvement**', '**Les listes groupées**', '**Les réglages d\'accessibilité**', '**Les écrans de l\'émotion, gelés**', '**Écarts à la maquette**', '1727 px']) {
    assert.ok(v13.includes(x), `integration.md, v13 : ${x}`);
  }
  // Le haut du fichier, qui dit l'état actuel des jetons et de la sélection, renvoie à la v13 sans effacer la v12.1.
  const haut = design.slice(0, titre.index);
  assert.match(haut, /En v13 :\s+la palette verte A/);
  assert.match(haut, /En v13 : l'aplat citron/);
  assert.match(haut, /En v12\.1 : l'aplat pétrole/);
  const spec = doc('docs', 'v6-specification.md');
  const i = spec.indexOf('## 22. v13 (14/12)');
  assert.ok(i > spec.indexOf('## 21. v12.1 (14/11)'), 'section v13 absente du journal de version, ou avant la v12.1');
  for (const x of ['docs/superpowers/specs/2026-12-14-emozio-v13-design.md', 'docs/decisions.md', 'le citron', 'sans coche', 'format 9', '`DB_VERSION` 6']) {
    assert.ok(spec.slice(i).includes(x), `journal de version, v13 : ${x}`);
  }
});

// La recette de la v13 : dix points, à cocher ; son compte tient quand l'utilisateur en coche un, ou qu'une section suit.
const sectionDe = (recette) => { const i = recette.indexOf('\n## v13\n'); return i < 0 ? '' : recette.slice(i + 1).split(/\n(?=## )/)[0]; };

test('docs/recette-iphone.md, « v13 » : les dix points du plan (tâche 6), et leur compte tient quand l\'utilisateur en coche un', () => {
  const recette = doc('docs', 'recette-iphone.md');
  assert.ok(recette.includes('\n## v13\n'));
  assert.ok(recette.indexOf('\n## v13\n') > recette.indexOf('\n## v12.1\n'), 'la recette v13 suit la v12.1');
  const v13 = sectionDe(recette);
  for (const x of ['**Les verts, en clair et en sombre**', '`#fdfefc`', '`#0a2c22`', '**Le citron au soleil**', 'l\'intensité « 7 » d\'un épisode', 'VoiceOver dit « sélectionné »',
    '**Les capsules du bas**', '**Le titre qui se range**', '**Les pouces**', '**La feuille tirée au doigt**', 'lentement', 'coup sec', 'vers le haut',
    '**L\'appui**', '**Les trois réglages d\'accessibilité**', '« Réduire les animations »', '« Réduire la transparence »', '« Augmenter le contraste »',
    '**Les écrans de l\'émotion inchangés**', '**La page du soir**', 'chacun en moins de 30 s']) {
    assert.ok(v13.includes(x), `recette v13 : ${x}`);
  }
  // Les points des sections d'avant que la v13 rend faux sont nommés en tête, par leur titre : ils restent tels quels plus haut.
  // « La page du soir » y est deux fois (v12 et v12.1) : ses hauteurs et les rangées du sport (relecture finale, 17/12).
  const tete = v13.split(/^- \[[ xX]\] /m)[0];
  const remplaces = [['v12', ['Le vert, en clair et en sombre', 'La page du soir']], ['v12.1', ['Les couleurs, en clair et en sombre', 'Le bandeau d\'Aujourd\'hui', 'Les pilules', 'La page du soir']]];
  for (const [version, titres] of remplaces) {
    const avant = recette.split(/\n(?=## )/).find((x) => x.startsWith(`## ${version}\n`));
    for (const t of titres) {
      assert.ok(avant.includes(`**${t}**`), `recette ${version} : ${t}`);
      assert.ok(tete.includes(`« ${t} »`), `recette v13, en tête : ${t}`);
    }
  }
  assert.equal(remplaces.flatMap(([, titres]) => titres).length, 6);
  for (const x of ['Six points d\'avant', '« La page du soir » (v12 et v12.1)', '116 px de plus qu\'en v11', '138 avant 4 h', 'sur 2 rangées']) assert.ok(tete.includes(x), `recette v13, en tête : ${x}`);
  const cochee = recette.replace('- [ ] **La feuille tirée au doigt**', '- [x] **La feuille tirée au doigt**');
  assert.notEqual(cochee, recette);
  const suivie = `${cochee.trimEnd()}\n\n## v14\n\n- [ ] Un point d'après.\n`;
  for (const r of [recette, cochee, suivie]) assert.equal((sectionDe(r).match(/^- \[[ xX]\] /gm) || []).length, 10);
});

test('la version 13.0.0 : package.json et js/version.js (écrit par npm run precache)', () => {
  assert.equal(JSON.parse(doc('package.json')).version, '13.0.0');
  assert.match(doc('public', 'js', 'version.js'), /^export const VERSION_APP = '13\.0\.0';$/m);
});
