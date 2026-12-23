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
