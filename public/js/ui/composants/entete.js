import { html, Fragment, useRef } from '../lib.js';
import { Icones } from '../icones.js';
import { useGesteRetour, useDebordeDeCote } from './geste-retour.js';
import { BarreHaut, useGrandTitre } from './grand-titre.js';

// En-tête d'écran. Racine d'onglet : grand titre. Écran poussé : rangée « Retour »
// (avec, à droite, un élément facultatif comme « Enregistré ») puis titre.
// v11 (spec §11) : sur un écran poussé, le doigt qui glisse vers la droite fait comme « Retour » (geste-retour.js). Les
// quatre onglets n'ont pas de « Retour », le geste n'y fait rien ; l'onglet des jours a son propre en-tête (entete-jour.js)
// et garde son geste. Une page plus large que l'écran (très grand texte) garde son défilement de côté (useDebordeDeCote) :
// le témoin, caché, ne sert qu'à voir la taille du texte changer.
// v13 (spec §3.4) : le grand titre se range dans la barre du haut (grand-titre.js), qui reste en haut de l'écran au
// défilement. « ‹ Retour » et le côté droit y sont déplacés : un seul « Retour », toujours à portée. Le h1 garde ses classes
// et son nom ; l'en-tête reste un enfant direct de main, juste après la barre.
export function Entete({ titre, retour, droite }) {
  const temoin = useRef(null);
  const refTitre = useRef(null);
  useGesteRetour(retour || null);
  useDebordeDeCote(Boolean(retour), temoin);
  useGrandTitre(refTitre);
  if (!retour) {
    return html`<${Fragment}>
      <${BarreHaut} titre=${titre} flottante=${true} />
      <header class="entete-onglet">
        <h1 class="titre-onglet" ref=${refTitre}>${titre}</h1>
        ${droite}
      </header>
    </${Fragment}>`;
  }
  return html`<${Fragment}>
    <${BarreHaut} titre=${titre}>
      <div class="barre-retour">
        <button type="button" class="retour" onClick=${retour}>${Icones.retour({ trait: 2 })}Retour</button>
        ${droite || html`<span></span>`}
      </div>
    </${BarreHaut}>
    <header class="entete-pousse">
      <h1 class="titre-ecran" ref=${refTitre}>${titre}</h1>
      <span ref=${temoin} class="temoin-texte" aria-hidden="true"></span>
    </header>
  </${Fragment}>`;
}
