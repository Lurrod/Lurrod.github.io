/* Titouan Borde — menu du hero en quatre quarts (shared FR / EN)
   Comme sur le lanceur TV : au clavier, les flèches déplacent le focus dans la
   grille 2×2. Le survol et l'allumage des halos sont gérés en CSS. */
(function () {
  'use strict';
  const tiles = [...document.querySelectorAll('.quad-tile')];
  if (!tiles.length) return;

  const COLS = 2;
  const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

  tiles.forEach((tile, i) => tile.addEventListener('keydown', (e) => {
    const step = STEP[e.key];
    if (!step) return;
    const col = (i % COLS) + step[0];
    const row = Math.floor(i / COLS) + step[1];
    const next = tiles[row * COLS + col];
    if (col < 0 || col >= COLS || row < 0 || !next) return;   // bord de la grille : flèche normale
    e.preventDefault();
    next.focus();
  }));
})();
