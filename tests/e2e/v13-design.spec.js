import { readFileSync } from 'node:fs';
import { test, expect } from '../aides/gardes.js';
import { toucher, groupe, viderBase, aller, appPrete, simulerZonesSures } from '../aides/saisie.js';
import { stabiliser, verserControle } from '../aides/controle.js';
import { canaux, jetons } from '../aides/couleurs.js';
import { vueMoment, bulle, noter, continuer, faisais, activite, loupe, champLoupe, ajouterMot, nomMot, couleurMot, familleMot } from '../aides/emotion.js';
import { motsDeLaCarte } from '../../public/js/domain/carte-roue.js';
import { couleurCase } from '../../public/js/ui/carte-geometrie.js';

// v13 · Apple Design et la palette A (spec docs/superpowers/specs/2026-12-14-emozio-v13-design.md).
// Tâche 1 (spec §3.1 à §3.3, §2.1 a et b) : un choix fait n'a plus de coche ; il garde aria-pressed, l'aplat d'accent (le
// citron), l'anneau de 2 px (--anneau-choix : sapin en clair, transparent en sombre) et sa graisse. Les écrans de l'émotion
// (.moment-plein) sont gelés aux couleurs de la v12.1 et y gardent leur coche ; « Réveil la nuit » (.ecran-noir) reste noir, à
// l'encre, sans anneau. Données inventées. Horloge : jeudi 15 octobre 2026, 21:00 (390 × 844).
const lireCss = (chemin) => readFileSync(new URL(`../../${chemin}`, import.meta.url), 'utf8');
const { clair, sombre } = jetons(lireCss('public/css/tokens.css'));
// La référence de la v12.1 : la palette 3a de Claude Design (les lignes qu'elle changeait), que les écrans de l'émotion gardent.
const V121 = jetons(lireCss('docs/design/retour-claude-design-v3/tokens-3a.css'));
const THEMES = [['light', clair, V121.clair], ['dark', sombre, V121.sombre]];
const rgb = (hex) => `rgb(${canaux(hex).join(', ')})`;
// L'anneau d'un aplat, tel que le navigateur le calcule (2 px, 3 px avec « Augmenter le contraste »).
const anneau = (couleur, px = 2) => `${couleur === 'transparent' ? 'rgba(0, 0, 0, 0)' : rgb(couleur)} 0px 0px 0px ${px}px inset`;
const contourDe = (t) => `${rgb(t.contour)} 0px 0px 0px 1px inset`;
// La couleur de la case d'un mot de la carte : à l'écran 3, une activité choisie la prend (v11, inchangé).
const caseDe = (libelle) => { const m = motsDeLaCarte(null).find((x) => x.libelle === libelle); return couleurCase(m.col, m.rang); };

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 9, 15, 21, 0) });
  await page.goto('/');
  await viderBase(page);
});

// Chaque bouton d'un groupe, une fois ses fondus finis : son état, ses icônes, son style.
const choixDe = (loc) => loc.evaluate(async (g) => {
  await Promise.all(g.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {})));
  return [...g.querySelectorAll('button[aria-pressed]')].map((b) => {
    const s = getComputedStyle(b);
    return { nom: b.textContent.trim(), presse: b.getAttribute('aria-pressed'), icones: b.querySelectorAll('svg').length,
      fond: s.backgroundColor, texte: s.color, contour: s.boxShadow, graisse: Number(s.fontWeight) };
  });
});
// Le choix fait d'un groupe : l'aplat d'accent au texte --sur-accent, l'anneau, 600 au moins, aucune icône ; les autres : le
// fond --surface et le contour, sans icône non plus.
function verifierGroupe(choix, t, quoi, { fond = rgb(t.accent), texte = rgb(t['sur-accent']) } = {}) {
  const fait = choix.filter((b) => b.presse === 'true');
  expect(fait.length, `${quoi} : un choix fait`).toBe(1);
  const [b] = fait;
  expect([b.fond, b.texte, b.contour, b.icones], `${quoi} : ${b.nom}`).toEqual([fond, texte, anneau(t['anneau-choix']), 0]);
  expect(b.graisse, `${quoi} : ${b.nom}, graisse`).toBeGreaterThanOrEqual(600);
  for (const x of choix.filter((y) => y.presse === 'false')) {
    expect([x.fond, x.contour, x.icones, x.graisse], `${quoi} : ${x.nom}, non fait`).toEqual([rgb(t.surface), contourDe(t), 0, 400]);
  }
}

test('v13 · un choix fait n\'a pas de coche, en clair et en sombre : aria-pressed, l\'aplat d\'accent, l\'anneau de 2 px, 600 ; Pastilles, Segmente, Oui / Non, PastillesMultiples, Rappels, filtres de l\'Historique', async ({ page }) => {
  for (const [schema, t] of THEMES) {
    await page.emulateMedia({ colorScheme: schema });
    await aller(page, '#/aujourdhui');
    for (const [nom, choix] of [['Lieu', 'Bureau'], ['Sommeil', 'Moyen'], ['Contact humain', 'Oui']]) {
      await toucher(page, nom, choix);
      await expect(groupe(page, nom).locator('button[aria-pressed="true"]')).toHaveCount(1);
      verifierGroupe(await choixDe(groupe(page, nom)), t, `${schema} · ${nom}`);
      await toucher(page, nom, choix);
      await expect(groupe(page, nom).locator('button[aria-pressed="true"]')).toHaveCount(0);
    }
    // PastillesMultiples : « Ce qui a pesé », dans son repli.
    const repli = page.getByRole('button', { name: /^Ce qui a pesé/ });
    if ((await repli.getAttribute('aria-expanded')) !== 'true') await repli.click();
    const pese = groupe(page, 'Ce qui a pesé');
    await pese.getByRole('button').first().click();
    await expect(pese.locator('button[aria-pressed="true"]')).toHaveCount(1);
    verifierGroupe(await choixDe(pese), t, `${schema} · Ce qui a pesé`);
    await pese.getByRole('button').first().click();
    await expect(pese.locator('button[aria-pressed="true"]')).toHaveCount(0);

    // Rappels : une heure.
    await aller(page, '#/reglages/rappel');
    const heures = groupe(page, 'Heures des rappels');
    const dix = heures.getByRole('button', { name: '10 h', exact: true });
    await dix.click();
    await expect(dix).toHaveAttribute('aria-pressed', 'true');
    verifierGroupe(await choixDe(heures), t, `${schema} · Rappels`);
    await dix.click();
    await expect(dix).toHaveAttribute('aria-pressed', 'false');

    // Filtres de l'Historique : une bascule.
    await aller(page, '#/historique');
    const filtrer = page.getByRole('button', { name: 'Filtrer' });
    if (await filtrer.getAttribute('aria-expanded') !== 'true') await filtrer.click();
    const avec = groupe(page, 'Avec');
    await avec.getByRole('button', { name: 'Avec notes', exact: true }).click();
    await expect(avec.getByRole('button', { name: 'Avec notes', exact: true })).toHaveAttribute('aria-pressed', 'true');
    verifierGroupe(await choixDe(avec), t, `${schema} · Avec`);
    await avec.getByRole('button', { name: 'Avec notes', exact: true }).click();
    await expect(avec.getByRole('button', { name: 'Avec notes', exact: true })).toHaveAttribute('aria-pressed', 'false');
  }
  // Aucune coche dans le DOM de ces écrans.
  await aller(page, '#/aujourdhui');
  await expect(groupe(page, 'Lieu')).toBeVisible();
  expect(await page.locator('main .coche').count()).toBe(0);
});

test('v13 · « Augmenter le contraste » : l\'anneau d\'un choix fait passe à 3 px, à la couleur du texte, en clair et en sombre', async ({ page }) => {
  for (const [schema, t] of THEMES) {
    await page.emulateMedia({ colorScheme: schema, contrast: 'more' });
    await aller(page, '#/aujourdhui');
    await toucher(page, 'Lieu', 'Bureau');
    const bureau = groupe(page, 'Lieu').getByRole('button', { name: 'Bureau' });
    await expect(bureau).toHaveAttribute('aria-pressed', 'true');
    expect(await bureau.evaluate((b) => getComputedStyle(b).boxShadow), schema).toBe(anneau(t.text, 3));
    await toucher(page, 'Lieu', 'Bureau');
    await expect(bureau).toHaveAttribute('aria-pressed', 'false');
  }
  await page.emulateMedia({ contrast: 'no-preference' });
});

test('v13 · l\'interrupteur allumé : un rail citron bordé de l\'anneau, un bouton sapin (--action-on) ; le focus d\'un champ en --focus', async ({ page }) => {
  await aller(page, '#/reglages/journee');
  const inter = page.getByRole('switch', { name: 'Afficher Mes gratitudes' });
  await expect(inter).toHaveAttribute('aria-checked', 'true');
  for (const [schema, t] of THEMES) {
    await page.emulateMedia({ colorScheme: schema });
    const s = await inter.evaluate(async (b) => {
      await Promise.all(b.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {})));
      const k = b.querySelector('.interrupteur-bouton');
      return [getComputedStyle(b).backgroundColor, getComputedStyle(b).borderTopColor, getComputedStyle(k).backgroundColor];
    });
    expect(s, schema).toEqual([rgb(t.accent), t['anneau-choix'] === 'transparent' ? 'rgba(0, 0, 0, 0)' : rgb(t['anneau-choix']), rgb(t['action-on'])]);
  }
  await aller(page, '#/aujourdhui');
  const champ = page.locator('#points-positifs');
  for (const [schema, t] of THEMES) {
    await page.emulateMedia({ colorScheme: schema });
    await champ.focus();
    expect(await champ.evaluate((c) => [getComputedStyle(c).borderTopColor, getComputedStyle(c).boxShadow]), schema)
      .toEqual([rgb(t.focus), `${rgb(t.focus)} 0px 0px 0px 1px`]);
    await champ.blur();
  }
});

// Les couleurs calculées d'un élément, une fois ses fondus finis (les siens, pas ceux, sans fin, de ce qu'il contient) :
// fond, texte.
const couleurs = (loc) => loc.evaluate(async (e) => {
  await Promise.all(e.getAnimations().filter((a) => a.effect.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => {})));
  return [getComputedStyle(e).backgroundColor, getComputedStyle(e).color];
});
// Toutes les couleurs peintes sous une racine (texte, fond, bords, ombres), pseudo-éléments compris.
const peintes = (page, sel) => page.evaluate((s) => {
  const res = new Set();
  for (const r of document.querySelectorAll(s)) {
    for (const el of [r, ...r.querySelectorAll('*')]) {
      if (!el.getClientRects().length) continue;
      for (const pseudo of [null, '::before', '::after']) {
        const st = getComputedStyle(el, pseudo);
        if (pseudo && (st.content === 'none' || st.content === 'normal')) continue;
        for (const c of [st.color, st.backgroundColor, st.borderTopColor, st.outlineColor, st.fill, st.stroke, ...(st.boxShadow.match(/rgba?\([^)]*\)/g) || [])]) res.add(c);
      }
    }
  }
  return [...res];
}, sel);
// Les couleurs de la palette A (base et accent) du thème, hors du blanc et du noir : aucune ne doit paraître sur un écran gelé.
const paletteA = (t) => ['bg', 'surface', 'surface-2', 'barre', 'line', 'contour', 'text', 'text-2', 'desactive', 'accent', 'accent-texte', 'donnee',
  'donnee-1', 'donnee-2', 'donnee-3', 'anneau-choix', 'focus', 'fenetre', 'rond'].map((n) => t[n]).filter((v) => /^#[0-9a-f]{6}$/.test(v) && !['#ffffff', '#000000'].includes(v)).map(rgb);

test('v13 · les écrans de l\'émotion gardent les couleurs de la v12.1, en clair et en sombre : fond, texte, verre, choix (et leur coche), écran 3, loupe, Mon mot ; aucune couleur de la palette A', async ({ page }) => {
  for (const [schema, t, v] of THEMES) {
    await page.emulateMedia({ colorScheme: schema });
    await viderBase(page);
    await aller(page, '#/moment');
    const vue = vueMoment(page);
    await expect(bulle(vue, 'rouge')).toBeVisible();
    const moment = page.locator('.moment-plein');
    // Le fond et le texte de la v12.1 ; le verre des boutons du haut, inchangé.
    expect(await couleurs(moment), `${schema} · écran 1`).toEqual([rgb(v.bg), rgb(v.text)]);
    expect(await couleurs(vue.locator('.verre').first()), `${schema} · verre`)
      .toEqual([schema === 'light' ? 'rgba(255, 255, 255, 0.78)' : rgb(v['moment-verre']), rgb(schema === 'light' ? v.text : v['moment-verre-texte'])]);
    // « C'était vers… » : le choix fait à l'encre de ces écrans, avec sa coche ; non fait, la surface de la v12.1, sans contour.
    await vue.locator('.ligne-date > .btn-lien').click();
    const vers = vue.getByRole('group', { name: 'C\'était vers…' });
    const maintenant = vers.getByRole('button', { name: 'Maintenant', exact: true });
    await expect(maintenant).toHaveAttribute('aria-pressed', 'true');
    expect(await couleurs(maintenant), `${schema} · vers Maintenant`).toEqual([rgb(t['moment-plein']), rgb(t['moment-plein-on'])]);
    await expect(maintenant.locator('.coche svg')).toBeVisible();
    const douze = vers.getByRole('button', { name: '12 h', exact: true });
    expect(await couleurs(douze), `${schema} · vers 12 h`).toEqual([rgb(v.surface), rgb(v.text)]);
    expect(await douze.evaluate((b) => getComputedStyle(b).boxShadow), `${schema} · vers 12 h, sans contour`).toMatch(/^none$|^rgba\(0, 0, 0, 0\) /);
    expect((await peintes(page, '.moment-plein')).filter((c) => paletteA(t).includes(c)), `${schema} · écran 1`).toEqual([]);

    // L'écran 3 : « Ce que je faisais », un choix fait à la couleur de la case du mot, avec sa coche ; non fait,
    // --moment-choix de la v12.1.
    await noter(vue, 'bleu', 'Vide');
    expect(await couleurs(moment), `${schema} · carte`).toEqual([rgb(v.bg), rgb(v.text)]);
    expect((await peintes(page, '.moment-plein')).filter((c) => paletteA(t).includes(c)), `${schema} · carte`).toEqual([]);
    await continuer(vue).click();
    await expect(faisais(vue)).toBeVisible();
    await activite(vue, 'Travail').click();
    await expect(activite(vue, 'Travail')).toHaveAttribute('aria-pressed', 'true');
    expect((await couleurs(activite(vue, 'Travail')))[0], `${schema} · Travail`).toBe(rgb(caseDe('Vide')));
    await expect(activite(vue, 'Travail').locator('.coche svg')).toBeVisible();
    const autre = faisais(vue).locator('button[aria-pressed="false"]').first();
    expect(await couleurs(autre), `${schema} · une activité non faite`).toEqual([rgb(schema === 'light' ? v.surface : v['moment-choix']), rgb(v.text)]);
    expect((await peintes(page, '.moment-plein')).filter((c) => paletteA(t).includes(c)), `${schema} · écran 3`).toEqual([]);
    await vue.getByRole('button', { name: 'Terminer', exact: true }).click();
    await expect(vue).toHaveCount(0);

    // La loupe et Mon mot : un mot à soi, sa famille choisie avec sa coche.
    await aller(page, '#/moment');
    const vue2 = vueMoment(page);
    await expect(bulle(vue2, 'rouge')).toBeVisible();
    await loupe(vue2).click();
    await champLoupe(vue2).fill('Zorglub');
    expect((await peintes(page, '.moment-plein')).filter((c) => paletteA(t).includes(c)), `${schema} · loupe`).toEqual([]);
    await ajouterMot(vue2).click();
    await nomMot(vue2).fill('Zorglub');
    await couleurMot(vue2, 'vert').click();
    await expect(familleMot(vue2, 'Joie')).toBeVisible();
    await familleMot(vue2, 'Joie').click();
    await expect(familleMot(vue2, 'Joie')).toHaveAttribute('aria-pressed', 'true');
    await expect(familleMot(vue2, 'Joie').locator('.coche svg')).toBeVisible();
    expect(await couleurs(moment), `${schema} · Mon mot`).toEqual([rgb(v.bg), rgb(v.text)]);
    expect((await peintes(page, '.moment-plein')).filter((c) => paletteA(t).includes(c)), `${schema} · Mon mot`).toEqual([]);
  }
});

test('v13 · hors des écrans de l\'émotion, la famille d\'un mot à soi (Réglages › Émotions › Mes mots) n\'a pas de coche, mais l\'anneau', async ({ page }) => {
  await page.evaluate(() => window.__carnet.repo.meta.ecrire('motsPerso', {
    'roue:perso:u-0a1b2c3d': { libelle: 'Flottant', zone: 'vert', famille: 'joie', definition: null, archive: false, createdAt: '2026-10-01T08:00:00.000Z' },
  }));
  for (const [schema, t] of THEMES) {
    await page.emulateMedia({ colorScheme: schema });
    await aller(page, '#/reglages/emotions');
    const mesMots = page.getByRole('region', { name: 'Mes mots', exact: true });
    const bouton = mesMots.getByRole('button', { name: /^Flottant/ });
    if ((await mesMots.getByRole('group', { name: 'Flottant', exact: true }).count()) === 0) await bouton.click();
    const editeur = mesMots.getByRole('group', { name: 'Flottant', exact: true });
    const joie = familleMot(editeur, 'Joie');
    await expect(joie).toHaveAttribute('aria-pressed', 'true');
    expect(await joie.locator('.coche').count(), schema).toBe(0);
    const s = await joie.evaluate((b) => [getComputedStyle(b).boxShadow, b.querySelectorAll('svg').length]);
    expect(s, schema).toEqual([anneau(t['anneau-choix']), 0]);
  }
});

test('v13 · « Réveil la nuit » garde ses couleurs, en clair et en sombre : noir, à l\'encre grise, sans anneau, son focus à l\'encre ; aucune couleur de la palette A', async ({ page }) => {
  const lire = (loc) => loc.evaluate((e) => ['--anneau-choix', '--focus', '--accent', '--action'].map((n) => getComputedStyle(e).getPropertyValue(n).trim().toLowerCase()));
  for (const [schema, t] of THEMES) {
    await page.emulateMedia({ colorScheme: schema });
    // Le lecteur de Bien-être, puis le parcours de Moment difficile : le même écran noir (.parcours.ecran-noir).
    for (const hash of ['#/exercice/reveil-nuit', '#/crise/reveil-nuit']) {
      const quoi = `${schema} · ${hash}`;
      await aller(page, '#/aujourdhui');
      await aller(page, hash);
      const nuit = page.locator('.parcours.ecran-noir');
      await expect(nuit).toBeVisible();
      expect(await couleurs(nuit), quoi).toEqual(['rgb(0, 0, 0)', 'rgb(142, 143, 146)']);
      expect(await lire(nuit), quoi).toEqual(['transparent', '#8e8f92', '#8e8f92', '#8e8f92']);
      // Le rond du lecteur (▶) : son aplat gris de la nuit, sans anneau visible.
      const lecture = nuit.locator('.bouton-lecture');
      expect(await couleurs(lecture), quoi).toEqual(['rgb(48, 50, 53)', 'rgb(196, 197, 200)']);
      expect(await lecture.evaluate((b) => getComputedStyle(b).boxShadow), quoi).toMatch(/^none$|^rgba\(0, 0, 0, 0\) /);
      expect((await peintes(page, '.ecran-noir')).filter((c) => paletteA(t).includes(c)), quoi).toEqual([]);
      await nuit.getByRole('button', { name: 'Fermer', exact: true }).click();
      await expect(nuit).toHaveCount(0);
    }
  }
});

// ---------- Tâche 2 (spec §3.4 ; §2.1 d à g) : le grand titre qui se range, la fin du bandeau d'Aujourd'hui, les capsules ----------

// Le défilement de la fenêtre, puis deux images : la barre lit le défilement à l'image qui suit l'événement scroll
// (grand-titre.js). Dans WebKit, l'événement d'un défilement par script peut venir plusieurs images après lui ; sous charge,
// deux images seules ne suffisaient pas (validation de la tâche 2 : « replie » encore vrai à 0 px, une fois sur deux
// passages complets). L'aide attend donc l'événement quand la position change (une seconde au plus), puis deux images ; les
// attentes des tests ne changent pas.
const defiler = async (page, y) => {
  await page.evaluate(async (v) => {
    const avant = window.scrollY;
    const evenement = new Promise((ok) => { window.addEventListener('scroll', ok, { once: true }); setTimeout(ok, 1000); });
    window.scrollTo(0, v);
    if (window.scrollY !== avant) await evenement;
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  }, y);
};
// Ce qui se voit des deux titres : l'opacité du h1 de l'écran et celle du titre compact de la barre, la barre elle-même.
const titres = (page) => page.evaluate(() => {
  const h1 = document.querySelector('main h1');
  const barre = document.querySelector('main > .barre-haut');
  const compact = barre.querySelector('.titre-compact');
  const s = getComputedStyle(barre);
  return {
    grand: Number(getComputedStyle(h1).opacity), compact: Number(getComputedStyle(compact).opacity),
    replie: document.querySelector('.app').hasAttribute('data-titre-replie'), haut: Math.round(barre.getBoundingClientRect().top),
    fond: s.backgroundColor, flou: s.webkitBackdropFilter || s.backdropFilter, texte: compact.textContent, cache: compact.getAttribute('aria-hidden'),
  };
});
// L'alpha d'une couleur calculée (rgb(), rgba() ou color(srgb … / a)).
const alpha = (c) => { const m = /\/\s*([\d.]+)\)$|rgba\([^)]*,\s*([\d.]+)\)$/.exec(c); return m ? Number(m[1] || m[2]) : 1; };

test('v13 · le grand titre se range dans la barre du haut : visible en haut de la page, invisible à 60 px, la barre en verre ; jamais deux titres pleins ; onglet, écran poussé et Aujourd\'hui, en clair et en sombre', async ({ page }) => {
  await verserControle(page);
  for (const [schema, t] of THEMES) {
    await page.emulateMedia({ colorScheme: schema });
    for (const [hash, nom, h1] of [['#/reglages', 'Réglages', 'Réglages'], ['#/historique', 'Historique', 'Historique'], ['#/aujourdhui', 'Aujourd\'hui', 'Aujourd\'hui, Jeudi 15 octobre']]) {
      const quoi = `${schema} · ${nom}`;
      await aller(page, hash);
      await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(h1);
      // L'écran lu en base, assez long pour défiler de 80 px.
      await page.waitForFunction(() => document.documentElement.scrollHeight > innerHeight + 100);
      await defiler(page, 0);
      const debut = await titres(page);
      expect([debut.grand, debut.compact, debut.replie, debut.haut], quoi).toEqual([1, 0, false, 0]);
      // Le titre compact, caché aux lecteurs d'écran : le h1 garde seul le nom.
      expect([debut.texte, debut.cache], quoi).toEqual([nom, 'true']);
      await defiler(page, 60);
      const range = await titres(page);
      expect([range.grand, range.compact, range.replie, range.haut], quoi).toEqual([0, 1, true, 0]);
      // Le verre : le fond translucide de --verre (70 % en clair, 66 % en sombre) et le flou.
      expect(alpha(range.fond), `${quoi} : ${range.fond}`).toBeCloseTo(alpha(t.verre), 2);
      expect(range.flou, quoi).toMatch(/blur\(24px\)/);
      // De 0 à 80 px, tous les 2 px : jamais les deux titres pleins à la fois.
      for (let y = 0; y <= 80; y += 2) {
        await defiler(page, y);
        const m = await titres(page);
        expect(m.grand >= 0.99 && m.compact >= 0.99, `${quoi} à ${y} px : grand ${m.grand}, compact ${m.compact}`).toBe(false);
      }
      await defiler(page, 0);
      expect((await titres(page)).replie, quoi).toBe(false);
    }
  }
});

test('v13 · « ‹ Retour » est dans la barre du haut, unique, toujours à portée au défilement, et fait son retour ; Aujourd\'hui n\'en a pas', async ({ page }) => {
  await verserControle(page);
  for (const [hash, apres] of [['#/historique', '#/analyse'], ['#/historique/jour/2026-10-14', '#/historique']]) {
    await aller(page, hash);
    await page.waitForFunction(() => document.documentElement.scrollHeight > innerHeight + 100);
    const retour = page.getByRole('button', { name: 'Retour', exact: true });
    await expect(retour).toHaveCount(1);
    await expect(page.locator('main > .barre-haut .retour')).toHaveCount(1);
    await defiler(page, 100000);
    expect(await page.evaluate(() => scrollY), hash).toBeGreaterThan(100);
    const vu = await retour.evaluate((b) => {
      const r = b.getBoundingClientRect();
      const vise = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { haut: r.top >= 0 && r.bottom <= 44.5, touche: Boolean(vise && b.contains(vise)), hauteur: Math.round(r.height) };
    });
    expect(vu, hash).toEqual({ haut: true, touche: true, hauteur: 44 });
    await retour.click();
    await expect.poll(() => page.evaluate(() => location.hash), hash).toBe(apres);
  }
  await aller(page, '#/aujourdhui');
  await expect(page.locator('.entete-jour')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retour', exact: true })).toHaveCount(0);
});

// Le titre compact : centré, coupé d'une ellipse, il ne passe jamais sur « ‹ Retour » ni sur le côté droit de la barre (« Modifier »
// de Mes refuges, « Enregistré » d'un rendez-vous), du texte par défaut au très grand texte. Ce qu'on en voit : son texte, dans sa
// boîte de contenu (l'ellipse le coupe là). Relecture de la tâche 2 : à 53 px, « Le soir » passait sur « Retour ».
const chevauchements = (page) => page.evaluate(() => {
  const barre = document.querySelector('main > .barre-haut');
  const compact = barre.querySelector('.titre-compact');
  const s = getComputedStyle(compact);
  const b = compact.getBoundingClientRect();
  const boite = { left: b.left + parseFloat(s.paddingLeft), right: b.right - parseFloat(s.paddingRight), top: b.top + parseFloat(s.paddingTop), bottom: b.bottom - parseFloat(s.paddingBottom) };
  const plage = document.createRange();
  plage.selectNodeContents(compact);
  const vus = [...plage.getClientRects()].map((r) => ({ left: Math.max(r.left, boite.left), right: Math.min(r.right, boite.right), top: Math.max(r.top, boite.top), bottom: Math.min(r.bottom, boite.bottom) }))
    .filter((r) => r.right - r.left > 0.5 && r.bottom - r.top > 0.5);
  const voisins = [...barre.querySelectorAll('.barre-retour > *')].map((e) => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width > 0.5);
  const fautes = [];
  for (const v of vus) {
    for (const [e, r] of voisins) {
      const x = Math.min(v.right, r.right) - Math.max(v.left, r.left);
      const y = Math.min(v.bottom, r.bottom) - Math.max(v.top, r.top);
      if (x > 0.5 && y > 0.5) fautes.push(`« ${compact.textContent} » sur « ${e.textContent.trim() || e.className} » (${Math.round(x)} px)`);
    }
  }
  return { fautes, vu: Math.round(vus.reduce((n, r) => n + r.right - r.left, 0)), voisins: voisins.length };
});

test('v13 · le titre compact ne passe jamais sur « ‹ Retour » ni sur le côté droit de la barre, du texte par défaut au très grand texte (17 à 53 px), à 390 et à 375', async ({ page }) => {
  const { rdv } = await verserControle(page);
  for (const [largeur, hauteur] of [[390, 844], [375, 812]]) {
    await page.setViewportSize({ width: largeur, height: hauteur });
    for (const [hash, voisins] of [['#/refuges', 2], [`#/rdv/${rdv}`, 2], ['#/reglages/journee', 1], ['#/historique', 1]]) {
      await aller(page, hash);
      await expect(page.locator('main > .barre-haut .retour')).toBeVisible();
      if (hash === '#/refuges') await expect(page.locator('main > .barre-haut .modifier-refuges')).toBeVisible();
      for (const px of [17, 20, 23, 28, 33, 40, 47, 53]) {
        await page.evaluate((x) => { document.documentElement.style.fontSize = `${x}px`; document.body.style.fontSize = `${x}px`; }, px);
        await defiler(page, 100000);
        const m = await chevauchements(page);
        const quoi = `${largeur} · ${hash} · ${px} px`;
        expect(m.voisins, quoi).toBe(voisins);
        expect(m.fautes, quoi).toEqual([]);
        // Trop étroit, il se tait : jamais un bout de lettre ni une ellipse seule.
        expect(m.vu === 0 || m.vu >= 24, `${quoi} : ${m.vu} px de titre`).toBe(true);
        // Au texte par défaut, le titre se lit en entier.
        if (px === 17) expect(m.vu, `${quoi} : le titre visible`).toBeGreaterThan(30);
      }
      await page.evaluate(() => { document.documentElement.style.fontSize = ''; document.body.style.fontSize = ''; });
    }
  }
});

test('v13 · Aujourd\'hui sans bandeau : l\'en-tête sur le fond de la page ; la région « Enregistré » annoncée ; un échec d\'écriture se lit sous le titre ; avant 4 h, « Encore jeudi jusqu\'à 4 h. », en clair et en sombre', async ({ page }) => {
  await simulerZonesSures(page);
  const ECHEC = 'Enregistrement impossible pour l\'instant, nouvel essai en cours.';
  for (const [schema, t] of THEMES) {
    await page.emulateMedia({ colorScheme: schema });
    await page.clock.setSystemTime(new Date(2026, 9, 15, 21, 0));
    await page.reload();
    await appPrete(page);
    const entete = page.locator('.entete-jour');
    await expect(entete).toBeVisible();
    const m = await entete.evaluate((e) => {
      const s = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      const sur = e.querySelector('.sur-titre').getBoundingClientRect();
      return { fond: s.backgroundColor, rayon: s.borderBottomLeftRadius, gauche: Math.round(r.left), droite: Math.round(innerWidth - r.right),
        date: getComputedStyle(e.querySelector('.sur-titre')).backgroundColor, haut: Math.round(sur.top) };
    });
    // Ni fond ni coins : l'en-tête est dans les marges de la page ; la date en capsule --surface, 12 sous la zone sûre (47).
    expect(m, schema).toEqual({ fond: 'rgba(0, 0, 0, 0)', rayon: '0px', gauche: 16, droite: 16, date: rgb(t.surface), haut: 47 + 12 + 6 });
    const annonce = entete.locator('[role="status"]');
    await expect(annonce).toHaveAttribute('aria-live', 'polite');
    await expect(annonce).toHaveClass('visuellement-cache');
    await toucher(page, 'Lieu', 'Télétravail');
    await expect(annonce).toHaveText('Enregistré');
    await expect(annonce).toHaveClass('visuellement-cache');
    // Une panne d'écriture : le message, visible sous le grand titre, en --text, dans l'en-tête.
    await page.evaluate(() => {
      const j = window.__carnet.repo.journal;
      const vrai = j.patch;
      window.__panne = true;
      j.patch = (...a) => (window.__panne ? Promise.reject(new Error('panne d\'essai')) : vrai.apply(j, a));
    });
    await toucher(page, 'Lieu', 'Bureau');
    await expect(annonce).toHaveText(ECHEC);
    await expect(annonce).toHaveClass('sous-jour echec');
    const vu = await annonce.evaluate((e) => {
      const [r, b, g] = [e, e.closest('.entete-jour'), e.closest('.entete-jour').querySelector('.grand-titre')].map((x) => x.getBoundingClientRect());
      return { couleur: getComputedStyle(e).color, sousLeTitre: r.top >= g.bottom - 0.5, dansLEntete: r.bottom <= b.bottom + 0.5 };
    });
    expect(vu, schema).toEqual({ couleur: rgb(t.text), sousLeTitre: true, dansLEntete: true });
    await page.evaluate(() => { window.__panne = false; });
    await expect(annonce).toHaveClass('visuellement-cache');
    // Avant 4 h : « Encore jeudi jusqu'à 4 h. », sous le titre.
    await page.clock.setSystemTime(new Date(2026, 9, 16, 1, 30));
    await page.reload();
    await appPrete(page);
    await expect(entete.locator('.sous-jour')).toHaveText('Encore jeudi jusqu\'à 4 h.');
  }
});

// Les écrans au bout du défilement : la dernière ligne de la page passe au-dessus du dégradé du bas (que ses touchers
// n'atteignent pas), et aucun contrôle visible de main n'est recouvert par ce que la v13 pose dessus : les capsules, le
// dégradé, la barre du haut. (Le sélecteur de période de l'Analyse, collé sous la barre, recouvre ce qui défile sous lui,
// comme avant la v13.)
const ECRANS_BAS = ['#/aujourdhui', '#/jour/2026-10-14', '#/analyse', '#/bien-etre', '#/soins', '#/reglages', '#/reglages/journee', '#/reglages/rappel',
  '#/historique', '#/bien-etre/programme', '#/comprendre/rythmes', '#/soignants'];
const auBout = (page) => page.evaluate(() => {
  const nom = (el) => `${el.tagName.toLowerCase()} « ${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)} »`;
  const bas = document.querySelector('.bas-flottant');
  const fondu = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fondu-bas'));
  const degrade = bas.getBoundingClientRect().top - fondu;
  const barre = document.querySelector('main > .barre-haut');
  const sousBarre = barre ? barre.getBoundingClientRect().bottom : 0;
  const main = document.querySelector('main');
  const enFlux = [...main.children].filter((e) => !['fixed', 'sticky'].includes(getComputedStyle(e).position) && e.getBoundingClientRect().height > 0);
  const fin = Math.max(...enFlux.map((e) => e.getBoundingClientRect().bottom));
  const couverts = [...main.querySelectorAll('a[href], button, input, select, textarea, [role="switch"]')].filter((el) => {
    if (el.disabled || el.closest('.barre-haut, .actions-flottantes, .visuellement-cache')) return false;
    if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const q = el.getBoundingClientRect();
    const [x, y] = [q.left + q.width / 2, q.top + q.height / 2];
    if (q.width < 1 || y < sousBarre || y > innerHeight) return false;
    const vise = document.elementFromPoint(x, y);
    return !vise || (!el.contains(vise) && Boolean(vise.closest('.bas-flottant, .capsule-actions, .barre-haut')));
  }).map(nom);
  return { fin: Math.round(fin * 10) / 10, degrade: Math.round(degrade * 10) / 10, couverts, defile: Math.round(scrollY) };
});

test('v13 · les capsules ne recouvrent aucun contrôle : au bout du défilement, la dernière ligne de chaque écran passe au-dessus du dégradé du bas, avec et sans les zones sûres', async ({ page }) => {
  await verserControle(page);
  for (const zones of [false, true]) {
    if (zones) { await simulerZonesSures(page); await page.reload(); await appPrete(page); }
    for (const hash of ECRANS_BAS) {
      const quoi = `${zones ? 'zones sûres' : 'sans zones'} · ${hash}`;
      await aller(page, hash);
      await expect(page.locator('main > .barre-haut')).toHaveCount(1);
      await expect(page.locator('.bas-flottant')).toBeVisible();
      if (hash.startsWith('#/aujourdhui') || hash.startsWith('#/jour')) await expect(page.locator('.liste-evenements')).toBeVisible();
      if (hash === '#/reglages/journee') await expect(page.locator('.ligne-champ-reglage').first()).toBeVisible();
      await stabiliser(page);
      await defiler(page, 100000);
      const m = await auBout(page);
      expect(m.couverts, quoi).toEqual([]);
      expect(m.fin, `${quoi} : la dernière ligne (${m.fin}) au-dessus du dégradé (${m.degrade})`).toBeLessThanOrEqual(m.degrade + 0.5);
    }
  }
});

test('v13 · le bas d\'écran : la capsule des onglets (64, rayon 32) à 14 du bas (22 avec la barre d\'accueil), 12 des bords ; sur Aujourd\'hui seulement, la rangée d\'actions (52) 10 au-dessus ; les trous et le dégradé prennent les touchers', async ({ page }) => {
  await verserControle(page);
  const mesure = () => page.evaluate(() => {
    const r = (e) => e && e.getBoundingClientRect();
    const bas = document.querySelector('.bas-flottant');
    const nav = document.querySelector('.bas-flottant > nav.onglets.capsule-onglets');
    const actions = document.querySelector('.actions-flottantes.capsule-actions');
    const [n, a] = [r(nav), r(actions)];
    const dans = (x, y) => { const e = document.elementFromPoint(x, y); return e ? (e.closest('.bas-flottant, .capsule-actions') ? 'bas' : e.closest('main') ? 'page' : e.tagName) : null; };
    return {
      onglets: [Math.round(n.height), getComputedStyle(nav).borderTopLeftRadius, Math.round(innerHeight - n.bottom), Math.round(n.left), Math.round(innerWidth - n.right)],
      actions: actions ? [...actions.querySelectorAll('a')].map((x) => [x.getAttribute('aria-label'), Math.round(r(x).height)]) : null,
      ecart: actions ? Math.round(n.top - a.bottom) : null,
      // Entre les deux capsules, et juste au-dessus de la plus haute (dans le dégradé) : le bas d'écran prend le toucher.
      trous: [dans(innerWidth / 2, n.top - 5), dans(innerWidth / 2, (a || n).top - 8), dans(innerWidth / 2, innerHeight - 4)],
      bas: Math.round(r(bas).top),
    };
  });
  for (const zones of [false, true]) {
    if (zones) { await simulerZonesSures(page); await page.reload(); await appPrete(page); }
    const marge = zones ? 34 - 12 : 14;
    for (const [hash, actions] of [['#/aujourdhui', [['Moment difficile', 52], ['Émotion du moment', 52], ['Épisode', 52]]], ['#/jour/2026-10-14', [['Moment difficile', 52], ['Épisode', 52]]],
      ['#/analyse', null], ['#/bien-etre', null], ['#/soins', null], ['#/reglages', null], ['#/reglages/journee', null], ['#/historique', null]]) {
      const quoi = `${zones ? 'zones sûres' : 'sans zones'} · ${hash}`;
      await aller(page, hash);
      await expect(page.locator('main > .barre-haut')).toHaveCount(1);
      if (actions) await expect(page.locator('.capsule-actions')).toBeVisible();
      else await expect(page.locator('.capsule-actions, .actions-flottantes')).toHaveCount(0);
      await defiler(page, 300);
      const m = await mesure();
      expect(m.onglets, quoi).toEqual([64, '32px', marge, 12, 12]);
      expect(m.actions, quoi).toEqual(actions);
      if (actions) expect(m.ecart, quoi).toBe(10);
      expect(m.trous, quoi).toEqual(['bas', 'bas', 'bas']);
    }
  }
});

// Le message (toast) se pose 8 au-dessus du haut de la réserve de la page (--reserve-onglets, ou --reserve-actions sur
// Aujourd'hui ; carte « structure », toast.js) : il ne couvre ni une capsule ni le dégradé, avec et sans les zones sûres.
test('v13 · le message du bas se pose 8 au-dessus de la réserve : au-dessus du dégradé et des capsules, sur Aujourd\'hui comme ailleurs, avec et sans les zones sûres', async ({ page }) => {
  await verserControle(page);
  for (const zones of [false, true]) {
    if (zones) { await simulerZonesSures(page); await page.reload(); await appPrete(page); }
    const bas = zones ? 34 - 12 : 14;
    for (const [hash, reserve] of [['#/aujourdhui', bas + 64 + 10 + 52 + 16 + 8], ['#/reglages', bas + 64 + 16 + 8], ['#/historique', bas + 64 + 16 + 8]]) {
      const quoi = `${zones ? 'zones sûres' : 'sans zones'} · ${hash}`;
      await aller(page, hash);
      await expect(page.locator('main > .barre-haut')).toHaveCount(1);
      await page.evaluate(() => window.__carnet.etatApp.maj({ toast: { id: 992, texte: 'Enregistré', action: null, dureeMs: 60000 } }));
      const toast = page.locator('.toast');
      await expect(toast).toBeVisible();
      const m = await toast.evaluate((t) => {
        const r = t.getBoundingClientRect();
        const capsules = [...document.querySelectorAll('.capsule-onglets, .capsule-actions')].map((c) => c.getBoundingClientRect().top);
        return { bas: Math.round(innerHeight - r.bottom), auDessus: capsules.every((h) => r.bottom <= h + 0.5) };
      });
      expect(m, quoi).toEqual({ bas: reserve, auDessus: true });
      await page.evaluate(() => window.__carnet.etatApp.maj({ toast: null }));
      await expect(toast).toHaveCount(0);
    }
  }
});
