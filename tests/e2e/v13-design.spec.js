import { readFileSync } from 'node:fs';
import { test, expect } from '../aides/gardes.js';
import { toucher, groupe, viderBase, aller, appPrete, simulerZonesSures, glisser } from '../aides/saisie.js';
import { stabiliser, verserControle, ecouterMouvements, mouvements } from '../aides/controle.js';
import { canaux, jetons } from '../aides/couleurs.js';
import { vueMoment, bulle, noter, continuer, faisais, activite, loupe, champLoupe, ajouterMot, nomMot, couleurMot, familleMot } from '../aides/emotion.js';
import { motsDeLaCarte } from '../../public/js/domain/carte-roue.js';
import { couleurCase } from '../../public/js/ui/carte-geometrie.js';
import { progresTitre, GRAND_DEBUT, BARRE_FIN } from '../../public/js/ui/composants/grand-titre.js';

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

// Chaque bouton d'un groupe, une fois ses fondus finis : son état, ses icônes, son style. `rail` (v13, tâche 3) : le groupe est
// un segmenté en rail sur une ligne (le rail porte le fond et le contour, le pouce glisse dessous).
const choixDe = (loc) => loc.evaluate(async (g) => {
  await Promise.all(g.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {})));
  const rail = g.classList.contains('rail-segmente') && !g.hasAttribute('data-sans-pouce');
  return [...g.querySelectorAll('button[aria-pressed]')].map((b) => {
    const s = getComputedStyle(b);
    return { nom: b.textContent.trim(), presse: b.getAttribute('aria-pressed'), icones: b.querySelectorAll('svg').length,
      fond: s.backgroundColor, texte: s.color, contour: s.boxShadow, graisse: Number(s.fontWeight), rail };
  });
});
// Le choix fait d'un groupe : l'aplat d'accent au texte --sur-accent, l'anneau, 600 au moins, aucune icône ; les autres : le
// fond --surface et le contour, sans icône non plus. Dans un rail (tâche 3), les autres ne peignent rien : le rail porte le
// fond --surface et le contour (vérifiés par le test du pouce).
function verifierGroupe(choix, t, quoi, { fond = rgb(t.accent), texte = rgb(t['sur-accent']), rail = choix.some((b) => b.rail) } = {}) {
  const fait = choix.filter((b) => b.presse === 'true');
  expect(fait.length, `${quoi} : un choix fait`).toBe(1);
  const [b] = fait;
  expect([b.fond, b.texte, b.contour, b.icones], `${quoi} : ${b.nom}`).toEqual([fond, texte, anneau(t['anneau-choix']), 0]);
  expect(b.graisse, `${quoi} : ${b.nom}, graisse`).toBeGreaterThanOrEqual(600);
  for (const x of choix.filter((y) => y.presse === 'false')) {
    expect([x.fond, x.contour, x.icones, x.graisse], `${quoi} : ${x.nom}, non fait`)
      .toEqual(rail ? ['rgba(0, 0, 0, 0)', 'none', 0, 400] : [rgb(t.surface), contourDe(t), 0, 400]);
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

    // Le même relevé, rouvert depuis Ma journée : la confirmation « Supprimer ce relevé ? » garde le voile de la v12.1, le
    // même en clair et en sombre, et non le --scrim de la palette A (relecture de la tâche 3 : sapin à 34 % en clair, noir à
    // 55 % en sombre).
    await page.locator('.liste-evenements a.releve').first().click();
    await vue.locator('.supprimer-releve').click();
    const boite = page.getByRole('alertdialog', { name: 'Supprimer ce relevé ?', exact: true });
    await expect(boite).toBeVisible();
    expect((await couleurs(page.locator('.moment-plein .voile')))[0], `${schema} · voile de « Supprimer ce relevé ? »`)
      .toBe('rgba(10, 9, 8, 0.38)');
    expect((await peintes(page, '.moment-plein')).filter((c) => paletteA(t).includes(c)), `${schema} · « Supprimer ce relevé ? »`).toEqual([]);
    await boite.getByRole('button', { name: 'Annuler', exact: true }).click();
    await expect(boite).toHaveCount(0);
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

// Corrections d'après la relecture finale (17/12) : la barre d'état. index.html n'a pas de « apple-mobile-web-app-status-bar-style » :
// dans l'app installée, c'est iOS qui la peint, à la couleur de theme-color, et non la page. Au-dessus d'un écran plein qui n'a pas le
// fond de l'app, elle prend le fond de cet écran (parcours.js, useBarreEtat) ; à la sortie, celui de l'app revient. Ici, seule la
// balise se vérifie : WebKit sans iPhone n'a pas de barre d'état (le rendu est dans docs/recette-iphone.md).
const metasBarre = (page) => page.locator('meta[name="theme-color"]').evaluateAll((els) => els.map((m) => m.content));
// La couleur que le thème en cours donne à la barre : celle de la balise dont la requête répond.
const barreEtat = (page) => page.evaluate(() => [...document.querySelectorAll('meta[name="theme-color"]')].find((m) => matchMedia(m.getAttribute('media')).matches).content);
const fondDe = async (loc) => { const c = canaux((await couleurs(loc))[0]); return `#${c.map((n) => n.toString(16).padStart(2, '0')).join('')}`; };

test('v13 · la barre d\'état (theme-color) a le fond de l\'écran : celui des écrans de l\'émotion et de « Réveil la nuit » tant qu\'ils sont ouverts, thème changé en route compris ; celui de l\'app à la sortie, par tous les chemins', async ({ page }) => {
  const APP = [clair.bg, sombre.bg];
  const EMOTION = [clair['moment-fond'], sombre['moment-fond']];
  const NUIT = ['#000000', '#000000'];
  const id = await page.evaluate(async () => (await window.__carnet.repo.humeurs.creer({ date: '2026-10-15', heure: '18:00', emotion: 'roue:serenite:calme', energie: 'energie:basse' })).id);
  const moment = page.locator('.moment-plein');
  const nuit = page.locator('.parcours.ecran-noir');
  const ouvrir = async (hash, ecran, attendu) => {
    await aller(page, '#/aujourdhui');
    await expect(page.locator('.entete-jour')).toBeVisible();
    expect(await metasBarre(page), `avant ${hash}`).toEqual(APP);
    await aller(page, hash);
    await expect(ecran).toBeVisible();
    expect(await metasBarre(page), hash).toEqual(attendu);
  };
  const sorti = async (ecran, quoi) => {
    await expect(ecran, quoi).toHaveCount(0);
    expect(await metasBarre(page), quoi).toEqual(APP);
    expect(await barreEtat(page), quoi).toBe(await fondDe(page.locator('body')));
  };
  for (const [schema, autre] of [['light', 'dark'], ['dark', 'light']]) {
    for (const [hash, ecran, attendu] of [['#/moment', moment, EMOTION], [`#/moment/${id}`, moment, EMOTION], ['#/exercice/reveil-nuit', nuit, NUIT], ['#/crise/reveil-nuit', nuit, NUIT]]) {
      const quoi = `${schema} · ${hash}`;
      await page.emulateMedia({ colorScheme: schema });
      await ouvrir(hash, ecran, attendu);
      expect(await barreEtat(page), quoi).toBe(await fondDe(ecran));
      // Le thème change, l'écran ouvert : la barre le suit avec le fond.
      await page.emulateMedia({ colorScheme: autre });
      expect(await barreEtat(page), `${quoi}, passé en ${autre}`).toBe(await fondDe(ecran));
      // Fermé par son bouton.
      if (ecran === moment) await moment.locator('.verre.gauche').click();
      else await nuit.getByRole('button', { name: 'Fermer', exact: true }).click();
      await sorti(ecran, `${quoi}, fermé`);
      // Le retour du navigateur (le geste du bord de l'écran, dans Safari), puis un lien vers un autre écran.
      await ouvrir(hash, ecran, attendu);
      await page.goBack();
      await sorti(ecran, `${quoi}, retour`);
      await ouvrir(hash, ecran, attendu);
      await aller(page, '#/reglages');
      await sorti(ecran, `${quoi}, vers Réglages`);
    }
  }
  // « Terminer », et le doigt vers la droite sur un relevé rouvert.
  await ouvrir(`#/moment/${id}`, moment, EMOTION);
  await page.clock.runFor(500);
  await moment.getByRole('button', { name: 'Terminer', exact: true }).click();
  await sorti(moment, 'Terminer');
  await ouvrir(`#/moment/${id}`, moment, EMOTION);
  await page.clock.runFor(500);
  await glisser(page, '.mot-rappel', 140, 6);
  await page.clock.runFor(500);
  await sorti(moment, 'le geste de retour');
  // D'un écran plein à l'autre, sans repasser par l'app : chacun a le sien, et l'app le retrouve après le dernier.
  await ouvrir('#/moment', moment, EMOTION);
  await aller(page, '#/crise/reveil-nuit');
  await expect(nuit).toBeVisible();
  expect(await metasBarre(page)).toEqual(NUIT);
  await aller(page, '#/moment');
  await expect(moment).toBeVisible();
  expect(await metasBarre(page)).toEqual(EMOTION);
  // Un exercice qui n'est pas de nuit, un épisode : le fond de l'app, et sa couleur.
  for (const hash of ['#/exercice/soupir', '#/episode/nouveau']) {
    await aller(page, hash);
    await expect(page.locator('.parcours:not(.ecran-noir)')).toBeVisible();
    expect(await metasBarre(page), hash).toEqual(APP);
    expect(await barreEtat(page), hash).toBe(await fondDe(page.locator('.parcours')));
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
      // Le verre : le fond translucide et le flou. Tâche 5 : la barre a son verre à elle, --verre-barre (90 % en clair, 72 % en
      // sombre, au lieu du verre fin de 70 et 66 %) : sur le verre fin, « ‹ Retour » (--accent-texte) n'avait que 3,19:1 en clair
      // au-dessus du sapin #0e3b2e, et 3,93:1 en sombre au-dessus du blanc (docs/decisions.md, tâche 5).
      expect(alpha(range.fond), `${quoi} : ${range.fond}`).toBeCloseTo(alpha(t['verre-barre']), 2);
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

// Correction de la tâche 5 (relecture) : une page courte ne laisse plus les deux titres à mi-fondu au bout. Relevé avant la
// correction (les fondus suivaient le défilement seul, de 14 à 44 et de 30 à 48 px), en 390 × 844 : « Tout effacer » à 47 px
// (33 px de défilement possible, grand titre à 0,633, 2,08:1 en clair, 3,07:1 en sombre), Soins à 26, Bien-être à 44,
// Export PSY à 36, Après coup à 50 ; en 375 × 667, Sauvegarde à 36, Me calmer vite à 20 (la v12.1.2 n'avait pas ce fondu).
// Ces écrans, à chaque taille du texte de 17 à 53 px : au bout de la page, le grand titre est effacé et la barre pleine, ou,
// sous 14 px de défilement possible (GRAND_DEBUT), le grand titre reste entier. Seconde relecture : resserrés aussi sous 14 px,
// les seuils effaçaient le grand titre en 1 à 7 px de poussée, et en très grand texte, où le titre compact d'un écran poussé
// se tait, l'écran restait sans titre (390 × 844 : Après coup à 49 px, 2 px de défilement possible ; Sauvegarde à 42 px, 7 ;
// 375 × 667 : Après coup à 40 px, 5). Et la taille du texte changée sans défilement (de la taille d'avant, au bout de la
// page) : l'état suit alors progresTitre(défilement, défilement possible) (le h1 observé, grand-titre.js), au lieu de garder
// celui d'avant.
// Troisième relecture : au-delà de 14 px de défilement possible, le défaut restait. Le titre compact muet (le très grand texte
// sur un écran poussé : son texte caché, moins de 3 em de place), le grand titre s'effaçait quand même : Après coup, la liste,
// à 50 px au bout de la page (16 px de défilement possible, 390 × 844), l'Historique à 53 px défilé de 60 px (152 px du grand
// titre encore sous la barre), Réglages › Listes à 53 px (49 px) restaient sans aucun titre. Ce test l'acceptait : il lisait
// l'opacité du titre compact, pas si son texte s'affichait. Désormais, le titre compact muet, le grand titre reste entier et
// passe sous la barre (progresTitre, son troisième argument). À chaque taille : l'état suit progresTitre(défilement,
// défilement possible, titre compact muet) ; à 60 px (au bout d'une page plus courte), un titre se voit toujours : le h1 à
// opacité 1 et en partie sous la barre, ou le titre compact affiché et plein. L'Historique et Réglages › Listes, deux écrans
// poussés longs, s'y ajoutent ; au bout d'une page longue, seul l'état est vérifié (le h1 est alors loin au-dessus).
test('v13 · au bout d\'une page courte, le grand titre est rangé et la barre pleine (jamais à mi-fondu), ou entier sous 14 px de défilement possible ou quand le titre compact se tait ; à 60 px, un titre se voit toujours ; de 17 à 53 px, à 390 × 844 et à 375 × 667 ; la taille du texte changée sans défilement, l\'état suit', async ({ page }) => {
  test.setTimeout(420000);
  await verserControle(page);
  const ecrans = [['Tout effacer', '#/reglages/effacer', '.effacer .btn'], ['Soins', '#/soins', '.carte-prochain'],
    ['Bien-être', '#/bien-etre', '.bien-etre .entrees .ligne-carte'], ['Export PSY', '#/export-psy', 'pre.apercu-export'],
    ['Après coup, la liste', '#/apres-coup', 'main.apres-coup-liste .ligne-apres-coup'], ['Sauvegarde', '#/reglages/sauvegarde', '.import .btn'],
    ['Me calmer vite', '#/bien-etre/calmer', '.entree-bien-etre .ligne-element'], ['Historique', '#/historique', '.historique .semaine'],
    ['Réglages › Listes', '#/reglages/listes', '.listes .groupe']];
  let courtes = 0;
  let tresCourtes = 0;
  const muets = new Set();
  for (const [largeur, hauteur] of [[390, 844], [375, 667]]) {
    await page.setViewportSize({ width: largeur, height: hauteur });
    for (const [nom, hash, attendu] of ecrans) {
      const quoi = `${largeur} × ${hauteur} · ${nom}`;
      await aller(page, hash);
      await expect(page.locator(attendu).first(), quoi).toBeVisible();
      await stabiliser(page);
      const mesures = await page.evaluate(async () => {
        const image = () => new Promise((ok) => requestAnimationFrame(ok));
        const racine = document.documentElement;
        const max = () => Math.max(0, racine.scrollHeight - Math.max(innerHeight, racine.clientHeight));
        // La mise en page posée : la hauteur et le défilement inchangés deux images de suite (une seconde au plus), puis deux images.
        const pose = async () => {
          let avant = '';
          for (let i = 0; i < 60; i += 1) {
            await image();
            const cle = `${racine.scrollHeight}|${scrollY}`;
            if (cle === avant) break;
            avant = cle;
          }
          await image();
          await image();
        };
        const defiler = async (y) => {
          const avant = scrollY;
          const evenement = new Promise((ok) => { addEventListener('scroll', ok, { once: true }); setTimeout(ok, 1000); });
          scrollTo(0, y);
          if (scrollY !== avant) await evenement;
          await pose();
        };
        const transparente = (el) => {
          const m = /\/\s*([\d.]+)\)$|rgba\([^)]*,\s*([\d.]+)\)$/.exec(getComputedStyle(el).backgroundColor);
          return Boolean(m) && Number(m[1] || m[2]) === 0;
        };
        const lire = (taille) => {
          const app = document.querySelector('.app');
          const h1 = document.querySelector('main h1');
          const barre = document.querySelector('main > .barre-haut');
          const compact = barre.querySelector('.titre-compact');
          const texte = compact.firstElementChild;
          // Le titre compact se tait : son texte caché, ou moins de 3 em de place (composants.css).
          const muet = getComputedStyle(texte).display === 'none'
            || compact.getBoundingClientRect().width <= 3 * parseFloat(getComputedStyle(compact).fontSize);
          return {
            taille, defile: scrollY, max: max(), grand: Number(app.style.getPropertyValue('--p-grand-titre')), barre: Number(app.style.getPropertyValue('--p-titre')),
            h1: Number(getComputedStyle(h1).opacity), compact: Number(getComputedStyle(compact).opacity), replie: app.hasAttribute('data-titre-replie'), muet,
            // Ce qui se voit du h1 sous ce que la barre couvre (en px ; négatif : tout entier caché dessous ou plus haut). La barre
            // couvre tout son haut dès qu'elle a un fond (le fond de la page sur un écran poussé, son verre une fois rangée) ;
            // transparente (un onglet, le titre pas encore rangé), elle ne cache rien.
            h1Dessous: Math.round(h1.getBoundingClientRect().bottom - (transparente(barre) ? 0 : barre.getBoundingClientRect().bottom)),
          };
        };
        const sortie = [];
        for (let t = 17; t <= 53; t += 1) {
          racine.style.fontSize = t === 17 ? '' : `${t}px`;
          await pose();
          sortie.push({ quand: 'texte changé', ...lire(t) });
          await defiler(60);
          sortie.push({ quand: 'à 60 px', ...lire(t) });
          if (max() > 60) {
            await defiler(100000);
            sortie.push({ quand: 'au bout', ...lire(t) });
          }
        }
        racine.style.fontSize = '';
        scrollTo(0, 0);
        return sortie;
      });
      for (const m of mesures) {
        const ici = `${quoi} · ${m.taille} px · ${m.quand} (défilement ${m.defile} sur ${m.max}${m.muet ? ', titre compact muet' : ''})`;
        expect({ grand: m.grand, barre: m.barre }, ici).toEqual(progresTitre(m.defile, m.max, m.muet));
        if (m.muet) muets.add(`${quoi} · ${m.taille} px`);
        if (m.quand === 'texte changé') continue;
        // À 60 px comme au bout, les fondus ont fini : le grand titre effacé, le titre compact et la barre pleins ; le titre compact
        // muet, le grand titre entier sous la barre pleine ; sous 14 px de défilement possible (rien à défiler compris), le grand
        // titre entier, ni la barre ni le titre compact.
        const fin = m.max < GRAND_DEBUT ? { h1: 1, compact: 0, replie: false } : { h1: m.muet ? 1 : 0, compact: 1, replie: true };
        expect({ h1: m.h1, compact: m.compact, replie: m.replie }, ici).toEqual(fin);
        if (m.quand !== 'à 60 px') continue;
        if (m.max >= GRAND_DEBUT && m.max < BARRE_FIN) courtes += 1;
        if (m.max > 0 && m.max < GRAND_DEBUT) tresCourtes += 1;
        // Un titre se voit toujours : le h1 entier, et en partie sous la barre, ou le titre compact affiché et plein.
        expect((m.h1 === 1 && m.h1Dessous > 0) || (!m.muet && m.compact === 1), `${ici} : un titre se voit (h1 à ${m.h1}, ${m.h1Dessous} px sous la barre ; titre compact à ${m.compact})`).toBe(true);
      }
    }
  }
  // Les pages courtes relevées plus haut sont bien vues (14 tailles au moins, sur les 9 écrans et les deux tailles d'écran ; 25
  // à la mesure), et les très courtes (moins de 14 px de défilement possible) de la seconde relecture aussi (3 au moins, les
  // trois cas relevés ; 6 à la mesure). Le titre compact muet aussi : les trois cas de la troisième relecture, et 100 tailles au
  // moins (217 à la mesure : les 7 écrans poussés, dès 40 px en 390 × 844 et dès 37 px en 375 × 667 ; jamais sur un onglet).
  expect(courtes, 'des pages courtes vues').toBeGreaterThanOrEqual(14);
  expect(tresCourtes, 'des pages très courtes vues').toBeGreaterThanOrEqual(3);
  expect(muets.size, 'des titres compacts muets vus').toBeGreaterThanOrEqual(100);
  for (const cas of ['390 × 844 · Après coup, la liste · 50 px', '390 × 844 · Historique · 53 px', '390 × 844 · Réglages › Listes · 53 px']) {
    expect(muets.has(cas), `le titre compact muet : ${cas}`).toBe(true);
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

// Corrections d'après la relecture finale (17/12) : dès 35 px de texte, « ‹ Retour » fait grandir la barre du haut au-delà de 44
// px (98 de bas à 40 px, 107 à 47, 114 à 53, zones sûres comprises), et ce qui se cale sous elle la suit : le sélecteur collé de
// Comprendre, dont le haut des boutons passait dessous sans répondre au toucher, et un contrôle qui reçoit le focus.
test('v13 · en très grand texte, ce qui se cale sous la barre du haut la suit (17, 40, 47 et 53 px, à 390 et à 375) : le sélecteur de Comprendre, entier et touché, taille changée en route ; un contrôle au focus ; avec le bandeau aussi', async ({ page }) => {
  test.setTimeout(90000);
  await simulerZonesSures(page);
  const { rdv } = await verserControle(page);
  const taille = (px) => page.evaluate(async (x) => {
    document.documentElement.style.fontSize = x ? `${x}px` : '';
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  }, px);
  // Le sélecteur collé, et le bord haut de ses boutons, touché à un pixel du bord.
  const colle = () => page.evaluate(() => {
    const barre = document.querySelector('main > .barre-haut').getBoundingClientRect();
    const s = document.querySelector('.selecteur-periode').getBoundingClientRect();
    const fautes = [...document.querySelectorAll('.selecteur-periode button')].filter((b) => {
      const r = b.getBoundingClientRect();
      const vise = document.elementFromPoint(r.left + r.width / 2, Math.ceil(r.top) + 1);
      return !vise || !b.contains(vise);
    }).map((b) => b.textContent);
    return { barre: Math.round(barre.height * 10) / 10, bas: barre.bottom, ecart: s.top - barre.bottom, fautes };
  });
  for (const largeur of [390, 375]) {
    await page.setViewportSize({ width: largeur, height: 844 });
    for (const bandeau of [false, true]) {
      await page.evaluate((b) => window.__carnet.etatApp.maj({ majDisponible: b }), bandeau);
      for (const route of ['explosions', 'energie', 'rythmes']) {
        await aller(page, `#/comprendre/${route}`);
        await expect(page.locator('.selecteur-periode')).toBeVisible();
        // Assez de page sous lui pour qu'il se colle à toutes les tailles, quelles que soient les données.
        await page.evaluate(() => {
          const suite = document.createElement('div');
          suite.style.cssText = 'flex: none; height: 2500px;';
          document.querySelector('main').append(suite);
        });
        await defiler(page, 1200);
        // La taille change l'écran ouvert, défilé, sans rechargement (le Centre de contrôle) : en montant, puis en revenant.
        for (const px of [17, 40, 47, 53, 40, null]) {
          await taille(px);
          await defiler(page, px % 2 ? 1200 : 1300);
          const m = await colle();
          const quoi = `${largeur} · ${route} · ${px || 'par défaut'}${bandeau ? ' · bandeau' : ''}`;
          expect(Math.abs(m.ecart), `${quoi} : le sélecteur, juste sous la barre (${JSON.stringify(m)})`).toBeLessThanOrEqual(0.5);
          expect(m.fautes, `${quoi} : le haut des boutons se touche`).toEqual([]);
          // Au texte par défaut, rien ne bouge : 44 sous la zone sûre (que le bandeau prend).
          if (!px || px === 17) expect(m.barre, quoi).toBe(bandeau ? 44 : 91);
          else expect(m.barre, quoi).toBeGreaterThan((bandeau ? 0 : 47) + 50);
        }
      }
    }
    await page.evaluate(() => window.__carnet.etatApp.maj({ majDisponible: false }));
    // Un contrôle plus haut dans la page qui reçoit le focus vient sous la barre, entier, jamais dessous.
    await aller(page, `#/rdv/${rdv}`);
    await expect(page.locator('main > .barre-haut .retour')).toBeVisible();
    for (const px of [17, 40, 47, 53]) {
      await taille(px);
      await defiler(page, 100000);
      const m = await page.evaluate(async () => {
        const lus = [];
        for (const el of [...document.querySelectorAll('main button, main input, main textarea, main select')].reverse()) {
          if (el.closest('.barre-haut') || el.disabled || !el.checkVisibility()) continue;
          el.focus();
          // WebKit fait venir le contrôle à l'image suivante.
          await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
          const bas = document.querySelector('main > .barre-haut').getBoundingClientRect().bottom;
          lus.push({ nom: (el.getAttribute('aria-label') || el.textContent || el.id).trim().slice(0, 30), sous: bas - el.getBoundingClientRect().top });
        }
        return lus;
      });
      expect(m.length, 'des contrôles au focus').toBeGreaterThan(10);
      // À 2 px près : dans un champ de texte, WebKit cale le curseur de saisie, pas la boîte (1,25 au pire ; le défaut, 7 à 23).
      expect(m.filter((x) => x.sous > 2), `${largeur} · ${px} px : au focus, rien sous la barre`).toEqual([]);
    }
    await taille(null);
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

// Relecture finale : Soins › Traitement a un pied collant, opaque, posé sur la réserve du bas, donc 16 au-dessus de la capsule des
// onglets. Rien ne le prolongeait : ce qui défile réapparaissait, coupé, entre le pied et la capsule, puis sous la capsule
// (« + Changement » dès l'ouverture à 375). Deux captures du bas de l'écran, sous le pied, avec le contenu de la page puis sans
// lui (invisible, à la même place) : le même dessin, au pixel près, à chaque hauteur de défilement. La capture glisse une feuille
// de style dans la page (WebKit), que la CSP refuse : ce test passe outre, il ne lit que le rendu.
test.describe('sous le pied collant', () => {
  test.use({ bypassCSP: true });
  test('v13 · Soins › Traitement : rien du contenu ne se voit entre le pied collant et la capsule des onglets, ni sous elle ; à 390 et 375, en clair et en sombre, du texte par défaut à 33 px', async ({ page }) => {
    test.setTimeout(90000);
    await verserControle(page);
    await page.evaluate(async () => {
      for (let i = 10; i < 20; i += 1) await window.__carnet.repo.traitements.creer({ date: `2026-08-${i}`, changement: `Comprimé B : essai ${i}`, effetsSecondaires: [], effetRessenti: 'effetRessenti:mieux' });
    });
    await aller(page, '#/soins');
    await groupe(page, 'Soins').getByRole('button', { name: 'Traitement' }).click();
    const pied = page.locator('.pied-collant');
    await expect(pied).toBeVisible();
    const cacher = (oui) => page.evaluate((o) => { for (const e of document.querySelectorAll('.soins > *:not(.pied-collant, .barre-haut)')) e.style.visibility = o ? 'hidden' : ''; }, oui);
    let passes = 0;
    for (const [largeur, hauteur] of [[390, 844], [375, 667]]) {
      await page.setViewportSize({ width: largeur, height: hauteur });
      for (const [schema] of THEMES) {
        await page.emulateMedia({ colorScheme: schema });
        for (const taille of [17, 33]) {
          await page.evaluate((t) => { document.documentElement.style.fontSize = t === 17 ? '' : `${t}px`; }, taille);
          for (const y of [0, 130, 260, 100000]) {
            await defiler(page, y);
            await stabiliser(page);
            const quoi = `${largeur} · ${schema} · ${taille} px · défilé de ${y}`;
            const m = await page.evaluate(() => {
              const [p, n] = [document.querySelector('.pied-collant').getBoundingClientRect(), document.querySelector('.bas-flottant .onglets').getBoundingClientRect()];
              const dessous = [...document.querySelectorAll('.soins a, .soins button, .soins li, .soins p:not(.pied-collant)')].filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > p.bottom + 1 && r.top < innerHeight; });
              return { bas: p.bottom, capsule: n.top, dessous: dessous.length };
            });
            expect(m.capsule - m.bas, `${quoi} : le pied est au-dessus de la capsule`).toBeGreaterThanOrEqual(15.5);
            if (m.dessous) passes += 1;
            const haut = Math.ceil(m.bas);
            const photo = { clip: { x: 0, y: haut, width: largeur, height: hauteur - haut }, scale: 'css', caret: 'initial' };
            const avec = await page.screenshot(photo);
            await cacher(true);
            const sans = await page.screenshot(photo);
            await cacher(false);
            const differents = await page.evaluate(async (b64) => {
              const lire = async (b) => {
                const image = await createImageBitmap(new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], { type: 'image/png' }));
                const toile = document.createElement('canvas');
                [toile.width, toile.height] = [image.width, image.height];
                const k = toile.getContext('2d');
                k.drawImage(image, 0, 0);
                return k.getImageData(0, 0, image.width, image.height).data;
              };
              const [a, s] = [await lire(b64[0]), await lire(b64[1])];
              let n = 0;
              for (let i = 0; i < a.length; i += 4) if (Math.max(...[0, 1, 2].map((k) => Math.abs(a[i + k] - s[i + k]))) > 1) n += 1;
              return n;
            }, [avec.toString('base64'), sans.toString('base64')]);
            expect(differents, `${quoi} : pixels du contenu vus sous le pied`).toBe(0);
          }
        }
        await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
      }
    }
    // Le contrôle voit bien quelque chose : presque partout, du contenu passe sous le pied (au bout de la page, rien n'y reste).
    expect(passes, 'des mesures avec du contenu derrière le pied').toBeGreaterThanOrEqual(20);
    // Le pied n'ajoute rien à la page : au bout du défilement, il reste à sa place, la page s'arrête à sa réserve.
    expect(await page.evaluate(() => Math.round(document.documentElement.scrollHeight - document.querySelector('.soins').getBoundingClientRect().bottom - scrollY))).toBe(0);
  });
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

// Corrections d'après la relecture finale (17/12) : hors d'Aujourd'hui, un contrôle atteint au clavier restait caché sous la capsule
// des onglets (« Mon plan » et « Moment difficile » dans Réglages, « Déclencheur » dans Mes listes). La page lui garde la réserve
// des capsules (scroll-padding-bottom), comme Aujourd'hui. Dans WebKit, Option + Tab passe par tout ce qui se touche.
test('v13 · au clavier, aucun contrôle ne reste sous les capsules du bas ni sous la barre du haut : Réglages, Mes listes, une liste, en descendant puis en remontant ; au texte par défaut et à 47 px ; un champ où l\'on écrit, la fenêtre raccourcie, reste au-dessus', async ({ page }) => {
  test.setTimeout(120000);
  await simulerZonesSures(page);
  await verserControle(page);
  const marge = () => page.evaluate(() => getComputedStyle(document.documentElement).scrollPaddingBottom);
  // 22 du bas, 64 de capsule, 16 de dégradé ; sur Aujourd'hui, la rangée d'actions en plus (10 + 52), qui l'emporte.
  await aller(page, '#/aujourdhui');
  await expect(page.locator('.capsule-actions')).toBeVisible();
  expect(await marge(), 'Aujourd\'hui').toBe('164px');
  const arret = () => page.evaluate(async () => {
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    const a = document.activeElement;
    if (!a || !a.closest('main') || a.closest('.barre-haut')) return null;
    const r = a.getBoundingClientRect();
    const [haut, bas] = [document.querySelector('main > .barre-haut').getBoundingClientRect().bottom, document.querySelector('.bas-flottant .onglets').getBoundingClientRect().top];
    return { nom: (a.getAttribute('aria-label') || a.textContent || a.placeholder || '').trim().slice(0, 30), haut: r.top - haut, bas: bas - r.bottom };
  });
  const ECRANS = [['#/reglages', 10], ['#/reglages/listes', 10], ['#/reglages/listes/declencheur', 15]];
  for (const [px, ecrans] of [[17, ECRANS], [47, ECRANS.slice(0, 2)]]) {
    for (const [hash, mini] of ecrans) {
      const quoi = `${hash} · ${px} px`;
      await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
      await aller(page, hash);
      await expect(page.locator('main h1')).toBeVisible();
      await expect.poll(() => page.locator('main').locator('a[href], button').count(), quoi).toBeGreaterThan(mini);
      if (px !== 17) await page.evaluate((x) => { document.documentElement.style.fontSize = `${x}px`; }, px);
      expect(await marge(), quoi).toBe('102px');
      const total = await page.locator('main').locator('a[href], button, input, textarea, select').count();
      for (const touche of ['Alt+Tab', 'Alt+Shift+Tab']) {
        const vus = [];
        for (let i = 0; i < total + 8; i++) {
          await page.keyboard.press(touche);
          const a = await arret();
          if (a) vus.push(a);
        }
        expect(vus.length, `${quoi} : des contrôles atteints`).toBeGreaterThan(mini);
        expect(vus.filter((a) => a.haut < -0.5 || a.bas < -0.5), `${quoi} · ${touche}`).toEqual([]);
      }
    }
  }
  // Un champ du bas de la page, la fenêtre raccourcie comme par le clavier : la ligne qu'on écrit reste au-dessus de la capsule.
  await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
  await aller(page, '#/rdv/nouveau');
  const champ = page.locator('#rdv-compte-rendu');
  await champ.click();
  await page.setViewportSize({ width: 390, height: 508 });
  await page.keyboard.type('un\n\n\nquatre');
  const saisi = await arret();
  expect(saisi.bas, `la dernière ligne écrite (${JSON.stringify(saisi)})`).toBeGreaterThanOrEqual(-9);
  expect(saisi.haut, 'le champ, sous la barre').toBeGreaterThanOrEqual(0);
  // Dans un parcours, aucune capsule : rien n'est réservé.
  await page.setViewportSize({ width: 390, height: 844 });
  await aller(page, '#/episode/nouveau');
  await expect(page.locator('.bas-flottant')).toHaveCount(0);
  expect(await marge(), 'un parcours').toBe('auto');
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

// ---------- Tâche 3 (spec §3.5) : le ressort, le pouce glissant, la feuille tirée au doigt, le retour à l'appui ----------

// La translation verticale calculée d'un élément (0 sans transformation).
const translationY = (loc) => loc.evaluate((e) => { const m = new DOMMatrixReadOnly(getComputedStyle(e).transform); return m.m42; });
// Les animations en cours d'un élément (et de ses enfants), leur fin attendue.
// Jusqu'au calme : un ressort relancé en route (la feuille dont le contenu arrive pendant qu'elle s'ouvre) remplace le précédent.
const finirAnimations = (loc) => loc.evaluate(async (e) => {
  for (let tour = 0; tour < 20; tour++) {
    const enCours = e.getAnimations({ subtree: true });
    if (!enCours.length) return;
    await Promise.all(enCours.map((a) => a.finished.catch(() => {})));
    await new Promise((ok) => requestAnimationFrame(ok));
  }
});
// Un doigt (pointerType touch, comme sur l'iPhone) posé sur la poignée de la feuille, puis déplacé de dy, en suivant `pas` :
// [[dy, attente en ms avant ce déplacement], …], puis levé après `tenir` ms. Les attentes sont réelles (l'heure d'un événement,
// e.timeStamp, n'est pas celle de l'horloge du test) ; setPointerCapture lève sur un pointeur simulé, la feuille le garde.
async function tirer(page, pas, { tenir = 0, lever = true } = {}) {
  const poignee = page.locator('.feuille .poignee');
  const [x, y] = await poignee.evaluate((p) => {
    const r = p.getBoundingClientRect();
    const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
    p.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: cx, clientY: cy, bubbles: true }));
    return [cx, cy];
  });
  // Un geste vif d'un seul tenant, dans la page (les allers-retours du test le ralentiraient) ; un geste lent, pas à pas.
  if (pas.every(([, ms]) => ms <= 20)) {
    await poignee.evaluate(async (p, [cx, cy, etapes, finir]) => {
      // L'heure d'un événement (celle de e.timeStamp), que l'horloge du test ne fige pas.
      const maintenant = () => new Event('heure').timeStamp;
      const attendre = async (ms) => { const fin = maintenant() + ms; while (maintenant() < fin) await new Promise((ok) => queueMicrotask(ok)); };
      let dy = 0;
      for (const [d, ms] of etapes) {
        await attendre(ms);
        dy = d;
        p.dispatchEvent(new PointerEvent('pointermove', { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: cy + dy, bubbles: true }));
      }
      if (finir) p.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: cy + dy, bubbles: true }));
    }, [x, y, pas, lever && !tenir]);
    if (!lever || !tenir) return;
  } else {
    for (const [dy, ms] of pas) {
      await page.waitForTimeout(ms);
      await poignee.evaluate((p, [cx, cy]) => p.dispatchEvent(new PointerEvent('pointermove', { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: cy, bubbles: true })), [x, y + dy]);
    }
    if (!lever) return;
  }
  await page.waitForTimeout(tenir);
  const dernier = pas.length ? pas[pas.length - 1][0] : 0;
  await poignee.evaluate((p, [cx, cy]) => p.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: cy, bubbles: true })), [x, y + dernier]);
}

// La feuille « Mon plan », ouverte depuis un épisode, avec un plan assez long pour qu'elle ait de la hauteur.
async function ouvrirPlan(page) {
  await page.evaluate(() => window.__carnet.repo.meta.ecrire('monPlan', {
    premiersSignes: 'les épaules qui montent', quandCaMonte: 'je sors marcher', siSurcharge: 'je coupe le son', pourRecuperer: 'un thé, la fenêtre',
  }));
  const id = await page.evaluate(async () => (await window.__carnet.repo.episodes.creer({ date: '2026-10-15', heure: '18:42', emotion: 'emotion:colere', intensite: 7 })).id);
  await aller(page, `#/episode/${id}`);
  const fiche = page.getByRole('dialog', { name: 'Épisode' });
  await expect(fiche.getByRole('heading', { name: 'Récapitulatif' })).toBeVisible();
  const bouton = fiche.locator('.ligne-plan').getByRole('button', { name: 'Mon plan' });
  await bouton.click();
  const feuille = page.getByRole('dialog', { name: 'Mon plan' });
  await expect(feuille).toContainText('je sors marcher');
  await finirAnimations(feuille);
  return { feuille, bouton };
}

test('v13 · la feuille s\'ouvre au ressort et se tire au doigt : 1:1 vers le bas, tirée lentement puis tenue elle reste, d\'un coup sec elle se ferme et le focus revient ; vers le haut, l\'élastique puis le retour', async ({ page }) => {
  const { feuille, bouton } = await ouvrirPlan(page);
  await expect(feuille.locator('.poignee')).toHaveCount(1);
  expect(await translationY(feuille)).toBe(0);
  const hauteur = await feuille.evaluate((f) => f.offsetHeight);
  expect(hauteur, 'une feuille assez haute pour le geste lent').toBeGreaterThan(200);

  // Tirée lentement de 90 px (10 px toutes les 40 ms), le doigt suit 1:1 (la prise respectée), puis tenue 300 ms et levée :
  // la vitesse au lâcher est nulle, 90 px n'est pas la moitié de la feuille, elle revient en place et reste ouverte.
  await tirer(page, Array.from({ length: 9 }, (_, i) => [(i + 1) * 10, 40]), { lever: false });
  expect(await translationY(feuille)).toBe(90);
  const voile = page.locator('.voile-feuille .voile-fond');
  expect(Number(await voile.evaluate((v) => getComputedStyle(v).opacity))).toBeCloseTo(1 - 90 / (hauteur + 16), 1);
  await page.waitForTimeout(300);
  await page.locator('.feuille .poignee').evaluate((p) => {
    const r = p.getBoundingClientRect();
    p.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true }));
  });
  await finirAnimations(feuille);
  expect(await translationY(feuille)).toBe(0);
  await expect(feuille).toBeVisible();

  // Vers le haut : l'élastique (moins loin que le doigt, jamais au-delà), puis le retour à 0 au lâcher.
  await tirer(page, Array.from({ length: 6 }, (_, i) => [-(i + 1) * 20, 30]), { lever: false });
  const haut = await translationY(feuille);
  expect(haut).toBeLessThan(-20);
  expect(haut).toBeGreaterThan(-120 * 0.6);
  // Montée, elle ne laisse aucun trou sous elle : son fond se prolonge jusqu'en bas de l'écran (des ombres pleines de sa
  // couleur, sans flou, posées l'une sous l'autre sans jour entre elles, jusqu'à 540 px, plus que l'élastique ne monte).
  const prolongement = await feuille.evaluate((f) => {
    const s = getComputedStyle(f);
    const ombres = s.boxShadow.split(/,\s*(?![^(]*\))/).map((o) => {
      const couleur = o.match(/rgba?\([^)]*\)/)?.[0];
      const [x, y, flou, etendue] = o.replace(/rgba?\([^)]*\)/, '').trim().split(/\s+/).map(parseFloat);
      return { couleur, x, y, flou, etendue: etendue || 0 };
    });
    return { fond: s.backgroundColor, ombres, hauteur: f.offsetHeight };
  });
  const decalages = prolongement.ombres.map((o) => o.y).sort((a, b) => a - b);
  for (const o of prolongement.ombres) expect([o.couleur, o.x, o.flou, o.etendue]).toEqual([prolongement.fond, 0, 0, 0]);
  expect(decalages[decalages.length - 1]).toBeGreaterThanOrEqual(540);
  decalages.forEach((y, i) => expect(y - (decalages[i - 1] ?? 0), `sans jour (feuille de ${prolongement.hauteur} px)`).toBeLessThanOrEqual(prolongement.hauteur));
  await page.waitForTimeout(150);
  await page.locator('.feuille .poignee').evaluate((p) => {
    const r = p.getBoundingClientRect();
    p.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 - 120, bubbles: true }));
  });
  await finirAnimations(feuille);
  expect(await translationY(feuille)).toBe(0);
  await expect(feuille).toBeVisible();

  // Un coup sec de 60 px (en une trentaine de ms) : l'élan projeté passe la moitié, elle se ferme ; le focus revient à « Mon plan ».
  await tirer(page, [[20, 10], [40, 10], [60, 10]]);
  await expect(feuille).toHaveCount(0);
  await expect(bouton).toBeFocused();

  // Rattrapée en route : pendant qu'elle s'ouvre, un doigt posé sur la poignée l'arrête là où elle est à l'écran (sans saut), et
  // elle suit le doigt de là, 1:1.
  const prise = await bouton.evaluate(async (b) => {
    b.click();
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    const f = document.querySelector('.feuille');
    const p = f.querySelector('.poignee');
    const y = () => new DOMMatrixReadOnly(getComputedStyle(f).transform).m42;
    const avant = y();
    const r = p.getBoundingClientRect();
    const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
    const evenement = (type, dy) => p.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: cx, clientY: cy + dy, bubbles: true }));
    evenement('pointerdown', 0);
    const [apres, animations] = [y(), f.getAnimations().length];
    evenement('pointermove', 10);
    const suivi = y();
    // Le doigt remonte jusqu'à 20 px du haut de sa course, pour la laisser revenir au lâcher.
    evenement('pointermove', 20 - apres);
    return { avant, apres, animations, suivi, fin: y() };
  });
  expect(prise.avant, 'en route').toBeGreaterThan(30);
  expect(Math.abs(prise.apres - prise.avant), 'arrêtée là où elle est').toBeLessThan(1);
  expect(prise.animations).toBe(0);
  expect(prise.suivi - prise.apres).toBeCloseTo(10, 3);
  expect(prise.fin).toBeCloseTo(20, 3);
  await page.waitForTimeout(150);
  await page.locator('.feuille .poignee').evaluate((p) => {
    const r = p.getBoundingClientRect();
    p.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true }));
  });
  await finirAnimations(feuille);
  expect(await translationY(feuille)).toBe(0);
  await expect(feuille).toBeVisible();

  // Un doigt qui ne tire pas (posé pendant l'ouverture, puis parti de côté et levé) : elle reprend sa course et reste ouverte,
  // même rattrapée tout en bas.
  await page.keyboard.press('Escape');
  await expect(feuille).toHaveCount(0);
  const basse = await bouton.evaluate(async (b) => {
    b.click();
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    const f = document.querySelector('.feuille');
    // Rattrapée à 20 ms de son départ, tout en bas : le moment ne dépend pas de la charge de la machine (mesuré : sans cela,
    // deux images d'attente l'avaient déjà laissée monter aux deux tiers sous une batterie de tests).
    for (const a of f.closest('.voile-feuille').getAnimations({ subtree: true })) a.currentTime = 20;
    const r = f.getBoundingClientRect();
    const [cx, cy] = [r.left + r.width / 2, r.top + Math.min(r.height / 2, 40)];
    const y = new DOMMatrixReadOnly(getComputedStyle(f).transform).m42;
    f.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: cx, clientY: cy, bubbles: true }));
    f.dispatchEvent(new PointerEvent('pointermove', { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: cx + 80, clientY: cy + 4, bubbles: true }));
    f.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: cx + 150, clientY: cy + 4, bubbles: true }));
    return { y, hauteur: f.offsetHeight };
  });
  expect(basse.y, 'rattrapée au-delà de la moitié').toBeGreaterThan(basse.hauteur / 2);
  await finirAnimations(feuille);
  expect(await translationY(feuille)).toBe(0);
  await expect(feuille).toBeVisible();
});

// Corrections d'après la relecture finale (17/12) : tirée vers le haut puis lâchée, la feuille revient en 300 ms ; reprise avant, elle
// sautait au premier mouvement (de -78 à -38 px pour 1 px de doigt), l'élastique freinant une seconde fois la position affichée.
test('v13 · la feuille rattrapée pendant le retour de l\'élastique ne saute pas : elle suit le doigt d\'où elle est, vers le haut comme vers le bas', async ({ page }) => {
  const { feuille } = await ouvrirPlan(page);
  for (const tirage of [120, 200]) {
    for (const sens of [1, -1]) {
      const m = await feuille.evaluate(async (f, [monte, s]) => {
        const p = f.querySelector('.poignee');
        const y = () => new DOMMatrixReadOnly(getComputedStyle(f).transform).m42;
        const r = p.getBoundingClientRect();
        const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
        const evenement = (type, dy) => p.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: cx, clientY: cy + dy, bubbles: true }));
        evenement('pointerdown', 0);
        for (let d = 20; d <= monte; d += 20) evenement('pointermove', -d);
        const haut = y();
        // Tenue, puis lâchée : elle revient sans élan. Reprise à 40 ms de son retour, quelle que soit la charge de la machine.
        await new Promise((ok) => setTimeout(ok, 120));
        evenement('pointerup', -monte);
        for (const a of f.closest('.voile-feuille').getAnimations({ subtree: true })) a.currentTime = 40;
        const avant = y();
        evenement('pointerdown', 300);
        const pris = y();
        const suivi = [1, 2, 6, 20].map((d) => { evenement('pointermove', 300 + s * d); return y() - pris; });
        // Plus bas que sa place, elle suit de nouveau le doigt 1:1.
        evenement('pointermove', 900);
        const bas = y();
        evenement('pointermove', 930);
        const suite = y() - bas;
        evenement('pointermove', 300);
        const revenue = y();
        await new Promise((ok) => setTimeout(ok, 120));
        evenement('pointerup', 300);
        return { haut, avant, pris, suivi, bas, suite, revenue };
      }, [tirage, sens]);
      const quoi = `${tirage} px, ${sens > 0 ? 'vers le bas' : 'vers le haut'} : ${JSON.stringify(m)}`;
      expect(m.avant, `en route ; ${quoi}`).toBeLessThan(-20);
      expect(m.avant, `en route ; ${quoi}`).toBeGreaterThan(m.haut);
      expect(Math.abs(m.pris - m.avant), `arrêtée là où elle est ; ${quoi}`).toBeLessThan(1);
      // Freinée par l'élastique : du côté du doigt, jamais plus loin que lui, moins de 1 px pour 1 px.
      m.suivi.forEach((d, i) => {
        const doigt = [1, 2, 6, 20][i];
        expect(d * sens, `${doigt} px de doigt ; ${quoi}`).toBeGreaterThan(0);
        expect(d * sens, `${doigt} px de doigt ; ${quoi}`).toBeLessThan(doigt);
      });
      expect(m.bas, quoi).toBeGreaterThan(0);
      expect(m.suite, quoi).toBeCloseTo(30, 2);
      // Le doigt revenu où il l'a prise, elle y est aussi.
      expect(m.revenue, quoi).toBeCloseTo(m.pris, 1);
      await finirAnimations(feuille);
      expect(await translationY(feuille), quoi).toBe(0);
      await expect(feuille).toBeVisible();
    }
  }
});

// Corrections d'après la relecture finale (17/12) : la tête de la feuille est une poignée. Tirée à la souris (et peut-être au doigt
// tenu, sur l'iPhone), elle sélectionnait « Mon plan ». Le texte du plan, lui, se sélectionne toujours.
test('v13 · tirer la feuille par sa tête ne sélectionne pas son titre ; le texte du plan se sélectionne toujours', async ({ page }) => {
  const { feuille } = await ouvrirPlan(page);
  const selection = () => page.evaluate(() => String(getSelection()));
  const r = await feuille.locator('.feuille-tete h2').evaluate((h) => { const b = h.getBoundingClientRect(); return { x: b.left, y: b.top + b.height / 2 }; });
  // À la souris, du titre vers le bas et vers la droite, pas à pas.
  await page.mouse.move(r.x + 3, r.y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(r.x + 3 + i * 7, r.y + i * 3);
  expect(await translationY(feuille), 'elle est bien tirée').toBe(30);
  expect(await selection(), 'pendant le geste').toBe('');
  await page.waitForTimeout(150);
  await page.mouse.up();
  await finirAnimations(feuille);
  expect(await selection(), 'après le lâcher').toBe('');
  await expect(feuille).toBeVisible();
  await page.mouse.dblclick(r.x + 12, r.y);
  expect(await selection(), 'deux touchers sur le titre').toBe('');
  const mot = await feuille.getByText('je sors marcher').evaluate((p) => {
    const plage = document.createRange();
    const noeud = [...p.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.data.includes('marcher')) || p.firstChild;
    const i = noeud.data.indexOf('marcher');
    plage.setStart(noeud, i); plage.setEnd(noeud, i + 7);
    const b = plage.getBoundingClientRect();
    return [b.left + b.width / 2, b.top + b.height / 2];
  });
  await page.mouse.dblclick(...mot);
  expect((await selection()).trim(), 'le texte du plan').toBe('marcher');
});

// Mon plan est lu dans la base après l'ouverture : la feuille s'ouvre courte (sa tête), puis grandit en route. Mesuré avant
// le correctif : partie pour 98 px de course, elle prenait d'un coup 224 px de haut, son haut bondissait de 200 px en une image.
test('v13 · la feuille dont le contenu arrive pendant qu\'elle s\'ouvre (Mon plan, lu dans la base) monte d\'un seul mouvement : partie de sous l\'écran, son haut ne bondit jamais ; tenue au doigt, elle ne bouge pas, et lâchée, elle s\'ouvre', async ({ page }) => {
  await page.evaluate(() => window.__carnet.repo.meta.ecrire('monPlan', {
    premiersSignes: 'les épaules qui montent', quandCaMonte: 'je sors marcher', siSurcharge: 'je coupe le son', pourRecuperer: 'un thé, la fenêtre',
  }));
  const id = await page.evaluate(async () => (await window.__carnet.repo.episodes.creer({ date: '2026-10-15', heure: '18:42', emotion: 'emotion:colere', intensite: 7 })).id);
  await aller(page, `#/episode/${id}`);
  const fiche = page.getByRole('dialog', { name: 'Épisode' });
  await expect(fiche.getByRole('heading', { name: 'Récapitulatif' })).toBeVisible();
  const bouton = fiche.locator('.ligne-plan').getByRole('button', { name: 'Mon plan' });
  const { releves, ecran } = await bouton.evaluate(async (b) => {
    // Le plan arrive 120 ms après la demande (la base, sous charge) : toujours en route, quelle que soit la machine.
    const meta = window.__carnet.repo.meta;
    const lire = meta.lire;
    meta.lire = async (cle) => { const v = await lire.call(meta, cle); if (cle === 'monPlan') await new Promise((ok) => setTimeout(ok, 120)); return v; };
    b.click();
    const mesures = [];
    const debut = performance.now();
    while (performance.now() - debut < 1000) {
      // L'heure de l'image (celle des animations), pas celle où la mesure se fait : un rappel en retard fausserait la vitesse.
      const t = await new Promise((ok) => requestAnimationFrame(ok));
      const f = document.querySelector('.feuille');
      if (f) mesures.push({ t, haut: f.getBoundingClientRect().top, hauteur: f.offsetHeight });
    }
    meta.lire = lire;
    return { releves: mesures, ecran: innerHeight };
  });
  expect(releves.length).toBeGreaterThan(10);
  // Le contenu est bien arrivé en route : la feuille a grandi pendant son ouverture.
  expect(releves[releves.length - 1].hauteur).toBeGreaterThan(releves[0].hauteur + 100);
  expect(releves[releves.length - 1].haut).toBeCloseTo(ecran - releves[releves.length - 1].hauteur, 0);
  // Partie de sous l'écran : à la première image, on n'en voit presque rien.
  expect(releves[0].haut).toBeGreaterThan(ecran - 40);
  // Son haut ne fait que monter, jamais d'un bond : moins de 3 px par ms (le ressort d'ouverture, au plus vite : 1,8). Mesuré :
  // WebKit fige parfois quelques images un ressort relancé (son animation pas encore prête), puis le rattrape (66 px après
  // 59 ms figées) ; la vitesse se compte donc depuis l'image où la position affichée a bougé pour la dernière fois.
  let depuis = releves[0].t;
  for (let i = 1; i < releves.length; i++) {
    const [a, b] = [releves[i - 1], releves[i]];
    expect(b.haut, `image ${i} : jamais ne redescend`).toBeLessThanOrEqual(a.haut + 0.5);
    if (b.haut === a.haut) continue;
    expect((a.haut - b.haut) / (b.t - depuis), `image ${i} : de ${a.haut} à ${b.haut} en ${b.t - depuis} ms`).toBeLessThan(3);
    depuis = b.t;
  }

  // Tenue au doigt quand le contenu arrive : elle ne bouge pas sous le doigt ; lâchée sans élan, elle s'ouvre, car le doigt ne
  // l'a pas tirée de la hauteur qu'elle a prise (mesuré avant le correctif : comptée tirée de 224 px de plus, elle se fermait).
  const feuille = page.getByRole('dialog', { name: 'Mon plan' });
  await page.keyboard.press('Escape');
  await expect(feuille).toHaveCount(0);
  const tenue = await bouton.evaluate(async (b) => {
    const meta = window.__carnet.repo.meta;
    const lire = meta.lire;
    meta.lire = async (cle) => { const v = await lire.call(meta, cle); if (cle === 'monPlan') await new Promise((ok) => setTimeout(ok, 120)); return v; };
    b.click();
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    const f = document.querySelector('.feuille');
    const p = f.querySelector('.poignee');
    const r = p.getBoundingClientRect();
    const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
    const evenement = (type, dy) => p.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: cx, clientY: cy + dy, bubbles: true }));
    evenement('pointerdown', 0);
    evenement('pointermove', 12);
    const [hautAvant, hauteurAvant] = [f.getBoundingClientRect().top, f.offsetHeight];
    // Le doigt tient ; le plan arrive.
    await new Promise((ok) => setTimeout(ok, 300));
    const [hautApres, hauteurApres] = [f.getBoundingClientRect().top, f.offsetHeight];
    evenement('pointerup', 12);
    meta.lire = lire;
    return { hautAvant, hauteurAvant, hautApres, hauteurApres };
  });
  expect(tenue.hauteurApres, 'le plan est arrivé sous le doigt').toBeGreaterThan(tenue.hauteurAvant + 100);
  expect(Math.abs(tenue.hautApres - tenue.hautAvant), 'immobile sous le doigt').toBeLessThan(1);
  await finirAnimations(page.locator('.voile-feuille'));
  await expect(feuille, 'restée ouverte').toHaveCount(1);
  expect(await translationY(feuille)).toBe(0);

  // Au-dessus de sa place quand le contenu arrive, tirée vers le haut ou rattrapée pendant qu'elle en revient : immobile aussi, puis
  // elle suit le doigt de là, 1 px pour 1 px. La position affichée y est freinée par l'élastique, pas le chemin du doigt ; mesuré
  // avant le correctif : comptés l'un pour l'autre, elle sautait de 80 px au mouvement suivant.
  for (const reprise of [false, true]) {
    await page.keyboard.press('Escape');
    await expect(feuille).toHaveCount(0);
    const m = await bouton.evaluate(async (b, reprendre) => {
      const meta = window.__carnet.repo.meta;
      const lire = meta.lire;
      const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
      // Le plan n'arrive que quand on le laisse arriver : le doigt est alors posé, quelle que soit la machine.
      let liberer;
      const retenu = new Promise((ok) => { liberer = ok; });
      meta.lire = async (cle) => { const v = await lire.call(meta, cle); if (cle === 'monPlan') await retenu; return v; };
      b.click();
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      const f = document.querySelector('.feuille');
      const p = f.querySelector('.poignee');
      const animations = () => f.closest('.voile-feuille').getAnimations({ subtree: true });
      for (const a of animations()) a.finish();
      await attendre(50);
      const y = () => new DOMMatrixReadOnly(getComputedStyle(f).transform).m42;
      const r = p.getBoundingClientRect();
      const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
      const evenement = (type, dy) => p.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: cx, clientY: cy + dy, bubbles: true }));
      evenement('pointerdown', 0);
      for (let d = 20; d <= 120; d += 20) evenement('pointermove', -d);
      if (reprendre) {
        // Tenue, puis lâchée : elle revient sans élan. Reprise à 40 ms de son retour.
        await attendre(120);
        evenement('pointerup', -120);
        for (const a of animations()) a.currentTime = 40;
        evenement('pointerdown', -120);
      }
      const releve = () => ({ y: y(), haut: f.getBoundingClientRect().top, hauteur: f.offsetHeight });
      const avant = releve();
      liberer();
      await attendre(300);
      const apres = releve();
      const suivi = [1, 2, 20].map((d) => { evenement('pointermove', -120 + d); return y() - apres.y; });
      evenement('pointermove', -120);
      const revenue = y();
      await attendre(120);
      evenement('pointerup', -120);
      meta.lire = lire;
      return { avant, apres, suivi, revenue };
    }, reprise);
    const quoi = `${reprise ? 'rattrapée' : 'tirée vers le haut'} : ${JSON.stringify(m)}`;
    expect(m.avant.y, `au-dessus de sa place ; ${quoi}`).toBeLessThan(-20);
    expect(m.apres.hauteur, `le plan est arrivé sous le doigt ; ${quoi}`).toBeGreaterThan(m.avant.hauteur + 100);
    expect(Math.abs(m.apres.haut - m.avant.haut), `immobile sous le doigt ; ${quoi}`).toBeLessThan(1);
    m.suivi.forEach((d, i) => expect(d, `${[1, 2, 20][i]} px de doigt ; ${quoi}`).toBeCloseTo([1, 2, 20][i], 1));
    expect(m.revenue, `le doigt revenu ; ${quoi}`).toBeCloseTo(m.apres.y, 1);
    await finirAnimations(page.locator('.voile-feuille'));
    await expect(feuille, `restée ouverte ; ${quoi}`).toHaveCount(1);
    expect(await translationY(feuille), quoi).toBe(0);
  }
});

test('v13 · la feuille : Échap, « Fermer » et un toucher hors d\'elle la ferment toujours (au ressort, sans rien laisser toucher pendant sa sortie), le focus revient ; en mouvement réduit, un fondu court, aucune animation de transformation', async ({ page }) => {
  const { feuille, bouton } = await ouvrirPlan(page);
  // Ce qu'on voit de la feuille, lu dans la même tâche que l'action qui la ferme : une sortie en fondu dure 200 ms, un
  // aller-retour de plus avec la page pourrait la manquer (mesuré : la feuille déjà retirée, le test attendait jusqu'à 30 s).
  await page.evaluate(() => {
    window.__voirFeuille = () => {
      const v = document.querySelector('.voile-feuille');
      const f = v && v.querySelector('.feuille');
      if (!f) return null;
      return {
        animations: v.getAnimations({ subtree: true }).map((a) => ({
          proprietes: [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k).filter((c) => !['offset', 'computedOffset', 'easing', 'composite'].includes(c))))],
          duree: a.effect.getComputedTiming().duration,
        })),
        y: new DOMMatrixReadOnly(getComputedStyle(f).transform).m42, inerte: f.inert,
      };
    };
  });
  const echap = () => page.evaluate(() => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return window.__voirFeuille();
  });
  // Échap : la sortie est animée, la feuille est inerte (le voile prend alors tout toucher : test suivant) ; puis elle est
  // retirée.
  const sortieRessort = await echap();
  expect(sortieRessort.inerte).toBe(true);
  expect(sortieRessort.animations.length).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(feuille).toHaveCount(0);
  await expect(bouton).toBeFocused();
  // « Fermer ».
  await bouton.click();
  await expect(feuille).toBeVisible();
  await feuille.getByRole('button', { name: 'Fermer' }).click();
  await expect(feuille).toHaveCount(0);
  await expect(bouton).toBeFocused();
  // Un toucher sur le voile, au-dessus de la feuille.
  await bouton.click();
  await expect(feuille).toBeVisible();
  await finirAnimations(feuille);
  await page.mouse.click(195, 40);
  await expect(feuille).toHaveCount(0);

  // « Réduire les animations » (spec §3.5) : un fondu court à la place du ressort, aucun élan. Elle s'ouvre et se ferme en
  // fondu (l'opacité seule, 200 ms au plus), jamais en glissant ; tirée, elle suit toujours le doigt ; lâchée, elle revient d'un
  // coup, sans animation.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Les animations en cours sous le voile : leurs propriétés animées et leur durée.
  const animees = async () => (await page.evaluate(() => window.__voirFeuille()))?.animations ?? [];
  // L'ouverture, lue dès que la feuille est là (son fondu dure 200 ms).
  const entree = await bouton.evaluate(async (b) => {
    b.click();
    for (let i = 0; i < 50 && !document.querySelector('.voile-feuille .feuille'); i++) await new Promise((ok) => setTimeout(ok, 0));
    return window.__voirFeuille();
  });
  expect(entree.animations.length, 'un fondu à l\'ouverture').toBeGreaterThan(0);
  expect(entree.animations.every((a) => a.proprietes.length === 1 && a.proprietes[0] === 'opacity' && a.duree <= 200), JSON.stringify(entree)).toBe(true);
  expect(entree.y).toBe(0);
  await expect(feuille).toBeVisible();
  await finirAnimations(feuille);
  await finirAnimations(page.locator('.voile-feuille'));
  expect(await page.locator('.voile-feuille').evaluate((v) => [getComputedStyle(v.querySelector('.feuille')).opacity, getComputedStyle(v.querySelector('.voile-fond')).opacity])).toEqual(['1', '1']);
  await tirer(page, [[30, 30], [60, 30]], { lever: false });
  expect(await translationY(feuille)).toBe(60);
  // Tenue avant d'être levée : sans élan, elle revient d'un coup (d'un coup sec, elle se fermerait, en fondu).
  await page.waitForTimeout(150);
  await page.locator('.feuille .poignee').evaluate((p) => {
    const r = p.getBoundingClientRect();
    p.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true }));
  });
  expect(await animees()).toEqual([]);
  expect(await translationY(feuille)).toBe(0);
  // Échap : la sortie en fondu, sans glisser ; rien ne s'y touche pendant ce temps ; puis elle est retirée, le focus revient.
  const sortie = await echap();
  expect(sortie.animations.length, 'un fondu à la fermeture').toBeGreaterThan(0);
  expect(sortie.animations.every((a) => a.proprietes.length === 1 && a.proprietes[0] === 'opacity' && a.duree <= 200), JSON.stringify(sortie)).toBe(true);
  expect([sortie.y, sortie.inerte]).toEqual([0, true]);
  await expect(feuille).toHaveCount(0);
  await expect(bouton).toBeFocused();
  // Un coup sec : elle se ferme, en fondu aussi.
  await bouton.click();
  await expect(feuille).toBeVisible();
  await finirAnimations(page.locator('.voile-feuille'));
  // Le coup sec (60 px en une trentaine de ms) et ce qu'on voit au lâcher, dans la même évaluation.
  const geste = await page.locator('.feuille .poignee').evaluate(async (p) => {
    const r = p.getBoundingClientRect();
    const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
    const evenement = (type, dy) => p.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: cx, clientY: cy + dy, bubbles: true }));
    evenement('pointerdown', 0);
    for (const dy of [20, 40, 60]) {
      await new Promise((ok) => setTimeout(ok, 10));
      evenement('pointermove', dy);
    }
    evenement('pointerup', 60);
    return window.__voirFeuille()?.animations ?? [];
  });
  expect(geste.length > 0 && geste.every((a) => a.proprietes.length === 1 && a.proprietes[0] === 'opacity'), JSON.stringify(geste)).toBe(true);
  await expect(feuille).toHaveCount(0);
  await expect(bouton).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
});

// Pendant que la feuille se ferme (au ressort, environ 340 ms ; en fondu, 200 ms), elle est encore à l'écran : un toucher, sur
// elle ou sur le voile, ne doit jamais traverser jusqu'à l'écran caché dessous. Relecture de la tâche 3, reproduit avant le
// correctif (le voile passait alors en pointer-events: none) : « Fermer » touché, puis le bas de la feuille encore visible
// 60 ms plus tard, et c'est « Terminer » de la fiche cachée qui le recevait (la fiche se fermait, l'app partait sur
// Aujourd'hui) ; sur une étape à pastilles, il aurait enregistré une valeur sans qu'on la voie. La sortie est figée à
// 40 ms de sa course (ses animations en pause) le temps des touchers : ils tombent à coup sûr pendant la sortie, quelle
// que soit la machine ; puis elle reprend, et la feuille est retirée.
async function fermerEtFiger(feuille) {
  return feuille.getByRole('button', { name: 'Fermer' }).evaluate(async (b) => {
    const v = b.closest('.voile-feuille');
    b.click();
    // Figée à 40 ms de course, comme un second toucher qui suit le premier. Posée, pas attendue : WebKit saute parfois des
    // images, et la feuille, partie plus loin, ne couvrait plus aucune pastille (mesuré : 1 fois sur 3).
    const animations = () => v.getAnimations({ subtree: true });
    animations().forEach((a) => { a.pause(); a.currentTime = 40; });
    const f = v.querySelector('.feuille');
    const r = f.getBoundingClientRect();
    const fermer = f.querySelector('.fermer').getBoundingClientRect();
    return { enPause: animations().length > 0 && animations().every((a) => a.playState === 'paused'), presente: v.isConnected,
      haut: r.top, fermer: [fermer.left + fermer.width / 2, fermer.top + fermer.height / 2] };
  });
}
// La sortie reprise (si un toucher a traversé et fermé l'écran dessous, la feuille est déjà partie avec lui).
const reprendre = (page) => page.evaluate(() => document.querySelector('.voile-feuille')?.getAnimations({ subtree: true }).forEach((a) => a.play()));
// Ce que montre l'écran sous la feuille : son adresse, son titre de question, ses choix et leur état.
const ecranDessous = (page) => page.evaluate(() => ({
  adresse: location.hash,
  question: document.querySelector('.titre-question')?.textContent.trim() ?? null,
  choix: [...document.querySelectorAll('[aria-pressed]')].filter((b) => !b.closest('.voile-feuille')).map((b) => `${b.textContent.trim()} : ${b.getAttribute('aria-pressed')}`),
}));
const centre = (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });

test('v13 · pendant que la feuille se ferme, un toucher ne traverse jamais jusqu\'à l\'écran dessous : ni « Fermer » touché deux fois, ni le bas de la feuille encore visible, ni le voile ; l\'adresse, l\'étape et ses choix ne changent pas, au ressort et en mouvement réduit', async ({ page }) => {
  for (const mouvement of ['no-preference', 'reduce']) {
    await page.emulateMedia({ reducedMotion: mouvement });
    // Au récapitulatif : sous le bas de la feuille, « Terminer » (qui ferme la fiche et part sur Aujourd'hui).
    const { feuille, bouton } = await ouvrirPlan(page);
    const fiche = page.getByRole('dialog', { name: 'Épisode' });
    const terminer = await centre(fiche.getByRole('button', { name: 'Terminer' }));
    let avant = await ecranDessous(page);
    let sortie = await fermerEtFiger(feuille);
    expect([sortie.presente, sortie.enPause], `${mouvement} : la sortie figée en route`).toEqual([true, true]);
    expect(terminer[1], `${mouvement} : « Terminer » est sous la feuille`).toBeGreaterThan(sortie.haut + 20);
    await page.touchscreen.tap(...sortie.fermer);
    await page.touchscreen.tap(...terminer);
    await page.touchscreen.tap(195, Math.max(10, sortie.haut / 2));
    await page.mouse.click(...terminer);
    await reprendre(page);
    await expect(feuille).toHaveCount(0);
    expect(await ecranDessous(page), `${mouvement} : récapitulatif`).toEqual(avant);
    await expect(fiche.getByRole('heading', { name: 'Récapitulatif' })).toBeVisible();
    await expect(bouton).toBeFocused();

    // Sur une étape à pastilles (Déclencheur) : sous le bas de la feuille, des pastilles, qu'un toucher choisirait.
    await fiche.getByRole('button', { name: /^Déclencheur/ }).click();
    await expect(fiche.getByRole('heading', { name: 'Ça a démarré avec…' })).toBeVisible();
    await fiche.locator('.ligne-plan').getByRole('button', { name: 'Mon plan' }).click();
    await expect(feuille).toContainText('je sors marcher');
    await finirAnimations(feuille);
    avant = await ecranDessous(page);
    sortie = await fermerEtFiger(feuille);
    expect([sortie.presente, sortie.enPause], `${mouvement} : la sortie figée en route (étape)`).toEqual([true, true]);
    // Les pastilles que la feuille couvre encore, à leur centre.
    const couvertes = await fiche.locator('.pastille').evaluateAll((ps, haut) => ps.map((p) => p.getBoundingClientRect())
      .filter((r) => r.top + r.height / 2 > haut + 20 && r.top + r.height / 2 < innerHeight - 20).map((r) => [r.left + r.width / 2, r.top + r.height / 2]), sortie.haut);
    expect(couvertes.length, `${mouvement} : des pastilles sous la feuille`).toBeGreaterThan(0);
    await page.touchscreen.tap(...sortie.fermer);
    for (const point of couvertes.slice(0, 3)) await page.touchscreen.tap(...point);
    await page.touchscreen.tap(195, Math.max(10, sortie.haut / 2));
    await reprendre(page);
    await expect(feuille).toHaveCount(0);
    expect(await ecranDessous(page), `${mouvement} : étape à pastilles`).toEqual(avant);
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
});

// Le pouce d'un rail : sa place (dans le repère du rail) et ce qui se voit. Caché (display: none), sa transformation calculée
// est « none » : sa place est alors celle posée en style par le code.
const pouceDe = (g) => g.evaluate((rail) => {
  const p = rail.querySelector(':scope > .pouce');
  const b = rail.querySelector(':scope > button[aria-pressed="true"]');
  const montre = getComputedStyle(p).display !== 'none';
  return { glisse: rail.hasAttribute('data-glisse'), montre, animations: p.getAnimations().length,
    x: new DOMMatrixReadOnly(montre ? getComputedStyle(p).transform : p.style.transform || 'none').m41,
    largeur: parseFloat(montre ? getComputedStyle(p).width : p.style.width),
    cible: b && [b.offsetLeft, b.offsetWidth], fondBoutons: [...rail.querySelectorAll(':scope > button')].map((x) => getComputedStyle(x).backgroundColor) };
});

test('v13 · le pouce d\'un segment glisse au ressort sous le segment choisi, interruptible ; pendant le glissement, les libellés restent lisibles ; en clair et en sombre, et sans mouvement en mouvement réduit', async ({ page }) => {
  for (const [schema, t] of THEMES) {
    await page.emulateMedia({ colorScheme: schema });
    await aller(page, '#/soins');
    const g = groupe(page, 'Soins');
    await expect(g.getByRole('button', { name: 'Soins : Rendez-vous' })).toHaveAttribute('aria-pressed', 'true');
    // Au repos, le choix se peint lui-même (son aplat, son anneau) ; le rail porte le contour, le pouce est caché.
    const repos = await pouceDe(g);
    expect([repos.glisse, repos.montre], schema).toEqual([false, false]);
    expect(await g.evaluate((r) => [getComputedStyle(r).backgroundColor, getComputedStyle(r).boxShadow, getComputedStyle(r).borderTopLeftRadius]), schema)
      .toEqual([rgb(t.surface), contourDe(t), '999px']);
    await g.getByRole('button', { name: 'Soins : Traitement' }).click();
    // Juste après le toucher : le pouce glisse, les boutons ne peignent rien, le pouce porte l'aplat, l'anneau et les libellés.
    const enRoute = await pouceDe(g);
    expect([enRoute.glisse, enRoute.montre, enRoute.animations > 0], schema).toEqual([true, true, true]);
    expect(new Set(enRoute.fondBoutons), schema).toEqual(new Set(['rgba(0, 0, 0, 0)']));
    expect(await g.locator('.pouce').evaluate((p) => [getComputedStyle(p).backgroundColor, getComputedStyle(p).boxShadow, getComputedStyle(p).color]), schema)
      .toEqual([rgb(t.accent), anneau(t['anneau-choix']), rgb(t['sur-accent'])]);
    // La copie des libellés, muette pour les lecteurs d'écran (texte alternatif vide).
    expect(await g.locator('.pouce-libelle').evaluateAll((ls) => ls.map((l) => getComputedStyle(l, '::before').content)), schema)
      .toEqual(['"Rendez-vous" / ""', '"Notes" / ""', '"Traitement" / ""']);
    // Chaque libellé copié a la graisse de son bouton (600 le choix fait, 400 les autres) : à cheval sur le bord du pouce, un
    // libellé ne change que de couleur (relecture de la tâche 3 : la copie prenait 600 partout, « Not » en 400 et « es » en 600).
    expect(await g.evaluate((r) => {
      const bs = [...r.querySelectorAll(':scope > button')];
      return [...r.querySelectorAll('.pouce-libelle')].map((l, i) => [getComputedStyle(l).fontWeight, getComputedStyle(bs[i]).fontWeight]);
    }), schema).toEqual([['400', '400'], ['400', '400'], ['600', '600']]);
    // À la fin : sous le segment choisi, puis caché ; le choix se peint de nouveau.
    await finirAnimations(g);
    const fin = await pouceDe(g);
    expect(Math.abs(fin.x - fin.cible[0]), schema).toBeLessThan(0.5);
    expect(Math.abs(fin.largeur - fin.cible[1]), schema).toBeLessThan(0.5);
    expect([fin.glisse, fin.montre], schema).toEqual([false, false]);
    const soins = await choixDe(g);
    expect(soins.every((b) => b.rail), schema).toBe(true);
    verifierGroupe(soins, t, `${schema} · Soins`);
    // Interrompu : deux touchers coup sur coup, il finit sous le second.
    await g.getByRole('button', { name: 'Soins : Notes' }).click();
    await g.getByRole('button', { name: 'Soins : Rendez-vous' }).click();
    await finirAnimations(g);
    const second = await pouceDe(g);
    expect([Math.abs(second.x - second.cible[0]) < 0.5, second.glisse], schema).toEqual([true, false]);
  }
  // « Réduire les animations » : le choix change d'un coup, sans glissement.
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  const g = groupe(page, 'Soins');
  await g.getByRole('button', { name: 'Soins : Traitement' }).click();
  expect(await pouceDe(g)).toMatchObject({ glisse: false, montre: false, animations: 0 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
});

// Le pouce glisse quand on touche un segment, pas quand on change de jour (relecture de la tâche 3) : passé à la veille, dont
// le sommeil est autre, le choix du Sommeil change d'un coup, sans glissement d'un jour à l'autre.
test('v13 · le pouce ne glisse pas d\'un jour à l\'autre : passé à la veille, dont le sommeil est autre, le choix change d\'un coup ; touché, il glisse', async ({ page }) => {
  await page.evaluate(async () => {
    const r = window.__carnet.repo;
    await r.journal.patch('2026-10-14', { sommeilRessenti: 'sommeil:mal' });
    await r.journal.patch('2026-10-15', { sommeilRessenti: 'sommeil:bien' });
  });
  await page.reload();
  await appPrete(page);
  const g = groupe(page, 'Sommeil');
  await expect(g.getByRole('button', { name: 'Sommeil : Bien' })).toHaveAttribute('aria-pressed', 'true');
  await finirAnimations(g);
  // Chaque glissement d'un rail, où qu'il soit (l'écran du jour peut être remonté).
  await page.evaluate(() => {
    window.__glissements = 0;
    new MutationObserver((ms) => { for (const m of ms) if (m.target.hasAttribute('data-glisse')) window.__glissements += 1; })
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-glisse'] });
  });
  await page.getByRole('button', { name: 'Jour précédent' }).click();
  await expect(g.getByRole('button', { name: 'Sommeil : Mal' })).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.__glissements), 'la veille : aucun glissement').toBe(0);
  expect(await pouceDe(g)).toMatchObject({ glisse: false, montre: false, animations: 0 });
  // Touché, il glisse.
  await g.getByRole('button', { name: 'Sommeil : Moyen' }).click();
  expect(await page.evaluate(() => window.__glissements), 'touché : il glisse').toBe(1);
  await finirAnimations(g);
});

// Un rail « petit » de Comprendre : sa forme, sa largeur et l'étendue de ses boutons (du bord gauche du premier au bord droit du
// dernier), dans le repère de la page.
const etendueRail = (g) => g.evaluate((rail) => {
  const bs = [...rail.querySelectorAll(':scope > button')].map((b) => b.getBoundingClientRect());
  const r = rail.getBoundingClientRect();
  const s = getComputedStyle(rail);
  return { enRail: !rail.hasAttribute('data-sans-pouce'), gauche: r.left, largeur: r.width, fond: s.backgroundColor, contour: s.boxShadow,
    etendue: Math.max(...bs.map((b) => b.right)) - Math.min(...bs.map((b) => b.left)), debut: Math.min(...bs.map((b) => b.left)) };
});

// Relecture de la tâche 3 : un segmenté « petit » (boutons à la largeur de leur libellé) en rail prenait toute la largeur de
// l'écran ; son fond et son contour dessinaient une longue pilule vide à droite des choix (de 16 à 374 px à 390, les boutons
// s'arrêtant vers 145). Le rail colle à ses boutons, à 1 px près ; passé sur plusieurs lignes, il ne peint rien.
test('v13 · un segmenté « petit » en rail (Comprendre : Période, Avant ou après, Mesure) colle à ses boutons, sans pilule vide à droite, en clair et en sombre, à 390 et à 375', async ({ page }) => {
  for (const largeurEcran of [390, 375]) {
    await page.setViewportSize({ width: largeurEcran, height: 844 });
    for (const [schema, t] of THEMES) {
      await page.emulateMedia({ colorScheme: schema });
      for (const [route, noms] of [['#/comprendre/explosions', ['Période', 'Avant ou après']], ['#/comprendre/rythmes', ['Période', 'Mesure']]]) {
        await aller(page, route);
        for (const nom of noms) {
          const g = groupe(page, nom);
          await expect(g).toBeVisible();
          await finirAnimations(g);
          const m = await etendueRail(g);
          const quoi = `${largeurEcran} · ${schema} · ${route} · ${nom}`;
          if (m.enRail) {
            expect(Math.abs(m.largeur - m.etendue), `${quoi} : largeur du rail ${m.largeur}, boutons ${m.etendue}`).toBeLessThanOrEqual(1);
            expect(Math.abs(m.gauche - m.debut), `${quoi} : début`).toBeLessThanOrEqual(1);
            expect([m.fond, m.contour], quoi).toEqual([rgb(t.surface), contourDe(t)]);
          } else {
            expect([m.fond, m.contour], `${quoi} : sur plusieurs lignes, le rail ne peint rien`).toEqual(['rgba(0, 0, 0, 0)', 'none']);
          }
        }
      }
    }
    // « Période » et « Avant ou après » tiennent sur une ligne : ce sont bien des rails.
    await aller(page, '#/comprendre/explosions');
    for (const nom of ['Période', 'Avant ou après']) expect((await etendueRail(groupe(page, nom))).enRail, `${largeurEcran} · ${nom}`).toBe(true);
  }
  await page.emulateMedia({ colorScheme: 'light' });
});

test('v13 · le pouce des onglets : sous l\'onglet actif, il glisse au ressort vers le nouvel onglet', async ({ page }) => {
  await aller(page, '#/aujourdhui');
  const nav = page.locator('nav.capsule-onglets');
  const place = () => nav.evaluate((n) => {
    const [p, a] = [n.querySelector('.pouce-onglet').getBoundingClientRect(), n.querySelector('.onglet[aria-current="page"]').getBoundingClientRect()];
    return { ecart: Math.round(Math.abs(p.left - a.left) + Math.abs(p.width - a.width)), animations: n.querySelector('.pouce-onglet').getAnimations().length };
  });
  await finirAnimations(nav);
  expect(await place()).toEqual({ ecart: 0, animations: 0 });
  await nav.getByRole('link', { name: 'Réglages' }).click();
  await expect(page.locator('.onglet[aria-current="page"]')).toHaveText('Réglages');
  expect((await place()).animations).toBeGreaterThan(0);
  await finirAnimations(nav);
  expect(await place()).toEqual({ ecart: 0, animations: 0 });
});

// Un toucher (pointerType touch, ou la souris) posé sur un élément, sans le lever ; rend son état d'appui aussitôt après.
const poserDoigt = (loc, type = 'touch') => loc.evaluate((e, ty) => {
  const r = e.getBoundingClientRect();
  e.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, pointerType: ty, isPrimary: true, button: 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true }));
  return e.getAttribute('data-appui');
}, type);
const leverDoigt = (loc, dy = 0, type = 'touch') => loc.evaluate((e, [d, ty]) => {
  const r = e.getBoundingClientRect();
  e.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, pointerType: ty, isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 + d, bubbles: true }));
}, [dy, type]);
const appui = (loc) => loc.evaluate((e) => [e.getAttribute('data-appui'), getComputedStyle(e).transform, getComputedStyle(e).opacity]);

test('v13 · le retour à l\'appui : au doigt, après un petit délai, l\'élément s\'enfonce (0,955), puis revient ; un toucher qui défile n\'enfonce rien ; ni la souris, ni les écrans de l\'émotion ; en mouvement réduit, une opacité', async ({ page }) => {
  await aller(page, '#/aujourdhui');
  const bureau = groupe(page, 'Lieu').getByRole('button', { name: 'Bureau' });
  await expect(bureau).toBeVisible();
  // Posé : rien tout de suite (un défilement peut commencer), puis enfoncé.
  expect(await poserDoigt(bureau)).toBe(null);
  await expect.poll(async () => (await appui(bureau))[0]).toBe('presse');
  await finirAnimations(bureau);
  expect((await appui(bureau))[1]).toBe('matrix(0.955, 0, 0, 0.955, 0, 0)');
  // Levé : il revient (450 ms), puis l'attribut part.
  await leverDoigt(bureau);
  expect((await appui(bureau))[0]).toBe('relache');
  await finirAnimations(bureau);
  expect((await appui(bureau))[1]).toBe('none');
  await expect.poll(async () => (await appui(bureau))[0]).toBe(null);
  // Un toucher bref (levé avant le délai) a aussi son retour.
  await poserDoigt(bureau);
  await leverDoigt(bureau);
  expect(['presse', 'relache']).toContain((await appui(bureau))[0]);
  await expect.poll(async () => (await appui(bureau))[0]).toBe(null);
  // Le doigt bouge de plus de 10 px (un défilement commence) : rien. Posé et bougé d'un seul appel : entre deux, sur une machine
  // chargée, les 60 ms du délai pouvaient passer, et l'app enfonçait le bouton, à raison (« relache » au lieu de rien).
  await bureau.evaluate((e) => {
    const r = e.getBoundingClientRect();
    const doigt = (type, dy) => e.dispatchEvent(new PointerEvent(type, { pointerId: 9, pointerType: 'touch', isPrimary: true, button: 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 + dy, bubbles: true }));
    doigt('pointerdown', 0);
    doigt('pointermove', 14);
  });
  await page.waitForTimeout(150);
  expect((await appui(bureau))[0]).toBe(null);
  await leverDoigt(bureau, 14);
  // La souris : rien (le retour est celui du doigt).
  await poserDoigt(bureau, 'mouse');
  await page.waitForTimeout(150);
  expect((await appui(bureau))[0]).toBe(null);
  await leverDoigt(bureau, 0, 'mouse');
  // Les écrans de l'émotion (.moment-plein) : rien.
  const emotion = await page.evaluate(async () => {
    const zone = document.createElement('div');
    zone.className = 'moment-plein';
    zone.innerHTML = '<button type="button" class="pastille">essai</button>';
    document.querySelector('main').append(zone);
    const b = zone.querySelector('button');
    const r = b.getBoundingClientRect();
    b.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, pointerType: 'touch', isPrimary: true, clientX: r.left + 2, clientY: r.top + 2, bubbles: true }));
    await new Promise((ok) => setTimeout(ok, 150));
    const vu = b.getAttribute('data-appui');
    b.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, pointerType: 'touch', isPrimary: true, clientX: r.left + 2, clientY: r.top + 2, bubbles: true }));
    zone.remove();
    return vu;
  });
  expect(emotion).toBe(null);
  // « Réduire les animations » : une opacité de 0,7, sans changer de taille.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await poserDoigt(bureau);
  await expect.poll(async () => (await appui(bureau))[0]).toBe('presse');
  expect((await appui(bureau)).slice(1)).toEqual(['none', '0.7']);
  await leverDoigt(bureau);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
});

// ---------- Tâche 4 : listes groupées et typographie resserrée (spec §2.1 g et i, §3.5) ----------

// Les groupes visibles d'un écran : leur style, et pour chaque rangée (un li de leur liste), son filet (le ::before) et sa
// bordure du haut. `apres` : la rangée a un frère avant elle dans le groupe (une autre rangée, ou un texte du groupe ; ce qui
// précède le groupe n'en est pas).
const groupesDe = (page) => page.evaluate(() => [...document.querySelectorAll('main .groupe')].filter((g) => g.getBoundingClientRect().height > 0).map((g) => {
  const s = getComputedStyle(g);
  const gauche = g.getBoundingClientRect().left;
  const listes = g.matches('.liste') ? [g] : [...g.querySelectorAll(':scope > .liste')];
  const rangees = listes.flatMap((l) => [...l.children].filter((li) => li.tagName === 'LI').map((li, i) => {
    const f = getComputedStyle(li, '::before');
    const filet = f.content !== 'none' && f.content !== 'normal' ? [Math.round(li.getBoundingClientRect().left + parseFloat(f.left) - gauche), f.height, f.backgroundColor] : null;
    return { texte: li.textContent.trim().slice(0, 24), apres: i > 0 || (l !== g && Boolean(l.previousElementSibling)), carres: l.classList.contains('avec-carres'), filet, bord: getComputedStyle(li).borderTopWidth };
  }));
  return { classe: g.className, fond: s.backgroundColor, rayons: ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((c) => s[`border${c}Radius`]), ombre: s.boxShadow, debord: s.overflow, rangees };
}));

test('v13 · les listes groupées (Réglages et ses listes, Soins, Bien-être, Programme, Analyse, Historique) : arrondies au rayon des cartes, sur --surface, sans ombre ; leurs rangées séparées d\'un filet de 0,5 décalé (16, 52 après une icône), la première sans filet ; en clair et en sombre', async ({ page }) => {
  await verserControle(page);
  await page.reload();
  await appPrete(page);
  const ECRANS = [['#/reglages', '.reglages .a-propos'], ['#/reglages/listes', '.listes .groupe'], ['#/reglages/emotions', '.reglages-emotions .bouton-definition'],
    ['#/reglages/journee', '.ma-journee .avec-carres'], ['#/reglages/moment-difficile', '.reglage-respiration'], ['#/reglages/ressourcer', '.ligne-interrupteur'],
    ['#/soins', '.carte-prochain'], ['#/bien-etre', '.bien-etre .entrees'], ['#/bien-etre/programme', '.programme .seance-faite'],
    ['#/analyse', '.analyse .classements'], ['#/historique', '.historique .semaine']];
  for (const [schema, t] of THEMES) {
    await page.emulateMedia({ colorScheme: schema });
    for (const [route, attendu] of ECRANS) {
      await aller(page, route);
      await expect(page.locator(attendu).first()).toBeVisible({ timeout: 15000 });
      await stabiliser(page);
      const quoi = `${schema} · ${route}`;
      expect(await page.locator('.carte-groupe').count(), `${quoi} : plus de .carte-groupe`).toBe(0);
      const groupes = await groupesDe(page);
      expect(groupes.length, `${quoi} : des groupes`).toBeGreaterThan(0);
      let rangees = 0;
      for (const g of groupes) {
        expect([g.fond, g.rayons, g.ombre, g.debord], `${quoi} · ${g.classe}`).toEqual([rgb(t.surface), ['24px', '24px', '24px', '24px'], 'none', 'hidden']);
        for (const r of g.rangees) {
          rangees += 1;
          const ou = `${quoi} · ${g.classe} · « ${r.texte} »`;
          expect(r.bord, `${ou} : pas de bordure`).toBe('0px');
          expect(r.filet, ou).toEqual(r.apres ? [r.carres ? 52 : 16, '0.5px', rgb(t.line)] : null);
        }
      }
      expect(rangees, `${quoi} : des rangées`).toBeGreaterThan(0);
    }
  }
});

test('v13 · une rangée de liste groupée touchée s\'éclaire (--surface-2) sans rétrécir dans son groupe, puis s\'éteint ; en mouvement réduit aussi, sans opacité', async ({ page }) => {
  await aller(page, '#/reglages');
  const listes = page.locator('.groupe .ligne-carte', { hasText: 'Listes' });
  await expect(listes).toBeVisible();
  const etat = () => listes.evaluate((e) => [e.getAttribute('data-appui'), getComputedStyle(e).backgroundColor, getComputedStyle(e).transform, getComputedStyle(e).opacity]);
  for (const [mouvement, t] of [['no-preference', clair], ['reduce', clair]]) {
    await page.emulateMedia({ reducedMotion: mouvement, colorScheme: 'light' });
    await poserDoigt(listes);
    await expect.poll(async () => (await etat())[0], mouvement).toBe('presse');
    await finirAnimations(listes);
    expect((await etat()).slice(1), mouvement).toEqual([rgb(t['surface-2']), 'none', '1']);
    await leverDoigt(listes);
    await expect.poll(async () => (await etat())[0], mouvement).toBe(null);
    expect((await etat()).slice(1), mouvement).toEqual(['rgba(0, 0, 0, 0)', 'none', '1']);
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
});

// Le grand titre d'un onglet, d'un écran poussé et d'Aujourd'hui : l'interlettrage en em de sa taille, l'interligne en part de sa
// taille ; le corps (body, et le premier texte de l'écran qui n'est pas un titre), son interlettrage.
const typo = (page, sel) => page.evaluate((s) => {
  const e = document.querySelector(s);
  const c = getComputedStyle(e);
  const corps = getComputedStyle(document.querySelector('main :is(p, li, .ligne-libelle)') || document.body);
  const taille = parseFloat(c.fontSize);
  return { taille, lettres: Math.round((parseFloat(c.letterSpacing) / taille) * 1000) / 1000, interligne: Math.round((parseFloat(c.lineHeight) / taille) * 100) / 100,
    corps: [corps.letterSpacing, getComputedStyle(document.body).letterSpacing], html: getComputedStyle(document.documentElement).letterSpacing };
}, sel);

test('v13 · la typographie resserrée : le grand titre d\'un onglet, d\'un écran poussé et d\'Aujourd\'hui en −0,022 em, interligne serré (1,1 ; 1,05 pour Aujourd\'hui), en rem ; le corps à 0 ; en clair et en sombre', async ({ page }) => {
  for (const [schema] of THEMES) {
    await page.emulateMedia({ colorScheme: schema });
    for (const [route, sel, interligne, base] of [['#/reglages', 'h1.titre-onglet', 1.1, 1.765], ['#/reglages/listes', 'h1.titre-ecran', 1.1, 1.765], ['#/aujourdhui', '.grand-titre', 1.05, 2.35]]) {
      await aller(page, route);
      await expect(page.locator(sel)).toBeVisible();
      for (const px of [17, 34]) {
        await page.evaluate((x) => { document.documentElement.style.fontSize = `${x}px`; }, px);
        const m = await typo(page, sel);
        const quoi = `${schema} · ${route} · ${px} px`;
        // En rem : la taille suit le texte (le grand titre d'Aujourd'hui s'arrête à 48).
        expect(m.taille, quoi).toBeCloseTo(sel === '.grand-titre' ? Math.min(base * px, 48) : base * px, 1);
        expect([m.lettres, m.interligne], quoi).toEqual([-0.022, interligne]);
        expect([m.corps, m.html], `${quoi} : le corps`).toEqual([['normal', 'normal'], 'normal']);
      }
      await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
    }
  }
});

// ---------- Tâche 5 (spec §3.4 et §3.5) : le verre calme, et le contraste ----------
// Les trois réglages d'accessibilité de l'iPhone, chacun émulé, et leur effet calculé sur le verre (la barre du haut rangée, la
// capsule des onglets, la rangée d'actions d'Aujourd'hui) et sur la feuille.
// « Réduire la transparence » : WebKit (celui de Playwright) ne connaît pas encore cette requête, et emulateMedia n'a pas d'option
// pour elle (sonde de la tâche 5). On l'émule : les règles @media (prefers-reduced-transparency: reduce) des feuilles de l'app
// valent pour tout média (CSSOM : leur mediaText passe à « all ») le temps du test, puis reprennent leur requête.
const transparenceReduite = (page, oui) => page.evaluate((o) => {
  if (o) {
    window.__reduites = [];
    for (const feuille of document.styleSheets) {
      for (const regle of feuille.cssRules) {
        if (regle instanceof CSSMediaRule && regle.media.mediaText.includes('prefers-reduced-transparency')) {
          window.__reduites.push([regle, regle.media.mediaText]);
          regle.media.mediaText = 'all';
        }
      }
    }
    return window.__reduites.length;
  }
  for (const [regle, requete] of window.__reduites || []) regle.media.mediaText = requete;
  window.__reduites = [];
  return 0;
}, oui);
// Une couleur calculée (rgb(), rgba() ou color(srgb … / a)) en [r, g, b, a], de 0 à 255 (a de 0 à 1).
const rgbaDe = (c) => {
  const m = /^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)$/.exec(c);
  if (m) return [...[m[1], m[2], m[3]].map((x) => Math.round(Number(x) * 255)), m[4] === undefined ? 1 : Number(m[4])];
  const p = c.match(/[\d.]+/g).map(Number);
  return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
};
// Le verre de l'écran affiché, la page défilée de 200 px (la barre rangée, en verre) : fond, flou et ombre de la barre du haut,
// de la capsule des onglets, et des capsules neutres de la rangée d'actions (sur Aujourd'hui).
const verres = async (page) => {
  await defiler(page, 200);
  return page.evaluate(() => {
    const lire = (el) => { const s = getComputedStyle(el); return { nom: el.className, fond: s.backgroundColor, flou: s.webkitBackdropFilter || s.backdropFilter, ombre: s.boxShadow }; };
    return [document.querySelector('main > .barre-haut'), document.querySelector('.bas-flottant .onglets'),
      ...document.querySelectorAll('.actions-flottantes :is(.action-bande:not(.moment), .fab)')].filter(Boolean).map(lire);
  });
};
const ALPHAS = { light: { barre: 0.9, verre: 0.7, epais: 0.84 }, dark: { barre: 0.72, verre: 0.66, epais: 0.82 } };
const alphaAttendu = (v, a) => (v.nom.includes('barre-haut') ? a.barre : v.nom.includes('onglets') ? a.verre : a.epais);

test('v13 · « Réduire la transparence » : le verre devient le fond de la page, sans flou (la barre du haut rangée, la capsule des onglets, la rangée d\'actions), en clair et en sombre ; sans le réglage, il reste translucide et flou', async ({ page }) => {
  test.setTimeout(120000);
  await verserControle(page);
  for (const [schema, t] of THEMES) {
    await page.emulateMedia({ colorScheme: schema });
    for (const hash of ['#/aujourdhui', '#/reglages/emotions', '#/reglages']) {
      await aller(page, hash);
      await page.waitForFunction(() => document.documentElement.scrollHeight > innerHeight + 250);
      const quoi = `${schema} · ${hash}`;
      expect(await transparenceReduite(page, true), quoi).toBeGreaterThanOrEqual(2);
      const calmes = await verres(page);
      expect(calmes.length, quoi).toBeGreaterThanOrEqual(hash === '#/aujourdhui' ? 4 : 2);
      for (const v of calmes) {
        expect(rgbaDe(v.fond), `${quoi} · ${v.nom} : opaque, au fond de la page`).toEqual([...canaux(t.bg), 1]);
        expect(v.flou, `${quoi} · ${v.nom} : sans flou`).toBe('none');
      }
      await transparenceReduite(page, false);
      for (const v of await verres(page)) {
        expect(rgbaDe(v.fond)[3], `${quoi} · ${v.nom} : translucide sans le réglage`).toBeCloseTo(alphaAttendu(v, ALPHAS[schema]), 2);
        expect(v.flou, `${quoi} · ${v.nom} : flou sans le réglage`).toMatch(/blur\(\d+px\)/);
      }
      await defiler(page, 0);
    }
  }
});

test('v13 · « Augmenter le contraste » : le verre presque plein (95 %), un contour net de 1,5 en --text-2 (capsules, rangée d\'actions, feuille ; un filet sous la barre rangée), l\'anneau de 3 px, en clair et en sombre ; sans le réglage, rien de cela', async ({ page }) => {
  test.setTimeout(120000);
  await verserControle(page);
  for (const [schema, t] of THEMES) {
    const net = `${rgb(t['text-2'])} 0px 0px 0px 1.5px inset`;
    for (const contraste of ['more', 'no-preference']) {
      await page.emulateMedia({ colorScheme: schema, contrast: contraste });
      const quoi = `${schema} · ${contraste}`;
      await aller(page, '#/aujourdhui');
      await page.waitForFunction(() => document.documentElement.scrollHeight > innerHeight + 250);
      const vus = await verres(page);
      expect(vus.length, quoi).toBe(4);
      for (const v of vus) {
        const [r, g, b, a] = rgbaDe(v.fond);
        expect([r, g, b], `${quoi} · ${v.nom} : la couleur du verre`).toEqual(canaux(t.bg));
        expect(a, `${quoi} · ${v.nom}`).toBeCloseTo(contraste === 'more' ? 0.95 : alphaAttendu(v, ALPHAS[schema]), 2);
        if (v.nom.includes('barre-haut')) {
          expect(v.ombre.includes(`${rgb(t['text-2'])} 0px -1.5px 0px 0px inset`), `${quoi} · le filet sous la barre : ${v.ombre}`).toBe(contraste === 'more');
        } else {
          expect(v.ombre.startsWith(net), `${quoi} · ${v.nom} : ${v.ombre}`).toBe(contraste === 'more');
        }
      }
      // L'anneau d'un aplat de citron (« Émotion », dans la rangée d'actions).
      expect(await page.locator('.actions-flottantes .action-bande.moment').evaluate((e) => getComputedStyle(e).boxShadow), quoi)
        .toContain(contraste === 'more' ? anneau(t.text, 3) : anneau(t['anneau-choix'], 2));
      // La feuille : son contour net en haut et sur les côtés, ses ombres de prolongement gardées.
      await defiler(page, 0);
      const { feuille } = await ouvrirPlan(page);
      const ombre = await feuille.evaluate((f) => getComputedStyle(f).boxShadow);
      expect(ombre.includes(`${rgb(t['text-2'])} 0px 1.5px 0px 0px inset`), `${quoi} · la feuille : ${ombre}`).toBe(contraste === 'more');
      expect(ombre, `${quoi} · la feuille garde ses prolongements`).toContain(`${rgb(t.surface)} 0px 540px 0px 0px`);
      await page.keyboard.press('Escape');
      await expect(feuille).toHaveCount(0);
    }
  }
  await page.emulateMedia({ contrast: 'no-preference' });
});

test('v13 · « Réduire les animations » : un segment, un onglet, la barre du haut au défilement, la feuille ouverte puis fermée ; rien ne glisse ni ne change de taille, seule la feuille fond (l\'opacité, 200 ms), en clair et en sombre', async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ecouterMouvements(page);
  await page.reload();
  await appPrete(page);
  await verserControle(page);
  for (const [schema] of THEMES) {
    await page.emulateMedia({ colorScheme: schema });
    const quoi = (x) => `${schema} · ${x}`;
    await aller(page, '#/soins');
    await page.getByRole('button', { name: 'Soins : Rendez-vous', exact: true }).click();
    await expect(page.locator('.carte-prochain')).toBeVisible();
    await stabiliser(page);
    await mouvements(page);
    await page.evaluate(() => window.__fondus.splice(0));
    await page.getByRole('button', { name: 'Soins : Notes', exact: true }).click();
    await expect(page.locator('.notes-en-vrac')).toBeVisible();
    await stabiliser(page);
    expect(await mouvements(page), quoi('un segment')).toEqual([]);
    await page.locator('.bas-flottant .onglets').getByRole('link', { name: 'Réglages' }).click();
    await expect(page.locator('.reglages .a-propos')).toBeVisible();
    await stabiliser(page);
    expect(await mouvements(page), quoi('un onglet')).toEqual([]);
    for (const y of [20, 40, 60, 200, 0]) {
      await defiler(page, y);
      expect(await page.locator('main > .barre-haut').evaluate((b) => getComputedStyle(b).transitionDuration), quoi(`la barre à ${y} px`)).toBe('0s');
    }
    expect(await mouvements(page), quoi('la barre du haut')).toEqual([]);
    const { feuille } = await ouvrirPlan(page);
    await stabiliser(page);
    expect(await mouvements(page), quoi('la feuille ouverte')).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(feuille).toHaveCount(0);
    await stabiliser(page);
    expect(await mouvements(page), quoi('la feuille fermée')).toEqual([]);
    // Le fondu, à l'ouverture puis à la fermeture : la feuille et son voile, l'opacité seule, en 200 ms.
    expect(await page.evaluate(() => window.__fondus.splice(0)), quoi('les fondus')).toEqual(Array(2).fill(['fondu de feuille en 200 ms', 'fondu de voile-fond en 200 ms']).flat());
  }
});
