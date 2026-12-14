import { readFileSync } from 'node:fs';
import { test, expect } from '../aides/gardes.js';
import { toucher, groupe, viderBase, aller } from '../aides/saisie.js';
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
