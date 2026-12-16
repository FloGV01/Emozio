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
  for (const max of [Infinity, 200, 48, 47, 33, 16, 5, 1]) {
    for (let d = -20; d <= 120; d += 0.25) {
      const { grand, barre } = progresTitre(Math.min(d, max), max);
      const quoi = `${d} px, défilement maximal ${max}`;
      assert.ok(!(grand === 0 && barre === 1), quoi);
      // La barre ne commence qu'une fois le grand titre à moitié effacé au moins.
      if (barre > 0) assert.ok(grand >= 0.5, `${quoi} : grand ${grand}, barre ${barre}`);
      // Ce qui se voit des deux titres à la fois ne dépasse jamais un titre et demi.
      assert.ok((1 - grand) + barre <= 1.5 + 1e-9, quoi);
    }
  }
});

// Correction de la tâche 5 (relecture) : une page qui ne défile que de 14 à 47 px laissait les deux titres à mi-fondu au bout
// de la page (« Tout effacer » à 47 px, 390 × 844 : 33 px de défilement, grand titre à 0,633, soit 2,08:1 en clair). De 14 à
// 48 px de défilement possible, les quatre seuils se resserrent dans [0, max], au même rythme : au bout de la page, le grand
// titre est effacé et la barre pleine. Sous 14 px (GRAND_DEBUT), le grand titre reste entier, comme avant (seconde relecture).
test('v13 · progresTitre, une page courte : les deux fondus finissent au bout de la page', () => {
  for (const max of [47, 44, 33, 30, 16, 14]) {
    assert.deepEqual(progresTitre(max, max), { grand: 1, barre: 1 }, `au bout, défilement maximal ${max}`);
    assert.deepEqual(progresTitre(0, max), { grand: 0, barre: 0 }, `en haut, défilement maximal ${max}`);
    // Le rebond d'iOS au bas de la page : la position passe le bout, l'état reste plein.
    assert.deepEqual(progresTitre(max + 30, max), { grand: 1, barre: 1 }, `au rebond, défilement maximal ${max}`);
  }
  // Les seuils, mis à l'échelle de 33/48 : le grand titre de 9,625 à 30,25 px, la barre de 20,625 à 33.
  assert.deepEqual(progresTitre(9, 33), { grand: 0, barre: 0 });
  assert.deepEqual(progresTitre(20, 33), { grand: 0.503, barre: 0 });
  assert.deepEqual(progresTitre(26.8125, 33), { grand: 0.833, barre: 0.5 });
  assert.deepEqual(progresTitre(16, 16), { grand: 1, barre: 1 });
  assert.deepEqual(progresTitre(8, 16), { grand: 0.333, barre: 0 });
  // 48 px de défilement ou plus : les seuils de la maquette, inchangés.
  for (const max of [48, 49, 200, Infinity]) {
    for (const d of [0, 14, 29, 39, 44, 48]) assert.deepEqual(progresTitre(d, max), progresTitre(d), `${d} px, défilement maximal ${max}`);
  }
  // Rien à défiler (une page plus courte que l'écran, ou un rebond sur une telle page) : le grand titre reste entier.
  for (const max of [0, -3]) {
    assert.deepEqual(progresTitre(0, max), { grand: 0, barre: 0 });
    assert.deepEqual(progresTitre(40, max), { grand: 0, barre: 0 });
  }
  // Seconde relecture de la tâche 5 : sous 14 px de défilement possible, le grand titre reste entier à toute position, au bout
  // comme au rebond. Resserrés, les seuils l'effaçaient en 1 à 7 px de poussée ; en très grand texte, le titre compact d'un
  // écran poussé se tait (moins de 3 em de place, composants.css), et l'écran restait sans titre, un grand blanc à sa place.
  // Relevé en 390 × 844 : Après coup à 49 px (2 px de défilement possible), Sauvegarde à 42 px (7) ; en 375 × 667 : Après coup
  // à 40 px (5) ; en 375 × 812 : Après coup à 47 px (5), Sauvegarde à 40 px (6).
  for (const max of [13.9, 13, 7, 6, 5, 2, 1, 0.5]) {
    for (const d of [-20, 0, 0.5, 1, 2, 5, 7, max, max + 30]) {
      assert.deepEqual(progresTitre(d, max), { grand: 0, barre: 0 }, `${d} px, défilement maximal ${max}`);
    }
  }
  // 14 px de défilement possible : les seuils resserrés (14/48), le grand titre de 4,083 à 12,833 px, la barre de 8,75 à 14.
  assert.deepEqual(progresTitre(4, 14), { grand: 0, barre: 0 });
  assert.deepEqual(progresTitre(8.458, 14), { grand: 0.5, barre: 0 });
  assert.deepEqual(progresTitre(14, 14), { grand: 1, barre: 1 });
  // Un défilement maximal absent ou illisible : les seuils de la maquette.
  assert.deepEqual(progresTitre(29, undefined), { grand: 0.5, barre: 0 });
  assert.deepEqual(progresTitre(29, Number.NaN), { grand: 0.5, barre: 0 });
});

// Troisième relecture de la tâche 5 : en très grand texte, le titre compact d'un écran poussé se tait (moins de 3 em de place,
// composants.css). Le grand titre s'effaçait quand même au-delà de 14 px de défilement possible, et l'écran restait sans
// aucun titre : Après coup, la liste, à 50 px au bout de la page (16 px de défilement possible, 390 × 844) ; l'Historique à
// 53 px défilé de 60 px, quand 152 px du grand titre restaient sous la barre (Réglages › Listes : 49 px). Le titre compact
// muet, le grand titre reste entier à toute position et passe sous la barre, qui prend son verre comme avant : un titre se
// voit toujours, et jamais deux.
test('v13 · progresTitre, le titre compact muet : le grand titre ne s\'efface jamais, la barre passe en verre comme avant', () => {
  for (const max of [Infinity, 3088, 200, 48, 47, 33, 16, 14, 13, 5, 0]) {
    for (let d = -20; d <= 120; d += 0.25) {
      const pos = Math.min(d, max);
      const muet = progresTitre(pos, max, true);
      const quoi = `${d} px, défilement maximal ${max}`;
      assert.equal(muet.grand, 0, quoi);
      assert.equal(muet.barre, progresTitre(pos, max).barre, quoi);
      // Le titre compact parlant (par défaut, ou false) : rien ne change.
      assert.deepEqual(progresTitre(pos, max, false), progresTitre(pos, max), quoi);
    }
  }
  assert.deepEqual(progresTitre(16, 16, true), { grand: 0, barre: 1 });
  assert.deepEqual(progresTitre(60, 3088, true), { grand: 0, barre: 1 });
  assert.deepEqual(progresTitre(60, 3088), { grand: 1, barre: 1 });
});
