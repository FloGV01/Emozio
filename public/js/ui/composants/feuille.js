// Feuille posée en bas, par-dessus l'écran en cours, sans navigation : on ne perd pas sa place (Mon plan, une
// fiche liée en consultation, « En parler au rendez-vous »). Même schéma que Confirmation : focus sur le titre,
// Échap, Fermer et un toucher hors de la feuille la ferment, et le focus revient à l'origine
// (retourFocus : Safari ne donne pas le focus à un bouton touché).
//
// v13 (spec §3.5) : elle s'ouvre au ressort, et se tire au doigt, depuis sa poignée et sa tête (depuis toute la feuille si
// son contenu ne défile pas) : elle suit le doigt 1:1 vers le bas, là où on l'a prise ; vers le haut, un élastique la
// retient. Au lâcher, l'élan du geste est projeté (ressort.js) : là où il allait, au-delà de la moitié de sa hauteur, elle se
// ferme ; sinon elle revient, avec un rebond seulement si le geste avait de l'élan. On la rattrape en route, là où elle
// est à l'écran ; un doigt qui n'a pas tiré (moins de 10 px de haut en bas : un toucher, un glissement de côté) ne la ferme
// jamais, même rattrapée basse pendant qu'elle s'ouvre : elle reprend sa course. Son contenu qui arrive en route (Mon plan,
// lu dans la base) ne la fait pas bondir : son haut reste où il est. Le voile s'éclaircit à mesure qu'elle descend. Toute
// fermeture (Fermer, Échap, le voile, le geste) est animée ici, puis appelle surFermer : les appelants la démontent comme
// avant, sans rien savoir du mouvement. Pendant sa sortie, la feuille est inerte et le voile garde les touchers, même ceux
// sur la feuille encore visible : rien ne s'y touche, et rien ne traverse jusqu'à l'écran dessous (son toucher rappelle
// fermer, qui ne fait rien de plus).
// « Réduire les animations » : ni ressort ni élan ; elle s'ouvre et se ferme en fondu court (l'opacité seule, sans
// glisser), et revient d'un coup au lâcher ; tirée, elle suit toujours le doigt.
import { html, useEffect, useLayoutEffect, useRef } from '../lib.js';
import { Icones } from '../icones.js';
import { RESSORTS, elastique, inverseElastique, issueDuLacher, px, vitesseAuLacher } from '../ressort.js';
import { jouerFondu, jouerRessort, mouvementReduit } from '../animer.js';

// La feuille cachée est 16 px plus bas que sa hauteur (son ombre ne dépasse pas) ; ce qu'on touche sans tirer.
const MARGE_CACHEE = 16;
const NON_TIRABLES = 'button, a, input, textarea, select, label, [contenteditable]:not([contenteditable="false"]), [role="button"]';
// Le chemin du doigt qui tient la feuille à la position y : le même vers le bas (1:1) ; au-dessus de sa place, celui que
// l'élastique a freiné pour l'y mettre (surBouger le freine de nouveau).
const cheminDuDoigt = (y, h) => (y < 0 ? inverseElastique(y, h) : y);

export function Feuille({ titre, idTitre, surFermer, retourFocus, children }) {
  const tete = useRef(null);
  const voile = useRef(null);
  const fond = useRef(null);
  const feuille = useRef(null);
  // Ce qui bouge, hors de Preact : la position (px vers le bas), la hauteur de la course, le ressort en cours et où il va
  // (vers : { cible, ressort }), le fondu en cours (« Réduire les animations »), le doigt.
  const etat = useRef({ y: 0, h: 0, ressort: null, vers: null, fondu: null, sortie: false, doigt: null, monte: true });
  const fermerApres = useRef(surFermer);
  fermerApres.current = surFermer;

  const poser = (y) => {
    const e = etat.current;
    e.y = y;
    if (feuille.current) feuille.current.style.transform = y ? `translateY(${px(y)})` : '';
    if (fond.current) fond.current.style.opacity = y > 0 && e.h ? String(Math.max(0, Math.min(1, 1 - y / e.h))) : '';
  };
  const course = () => (feuille.current ? feuille.current.offsetHeight + MARGE_CACHEE : 0);
  // Arrête ce qui bouge, là où c'est affiché ; rend la vitesse du ressort arrêté (0 sans ressort).
  const arreter = () => {
    const e = etat.current;
    if (e.fondu) { e.fondu.arreter(); e.fondu = null; }
    if (!e.ressort) return 0;
    const { x, v } = e.ressort.arreter();
    e.y = x;
    e.ressort = null;
    return v;
  };
  // Le fondu court, la feuille et son voile ensemble (« Réduire les animations »).
  const fondre = (opts) => {
    const e = etat.current;
    const jeu = jouerFondu([feuille.current, fond.current].filter(Boolean), opts);
    e.fondu = jeu;
    return jeu.fini.then((fini) => { if (e.fondu === jeu) e.fondu = null; return fini; });
  };
  // Un ressort de la position affichée vers `cible`, la feuille et son voile ensemble.
  const lancer = (cible, vitesse, ressort) => {
    const e = etat.current;
    const h = e.h || 1;
    const jeu = jouerRessort({ depart: e.y, vitesse, cible, axe: 'y', ...ressort }, [
      { el: feuille.current, images: (p) => ({ transform: `translateY(${px(p)})` }) },
      { el: fond.current, images: (p) => ({ opacity: String(Math.max(0, Math.min(1, 1 - Math.max(0, p) / h))) }) },
    ]);
    e.ressort = jeu;
    e.vers = { cible, ressort };
    return jeu.fini.then((fini) => {
      if (e.ressort === jeu) e.ressort = null;
      if (fini) poser(cible);
      return fini;
    });
  };
  const fermer = (vitesse = 0) => {
    const e = etat.current;
    if (e.sortie || !e.monte) return;
    e.sortie = true;
    e.doigt = null;
    if (voile.current) voile.current.setAttribute('data-sortie', '');
    if (feuille.current) feuille.current.inert = true;
    arreter();
    if (mouvementReduit()) { fondre({ vers: 0 }).then((fini) => { if (fini && e.monte) fermerApres.current(); }); return; }
    e.h = course();
    lancer(e.h, vitesse, RESSORTS.fermer).then((fini) => { if (fini && e.monte) fermerApres.current(); });
  };

  // L'ouverture : de sous l'écran à sa place, avant la première image (en fondu avec « Réduire les animations »).
  useLayoutEffect(() => {
    const e = etat.current;
    if (!feuille.current) return;
    if (mouvementReduit()) { fondre({ de: 0, vers: 1 }); return; }
    e.h = course();
    poser(e.h);
    lancer(0, 0, RESSORTS.ouvrir);
  }, []);
  // Toute la feuille se tire quand son contenu ne défile pas : le toucher y est alors entier pour elle (touch-action: none,
  // posé avant le toucher, comme iOS le veut), revu quand sa taille ou son contenu change (Mon plan arrive après l'ouverture).
  // Sa hauteur qui change en route (Mon plan, lu dans la base pendant qu'elle s'ouvre) : posée en bas, elle grandirait d'un
  // coup vers le haut. Son haut reste où il est (elle descend d'autant), et elle reprend sa course de là, à sa vitesse ; tenue
  // au doigt, elle le suit de là (`prise` repart du chemin du doigt qui l'y met : au-dessus de sa place, ce n'est pas sa
  // position), et ce qu'elle a pris de hauteur ne compte pas dans le tirage (`ajout`). Au repos ou en sortie, rien ne change.
  useLayoutEffect(() => {
    const f = feuille.current;
    if (!f) return undefined;
    let hauteur = f.offsetHeight;
    const suivre = () => {
      const e = etat.current;
      const ecart = f.offsetHeight - hauteur;
      hauteur = f.offsetHeight;
      if (!ecart || e.sortie || !e.monte) return;
      if (e.doigt) {
        const avant = cheminDuDoigt(e.y, e.h);
        e.h = course();
        e.doigt.ajout += ecart;
        e.doigt.prise += avant - cheminDuDoigt(e.y + ecart, e.h);
        e.doigt.mesures = e.doigt.mesures.map(([t, y]) => [t, y + ecart]);
        poser(e.y + ecart);
        return;
      }
      if (!e.ressort || !e.vers) return;
      const { cible, ressort } = e.vers;
      const vitesse = arreter();
      e.h = course();
      poser(e.y + ecart);
      lancer(cible, vitesse, ressort);
    };
    const revoir = () => {
      f.toggleAttribute('data-fixe', f.scrollHeight <= f.clientHeight + 1);
      suivre();
    };
    revoir();
    const taille = typeof ResizeObserver === 'function' ? new ResizeObserver(revoir) : null;
    const contenu = typeof MutationObserver === 'function' ? new MutationObserver(revoir) : null;
    if (taille) taille.observe(f);
    if (contenu) contenu.observe(f, { childList: true, subtree: true, characterData: true });
    return () => { if (taille) taille.disconnect(); if (contenu) contenu.disconnect(); };
  }, []);

  useEffect(() => {
    const e = etat.current;
    const precedent = document.activeElement;
    if (tete.current) tete.current.focus();
    const touche = (ev) => { if (ev.key === 'Escape') fermer(0); };
    document.addEventListener('keydown', touche);
    return () => {
      e.monte = false;
      if (e.ressort) e.ressort.arreter();
      if (e.fondu) e.fondu.arreter();
      document.removeEventListener('keydown', touche);
      const cible = (retourFocus && retourFocus.current) || precedent;
      if (cible && cible.focus) cible.focus();
    };
  }, []);

  // Le tirage. La poignée et la tête le prennent toujours (touch-action: none) ; le reste de la feuille, seulement si son
  // contenu ne défile pas (sinon, c'est le défilement d'iOS qui le prend).
  const peutTirer = (ev) => {
    const f = feuille.current;
    if (!f || etat.current.sortie || !ev.isPrimary || ev.button > 0) return false;
    if (ev.target.closest(NON_TIRABLES)) return false;
    return Boolean(ev.target.closest('.poignee, .feuille-tete')) || f.scrollHeight <= f.clientHeight + 1;
  };
  const surPoser = (ev) => {
    if (!peutTirer(ev)) return;
    const e = etat.current;
    // Rattrapée en route : là où elle est à l'écran, au-dessus de sa place comprise (le retour de l'élastique).
    arreter();
    e.h = course();
    // `chemin` : le plus long trajet du doigt de haut en bas depuis qu'il s'est posé ; sous 10 px, ce n'est pas un tirage.
    // `ajout` : ce que la feuille a pris de hauteur sous le doigt (son contenu arrivé), dont elle est descendue sans être tirée.
    e.doigt = { id: ev.pointerId, prise: ev.clientY - cheminDuDoigt(e.y, e.h), depart: ev.clientY, chemin: 0, ajout: 0, mesures: [[ev.timeStamp, e.y]] };
    // Un pointeur simulé (les tests) ou déjà levé ne se capture pas : la feuille suit quand même ce qui lui arrive.
    try { feuille.current.setPointerCapture(ev.pointerId); } catch { /* rien à capturer */ }
  };
  const surBouger = (ev) => {
    const e = etat.current;
    if (!e.doigt || ev.pointerId !== e.doigt.id) return;
    const brut = ev.clientY - e.doigt.prise;
    e.doigt.chemin = Math.max(e.doigt.chemin, Math.abs(ev.clientY - e.doigt.depart));
    poser(brut >= 0 ? brut : elastique(brut, e.h));
    e.doigt.mesures.push([ev.timeStamp, e.y]);
    if (e.doigt.mesures.length > 12) e.doigt.mesures.shift();
  };
  const surLever = (ev, annule = false) => {
    const e = etat.current;
    if (!e.doigt || ev.pointerId !== e.doigt.id) return;
    const vitesse = annule ? 0 : vitesseAuLacher(e.doigt.mesures, ev.timeStamp);
    const { chemin: tire, ajout } = e.doigt;
    e.doigt = null;
    // Un toucher qui n'a pas tiré (posé puis levé, ou parti de côté) la laisse aller où elle allait : ouverte.
    const issue = issueDuLacher({ y: e.y - ajout, vitesse, hauteur: e.h, tire });
    if (issue.fermer) { fermer(vitesse); return; }
    if (mouvementReduit()) { poser(0); return; }
    if (e.y !== 0) lancer(0, vitesse, issue.ressort);
  };

  // Un toucher sur le voile (hors de la feuille) la ferme.
  return html`<div class="voile voile-feuille" ref=${voile} onClick=${(ev) => { if (!ev.target.closest('.feuille')) fermer(0); }}>
    <div class="voile-fond" ref=${fond} aria-hidden="true"></div>
    <section class="feuille" role="dialog" aria-modal="true" aria-labelledby=${idTitre} ref=${feuille}
      onPointerDown=${surPoser} onPointerMove=${surBouger} onPointerUp=${(ev) => surLever(ev)} onPointerCancel=${(ev) => surLever(ev, true)}>
      <div class="poignee" aria-hidden="true"></div>
      <div class="feuille-tete">
        <h2 class="titre-carte" id=${idTitre} tabindex="-1" ref=${tete}>${titre}</h2>
        <button type="button" class="fermer btn-lien" onClick=${() => fermer(0)}>${Icones.fermer({ trait: 2 })}Fermer</button>
      </div>
      ${children}
    </section>
  </div>`;
}
