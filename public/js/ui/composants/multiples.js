import { html } from '../lib.js';
import { basculerMultiple } from '../../domain/champs.js';
import { coche as marqueCoche, libelleChoix } from './coche.js';

// Choix multiple en pastilles ; les éléments « exclusifs » (Aucun) retirent les autres.
// `classe` : « souples » par défaut (largeur naturelle) ; « colonnes-2 grille-choix » (v6.1) pose une
// grille régulière sur deux colonnes, comme les étapes d'un épisode. v12 : un choix fait est en accent, sans couleur de
// rubrique. v13 : sans coche, sauf `coche` vrai (« Ce que je faisais », sur les écrans de l'émotion).
export function PastillesMultiples({ etiquette, options, valeurs, exclusifs = new Set(), surChoix, classe = 'souples', coche = false }) {
  const actuels = valeurs || [];
  return html`<div class=${`pastilles ${classe}`} role="group" aria-label=${etiquette}>
    ${options.map((o) => {
      const choisi = actuels.includes(o.valeur);
      return html`<button type="button" class="pastille" aria-pressed=${choisi ? 'true' : 'false'}
        onClick=${() => surChoix(basculerMultiple(actuels, o.valeur, exclusifs))}>${coche && marqueCoche()}${libelleChoix(o.libelle)}</button>`;
    })}
  </div>`;
}
