import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ressort, echantillons, interpoler, imagesRessort, projeter, elastique, inverseElastique, vitesseAuLacher, issueDuLacher, RESSORTS } from '../../public/js/ui/ressort.js';

// v13 · le mouvement (spec §3.5, plan tâche 3) : un ressort calculé par sa formule exacte (réponse en secondes, amortissement :
// 1 sans rebond), joué par l'API Web Animations ; l'élan projeté et l'élastique de la feuille tirée au doigt. Le module est pur :
// ni DOM, ni horloge.

// La boucle de la maquette (docs/design/apple-design/maquette.html, ressort()) : des pas de 4 ms au plus (`pas`), une image à
// 60 Hz, arrêtée à moins de 0,25 px et de 4 px/s de la cible. Masse 1, raideur (2π/réponse)², frottement
// 2·amortissement·(2π/réponse).
function boucleMaquette({ depart, vitesse, cible, reponse, amorti }, jusqua, pas = 0.004) {
  const w = (2 * Math.PI) / reponse;
  const [k, c] = [w * w, 2 * amorti * w];
  let [x, v, t] = [depart, vitesse, 0];
  const positions = [[0, x]];
  while (t < jusqua) {
    const dt = 1 / 60;
    const n = Math.max(1, Math.ceil(dt / pas));
    const h = dt / n;
    for (let i = 0; i < n; i++) { v += (-k * (x - cible) - c * v) * h; x += v * h; }
    t += dt;
    if (Math.abs(x - cible) < 0.25 && Math.abs(v) < 4) { x = cible; v = 0; }
    positions.push([t, x]);
  }
  return positions;
}

const CAS = [
  ['critique (ouvrir une feuille)', { depart: 420, vitesse: 0, cible: 0, ...RESSORTS.ouvrir }],
  ['sous-amorti (le ressort .42/.86 de la maquette)', { depart: 420, vitesse: 0, cible: 0, reponse: 0.42, amorti: 0.86 }],
  ['critique (le pouce)', { depart: 0, vitesse: 0, cible: 120, ...RESSORTS.pouce }],
  ['critique avec élan (fermer)', { depart: 60, vitesse: 1500, cible: 420, ...RESSORTS.fermer }],
  ['sous-amorti avec élan (revenir vif)', { depart: 90, vitesse: -800, cible: 0, ...RESSORTS.revenirVif }],
  ['sur-amorti', { depart: 0, vitesse: 0, cible: 200, reponse: 0.4, amorti: 1.6 }],
  ['sur-amorti avec élan contraire', { depart: 0, vitesse: -900, cible: 200, reponse: 0.4, amorti: 1.3 }],
];

// Spec §3.5 : amortissement 1 par défaut, 0,8 seulement après un geste qui avait de l'élan (la maquette ouvrait la feuille et
// faisait glisser le pouce à 0,86 : un léger rebond sans geste, que la spec ne garde pas).
test('v13 · les ressorts nommés : le pouce (réponse 0,3), ouvrir, fermer, revenir, tous sans rebond ; revenir vif (0,8) après un élan seulement', () => {
  assert.deepEqual(RESSORTS, {
    pouce: { reponse: 0.3, amorti: 1 },
    ouvrir: { reponse: 0.42, amorti: 1 },
    fermer: { reponse: 0.34, amorti: 1 },
    revenir: { reponse: 0.36, amorti: 1 },
    revenirVif: { reponse: 0.36, amorti: 0.8 },
  });
});

test('v13 · ressort : au départ, la position et la vitesse données ; à la fin, la cible exactement, à l\'arrêt', () => {
  for (const [nom, o] of CAS) {
    const r = ressort(o);
    assert.ok(Math.abs(r.position(0) - o.depart) < 1e-9, nom);
    assert.ok(Math.abs(r.vitesse(0) - o.vitesse) < 1e-6, `${nom} : vitesse(0) = ${r.vitesse(0)}`);
    assert.ok(r.duree > 0 && r.duree <= 2, `${nom} : ${r.duree} s`);
    assert.equal(r.position(r.duree), o.cible, nom);
    assert.equal(r.vitesse(r.duree), 0, nom);
    assert.equal(r.position(r.duree + 5), o.cible, nom);
    // Juste avant la fin, le ressort est déjà à moins d'un demi-pixel de la cible (la fin n'est pas un saut).
    assert.ok(Math.abs(r.position(r.duree - 1e-6) - o.cible) < 0.5, nom);
  }
  // Déjà arrivé : rien à jouer.
  const immobile = ressort({ depart: 30, vitesse: 0, cible: 30, ...RESSORTS.pouce });
  assert.equal(immobile.duree, 0);
  assert.equal(immobile.position(0), 30);
});

test('v13 · ressort : la vitesse est la dérivée de la position', () => {
  for (const [nom, o] of CAS) {
    const r = ressort(o);
    for (const t of [0.01, 0.05, 0.12, 0.2, 0.3]) {
      if (t + 1e-4 >= r.duree) continue;
      const d = (r.position(t + 1e-5) - r.position(t - 1e-5)) / 2e-5;
      assert.ok(Math.abs(d - r.vitesse(t)) < 0.05, `${nom} à ${t} s : ${d} contre ${r.vitesse(t)}`);
    }
  }
});

test('v13 · ressort : l\'amortissement 1, parti au repos, ne dépasse jamais la cible ; 0,8 la dépasse, puis revient', () => {
  for (const [depart, cible] of [[0, 120], [420, 0], [-30, 250]]) {
    const r = ressort({ depart, vitesse: 0, cible, reponse: 0.3, amorti: 1 });
    for (let t = 0; t <= r.duree; t += 0.002) {
      const p = r.position(t);
      assert.ok(cible > depart ? p <= cible + 1e-9 : p >= cible - 1e-9, `${depart} → ${cible} à ${t} s : ${p}`);
    }
  }
  const vif = ressort({ depart: 90, vitesse: 0, cible: 0, ...RESSORTS.revenirVif });
  let plusBas = Infinity;
  for (let t = 0; t <= vif.duree; t += 0.002) plusBas = Math.min(plusBas, vif.position(t));
  assert.ok(plusBas < -0.5, `le dépassement : ${plusBas}`);
  assert.equal(vif.position(vif.duree), 0);
});

// L'écart avec la boucle de la maquette. La formule est la même physique : contre sa boucle à pas fin (0,1 ms), il reste sous
// 1 px tout du long (mesuré : 0,49 px au plus, l'arrêt à un demi-pixel de la cible). Avec ses propres pas de 4 ms (3,3 ms à
// 60 Hz), la boucle prend sur la formule une avance d'un demi-pas (une erreur d'intégration d'Euler, la sienne) : mesuré
// le 14/12, 0,18 px à 200 ms pour le pouce (0,34 px pour la carte du code, avec le ressort .32/.86 de la maquette), mais
// jusqu'à 6,53 px à 83 ms pour une feuille de 420 px qui s'ouvre (7,06 px avec le ressort .42/.86 de la maquette). Le
// plancher de 1 px du plan ne vaut donc, tout du long, que
// pour la boucle à pas fin ; contre la boucle à 4 ms, il vaut à 200 ms pour le pouce, et l'écart reste sous 8 px partout.
test('v13 · ressort : l\'écart avec la boucle de la maquette reste sous 1 px (à pas fin tout du long, et à 200 ms pour le pouce)', () => {
  for (const [nom, o] of CAS) {
    const r = ressort(o);
    let [fin, quatre] = [0, 0];
    for (const [t, x] of boucleMaquette(o, r.duree + 0.2, 0.0001)) fin = Math.max(fin, Math.abs(r.position(t) - x));
    for (const [t, x] of boucleMaquette(o, r.duree + 0.2)) quatre = Math.max(quatre, Math.abs(r.position(t) - x));
    assert.ok(fin < 1, `${nom}, à pas fin : ${fin.toFixed(3)} px`);
    assert.ok(quatre < 8, `${nom}, à pas de 4 ms : ${quatre.toFixed(3)} px`);
  }
  const pouce = { depart: 0, vitesse: 0, cible: 120, ...RESSORTS.pouce };
  const [t, x] = boucleMaquette(pouce, 0.2).at(-1);
  assert.ok(Math.abs(ressort(pouce).position(t) - x) < 1, `le pouce à ${t.toFixed(3)} s`);
});

test('v13 · echantillons et imagesRessort : n + 1 images de 0 à 1, la première au départ, la dernière à la cible, pour element.animate', () => {
  const o = { depart: 0, vitesse: 0, cible: 120, ...RESSORTS.pouce };
  const r = ressort(o);
  const e = echantillons(o, 60);
  assert.equal(e.length, 61);
  assert.deepEqual([e[0].offset, e[60].offset], [0, 1]);
  assert.deepEqual([e[0].position, e[60].position], [0, 120]);
  assert.ok(Math.abs(e[30].position - r.position(r.duree / 2)) < 1e-9);
  const images = imagesRessort(o, 60);
  assert.equal(images.length, 61);
  assert.deepEqual(images[0], { offset: 0, transform: 'translateX(0px)' });
  assert.deepEqual(images[60], { offset: 1, transform: 'translateX(120px)' });
  assert.deepEqual(imagesRessort({ ...o, axe: 'y' }, 4).map((i) => i.transform.slice(0, 11)), Array(5).fill('translateY('));
  // Aucun « e-7 » ni « NaN » dans une transformation.
  assert.ok(images.every((i) => /^translateX\(-?\d+(\.\d+)?px\)$/.test(i.transform)), images.map((i) => i.transform).join(' '));
  // Rien à jouer : deux images à la cible.
  assert.deepEqual(imagesRessort({ depart: 7, vitesse: 0, cible: 7, ...RESSORTS.pouce }), [{ offset: 0, transform: 'translateX(7px)' }, { offset: 1, transform: 'translateX(7px)' }]);
});

// Arrêté en route, un ressort rend la position affichée, pas celle de sa formule : entre deux images, le navigateur interpole
// en ligne droite, et la formule s'en écarte (0,73 px au plus pour une feuille de 300 px qui s'ouvre). Quand le ressort est une
// translation, animer.js lit même la position sur l'élément (WebKit arrondit l'horloge d'une animation) ; interpoler est le
// repli.
test('v13 · interpoler : la position affichée entre deux images (en ligne droite), exacte sur chaque image, bornée de 0 à 1', () => {
  const o = { depart: 300, vitesse: 0, cible: 0, ...RESSORTS.ouvrir };
  const e = echantillons(o, 60);
  for (const i of [0, 1, 17, 59, 60]) assert.equal(interpoler(e, i / 60), e[i].position);
  const milieu = interpoler(e, 2.5 / 60);
  assert.ok(Math.abs(milieu - (e[2].position + e[3].position) / 2) < 1e-9, String(milieu));
  assert.ok(Math.abs(interpoler(e, 2.25 / 60) - (0.75 * e[2].position + 0.25 * e[3].position)) < 1e-9);
  assert.deepEqual([interpoler(e, -1), interpoler(e, 2)], [300, 0]);
  // L'écart que l'interpolation corrige est bien réel : mesuré, 0,73 px au plus, tôt dans l'ouverture.
  const r = ressort(o);
  const ecart = Math.max(...Array.from({ length: 200 }, (_, k) => Math.abs(interpoler(e, k / 2000) - r.position((k / 2000) * r.duree))));
  assert.ok(ecart > 0.5 && ecart < 1, String(ecart));
  // Rien à jouer : la cible.
  assert.equal(interpoler(echantillons({ depart: 7, vitesse: 0, cible: 7, ...RESSORTS.pouce }), 0.4), 7);
});

test('v13 · projeter : l\'élan d\'un lâcher, (v/1000)·d/(1−d), d = 0,998 ; 1 000 px/s projettent 499 px', () => {
  assert.ok(Math.abs(projeter(1000) - 499) < 1e-9);
  assert.equal(projeter(0), 0);
  assert.ok(Math.abs(projeter(-500) + 249.5) < 1e-9);
  assert.ok(Math.abs(projeter(1000, 0.99) - 99) < 1e-9);
});

test('v13 · elastique : (o·dim·c)/(dim + c·|o|), c = 0,55 ; nul à 0, de même signe, borné par la dimension, toujours moins loin que le doigt', () => {
  assert.equal(elastique(0, 800), 0);
  for (const o of [1, 10, 90, 400, 5000, 1e7]) {
    const e = elastique(o, 800);
    assert.ok(e > 0 && e < o && e < 800, `${o} : ${e}`);
    assert.equal(elastique(-o, 800), -e);
  }
  assert.ok(Math.abs(elastique(100, 320) - (100 * 320 * 0.55) / (320 + 55)) < 1e-9);
  assert.ok(elastique(1e9, 800) > 799);
  // Il croît avec le doigt.
  assert.ok(elastique(200, 800) > elastique(100, 800));
});

// Corrections d'après la relecture finale (17/12) : la feuille rattrapée pendant le retour de l'élastique repart de la position du
// doigt qui donne celle affichée ; sans l'inverse, l'élastique la freinait deux fois (de -48 à -27 px pour 6 px de doigt).
test('v13 · inverseElastique : le dépassement du doigt qui donne la position affichée, l\'inverse exact d\'elastique ; nul à 0, de même signe', () => {
  assert.equal(inverseElastique(0, 800), 0);
  for (const dim of [114, 338, 800]) {
    for (const o of [1, 6, 60, 120, 200, 500, 2000]) {
      assert.ok(Math.abs(inverseElastique(elastique(o, dim), dim) - o) < 1e-6, `${o} px, ${dim} de haut`);
      assert.ok(Math.abs(inverseElastique(elastique(-o, dim), dim) + o) < 1e-6, `${-o} px, ${dim} de haut`);
    }
  }
  // Une position que l'élastique ne peut pas rendre (la feuille a raccourci sous le doigt) : un dépassement fini, de même signe.
  for (const y of [800, 900]) {
    assert.ok(Number.isFinite(inverseElastique(y, 800)) && inverseElastique(y, 800) > 800, `${y}`);
    assert.equal(inverseElastique(-y, 800), -inverseElastique(y, 800));
  }
});

test('v13 · vitesseAuLacher : px/s sur les 90 dernières ms ; moins de deux mesures récentes (une pause avant de lâcher) : 0', () => {
  // Un coup sec : 60 px en 30 ms.
  assert.ok(Math.abs(vitesseAuLacher([[0, 0], [10, 20], [20, 40], [30, 60]], 32) - 2000) < 1e-9);
  // Tiré lentement puis tenu 300 ms : la dernière mesure est vieille.
  assert.equal(vitesseAuLacher([[0, 0], [200, 45], [400, 90]], 700), 0);
  // Une seule mesure récente : 0 (le bug de la maquette, qui prenait la plus vieille à défaut).
  assert.equal(vitesseAuLacher([[0, 0], [100, 50], [500, 90]], 520), 0);
  // Vers le haut : négative. Les mesures plus vieilles que 90 ms ne comptent pas.
  assert.ok(Math.abs(vitesseAuLacher([[0, 300], [400, 100], [450, 80], [480, 50]], 490) + 1000) < 1e-9);
  assert.equal(vitesseAuLacher([], 10), 0);
  // Deux mesures au même instant : pas de division par zéro.
  assert.equal(vitesseAuLacher([[5, 0], [5, 30]], 6), 0);
});

test('v13 · issueDuLacher : fermer si la position plus l\'élan dépasse la moitié de la hauteur ; sinon revenir, vif seulement avec de l\'élan', () => {
  const h = 400;
  // Tirée lentement de 90 px puis tenue : elle reste.
  assert.deepEqual(issueDuLacher({ y: 90, vitesse: 0, hauteur: h }), { fermer: false, ressort: RESSORTS.revenir });
  // Un coup sec de 60 px (2 000 px/s) : elle se ferme.
  assert.deepEqual(issueDuLacher({ y: 60, vitesse: 2000, hauteur: h }), { fermer: true, ressort: RESSORTS.fermer });
  // Tirée au-delà de la moitié, sans élan : elle se ferme.
  assert.equal(issueDuLacher({ y: 210, vitesse: 0, hauteur: h }).fermer, true);
  // Lancée vers le haut depuis 150 px : elle revient, vive.
  assert.deepEqual(issueDuLacher({ y: 150, vitesse: -800, hauteur: h }), { fermer: false, ressort: RESSORTS.revenirVif });
  // Tirée vers le haut (élastique) : elle revient.
  assert.equal(issueDuLacher({ y: -30, vitesse: 0, hauteur: h }).fermer, false);
  // Un petit élan (moins de 300 px/s) ne donne pas de rebond.
  assert.deepEqual(issueDuLacher({ y: 20, vitesse: 250, hauteur: h }).ressort, RESSORTS.revenir);
});

test('v13 · issueDuLacher : un doigt qui n\'a pas tiré (moins de 10 px de haut en bas) ne ferme jamais, même rattrapée basse pendant son ouverture', () => {
  const h = 400;
  // Rattrapée à 380 px pendant qu'elle s'ouvre, puis levée sans bouger (un toucher, un glissement de côté) : elle reprend sa
  // course et s'ouvre.
  assert.deepEqual(issueDuLacher({ y: 380, vitesse: 0, hauteur: h, tire: 0 }), { fermer: false, ressort: RESSORTS.revenir });
  assert.deepEqual(issueDuLacher({ y: 380, vitesse: 900, hauteur: h, tire: 9.9 }), { fermer: false, ressort: RESSORTS.revenir });
  assert.deepEqual(issueDuLacher({ y: 380, vitesse: -900, hauteur: h, tire: -9 }), { fermer: false, ressort: RESSORTS.revenir });
  // Tirée de 10 px ou plus : la règle de toujours (la position plus l'élan).
  assert.equal(issueDuLacher({ y: 390, vitesse: 0, hauteur: h, tire: 10 }).fermer, true);
  assert.equal(issueDuLacher({ y: 60, vitesse: 2000, hauteur: h, tire: 60 }).fermer, true);
  assert.equal(issueDuLacher({ y: 90, vitesse: 0, hauteur: h, tire: 90 }).fermer, false);
  // Sans le dire : un tirage (les appels d'avant).
  assert.equal(issueDuLacher({ y: 390, vitesse: 0, hauteur: h }).fermer, true);
});

test('v13 · ressort.js est pur : ni document, ni window, ni horloge, ni image (performance, requestAnimationFrame, Date)', () => {
  const source = readFileSync(new URL('../../public/js/ui/ressort.js', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  for (const mot of ['document', 'window', 'performance', 'requestAnimationFrame', 'Date', 'setTimeout', 'matchMedia', 'import ']) {
    assert.ok(!new RegExp(`\\b${mot.trim()}\\b`).test(source), mot);
  }
});
