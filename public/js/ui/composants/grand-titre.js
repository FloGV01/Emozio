import { html, useLayoutEffect, useRef } from '../lib.js';

// Le grand titre qui se range (v13, spec §3.4). Le défilement est celui de la fenêtre. Entre 14 et 44 px de défilement, le
// grand titre s'efface ; entre 30 et 48 px, la barre du haut (.barre-haut) passe en verre et montre le titre compact. Les deux
// fondus se croisent sans jamais montrer deux titres pleins (la maquette, docs/design/apple-design). Aucune transition CSS :
// la page lit deux variables, posées sur .app à chaque image où le défilement change.
export const GRAND_DEBUT = 14;
export const GRAND_FIN = 44;
export const BARRE_DEBUT = 30;
export const BARRE_FIN = 48;

const borner = (x) => Math.min(1, Math.max(0, x));
const arrondir = (x) => Math.round(x * 1000) / 1000;

// Pour un défilement en px : `grand`, l'effacement du grand titre (0 visible, 1 effacé) ; `barre`, le verre de la barre et
// son titre compact (0 absents, 1 pleins). Pur, testé par node (tests/unit/grand-titre.test.js).
export function progresTitre(defile) {
  const d = Number.isFinite(defile) ? defile : 0;
  return {
    grand: arrondir(borner((d - GRAND_DEBUT) / (GRAND_FIN - GRAND_DEBUT))),
    barre: arrondir(borner((d - BARRE_DEBUT) / (BARRE_FIN - BARRE_DEBUT))),
  };
}

// Écoute le défilement (écouteur passif, une mesure par image au plus) et écrit sur .app : --p-grand-titre (l'effacement du
// grand titre), --p-titre (le verre de la barre, 0 à 1) et data-titre-replie (la barre pleine : sur un onglet, elle prend
// alors les touchers ; avant, ils passent au grand titre qu'elle recouvre). `refTitre` : le h1 de l'écran ; le hook ne fait
// rien sans lui. Tout est retiré quand l'écran part.
export function useGrandTitre(refTitre) {
  useLayoutEffect(() => {
    const titre = refTitre.current;
    const app = titre && titre.closest('.app');
    if (!app) return undefined;
    let image = null;
    let dernier = '';
    const ecrire = () => {
      image = null;
      const { grand, barre } = progresTitre(window.scrollY);
      const cle = `${grand}|${barre}`;
      if (cle === dernier) return;
      dernier = cle;
      app.style.setProperty('--p-grand-titre', String(grand));
      app.style.setProperty('--p-titre', String(barre));
      app.toggleAttribute('data-titre-replie', barre >= 1);
    };
    const demander = () => { if (image === null) image = requestAnimationFrame(ecrire); };
    ecrire();
    window.addEventListener('scroll', demander, { passive: true });
    window.addEventListener('resize', demander);
    return () => {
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
