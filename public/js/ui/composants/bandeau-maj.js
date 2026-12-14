import { html, useLayoutEffect, useRef } from '../lib.js';
import { useSauvegarde } from '../sauvegarde.js';

// Nouvelle version : « Sauvegarder d'abord » (fichiers préparés à l'affichage, partage dans le
// geste), puis « Recharger ». La mise à jour garde les données ; la sauvegarde reste une assurance.
// v13 (spec §3.4) : sa hauteur est posée sur .app (--h-bandeau), pour que la barre du haut d'un écran (grand-titre.js) se
// colle juste sous lui. Elle suit le bandeau quand il change de taille (le message de la sauvegarde, le grand texte), et part
// avec lui.
export function BandeauMaj({ surRecharger }) {
  const sauvegarde = useSauvegarde();
  const ref = useRef(null);
  useLayoutEffect(() => {
    const bandeau = ref.current;
    const app = bandeau && bandeau.closest('.app');
    if (!app) return undefined;
    const poser = () => app.style.setProperty('--h-bandeau', `${Math.round(bandeau.getBoundingClientRect().height * 100) / 100}px`);
    poser();
    const taille = typeof ResizeObserver === 'function' ? new ResizeObserver(poser) : null;
    if (taille) taille.observe(bandeau);
    return () => {
      if (taille) taille.disconnect();
      app.style.removeProperty('--h-bandeau');
    };
  }, []);
  return html`<div class="bandeau" role="status" ref=${ref}>
    <span>Nouvelle version prête</span>
    <button type="button" disabled=${!sauvegarde.fichiers} onClick=${sauvegarde.exporterMaintenant}>Sauvegarder d'abord</button>
    <button type="button" onClick=${surRecharger}>Recharger</button>
    ${sauvegarde.message && html`<span class="bandeau-message">${sauvegarde.message}</span>`}
  </div>`;
}
