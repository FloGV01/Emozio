// Le mouvement de la v13 (spec §3.5 ; la maquette docs/design/apple-design/maquette.html) : un ressort calculé par sa formule
// exacte, plutôt qu'une boucle image par image. On en tire des images pour l'API Web Animations (animer.js, qui le joue) :
// elles tournent même quand l'app travaille (un changement d'onglet qui monte l'Analyse), et l'on peut arrêter un ressort à
// sa position et à sa vitesse exactes pour en relancer un autre (interruptible). Module pur : ni DOM, ni horloge.
//
// Unités : des px et des secondes, les vitesses en px/s. `reponse` : la période du ressort sans frottement, en secondes ;
// `amorti` : 1 sans rebond (critique), moins de 1 avec un rebond (sous-amorti), plus de 1 plus lent (sur-amorti). Masse 1,
// raideur (2π/réponse)², frottement 2·amorti·(2π/réponse) : les mêmes sens que la maquette et que SwiftUI.

// Les ressorts de l'app : sans rebond par défaut (spec §3.5), 0,8 seulement après un geste qui avait de l'élan. Le pouce
// (segments, onglets) : 0,3 (plan, tâche 3). La feuille : elle s'ouvre, se ferme et revient en place sans rebond, sauf quand
// on l'a lancée (revenirVif). La maquette ouvrait la feuille et faisait glisser le pouce à 0,86, un léger rebond sans geste.
export const RESSORTS = {
  pouce: { reponse: 0.3, amorti: 1 },
  ouvrir: { reponse: 0.42, amorti: 1 },
  fermer: { reponse: 0.34, amorti: 1 },
  revenir: { reponse: 0.36, amorti: 1 },
  revenirVif: { reponse: 0.36, amorti: 0.8 },
};

// Le ressort est arrivé quand il est à moins d'un demi-pixel de sa cible et presque immobile ; jamais plus de 2 s.
const SEUIL_PX = 0.5;
const SEUIL_VITESSE = 5;
const DUREE_MAX = 2;
const PAS = 1 / 240;

// L'écart à la cible et sa vitesse, au temps t (s), d'un ressort parti de l'écart x0 à la vitesse v0.
function mouvement(x0, v0, w, z) {
  if (z < 1) {
    const wd = w * Math.sqrt(1 - z * z);
    const b = (v0 + z * w * x0) / wd;
    return (t) => {
      const e = Math.exp(-z * w * t);
      const [c, s] = [Math.cos(wd * t), Math.sin(wd * t)];
      return [e * (x0 * c + b * s), e * ((b * wd - z * w * x0) * c - (x0 * wd + z * w * b) * s)];
    };
  }
  if (z === 1) {
    const b = v0 + w * x0;
    return (t) => {
      const e = Math.exp(-w * t);
      return [e * (x0 + b * t), e * (b - w * (x0 + b * t))];
    };
  }
  const r = Math.sqrt(z * z - 1);
  const [r1, r2] = [-w * (z - r), -w * (z + r)];
  const c2 = (v0 - r1 * x0) / (r2 - r1);
  const c1 = x0 - c2;
  return (t) => {
    const [e1, e2] = [Math.exp(r1 * t), Math.exp(r2 * t)];
    return [c1 * e1 + c2 * e2, c1 * r1 * e1 + c2 * r2 * e2];
  };
}

// ressort({ depart, vitesse, cible, reponse, amorti }) → { position(t), vitesse(t), duree } : t et duree en secondes. Passé
// sa durée, il est à la cible exactement, immobile.
export function ressort({ depart, vitesse = 0, cible, reponse = RESSORTS.revenir.reponse, amorti = 1 }) {
  const w = (2 * Math.PI) / reponse;
  const etat = mouvement(depart - cible, vitesse, w, amorti);
  let duree = 0;
  for (let t = 0; t <= DUREE_MAX + 1e-9; t += PAS) {
    const [x, v] = etat(t);
    if (Math.abs(x) >= SEUIL_PX || Math.abs(v) >= SEUIL_VITESSE) duree = Math.min(DUREE_MAX, t + PAS);
  }
  return {
    duree,
    position: (t) => (t >= duree ? cible : cible + etat(t)[0]),
    vitesse: (t) => (t >= duree ? 0 : etat(t)[1]),
  };
}

// Les positions du ressort à n + 1 instants régulièrement espacés de sa durée : { offset (0 à 1), position }. La dernière est
// la cible exactement. Sans durée (déjà arrivé), deux images à la cible.
export function echantillons(opts, n = 60) {
  const r = ressort(opts);
  if (!r.duree) return [{ offset: 0, position: opts.cible }, { offset: 1, position: opts.cible }];
  return Array.from({ length: n + 1 }, (_, i) => ({ offset: i / n, position: i === n ? opts.cible : r.position((i / n) * r.duree) }));
}

// La position affichée à l'avancée p (0 à 1) : entre deux images d'echantillons, le navigateur interpole en ligne droite
// (easing linear). Un ressort arrêté en route rend celle-ci, pas celle de sa formule, qui s'en écarte jusqu'à 2,45 px au départ
// d'une ouverture : la feuille rattrapée au doigt ne saute pas.
export function interpoler(images, p) {
  const n = images.length - 1;
  const q = Math.min(1, Math.max(0, p)) * n;
  const i = Math.floor(q);
  const f = q - i;
  return i >= n || f === 0 ? images[Math.min(i, n)].position : images[i].position + (images[i + 1].position - images[i].position) * f;
}

// Un nombre de px pour une transformation : trois décimales, jamais d'écriture en exposant.
export const px = (p) => `${Math.round(p * 1000) / 1000}px`;

// Les images d'un ressort pour element.animate : { offset, transform }, une translation sur l'axe x (par défaut) ou y.
export function imagesRessort(opts, n = 60) {
  const axe = opts.axe === 'y' ? 'Y' : 'X';
  return echantillons(opts, n).map(({ offset, position }) => ({ offset, transform: `translate${axe}(${px(position)})` }));
}

// Où un geste allait (px), d'après sa vitesse au lâcher (px/s) : la décélération d'iOS, d = 0,998 par ms.
export const projeter = (v, d = 0.998) => ((v / 1000) * d) / (1 - d);

// L'élastique : un dépassement o (px) au-delà d'une limite, freiné ; borné par la dimension `dim`, de même signe que o.
export const elastique = (o, dim, c = 0.55) => (o * dim * c) / (dim + c * Math.abs(o));
// Son inverse exact : le dépassement (px) que l'élastique affiche à la position y, de même signe. Une feuille rattrapée pendant
// qu'elle revient repart de là : sinon l'élastique freinait une seconde fois la position affichée, et elle sautait. L'élastique
// n'atteint jamais `dim` ; une position qui y serait (la feuille raccourcie entre-temps) est ramenée juste avant.
export const inverseElastique = (y, dim, c = 0.55) => {
  const a = Math.min(Math.abs(y), dim * 0.999);
  return (Math.sign(y) * a * dim) / (c * (dim - a));
};

// La vitesse au lâcher (px/s), d'après les mesures [[instant en ms, position en px], …] prises pendant le geste : sur les
// `fenetre` dernières ms. Moins de deux mesures récentes (le doigt est resté immobile avant de se lever) : 0, sinon une
// pause avant de lâcher fermerait la feuille (le défaut de la maquette, qui prenait alors la plus vieille mesure).
export function vitesseAuLacher(mesures, maintenant, fenetre = 90) {
  const recentes = mesures.filter(([t]) => maintenant - t < fenetre);
  if (recentes.length < 2) return 0;
  const [[ta, a], [tb, b]] = [recentes[0], recentes[recentes.length - 1]];
  return tb > ta ? ((b - a) / (tb - ta)) * 1000 : 0;
}

// Au lâcher d'une feuille tirée vers le bas de `y` px (négatif : vers le haut, dans l'élastique) à la vitesse `vitesse` :
// elle se ferme si là où le geste allait dépasse `seuil` de sa hauteur ; sinon elle revient, avec un rebond seulement si le
// geste avait de l'élan (plus de 300 px/s). `tire` : le chemin du doigt de haut en bas depuis qu'il s'est posé (px) ; moins de
// TIRAGE_MIN, ce n'était pas un tirage (un toucher, un glissement de côté) : elle revient, même rattrapée basse pendant
// qu'elle s'ouvrait (elle reprend alors sa course).
export const TIRAGE_MIN = 10;
export function issueDuLacher({ y, vitesse, hauteur, seuil = 0.5, tire = Infinity }) {
  if (Math.abs(tire) < TIRAGE_MIN) return { fermer: false, ressort: RESSORTS.revenir };
  if (Math.max(0, y) + projeter(vitesse) > seuil * hauteur) return { fermer: true, ressort: RESSORTS.fermer };
  return { fermer: false, ressort: Math.abs(vitesse) > 300 ? RESSORTS.revenirVif : RESSORTS.revenir };
}
