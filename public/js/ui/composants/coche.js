import { html } from '../lib.js';
import { Icones } from '../icones.js';

// Sélection commune (2b), pour tout bouton de choix (pastilles, segmentés, « C'était vers… », Rappels, filtres) :
// la coche, devant le libellé d'un choix fait. v13 (spec §2.1 b) : seuls les écrans de l'émotion la gardent (« C'était
// vers… », « Ce que je faisais », la famille d'un mot à soi créé dans la loupe ; montrée par ecrans.css, .moment-plein).
// Ailleurs, un choix fait se lit à son aplat, à sa graisse, à aria-pressed et à son anneau (composants.css) ;
export const coche = () => html`<span class="coche" aria-hidden="true">${Icones.coche({ trait: 3 })}</span>`;

// et le libellé, qui garde la largeur de sa version en 600 (data-libelle, copie invisible et muette) : choisir
// ne change pas la largeur d'un bouton, ses voisins ne bougent pas. Partout, coche ou non.
export const libelleChoix = (texte) => html`<span class="libelle-choix" data-libelle=${texte}>${texte}</span>`;
