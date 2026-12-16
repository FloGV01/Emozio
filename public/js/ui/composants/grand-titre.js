import { html, useLayoutEffect, useRef } from '../lib.js';

// Le grand titre qui se range (v13, spec §3.4). Le défilement est celui de la fenêtre. Entre 14 et 44 px de défilement, le
// grand titre s'efface ; entre 30 et 48 px, la barre du haut (.barre-haut) passe en verre et montre le titre compact. Les deux
// fondus se croisent sans jamais montrer deux titres pleins (la maquette, docs/design/apple-design). Quand le titre compact se
// tait (le très grand texte sur un écran poussé), le grand titre ne s'efface pas : un titre se voit toujours. Aucune
// transition CSS : la page lit deux variables, posées sur .app à chaque image où le défilement change.
export const GRAND_DEBUT = 14;
export const GRAND_FIN = 44;
export const BARRE_DEBUT = 30;
export const BARRE_FIN = 48;

const borner = (x) => Math.min(1, Math.max(0, x));
const arrondir = (x) => Math.round(x * 1000) / 1000;

// Pour un défilement en px : `grand`, l'effacement du grand titre (0 visible, 1 effacé) ; `barre`, le verre de la barre et
// son titre compact (0 absents, 1 pleins). `max`, le défilement possible de la page (sans lui : une page assez longue).
// Correction de la tâche 5 : une page qui ne défile que de quelques dizaines de pixels (« Tout effacer » en très grand texte,
// 33 px) laissait au bout les deux titres à mi-fondu, le grand titre à 2,08:1 en clair. De 14 à 48 px de défilement
// possible, les quatre seuils se resserrent donc dans [0, max], au même rythme (les fondus se croisent comme avant) : au bout
// de la page, le grand titre est effacé et la barre pleine. Sous 14 px (GRAND_DEBUT, le seuil où le grand titre commençait
// à s'effacer), rien ne bouge et le grand titre reste entier, comme avant cette correction : resserrés, les seuils
// l'effaçaient en 1 à 7 px de poussée, et en très grand texte, où le titre compact d'un écran poussé se tait (composants.css),
// l'écran restait sans titre (seconde relecture de la tâche 5). `compactMuet` : le titre compact se tait (très grand texte,
// moins de 3 em de place dans la barre, composants.css) ; le grand titre ne s'efface alors jamais (`grand` reste à 0) : il
// passe entier sous la barre en verre, comme sur iOS, et un seul titre se voit. Sans cela, au-delà de 14 px de défilement
// possible, l'écran restait sans aucun titre (troisième relecture de la tâche 5 : Après coup, la liste, à 50 px au bout de
// la page, 16 px de défilement possible ; l'Historique à 53 px défilé de 60 px, quand 152 px du grand titre restaient sous la
// barre). La barre, elle, passe en verre comme avant. Pur, testé par node (tests/unit/grand-titre.test.js).
export function progresTitre(defile, max = Infinity, compactMuet = false) {
  const d = Number.isFinite(defile) ? defile : 0;
  const m = Number.isNaN(max) ? Infinity : max;
  if (!(m >= GRAND_DEBUT)) return { grand: 0, barre: 0 };
  const k = Math.min(1, m / BARRE_FIN);
  return {
    grand: compactMuet ? 0 : arrondir(borner((d - GRAND_DEBUT * k) / ((GRAND_FIN - GRAND_DEBUT) * k))),
    barre: arrondir(borner((d - BARRE_DEBUT * k) / ((BARRE_FIN - BARRE_DEBUT) * k))),
  };
}

// Le défilement possible de la fenêtre. La plus grande des deux hauteurs de l'écran : sur iOS, la fenêtre visible
// (innerHeight) peut passer la mise en page (clientHeight) ; compté trop court, le défilement possible ferait finir les
// fondus après le bout de la page.
const defilementMax = () => {
  const racine = document.documentElement;
  return Math.max(0, racine.scrollHeight - Math.max(window.innerHeight, racine.clientHeight));
};

// Le titre compact de l'écran du h1 : la barre du haut est un enfant direct de main, comme l'en-tête qui porte le h1 (entete.js,
// entete-jour.js). Muet : son texte caché (la requête de conteneur de composants.css, moins de 3 em de place), ou sa boîte
// trop étroite pour 3 em (un navigateur sans requêtes de conteneur y montrerait une ellipse seule) ; absent, il ne montre
// rien non plus. Relu à chaque mesure : sa place suit la taille du texte et la largeur de l'écran.
const compactMuet = (titre) => {
  let compact = null;
  for (let el = titre.parentElement; el && !compact; el = el.parentElement) compact = el.querySelector(':scope > .barre-haut > .titre-compact');
  if (!compact) return true;
  const texte = compact.firstElementChild;
  if (texte && getComputedStyle(texte).display === 'none') return true;
  return compact.getBoundingClientRect().width <= 3 * parseFloat(getComputedStyle(compact).fontSize);
};

// Écoute le défilement (écouteur passif, une mesure par image au plus) et écrit sur .app : --p-grand-titre (l'effacement du
// grand titre), --p-titre (le verre de la barre, 0 à 1) et data-titre-replie (la barre pleine : sur un onglet, elle prend
// alors les touchers ; avant, ils passent au grand titre qu'elle recouvre). `refTitre` : le h1 de l'écran ; le hook ne fait
// rien sans lui. Tout est retiré quand l'écran part.
// Le défilement possible se relit à chaque mesure, et la mesure se refait quand il peut changer sans défilement : la taille
// du texte (un ResizeObserver sur le h1, dont la taille la suit, y compris réglée depuis le Centre de contrôle, sans
// `resize`) et le contenu (un MutationObserver sur .app : la base lue après le premier rendu, une liste qui s'allonge). Jamais
// d'observateur de taille sur body ni html (geste-retour.js, contre-relecture de la v11 : « ResizeObserver loop »). Les
// changements d'attributs de .app lui-même (ceux qu'écrit ce hook) ne comptent pas.
export function useGrandTitre(refTitre) {
  useLayoutEffect(() => {
    const titre = refTitre.current;
    const app = titre && titre.closest('.app');
    if (!app) return undefined;
    let image = null;
    let dernier = '';
    const ecrire = () => {
      image = null;
      const { grand, barre } = progresTitre(window.scrollY, defilementMax(), compactMuet(titre));
      const cle = `${grand}|${barre}`;
      if (cle === dernier) return;
      dernier = cle;
      app.style.setProperty('--p-grand-titre', String(grand));
      app.style.setProperty('--p-titre', String(barre));
      app.toggleAttribute('data-titre-replie', barre >= 1);
    };
    const demander = () => { if (image === null) image = requestAnimationFrame(ecrire); };
    const taille = typeof ResizeObserver === 'function' ? new ResizeObserver(demander) : null;
    if (taille) taille.observe(titre);
    const contenu = typeof MutationObserver === 'function'
      ? new MutationObserver((notes) => { if (notes.some((n) => !(n.type === 'attributes' && n.target === app))) demander(); })
      : null;
    if (contenu) contenu.observe(app, { childList: true, subtree: true, characterData: true, attributes: true });
    ecrire();
    window.addEventListener('scroll', demander, { passive: true });
    window.addEventListener('resize', demander);
    return () => {
      if (taille) taille.disconnect();
      if (contenu) contenu.disconnect();
      cancelAnimationFrame(image);
      window.removeEventListener('scroll', demander);
      window.removeEventListener('resize', demander);
      app.style.removeProperty('--p-grand-titre');
      app.style.removeProperty('--p-titre');
      app.removeAttribute('data-titre-replie');
    };
  }, []);
}

// La barre du haut : collée en haut (sous le bandeau « Nouvelle version prête » quand il est là), bord à bord, zone sûre
// comprise, 44 px sous elle. Elle porte « ‹ Retour » et le côté droit d'un écran poussé (`children`) et le titre compact,
// caché aux lecteurs d'écran (le h1 garde le nom). Sur un onglet (`flottante`), elle ne prend aucune place : elle passe
// sur le haut de l'écran, transparente tant que le titre n'est pas rangé. Elle reste un enfant direct de main (le sélecteur
// du geste de retour, ecrans.css, et les écrans le supposent) : elle compte donc dans l'écart (gap) de main, que ses marges
// annulent ; cet écart et la marge du haut de main, propres à chaque écran, sont lus ici après chaque rendu (le bandeau
// « Nouvelle version prête » change l'écart d'Aujourd'hui), et posés sur la barre en variables CSS (CSSOM : la CSP refuse
// l'attribut style).
export function BarreHaut({ titre, flottante = false, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const barre = ref.current;
    const parent = barre && barre.parentElement;
    if (!parent) return;
    const s = getComputedStyle(parent);
    const ecart = parseFloat(s.rowGap) || 0;
    const haut = parseFloat(s.paddingTop) || 0;
    if (barre.style.getPropertyValue('--ecart-parent') !== `${ecart}px`) barre.style.setProperty('--ecart-parent', `${ecart}px`);
    if (barre.style.getPropertyValue('--haut-parent') !== `${haut}px`) barre.style.setProperty('--haut-parent', `${haut}px`);
  });
  return html`<div ref=${ref} class=${flottante ? 'barre-haut flottante' : 'barre-haut'}>
    ${children}
    <span class="titre-compact" aria-hidden="true"><span>${titre}</span></span>
  </div>`;
}
