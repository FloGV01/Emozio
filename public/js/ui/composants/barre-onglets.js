import { html, useLayoutEffect, useRef } from '../lib.js';
import { Icones } from '../icones.js';
import { RESSORTS, px } from '../ressort.js';
import { jouerRessort, mouvementReduit } from '../animer.js';

// Barre d'onglets façon iOS (v12, spec §5.4) : l'onglet actif est en --accent-texte, avec son icône pleine et son libellé en
// 600 (composants.css) : la forme dit aussi quel onglet est ouvert, pas la couleur seule. Les autres sont au trait, en
// --text-2. v13 (spec §3.4) : une capsule de verre (64 de haut, rayon 32) qui flotte en bas (.bas-flottant, app.js) ; et
// (§3.5) un pouce neutre (--surface-2, comme la maquette) sous l'onglet actif, qui glisse au ressort vers le nouvel onglet
// (RESSORTS.pouce), joué par l'API Web Animations : il reste fluide pendant que l'écran suivant se monte. Posé sans
// glisser à l'ouverture, au retour d'un parcours (la barre est remontée) et avec « Réduire les animations ».
// v7 : Aujourd'hui · Analyse · Bien-être · Soins · Réglages ; l'Historique rejoint l'Analyse (sa porte). `icone` : la clé de
// l'icône quand elle diffère de l'id (l'icône pleine ajoute « Plein » à la clé).
export const ONGLETS_V1 = [
  { id: 'aujourdhui', libelle: "Aujourd'hui", hash: '#/aujourdhui' },
  { id: 'analyse', libelle: 'Analyse', hash: '#/analyse' },
  { id: 'bien-etre', icone: 'bienEtre', libelle: 'Bien-être', hash: '#/bien-etre' },
  { id: 'soins', libelle: 'Soins', hash: '#/soins' },
  { id: 'reglages', libelle: 'Réglages', hash: '#/reglages' },
];

export function BarreOnglets({ actif, onglets = ONGLETS_V1 }) {
  const nav = useRef(null);
  usePouceOnglets(nav, onglets.findIndex((o) => o.id === actif));
  return html`<nav class="onglets capsule-onglets" aria-label="Navigation principale" ref=${nav}>
    <span class="pouce-onglet" aria-hidden="true"></span>
    ${onglets.map((o) => {
      const cle = o.icone || o.id;
      const estActif = o.id === actif;
      return html`<a class="onglet" href=${o.hash} aria-current=${estActif ? 'page' : null}>
        <span class="onglet-icone">${(estActif ? Icones[`${cle}Plein`] : Icones[cle])({ trait: 1.8 })}</span><span class="onglet-libelle">${o.libelle}</span></a>`;
    })}
  </nav>`;
}

// La place d'un onglet dans la capsule, au demi-pixel près (offsetLeft arrondit au pixel) : l'onglet lui-même ne se transforme
// jamais (à l'appui, seule son icône s'enfonce), sa boîte à l'écran est sa boîte dans la capsule.
function placeOnglet(nav, lien) {
  const [n, l] = [nav.getBoundingClientRect(), lien.getBoundingClientRect()];
  return { x: l.left - n.left - nav.clientLeft, largeur: l.width };
}

function usePouceOnglets(refNav, indice) {
  const etat = useRef({ indice: undefined, jeu: null });
  const placer = (nav, i) => {
    const pouce = nav.querySelector(':scope > .pouce-onglet');
    const lien = nav.querySelectorAll(':scope > .onglet')[i];
    const e = etat.current;
    if (e.jeu) { e.jeu.arreter(); e.jeu = null; }
    pouce.style.visibility = lien ? '' : 'hidden';
    if (!lien) return;
    const { x, largeur } = placeOnglet(nav, lien);
    Object.assign(pouce.style, { transform: `translateX(${px(x)})`, width: px(largeur) });
  };
  useLayoutEffect(() => {
    const nav = refNav.current;
    if (!nav) return undefined;
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => placer(nav, etat.current.indice)) : null;
    if (observer) observer.observe(nav);
    return () => { if (observer) observer.disconnect(); if (etat.current.jeu) etat.current.jeu.arreter(); };
  }, []);
  useLayoutEffect(() => {
    const nav = refNav.current;
    const e = etat.current;
    if (!nav) return;
    const avant = e.indice;
    e.indice = indice;
    if (avant === indice) return;
    const pouce = nav.querySelector(':scope > .pouce-onglet');
    const lien = nav.querySelectorAll(':scope > .onglet')[indice];
    if (avant === undefined || avant < 0 || !lien || mouvementReduit()) { placer(nav, indice); return; }
    const depart = e.jeu ? e.jeu.arreter() : { x: new DOMMatrixReadOnly(getComputedStyle(pouce).transform).m41, v: 0 };
    const { x, largeur } = placeOnglet(nav, lien);
    Object.assign(pouce.style, { width: px(largeur), visibility: '' });
    const jeu = jouerRessort({ depart: depart.x, vitesse: depart.v, cible: x, axe: 'x', ...RESSORTS.pouce },
      [{ el: pouce, images: (p) => ({ transform: `translateX(${px(p)})` }) }]);
    e.jeu = jeu;
    jeu.fini.then((fini) => { if (fini && e.jeu === jeu) e.jeu = null; });
  }, [indice]);
}
