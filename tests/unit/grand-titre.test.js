import { test } from 'node:test';
import assert from 'node:assert/strict';
import { progresTitre, GRAND_DEBUT, GRAND_FIN, BARRE_DEBUT, BARRE_FIN } from '../../public/js/ui/composants/grand-titre.js';

// v13 · le grand titre qui se range (spec §3.4, la maquette docs/design/apple-design) : le grand titre s'efface entre 14 et
// 44 px de défilement, la barre du haut passe en verre (et montre le titre compact) entre 30 et 48 px. Les deux fondus se
// croisent : jamais deux titres pleins.

test('v13 · les seuils de la maquette', () => {
  assert.deepEqual([GRAND_DEBUT, GRAND_FIN, BARRE_DEBUT, BARRE_FIN], [14, 44, 30, 48]);
});

test('v13 · progresTitre : bornés de 0 à 1, linéaires entre les seuils', () => {
  assert.deepEqual(progresTitre(0), { grand: 0, barre: 0 });
  assert.deepEqual(progresTitre(14), { grand: 0, barre: 0 });
  assert.deepEqual(progresTitre(29), { grand: 0.5, barre: 0 });
  assert.deepEqual(progresTitre(39), { grand: 0.833, barre: 0.5 });
  assert.deepEqual(progresTitre(44), { grand: 1, barre: 0.778 });
  assert.deepEqual(progresTitre(48), { grand: 1, barre: 1 });
  assert.deepEqual(progresTitre(60), { grand: 1, barre: 1 });
  assert.deepEqual(progresTitre(5000), { grand: 1, barre: 1 });
  // Le rebond d'iOS en haut de la page (défilement négatif) et une valeur absente : le titre reste entier.
  assert.deepEqual(progresTitre(-80), { grand: 0, barre: 0 });
  assert.deepEqual(progresTitre(undefined), { grand: 0, barre: 0 });
  assert.deepEqual(progresTitre(Number.NaN), { grand: 0, barre: 0 });
});

test('v13 · jamais deux titres pleins : au défilement, le grand titre n\'est plus entier quand la barre l\'est, ni l\'inverse', () => {
  for (let d = -20; d <= 120; d += 0.5) {
    const { grand, barre } = progresTitre(d);
    assert.ok(!(grand === 0 && barre === 1), `${d} px`);
    // La barre ne commence qu'une fois le grand titre à moitié effacé au moins.
    if (barre > 0) assert.ok(grand >= 0.5, `${d} px : grand ${grand}, barre ${barre}`);
    // Ce qui se voit des deux titres à la fois ne dépasse jamais un titre et demi.
    assert.ok((1 - grand) + barre <= 1.5 + 1e-9, `${d} px`);
  }
});
