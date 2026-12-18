import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brancherAppui, cibleAppui, APPUYABLES, APPUI_DELAI, APPUI_SEUIL, APPUI_SORTIE } from '../../public/js/ui/appui.js';

// v13 · le retour à l'appui (spec §3.5 et §2.1 j, plan tâche 3) : un seul jeu d'écouteurs passifs sur la racine de l'app.
// L'enfoncement est posé après un petit délai, annulé si le doigt bouge (un défilement) ; jamais à la souris, jamais dans les
// écrans de l'émotion ; la fonction rendue retire les écouteurs. Sans DOM : une racine et des éléments simulés, une horloge
// simulée (planifier, annulerPlan), comme tests/unit/glissement.test.js.

// Un élément : appuyable ou non, exclu ou non (dans .moment-plein, désactivé…), avec ses attributs.
function element({ appuyable = true, exclu = false } = {}) {
  const attributs = new Map();
  return {
    closest(selecteur) {
      if (selecteur === APPUYABLES) return appuyable ? this : null;
      return exclu ? {} : null;
    },
    setAttribute: (n, v) => attributs.set(n, String(v)),
    getAttribute: (n) => (attributs.has(n) ? attributs.get(n) : null),
    removeAttribute: (n) => attributs.delete(n),
  };
}

// La racine : elle garde ses écouteurs (et leurs options) et les appelle à la demande.
function racineSimulee() {
  const ecouteurs = [];
  return {
    ecouteurs,
    contains: () => true,
    addEventListener: (type, f, options) => ecouteurs.push({ type, f, options }),
    removeEventListener: (type, f) => {
      const i = ecouteurs.findIndex((e) => e.type === type && e.f === f);
      if (i >= 0) ecouteurs.splice(i, 1);
    },
    envoyer(type, ev) { for (const e of ecouteurs.filter((x) => x.type === type)) e.f({ pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: 100, clientY: 100, ...ev }); },
  };
}

// Une horloge simulée : avancer(ms) joue les rappels échus, dans l'ordre.
function horloge() {
  let maintenant = 0;
  let suivant = 1;
  const plans = new Map();
  return {
    planifier: (f, ms) => { const id = suivant++; plans.set(id, { f, quand: maintenant + ms }); return id; },
    annulerPlan: (id) => plans.delete(id),
    avancer(ms) {
      const fin = maintenant + ms;
      for (;;) {
        const echus = [...plans.entries()].filter(([, p]) => p.quand <= fin).sort((a, b) => a[1].quand - b[1].quand);
        if (!echus.length) break;
        const [id, p] = echus[0];
        plans.delete(id);
        maintenant = p.quand;
        p.f();
      }
      maintenant = fin;
    },
  };
}

function monter() {
  const racine = racineSimulee();
  const h = horloge();
  const retirer = brancherAppui(racine, { planifier: h.planifier, annulerPlan: h.annulerPlan });
  return { racine, h, retirer };
}

test('v13 · appui : les réglages (60 ms avant de s\'enfoncer, 10 px de tolérance, 450 ms pour revenir)', () => {
  assert.deepEqual([APPUI_DELAI, APPUI_SEUIL, APPUI_SORTIE], [60, 10, 450]);
  for (const classe of ['.pastille', '.segmente > button', '.btn', '.onglet', '.boite-pied button']) assert.ok(APPUYABLES.includes(classe), classe);
});

test('v13 · appui : rien tout de suite, enfoncé après le délai, relâché au lever, puis l\'attribut part', () => {
  const { racine, h } = monter();
  const el = element();
  racine.envoyer('pointerdown', { target: el });
  assert.equal(el.getAttribute('data-appui'), null);
  h.avancer(APPUI_DELAI - 1);
  assert.equal(el.getAttribute('data-appui'), null);
  h.avancer(1);
  assert.equal(el.getAttribute('data-appui'), 'presse');
  racine.envoyer('pointerup', { target: el });
  assert.equal(el.getAttribute('data-appui'), 'relache');
  h.avancer(APPUI_SORTIE + 50);
  assert.equal(el.getAttribute('data-appui'), null);
});

test('v13 · appui : un toucher bref (levé avant le délai) s\'enfonce quand même, un instant, puis revient', () => {
  const { racine, h } = monter();
  const el = element();
  racine.envoyer('pointerdown', { target: el });
  h.avancer(20);
  racine.envoyer('pointerup', { target: el });
  assert.equal(el.getAttribute('data-appui'), 'presse');
  h.avancer(90);
  assert.equal(el.getAttribute('data-appui'), 'relache');
  h.avancer(APPUI_SORTIE + 50);
  assert.equal(el.getAttribute('data-appui'), null);
});

test('v13 · appui : un doigt qui bouge de plus de 10 px (un défilement) ou qu\'iOS reprend (pointercancel) n\'enfonce rien', () => {
  const { racine, h } = monter();
  const el = element();
  racine.envoyer('pointerdown', { target: el });
  racine.envoyer('pointermove', { target: el, clientY: 100 + APPUI_SEUIL });
  h.avancer(5);
  assert.equal(el.getAttribute('data-appui'), null, 'à 10 px, encore un toucher');
  racine.envoyer('pointermove', { target: el, clientY: 100 + APPUI_SEUIL + 1 });
  h.avancer(200);
  assert.equal(el.getAttribute('data-appui'), null);
  racine.envoyer('pointerup', { target: el, clientY: 120 });
  h.avancer(200);
  assert.equal(el.getAttribute('data-appui'), null);
  // Enfoncé, puis le défilement d'iOS prend le geste : il revient.
  racine.envoyer('pointerdown', { target: el });
  h.avancer(APPUI_DELAI);
  assert.equal(el.getAttribute('data-appui'), 'presse');
  racine.envoyer('pointercancel', { target: el });
  assert.equal(el.getAttribute('data-appui'), 'relache');
  h.avancer(APPUI_SORTIE + 50);
  assert.equal(el.getAttribute('data-appui'), null);
});

test('v13 · appui : ni la souris, ni un second doigt, ni un élément exclu (écrans de l\'émotion, roue, désactivé), ni ce qui ne s\'appuie pas', () => {
  const { racine, h } = monter();
  const cas = [
    ['la souris', element(), { pointerType: 'mouse' }],
    ['un second doigt', element(), { isPrimary: false, pointerId: 2 }],
    ['un élément exclu', element({ exclu: true }), {}],
    ['ce qui ne s\'appuie pas', element({ appuyable: false }), {}],
  ];
  for (const [quoi, el, ev] of cas) {
    racine.envoyer('pointerdown', { target: el, ...ev });
    h.avancer(APPUI_DELAI + 20);
    assert.equal(el.getAttribute('data-appui'), null, quoi);
    racine.envoyer('pointerup', { target: el, ...ev });
    assert.equal(el.getAttribute('data-appui'), null, `${quoi}, levé`);
  }
  const exclu = cas[2][1];
  assert.equal(cibleAppui(exclu, racine), null);
  assert.equal(cibleAppui(null, racine), null);
  assert.equal(cibleAppui({}, racine), null);
});

test('v13 · appui : des écouteurs passifs (rien n\'est empêché, le click décide), que la fonction rendue retire', () => {
  const { racine, h, retirer } = monter();
  assert.deepEqual(racine.ecouteurs.map((e) => e.type).sort(), ['pointercancel', 'pointerdown', 'pointermove', 'pointerup']);
  assert.ok(racine.ecouteurs.every((e) => e.options && e.options.passive === true));
  // Retiré pendant un appui : l'élément revient.
  const el = element();
  racine.envoyer('pointerdown', { target: el });
  h.avancer(APPUI_DELAI);
  retirer();
  assert.deepEqual(racine.ecouteurs, []);
  assert.equal(el.getAttribute('data-appui'), 'relache');
  h.avancer(APPUI_SORTIE + 50);
  assert.equal(el.getAttribute('data-appui'), null);
});
