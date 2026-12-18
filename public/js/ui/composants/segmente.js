import { html, useLayoutEffect, useRef } from '../lib.js';
import { libelleChoix } from './coche.js';
import { RESSORTS, px } from '../ressort.js';
import { jouerRessort, mouvementReduit } from '../animer.js';

// Choix sur une ligne (Mal · Moyen · Bien, Oui · Non…). Second toucher = effacer, sauf pour un choix de vue (`sansVide`).
// Choisi : un aplat d'accent, graisse 600 et anneau (v12 : plus de couleur de rubrique ; v13 : plus de coche). La largeur d'un
// bouton ne change pas quand on le choisit (libelleChoix, coche.js).
//
// v13 (spec §3.5, §2.1 c) : un rail (.rail-segmente) qui porte le fond et le contour, et un pouce citron à l'anneau qui glisse
// au ressort d'un choix à l'autre (RESSORTS.pouce : réponse 0,3, sans rebond), interruptible. Au repos, le choix fait se
// peint lui-même (son aplat, son anneau : ce que lisent VoiceOver et les contrôles) ; le pouce ne se montre que le temps de
// glisser, par-dessus les boutons, sans prendre les touchers, avec une copie des libellés dans son aplat (en --sur-accent) :
// en sombre, le libellé du choix ne passe jamais sur le citron dans la couleur du texte, ni sur le rail dans celle de
// l'aplat. Rien ne glisse au premier choix (depuis vide), à l'effacement, ni avec « Réduire les animations ». Quand les
// boutons ne tiennent plus sur une ligne (très grand texte, « petit » et « large » qui passent à la ligne), le rail redevient
// des pilules séparées, sans pouce (data-sans-pouce) : la mise en page est la même dans les deux cas, seul le dessin change.
export function Segmente({ etiquette, options, valeur, surChoix, classe = '', sansVide = false }) {
  const rail = useRef(null);
  usePouceRail(rail, options.findIndex((o) => o.valeur === valeur));
  return html`<div class=${`segmente rail-segmente ${classe}`} role="group" aria-label=${etiquette} ref=${rail}>
    <span class="pouce" aria-hidden="true"><span class="pouce-copie">${options.map((o) => html`<span class="pouce-libelle" data-libelle=${o.libelle}></span>`)}</span></span>
    ${options.map((o) => {
      const choisi = valeur === o.valeur;
      return html`<button type="button" aria-pressed=${choisi ? 'true' : 'false'} aria-label=${`${etiquette} : ${o.libelle}`}
        onClick=${() => surChoix(choisi && !sansVide ? null : o.valeur)}>${libelleChoix(o.libelle)}</button>`;
    })}
  </div>`;
}

// Le pouce d'un rail : `indice` est celui du choix fait (-1 : aucun). Mesures par offsetLeft et offsetWidth (dans le repère
// du rail), que l'enfoncement à l'appui (une transformation) ne fausse pas.
function usePouceRail(refRail, indice) {
  const etat = useRef({ indice: undefined, jeu: null, largeur: 0 });
  // Le glissement en cours s'arrête, le pouce se cache, le choix se peint lui-même.
  const finir = (rail) => {
    const e = etat.current;
    if (e.jeu) { e.jeu.arreter(); e.jeu = null; }
    rail.removeAttribute('data-glisse');
  };
  const boutons = (rail) => [...rail.querySelectorAll(':scope > button')];
  const surUneLigne = (rail) => {
    const bs = boutons(rail);
    const une = bs.every((b) => b.offsetTop === bs[0].offsetTop);
    rail.toggleAttribute('data-sans-pouce', !une);
    return une;
  };

  useLayoutEffect(() => {
    const rail = refRail.current;
    if (!rail) return undefined;
    // Une taille de texte, une largeur d'écran qui changent : plus de glissement en cours, et la forme du rail revue.
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { finir(rail); surUneLigne(rail); }) : null;
    if (observer) observer.observe(rail);
    return () => { if (observer) observer.disconnect(); if (etat.current.jeu) etat.current.jeu.arreter(); };
  }, []);

  useLayoutEffect(() => {
    const rail = refRail.current;
    const e = etat.current;
    if (!rail) return;
    const avant = e.indice;
    e.indice = indice;
    const uneLigne = surUneLigne(rail);
    if (avant === indice) return;
    const bs = boutons(rail);
    if (avant === undefined || avant < 0 || indice < 0 || !uneLigne || mouvementReduit() || !bs[avant] || !bs[indice]) { finir(rail); return; }
    const pouce = rail.querySelector(':scope > .pouce');
    const copie = pouce.querySelector('.pouce-copie');
    const [vers, haut] = [bs[indice], bs[indice].offsetTop];
    // Le départ : là où le pouce est à l'écran s'il glisse encore (rattrapé en route), sinon sous le choix d'avant.
    let depart = { x: bs[avant].offsetLeft, v: 0 };
    let largeur = bs[avant].offsetWidth;
    if (e.jeu) {
      largeur = parseFloat(getComputedStyle(pouce).width) || largeur;
      depart = e.jeu.arreter();
      e.jeu = null;
    }
    // La copie des libellés, à la place de chaque bouton, à sa taille et dans sa police, sa graisse comprise (600 pour le choix
    // fait, 400 pour les autres) : un libellé à cheval sur le bord du pouce ne change que de couleur, pas de graisse.
    [...copie.children].forEach((c, i) => {
      const b = bs[i];
      if (!b) return;
      const s = getComputedStyle(b);
      Object.assign(c.style, {
        left: px(b.offsetLeft), top: px(b.offsetTop - haut), width: px(b.offsetWidth), height: px(b.offsetHeight),
        fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight, letterSpacing: s.letterSpacing,
        paddingLeft: s.paddingLeft, paddingRight: s.paddingRight,
      });
    });
    Object.assign(pouce.style, { top: px(haut), height: px(vers.offsetHeight) });
    const [x1, l1] = [vers.offsetLeft, vers.offsetWidth];
    const x0 = depart.x;
    const largeurA = (p) => (x1 === x0 ? l1 : largeur + ((l1 - largeur) * (p - x0)) / (x1 - x0));
    rail.setAttribute('data-glisse', '');
    const jeu = jouerRessort({ depart: x0, vitesse: depart.v, cible: x1, axe: 'x', ...RESSORTS.pouce }, [
      { el: pouce, images: (p) => ({ transform: `translateX(${px(p)})`, width: px(Math.max(0, largeurA(p))) }) },
      { el: copie, images: (p) => ({ transform: `translateX(${px(-p)})` }) },
    ]);
    e.jeu = jeu;
    jeu.fini.then((fini) => { if (fini && e.jeu === jeu) { e.jeu = null; rail.removeAttribute('data-glisse'); } });
  }, [indice]);
}

const OUI_NON = [{ valeur: true, libelle: 'Oui' }, { valeur: false, libelle: 'Non' }];
// Trois états : vide, Oui, Non.
export function OuiNon({ etiquette, valeur, surChoix }) {
  return html`<${Segmente} etiquette=${etiquette} options=${OUI_NON} valeur=${valeur} surChoix=${surChoix} />`;
}
