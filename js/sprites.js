/* Ingredient art: each painter draws in a 100×100 box centred on 0,0.
   get() adds the paper-cut edge and shadow, so painters only draw flat shapes. */
const Sprites = (() => {
  const TAU = Math.PI * 2;
  const ell = (c, x, y, rx, ry, rot, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
  const path = (c, fill, d) => { c.fillStyle = fill; c.fill(new Path2D(d)); };
  const rr = (c, fill, x, y, w, h, r) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const line = (c, col, w, p) => { // smooth line through [x,y,x,y…]
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length - 2; i += 2) c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
    c.lineTo(p[p.length - 2], p[p.length - 1]); c.stroke();
  };
  const frill = (c, fill, rx, ry, n, amp, cy = 0) => {
    c.fillStyle = fill; c.beginPath();
    for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, k = 1 + amp * Math.sin(a * n); c.lineTo(Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k); }
    c.fill();
  };
  const specks = (c, seed, n, col, x, y, w, h, r) => { const q = rnd(seed); for (let i = 0; i < n; i++) ell(c, x + q() * w, y + q() * h, r, r * .8, 0, col); };

  const paint = {
    bokchoy(c) {
      path(c, '#2f7d4a', 'M-6 4C-46 0-46-38-24-44C-8-46-2-24 0-8C2-26 10-46 26-43C46-38 44 0 6 4Z');
      path(c, '#4ea35c', 'M0 4C-20-12-16-44 0-46C16-44 20-12 0 4Z');
      path(c, '#eef3d8', 'M-9-8C-14 12-26 24-16 38C-8 46 8 46 16 38C26 24 14 12 9-8C6 8 3 10 0-20C-3 10-6 8-9-8Z');
      line(c, '#bfd6a0', 2.5, [-7, 10, -10, 24, -7, 36]); line(c, '#bfd6a0', 2.5, [7, 10, 10, 24, 7, 36]);
      line(c, '#bfe0a0', 2, [0, -38, 0, -20, 0, 34]);
    },
    napa(c) {
      frill(c, '#b9d267', 32, 43, 9, .06); frill(c, '#dfe8a0', 24, 35, 7, .06, 4);
      path(c, '#fbf7e2', 'M-14 42C-12 14-6-8 0-30C6-8 12 14 14 42Z');
      for (const s of [-1, 1]) { line(c, '#fbf7e2', 3, [s * 5, 6, s * 14, -4, s * 20, -16]); line(c, '#fbf7e2', 3, [s * 7, 22, s * 18, 12, s * 25, 2]); }
    },
    lotus(c) {
      ell(c, 0, 0, 42, 40, 0, '#d9b58a'); ell(c, 0, 0, 37, 35, 0, '#f8ead0');
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; ell(c, Math.cos(a) * 22, Math.sin(a) * 21, 7.5, 5.5, a, '#a9764c'); }
      ell(c, 0, 0, 5, 5, 0, '#a9764c');
    },
    potato(c) {
      ell(c, 2, 4, 42, 32, -.25, '#c79136'); ell(c, 0, 0, 40, 30, -.25, '#f4cf6a');
      line(c, '#fbe6a2', 4, [-24, 2, -14, -14, 8, -19]); ell(c, 12, 8, 3, 2, 0, '#d9a945'); ell(c, -6, 12, 2, 2, 0, '#d9a945');
    },
    broccoli(c) {
      path(c, '#a9c96a', 'M-10 42C-8 24-18 16-24 4L24 4C18 16 8 24 10 42Z');
      for (const [x, y, r] of [[-24, -4, 17], [24, -4, 17], [-12, -22, 18], [13, -22, 18], [0, -4, 17]]) ell(c, x, y, r, r, 0, '#2c7a43');
      specks(c, 7, 26, '#5bab55', -30, -32, 60, 38, 3);
    },
    corn(c) {
      rr(c, '#e9a920', -36, -26, 68, 54, 14);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) rr(c, j % 2 ? '#ffd451' : '#fbc93a', -35 + i * 9.2, -24 + j * 12.8, 8, 11.5, 4);
      ell(c, 28, 1, 12, 27, 0, '#f6d877'); ell(c, 28, 1, 7, 16, 0, '#fdf3cd'); ell(c, 28, 1, 3, 7, 0, '#d8b765');
    },
    enoki(c) {
      for (let i = -4; i <= 4; i++) line(c, i % 2 ? '#f6ead0' : '#e7d3ab', 5, [i * 3, 40, i * 4, 10, i * 8.5, -22 - (i % 2 ? 9 : 0)]);
      for (let i = -4; i <= 4; i++) { const y = -25 - (i % 2 ? 9 : 0); ell(c, i * 8.5, y, 7, 6, i * .1, '#fffaea'); ell(c, i * 8.5, y + 3, 5, 2, i * .1, '#e2c892'); }
      rr(c, '#d8b981', -16, 28, 32, 14, 6);
    },
    woodear(c) {
      path(c, '#3a2426', 'M-38 10C-48-14-28-22-20-34C-6-46 8-34 18-36C36-36 46-16 40-2C46 16 28 22 20 32C6 44-6 32-18 34C-32 34-40 24-38 10Z');
      path(c, '#5c3a3a', 'M-24 6C-30-10-14-14-8-22C2-28 10-20 18-20C28-16 28-4 24 2C22 14 10 12 6 20C-6 24-20 18-24 6Z');
      line(c, '#8a5c58', 3, [-14, 4, -8, -8, 6, -10, 14, -8]); line(c, '#24151a', 3, [-34, -4, -28, -16, -18, -24]);
    },
    shiitake(c) {
      rr(c, '#ead3a8', -10, 4, 20, 36, 8);
      path(c, '#7b4a2b', 'M-43 8C-43-26-22-40 0-40C22-40 43-26 43 8C26 18-26 18-43 8Z');
      path(c, '#9a6238', 'M-32-6C-28-26-12-33 2-33C16-32 24-26 28-16C10-24-14-20-32-6Z');
      for (const a of [0, 1.05, 2.1]) { c.save(); c.translate(0, -14); c.rotate(a); rr(c, '#f7e6c4', -15, -3, 30, 6, 3); c.restore(); }
    },
    friedtofu(c) {
      rr(c, '#b8702a', -34, -28, 70, 62, 14); rr(c, '#e5a045', -36, -34, 68, 58, 14);
      specks(c, 11, 13, '#c9822f', -29, -27, 54, 44, 3); line(c, '#f6c677', 4, [-26, -26, -10, -28, 10, -27]);
    },
    yuba(c) {
      for (let i = 0; i < 4; i++) { const y = -24 + i * 16;
        line(c, i % 2 ? '#e8c06a' : '#d9a94e', 15, [-34, y + 6, -10, y - 7, 10, y + 7, 34, y - 5]);
        line(c, '#f7dfa0', 2.5, [-32, y + 3, -10, y - 10, 10, y + 4, 32, y - 8]); }
    },
    kelp(c) {
      path(c, '#1f4a3a', 'M-8 4L-42 30L-34 42L-22 38L4 14Z'); path(c, '#1f4a3a', 'M8 4L42 30L34 42L22 38L-4 14Z');
      c.strokeStyle = '#2f6b4f'; c.lineWidth = 14;
      for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 19, -14, 17, 13, s * .5, 0, TAU); c.stroke(); }
      rr(c, '#43896a', -13, -10, 26, 24, 9); line(c, '#6fb08c', 2.5, [-7, -4, 0, -6, 7, -4]);
    },
    beef(c) {
      path(c, '#a92f35', 'M-42-14C-30-34 26-38 40-20C48-4 44 24 28 30C6 38-30 34-40 20C-46 10-46-2-42-14Z');
      line(c, '#f7ded3', 5, [-32, -12, -14, -24, 12, -14, 33, -21]); line(c, '#f7ded3', 4, [-20, 4, -8, -4, 10, 8, 39, -2]); line(c, '#f7ded3', 5, [-26, 24, -8, 14, 12, 24, 30, 16]);
      ell(c, -30, 3, 12, 22, .1, '#d4545a');
      c.strokeStyle = '#f7ded3'; c.lineWidth = 3; c.beginPath(); c.ellipse(-30, 3, 7, 14, .1, 0, 5); c.stroke();
    },
    spam(c) { rr(c, '#c9626a', -36, -22, 74, 52, 10); rr(c, '#f09c9c', -38, -30, 74, 52, 10); specks(c, 23, 11, '#f9c7c2', -30, -23, 58, 38, 2.5); },
    shrimp(c) {
      c.strokeStyle = '#f07f50'; c.lineWidth = 24; c.lineCap = 'round'; c.beginPath(); c.arc(0, 4, 25, -2.7, 1.5); c.stroke();
      c.strokeStyle = '#fbc3a0'; c.lineWidth = 4;
      for (let i = 0; i < 6; i++) { const a = -2.3 + i * .66; c.beginPath(); c.moveTo(Math.cos(a) * 16, 4 + Math.sin(a) * 16); c.lineTo(Math.cos(a) * 35, 4 + Math.sin(a) * 35); c.stroke(); }
      path(c, '#d8492f', 'M2 22L-26 18L-20 29L-30 40L2 40Z'); ell(c, -24, -8, 3.5, 3.5, 0, '#2a1518');
      line(c, '#d8492f', 2.5, [-26, -18, -38, -30, -30, -42]); line(c, '#d8492f', 2.5, [-22, -20, -22, -34, -10, -42]);
    },
    fishball(c) {
      ell(c, 0, 0, 37, 36, 0, '#e4d4b8'); ell(c, -3, -4, 33, 31, 0, '#fff8e8'); ell(c, -13, -15, 9, 6, -.6, '#ffffff');
      specks(c, 5, 6, '#8fae72', -12, -4, 30, 24, 2);
    },
    crab(c) {
      c.save(); c.rotate(-.35); rr(c, '#fff3e4', -42, -15, 84, 32, 9); rr(c, '#e2503a', -42, -17, 84, 16, 8);
      for (let i = 0; i < 3; i++) line(c, '#ecd2bd', 2, [-36, 4 + i * 4.5, 0, 5 + i * 4.5, 36, 4 + i * 4.5]);
      line(c, '#f58a72', 3, [-34, -11, 0, -12, 32, -11]); c.restore();
    },
    egg(c) { ell(c, 0, 2, 30, 37, .3, '#eadcc2'); ell(c, -2, -1, 27, 33, .3, '#fffaf0'); ell(c, 2, 5, 15, 16, 0, '#f2a42e'); ell(c, -2, 1, 5, 4, 0, '#fbd27a'); },
    ramen(c) {
      rr(c, '#dba032', -42, -36, 84, 72, 16);
      for (let i = 0; i < 6; i++) { const y = -29 + i * 11.6, p = []; for (let j = 0; j <= 8; j++) p.push(-36 + j * 9, y + (j % 2 ? 6 : -6)); line(c, i % 2 ? '#f6cd62' : '#ffdf86', 5, p); }
    },
    udon(c) {
      for (let i = 0; i < 5; i++) { c.strokeStyle = i % 2 ? '#fffaf0' : '#e2d0ae'; c.lineWidth = 9; c.beginPath(); c.ellipse(Math.sin(i * 2) * 4, 0, 38 - i * 7.5, 33 - i * 6.5, i * .5, 0, TAU); c.stroke(); }
      line(c, '#fffaf0', 9, [-36, 14, -10, 34, 22, 24, 36, 36]);
    },
    wide(c) {
      for (let i = 0; i < 4; i++) { const y = -27 + i * 17;
        line(c, i % 2 ? '#c5b8ab' : '#ddd3c6', 14, [-36, y, -14, y + 14, 10, y - 10, 36, y + 5]);
        line(c, '#f5efe6', 2.5, [-34, y - 3, -14, y + 10, 10, y - 13, 34, y + 1]); }
    },
    ricecake(c) { for (const [x, y, r] of [[-12, 16, .3], [13, 2, -.3], [-10, -16, .15]]) { ell(c, x + 1, y + 4, 28, 14, r, '#d2bf9e'); ell(c, x, y, 28, 14, r, '#fffaf0'); } },
  };

  // shared shapes for look-alikes
  const cube = (c, top, side, edge, n) => { path(c, side, 'M-34-14L0 2L0 38L-34 22Z'); path(c, edge, 'M34-14L0 2L0 38L34 22Z'); path(c, top, 'M0-32L34-14L0 2L-34-14Z'); if (n) { specks(c, 17, n, edge, -26, -4, 22, 24, 3); specks(c, 29, n, side, 6, -2, 22, 24, 3); } };
  const orb = (c, dark, mid, light, dots) => { ell(c, 0, 0, 36, 35, 0, dark); ell(c, -3, -4, 32, 30, 0, mid); ell(c, -13, -15, 9, 6, -.6, light); if (dots) specks(c, 41, 12, dots, -20, -12, 38, 32, 2); };
  const link = (c, dark, mid, light, cuts) => { c.save(); c.rotate(-.4); rr(c, dark, -40, -13, 80, 30, 15); rr(c, mid, -40, -16, 80, 28, 14); line(c, light, 3.5, [-28, -9, 0, -11, 26, -9]); for (let i = 0; i < cuts; i++) line(c, dark, 3, [-20 + i * 14, -8, -16 + i * 14, 0, -14 + i * 14, 6]); c.restore(); };
  const strands = (c, cols, w) => { for (let i = 0; i < 9; i++) { const x = -32 + i * 8, k = i % 2 ? 9 : -9; line(c, cols[i % cols.length], w, [x, -36 + (i % 3) * 3, x + k, -14, x - k, 12, x + k * .5, 38 - (i % 3) * 4]); } line(c, cols[0], w, [-36, 4, -10, 16, 14, -4, 37, 8]); };
  const slab = (c, dark, mid, marks) => { path(c, dark, 'M-38-16C-20-34 22-32 38-16C44 4 34 26 12 32C-14 36-40 26-42 8Z'); path(c, mid, 'M-36-20C-18-36 20-35 36-20C42-2 32 20 11 26C-14 30-38 20-40 3Z'); marks(); };
  Object.assign(paint, {
    spinach(c) { for (const [x, y, r] of [[-20, -16, -.5], [20, -16, .5], [0, -24, 0]]) { ell(c, x, y, 15, 21, r, x ? '#23693d' : '#2f8449'); line(c, '#7fbf78', 2, [x, y - 14, x * .8, y, x * .4, y + 20]); } for (const x of [-8, 0, 8]) line(c, '#6fb163', 5, [x * 1.4, 0, x, 18, x * .4, 40]); ell(c, 0, 39, 6, 5, 0, '#d8708c'); },
    lettuce(c) { frill(c, '#7fbf4d', 41, 37, 11, .08); frill(c, '#a9d86b', 32, 28, 9, .08, 3); frill(c, '#d3ec9d', 19, 18, 7, .08, 7); line(c, '#f1f8d8', 5, [0, 40, 0, 16, 0, -20]); for (const s of [-1, 1]) line(c, '#f1f8d8', 2.5, [0, 16, s * 12, 4, s * 22, -8]); },
    sprouts(c) { for (let i = 0; i < 7; i++) { const x = -30 + i * 10, k = i % 2 ? 10 : -8; line(c, i % 2 ? '#fdf8e6' : '#e6dcbc', 5, [x, 36, x + k, 14, x - k * .6, -8, x + k * .4, -26]); ell(c, x + k * .4, -30, 7, 5, i, '#f2c832'); } },
    daikon(c) { ell(c, 2, 4, 40, 38, 0, '#cbd3bf'); ell(c, 0, 0, 40, 38, 0, '#fbfcf4'); c.strokeStyle = '#dfe6d3'; c.lineWidth = 3; for (const r of [30, 19]) { c.beginPath(); c.ellipse(0, 0, r, r * .95, 0, 0, TAU); c.stroke(); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(c, '#e8eddf', 2, [Math.cos(a) * 6, Math.sin(a) * 6, Math.cos(a) * 26, Math.sin(a) * 25]); } },
    bamboo(c) { path(c, '#d8bf6c', 'M-34 34C-34 4-14-30 2-42C18-26 36 6 34 34C12 42-12 42-34 34Z'); path(c, '#f3e3a4', 'M-24 28C-22 4-8-18 2-30C12-14 24 6 24 28C8 34-8 34-24 28Z'); for (let i = 0; i < 4; i++) line(c, '#cfae58', 3, [-20 + i * 3, 22 - i * 13, 1, 26 - i * 13, 21 - i * 3, 22 - i * 13]); },
    daylily(c) { for (let i = 0; i < 6; i++) { c.save(); c.rotate(-.9 + i * .36); path(c, i % 2 ? '#f0cf4a' : '#dfe08a', 'M-4 38C-9 8-7-22 0-42C7-22 9 8 4 38Z'); line(c, '#fff3b0', 2, [0, 30, 1, 0, 0, -28]); c.restore(); } },
    carrot(c) { frill(c, '#d9671c', 38, 36, 5, .07, 3); frill(c, '#f58b2e', 37, 35, 5, .07); ell(c, 0, 0, 17, 16, 0, '#ffb35c'); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; line(c, '#e57a22', 2, [Math.cos(a) * 19, Math.sin(a) * 18, Math.cos(a) * 29, Math.sin(a) * 27]); } },
    celery(c) { for (const [x, r] of [[-12, -.25], [2, .02], [15, .28]]) { c.save(); c.translate(x, 0); c.rotate(r); rr(c, '#8cc152', -7, -20, 14, 60, 6); line(c, '#c9e69a', 2.5, [-1, -14, -1, 10, -1, 34]); frill(c, '#3f8f45', 13, 12, 6, .16, -28); c.restore(); } },
    coriander(c) { for (const [x, y] of [[-22, -18], [0, -30], [22, -18], [-12, -4], [13, -4]]) { line(c, '#7db45c', 3.5, [x, y, x * .5, 14, 0, 42]); for (const [a, b] of [[-8, 0], [8, 0], [0, -9]]) frill(c, '#2f8a45', 9, 9, 5, .16, 0), c.save(), c.translate(x + a, y + b), frill(c, (a ? '#3d9c50' : '#57b263'), 9, 9, 5, .18), c.restore(); } },
    jade(c) { for (const [x, y, r] of [[-22, 6, -.3], [0, -2, 0], [21, 7, .3]]) { c.save(); c.translate(x, y); c.rotate(r); rr(c, '#f4ead6', -6, -8, 12, 42, 6); ell(c, 0, -12, 16, 12, 0, '#fffdf4'); ell(c, 0, -4, 13, 4, 0, '#dcc9a5'); c.restore(); } },
    oyster(c) { path(c, '#a79683', 'M-6 40C-14 20-44 14-42-8C-38-34 0-42 24-34C46-24 44 4 24 12C12 18 10 30 8 40Z'); path(c, '#cbbba6', 'M-34-8C-30-28 0-34 20-28C36-20 36 0 20 5C-2 8-20 6-34-8Z'); for (let i = 0; i < 5; i++) line(c, '#f1e6d4', 3, [0, 34, -4 + i * 3, 18, -22 + i * 12, 8]); },
    tofu(c) { cube(c, '#fffdf3', '#efe6cf', '#e0d3b4'); },
    frozentofu(c) { cube(c, '#f7ecd0', '#e6d3a5', '#d5bd86', 7); specks(c, 53, 9, '#dcc692', -16, -24, 32, 18, 2.5); },
    driedtofu(c) { for (const [y, r] of [[18, -.12], [0, .1], [-18, -.05]]) { c.save(); c.translate(0, y); c.rotate(r); rr(c, '#7d4a26', -40, -6, 80, 18, 4); rr(c, '#b57a42', -40, -9, 80, 16, 4); line(c, '#d9a267', 2.5, [-34, -4, 0, -5, 34, -4]); c.restore(); } },
    gluten(c) { frill(c, '#b87a36', 40, 31, 8, .07, 4); frill(c, '#dba65a', 39, 30, 8, .07); c.strokeStyle = '#b87a36'; c.lineWidth = 4; for (const r of [26, 14]) { c.beginPath(); c.ellipse(0, 0, r, r * .72, .2, .4, 5.6); c.stroke(); } line(c, '#f4cf90', 4, [-24, -16, -6, -23, 12, -21]); },
    tofusheet(c) { path(c, '#d9b365', 'M-40-22L-8-32L38-22L42 20L6 34L-38 26Z'); path(c, '#f2d896', 'M-38-26L-6-36L36-26L20-2L-14 8L-40-4Z'); path(c, '#e6c47a', 'M36-26L42 18L6 32L-14 8L20-2Z'); line(c, '#fbeec4', 3, [-30, -20, -6, -28, 24, -21]); },
    spicybeef(c) { slab(c, '#7d1f14', '#b23a1e', () => { line(c, '#e08a5a', 4, [-28, -8, 0, -20, 28, -10]); line(c, '#e08a5a', 3, [-26, 8, 0, -2, 26, 6]); specks(c, 61, 22, '#f2b23c', -30, -20, 60, 40, 2); specks(c, 71, 12, '#e8321c', -28, -20, 56, 40, 3); }); },
    porkbelly(c) { rr(c, '#6b2f1b', -37, -26, 76, 58, 9); rr(c, '#8f4526', -39, -32, 76, 14, 7); rr(c, '#e9bd8d', -39, -20, 76, 12, 3); rr(c, '#a9572f', -39, -8, 76, 13, 3); rr(c, '#f1cc9f', -39, 5, 76, 8, 3); rr(c, '#93442a', -39, 13, 76, 13, 6); line(c, '#c77a4c', 3, [-32, -28, 0, -29, 30, -28]); },
    tendon(c) { slab(c, '#9c5a26', '#d08f45', () => { line(c, '#f3cf8d', 7, [-28, -8, -6, -20, 26, -14]); line(c, '#efc27a', 6, [-28, 8, 0, -2, 28, 4]); line(c, '#a9682f', 3, [-20, 17, 2, 10, 20, 15]); }); },
    gizzard(c) { path(c, '#4a2a22', 'M-40 4C-42-24-18-34 0-22C18-36 44-22 40 6C36 32 10 34 0 22C-12 34-38 30-40 4Z'); path(c, '#7a4a3a', 'M-33 1C-34-18-15-26-2-14C-6 0-6 10-6 18C-18 26-32 20-33 1Z'); path(c, '#8a5644', 'M8-15C20-26 35-14 33 5C30 22 14 25 7 16C10 4 10-6 8-15Z'); line(c, '#b98672', 3, [-25, -6, -18, -14, -10, -14]); },
    tripe(c) { frill(c, '#8f8672', 41, 32, 13, .09, 4); frill(c, '#d9d0b8', 40, 31, 13, .09); for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) ell(c, x * 10 + (y % 2) * 5, y * 9, 3.2, 2.6, 0, '#a79d86'); },
    chicken(c) { slab(c, '#d79a63', '#f6d3a8', () => { line(c, '#fff0d8', 5, [-26, -8, 0, -20, 26, -12]); line(c, '#e8b684', 3, [-26, 6, 0, -4, 27, 3]); line(c, '#e8b684', 3, [-18, 17, 2, 9, 20, 12]); }); },
    squid(c) { path(c, '#d9c3c9', 'M-38 28C-42-6-24-34 2-40C28-32 42-4 38 28C14 40-14 40-38 28Z'); path(c, '#fdf4f2', 'M-34 23C-37-6-20-30 2-35C24-28 36-4 34 23C12 33-12 33-34 23Z'); for (let i = -3; i <= 3; i++) { line(c, '#e3cfd3', 2.5, [i * 11 - 8, 26, i * 9, 0, i * 6 + 8, -24]); line(c, '#e3cfd3', 2.5, [i * 11 + 8, 26, i * 9, 0, i * 6 - 8, -24]); } },
    fish(c) { path(c, '#c9d3d6', 'M-42 10C-30-26 14-36 42-14C38 14 4 36-32 28Z'); path(c, '#fdfaf6', 'M-39 5C-28-28 13-36 40-17C35 9 3 30-30 22Z'); for (let i = 0; i < 5; i++) line(c, '#f0c9bd', 3, [-28 + i * 13, 17 - i * 4, -20 + i * 12, 0 - i * 3, -10 + i * 10, -22 + i]); },
    blood(c) { cube(c, '#a13a33', '#74211f', '#5b1719'); line(c, '#c8655a', 3, [-20, -15, 0, -25, 18, -16]); },
    beefball(c) { orb(c, '#6b4632', '#9a6a4d', '#c79a7a', '#74503a'); }, shrimpball(c) { orb(c, '#dd8a6c', '#f8b79b', '#ffe4d5', '#ec7d58'); },
    fishtofu(c) { rr(c, '#cf9b4f', -32, -26, 66, 60, 11); rr(c, '#fbf0d6', -34, -32, 66, 58, 11); c.strokeStyle = '#e2b566'; c.lineWidth = 5; c.beginPath(); c.roundRect(-31.5, -29.5, 61, 53, 9); c.stroke(); specks(c, 83, 7, '#ecd9ae', -22, -20, 42, 34, 2.5); },
    sausage(c) { link(c, '#6f2415', '#a8432a', '#d98564', 3); }, hamsausage(c) { link(c, '#d18a78', '#f3b9a5', '#ffe2d6', 0); }, lemongrass(c) { link(c, '#a36a2a', '#d9a04a', '#f5d393', 2); specks(c, 91, 9, '#6b9440', -24, -12, 48, 22, 2); },
    fresh(c) { strands(c, ['#f3d98f', '#e2bf69', '#faeab8'], 8); }, ricenoodle(c) { strands(c, ['#ffffff', '#e6e4dc', '#f7f5ee'], 5); }, sweetnoodle(c) { strands(c, ['#b98a72', '#98705c', '#d0a58e'], 5); }, fern(c) { strands(c, ['#2b2430', '#45394a', '#1c1720'], 4.5); },
    sweetpotato(c) { ell(c, 2, 4, 41, 32, .2, '#8f3b52'); ell(c, 0, 0, 40, 31, .2, '#b04d66'); ell(c, 0, 0, 35, 26, .2, '#f59a3e'); line(c, '#ffc47c', 4, [-20, -8, -4, -16, 16, -13]); specks(c, 97, 6, '#e07f26', -18, -8, 38, 22, 2.2); },
  });

  const cache = {}, S = 240;
  const blank = () => { const k = document.createElement('canvas'); k.width = k.height = S; return k; };
  function get(id) {
    if (cache[id]) return cache[id];
    const art = blank(), a = art.getContext('2d');
    a.translate(S / 2, S / 2); a.scale(1.95, 1.95); paint[id](a);
    const edge = blank(), e = edge.getContext('2d');
    for (let i = 0; i < 20; i++) e.drawImage(art, Math.cos(i / 20 * TAU) * 6, Math.sin(i / 20 * TAU) * 6);
    e.globalCompositeOperation = 'source-in'; e.fillStyle = '#fff8e8'; e.fillRect(0, 0, S, S);
    const out = blank(), o = out.getContext('2d');
    o.shadowColor = 'rgba(20,10,10,.45)'; o.shadowBlur = 8; o.shadowOffsetY = 5; o.drawImage(edge, 0, 0);
    o.shadowColor = 'transparent'; o.drawImage(art, 0, 0);
    return cache[id] = out;
  }
  return { get, url: id => get(id).toDataURL() };
})();
