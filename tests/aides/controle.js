// Les contrôles d'écran du contrôle global (v7-controle.spec.js), partagés depuis la v11 (7/11) avec celui des écrans de
// la connexion à Spotify (v11-spotify.spec.js) : le contraste des textes, les cibles de 44 pt, les mots interdits, et le
// mouvement réduit. Repris tels quels de v7-controle.spec.js.
import { trouverInterdits } from './mots-interdits.js';

// Attend la fin des animations finies (fondus, glissements) ; le cercle de respiration et l'onde du mémo tournent sans fin.
export const stabiliser = (page) => page.evaluate(async () => {
  const finies = document.getAnimations().filter((a) => { const t = a.effect && a.effect.getComputedTiming(); return t && Number.isFinite(t.endTime); });
  await Promise.race([Promise.all(finies.map((a) => a.finished.catch(() => {}))), new Promise((ok) => setTimeout(ok, 1500))]);
  await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
});

// Chaque texte visible sous `racine` et son contraste ; renvoie ceux sous 4,5:1.
export const contrastesFaibles = (page, racine = 'body') => page.evaluate((sel) => {
  const rgba = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || '');
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  };
  const lin = (v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  // Le fond : la couleur du premier ancêtre opaque (le fond de la page à défaut). Dans une roue (v13, relecture finale), la
  // valeur notée se lit sur son aplat, son propre ::before ; une autre valeur, sur la fenêtre du milieu (le ::before de sa roue)
  // quand elle y est, sinon sur la piste. La bande décalée, ce contrôle voit donc ce que l'œil voit.
  const fond = (el) => {
    if (el.matches && el.matches('.roue-valeur')) {
      const aplat = rgba(getComputedStyle(el, '::before').backgroundColor);
      if (aplat && aplat[3] >= 0.99) return aplat;
      const [d, r] = [el.closest('.roue-defile').getBoundingClientRect(), el.getBoundingClientRect()];
      const fenetre = getComputedStyle(el.closest('.roue-choix'), '::before');
      const c = rgba(fenetre.backgroundColor);
      if (c && c[3] >= 0.99 && Math.abs(r.left + r.width / 2 - (d.left + d.width / 2)) < parseFloat(fenetre.width) / 2) return c;
    }
    for (let e = el; e; e = e.parentElement) {
      const c = rgba(getComputedStyle(e).backgroundColor);
      if (c && c[3] >= 0.99) return c;
    }
    return rgba(getComputedStyle(document.documentElement).backgroundColor) || [255, 255, 255, 1];
  };
  const opacite = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity); return o; };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    return !el.closest('.visuellement-cache, [hidden]');
  };
  const fautes = [];
  const racine = document.querySelector(sel) || document.body;
  const elements = [...racine.querySelectorAll('*')].filter((e) => !['SCRIPT', 'STYLE', 'OPTION', 'CANVAS'].includes(e.tagName));
  for (const el of elements) {
    const champ = ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
    const saisissable = champ && el.tagName !== 'SELECT' && !['checkbox', 'radio', 'file', 'range'].includes(el.type);
    // Un champ vide montre son texte d'aide, dans la couleur de son ::placeholder.
    const aide = saisissable && !el.value && el.placeholder ? '::placeholder' : null;
    const texte = champ ? (el.tagName === 'SELECT' ? (el.selectedOptions[0] || {}).textContent || '' : (saisissable ? el.value || el.placeholder : ''))
      : [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.data).join('').trim();
    if (!texte || !visible(el)) continue;
    if (el.closest('[disabled], [aria-disabled="true"]')) continue;
    const s = getComputedStyle(el, aide);
    const svg = el instanceof SVGElement;
    const c = rgba(svg ? s.fill : s.color);
    if (!c) continue;
    const f = fond(svg ? el.closest('svg') || el : el);
    const a = c[3] * opacite(el) * (aide ? parseFloat(s.opacity) : 1);
    const vu = [0, 1, 2].map((i) => a * c[i] + (1 - a) * f[i]);
    const r = ratio(vu, f);
    if (r < 4.5) fautes.push(`${texte.slice(0, 40)} (${el.tagName.toLowerCase()}.${String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className).split(' ').join('.')}${aide || ''}) : ${r.toFixed(2)}`);
  }
  return [...new Set(fautes)];
}, racine);

// Les cibles qu'un doigt de 44 pt ne touche pas tout entier : on vise le centre de chaque élément à toucher, puis 21,5 pt de chaque
// côté. Ce que le point rencontre doit être cet élément : les pseudo-éléments qui agrandissent une cible comptent (un
// interrupteur de 31 de haut touche sur 47), et un voisin ou un élément posé dessus ne compte pas. L'élément vient au milieu de
// l'écran d'abord : ce qui est plus bas s'atteint en défilant. Les points tombent sur un pixel entier, du côté du centre : WebKit donne
// un point fractionnaire au pixel d'après, et deux flèches de 44 collées (de 213 à 257, de 257 à 301) se volaient 256,5 sans raison.
// `racine` (v11) : sous une boîte modale, seule la boîte se touche ; l'écran du dessous, sous son voile, n'est pas compté.
export const ciblesPetites = (page, racine = null) => page.evaluate((sel) => {
  const nom = (el) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30);
  const COTE = 21.5;
  const fautes = [];
  const dans = (sel && document.querySelector(sel)) || document;
  for (const el of dans.querySelectorAll('a[href], button, input, select, textarea, [role="button"], [role="switch"], [role="slider"]')) {
    if (el.disabled || el.closest('.visuellement-cache, [hidden]') || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
    const [gauche, droite, haut, bas] = [Math.ceil(x - COTE), Math.floor(x + COTE), Math.ceil(y - COTE), Math.floor(y + COTE)];
    const manques = [[x, y], [gauche, y], [droite, y], [x, haut], [x, bas]].filter(([a, b]) => {
      const vise = document.elementFromPoint(a, b);
      return !vise || !el.contains(vise);
    });
    if (manques.length) fautes.push(`${el.tagName.toLowerCase()}.${el.className} « ${nom(el)} » : ${Math.round(r.width)} × ${Math.round(r.height)}, centre (${Math.round(x)}, ${Math.round(y)})`);
  }
  return fautes;
}, racine);

// Tout ce que l'écran dit, à voir ou à entendre : son texte et les noms donnés aux lecteurs d'écran.
export const motsInterdits = (page) => page.evaluate(() => {
  const textes = [document.body.innerText];
  for (const el of document.querySelectorAll('[aria-label], [aria-valuetext], [title], [placeholder]')) {
    textes.push(...['aria-label', 'aria-valuetext', 'title', 'placeholder'].map((a) => el.getAttribute(a) || ''));
  }
  return textes.join('\n');
}).then(trouverInterdits);

// Ce qui a bougé depuis le contrôle d'avant, écouté dès le chargement : `stabiliser` attend la fin des animations finies, qu'on ne
// verrait donc plus au moment de regarder. Le CSS le dit par ses événements ; une animation lancée par le code n'en a pas.
// v13 (tâche 5 ; spec §3.5) : avec « Réduire les animations », la feuille arrive et part en fondu court (ui/animer.js,
// jouerFondu) : l'opacité seule, 200 ms au plus, rien ne glisse ni ne change de taille. Une telle animation, lancée par le code,
// est admise : elle est notée à part (window.__fondus), jamais comme un mouvement. Tout le reste en est un : une animation ou une
// transition CSS (base.css les coupe toutes), une animation du code qui touche autre chose que l'opacité, ou plus longue.
export const ecouterMouvements = (page) => page.addInitScript(() => {
  window.__mouvements = [];
  window.__fondus = [];
  const noter = (quoi, el) => window.__mouvements.push(`${quoi} de ${el.getAttribute('class')}`);
  for (const type of ['animationstart', 'transitionrun']) {
    document.addEventListener(type, (e) => noter(`${type} ${e.animationName || e.propertyName}`, e.target), true);
  }
  const animer = Element.prototype.animate;
  Element.prototype.animate = function animate(...args) {
    const a = animer.apply(this, args);
    const timing = a.effect.getTiming();
    const proprietes = new Set(a.effect.getKeyframes().flatMap((image) => Object.keys(image)));
    ['offset', 'computedOffset', 'easing', 'composite'].forEach((p) => proprietes.delete(p));
    const fondu = proprietes.size === 1 && proprietes.has('opacity') && Number(timing.duration) <= 200 && Number(timing.iterations) === 1;
    if (fondu) window.__fondus.push(`fondu de ${this.getAttribute('class')} en ${timing.duration} ms`);
    else noter('animate()', this);
    return a;
  };
});

// Ce qui bouge : ce qui a bougé depuis le contrôle d'avant (ci-dessus), toute animation ou transition en cours (sauf un fondu
// court admis, ci-dessus : l'opacité seule, 200 ms au plus, lancé par le code), et un disque du souffle qui n'est pas à sa
// taille fixe.
export const mouvements = (page) => page.evaluate(() => {
  const fautes = (window.__mouvements || []).splice(0);
  const fondu = (a) => {
    if (a.animationName !== undefined || a.transitionProperty !== undefined) return false;
    const proprietes = new Set(a.effect.getKeyframes().flatMap((image) => Object.keys(image)));
    ['offset', 'computedOffset', 'easing', 'composite'].forEach((p) => proprietes.delete(p));
    const t = a.effect.getTiming();
    return proprietes.size === 1 && proprietes.has('opacity') && Number(t.duration) <= 200 && Number(t.iterations) === 1;
  };
  fautes.push(...document.getAnimations().filter((a) => !fondu(a))
    .map((a) => `animation ${a.animationName || a.transitionProperty || ''} de ${a.effect.target && a.effect.target.className}`));
  const disque = document.querySelector('.disque-souffle');
  if (disque && getComputedStyle(disque).transform !== 'matrix(0.8, 0, 0, 0.8, 0, 0)') fautes.push(`disque du souffle : ${getComputedStyle(disque).transform}`);
  return fautes;
});

// ---------- Le texte sur le verre (v13, tâche 5 ; spec §3.4 et §5.2) ----------
// Ce qui se lit sur du verre : la barre du haut, les capsules du bas (posées dans .bas-flottant, sur son dégradé) et la rangée
// d'actions d'Aujourd'hui. Leur fond n'est pas un ancêtre opaque, contrastesFaibles ne le voit pas : c'est le verre, et ce qui
// défile dessous, au travers. On pose donc sous le verre, sur tout l'écran, un aplat de `fond` (un voile fixe, au-dessus du
// contenu, sous la barre du haut et les capsules), et on compare deux captures : avec le texte et les icônes du verre, puis sans
// (rendus transparents). Les pixels qui changent sont leur encre ; sous chacun, la seconde capture donne ce qu'on voit à travers
// le verre, avec tout ce qui est peint entre le contenu et le texte (le dégradé du bas, le pouce d'un onglet, l'aplat de
// « Émotion », un contour). Le contraste d'un texte (4,5:1), ou d'une icône (3:1, WCAG 1.4.11), est pris sur le pire de ces
// pixels, sa couleur fondue selon son alpha et l'opacité de ses ancêtres. Le flou n'y change rien : sous un aplat uniforme, il
// rend le même aplat (et WebKit sans écran ne le peint pas ; sonde de la tâche 5).
// `fonds` : les aplats posés tour à tour (le plus clair et le plus sombre que le contenu peut faire passer dessous : le blanc et
// le noir les bornent tous). Sous un voile (une feuille, une confirmation), rien n'est mesuré. La capture glisse une feuille de
// style dans la page (WebKit) : la CSP la refuse, et les gardes y verraient une erreur ; le test qui l'appelle passe outre
// (test.use({ bypassCSP: true })). Rend les fautes, en texte.
export const VERRES = '.barre-haut, .bas-flottant, .actions-flottantes';
export async function contrastesSurVerre(page, fonds) {
  const textes = await page.evaluate((sel) => {
    const rgba = (c) => {
      const m = /rgba?\(([^)]+)\)/.exec(c || '');
      if (!m) return null;
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
    };
    const opacite = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity); return o; };
    // Ce qui se voit d'une boîte : dans l'écran, dans sa capsule de verre (une icône de 1,2 em, en très grand texte, dépasse la
    // capsule de 52 sans que son trait en sorte) et dans chaque ancêtre qui coupe ce qui dépasse (un libellé coupé d'une ellipse :
    // la boîte de son texte entier passerait sur l'anneau de « Émotion »).
    const VERRE_DE = '.barre-haut, .onglets, .actions-flottantes .action-bande, .actions-flottantes .fab';
    const visibleDe = (el, r, icone) => {
      let [g, h, d, b] = [Math.max(0, r.left), Math.max(0, r.top), Math.min(innerWidth, r.right), Math.min(innerHeight, r.bottom)];
      const capsule = el.closest(VERRE_DE);
      for (let p = el; p; p = p.parentElement) {
        if (p === capsule || ((p !== el || !icone) && getComputedStyle(p).overflowX !== 'visible')) {
          const q = p.getBoundingClientRect();
          [g, h, d, b] = [Math.max(g, q.left), Math.max(h, q.top), Math.min(d, q.right), Math.min(b, q.bottom)];
        }
        if (p === capsule) break;
      }
      return d - g >= 1 && b - h >= 1 ? { g, h, d, b } : null;
    };
    const vus = [];
    // Sous une feuille ou une confirmation, le verre est inerte, éteint par le voile : rien ne s'y lit.
    if (document.querySelector('.voile')) return vus;
    for (const verre of document.querySelectorAll(sel)) {
      for (const el of [verre, ...verre.querySelectorAll('*')]) {
        if (el.closest('.visuellement-cache, [hidden]')) continue;
        if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
        const icone = el.tagName.toLowerCase() === 'svg';
        const noeuds = icone ? [] : [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.data.trim());
        if (!icone && !noeuds.length) continue;
        if (!icone && el.closest('svg')) continue;
        const plage = document.createRange();
        const boites = icone ? [el.getBoundingClientRect()] : noeuds.flatMap((n) => { plage.selectNodeContents(n); return [...plage.getClientRects()]; });
        const zones = boites.map((r) => visibleDe(el, r, icone)).filter(Boolean);
        const c = rgba(getComputedStyle(el).color);
        if (!zones.length || !c) continue;
        const alpha = c[3] * opacite(el);
        if (alpha < 0.05) continue;
        const nom = icone ? `icône de ${(el.closest('a, button') || el).textContent.trim().slice(0, 30) || el.parentElement.className}`
          : noeuds.map((n) => n.data.trim()).join(' ').slice(0, 30);
        vus.push({ nom: `${nom} (${el.tagName.toLowerCase()}.${String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className).split(' ').join('.')})`, icone, couleur: c.slice(0, 3), alpha, zones });
      }
    }
    return vus;
  }, VERRES);
  if (!textes.length) return [];
  const fautes = [];
  for (const fond of fonds) {
    // Deux captures sur l'aplat : avec le texte du verre, puis sans (transparent). Les pixels qui changent sont l'encre des
    // lettres et des icônes ; sous chacun, la seconde capture donne ce qu'on voit à travers le verre.
    await page.evaluate((f) => {
      const voile = document.createElement('div');
      voile.className = 'essai-fond-sous-verre';
      voile.style.cssText = `position: fixed; inset: 0; z-index: 7; pointer-events: none; background: ${f};`;
      document.body.append(voile);
    }, fond);
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
    const avec = await page.screenshot({ scale: 'css', caret: 'initial' });
    await page.evaluate((sel) => {
      const feuille = document.styleSheets[0];
      feuille.insertRule(`:is(${sel}), :is(${sel}) * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; }`, feuille.cssRules.length);
      window.__regleVerre = feuille.cssRules[feuille.cssRules.length - 1];
    }, VERRES);
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
    const sans = await page.screenshot({ scale: 'css', caret: 'initial' });
    const mesures = await page.evaluate(async ([b64, vus]) => {
      document.querySelector('.essai-fond-sous-verre').remove();
      const feuille = document.styleSheets[0];
      const i = [...feuille.cssRules].indexOf(window.__regleVerre);
      if (i >= 0) feuille.deleteRule(i);
      const lire = async (b) => {
        const image = await createImageBitmap(new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], { type: 'image/png' }));
        const toile = document.createElement('canvas');
        [toile.width, toile.height] = [image.width, image.height];
        const k = toile.getContext('2d');
        k.drawImage(image, 0, 0);
        return { l: image.width, h: image.height, px: k.getImageData(0, 0, image.width, image.height).data };
      };
      const [encre, fond] = [await lire(b64[0]), await lire(b64[1])];
      const lin = (v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
      const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      return vus.map((v) => {
        const mesurer = (pas, seulEncre) => {
          let pire = { contraste: Infinity, dessous: null, encre: 0 };
          for (const z of v.zones) {
            for (let y = Math.floor(z.h); y < Math.ceil(z.b) && y < fond.h; y += pas) {
              for (let x = Math.floor(z.g); x < Math.ceil(z.d) && x < fond.l; x += pas) {
                const o = 4 * (y * fond.l + x);
                if (seulEncre && Math.max(...[0, 1, 2].map((n) => Math.abs(encre.px[o + n] - fond.px[o + n]))) < 2) continue;
                pire.encre += 1;
                const dessous = [fond.px[o], fond.px[o + 1], fond.px[o + 2]];
                const vu = v.couleur.map((c, n) => v.alpha * c + (1 - v.alpha) * dessous[n]);
                const r = ratio(vu, dessous);
                if (r < pire.contraste) pire = { ...pire, contraste: r, dessous };
              }
            }
          }
          return pire;
        };
        // Sans encre visible (un texte de la couleur exacte de ce qui est dessous), toute sa boîte compte.
        const m = mesurer(1, true);
        return { nom: v.nom, icone: v.icone, ...(m.encre ? m : mesurer(2, false)) };
      });
    }, [[avec.toString('base64'), sans.toString('base64')], textes]);
    for (const m of mesures) {
      const seuil = m.icone ? 3 : 4.5;
      if (m.dessous && m.contraste < seuil) fautes.push(`sur ${fond} : ${m.nom} : ${m.contraste.toFixed(2)}:1 sur rgb(${m.dessous.join(', ')})`);
    }
  }
  return fautes;
}

// ---------- L'accent, à sa place (v12, spec §5.3, §5.5 et §5.6 ; point de vigilance 3 ; le vert en v12, le bleu pétrole en v12.1, le citron en v13) ----------
// Trois contrôles (et, depuis la v12.0.1, celui des couleurs des familles, plus bas), qui lisent les styles calculés de l'écran
// affiché, pseudo-éléments ::before et ::after compris, et rendent leurs fautes. `accents` : les valeurs calculées de l'accent
// du thème (--accent et --accent-texte de la racine, « rgb(r, g, b) »).
// Un seul page.evaluate, sans code fabriqué dans la page (la CSP refuse eval) : `quoi` choisit le contrôle.
const controlerAccent = (page, quoi, accents, surface2 = null) => page.evaluate(([q, acc, gris]) => {
  // « rgb(r, g, b) » d'une couleur calculée opaque ; null pour une couleur transparente ou à demi.
  const opaque = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || '');
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return p.length > 3 && p[3] < 1 ? null : `rgb(${p[0]}, ${p[1]}, ${p[2]})`;
  };
  // Les couleurs peintes d'un style : [propriété, couleur].
  const peintes = (s, { texte = true } = {}) => [
    ...(texte ? [['color', s.color]] : []), ['background', s.backgroundColor], ['fill', s.fill], ['stroke', s.stroke],
    ...['Top', 'Right', 'Bottom', 'Left'].filter((c) => parseFloat(s[`border${c}Width`]) > 0 && s[`border${c}Style`] !== 'none').map((c) => [`border-${c}`, s[`border${c}Color`]]),
    ...(s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 ? [['outline', s.outlineColor]] : []),
    ...(s.boxShadow.match(/rgba?\([^)]*\)/g) || []).map((c) => ['box-shadow', c]),
  ];
  const aLAccent = (c) => acc.includes(opaque(c));
  const nom = (el, pseudo) => `${el.tagName.toLowerCase()}.${String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className).trim().split(/\s+/).join('.')}${pseudo || ''}`;
  const vu = (el, s) => s.display !== 'none' && s.visibility !== 'hidden' && el.getClientRects().length > 0;
  const pseudos = (el) => [null, '::before', '::after'].map((p) => [p, getComputedStyle(el, p)])
    .filter(([p, s]) => (!p || (s.content !== 'none' && s.content !== 'normal')) && vu(el, s));
  const fautes = [];
  if (q === 'ronds') {
    // La règle de forme (spec §5.3) : l'accent n'est jamais un rond ni un point, ronds et bulles appartenant aux émotions.
    // Aucun élément rond sans texte ni icône (un disque : un rayon de 50 % au moins, sur une boîte presque carrée ; ou un
    // point : moins de 16 px de côté) n'a l'accent pour fond ou pour contour. Un rond qui porte une icône (▶ du lecteur) ou un
    // texte est une commande : il peut porter l'accent. Les ronds d'un SVG (circle, ellipse) non plus, ni en fond ni en trait.
    const contenu = (el) => Boolean(el.textContent.trim()) || Boolean(el.querySelector('svg, img'));
    for (const el of document.querySelectorAll('body *')) {
      if (el instanceof SVGElement) {
        const s = getComputedStyle(el);
        if (!['circle', 'ellipse'].includes(el.tagName) || !vu(el, s)) continue;
        for (const [prop, c] of [['fill', s.fill], ['stroke', s.stroke]]) if (aLAccent(c)) fautes.push(`${nom(el)} : ${prop} à l'accent`);
        continue;
      }
      if (contenu(el)) continue;
      for (const [pseudo, s] of pseudos(el)) {
        const r = el.getBoundingClientRect();
        const [l, h] = pseudo ? [parseFloat(s.width), parseFloat(s.height)] : [r.width, r.height];
        if (!(l > 0) || !(h > 0)) continue;
        const rayon = Math.min(...['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'].map((c) => {
          const v = s[`border${c}Radius`].split(' ')[0];
          return v.endsWith('%') ? (parseFloat(v) / 100) * Math.min(l, h) : parseFloat(v) || 0;
        }));
        if (!(rayon >= Math.min(l, h) / 2 - 0.5 && Math.abs(l - h) <= 2) && !(l < 16 && h < 16)) continue;
        for (const [prop, c] of peintes(s, { texte: false })) if (aLAccent(c)) fautes.push(`${nom(el, pseudo)} (${Math.round(l)} × ${Math.round(h)}) : ${prop} à l'accent`);
      }
    }
  } else if (q === 'lieux') {
    // Le point de vigilance 3 : aucune trace de l'accent dans un graphique (spec §5.5 ; il reste sur les contrôles autour,
    // « Voir en tableau », « Voir ce jour », « Pourquoi ? »), sur les écrans de l'émotion (.moment-plein, §5.6) ni sur « Réveil
    // la nuit » (.ecran-noir, §5.2) : ni texte, ni fond, ni bord, ni contour, ni ombre, ni remplissage, ni trait.
    for (const zone of document.querySelectorAll('figure.graphe, .moment-plein, .ecran-noir')) {
      const graphe = zone.matches('figure.graphe');
      for (const el of [zone, ...zone.querySelectorAll('*')]) {
        if (graphe && el.closest('a, button')) continue;
        for (const [pseudo, s] of pseudos(el)) {
          for (const [prop, c] of peintes(s)) if (aLAccent(c)) fautes.push(`${zone.className.split(' ')[0]} › ${nom(el, pseudo)} : ${prop} à l'accent`);
        }
      }
    }
  } else if (q === 'familles') {
    // v12.0.1 : les couleurs des 7 familles ne vont qu'aux agrégats de l'Analyse et à Réglages › Émotions (spec §5.6, CLAUDE.md).
    // Ici, `acc` porte les valeurs calculées de leurs six rôles (hors de celles qu'une zone partage) : tout élément visible de
    // l'écran qui en est peint, pseudo-éléments compris (texte, fond, bord, contour, ombre, remplissage, trait).
    const deFamille = (c) => acc.includes(opaque(c));
    for (const el of document.querySelectorAll('body *')) {
      for (const [pseudo, s] of pseudos(el)) {
        for (const [prop, c] of peintes(s)) if (deFamille(c)) fautes.push(`${nom(el, pseudo)} : ${prop} à la couleur d'une famille`);
      }
    }
  } else {
    // Un lien (un texte à --accent-texte) ne se pose jamais sur --surface-2 en clair (spec v12 §5.3 : 4,49:1, sous 4,5, avec le
    // vert de la v12). v12.1 : 4,73:1 avec les jetons 3a ; v13 : 4,79:1 avec la palette A, au-dessus de 4,5 mais de peu ; la
    // règle est gardée, par prudence. Le fond est celui du premier ancêtre opaque.
    const fond = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const c = opaque(getComputedStyle(e).backgroundColor);
        if (c) return c;
      }
      return opaque(getComputedStyle(document.documentElement).backgroundColor);
    };
    for (const el of document.querySelectorAll('body *')) {
      if (el instanceof SVGElement || ![...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.data.trim())) continue;
      const s = getComputedStyle(el);
      if (vu(el, s) && aLAccent(s.color) && fond(el) === gris) fautes.push(`« ${el.textContent.trim().slice(0, 30)} » (${nom(el)}) : un lien d'accent sur --surface-2`);
    }
  }
  return [...new Set(fautes)];
}, [quoi, accents, surface2]);
export const rondsAccent = (page, accents) => controlerAccent(page, 'ronds', accents);
export const accentHorsDeSaPlace = (page, accents) => controlerAccent(page, 'lieux', accents);
// `lien` : la couleur calculée de --accent-texte ; `surface2` : celle de --surface-2.
export const liensSurSurface2 = (page, lien, surface2) => controlerAccent(page, 'liens', [lien], surface2);
// v12.0.1 : `familles`, les couleurs calculées des rôles des 7 familles du thème (« rgb(r, g, b) ») ; v7-controle.spec.js les
// tire de tokens.css. Le même passage que l'accent, pour ne lire qu'une fois les styles de la même façon.
export const couleursDeFamille = (page, familles) => controlerAccent(page, 'familles', familles);

// Le plan et les données du contrôle global (v7-controle.spec.js, déplacés ici en v12 : la hauteur de la page du soir,
// v12-design.spec.js, se mesure sur les mêmes).
export const PLAN_CONTROLE = {
  premiersSignes: 'Mâchoire serrée, je parle plus vite.', quandCaMonte: 'Je m\'éloigne cinq minutes.',
  siSurcharge: 'Casque antibruit.', pourRecuperer: 'Marcher dehors.', prevenir: 'Un proche, par message.',
  siAlors: [{ si: 'le bruit monte', alors: 'je mets le casque' }],
};

// Des données inventées et banales : quelques soirs, des relevés (anciennes notes et émotions), un épisode, un symptôme,
// deux rendez-vous, un changement de traitement, une note, une séance. Ce soir, « Mes points positifs » est vide : son
// texte d'aide est mesuré ; « Mes gratitudes » (v11) aussi, et deux jours de la semaine en ont (« Tes gratitudes »).
// Le prochain rendez-vous a une question abordée, posée par son sujet (v8) : la fiche montre
// la pastille « Sommeil » choisie et le texte gris d'une question abordée. v8 (9/9) : des nuits en heures (Mes nuits,
// une nuit sans qualité a sa barre creuse, une nuit sans durée n'a que son texte), deux séances du Programme menées au
// bout et un sens de mot corrigé (Réglages › Émotions) ; les relevés d'émotion ont ce que je faisais (une ou deux
// activités), pour que « Émotions selon ce que je faisais » (Q18) se dessine. v9 (8/8) : un mot à soi (Flottant, vert,
// sans famille) et Fatigué, chacun dans un relevé. Renvoie les identifiants utiles.
export async function verserControle(page) {
  return page.evaluate(async (plan) => {
    const r = window.__carnet.repo;
    const jours = ['2026-10-08', '2026-10-09', '2026-10-10', '2026-10-11', '2026-10-12', '2026-10-13', '2026-10-14', '2026-10-15'];
    for (const [i, d] of jours.entries()) {
      await r.journal.patch(d, {
        lieu: i % 3 ? 'lieu:bureau' : 'lieu:conge_repos', sommeilRessenti: i === 5 ? null : ['sommeil:mal', 'sommeil:moyen', 'sommeil:bien'][i % 3],
        heuresSommeil: i % 4 === 3 ? null : 4 + (i % 7),
        contactHumain: i % 2 === 0, sportMouvement: i % 3 === 0, traitementPris: 'traitementPris:oui',
        pointsPositifs: i % 2 ? null : 'Une bonne marche.', pese: ['pese:bruit'], recharge: ['recharge:calme'],
        gratitudes: i % 3 ? null : 'Merci au collègue.',
      });
    }
    await r.humeurs.creer({ date: '2026-10-08', heure: '10:00', humeur: 6, energie: 'energie:moyenne' });
    await r.humeurs.creer({ date: '2026-10-09', heure: '18:00', humeur: 4, energie: 'energie:basse' });
    const emotions = ['roue:colere:irrite', 'roue:serenite:calme', 'roue:joie:curieux', 'roue:tristesse', 'roue:peur:preoccupe', 'roue:surprise:perplexe', 'roue:degout:hesitant'];
    const faisais = [['activiteMoment:travail'], ['activiteMoment:repos'], ['activiteMoment:trajet', 'activiteMoment:travail']];
    for (const [i, d] of jours.slice(2).entries()) {
      await r.humeurs.creer({ date: d, heure: '12:00', emotion: emotions[i % emotions.length], energie: 'energie:moyenne', faisais: faisais[i % 3] });
      await r.humeurs.creer({ date: d, heure: '19:30', emotion: emotions[(i + 3) % emotions.length], energie: i % 2 ? 'energie:basse' : 'energie:haute',
        faisais: faisais[(i + 1) % 3] });
    }
    const ep = await r.episodes.creer({ date: '2026-10-14', heure: '18:40', declencheur: 'declencheur:surcharge_sensorielle', emotion: 'emotion:colere',
      intensite: 7, dessous: 'dessous:fatigue_debordement', reaction: 'reaction:explosion', situation: 'Open space bruyant.' });
    await r.symptomes.creer({ date: '2026-10-13', symptome: 'symptome:ruminations', intensite: 5, duree: 'duree:moins_une_heure' });
    const rdv = await r.rdv.creer({ date: '2026-10-22', heure: '14:00', professionnel: 'professionnel:psychiatre',
      questions: [{ texte: 'Le sommeil du week-end est plus décalé.', abordee: false }, { texte: 'Parler de : sommeil', abordee: true }] });
    await r.rdv.creer({ date: '2026-10-07', heure: '10:30', professionnel: 'professionnel:psychologue', compteRendu: 'Travail sur les premiers signes.' });
    const tr = await r.traitements.creer({ date: '2026-09-28', changement: 'Comprimé A : matin 1 → 1½', effetsSecondaires: ['effetSecondaire:aucun'], effetRessenti: 'effetRessenti:mieux' });
    await r.notes.creer({ date: '2026-10-14', heure: '22:05', texte: 'Les après-midi au bureau sont plus durs.' });
    await r.seances.creer({ date: '2026-10-13', heure: '18:10', exercice: 'coherence', origine: 'bien-etre', dureeS: 300 });
    await r.seances.creer({ date: '2026-10-14', heure: '18:10', exercice: 'les-sons', origine: 'bien-etre', dureeS: 315, fin: true, programme: 'les-sons' });
    await r.seances.creer({ date: '2026-10-11', heure: '09:30', exercice: 'respiration-abdominale', origine: 'bien-etre', dureeS: 180, fin: true, programme: 'respiration-abdominale' });
    await r.meta.ecrire('motsPerso', { 'roue:perso:u-0a1b2c3d': { libelle: 'Flottant', zone: 'vert', famille: null,
      definition: 'Un peu ailleurs, sans attache.', archive: false, createdAt: '2026-10-01T08:00:00.000Z' } });
    await r.humeurs.creer({ date: '2026-10-15', heure: '20:00', emotion: 'roue:perso:u-0a1b2c3d', energie: 'energie:basse' });
    await r.humeurs.creer({ date: '2026-10-14', heure: '20:00', emotion: 'roue:aucune:fatigue', energie: 'energie:basse' });
    await r.meta.ecrire('monPlan', plan);
    await r.meta.ecrire('definitionsRoue', { 'roue:colere:irrite': 'Agacé par ce qui se répète, et ça dure.' });
    await r.meta.ecrire('traitementActuel', { depuis: '2026-06-15', lignes: [{ id: 'l1', nom: 'Comprimé A', doses: { matin: '1½', midi: null, apresMidi: null, soir: '½', coucher: null } }] });
    return { ep: ep.id, rdv: rdv.id, tr: tr.id };
  }, PLAN_CONTROLE);
}
