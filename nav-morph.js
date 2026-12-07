/* Titouan Borde — le menu du hero devient la barre de navigation (FR / EN)
   Ordinateur uniquement. En haut de page, la barre n'affiche que le logo et
   la langue : le menu en quatre quarts en tient lieu. Dès qu'on défile, la
   transformation se lance et se joue d'une traite : chaque tuile se détache
   du hero, coulisse et se resserre jusqu'à la pastille de son lien dans la
   pilule centrale, puis cède la place au vrai lien. Revenir tout en haut la
   rejoue à l'envers. Sur téléphone (≤ 920 px), pas de morphose : la barre
   flottante reste toujours visible. */
(function () {
  'use strict';
  const nav = document.getElementById('nav');
  const quad = document.querySelector('.quad');
  if (!nav) return;
  const dockForGood = () => { nav.classList.remove('at-hero'); nav.style.setProperty('--dock', '1'); nav.style.setProperty('--bar', '1'); };
  if (!quad) { dockForGood(); return; }

  const DURATION_MS = 1100;    // durée d'une transformation complète
  const DOCK_AT = 12;          // px défilés qui lancent la transformation
  const UNDOCK_AT = 2;         // revenu à ce point (tout en haut), elle se rejoue à l'envers
  const CONTENT_FADE = 0.16;   // icônes et sous-titres s'effacent avant que le nom ne glisse
  const SWAP_FROM = 0.9;       // fin du trajet : fondu des tuiles vers les vrais liens
  const STAGGER = 0.08;        // décalage de départ entre deux tuiles (part du trajet)
  const BAR_FROM = 0.55;       // fonds des îlots pleins à ce point du trajet

  const mobileQuery = matchMedia('(max-width:920px)');
  const motionQuery = matchMedia('(prefers-reduced-motion:reduce)');
  const hero = quad.closest('.hero');
  const tiles = [...quad.querySelectorAll('.quad-tile')];
  const items = [...nav.querySelectorAll('.nav-item')];
  if (!tiles.length || tiles.length !== items.length) { dockForGood(); return; }

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* Courbe de la DA (--m-ease, la même que le menu mobile) : cubic-bezier(.625,.05,0,1).
     On résout x(u) = t par Newton puis on lit y(u). */
  const bezier = (x1, y1, x2, y2) => {
    const a = (p1, p2) => 1 - 3 * p2 + 3 * p1, b = (p1, p2) => 3 * p2 - 6 * p1, c = (p1) => 3 * p1;
    const at = (u, p1, p2) => ((a(p1, p2) * u + b(p1, p2)) * u + c(p1)) * u;
    const slope = (u, p1, p2) => 3 * a(p1, p2) * u * u + 2 * b(p1, p2) * u + c(p1);
    return (t) => {
      let u = t;
      for (let k = 0; k < 8; k++) {
        const d = slope(u, x1, x2);
        if (Math.abs(d) < 1e-6) break;
        u -= (at(u, x1, x2) - t) / d;
      }
      return at(clamp01(u), y1, y2);
    };
  };
  const ease = bezier(0.625, 0.05, 0, 1);

  /* Boîte d'une tuile dans la page, hors transformations (survol, parallaxe) */
  const pageBox = (el) => {
    let x = 0, y = 0;
    for (let n = el; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  };

  /* Rayons d'origine de chaque coin (quart de cercle), lus hors morphose */
  const CORNERS = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'];
  const readRadii = () => tiles.map((t) => CORNERS.map((c) => parseFloat(getComputedStyle(t)[c]) || 0));

  /* Arrivées : la pastille de chaque lien, en coordonnées de fenêtre (barre fixe) */
  const targets = () => items.map((it) => {
    const r = it.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.height / 2 };
  });

  const names = tiles.map((t) => t.querySelector('.quad-name'));
  const resetTiles = () => tiles.forEach((t, i) => {
    t.style.transform = ''; t.style.borderRadius = '';
    if (names[i]) names[i].style.transform = '';
  });

  /* Libellé de chaque tuile : sa position (en fraction de la tuile) et le
     rapport de taille avec le lien d'arrivée, mesurés au départ du trajet. */
  const readLabels = () => tiles.map((t, i) => {
    const name = names[i];
    const link = items[i].querySelector('a');
    if (!name || !link) return null;
    const tr = t.getBoundingClientRect(), nr = name.getBoundingClientRect();
    return {
      fx: (nr.left + nr.width / 2 - tr.left) / tr.width,
      fy: (nr.top + nr.height / 2 - tr.top) / tr.height,
      ratio: parseFloat(getComputedStyle(link).fontSize) / parseFloat(getComputedStyle(name).fontSize),
    };
  });

  /* Le libellé reste lisible pendant tout le trajet : il reçoit l'échelle
     inverse de la tuile (pas d'écrasement), glisse vers le centre de la
     pastille et prend la taille du vrai lien, qui le remplace à l'arrivée. */
  const placeLabel = (name, label, rest, sx, sy, e) => {
    if (!name || !label) return;
    const dx = (lerp(label.fx, 0.5, e) - label.fx) * rest.w;
    const dy = (lerp(label.fy, 0.5, e) - label.fy) * rest.h;
    const s = lerp(1, label.ratio, e);
    name.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${(s / sx).toFixed(4)},${(s / sy).toFixed(4)})`;
  };

  const placeTile = (t, i, rest, goal, e) => {
    const cornerRadii = radii[i];
    const sx = lerp(rest.w, goal.w, e) / rest.w;
    const sy = lerp(rest.h, goal.h, e) / rest.h;
    // La tuile cesse de défiler avec le hero (compensation de scrollY) et glisse vers son arrivée.
    const tx = (goal.x - rest.x) * e;
    const ty = scrollY + (goal.y - rest.y) * e;
    t.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
    // Rayons interpolés dans l'espace visible, puis ramenés dans l'espace non mis à l'échelle.
    const vis = cornerRadii.map((r) => lerp(r, goal.r, e));
    t.style.borderRadius = vis.map((r) => (r / sx).toFixed(1) + 'px').join(' ') + ' / ' +
      vis.map((r) => (r / sy).toFixed(1) + 'px').join(' ');
    placeLabel(names[i], labels[i], rest, sx, sy, e);
  };

  /* Mesures faites hors morphose et mises en cache le temps d'un trajet */
  let rest = null, radii = null, labels = [];
  const startMorph = () => {
    resetTiles();
    quad.style.transform = '';          // la parallaxe (script.js) se met en pause
    rest = tiles.map(pageBox);
    radii = readRadii();
    labels = readLabels();
    quad.classList.add('is-morphing');
  };
  const endMorph = () => {
    rest = null;
    // Retour instantané à la pose, sans rejouer la transition de survol.
    quad.classList.add('is-settling');
    quad.classList.remove('is-morphing');
    resetTiles();
    requestAnimationFrame(() => requestAnimationFrame(() => quad.classList.remove('is-settling')));
  };

  const last = new Map();
  const setVar = (el, name, value) => {
    const key = el.id + el.className.split(' ')[0] + name;
    if (last.get(key) === value) return;
    last.set(key, value);
    el.style.setProperty(name, value);
  };

  /* Rendu d'un état p (0 = menu du hero, 1 = barre formée) */
  const render = (p) => {
    const dock = clamp01((p - SWAP_FROM) / (1 - SWAP_FROM));
    const morphing = p > 0 && p < 1;

    // Lectures d'abord : mesures de repos (une fois par trajet) et arrivées.
    if (morphing && !rest) startMorph();
    const goals = morphing ? targets() : null;

    // Écritures ensuite.
    setVar(hero, '--p', p.toFixed(3));
    setVar(nav, '--dock', dock.toFixed(3));
    setVar(nav, '--bar', clamp01(p / BAR_FROM).toFixed(3));
    setVar(quad, '--content', (1 - clamp01(p / CONTENT_FADE)).toFixed(3));
    setVar(quad, '--fade', (1 - dock).toFixed(3));
    nav.classList.toggle('at-hero', p < SWAP_FROM);
    quad.classList.toggle('is-gone', p >= 1);

    if (!morphing) { if (rest) endMorph(); return; }
    // Les tuiles partent l'une après l'autre (ordre de lecture) et arrivent ensemble.
    const span = 1 - STAGGER * (tiles.length - 1);
    tiles.forEach((t, i) => placeTile(t, i, rest[i], goals[i], ease(clamp01((p - i * STAGGER) / span))));
  };

  /* Lecture temporelle : p va vers la cible (0 ou 1) à vitesse constante et
     va au bout, même si le défilement s'arrête. Un changement de cible en
     cours de route repart de la position atteinte. */
  let p = 0, target = 0, from = 0, startedAt = 0, raf = 0;
  const tick = (now) => {
    raf = 0;
    const span = Math.abs(target - from) * (motionQuery.matches ? 0 : DURATION_MS);
    const k = span ? clamp01((now - startedAt) / span) : 1;
    p = lerp(from, target, k);
    render(p);
    if (k < 1) raf = requestAnimationFrame(tick);
  };
  const play = () => { if (!raf) raf = requestAnimationFrame(tick); };

  const desktopActive = () => !mobileQuery.matches;
  const onScroll = () => {
    if (!desktopActive()) return;
    const next = scrollY > DOCK_AT ? 1 : scrollY <= UNDOCK_AT ? 0 : target;
    if (next !== target) { from = p; target = next; startedAt = performance.now(); play(); }
    // Pendant un trajet, les tuiles compensent le défilement : on suit chaque image.
    else if (p > 0 && p < 1) play();
  };

  /* Démarrage, changement de palier ou de taille : on se recale sans animer. */
  const sync = () => {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (rest) endMorph();
    last.clear();
    if (!desktopActive()) {
      quad.classList.remove('is-gone');
      quad.style.setProperty('--content', '1');
      quad.style.setProperty('--fade', '1');
      hero.style.setProperty('--p', '0');
      dockForGood();
      return;
    }
    target = scrollY > DOCK_AT ? 1 : 0;
    p = from = target;
    render(p);
  };

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', sync);
  mobileQuery.addEventListener('change', sync);
  motionQuery.addEventListener('change', sync);
  sync();
})();
