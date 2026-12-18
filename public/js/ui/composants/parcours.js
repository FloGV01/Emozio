import { html, useEffect, useLayoutEffect } from '../lib.js';
import { Icones } from '../icones.js';
import { etatApp } from '../../store.js';
import { useGesteRetour } from './geste-retour.js';

// Un écran plein (un parcours, ou les écrans de l'émotion, v9) : tant qu'il est ouvert, la barre d'onglets et le
// bandeau sont masqués (app.js), et le retour sur Aujourd'hui après 30 min ne s'applique pas.
export function usePleinEcran() {
  useEffect(() => {
    etatApp.maj({ parcoursOuvert: true });
    return () => etatApp.maj({ parcoursOuvert: false });
  }, []);
}

// La barre d'état au-dessus d'un écran plein qui n'a pas le fond de l'app : les écrans de l'émotion (gelés à la v12.1) et
// « Réveil la nuit » (noir). Corrections d'après la relecture finale de la v13 (17/12) : index.html n'a pas
// d'apple-mobile-web-app-status-bar-style, donc, dans l'app installée, c'est iOS qui peint la barre, à la couleur de theme-color ;
// à celle de l'app, elle faisait une bande sapin au-dessus du noir. (Des développeurs rapportent que Safari 26 lit plutôt le fond
// de l'élément fixe du haut : ces écrans, fixes et opaques, y ont déjà le leur. À voir sur l'iPhone.) Tant que l'écran est ouvert, chacune des deux balises (une par
// thème, choisie par le système : rien à écouter quand le thème change) prend donc le fond de l'écran ; elle retrouve le sien
// quand il part, quel que soit le chemin (Fermer, Terminer, le geste, un lien, le retour sur Aujourd'hui). Les couleurs sont en
// valeurs, une balise ne lisant pas les jetons : tests/unit/jetons.test.js les tient égales à ceux de tokens.css.
// `fonds` : { clair, sombre }, une constante ; null : rien ne change.
export const FOND_EMOTION = { clair: '#f8f9fa', sombre: '#080b0d' };
export const FOND_NUIT = { clair: '#000000', sombre: '#000000' };
export function useBarreEtat(fonds) {
  useLayoutEffect(() => {
    if (!fonds) return undefined;
    const balises = [...document.querySelectorAll('meta[name="theme-color"]')];
    const avant = balises.map((b) => b.content);
    for (const b of balises) b.content = /dark/.test(b.getAttribute('media')) ? fonds.sombre : fonds.clair;
    return () => balises.forEach((b, i) => { b.content = avant[i]; });
  }, [fonds]);
}

// Cadre d'un parcours plein écran (ma journée, épisode, symptôme, consultation) : Fermer, nom, repère d'étapes en points.
// En 2b : le nom suit « Fermer » ; le repère d'étapes est fait de points, jamais d'une barre : à venir, un contour de 1,5 px
// en --text-2, sans fond (v8 : --surface-2, puis --line, ne se voyaient pas assez en clair). v12 (spec §5.3 et §5.4) : les
// parcours n'ont plus de couleur à eux. Le petit carré de couleur devant le nom est retiré ; les étapes faites et en cours
// sont à l'encre, jamais à l'accent (un point d'accent, et un « fait » d'accent), l'étape en cours avec un anneau --contour. `icone`
// (v7, le lecteur de Bien-être) met le titre en grand en tête du corps, avec son icône en --text-2, au lieu du nom dans la
// barre. v9 : l'Émotion du moment, qui portait la puce de droite et le panneau des réponses collé en bas, a ses propres
// écrans pleins (ui/ecrans/moment.js).
// `noir` (v10, « Réveil la nuit ») : fond noir dans les deux thèmes (.ecran-noir), pour ne pas éclairer la chambre ; il le
// reste en v11, quand les écrans de l'émotion, noirs comme lui jusque-là, suivent le thème.
// `relecture` (v11, spec §11) : un écran où l'on relit (le récapitulatif d'un épisode ou d'un symptôme rouvert, celui de
// l'Après coup). Le doigt qui glisse vers la droite y fait comme « Fermer » (geste-retour.js), et la classe .relecture le
// laisse passer (glissement.js, ecrans.css). Partout ailleurs (une saisie, un exercice, un minuteur), aucun geste.
// `crise` (v12.1.2) : un exercice court de Moment difficile, dans le lecteur en mode crise (.lecteur-crise). Comme Moment
// difficile, il garde sa typographie : son nom et son titre en grand restent en 600 (composants.css).
export function CadreParcours({ titre, etape, nbEtapes = 0, surFermer, sousTitre, pied, icone, noir = false, relecture = false, crise = false, children }) {
  usePleinEcran();
  useBarreEtat(noir ? FOND_NUIT : null);
  useGesteRetour(relecture ? surFermer : null);
  const recap = etape === 'recap';
  const etatRepere = (i) => (recap || i < etape ? 'fait' : i === etape ? 'en-cours' : null);
  return html`<div class=${`parcours${noir ? ' ecran-noir' : ''}${relecture ? ' relecture' : ''}${crise ? ' lecteur-crise' : ''}`} role="dialog" aria-modal="true" aria-label=${titre}>
    <header class="parcours-tete">
      <button type="button" class="fermer" onClick=${surFermer}>${Icones.fermer({ trait: 2 })}Fermer</button>
      ${!icone && html`<span class="nom" aria-hidden="true">${titre}</span>`}
      ${nbEtapes > 0 && html`<span class="reperes" role="img" aria-label=${recap ? 'Récapitulatif' : `Étape ${etape + 1} sur ${nbEtapes}`}>
        ${Array.from({ length: nbEtapes }, (_, i) => html`<i class=${etatRepere(i)}></i>`)}
      </span>`}
    </header>
    ${sousTitre}
    <div class="parcours-corps">
      ${icone && html`<h1 class="titre-parcours"><span class="icone-titre" aria-hidden="true">${Icones[icone]()}</span>${titre}</h1>`}
      ${children}
    </div>
    ${pied && html`<footer class="parcours-pied">${pied}</footer>`}
  </div>`;
}
