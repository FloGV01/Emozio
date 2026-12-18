// Le retour à l'appui (v13, spec §3.5 et §2.1 j) : sous le doigt, un bouton s'enfonce un peu (0,955), puis revient. Un seul
// jeu d'écouteurs passifs, posé une fois sur la racine de l'app (main.js), plutôt que :active : sur l'iPhone, :active ne
// répond qu'avec un écouteur touchstart, et il ferait pulser les pastilles d'Aujourd'hui au début de chaque défilement.
// L'enfoncement n'est posé qu'après APPUI_DELAI ms (un défilement commence avant), annulé si le doigt bouge de plus de
// APPUI_SEUIL px ou si iOS prend le geste (pointercancel) ; un toucher plus bref a quand même le sien. Rien n'est empêché :
// le click décide toujours, au lâcher. Le CSS fait le reste (composants.css, [data-appui]) : « presse », 90 ms pour
// s'enfoncer ; « relache », 450 ms pour revenir. Seulement au doigt (et au stylet), jamais à la souris. Jamais dans les
// écrans de l'émotion (.moment-plein : rien n'y change de taille), ni sur la valeur d'une roue (sa largeur est mesurée à
// l'écran, roue-choix.js), ni sur un bouton désactivé.
export const APPUI_DELAI = 60;
export const APPUI_SEUIL = 10;
export const APPUI_SORTIE = 450;
// Une pression trop brève pour être vue (levé avant le délai) dure au moins le temps de s'enfoncer.
const APPUI_BREF = 90;

export const APPUYABLES = [
  '.pastille', '.segmente > button', '.btn', '.pilule', '.action-bande', '.fab', '.onglet', '.ligne-carte', '.repli-tete',
  '.bouton-lecture', '.boite-pied button', '.nav-jour', '.feuille-tete .fermer',
].join(', ');
const EXCLUS = '.moment-plein, .roue-valeur, [disabled], [aria-disabled="true"]';

// L'élément appuyable sous le doigt, ou null.
export function cibleAppui(cible, racine) {
  if (!cible || typeof cible.closest !== 'function') return null;
  const el = cible.closest(APPUYABLES);
  if (!el || (racine && racine.contains && !racine.contains(el)) || el.closest(EXCLUS)) return null;
  return el;
}

// Pose les écouteurs sur `racine` ; rend la fonction qui les retire.
export function brancherAppui(racine, { planifier = (f, ms) => setTimeout(f, ms), annulerPlan = (id) => clearTimeout(id) } = {}) {
  let appui = null; // { id, el, x, y, plan, pose, debut }
  const sorties = new Map();
  const relacher = (el) => {
    el.setAttribute('data-appui', 'relache');
    if (sorties.has(el)) annulerPlan(sorties.get(el));
    sorties.set(el, planifier(() => {
      sorties.delete(el);
      if (el.getAttribute('data-appui') === 'relache') el.removeAttribute('data-appui');
    }, APPUI_SORTIE + 50));
  };
  const enfoncer = (a) => {
    if (sorties.has(a.el)) { annulerPlan(sorties.get(a.el)); sorties.delete(a.el); }
    a.el.setAttribute('data-appui', 'presse');
    a.pose = true;
  };
  const oublier = () => {
    if (!appui) return;
    annulerPlan(appui.plan);
    if (appui.pose) relacher(appui.el);
    appui = null;
  };
  const poser = (e) => {
    oublier();
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    const el = cibleAppui(e.target, racine);
    if (!el) return;
    const a = { id: e.pointerId, el, x: e.clientX, y: e.clientY, pose: false };
    a.plan = planifier(() => { if (appui === a) enfoncer(a); }, APPUI_DELAI);
    appui = a;
  };
  const bouger = (e) => {
    if (!appui || e.pointerId !== appui.id) return;
    if (Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > APPUI_SEUIL) oublier();
  };
  const lever = (e) => {
    if (!appui || e.pointerId !== appui.id) return;
    const a = appui;
    appui = null;
    annulerPlan(a.plan);
    if (a.pose) { relacher(a.el); return; }
    // Levé avant le délai : un toucher bref, qui s'enfonce quand même, le temps de se voir.
    enfoncer(a);
    sorties.set(a.el, planifier(() => { sorties.delete(a.el); relacher(a.el); }, APPUI_BREF));
  };
  const options = { passive: true };
  racine.addEventListener('pointerdown', poser, options);
  racine.addEventListener('pointermove', bouger, options);
  racine.addEventListener('pointerup', lever, options);
  racine.addEventListener('pointercancel', oublier, options);
  return () => {
    oublier();
    racine.removeEventListener('pointerdown', poser, options);
    racine.removeEventListener('pointermove', bouger, options);
    racine.removeEventListener('pointerup', lever, options);
    racine.removeEventListener('pointercancel', oublier, options);
  };
}
