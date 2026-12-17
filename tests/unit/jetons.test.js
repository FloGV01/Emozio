import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { RACINE, lister, rel, lire, sansCommentaires } from '../aides/fichiers.js';
import { contraste, ecartTeinte, ecartOklab, oklch, jetons, FAMILLES_ROUE, ZONES_ROUE, ROLES } from '../aides/couleurs.js';
import { FOND_EMOTION, FOND_NUIT } from '../../public/js/ui/composants/parcours.js';

// v7 · Fondations 2b (plan v7, tâche 1) : jetons des 7 familles de la roue des émotions, en clair et en sombre ; contraste
// AA ; aucune variable CSS sans valeur. v9 (tâche 3) : les 4 zones de la carte des émotions. v12 (tâche 3, spec §5.2 et
// §5.3) : une seule couleur d'accent et plus de couleur de rubrique. v12.1 (spec 2026-11-14 §3.1, §3.2 et §5) : la palette
// « 3a » de Claude Design (docs/design/retour-claude-design-v3/tokens-3a.css), une base presque blanche aux surfaces
// teintées de bleu pétrole, et l'accent pétrole, à la place de la base neutre façon iOS et du vert B de la v12. v13 (spec
// 2026-12-14 §3.1 à §3.3, tâche 1) : la palette A, une base vert sapin et l'accent citron, posé en aplat avec un anneau de
// 2 px (--anneau-choix) ; plus de coche hors des écrans de l'émotion, gelés aux valeurs de la v12.1.
const CSS = lister(join(RACINE, 'public', 'css'), (p) => p.endsWith('.css'));
const JS = lister(join(RACINE, 'public', 'js'), (p) => p.endsWith('.js') && !p.includes('/vendor/'));
const TOKENS = lire(join(RACINE, 'public', 'css', 'tokens.css'));
const { clair, sombre, sombreSeul } = jetons(TOKENS);
const THEMES = [['clair', clair], ['sombre', sombre]];
// v12.1 : un gris, ou une teinte de la base pétrole (teinte de 215 à 230°, saturation sous 0,05) : la base et l'encre. Depuis
// la v13, il ne vaut plus que pour les écrans de l'émotion, gelés aux valeurs de la v12.1 (--moment-*).
const petrole = (v) => { const o = oklch(v); return o.C < 0.02 || (o.C < 0.05 && o.H >= 215 && o.H <= 230); };
// v13 (palette A) : un gris, ou une teinte de la base sapin (teinte de 120 à 180°, saturation sous 0,08) : la base et l'encre.
// L'accent, le citron, a une teinte voisine, bien plus saturée (0,10 au moins). Plus large que celui de la v12.1 (15° et 0,05),
// parce que la base sapin est plus saturée et plus étalée : mesuré 0,074 au plus (--fenetre en sombre) et de 133 à 174° pour les
// couleurs au-dessus de 0,02 (0,049 et de 220 à 228° en v12.1). Ce qu'il laisse passer en plus est vérifié plus bas.
const sapin = (v) => { const o = oklch(v); return o.C < 0.02 || (o.C < 0.08 && o.H >= 120 && o.H <= 180); };
// La référence de la v12.1 (palette 3a de Claude Design) : les écrans de l'émotion et « Réveil la nuit » en gardent les valeurs.
const V121 = jetons(lire(join(RACINE, 'docs', 'design', 'retour-claude-design-v3', 'tokens-3a.css')));
// Les règles d'un sélecteur (exact, parmi ceux d'une règle coupés aux virgules), leurs déclarations à la suite.
const declDe = (selecteur) => REGLES.filter(([sel]) => sel.split(/,(?![^(]*\))/).map((x) => x.trim()).includes(selecteur)).map(([, d]) => d).join(' ');
const TOUTES = [...FAMILLES_ROUE.map((f) => `emo-${f}`), ...ZONES_ROUE.map((z) => `zone-${z}`)];
// Les règles des feuilles, sans commentaires : [sélecteur, déclarations].
const REGLES = CSS.flatMap((f) => [...sansCommentaires(lire(f)).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map((m) => [m[1].replace(/\s+/g, ' ').trim(), m[2].replace(/\s+/g, ' ').trim(), rel(f)]));

test('aucune variable CSS non définie : chaque var(--x) des feuilles (et du JS) est déclarée dans une feuille', () => {
  const declarees = new Set();
  const fautes = [];
  for (const f of CSS) for (const m of sansCommentaires(lire(f)).matchAll(/(--[\w-]+)\s*:/g)) declarees.add(m[1]);
  for (const f of [...CSS, ...JS]) {
    for (const m of sansCommentaires(lire(f)).matchAll(/var\(\s*(--[\w-]+)/g)) if (!declarees.has(m[1])) fautes.push(`${rel(f)} : ${m[1]}`);
  }
  assert.deepEqual([...new Set(fautes)], []);
});

test('v10 : une seule police, la police système : ni --police-serif, ni ui-serif, ni Georgia, ni New York dans public/, commentaires compris', () => {
  const textes = lister(join(RACINE, 'public'), (p) => /\.(css|js|html)$/.test(p) && !p.includes('/vendor/'));
  assert.ok(textes.length > CSS.length, 'le CSS, le JS et le HTML sont lus');
  const fautes = [];
  for (const f of textes) {
    for (const m of lire(f).matchAll(/--police-serif|ui-serif|georgia|new york|(?<!sans-)serif/gi)) fautes.push(`${rel(f)} : ${m[0]}`);
  }
  assert.deepEqual(fautes, []);
  assert.match(TOKENS, /--police: -apple-system/);
});

test('v10 : docs/design/integration.md ne donne plus la serif pour l\'état actuel : chaque mention dit jusqu\'à quand (la v7 hors du relevé, la v10 dans le relevé)', () => {
  const lignes = lire(join(RACINE, 'docs', 'design', 'integration.md')).split('\n');
  const mentions = lignes.filter((l) => /ui-serif|new york|serif/i.test(l));
  assert.equal(mentions.length, 3);
  assert.deepEqual(mentions.filter((l) => !/jusqu'à la v7|police système depuis la v10/.test(l)), []);
});

// ---------- v12 · La base et l'accent (spec §5.2 et §5.3) ; v12.1 : les valeurs 3a ; v13 : la palette A ----------
const BASE = ['bg', 'surface', 'surface-2', 'barre', 'line', 'contour', 'text', 'text-2', 'desactive', 'piste', 'fenetre',
  'accent', 'sur-accent', 'accent-texte', 'donnee', 'donnee-1', 'donnee-2', 'donnee-3'];
// Le tableau de la spec v13 §3.1, qui fait foi : « | `--bg` | #fdfefc | #0a2c22 | », la première valeur de chaque case.
const SPEC_V13 = lire(join(RACINE, 'docs', 'superpowers', 'specs', '2026-12-14-emozio-v13-design.md'));
const PALETTE_A = Object.fromEntries([...SPEC_V13.slice(SPEC_V13.indexOf('### 3.1'), SPEC_V13.indexOf('### 3.2'))
  .matchAll(/^\| `--([\w-]+)` \| (#[0-9a-f]{6})[^|]*\| (#[0-9a-f]{6})[^|]*\|$/gm)].map((m) => [m[1], [m[2], m[3]]]));

test('v13 : la base et l\'accent de la palette A, aux valeurs exactes du tableau de la spec §3.1, en clair et en sombre ; les dérivés, les nouveaux jetons ; --action et --action-on restent les alias de l\'accent ; un choix non fait a le fond --surface', () => {
  assert.deepEqual(Object.keys(PALETTE_A), ['bg', 'surface', 'surface-2', 'line', 'contour', 'text', 'text-2', 'accent', 'sur-accent', 'accent-texte', 'fenetre', 'donnee']);
  for (const [n, [c, s]] of Object.entries(PALETTE_A)) assert.deepEqual([clair[n], sombre[n]], [c, s], `--${n}`);
  // Les dérivés (carte « couleurs » du plan, lot 1) : la barre, le désactivé, la piste de la roue, le rond (sombre) et la rampe
  // des graphiques, calculés sur la base A ; leurs contrastes sont vérifiés plus bas. La rampe sombre de la carte (#3c584e,
  // #95a79c, #eef6ea) laissait le pas moyen et le haut à 2,29:1 (v8-fiabilite en demande 2,5) et le haut à 2,36:1 de --donnee
  // (moins de 2 demandé) : elle est recalculée sur l'axe sapin, entre --surface et --text.
  assert.deepEqual(['barre', 'desactive', 'piste', 'rond', 'donnee-1', 'donnee-2', 'donnee-3'].map((n) => clair[n]),
    ['#f6faf3', '#c0ccc7', '#eef6ea', '#ffffff', '#c7d2ce', '#66837a', '#0e3b2e']);
  assert.deepEqual(['barre', 'desactive', 'piste', 'rond', 'donnee-1', 'donnee-2', 'donnee-3'].map((n) => sombre[n]),
    ['#0c3428', '#456156', '#0e3b2e', '#134a3a', '#2a5245', '#738f82', '#d4e1d4']);
  // Les nouveaux jetons : l'anneau d'un aplat de citron (sapin en clair, transparent en sombre, où le citron tient seul), le
  // focus, le verre, l'ombre et le voile. Tâche 5 : le verre de la barre du haut (--verre-barre), plus dense que le verre fin
  // (90 % en clair, 72 % en sombre) : le texte de la barre y garde 4,5:1 du blanc au noir (tokens.css ; v7-controle.spec.js).
  const NOUVEAUX = ['anneau-choix', 'anneau-epaisseur', 'focus', 'verre', 'verre-epais', 'verre-barre', 'verre-bord', 'ombre', 'scrim'];
  assert.deepEqual(NOUVEAUX.map((n) => clair[n]),
    ['#0e3b2e', '2px', '#0e3b2e', 'rgba(253, 254, 252, .70)', 'rgba(253, 254, 252, .84)', 'rgba(253, 254, 252, .90)', 'rgba(255, 255, 255, .70)', '0 10px 30px rgba(14, 59, 46, .16)', 'rgba(14, 59, 46, .34)']);
  assert.deepEqual(NOUVEAUX.map((n) => sombre[n]),
    ['transparent', '2px', '#c6f36b', 'rgba(10, 44, 34, .66)', 'rgba(10, 44, 34, .82)', 'rgba(10, 44, 34, .72)', 'rgba(255, 255, 255, .10)', '0 10px 30px rgba(0, 0, 0, .55)', 'rgba(0, 0, 0, .55)']);
  // Ne pas appeler un jeton --anneau : le nom est celui du focus des écrans de l'émotion (.moment-plein, ecrans.css).
  assert.equal(clair.anneau, undefined);
  // Les alias : déclarés une fois, sur la racine, et jamais redéfinis en sombre (ils y suivent l'accent du thème).
  const racine = sansCommentaires(TOKENS).match(/^:root\s*\{([\s\S]*?)\n\}/m)[1];
  assert.match(racine, /--action: var\(--accent\);/);
  assert.match(racine, /--action-on: var\(--sur-accent\);/);
  assert.equal(sombreSeul.action, undefined);
  assert.equal(sombreSeul['action-on'], undefined);
  for (const [, t] of THEMES) assert.deepEqual([t.action, t['action-on'], t['fond-choix']], [t.accent, t['sur-accent'], t.surface]);
  // theme-color et le manifest : le fond de chaque thème (le manifest n'en a qu'un : celui du clair). L'icône ne change pas.
  const index = lire(join(RACINE, 'public', 'index.html'));
  assert.match(index, /<meta name="theme-color" content="#fdfefc" media="\(prefers-color-scheme: light\)">/);
  assert.match(index, /<meta name="theme-color" content="#0a2c22" media="\(prefers-color-scheme: dark\)">/);
  assert.deepEqual([clair.bg, sombre.bg], ['#fdfefc', '#0a2c22']);
  const manifest = JSON.parse(lire(join(RACINE, 'public', 'manifest.webmanifest')));
  assert.deepEqual([manifest.background_color, manifest.theme_color], ['#fdfefc', '#fdfefc']);
});

// Corrections d'après la relecture finale (17/12) : au-dessus d'un écran plein qui n'a pas le fond de l'app, la barre d'état prend
// celui de l'écran (parcours.js, useBarreEtat). Ses couleurs y sont écrites en valeurs (une balise meta ne lit pas un jeton) :
// elles restent celles des jetons.
test('v13 : la barre d\'état des écrans de l\'émotion et de « Réveil la nuit » (parcours.js) a le fond de leurs jetons, dans les deux thèmes', () => {
  assert.deepEqual(FOND_EMOTION, { clair: clair['moment-fond'], sombre: sombre['moment-fond'] });
  const nuit = sansCommentaires(TOKENS).match(/\.ecran-noir\s*\{[^}]*?--bg:\s*(#[0-9a-f]{6});/)[1];
  assert.deepEqual(FOND_NUIT, { clair: nuit, sombre: nuit });
});

// v13 (spec §2.1 a et §3.1) : les écrans de l'émotion gardent les valeurs de la v12.1 (palette 3a, tokens-3a.css), en clair et
// en sombre. Leurs jetons sont écrits en valeurs : un var(--text-2), un var(--surface)… se résoudrait sur la racine, au vert
// de la v13. .moment-plein redéclare la base sur eux.
test('v13 : les écrans de l\'émotion gelés aux valeurs de la v12.1, en valeurs (sans var()), en clair et en sombre ; .moment-plein redéclare la base sur eux', () => {
  const attendus = (r) => ({ 'moment-fond': r.bg, 'moment-surface': r.surface, 'moment-surface-2': r['surface-2'], 'moment-texte': r.text,
    'moment-texte-2': r['text-2'], 'moment-ligne': r.line, 'moment-gris': r['text-2'], 'moment-contour': r.contour, 'moment-focus': r.text });
  for (const [theme, t, r] of [['clair', clair, V121.clair], ['sombre', sombre, V121.sombre]]) {
    const a = attendus(r);
    for (const [n, v] of Object.entries(a)) assert.equal(t[n], v, `${theme} --${n}`);
    // Le fond d'un choix et le filet de ces écrans : --surface et --line de la v12.1 en clair, ceux de tokens-3a.css en sombre.
    assert.equal(t['moment-choix'], theme === 'clair' ? r.surface : r['moment-choix'], `${theme} --moment-choix`);
    assert.equal(t['moment-filet'], theme === 'clair' ? r.line : r['moment-filet'], `${theme} --moment-filet`);
  }
  // En valeurs, sur la racine claire : aucun --moment-* n'y lit un autre jeton.
  const racine = sansCommentaires(TOKENS).match(/^:root\s*\{([\s\S]*?)\n\}/m)[1];
  assert.deepEqual([...racine.matchAll(/--(moment-[\w-]+):\s*var\(/g)].map((m) => m[1]), []);
  // .moment-plein : la base redéclarée sur le gel, l'anneau d'un aplat sans couleur et le focus à l'encre de ces écrans.
  const d = declDe('.moment-plein');
  for (const x of ['--bg: var(--moment-fond);', '--surface: var(--moment-surface);', '--surface-2: var(--moment-surface-2);', '--text: var(--moment-texte);',
    '--text-2: var(--moment-texte-2);', '--line: var(--moment-ligne);', '--anneau-choix: transparent;', '--focus: var(--moment-focus);']) {
    assert.ok(d.includes(x), `.moment-plein : ${x}`);
  }
});

// Relecture de la tâche 4 : la marge était restée à 14, celle du lot 2b, au lieu des 16 de la spec. v12.1 (3a) : cartes de 24,
// grand titre 40/47 ; --r-moyen, --r-bouton et --r-petit ne changent pas (les tuiles de l'Analyse les lisent), ce qui se
// touche passe en pilule par sélecteur. v13 (spec §2.1 i et §3.5, tâche 4) : l'interligne du grand titre se resserre, à 1,05 de
// sa taille comme dans la maquette (42 au texte par défaut, 47 en v12.1 ; 50,4 au plafond de 48) ; sa taille ne change pas.
test('v12.1 : les formes : rayon des cartes 24, marge 16, grand titre de 40 (plafonné à 48 ; interligne serré depuis la v13), titre de section 22/28, libellé d\'onglet 10 ; les rayons 12, 12 et 10 inchangés', () => {
  assert.deepEqual(['r-carte', 'marge', 't-grand-titre', 'l-grand-titre', 't-titre-section', 'l-titre-section', 't-onglet'].map((n) => clair[n]),
    ['24px', '16px', 'min(2.35rem, 48px)', 'calc(var(--t-grand-titre) * 1.05)', '1.294rem', '1.647rem', '10px']);
  assert.deepEqual(['r-moyen', 'r-bouton', 'r-petit', 'r-feuille'].map((n) => clair[n]), ['12px', '12px', '10px', '24px']);
  for (const n of ['r-carte', 'marge', 't-grand-titre', 'l-grand-titre']) assert.equal(sombreSeul[n], undefined, n);
});

// v12.1 : les règles de formes-3a.css, fondues dans composants.css et ecrans.css : chacune de leurs déclarations est dans une
// règle d'un des mêmes sélecteurs. La bande du bas (.action-bande, .fab) a sa règle, plus forte, sous .actions-flottantes : la
// pilule y est posée (README : « les boutons de la bande en pilule »). Décision de l'utilisateur du 16/11 (« niveau design,
// fais comme Claude Design a défini ») : aucun écart de forme. La pastille, le bouton de segmenté et la capsule de la date
// (.sur-titre) reprennent le rayon 999 de la planche (26, puis la moitié de la hauteur d'une ligne, depuis la relecture de la
// tâche A et la relecture finale), « En consultation » (.pilule) aussi, comme un .btn.
// v13 (spec §3.4, tâche 2) : le bandeau teinté d'Aujourd'hui disparaît ; ses quatre déclarations ne sont plus dans les
// feuilles, et la capsule de la date, posée sur le fond de la page, passe de --bg à --surface (la maquette). Elles sont
// remplacées, pas oubliées : la nouvelle règle est vérifiée plus bas.
const REMPLACEES_V13 = new Set([
  '.entete-jour { margin: calc(-1 * var(--zone-haut)) calc(-1 * var(--marge)) 8px; }',
  '.entete-jour { padding: calc(var(--zone-haut) + 10px) var(--marge) 18px; }',
  '.entete-jour { background: var(--surface); }',
  '.entete-jour { border-radius: 0 0 30px 30px; }',
  '.sur-titre { background: var(--bg); }',
]);
test('v12.1 : les formes 3a sont fondues dans les feuilles : chaque déclaration de formes-3a.css est dans une règle d\'un de ses sélecteurs, sans écart (hors ce que la v13 remplace)', () => {
  const FORMES = sansCommentaires(lire(join(RACINE, 'docs', 'design', 'retour-claude-design-v3', 'formes-3a.css')));
  const selecteurs = (sel) => sel.split(/,(?![^(]*\))/).map((x) => x.replace(/\s+/g, ' ').trim());
  const PLUS_FORTS = { '.action-bande': '.actions-flottantes .action-bande', '.fab': '.actions-flottantes .fab' };
  const fautes = [];
  const remplacees = [];
  let n = 0;
  for (const [, sel, corps] of FORMES.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const s of selecteurs(sel)) {
      for (const [, prop, val] of corps.matchAll(/([\w-]+)\s*:\s*([^;]+);/g)) {
        n += 1;
        const decl = `${prop}: ${val.trim()};`;
        if (REMPLACEES_V13.has(`${s} { ${decl} }`)) { remplacees.push(`${s} { ${decl} }`); continue; }
        // Un élément de la bande : sa règle sous .actions-flottantes, et la sienne seule s'il en a une (.fab, hors de la bande).
        const cibles = PLUS_FORTS[s] ? [PLUS_FORTS[s], ...(REGLES.some(([x]) => selecteurs(x).includes(s)) ? [s] : [])] : [s];
        if (!cibles.every((c) => REGLES.some(([x, d]) => selecteurs(x).includes(c) && d.includes(decl)))) fautes.push(`${s} { ${decl} }`);
      }
    }
  }
  assert.ok(n >= 30, `${n} déclarations lues`);
  assert.deepEqual(fautes, []);
  assert.deepEqual(remplacees.sort(), [...REMPLACEES_V13].sort(), 'les déclarations que la v13 remplace sont toutes dans la planche');
  // Ce qui les remplace : l'en-tête sans fond, sans rayon ni marges négatives ; la date en capsule --surface.
  const regle = (sel) => REGLES.filter(([x]) => selecteurs(x).includes(sel)).map(([, d]) => d).join(' ');
  assert.doesNotMatch(regle('.entete-jour'), /background|border-radius|margin/);
  assert.match(regle('.entete-jour'), /padding: 12px 0 8px;/);
  assert.match(regle('.sur-titre'), /background: var\(--surface\);/);
  // Aucune règle d'un élément que la planche met en pilule n'y remet un autre rayon que 999 (le segmenté « petit » avait
  // --r-petit, la pastille et le segmenté 26, la capsule de la date la moitié de sa hauteur, « En consultation » 26) ; une
  // règle qui vise un de ces éléments par une autre de ses classes est vue par le contrôle global (v7-controle.spec.js,
  // PILULES_PLANCHE), sur chaque écran du parcours.
  const PILULES = /\.(pastille|segmente|roue-choix|btn|puce-reglage|action-bande|fab|exercice-court|sur-titre|pilule)(?![\w-])/;
  const remis = REGLES.filter(([sel, d]) => sel.split(/,(?![^(]*\))/).some((x) => PILULES.test(x)) && /border-radius: (?!999px;)/.test(d)).map(([sel]) => sel);
  assert.deepEqual(remis, []);
  for (const sel of ['.pastille', '.segmente button', '.sur-titre', '.pilule', '.btn']) {
    assert.ok(REGLES.some(([x, d]) => x.split(/,(?![^(]*\))/).map((y) => y.trim()).includes(sel) && d.includes('border-radius: 999px;')), `${sel} : rayon 999`);
  }
  // Ce que la planche ne nomme pas garde son rayon : « Mémo vocal » (12) et « Arrêter » (8) restent des rectangles arrondis.
  const rayonDe = (sel) => REGLES.filter(([x]) => x.split(/,(?![^(]*\))/).map((y) => y.trim()).includes(sel)).flatMap(([, d]) => [...d.matchAll(/border-radius: ([^;]+);/g)].map((m) => m[1]));
  assert.deepEqual([rayonDe('.btn-memo'), rayonDe('.btn-arreter')], [['var(--r-bouton)'], ['8px']]);
});

test('v12 : AA du texte et du texte secondaire sur le fond, la carte et --surface-2 ; l\'accent et le texte posé dessus à 4,5:1 au moins', () => {
  for (const [theme, t] of THEMES) {
    for (const fond of ['bg', 'surface', 'surface-2']) {
      assert.ok(contraste(t.text, t[fond]) >= 4.5, `${theme} : texte sur ${fond}`);
      assert.ok(contraste(t['text-2'], t[fond]) >= 4.5, `${theme} : texte secondaire sur ${fond} (${contraste(t['text-2'], t[fond]).toFixed(2)})`);
    }
    assert.ok(contraste(t['sur-accent'], t.accent) >= 4.5, `${theme} : sur l'accent (${contraste(t['sur-accent'], t.accent).toFixed(2)})`);
  }
});

// v12.1 : --accent-texte, plus foncé que --accent en clair, tient 4,5:1 sur les surfaces teintées, --surface-2 comprise
// (4,73:1 ; 4,49:1 en v12, d'où la règle « jamais un lien sur --surface-2 », gardée par prudence : tests/aides/controle.js).
// v13 : le vert du texte d'action (#1b7447) y tient 4,79:1.
test('v12.1 : un lien (--accent-texte) à 4,5:1 au moins sur le fond, la carte, --surface-2 et la barre, en clair et en sombre', () => {
  for (const [theme, t] of THEMES) {
    for (const fond of ['bg', 'surface', 'surface-2', 'barre']) {
      assert.ok(contraste(t['accent-texte'], t[fond]) >= 4.5, `${theme} : lien sur ${fond} (${contraste(t['accent-texte'], t[fond]).toFixed(2)})`);
    }
  }
  assert.equal(contraste(clair['accent-texte'], clair['surface-2']).toFixed(2), '4.79');
});

// v12.1 : --accent (l'aplat) est plus clair que --accent-texte en clair (4,32:1 sur le fond, 3,97:1 sur --surface) : un
// texte ou une icône qui ouvre quelque chose prend --accent-texte, jamais --accent ni son alias --action (relevé par le
// contrôle de contraste de v12-spotify.spec.js : « Retour », « Modifier », « Coller un lien » sous 4,5:1).
test('v12.1 : aucun texte à l\'aplat de l\'accent : color ne lit jamais --accent ni --action, seulement --accent-texte', () => {
  const fautes = REGLES.filter(([, d]) => /(^|[\s;{])color:\s*var\(--(accent|action)\)/.test(d)).map(([sel, , f]) => `${f} : ${sel}`);
  assert.deepEqual(fautes, []);
  assert.ok(contraste(clair.accent, clair.bg) < 4.5, 'en clair, l\'aplat seul ne tient pas 4,5:1 sur le fond');
  assert.ok(REGLES.some(([sel, d]) => sel === 'a' && d.includes('color: var(--accent-texte);')));
});

// v13 : les contrastes de la palette A, recalculés depuis les jetons, au centième près (les valeurs de la v12.1, celles du
// README de Claude Design, restent dans docs/decisions.md, entrée v12.1.0). Le citron porte le texte sapin à 9,76:1 ; seul, il
// n'a que 1,26:1 sur le fond clair et 1,16:1 sur la carte : d'où son anneau sapin (--anneau-choix, 9,76:1 sur lui) dès qu'il
// est un aplat, et jamais un trait ni un indicateur en clair (spec §3.2).
test('v13 : les contrastes de la palette A, recalculés depuis les jetons, en clair et en sombre ; le citron sous 3:1 en clair, porté par son anneau sapin', () => {
  const ATTENDUS = [
    ['text', 'bg', 12.33, 13.61], ['text', 'surface', 11.29, 11.29], ['text-2', 'bg', 6.46, 9.44], ['text-2', 'surface', 5.91, 7.83],
    ['text-2', 'surface-2', 5.42, 6.37], ['sur-accent', 'accent', 9.76, 9.76], ['accent-texte', 'bg', 5.71, 11.77],
    ['accent-texte', 'surface', 5.23, 9.76], ['accent-texte', 'surface-2', 4.79, 7.95], ['accent-texte', 'barre', 5.47, 10.69],
    ['contour', 'bg', 4.40, 5.01], ['contour', 'surface', 4.03, 4.16], ['contour', 'surface-2', 3.70, 3.38], ['donnee', 'surface', 7.20, 4.79],
    ['donnee-2', 'surface', 3.73, 3.55], ['focus', 'bg', 12.33, 11.77], ['focus', 'surface', 11.29, 9.76],
  ];
  const fautes = ATTENDUS.flatMap(([a, b, c, s]) => [['clair', clair, c], ['sombre', sombre, s]]
    .filter(([, t, v]) => contraste(t[a], t[b]).toFixed(2) !== v.toFixed(2))
    .map(([theme, t, v]) => `${theme} : --${a} sur --${b}, ${contraste(t[a], t[b]).toFixed(2)} au lieu de ${v.toFixed(2)}`));
  assert.deepEqual(fautes, []);
  assert.deepEqual([contraste(clair.accent, clair.bg).toFixed(2), contraste(clair.accent, clair.surface).toFixed(2)], ['1.26', '1.16']);
  assert.equal(contraste(clair['anneau-choix'], clair.accent).toFixed(2), '9.76');
  // En sombre, le citron tient seul : 11,77:1 sur le fond, 9,76:1 sur la carte.
  for (const fond of ['bg', 'surface', 'surface-2']) assert.ok(contraste(sombre.accent, sombre[fond]) >= 3, `sombre : citron sur ${fond}`);
});

test('v12 : le contour (choix non faits, champs, roues) à 3:1 au moins sur le fond, la carte et --surface-2', () => {
  for (const [theme, t] of THEMES) {
    for (const fond of ['bg', 'surface', 'surface-2']) {
      assert.ok(contraste(t.contour, t[fond]) >= 3, `${theme} : contour sur ${fond} (${contraste(t.contour, t[fond]).toFixed(2)})`);
    }
  }
});

// Relecture de la tâche 3 : « Réveil la nuit » (.parcours.ecran-noir) redéclare son contour, sa carte et --surface-2. Son
// contour (champs, rail et bouton de l'interrupteur éteint) suit la même règle, sur ses propres fonds (il était à 2,81:1 sur
// la carte et 2,60:1 sur --surface-2), et reste plus sombre que son texte : la nuit n'éclaire pas la chambre.
test('v12 : la nuit aussi, le contour de .parcours.ecran-noir à 3:1 au moins sur son fond, sa carte et son --surface-2, plus sombre que son texte', () => {
  const declare = (selecteur) => Object.fromEntries(REGLES.filter(([sel]) => sel === selecteur)
    .flatMap(([, d]) => [...d.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])));
  const nuit = { ...declare('.ecran-noir'), ...declare('.parcours.ecran-noir') };
  for (const n of ['bg', 'surface', 'surface-2', 'contour', 'text']) assert.match(nuit[n] || '', /^#[0-9a-f]{6}$/, `--${n} de la nuit`);
  assert.equal(nuit.contour, declare('.parcours.ecran-noir').contour, 'le contour est redéclaré par .parcours.ecran-noir');
  for (const fond of ['bg', 'surface', 'surface-2']) {
    assert.ok(contraste(nuit.contour, nuit[fond]) >= 3, `nuit : contour sur ${fond} (${contraste(nuit.contour, nuit[fond]).toFixed(2)})`);
  }
  assert.ok(contraste(nuit.contour, nuit.bg) < contraste(nuit.text, nuit.bg), 'nuit : le contour moins clair que le texte');
});

// v12.1 : l'accent pétrole est loin de la menthe dans les deux thèmes (en v12, le vert iPhone sombre en était à 0,07). Il est
// plus près de la zone bleue (≈ 0,11 en clair), dont sa teinte reste à plus de 40° : c'est la forme qui les sépare (jamais un
// rond ni un point d'accent) et les lieux (pas d'accent sur les écrans de l'émotion ni dans les graphiques, plus bas).
// v13 : le citron est à 0,130 de la menthe (0,142 de son texte en sombre), le vert du texte d'action à 0,31 au moins ; la
// zone bleue est loin (141°).
test('v12.1 : l\'accent est loin de la menthe des zones (ΔE OKLab ≥ 0,12), en clair et en sombre, et à 40° au moins de la teinte de la zone bleue ; l\'encre des graphiques, de la teinte de la base, se voit sur la carte', () => {
  // La menthe : le plein de la zone verte (bulles, points, cases), son accent et son texte en sombre.
  const menthe = [clair['c-zone-vert-fill'], sombre['c-zone-vert'], sombre['c-zone-vert-text']];
  assert.deepEqual(menthe, ['#4ce39b', '#4ce39b', '#44dd95']);
  for (const [theme, t] of THEMES) {
    for (const m of menthe) {
      for (const n of ['accent', 'accent-texte']) assert.ok(ecartOklab(t[n], m) >= 0.12, `${n} ${theme} et ${m} : ${ecartOklab(t[n], m).toFixed(3)}`);
    }
    for (const b of [t['c-zone-bleu'], t['c-zone-bleu-fill']]) assert.ok(ecartTeinte(t.accent, b) >= 40, `${theme} : accent et zone bleue ${b}, ${ecartTeinte(t.accent, b).toFixed(0)}°`);
  }
  for (const [theme, t] of THEMES) {
    // L'encre (v12.1 ; v13 : de la base sapin) : à peine teintée, de la teinte de la base, jamais aussi saturée que l'accent.
    for (const n of ['donnee', 'donnee-1', 'donnee-2', 'donnee-3']) assert.ok(sapin(t[n]), `${theme} : --${n} (${t[n]}), une encre de la base`);
    assert.ok(contraste(t.donnee, t.surface) >= 4.5, `${theme} : --donnee sur la carte`);
    assert.ok(contraste(t['donnee-2'], t.surface) >= 3, `${theme} : --donnee-2, contour du pas le plus discret, sur la carte`);
    // Les écarts de la rampe (v8-fiabilite, Q29) : le moyen et le haut à 2,5:1 au moins, le discret et le moyen à 1,9 (2,4 en
    // sombre), et le haut à moins de 2:1 de --donnee (le losange Bien-être et « nuit bien » ne diffèrent que par la forme).
    assert.ok(contraste(t['donnee-2'], t['donnee-3']) >= 2.5, `${theme} : --donnee-2 et --donnee-3`);
    assert.ok(contraste(t['donnee-1'], t['donnee-2']) >= (theme === 'clair' ? 1.9 : 2.4), `${theme} : --donnee-1 et --donnee-2`);
    assert.ok(contraste(t.donnee, t['donnee-3']) < 2, `${theme} : --donnee et --donnee-3`);
  }
});

// Relecture finale de la v12.1 : l'accent pétrole est voisin de Sérénité (turquoise), surtout en sombre (teintes à 26°, même
// clarté). Ce sont la forme et les lieux qui les séparent : l'accent n'est jamais une marque de graphique, Sérénité jamais un
// contrôle. Les jetons, définitifs (spec v12.1 §3.1), ne changent pas sans l'accord de l'utilisateur (docs/decisions.md,
// v12.1.0, « En attente de l'utilisateur ») ; ce garde-fou fige les écarts d'aujourd'hui (ΔE OKLab au plus près : 0,058 en
// clair, entre --accent-texte et --c-emo-serenite-text ; 0,048 en sombre, entre l'accent et --c-emo-serenite-text), pour
// qu'ils ne rétrécissent pas. v13 : 0,073 en clair (le vert du texte d'action et --c-emo-serenite-text) et 0,192 en sombre
// (le citron et --c-emo-serenite-text) ; les planchers ne bougent pas.
test('v12.1 : l\'accent ne se rapproche pas de Sérénité : ΔE OKLab de l\'accent et du texte d\'action à 0,055 au moins de ses rôles --c, -fill et -text en clair, à 0,045 au moins en sombre', () => {
  for (const [theme, t, plancher] of [['clair', clair, 0.055], ['sombre', sombre, 0.045]]) {
    for (const a of ['accent', 'accent-texte']) {
      for (const r of ['', '-fill', '-text']) {
        const d = ecartOklab(t[a], t[`c-emo-serenite${r}`]);
        assert.ok(d >= plancher, `${theme} : --${a} et --c-emo-serenite${r}, ΔE OKLab ${d.toFixed(3)}`);
      }
    }
  }
});

// v13 (spec §2.1 k et §5.1) : le citron et les couleurs des émotions. Le plancher du projet est de 0,12 (ΔE OKLab) entre
// l'accent et le plein (--c, -fill) de chaque famille et de chaque zone, dans les deux thèmes. Un seul couple passe dessous,
// le citron et le jaune de la zone (#ffd04c), à 0,106 : la palette est choisie, son plancher est de 0,10. C'est l'anneau sapin
// de l'aplat qui distingue un choix d'une émotion (et, en sombre, la forme et les lieux : jamais un rond d'accent, aucun accent
// sur les écrans de l'émotion). Voisins mesurés en v13 : Tristesse 0,121, Joie 0,126, menthe 0,130.
// Le vert du texte d'action (--accent-texte, #1b7447 en clair) est à 0,038 du texte de la zone verte (#006941) : ils ne se
// côtoient pas (l'un dit une action, l'autre une émotion). Plancher explicite de 0,035, sous la mesure, à ne pas baisser sans
// l'accord de l'utilisateur. Ses autres voisins en clair : le texte de Joie (0,059), de Sérénité (0,073), de Tristesse (0,093).
test('v13 : le citron à 0,12 au moins du plein de chaque famille et de chaque zone, sauf la zone jaune (0,10, mesuré 0,106) ; le vert du texte d\'action à 0,035 au moins du texte de la zone verte (mesuré 0,038)', () => {
  for (const [theme, t] of THEMES) {
    for (const c of TOUTES) {
      for (const r of ['', '-fill']) {
        const d = ecartOklab(t.accent, t[`c-${c}${r}`]);
        const plancher = c === 'zone-jaune' ? 0.10 : 0.12;
        assert.ok(d >= plancher, `${theme} : citron et --c-${c}${r} (${t[`c-${c}${r}`]}), ΔE OKLab ${d.toFixed(3)}`);
      }
    }
  }
  assert.equal(ecartOklab(clair.accent, clair['c-zone-jaune-fill']).toFixed(3), '0.106');
  const vert = ecartOklab(clair['accent-texte'], clair['c-zone-vert-text']);
  assert.ok(vert >= 0.035, `le vert du texte d'action et le texte de la zone verte, ΔE OKLab ${vert.toFixed(3)}`);
  assert.equal(vert.toFixed(3), '0.038');
});

test('v12 : les rubriques n\'ont plus de couleur : ni --c-<rubrique>, ni --chart-*, ni .teinte-*, ni --r-icone, dans aucune feuille', () => {
  const RUBRIQUES = ['lieu', 'sommeil', 'contact', 'sport', 'traitement', 'positifs', 'humeur', 'episode', 'symptome', 'difficile', 'energie', 'explosions'];
  const motif = new RegExp(`--c-(${RUBRIQUES.join('|')})\\b|--chart-|\\.teinte-|--r-icone`, 'g');
  const fautes = [];
  for (const f of CSS) for (const m of sansCommentaires(lire(f)).matchAll(motif)) fautes.push(`${rel(f)} : ${m[0]}`);
  assert.deepEqual(fautes, []);
  // Les couleurs de la base, des familles et des zones seulement : hors des familles, des zones et de l'accent, chaque
  // couleur de jeton est un gris ou une teinte de la base (v12.1 : pétrole, de 215 à 230° ; v13 : sapin, de 120 à 180°,
  // saturation sous 0,08), sauf --danger. Le focus est sapin en clair, citron en sombre. Les écrans de l'émotion, gelés
  // (--moment-*), gardent la base pétrole de la v12.1. L'accent est bien plus saturé (0,10 au moins, mesuré 0,109 ; 0,08 en
  // v12.1), d'une teinte voisine : de 120 à 160°, au lieu de 215 à 230 en v12.1, car le citron (125°) et le vert du texte
  // d'action (156°) n'ont plus la même.
  for (const [theme, t] of THEMES) {
    const teintes = Object.entries(t).filter(([n, v]) => /^#[0-9a-f]{6}$/i.test(v) && !/^c-(emo|zone)-|^moment-|^(accent|accent-texte|action|focus)$/.test(n) && !sapin(v));
    assert.deepEqual(teintes.map(([n]) => n), ['danger'], theme);
    const moment = Object.entries(t).filter(([n, v]) => /^moment-/.test(n) && /^#[0-9a-f]{6}$/i.test(v) && !petrole(v));
    assert.deepEqual(moment.map(([n]) => n), [], `${theme} : les écrans de l'émotion, à la base pétrole de la v12.1`);
    for (const n of ['accent', 'accent-texte']) assert.ok(oklch(t[n]).C >= 0.10 && oklch(t[n]).H >= 120 && oklch(t[n]).H <= 160, `${theme} : --${n}`);
    assert.equal(t.focus, theme === 'clair' ? t.text : t.accent, `${theme} : --focus`);
  }
});

// v13 (relecture de la tâche 6) : le filtre « couleur de la base », élargi avec la palette A, reste au plus près d'elle (ses
// extrêmes mesurés, écrits plus haut et dans docs/decisions.md), et ne confond toujours pas la base avec ce qui porte un sens :
// ni l'accent, ni un plein (--c, -fill) ou un texte (-text) d'émotion. Des émotions, il ne laisse passer que cinq teintes pâles
// ou une encre (celui de la v12.1 n'en laissait passer aucune).
test('v13 : le filtre « couleur de la base » : 0,074 de saturation au plus et de 133 à 174° mesurés ; il refuse l\'accent et chaque plein ou texte d\'émotion', () => {
  const mesures = THEMES.flatMap(([, t]) => Object.entries(t)
    .filter(([n, v]) => /^#[0-9a-f]{6}$/i.test(v) && !/^c-(emo|zone)-|^moment-|^(accent|accent-texte|action|focus|danger)$/.test(n))
    .map(([n, v]) => ({ n, ...oklch(v) })).filter((o) => o.C >= 0.02));
  const pire = mesures.reduce((a, b) => (b.C > a.C ? b : a));
  assert.deepEqual([pire.n, pire.C.toFixed(3)], ['fenetre', '0.074']);
  assert.deepEqual([Math.min, Math.max].map((f) => Math.round(f(...mesures.map((o) => o.H)))), [133, 174]);
  for (const [theme, t] of THEMES) {
    for (const n of ['accent', 'accent-texte']) assert.ok(!sapin(t[n]), `${theme} : --${n}`);
    for (const c of TOUTES) for (const r of ['', '-fill', '-text']) assert.ok(!sapin(t[`c-${c}${r}`]), `${theme} : --c-${c}${r} (${t[`c-${c}${r}`]})`);
    const passent = TOUTES.flatMap((c) => ROLES.map((r) => `c-${c}${r}`)).filter((n) => oklch(t[n]).C >= 0.02 && sapin(t[n]));
    assert.deepEqual(passent, ['c-emo-joie-tint', 'c-emo-joie-tint-2', 'c-zone-vert-on', 'c-zone-vert-tint', 'c-zone-vert-tint-2'], theme);
  }
});

// v12 (9/9), contrôle global : les 12 couleurs de rubrique du lot 2b et la rampe du sommeil, telles que la v11.0.0 les
// déclarait (six rôles en clair, quatre en sombre), ne reviennent nulle part dans public/ : ni leurs valeurs (écrites en dur
// dans une feuille, un écran, une icône ou le manifest), ni leurs noms, ni une classe teinte-. Deux valeurs sont aussi celles
// d'une famille d'émotion, qui les garde (le texte posé sur Dégoût et sur Peur) : elles ne comptent pas.
const LOT_2B = {
  lieu: '#937c61 #cfb69a #171008 #f6ede2 #ecddcd #67543e #ccb397 #261c11 #362919 #d0baa1',
  sommeil: '#5f74e4 #829afc #0e111b #e9eeff #d5dffe #3d4daa #9fb3fc #161c36 #20284b #a7bafe',
  contact: '#1090a3 #27d0eb #071417 #d5f5fc #b6eaf5 #0c6371 #1fcde8 #002228 #00323a #1fd4f0',
  sport: '#279936 #6bd672 #0c140c #e1f5e0 #caeaca #046b1b #68d36f #0c230d #133416 #7bd77f',
  traitement: '#8c6aca #b392f6 #131019 #f0ebff #e3dafb #624595 #c1a6fc #221b31 #2f2543 #c7aefe',
  positifs: '#938013 #efd127 #141207 #f4efd5 #e9e1b7 #665801 #d2b723 #241e00 #332b01 #d8be34',
  humeur: '#ca4b85 #ff88b9 #190e12 #fee7ef #ffd1e1 #93285c #ff8ebc #311420 #441c2d #fe9ac2',
  episode: '#b156b7 #dc7ee2 #160f16 #fbe7fc #f3d4f4 #803385 #ed8ef3 #2b162c #3b1f3d #ee9af3',
  symptome: '#02967c #1ae7c2 #081511 #d7f7ed #baecdd #056755 #0dd5b2 #00241c #00342a #09dcb8',
  difficile: '#5885ab #85b4dc #0a131a #e5f0fa #d1e2f1 #365c7b #8ebde6 #141f29 #1d2d3b #9ac3e7',
  energie: '#b96a00 #fca34c #181008 #ffeada #fbd8bb #804802 #fc9e3f #301903 #422301 #fea753',
  explosions: '#a7725a #c79077 #190f0a #f9ebe5 #f0dad1 #784c38 #e2a88f #281a14 #39261e #e4b19a',
  'chart-sommeil': '#c5d0f3 #7e93e2 #4455c2 #394473 #6073c7 #9fb3fe',
};

test('v12 : aucune trace des 12 couleurs de rubrique du lot 2b dans public/ : ni leurs valeurs, ni leurs noms, ni une classe teinte-', () => {
  assert.equal(Object.keys(LOT_2B).length, 13);
  const emotions = new Set(THEMES.flatMap(([, t]) => Object.entries(t).filter(([n]) => /^c-(emo|zone)-/.test(n)).map(([, v]) => String(v).toLowerCase())));
  const valeurs = Object.values(LOT_2B).flatMap((l) => l.split(' '));
  assert.equal(valeurs.length, 12 * 10 + 6);
  const gardees = valeurs.filter((v) => emotions.has(v));
  assert.deepEqual(gardees, ['#131019', '#190f0a']);
  const retirees = valeurs.filter((v) => !emotions.has(v));
  const fichiers = lister(join(RACINE, 'public'), (p) => /\.(css|js|html|svg|webmanifest|json)$/.test(p) && !p.includes('/vendor/'));
  assert.ok(fichiers.some((f) => f.endsWith('manifest.webmanifest')) && fichiers.some((f) => f.endsWith('.svg')) && fichiers.length > CSS.length + JS.length);
  const noms = new RegExp(`--c-(${Object.keys(LOT_2B).filter((n) => n !== 'chart-sommeil').join('|')})\\b|--chart-sommeil|\\bteinte-[a-z]|\\bteinte=`, 'g');
  const fautes = [];
  for (const f of fichiers) {
    const texte = lire(f).toLowerCase();
    for (const v of retirees) if (texte.includes(v)) fautes.push(`${rel(f)} : ${v}`);
    for (const m of texte.matchAll(noms)) fautes.push(`${rel(f)} : ${m[0]}`);
  }
  assert.deepEqual(fautes, []);
  // Le contrôle voit bien un nom revenu, et le vert du sport parmi les valeurs cherchées.
  assert.ok(retirees.includes('#279936') && retirees.includes('#4455c2'));
  assert.ok(['<div class="carte teinte-sport">', 'color: var(--c-sport-fill)', 'stroke: var(--chart-sommeil-2)', 'teinte=${t}'].every((x) => x.match(noms)));
  assert.ok(!'--c-emo-joie-fill --c-zone-vert'.match(noms));
});

// v12, point de vigilance 3 : les écrans de l'émotion (.moment-plein) et « Réveil la nuit » (.ecran-noir) n'ont aucun
// accent. Leurs règles redéclarent --accent, --sur-accent, --accent-texte, --action et --action-on à l'encre (des gris
// sans teinte, dans les deux thèmes), et aucune feuille ne lit l'accent dans ces écrans.
test('v12 : pas d\'accent dans .moment-plein ni dans .ecran-noir : l\'accent y est redéclaré à l\'encre, et aucune feuille ne l\'y lit', () => {
  const ACCENTS = ['accent', 'sur-accent', 'accent-texte', 'action', 'action-on'];
  const declare = (selecteur) => {
    const r = REGLES.filter(([sel]) => sel === selecteur);
    assert.ok(r.length > 0, selecteur);
    return Object.fromEntries(r.flatMap(([, d]) => [...d.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])));
  };
  const neutre = (v, quoi) => assert.ok(/^#[0-9a-f]{6}$/.test(v) && oklch(v).C < 0.02, `${quoi} : ${v}, une encre sans teinte`);
  // Les écrans de l'émotion : l'accent est le plein des ronds (Continuer, Terminer), à l'encre dans les deux thèmes (v12.1 :
  // l'encre et le fond de la base, à peine teintés de pétrole, jamais l'accent).
  const moment = declare('.moment-plein');
  assert.deepEqual(ACCENTS.map((n) => moment[n]), ['var(--moment-plein)', 'var(--moment-plein-on)', 'var(--moment-plein)', 'var(--moment-plein)', 'var(--moment-plein-on)']);
  for (const [theme, t] of THEMES) {
    for (const n of ['moment-plein', 'moment-plein-on']) {
      assert.ok(/^#[0-9a-f]{6}$/.test(t[n]) && petrole(t[n]), `${theme} --${n} : ${t[n]}, une encre de la base`);
      assert.notEqual(t[n], t.accent);
    }
  }
  // La nuit : des valeurs, sans var() (un var(--accent) y serait lu avant d'être redéclaré, sur la racine, au pétrole de l'accent).
  for (const sel of ['.ecran-noir', '.parcours.ecran-noir']) {
    const d = declare(sel);
    for (const n of ACCENTS) if (d[n] !== undefined) neutre(d[n], `${sel} --${n}`);
  }
  assert.deepEqual(ACCENTS.filter((n) => declare('.ecran-noir')[n] === undefined), []);
  assert.deepEqual(['accent', 'accent-texte', 'action'].filter((n) => declare('.parcours.ecran-noir')[n] === undefined), []);
  // v13 : la nuit n'a pas d'anneau (son aplat est à l'encre), et son focus est l'encre de son action, un gris clair neutre.
  assert.equal(declare('.ecran-noir')['anneau-choix'], 'transparent');
  neutre(declare('.ecran-noir').focus, '.ecran-noir --focus');
  assert.equal(declare('.ecran-noir').focus, declare('.ecran-noir').action);
  assert.equal(declare('.parcours.ecran-noir').focus, declare('.parcours.ecran-noir').action);
  // Aucune règle de ces écrans ne lit l'accent, et la valeur de l'accent n'est écrite que dans tokens.css.
  const fautes = REGLES.filter(([sel, d]) => /\.moment-plein|\.ecran-noir/.test(sel) && /var\(\s*--(accent|sur-accent|accent-texte)\b/.test(d)).map(([sel]) => sel);
  assert.deepEqual(fautes, []);
  const accents = new RegExp([clair.accent, sombre.accent, clair['accent-texte']].join('|'), 'i');
  assert.deepEqual(CSS.filter((f) => !f.endsWith('tokens.css') && accents.test(sansCommentaires(lire(f)))).map(rel), []);
});

// v13 (spec §3.2 et §3.3) : un choix fait est un aplat d'accent (ou de sa famille, de sa zone) au texte --sur-accent, en 600,
// avec l'anneau de 2 px (--anneau-choix : sapin en clair, transparent en sombre) ; plus de coche, sauf dans les écrans de
// l'émotion (.moment-plein), gelés. Ce qui reste pour ne pas dépendre de la couleur seule : aria-pressed, la graisse, l'anneau,
// et le contour d'un choix non fait.
const ANNEAU = 'box-shadow: inset 0 0 0 var(--anneau-epaisseur) var(--anneau-choix);';
test('v13 : un choix fait est un aplat d\'accent (ou de sa famille, de sa zone) au texte --sur-accent, en 600, avec l\'anneau de 2 px et sans coche hors des écrans de l\'émotion ; non fait, le fond --fond-choix (--surface) avec son contour, en pilule ; rien ne change de taille au toucher', () => {
  // Les déclarations de toutes les règles d'un sélecteur, à la suite.
  const decl = (selecteur) => {
    const d = declDe(selecteur);
    assert.ok(d, selecteur);
    return d;
  };
  for (const sel of ['.pastille', '.segmente button']) {
    assert.match(decl(sel), /background: var\(--fond-choix\);/, sel);
    assert.match(decl(sel), /border-radius: 999px;/, `${sel} : en pilule de 999 (v12.1, formes 3a ; décision du 16/11)`);
    assert.match(decl(sel), /box-shadow: inset 0 0 0 1px var\(--contour\);/, sel);
    assert.doesNotMatch(decl(sel), /font-weight/, `${sel} : en 400`);
    const fait = decl(`${sel}[aria-pressed="true"]`);
    assert.ok(fait.includes(`background: var(--c-fill, var(--action)); color: var(--c-on, var(--action-on)); ${ANNEAU} font-weight: 600;`), `${sel} : ${fait}`);
  }
  // La coche : cachée partout, montrée devant le libellé d'un choix fait dans les écrans de l'émotion seulement. Aucune autre
  // règle ne la montre, et la place qu'elle gardait dans les marges d'un choix non fait (--demi-coche) n'existe plus qu'avec elle.
  assert.match(decl('.coche'), /display: none;/);
  assert.match(decl('.moment-plein [aria-pressed="true"] > .coche'), /display: inline-flex;/);
  const montrent = REGLES.filter(([sel, d]) => /\.coche/.test(sel) && /display: (?!none)/.test(d) && !sel.split(/,(?![^(]*\))/).every((x) => x.trim().startsWith('.moment-plein '))).map(([sel]) => sel);
  assert.deepEqual(montrent, []);
  const demi = REGLES.filter(([sel, d]) => /--demi-coche/.test(d) && !sel.split(/,(?![^(]*\))/).every((x) => x.trim().startsWith('.moment-plein '))).map(([sel]) => sel);
  assert.deepEqual(demi, []);
  // Ni rebond ni agrandissement : aucune règle d'un choix fait ne pose transform ou animation.
  const bougent = REGLES.filter(([sel, d]) => /aria-pressed="true"/.test(sel) && /\b(transform|animation)\s*:/.test(d)).map(([sel]) => sel);
  assert.deepEqual(bougent, []);
  assert.ok(CSS.every((f) => !/@keyframes rebond/.test(lire(f))));
  // La roue : une piste au contour, une fenêtre toujours neutre, et la valeur notée, en --sur-accent et en 600, qui porte
  // elle-même son aplat d'accent et son anneau (v13, relecture finale : la fenêtre citron restait au milieu quand la bande
  // glissait, et la valeur qui y passait, en --text, n'avait que 1,16:1 en sombre ; la valeur notée, sortie, 1,00:1 sur la piste).
  assert.match(decl('.roue-choix'), /background: var\(--piste\); box-shadow: inset 0 0 0 1px var\(--contour\);/);
  assert.match(decl('.roue-choix::before'), /background: var\(--fenetre\);/);
  assert.deepEqual(REGLES.filter(([sel, d]) => /\.roue-choix[^,]*::before/.test(sel) && /var\(--(accent|action)\)/.test(d)).map(([sel]) => sel), []);
  assert.ok(decl('.roue-valeur[aria-pressed="true"]::before').includes(`background: var(--accent); ${ANNEAU}`));
  for (const [theme, t] of THEMES) {
    for (const [texte, fond] of [['text', 'fenetre'], ['text', 'piste'], ['sur-accent', 'accent']]) assert.ok(contraste(t[texte], t[fond]) >= 4.5, `${theme} : --${texte} sur --${fond}`);
  }
  assert.match(decl('.roue-valeur[aria-pressed="true"]'), /font-weight: 600; color: var\(--sur-accent\);/);
  // L'interrupteur (décision du 14/12) : allumé, un rail citron bordé de l'anneau, et un bouton --action-on (sapin, 9,76:1 sur le
  // citron) au bord --anneau-choix ; l'ancien bouton blanc (1,28:1 sur le citron) disparaît.
  assert.match(decl('.interrupteur[aria-checked="true"]'), /background: var\(--action\); border-color: var\(--anneau-choix\);/);
  assert.match(decl('.interrupteur[aria-checked="true"] .interrupteur-bouton'), /background: var\(--action-on\); box-shadow: 0 0 0 1px var\(--anneau-choix\);/);
  assert.ok(REGLES.every(([, d]) => !/#ffffff/i.test(d) || !/interrupteur/.test(d)));
  for (const [theme, t] of THEMES) assert.ok(contraste(t['action-on'], t.action) >= 4.5, `${theme} : le bouton sur le rail`);
  assert.equal(contraste('#ffffff', clair.accent).toFixed(2), '1.28');
});

// v13 (spec §3.2) : chaque aplat d'accent (un fond qui lit --accent, --action ou -fill de repli sur l'action) porte l'anneau,
// dans la même règle : bouton plein, choix fait, fenêtre notée d'une roue, « Arrêter », le « + » de la bande, l'émotion de la
// bande, le rond du lecteur. L'anneau ouvre le box-shadow (le « + » flottant y ajoute son ombre portée, après une virgule).
// Sous prefers-contrast: more, l'anneau passe à 3 px en --text, dans les deux thèmes.
test('v13 : chaque aplat d\'accent porte l\'anneau de 2 px (--anneau-choix) ; 3 px en --text avec « Augmenter le contraste »', () => {
  const aplats = REGLES.filter(([, d]) => /(^|; )background: var\(--(accent|action)\)|(^|; )background: var\(--c-fill, var\(--action\)\)/.test(d));
  assert.ok(aplats.length >= 8, `${aplats.length} aplats`);
  const avecAnneau = (d) => /(^|; )box-shadow: inset 0 0 0 var\(--anneau-epaisseur\) var\(--anneau-choix\)[;,]/.test(d);
  // Seule exception : le rail de l'interrupteur allumé, dont l'anneau est son bord de 1 px (border-color: var(--anneau-choix),
  // vérifié plus haut) ; son bouton --action-on (9,76:1 sur le citron) dit l'état (décision du 14/12).
  const SANS = ['.interrupteur[aria-checked="true"]'];
  assert.deepEqual(aplats.filter(([sel, d]) => !avecAnneau(d) && !SANS.includes(sel)).map(([sel, , f]) => `${f} : ${sel}`), []);
  for (const sel of ['.btn-plein', '.btn-arreter', '.fab', '.actions-flottantes .action-bande.moment', '.bouton-lecture']) {
    assert.ok(aplats.some(([x]) => x.split(/,(?![^(]*\))/).map((y) => y.trim()).includes(sel)), `${sel} : un aplat d'accent avec l'anneau`);
  }
  // L'inverse : pas d'aplat, pas d'anneau. Le petit ▶ des listes de Bien-être (.bouton-lecture.petit) n'a pas de fond, son
  // icône est en --accent-texte : il quitte l'anneau hérité du rond plein, sinon un cercle sapin l'entourerait en clair.
  const sansAplat = REGLES.filter(([sel, d]) => /(^|; )background: (none|transparent);/.test(d)
    && /\.bouton-lecture|\.btn-plein|\.btn-arreter|\.fab\b|action-bande\.moment|\.roue-valeur\[/.test(sel));
  assert.ok(sansAplat.some(([sel]) => sel === '.bouton-lecture.petit'), '.bouton-lecture.petit : sans fond');
  assert.deepEqual(sansAplat.filter(([, d]) => !/(^|; )box-shadow: none;/.test(d)).map(([sel, , f]) => `${f} : ${sel}`), []);
  const plus = sansCommentaires(TOKENS).match(/@media \(prefers-contrast: more\)\s*\{\s*:root\s*\{([^}]*)\}\s*\}/);
  assert.ok(plus, '@media (prefers-contrast: more)');
  assert.match(plus[1], /--anneau-choix: var\(--text\);/);
  assert.match(plus[1], /--anneau-epaisseur: 3px;/);
});

// v13 (spec §3.2, point de vigilance 1) : le citron n'atteint pas 3:1 sur le fond clair (1,26:1). Aucun trait, bord, contour,
// ombre ni indicateur ne lit --accent ou --action (il disparaîtrait en clair) : le focus prend --focus, un aplat son anneau
// --anneau-choix, un indicateur --accent-texte (l'onde du mémo, la piste du volume, la loupe ouverte).
test('v13 : aucun var(--accent) ni var(--action) en outline, border, box-shadow, stroke, accent-color, ni dans un dégradé ou l\'onde du mémo', () => {
  const TRAITS = /(^|; )((outline|border|box-shadow|stroke|accent-color|caret-color|text-decoration-color|column-rule)[\w-]*): ([^;]*var\(--(accent|action)\)[^;]*);/g;
  const fautes = REGLES.flatMap(([sel, d, f]) => [...d.matchAll(TRAITS)].map((m) => `${f} : ${sel} { ${m[2]}: ${m[4]} }`));
  assert.deepEqual(fautes, []);
  const degrades = REGLES.filter(([, d]) => /gradient\([^;]*var\(--(accent|action)\)/.test(d)).map(([sel, , f]) => `${f} : ${sel}`);
  assert.deepEqual(degrades, []);
  assert.match(declDe(':focus-visible'), /outline: 2px solid var\(--focus\);/);
  assert.match(declDe('.onde-memo i'), /background: var\(--accent-texte\);/);
  assert.match(declDe('.champ-texte:focus'), /border-color: var\(--focus\); box-shadow: 0 0 0 1px var\(--focus\);/);
  assert.match(declDe('.champ-recherche:focus'), /border-color: var\(--focus\); box-shadow: 0 0 0 1px var\(--focus\);/);
  // Le contrôle lui-même : un trait d'accent, un dégradé, sont vus.
  assert.equal([...'outline: 2px solid var(--action);'.matchAll(TRAITS)].length, 1);
  assert.equal([...'color: var(--accent-texte); border-color: var(--accent);'.matchAll(TRAITS)].length, 1);
  assert.equal([...'border-color: var(--accent-texte); box-shadow: inset 0 0 0 2px var(--anneau-choix);'.matchAll(TRAITS)].length, 0);
});

// v12 (3/9) : la couleur ne dit plus qu'une émotion, et ses couleurs ne bougent pas. L'empreinte des 132 valeurs des
// 7 familles et des 4 zones (six rôles, en clair et en sombre), calculée sur les jetons de la v11.0.0 : la refonte de la
// base et de l'accent n'en change aucune.
test('v12 : les familles et les zones sont inchangées depuis la v11 : leurs six rôles, en clair et en sombre, à l\'octet', () => {
  const valeurs = TOUTES.flatMap((c) => ROLES.flatMap((r) => [['clair', clair], ['sombre', sombre]].map(([theme, t]) => `${theme} --c-${c}${r}: ${t[`c-${c}${r}`]}`)));
  assert.equal(valeurs.length, 132);
  assert.equal(createHash('sha256').update(valeurs.join('\n')).digest('hex'), 'bcbbae16b626176d098ba4a288fcaf8c48cf37e2b53cb84e06f4b0ea3ad72333');
});

test('chaque famille et chaque zone a ses six rôles ; -fill et -on ne changent pas en sombre, les quatre autres sont redéclarés', () => {
  for (const c of TOUTES) {
    for (const r of ROLES) {
      assert.match(clair[`c-${c}${r}`] || '', /^#[0-9a-f]{6}$/, `--c-${c}${r} en clair`);
    }
    for (const r of ['-fill', '-on']) assert.equal(sombreSeul[`c-${c}${r}`], undefined, `--c-${c}${r} redéfini en sombre`);
    for (const r of ['', '-tint', '-tint-2', '-text']) assert.match(sombreSeul[`c-${c}${r}`] || '', /^#[0-9a-f]{6}$/, `--c-${c}${r} en sombre`);
  }
});

test('AA : -on sur -fill, -text sur le fond, les cartes et la teinte ; l\'accent à 3:1 au moins sur le fond', () => {
  for (const [theme, t] of THEMES) {
    for (const c of TOUTES) {
      const v = (r) => t[`c-${c}${r}`];
      assert.ok(contraste(v('-on'), v('-fill')) >= 4.5, `${theme} ${c} : -on sur -fill (${contraste(v('-on'), v('-fill')).toFixed(2)})`);
      for (const fond of [t.bg, t.surface, v('-tint')]) assert.ok(contraste(v('-text'), fond) >= 4.5, `${theme} ${c} : -text sur ${fond}`);
      assert.ok(contraste(v(''), t.bg) >= 3, `${theme} ${c} : accent sur le fond`);
    }
  }
});

// Relecture finale de la v12.1 : les barres de « Tes émotions » (Analyse › Ma semaine) sont posées sur --surface-2. Depuis les
// jetons 3a, en clair, Joie (2,95:1) et Sérénité (3,00:1, 2,998 avant l'arrondi) y passaient sous le 3:1 d'un graphique
// (WCAG 1.4.11). Les jetons des familles sont figés (test précédent) : un liseré au -text de la famille porte le 3:1, comme
// celui des marques de zone. Chaque famille, par --c ou par son liseré, à 3:1 au moins sur --surface-2, en clair et en sombre.
test('v12.1 : chaque barre de « Tes émotions » se voit sur --surface-2 à 3:1 au moins, par sa couleur ou par son liseré au -text de sa famille, en clair et en sombre', () => {
  const ecrans = sansCommentaires(lire(join(RACINE, 'public', 'css', 'ecrans.css')));
  const regle = (sel) => {
    const r = [...ecrans.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(/,(?![^(]*\))/).map((x) => x.replace(/\s+/g, ' ').trim()).includes(sel));
    assert.equal(r.length, 1, sel);
    return r[0][2].replace(/\s+/g, ' ');
  };
  // Les tuiles de Ma semaine sont sur --surface-2 ; leurs barres de famille ont le liseré, d'un pixel quel que soit
  // l'étirement du SVG, sans être coupé à son bord.
  assert.match(regle('.tuiles-semaine .tuile'), /background: var\(--surface-2\);/);
  assert.match(regle('.tuile-emotions .g-emo'), /stroke: var\(--c-text\); stroke-width: 1px; vector-effect: non-scaling-stroke;/);
  assert.match(regle('.tuile-emotions .barre-famille'), /overflow: visible;/);
  for (const [theme, t] of THEMES) {
    for (const f of FAMILLES_ROUE) {
      const [c, lisere] = [t[`c-emo-${f}`], t[`c-emo-${f}-text`]];
      const vu = Math.max(contraste(c, t['surface-2']), contraste(lisere, t['surface-2']));
      assert.ok(vu >= 3, `${theme} ${f} : ${contraste(c, t['surface-2']).toFixed(2)}:1, liseré ${contraste(lisere, t['surface-2']).toFixed(2)}:1`);
      assert.ok(contraste(lisere, t['surface-2']) >= 3, `${theme} ${f} : le liseré seul`);
    }
  }
  // Ce que le liseré corrige : sans lui, deux familles passaient sous 3:1 en clair avec les jetons 3a (v12.1). v13 : sur le
  // --surface-2 de la palette A, aucune (Joie, la plus juste, à 3,07:1) ; le liseré reste.
  assert.deepEqual(FAMILLES_ROUE.filter((f) => contraste(V121.clair[`c-emo-${f}`] || clair[`c-emo-${f}`], V121.clair['surface-2']) < 3), ['joie', 'serenite']);
  assert.deepEqual(FAMILLES_ROUE.filter((f) => contraste(clair[`c-emo-${f}`], clair['surface-2']) < 3), []);
});

// Relecture finale de la v12.1 : ce qui se touche est en pilule (3a), une carte a le rayon des cartes. Quatre éléments touchables
// gardaient l'ancien rayon de 12 (ou 8) à côté de pilules, et une carte le sien : « Ajouter » (un .btn, que sa règle défaisait),
// « En consultation » (.pilule, au rayon 999 des .btn depuis la décision du 16/11 ; 26 à la relecture finale), la loupe
// de l'Historique (un rond de 44, au --contour), les étiquettes du noting (la moitié de leurs 60), la carte des questions d'un
// rendez-vous et la carte « Après coup · TCC » (24).
test('v12.1 : relecture finale, ce qui se touche est en pilule et une carte a 24 : « Ajouter », « En consultation », la loupe, le noting, les questions et « Après coup »', () => {
  const regles = (sel) => REGLES.filter(([x]) => x.split(/,(?![^(]*\))/).map((y) => y.trim()).includes(sel)).map(([, d]) => d);
  const rayon = (sel) => regles(sel).flatMap((d) => [...d.matchAll(/border-radius: ([^;]+);/g)].map((m) => m[1]));
  assert.deepEqual(rayon('.bouton-ajouter'), [], '« Ajouter » prend le rayon de .btn');
  assert.ok(rayon('.btn').includes('999px'));
  assert.deepEqual(rayon('.pilule'), ['999px']);
  assert.deepEqual(rayon('.bouton-loupe'), ['999px']);
  assert.ok(regles('.bouton-loupe').some((d) => d.includes('border: 1px solid var(--contour);')), 'la loupe au --contour');
  assert.deepEqual(rayon('.etiquette-noting'), ['30px']);
  assert.ok(regles('.etiquette-noting').some((d) => d.includes('min-height: 60px;')));
  assert.deepEqual(rayon('.carte-questions'), ['var(--r-carte)']);
  assert.deepEqual(rayon('.ligne-carte.bouton-apres-coup'), ['var(--r-carte)']);
});

test('roue des émotions : 7 familles, dans l\'ordre ; -text lisible aussi sur -tint-2 ; une classe emo-<famille> par famille', () => {
  const ordre = [...TOKENS.matchAll(/--c-emo-([a-z]+):/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(ordre)], FAMILLES_ROUE);
  for (const [theme, t] of THEMES) {
    for (const f of FAMILLES_ROUE) assert.ok(contraste(t[`c-emo-${f}-text`], t[`c-emo-${f}-tint-2`]) >= 4.5, `${theme} ${f} : -text sur -tint-2`);
  }
  const sansCom = sansCommentaires(TOKENS);
  for (const f of FAMILLES_ROUE) {
    const regle = sansCom.match(new RegExp(`\\.emo-${f}\\s*\\{([^}]*)\\}`));
    assert.ok(regle, `.emo-${f}`);
    for (const r of ROLES) assert.ok(regle[1].includes(`--c${r}: var(--c-emo-${f}${r});`), `.emo-${f} : --c${r}`);
  }
});

test('teintes de la roue : rouge, orange, jaune-olive, vert, bleu, violet ; Sérénité turquoise, distincte de Joie et de Surprise', () => {
  // Teinte OKLCH de l'accent clair, par famille : la couleur de la roue.
  const H = Object.fromEntries(FAMILLES_ROUE.map((f) => [f, oklch(clair[`c-emo-${f}`]).H]));
  const entre = (h, a, b) => h >= a && h <= b;
  assert.ok(entre(H.colere, 15, 35), `colère ${H.colere}`);
  assert.ok(entre(H.degout, 40, 65), `dégoût ${H.degout}`);
  assert.ok(entre(H.tristesse, 95, 120), `tristesse ${H.tristesse}`);
  assert.ok(entre(H.joie, 130, 155), `joie ${H.joie}`);
  assert.ok(entre(H.surprise, 235, 265), `surprise ${H.surprise}`);
  assert.ok(entre(H.peur, 285, 315), `peur ${H.peur}`);
  assert.ok(entre(H.serenite, 180, 205), `sérénité ${H.serenite}`);
  // Sérénité se distingue de Joie et de Surprise d'au moins 30° de teinte, en accent comme en plein, dans les deux thèmes.
  for (const [theme, t] of THEMES) {
    for (const r of ['', '-fill', '-text']) {
      for (const autre of ['joie', 'surprise']) {
        const d = ecartTeinte(t[`c-emo-serenite${r}`], t[`c-emo-${autre}${r}`]);
        assert.ok(d >= 30, `${theme} : sérénité${r} et ${autre}${r} à ${d.toFixed(0)}°`);
      }
    }
  }
  // Deux familles voisines de la roue ne se confondent pas : au moins 20° de teinte entre leurs pleins.
  for (let i = 0; i < FAMILLES_ROUE.length; i++) {
    for (let j = i + 1; j < FAMILLES_ROUE.length; j++) {
      const [a, b] = [FAMILLES_ROUE[i], FAMILLES_ROUE[j]];
      assert.ok(ecartTeinte(clair[`c-emo-${a}-fill`], clair[`c-emo-${b}-fill`]) >= 20, `${a} et ${b}`);
    }
  }
});

test('les couleurs de la roue ne servent qu\'aux classes .emo-* (roue et graphiques d\'émotions) : aucune feuille ne les lit directement', () => {
  const fautes = [];
  for (const f of CSS) {
    const code = sansCommentaires(lire(f)).replace(/\.emo-[a-z]+\s*\{[^}]*\}/g, '');
    if (/var\(\s*--c-emo-/.test(code)) fautes.push(rel(f));
  }
  assert.deepEqual(fautes, []);
});

test('teintes locales : chaque classe .emo-* et .zone-* donne les six rôles d\'une seule couleur (v12 : plus de .teinte-*)', () => {
  const sansCom = sansCommentaires(TOKENS);
  const regles = [...sansCom.matchAll(/((?:\.(?:teinte|emo|zone)-[\w-]+\s*,?\s*)+)\{([^}]*)\}/g)];
  assert.equal(regles.length, FAMILLES_ROUE.length + ZONES_ROUE.length);
  for (const [, selecteurs, corps] of regles) {
    const cibles = [...corps.matchAll(/--c([\w-]*):\s*var\(--c-([\w-]+?)\1\);/g)];
    assert.equal(cibles.length, 6, selecteurs);
    assert.equal(new Set(cibles.map((m) => m[2])).size, 1, `${selecteurs} : une seule couleur`);
  }
});

// ---------- v9 · Zones de la carte des émotions (tâche 3) ----------
// Les couleurs médianes des quatre bulles de How We Feel (visuel-hwf.md §1.5, dont les valeurs font foi), lues dans l'annexe.
const VISUEL = lire(join(RACINE, 'docs', 'superpowers', 'specs', '2026-10-28-carnet-v9', 'visuel-hwf.md'));
const NOMS_VISUEL = { rouge: 'Rouge', jaune: 'Jaune', bleu: 'Bleu', vert: 'Vert' };
const MEDIANE = Object.fromEntries(ZONES_ROUE.map((z) => [z, VISUEL.match(new RegExp(`^\\| ${NOMS_VISUEL[z]} \\| (#[0-9a-f]{6}) \\|`, 'm'))[1]]));

test('zones : rouge, jaune, bleu, vert, dans l\'ordre ; -fill est la couleur médiane de la bulle de How We Feel ; en sombre, l\'accent aussi', () => {
  assert.deepEqual(MEDIANE, { rouge: '#fe4c40', jaune: '#ffd04c', bleu: '#789fff', vert: '#4ce39b' });
  const ordre = [...TOKENS.matchAll(/--c-zone-([a-z]+):/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(ordre)], ZONES_ROUE);
  for (const z of ZONES_ROUE) {
    assert.equal(clair[`c-zone-${z}-fill`], MEDIANE[z], `${z} : -fill`);
    // Sur noir, comme chez How We Feel : l'accent du thème sombre est la couleur de la bulle elle-même.
    assert.equal(sombre[`c-zone-${z}`], MEDIANE[z], `${z} : accent en sombre`);
  }
  const sansCom = sansCommentaires(TOKENS);
  for (const z of ZONES_ROUE) {
    const regle = sansCom.match(new RegExp(`\\.zone-${z}\\s*\\{([^}]*)\\}`));
    assert.ok(regle, `.zone-${z}`);
    for (const r of ROLES) assert.ok(regle[1].includes(`--c${r}: var(--c-zone-${z}${r});`), `.zone-${z} : --c${r}`);
  }
});

test('zones : AA de -on sur -fill et de -text sur le fond, les cartes, la surface 2 et les deux teintes ; l\'accent à 3:1 sur le fond et les cartes', () => {
  for (const [theme, t] of THEMES) {
    for (const z of ZONES_ROUE) {
      const v = (r) => t[`c-zone-${z}${r}`];
      assert.ok(contraste(v('-on'), v('-fill')) >= 4.5, `${theme} ${z} : -on sur -fill (${contraste(v('-on'), v('-fill')).toFixed(2)})`);
      for (const [nom, fond] of [['fond', t.bg], ['carte', t.surface], ['surface 2', t['surface-2']], ['teinte', v('-tint')], ['teinte 2', v('-tint-2')]]) {
        assert.ok(contraste(v('-text'), fond) >= 4.5, `${theme} ${z} : -text sur ${nom} (${contraste(v('-text'), fond).toFixed(2)})`);
      }
      // Un point de zone se pose sur le fond (en-tête du jour) ou sur une carte (Ma journée, Historique, Mes jours) : son
      // liseré, à l'accent, y porte le 3:1 (relecture finale ; le test suivant).
      for (const [nom, fond] of [['fond', t.bg], ['carte', t.surface]]) {
        assert.ok(contraste(v(''), fond) >= 3, `${theme} ${z} : accent sur ${nom} (${contraste(v(''), fond).toFixed(2)})`);
      }
    }
  }
});

// Relecture finale : en clair, l'accent assombri pour le 3:1 n'était plus la couleur de How We Feel (le jaune devenait
// olive, voisin de la Tristesse), alors que les bulles de la même carte la gardaient. Une marque de zone (le point d'un
// jour, le rond d'un relevé, un point ou une barre de graphique, un rond de légende) est donc peinte en -fill, la couleur
// des bulles, dans les deux thèmes, et un liseré à l'accent porte le 3:1 sur le fond clair. En sombre, l'accent est
// -fill : le liseré s'y fond.
test('zones : une marque de zone a la couleur des bulles (-fill) et un liseré à l\'accent ; -fill seul n\'a pas le 3:1 en clair', () => {
  const regles = [...sansCommentaires(lire(join(RACINE, 'public', 'css', 'ecrans.css'))).matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .map((m) => [m[1].replace(/\s+/g, ' ').trim(), m[2]]);
  // Les sélecteurs d'une règle, coupés aux virgules hors des parenthèses (celles de :is() restent).
  const selecteurs = (sel) => sel.split(/,(?![^(]*\))/).map((x) => x.trim());
  const decl = (selecteur) => {
    const r = regles.filter(([sel]) => selecteurs(sel).includes(selecteur));
    assert.equal(r.length, 1, selecteur);
    return r[0][1].replace(/\s+/g, ' ');
  };
  const zones = ':is(.zone-rouge, .zone-jaune, .zone-bleu, .zone-vert)';
  for (const sel of ['.zones-jour i', `.point-releve${zones}`]) {
    const d = decl(sel);
    assert.match(d, /background: var\(--c-fill\);/, sel);
    assert.match(d, /box-shadow: inset 0 0 0 1px var\(--c\);/, sel);
  }
  for (const sel of [`.g-emo${zones}`, `${zones} > svg > .g-emo`]) {
    const d = decl(sel);
    assert.match(d, /fill: var\(--c-fill\);/, sel);
    assert.match(d, /stroke: var\(--c\); stroke-width: 1;/, sel);
  }
  // Le jaune des bulles sur le fond clair : sans liseré, il ne se verrait pas assez.
  assert.ok(contraste(clair['c-zone-jaune-fill'], clair.surface) < 3);
  for (const z of ZONES_ROUE) assert.equal(sombre[`c-zone-${z}`], clair[`c-zone-${z}-fill`], `${z} : en sombre, le liseré est la couleur de la bulle`);
});

test('zones : chaque rôle garde la teinte de sa bulle (à 12° près), et les quatre zones restent bien distinctes', () => {
  for (const [theme, t] of THEMES) {
    for (const z of ZONES_ROUE) {
      for (const r of ['', '-text', '-tint', '-tint-2']) {
        const d = ecartTeinte(t[`c-zone-${z}${r}`], MEDIANE[z]);
        assert.ok(d <= 12, `${theme} ${z}${r} : ${d.toFixed(0)}° de la bulle`);
      }
    }
    for (let i = 0; i < ZONES_ROUE.length; i++) {
      for (let j = i + 1; j < ZONES_ROUE.length; j++) {
        const [a, b] = [ZONES_ROUE[i], ZONES_ROUE[j]];
        assert.ok(ecartTeinte(t[`c-zone-${a}`], t[`c-zone-${b}`]) >= 45, `${theme} : ${a} et ${b}`);
      }
    }
  }
});

test('les couleurs de zone ne servent qu\'aux classes .zone-* : aucune feuille ne les lit directement', () => {
  const fautes = [];
  for (const f of CSS) {
    const code = sansCommentaires(lire(f)).replace(/\.zone-[a-z]+\s*\{[^}]*\}/g, '');
    if (/var\(\s*--c-zone-/.test(code)) fautes.push(rel(f));
  }
  assert.deepEqual(fautes, []);
});

// Relecture de la tâche 9 : les règles des classes que l'app ne pose plus disparaissent avec leur composant (Rubrique,
// .ligne-champ d'Aujourd'hui avant les cartes 2b, .filet-tirets).
test('aucune règle pour une classe retirée de l\'app : .rubrique, .rubrique-icone, .rubrique-dessous, .ligne-champ, .filet-tirets', () => {
  const RETIREES = new Set(['rubrique', 'rubrique-icone', 'rubrique-dessous', 'ligne-champ', 'filet-tirets']);
  const fautes = [];
  for (const f of CSS) {
    for (const m of sansCommentaires(lire(f)).matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) if (RETIREES.has(m[1])) fautes.push(`${rel(f)} : .${m[1]}`);
  }
  assert.deepEqual(fautes, []);
});

// v12.1.2 (demande de l'utilisateur, 16/11) : tout ce qui nomme (un écran, une carte, une section, un repli, un champ, un groupe
// de choix) a la graisse des titres de rubrique d'Aujourd'hui (.titre-rubrique), lue dans la feuille. « Ce qui a pesé » et
// « Ce qui a rechargé » (.etiquette) étaient en 400, les titres des replis en 500, les titres d'écran, de carte et de section en
// 600. Ce qui suit un nom sans en être un (« (facultatif) », « la veille ») reste en 400. Moment difficile, Une chose à la fois
// et « Réveil la nuit » gardent leur typographie (600) : seules leurs règles à eux disent une autre graisse. Contre-relecture :
// les exercices courts de Moment difficile (le lecteur en mode crise, .lecteur-crise) aussi.
const graisseDe = (d) => { const m = d.match(/(?:^|; )font-weight: (\d{3});/) || d.match(/(?:^|; )font: (\d{3}) /); return m ? m[1] : null; };
const decoupe = (sel) => sel.split(/,(?![^(]*\))/).map((x) => x.trim());
const NOMMENT = ['etiquette', 'repli-titre', 'libelle-champ', 'libelle-carte', 'libelle-sujets', 'titre-filtre', 'nom-classement', 'legende-chiffres',
  'recap-nom', 'titre-pour-ce-moment', 'titre-onglet', 'titre-ecran', 'titre-question', 'titre-carte', 'titre-consultation', 'titre-parcours',
  'libelle-section', 'titre-semaine', 'sous-titre-etape', 'sous-titre-mes-mots', 'titre-section', 'titre-rubrique'];
const NOMMENT_EN_CONTEXTE = ['.ligne-lecture dt', '.dose-moment > span', '.reglage-volume > span', '.tuile-emotions .tuile-titre', '.parcours-tete .nom',
  '.section > h2', '.carte-reprendre .titre-carte'];
const TYPO_A_ELLES = /\.moment-difficile|\.ecran-noir/;

test('v12.1.2 · les titres en gras : chaque règle partagée de ce qui nomme a la graisse des titres de rubrique d\'Aujourd\'hui (700), et aucune autre règle ne la leur reprend', () => {
  const reference = REGLES.filter(([s]) => decoupe(s).includes('.titre-rubrique')).map(([, d]) => graisseDe(d)).filter(Boolean);
  assert.deepEqual(reference, ['700'], '.titre-rubrique');
  const fautes = [];
  for (const sel of [...NOMMENT.map((c) => `.${c}`), ...NOMMENT_EN_CONTEXTE]) {
    const g = REGLES.filter(([s]) => decoupe(s).includes(sel)).map(([, d]) => graisseDe(d)).filter(Boolean);
    if (g.length === 0 || g.some((x) => x !== reference[0])) fautes.push(`${sel} : ${g.join(', ') || 'aucune graisse'}`);
  }
  // Une règle dont le sujet (le dernier composé d'un de ses sélecteurs) est l'une de ces classes ne dit pas une autre graisse,
  // sauf celles des écrans qui gardent leur typographie.
  const sujet = (x) => x.split(/\s*[\s>+~]\s*/).pop();
  for (const [s, d, f] of REGLES) {
    const g = graisseDe(d);
    if (!g || g === reference[0] || TYPO_A_ELLES.test(s)) continue;
    const vise = NOMMENT.find((c) => decoupe(s).some((x) => new RegExp(`\\.${c}(?![\\w-])`).test(sujet(x))));
    if (vise) fautes.push(`${f} : ${s} { ${g} }`);
  }
  assert.deepEqual(fautes, []);
  // Ce qui suit un nom sans en être un reste en 400.
  for (const sel of ['.facultatif', '.etiquette .discret']) {
    assert.deepEqual(REGLES.filter(([s]) => decoupe(s).includes(sel)).map(([, d]) => graisseDe(d)).filter(Boolean), ['400'], sel);
  }
  // Moment difficile, Une chose à la fois et « Réveil la nuit » : leurs titres restent en 600.
  const aElles = REGLES.filter(([s]) => TYPO_A_ELLES.test(s) && NOMMENT_EN_CONTEXTE.concat(NOMMENT.map((c) => `.${c}`)).some((n) => s.includes(n.split(' ').pop())))
    .map(([s, d]) => [s, graisseDe(d)]).filter(([, g]) => g);
  assert.deepEqual(aElles.map(([, g]) => g), ['600', '600']);
  assert.ok(aElles.some(([s]) => s === '.moment-difficile .libelle-section'), 'Moment difficile : .libelle-section en 600');
  assert.ok(aElles.some(([s]) => s.includes('.ecran-noir') && s.includes('.une-chose') && s.includes('.titre-parcours')), '« Réveil la nuit », Une chose à la fois : le nom et le titre en 600');
  assert.ok(aElles.some(([s]) => s.includes('.lecteur-crise') && s.includes('.parcours-tete .nom') && s.includes('.titre-parcours')), 'les exercices courts : le nom et le titre en 600');
});

// v13 (spec §2.1 i et §3.5, plan tâche 4) : la typographie resserrée. Le grand titre de chaque écran (celui d'un onglet, d'un écran
// poussé, et celui d'Aujourd'hui) a l'interlettrage de la maquette, −0,022 em, et un interligne serré : 1,05 de sa taille pour
// celui d'Aujourd'hui (40, la maquette), 1,1 pour les autres (30 ; 38 avant, 1,27). La police et les tailles ne changent pas, en
// rem : le très grand texte les fait suivre. Le corps reste à 0 : aucune règle de html ou de body ne pose d'interlettrage. La
// question d'un parcours et le titre d'En consultation, qui ne sont pas des grands titres, gardent 30 / 38.
test('v13 · la typographie resserrée : les grands titres en −0,022 em, interligne 1,05 (Aujourd\'hui) et 1,1 (onglets, écrans poussés) ; le corps à 0', () => {
  assert.equal(clair['ls-grand-titre'], '-.022em');
  assert.equal(clair['l-titre-ecran'], 'calc(var(--t-ecran) * 1.1)');
  assert.equal(clair['l-ecran'], '2.235rem', 'la question d\'un parcours garde 30 / 38');
  for (const n of ['ls-grand-titre', 'l-titre-ecran']) assert.equal(sombreSeul[n], undefined, n);
  for (const [sel, interligne] of [['.titre-onglet', '--l-titre-ecran'], ['.titre-ecran', '--l-titre-ecran'], ['.grand-titre', '--l-grand-titre']]) {
    const d = declDe(sel);
    assert.match(d, /letter-spacing: var\(--ls-grand-titre\);/, `${sel} : interlettrage`);
    assert.ok(d.includes(`/var(${interligne}) var(--police);`), `${sel} : interligne ${interligne}`);
    assert.equal((d.match(/letter-spacing:/g) || []).length, 1, `${sel} : un seul interlettrage`);
  }
  for (const sel of ['.titre-question', '.titre-consultation']) assert.ok(declDe(sel).includes('var(--t-ecran)/var(--l-ecran)'), sel);
  assert.deepEqual(REGLES.filter(([s, d]) => decoupe(s).some((x) => ['html', 'body'].includes(x)) && /letter-spacing/.test(d)).map(([s]) => s), []);
});

// v13 (spec §3.5, plan tâche 4) : la liste groupée a sa classe, .groupe (.carte-groupe jusqu'à la v12.1, renommée : une classe,
// une règle). Arrondie au rayon des cartes (inchangé, spec §2.1 g), sur --surface, sans ombre ; ses rangées sont séparées d'un
// filet de 0,5 px en boîte (une bordure de 0,5 px disparaît dans WebKit sur une rangée posée à un demi-pixel), décalé de 16 (52
// après une icône, .avec-carres), comme les listes de l'iPhone ; la première rangée n'en a pas, sauf sous un texte du groupe.
test('v13 · la liste groupée : .groupe arrondie au rayon des cartes, sur --surface, sans ombre ; des filets de 0,5 décalés de 16 entre ses rangées ; plus de .carte-groupe', () => {
  const d = declDe('.groupe');
  for (const x of ['background: var(--surface);', 'border-radius: var(--r-carte);', 'box-shadow: none;', 'overflow: hidden;', 'padding: 0;']) assert.ok(d.includes(x), `.groupe : ${x}`);
  const filet = REGLES.find(([s]) => decoupe(s).includes(':is(.groupe.liste, .groupe .liste) > li + li::before'));
  assert.ok(filet, 'le filet entre deux rangées');
  for (const x of ['position: absolute;', 'top: 0;', 'left: var(--filet-retrait, 16px);', 'right: 0;', 'height: .5px;', 'background: var(--line);']) assert.ok(filet[1].includes(x), `filet : ${x}`);
  assert.ok(decoupe(filet[0]).includes('.groupe > * + .liste > li:first-child::before'), 'sous un texte du groupe, la première rangée aussi');
  assert.match(declDe(':is(.groupe.liste, .groupe .liste) > li'), /border-top: 0; pointer-events: none;/);
  // La rangée, positionnée, ne prend pas les touchers (WebKit lui donnait la ligne de pixels où elle commence, le bas de la
  // cible d'au-dessus) : son contenu, si.
  assert.equal(declDe(':is(.groupe.liste, .groupe .liste) > li > *'), 'pointer-events: auto;');
  assert.equal(declDe('.avec-carres'), '--filet-retrait: 52px;', 'après une icône (12 + 28 + 12)');
  const restes = [...CSS, ...JS].filter((f) => /carte-groupe/.test(sansCommentaires(lire(f)))).map(rel);
  assert.deepEqual(restes, []);
  // Une rangée touchée s'éclaire, sans rétrécir dans son groupe (la maquette, .ligne:active) : en mouvement réduit aussi.
  assert.match(declDe('html .groupe .ligne-carte[data-appui="presse"]'), /background: var\(--surface-2\);/);
  assert.match(declDe('html .groupe .ligne-carte[data-appui]'), /transform: none; opacity: 1;/);
});
