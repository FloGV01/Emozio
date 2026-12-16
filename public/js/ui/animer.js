// Jouer un ressort (ressort.js) par l'API Web Animations (v13, spec §3.5) : des images échantillonnées de sa formule, à vitesse
// constante entre elles. Elles tournent même quand l'app travaille (un changement d'onglet qui monte l'Analyse), et les
// contrôles les voient (getAnimations). Un ressort s'arrête à sa position et à sa vitesse exactes, au temps écoulé, pour en
// relancer un autre de là (interruptible). « Réduire les animations » : rien ne bouge, la fin est posée d'un coup ; là où il
// faut voir quelque chose arriver ou partir (la feuille), un fondu court le remplace (jouerFondu).
import { ressort, echantillons, interpoler } from './ressort.js';

export const mouvementReduit = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// Le fondu court de « Réduire les animations » (spec §3.5) : l'opacité seule, de `de` (à défaut, l'opacité affichée de chaque
// élément) à `vers`, en `duree` ms ; rien ne glisse ni ne change de taille. Rend { arreter, fini } comme jouerRessort : fini
// est vrai si le fondu est allé au bout. Arrêté ou au bout, l'opacité de la fin est posée en style (rien ne reste « en avant »
// sur l'élément).
export const DUREE_FONDU = 200;
export function jouerFondu(elements, { de, vers, duree = DUREE_FONDU }) {
  const finir = () => elements.forEach((el) => { el.style.opacity = vers === 1 ? '' : String(vers); });
  const animations = elements.map((el) => {
    const depart = de === undefined ? Number(getComputedStyle(el).opacity) : de;
    return el.animate([{ opacity: depart }, { opacity: vers }], { duration: duree, easing: 'ease-out', fill: 'forwards' });
  });
  let arrete = false;
  const fini = Promise.all(animations.map((a) => a.finished)).then(() => {
    if (arrete) return false;
    arrete = true;
    finir();
    animations.forEach((a) => a.cancel());
    return true;
  }, () => false);
  return {
    arreter() {
      if (arrete) return;
      arrete = true;
      finir();
      animations.forEach((a) => a.cancel());
    },
    fini,
  };
}

// Les propriétés d'une image, posées sur l'élément lui-même (style en ligne, par le CSSOM : la CSP n'en dit rien).
const poser = (el, proprietes) => { for (const [cle, valeur] of Object.entries(proprietes)) el.style[cle] = valeur; };

// La translation affichée d'un élément sur l'axe 'x' ou 'y' (null si elle ne se lit pas).
function translationAffichee(el, axe) {
  try {
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    return axe === 'y' ? m.m42 : m.m41;
  } catch {
    return null;
  }
}

// opts : { depart, vitesse, cible, reponse, amorti, axe } (ressort.js). pistes : [{ el, images: (position) => propriétés CSS }],
// jouées ensemble, sur la même horloge (le pouce et ses libellés, la feuille et son voile). Rend { arreter, fini } :
// arreter() fige tout à la position affichée et rend { x, v } ; fini : une promesse, vraie si le ressort est allé au bout.
// `axe` ('x' ou 'y') : la première piste est une translation de la position sur cet axe ; arrêtée, elle est lue sur l'élément,
// exactement ce que l'œil voit (WebKit arrondit l'horloge d'une animation : mesuré, jusqu'à 2 ms et 1 px d'écart). Sans
// axe, la position affichée est l'interpolation des images (interpoler).
export function jouerRessort(opts, pistes, n = 60) {
  const finir = (x) => pistes.forEach(({ el, images }) => poser(el, images(x)));
  if (mouvementReduit()) {
    finir(opts.cible);
    return { arreter: () => ({ x: opts.cible, v: 0 }), fini: Promise.resolve(true) };
  }
  const r = ressort(opts);
  const images = echantillons(opts, n);
  const animations = pistes.map(({ el, images: proprietes }) => el.animate(images.map(({ offset, position }) => ({ offset, ...proprietes(position) })),
    { duration: Math.max(1, r.duree * 1000), easing: 'linear', fill: 'forwards' }));
  let arrete = false;
  // Au bout : la fin posée en style, puis les animations retirées (rien ne reste « en avant » sur l'élément).
  const fini = Promise.all(animations.map((a) => a.finished)).then(() => {
    if (arrete) return false;
    arrete = true;
    finir(opts.cible);
    animations.forEach((a) => a.cancel());
    return true;
  }, () => false);
  return {
    arreter() {
      if (arrete) return { x: opts.cible, v: 0 };
      arrete = true;
      // La position affichée, la vitesse de la formule.
      const t = (Number(animations[0] && animations[0].currentTime) || 0) / 1000;
      const lue = opts.axe && pistes[0] ? translationAffichee(pistes[0].el, opts.axe) : null;
      const [x, v] = [Number.isFinite(lue) ? lue : interpoler(images, r.duree ? t / r.duree : 1), r.vitesse(t)];
      finir(x);
      animations.forEach((a) => a.cancel());
      return { x, v };
    },
    fini,
  };
}
