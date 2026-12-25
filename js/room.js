/* The walkable restaurant, seen from a 3/4 angle. World units are 1600×1000, y grows toward the viewer.
   Layout follows photos of Mala Town (rue de Turbigo): fridge wall, brick till, wooden tables.
   Room knows where things are and who walks; game.js decides which stations are active and what they do. */
const Room = (() => {
  const tr = window.t; // `t` is the clock in this file
  const TAU = Math.PI * 2, WW = 1600, WH = 1000, PAPER = '#fff8e8', INK = '#0d2629', RED = '#d8402b', GOLD = '#e9b44c', STEEL = '#cdd8d6';
  const SPEED = 330, R = 18, CELL = 25, COLS = WW / CELL, ROWS = WH / CELL;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FRIDGE = { x: 230, w: 780 }, SEC = FRIDGE.w / CATEGORIES.length;
  const TABLES = [[400, 690], [800, 690], [1200, 690], [400, 905], [800, 905], [1200, 905]].map(([x, y], i) => ({ x, y, n: i + 1, guests: [] }));
  const LOOKS = [ { coat: '#2f7f9a', hair: '#2b1a1c' }, { coat: '#b8456b', hair: '#5a3420' }, { coat: '#6b8f3a', hair: '#1d1a22' }, { coat: '#8a6bb0', hair: '#a5672e' } ];
  TABLES[0].guests = [[-1, LOOKS[0]]]; TABLES[1].guests = [[-1, LOOKS[1]], [1, LOOKS[2]]]; TABLES[4].guests = [[1, LOOKS[3]]];

  const STATIONS = {
    rack: { spot: [135, 500], box: [60, 190, 150, 270], mark: [135, 215] },
    till: { spot: [1240, 500], box: [1080, 180, 430, 290], mark: [1165, 235] },
  };
  CATEGORIES.forEach((c, i) => { const x = FRIDGE.x + SEC * (i + .5); STATIONS['shelf' + i] = { spot: [x, 500], box: [x - SEC / 2, 120, SEC, 350], mark: [x, 175] }; });
  TABLES.forEach((t, i) => { if (!t.guests.length) STATIONS['table' + i] = { spot: [t.x - 125, t.y + 40], box: [t.x - 155, t.y - 110, 310, 125], mark: [t.x, t.y - 95] }; });
  const BLOCKS = [[0, 0, WW, 400], [60, 0, 150, 458], [FRIDGE.x, 0, FRIDGE.w, 470], [1080, 0, 430, 470], [1520, 400, 80, 75], ...TABLES.map(t => [t.x - 155, t.y - 75, 310, 80])];

  const newPerson = (x, y, look) => ({ x, y, dir: 'down', phase: 0, moving: false, path: [], done: null, ...look });
  let me, waiter, shelves = CATEGORIES, bg, bgScale = 0, bgShop = null, shop = null, active = [], near = null, contents = [], seat = null, served = false, posts = [], t = 0, cam = { x: 0, y: 0, s: 1 };
  const keys = new Set(), on = { use() {}, near() {} };

  /* ---------- walking ---------- */
  const blocked = (x, y) => x < R || y < R || x > WW - R || y > WH - 12 || BLOCKS.some(([bx, by, w, h]) => Math.hypot(x - Math.max(bx, Math.min(x, bx + w)), y - Math.max(by, Math.min(y, by + h))) < R);
  const solid = Array.from({ length: COLS * ROWS }, (_, i) => blocked((i % COLS + .5) * CELL, (Math.floor(i / COLS) + .5) * CELL));
  const clearLine = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8); for (let i = 0; i <= n; i++) if (blocked(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
  function freeCell(x, y) {
    let best = 0, d = Infinity;
    for (let i = 0; i < solid.length; i++) if (!solid[i]) { const q = Math.hypot((i % COLS + .5) * CELL - x, (Math.floor(i / COLS) + .5) * CELL - y); if (q < d) { d = q; best = i; } }
    return best;
  }
  function findPath(from, to) { // breadth-first search on a grid, then pulled straight
    const start = freeCell(...from), end = freeCell(...to), prev = new Int32Array(COLS * ROWS).fill(-1), queue = [end]; prev[end] = end;
    for (let h = 0; h < queue.length && prev[start] < 0; h++) {
      const i = queue[h], cx = i % COLS, cy = Math.floor(i / COLS);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const x = cx + dx, y = cy + dy, j = y * COLS + x;
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS || solid[j] || prev[j] >= 0 || (dx && dy && (solid[cy * COLS + x] || solid[y * COLS + cx]))) continue;
        prev[j] = i; queue.push(j);
      }
    }
    if (prev[start] < 0) return [];
    const pts = [from]; for (let i = start; ; i = prev[i]) { pts.push([(i % COLS + .5) * CELL, (Math.floor(i / COLS) + .5) * CELL]); if (i === end) break; }
    if (!blocked(...to)) pts.push(to);
    const out = []; let a = 0;
    while (a < pts.length - 1) { let b = pts.length - 1; while (b > a + 1 && !clearLine(pts[a], pts[b])) b--; out.push(pts[b]); a = b; }
    return out;
  }
  const walk = (p, to, done) => { p.path = findPath([p.x, p.y], to); p.done = done; };
  const face = (p, dx, dy) => { p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); };
  function advance(p, dt, speed) {
    p.moving = false; let left = speed * dt;
    while (p.path.length && left > 0) {
      const [x, y] = p.path[0], dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); p.moving = true; if (d > 1) face(p, dx, dy);
      if (d <= left) { p.x = x; p.y = y; p.path.shift(); left -= d; } else { p.x += dx / d * left; p.y += dy / d * left; left = 0; }
      if (!p.path.length && p.done) { const f = p.done; p.done = null; f(); }
    }
  }
  const DIRS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }; // key codes, so ZQSD works on AZERTY
  function update(dt) {
    let dx = 0, dy = 0; for (const k of keys) { dx += DIRS[k][0]; dy += DIRS[k][1]; }
    if ((dx || dy) && !seat) {
      me.path = []; me.done = null; const d = Math.hypot(dx, dy), nx = me.x + dx / d * SPEED * dt, ny = me.y + dy / d * SPEED * dt;
      if (!blocked(nx, me.y)) me.x = nx; if (!blocked(me.x, ny)) me.y = ny; face(me, dx, dy); me.moving = true;
    } else advance(me, dt, SPEED);
    advance(waiter, dt, 300);
    for (const p of [me, waiter]) if (p.moving) { const k = Math.floor(p.phase / Math.PI); p.phase += dt * 11; if (p === me && Math.floor(p.phase / Math.PI) !== k) Sound.step(); }
    let best = null, bd = 75; if (!seat) for (const id of active) { const [x, y] = STATIONS[id].spot, d = Math.hypot(me.x - x, me.y - y); if (d < bd) { bd = d; best = id; } }
    if (best !== near) { near = best; on.near(near); }
  }

  /* ---------- drawing helpers ---------- */
  const rect = (g, x, y, w, h, fill, r = 0) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const oval = (g, x, y, rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
  const text = (g, s, x, y, size, fill, display = true, max = 1e4) => { g.fillStyle = fill; g.font = `${display ? '600 ' : ''}${size}px ${display ? '"Saira Condensed","ZCOOL QingKe HuangYou",' : '"Noto Sans",'}"Noto Sans SC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, max); };

  function person(g, p) {
    const side = p.dir === 'left' || p.dir === 'right', back = p.dir === 'up', sw = p.moving ? Math.sin(p.phase) : 0, hop = p.moving && !calm ? Math.abs(Math.cos(p.phase)) * 4 : 0;
    g.save(); g.translate(p.x, p.y); if (!p.sit) oval(g, 0, 0, 25, 8, 'rgba(20,20,20,.28)');
    if (p.dir === 'left') g.scale(-1, 1); g.translate(0, -hop);
    const shapes = [], add = (fill, d) => shapes.push([fill, new Path2D(d)]), ball = (fill, x, y, r) => { const q = new Path2D(); q.arc(x, y, r, 0, TAU); shapes.push([fill, q]); };
    if (!p.sit) for (const s of [-1, 1]) { const x = side ? s * sw * 10 : s * 9, y = side ? 0 : -Math.max(0, s * sw) * 7; add('#2a3440', `M${x - 6}-34h12v${32 + y}h${side ? 5 : 0}v4h${side ? -17 : -12}z`); }
    add(p.coat, 'M-21-30L-16-72Q0-82 16-72L21-30Q0-24-21-30Z');
    if (p.apron && !back) add('#39434a', side ? 'M2-66H16L20-32Q12-28 2-28Z' : 'M-11-66H11L14-30Q0-26-14-30Z');
    ball('#f3c9a0', 0, -96, 23); // head
    if (back) ball(p.hair, 0, -99, 25); else add(p.hair, side ? 'M12-112C6-128-28-124-26-94C-25-80-16-76-12-82C-14-96-4-104 12-106C20-104 22-108 12-112Z' : 'M-25-90C-30-128 30-128 25-90C20-98 18-106 8-108C-4-104-18-104-25-90Z');
    if (p.bun) ball(p.hair, side ? -6 : 0, -126, 10);
    if (p.scarf) add(RED, 'M-16-76Q0-66 16-76L15-68Q0-60-15-68Z');
    g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = PAPER; for (const [, d] of shapes) g.stroke(d);
    for (const [fill, d] of shapes) { g.fillStyle = fill; g.fill(d); }
    if (!back) { for (const x of side ? [9, 18] : [-8, 8]) oval(g, x, -93, 2.4, 3.4, '#2b1a1c'); for (const x of side ? [4] : [-14, 14]) oval(g, x, -86, 4, 2.6, 'rgba(230,90,70,.45)'); }
    const hx = side ? 24 : 0, arm = (x0, x1, y1) => { g.strokeStyle = p.coat; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, -66); g.lineTo(x1, y1); g.stroke(); oval(g, x1, y1, 5, 5, '#f3c9a0'); };
    if (p.eating) { const k = calm ? 0 : (Math.sin(t * 2.4 + p.x) + 1) / 2, y = -58 - k * 24; arm(8, 24, y); g.strokeStyle = '#7a3b1d'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(18, y - 6); g.lineTo(46, y + 12); g.moveTo(18, y - 1); g.lineTo(44, y + 15); g.stroke(); }
    else if (p.carry && !back) { arm(side ? 2 : -17, hx - 17, -50); if (!side) arm(17, 17, -50); miniBowl(g, hx, -54, p.carry); }
    else if (!p.sit) { arm(side ? 0 : -18, side ? sw * 14 : -23, -40); if (!side) arm(18, 23, -40); }
    g.restore();
  }
  function miniBowl(g, x, y, kind) {
    g.save(); g.translate(x, y); const clear = kind === 'clear';
    g.fillStyle = clear ? 'rgba(226,240,240,.85)' : '#fbf4e2'; g.beginPath(); g.moveTo(-25, 0); g.quadraticCurveTo(-20, 20, -9, 21); g.lineTo(9, 21); g.quadraticCurveTo(20, 20, 25, 0); g.fill();
    oval(g, 0, 0, 25, 9, clear ? '#eef7f6' : '#2b6f8f'); oval(g, 0, 0, 22, 7, clear ? '#c4d5d4' : '#c9552e');
    contents.slice(-9).forEach((id, i) => g.drawImage(Sprites.get(id), -21 + (i % 5) * 7 + (i > 4 ? 3 : 0), -15 - (i > 4 ? 6 : 0), 17, 17)); g.restore();
  }
  function plant(g, x, y) {
    for (let i = 0; i < 5; i++) { const a = (i - 2) * .16; g.save(); g.translate(x, y - 40); g.rotate(a); rect(g, -4, -150 + Math.abs(i - 2) * 22, 8, 150, i % 2 ? '#4f9a63' : '#357a4c', 3); for (let j = 0; j < 4; j++) { g.save(); g.translate(0, -35 - j * 26); g.rotate(j % 2 ? .9 : -.9); oval(g, 0, -15, 6, 17, i % 2 ? '#63b077' : '#438f5b'); g.restore(); } g.restore(); }
    rect(g, x - 32, y - 50, 64, 50, '#b4492f', [4, 4, 14, 14]); rect(g, x - 36, y - 56, 72, 14, '#cf6040', 4);
  }

  /* ---------- static background ---------- */
  function paintBackground(g) {
    // floor: big pale tiles
    g.fillStyle = '#b3bfb1'; g.fillRect(0, 380, WW, WH); g.strokeStyle = '#9fae9f'; g.lineWidth = 3; g.beginPath();
    for (let y = 400; y < WH; y += 100) { g.moveTo(0, y); g.lineTo(WW, y); const o = (y / 100) % 2 ? 0 : 100; for (let x = o; x < WW; x += 200) { g.moveTo(x, y); g.lineTo(x, y + 100); } } g.stroke();
    // wall: wood slats
    g.fillStyle = '#9b6236'; g.fillRect(0, 0, WW, 400); for (let x = 0; x < WW; x += 22) rect(g, x + 3, 0, 14, 392, x % 44 ? '#c4884f' : '#b97d46'); g.fillStyle = '#6f3f22'; g.fillRect(0, 388, WW, 14);
    // moon window onto Paris
    g.save(); g.beginPath(); g.arc(120, 118, 84, 0, TAU); g.clip(); g.fillStyle = '#123b3e'; g.fillRect(0, 0, 240, 240); oval(g, 158, 82, 24, 24, '#f6d9a0');
    g.fillStyle = '#2c6d68'; g.beginPath(); g.moveTo(66, 210); g.quadraticCurveTo(92, 140, 97, 60); g.lineTo(101, 60); g.quadraticCurveTo(106, 140, 132, 210); g.fill(); g.fillRect(82, 130, 34, 5);
    g.fillStyle = '#0c282c'; for (const [x, y, w] of [[20, 170, 50], [68, 182, 60], [126, 164, 90]]) { g.fillRect(x, y, w, 60); g.fillStyle = '#f3b04a'; for (let i = 12; i < w - 8; i += 20) g.fillRect(x + i, y + 10, 7, 12); g.fillStyle = '#0c282c'; } g.restore();
    g.strokeStyle = '#7d2430'; g.lineWidth = 13; g.beginPath(); g.arc(120, 118, 86, 0, TAU); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(120, 32); g.lineTo(120, 204); g.moveTo(34, 118); g.lineTo(206, 118); g.stroke();
    // rack: stacked clear bowls, red tongs hanging
    oval(g, 135, 458, 82, 12, 'rgba(20,20,20,.22)'); rect(g, 64, 330, 142, 126, '#7a4526', 6); rect(g, 58, 318, 154, 20, '#a8673a', 5); rect(g, 76, 350, 118, 92, '#5c3019', 4);
    for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#dcebea' : '#c5d8d7'; g.beginPath(); g.ellipse(100, 316 - i * 9, 33, 11, 0, 0, Math.PI); g.lineTo(67, 308 - i * 9); g.lineTo(133, 308 - i * 9); g.fill(); } oval(g, 100, 254, 33, 10, '#eef7f6'); oval(g, 100, 254, 27, 7, '#b4c9c8');
    rect(g, 144, 240, 62, 6, '#5c3019'); for (let i = 0; i < 3; i++) { const x = 156 + i * 19; g.strokeStyle = STEEL; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 3, 275); g.lineTo(x - 6, 314); g.moveTo(x + 3, 275); g.lineTo(x + 6, 314); g.stroke(); rect(g, x - 7, 244, 14, 38, RED, 6); }
    // fridge wall
    const { x: fx, w: fw } = FRIDGE; oval(g, fx + fw / 2, 470, fw / 2 + 10, 12, 'rgba(20,20,20,.25)');
    rect(g, fx - 8, 104, fw + 16, 366, '#8b999a', 8); rect(g, fx, 112, fw, 262, '#e9efe2', 4);
    rect(g, fx - 14, 22, fw + 28, 88, '#fbf4e2', 6); rect(g, fx - 14, 22, 300, 88, shop.color, [6, 0, 0, 6]); text(g, shop.name, fx + 136, 53, 37, PAPER); text(g, shop.zh, fx + 136, 88, 24, PAPER);
    ['1 选菜 ' + tr('Pick'), '2 称重 ' + tr('Weigh'), '3 汤底 ' + tr('Broth')].forEach((s, i) => { text(g, s, fx + 372 + i * 164, 66, 25, i % 2 ? RED : '#2b1a1c', true, 142); if (i) text(g, '›', fx + 290 + i * 164, 64, 34, GOLD); });
    const shelf = (y, h) => { rect(g, fx, y, fw, h, '#a9b6b6'); g.fillStyle = '#fff7cf'; g.fillRect(fx, y + h, fw, 5); };
    for (let i = 0; i < 26; i++) { const x = fx + 22 + i * 29; if (i % 7 === 6) continue; const c = ['#d8402b', '#3f8f5b', '#ee7f35', '#2f7f9a', '#e9b44c'][(i * 3) % 5]; rect(g, x, 122, 16, 34, c, 4); rect(g, x + 2, 118, 12, 5, STEEL, 2); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + 3, 126, 3, 26); } shelf(156, 9);
    shelves.forEach((c, s) => { const list = c.items.slice(0, 6), n = Math.ceil(list.length / 2); list.forEach((it, i) => { const row = Math.floor(i / n), w = SEC / n, x = fx + s * SEC + (i % n) * w, y = row ? 282 : 186, h = row ? 74 : 56;
      rect(g, x + 4, y, w - 8, h, '#93a2a3', 6); rect(g, x + 8, y + 4, w - 16, h - 8, '#c3cecd', 4);
      for (let k = 0; k < 9; k++) { const q = w * .5; g.drawImage(Sprites.get(it.id), x + w / 2 - q / 2 + (k % 3 - 1) * w * .22, y + h * .42 - q / 2 + (Math.floor(k / 3) - 1) * h * .2, q, q); }
      rect(g, x + w / 2 - 12, y + h + 3, 24, 9, GROUPS[it.group].color, 3); }); });
    g.fillStyle = '#a9b6b6'; g.fillRect(fx, 254, fw, 7); g.fillStyle = '#fff7cf'; g.fillRect(fx, 261, fw, 5); // label strips stay visible on the steel
    CATEGORIES.forEach((c, s) => { rect(g, fx + s * SEC + 5, 378, SEC - 10, 84, '#bccac9', 4); text(g, c.zh, fx + (s + .5) * SEC, 408, 30, '#33484a'); text(g, c.name, fx + (s + .5) * SEC, 439, 14.5, '#33484a', false, SEC - 16); });
    // till wall: slate bricks
    rect(g, 1080, 0, 430, 400, '#1f2b31'); for (let r = 0; r < 14; r++) for (let i = -1; i < 7; i++) { const x = 1080 + i * 70 + (r % 2) * 35, a = Math.max(1080, x + 2), b = Math.min(1510, x + 68); if (b > a) rect(g, a, r * 28 + 2, b - a, 24, ['#3a4a52', '#33434b', '#42535b'][(r * 3 + i + 7) % 3], 2); }
    rect(g, 1120, 128, 350, 12, '#a8673a', 3); for (let i = 0; i < 9; i++) rect(g, 1132 + i * 37, 100, 22, 28, i % 3 ? 'rgba(214,234,234,.75)' : '#cf6040', [3, 3, 7, 7]);
    rect(g, 1130, 24, 330, 58, shop.color, 6); text(g, '收银台 ' + tr('Till'), 1295, 54, 33, PAPER);
    if (shop.min) { rect(g, 1395, 170, 100, 74, '#1f3f9a', 5); text(g, '起重', 1445, 193, 25, '#fff'); text(g, shop.min + ' g', 1445, 223, 22, '#fff', false); }
    // door mat
    rect(g, 50, 880, 170, 88, '#7d2430', 8); g.strokeStyle = GOLD; g.lineWidth = 3; g.strokeRect(60, 890, 150, 68); text(g, '欢迎', 135, 926, 44, GOLD);
    plant(g, 1560, 474);
  }

  /* ---------- live things ---------- */
  function counter(g) {
    oval(g, 1295, 470, 224, 12, 'rgba(20,20,20,.25)'); rect(g, 1084, 372, 422, 98, '#7d2430', 4); g.strokeStyle = '#a8453f'; g.lineWidth = 4; g.beginPath();
    for (let x = 1100; x < 1480; x += 42) { g.moveTo(x, 452); g.lineTo(x, 410); g.lineTo(x + 30, 410); g.lineTo(x + 30, 440); g.lineTo(x + 11, 440); g.lineTo(x + 11, 424); g.lineTo(x + 20, 424); } g.stroke();
    rect(g, 1076, 350, 438, 34, '#22282c', 5); rect(g, 1076, 350, 438, 6, '#49545a', 3);
    rect(g, 1112, 326, 116, 30, '#f4f1e8', 5); rect(g, 1106, 314, 128, 14, STEEL, 4); rect(g, 1144, 332, 52, 18, '#a9c4a0', 2); // scale
    rect(g, 1396, 292, 74, 52, INK, 5); rect(g, 1402, 298, 62, 40, '#2f7a6b', 2); rect(g, 1426, 342, 14, 14, INK);
  }
  function table(g, b) {
    oval(g, b.x, b.y, 145, 13, 'rgba(20,20,20,.2)');
    for (const s of [-1, 1]) { const x = b.x + s * 122; rect(g, x - 20, b.y - 34, 40, 9, '#d9a263', 4); for (const q of [-16, 11]) rect(g, x + q, b.y - 28, 5, 28, '#a8673a'); rect(g, x + s * 16 - 4, b.y - 84, 8, 56, '#b97d46', 4); }
    for (const [s, look] of b.guests) person(g, { ...look, x: b.x + s * 112, y: b.y + 2, dir: s < 0 ? 'right' : 'left', sit: true, eating: !look.waiting });
    if (seat === b) person(g, me);
    rect(g, b.x - 78, b.y - 30, 9, 30, '#8f5529'); rect(g, b.x + 69, b.y - 30, 9, 30, '#8f5529'); rect(g, b.x - 92, b.y - 66, 184, 38, '#d9a263', 6); rect(g, b.x - 92, b.y - 36, 184, 11, '#b97d46', [0, 0, 6, 6]);
    g.strokeStyle = '#c99254'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x - 84, b.y - 54); g.lineTo(b.x + 84, b.y - 54); g.moveTo(b.x - 84, b.y - 44); g.lineTo(b.x + 84, b.y - 44); g.stroke();
    for (const s of [-1, 1]) { rect(g, b.x + s * 24 - 6, b.y - 72, 12, 17, '#5d7f92', 3); g.strokeStyle = '#4b2a18'; g.lineWidth = 3; g.beginPath(); g.moveTo(b.x + s * 74, b.y - 44); g.lineTo(b.x + s * 44, b.y - 40); g.stroke(); }
    for (const [s, look] of b.guests) if (!look.waiting) { oval(g, b.x + s * 60, b.y - 55, 24, 9, '#2b6f8f'); oval(g, b.x + s * 60, b.y - 56, 20, 7, '#c9552e'); }
    if (seat === b) { rect(g, b.x - 13, b.y - 118, 26, 60, '#1f3f9a', [13, 13, 2, 2]); text(g, b.n, b.x, b.y - 96, 24, '#fff'); if (served) miniBowl(g, b.x - 58, b.y - 64, 'peony'); }
  }
  function lamp(g, x, len, i) { // rattan shade
    g.save(); g.translate(x, 0); g.rotate(calm ? 0 : Math.sin(t * .9 + i) * .03); g.fillStyle = INK; g.fillRect(-1.5, 0, 3, len);
    const glow = g.createRadialGradient(0, len + 40, 5, 0, len + 40, 130); glow.addColorStop(0, 'rgba(255,214,130,.5)'); glow.addColorStop(1, 'rgba(255,214,130,0)'); g.fillStyle = glow; g.fillRect(-130, len - 90, 260, 260);
    g.fillStyle = '#e3b36c'; g.beginPath(); g.moveTo(-14, len); g.lineTo(14, len); g.lineTo(42, len + 44); g.lineTo(-42, len + 44); g.fill(); g.strokeStyle = '#b97d46'; g.lineWidth = 2; g.beginPath(); for (let k = -3; k <= 3; k++) { g.moveTo(k * 4, len); g.lineTo(k * 13, len + 44); } g.stroke(); oval(g, 0, len + 45, 12, 6, '#fff3c4'); g.restore();
  }
  function marker(g, id) {
    const [x, y] = STATIONS[id].mark, hot = near === id, b = calm ? 0 : Math.sin(t * 4) * 7, s = hot ? 1.25 : 1; g.save(); g.translate(x, y + b); g.scale(s, s);
    const d = new Path2D('M0 22L-20-4Q-24-26 0-26Q24-26 20-4Z'); g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = PAPER; g.stroke(d); g.fillStyle = hot ? '#e88a1a' : RED; g.fill(d); oval(g, 0, -9, 7, 7, PAPER); g.restore();
  }
  /* Signposts on the screen edge for active stations that are out of view (phones). One per side. */
  const kind = id => tr(id === 'rack' ? 'Bowls' : id === 'till' ? 'Till' : id.startsWith('table') ? 'Table' : 'Fridge');
  function signposts(W) {
    const out = {}; if (seat) return [];
    for (const id of active) {
      const x = (STATIONS[id].mark[0] - cam.x) * cam.s, side = x < 0 ? 'left' : x > W ? 'right' : null; if (!side) continue;
      const far = (id.startsWith('shelf') ? 1e6 : 0) + Math.abs(x - W / 2); if (!out[side] || far < out[side].far) out[side] = { id, side, far };
    }
    return Object.values(out).map(q => ({ ...q, w: 86, h: 46, x: q.side === 'left' ? 6 : W - 92, y: 440 * cam.s }));
  }
  function camera(W, H) {
    const s = Math.max(W / WW, H / WH), vw = W / s, vh = H / s, x = Math.max(0, Math.min(WW - vw, me.x - vw / 2)), y = Math.max(0, Math.min(WH - vh, me.y - 40 - vh / 2));
    const k = cam.s === s ? .12 : 1; cam = { s, x: cam.x + (x - cam.x) * k, y: cam.y + (y - cam.y) * k };
  }
  function draw(g, dt, W, H, dpr) {
    t += dt; update(dt); camera(W, H);
    if (bgScale !== cam.s * dpr || bgShop !== shop) {
      bgScale = cam.s * dpr; bgShop = shop; bg = document.createElement('canvas'); bg.width = WW * bgScale; bg.height = WH * bgScale;
      const b = bg.getContext('2d'); b.scale(bgScale, bgScale); paintBackground(b);
    }
    g.save(); g.scale(cam.s, cam.s); g.translate(-cam.x, -cam.y); g.drawImage(bg, 0, 0, WW, WH);
    const things = [[470, () => counter(g)], ...TABLES.map(b => [b.y, () => table(g, b)]), [waiter.y, () => person(g, waiter)]]; if (!seat) things.push([me.y, () => person(g, me)]);
    things.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
    lamp(g, 1046, 60, 0); lamp(g, 1550, 90, 2); for (const id of active) if (!seat) marker(g, id); g.restore();
    posts = signposts(W);
    for (const q of posts) { rect(g, q.x, q.y, q.w, q.h, PAPER, 10); rect(g, q.x + 3, q.y + 3, q.w - 6, q.h - 6, RED, 8); text(g, q.side === 'left' ? '← ' + kind(q.id) : kind(q.id) + ' →', q.x + q.w / 2, q.y + q.h / 2 + 1, 20, PAPER); }
  }

  document.fonts?.addEventListener('loadingdone', () => { bgShop = null; }); // repaint signs once the display font arrives

  /* ---------- input ---------- */
  function tap(sx, sy) {
    if (seat) return; const x = sx / cam.s + cam.x, y = sy / cam.s + cam.y;
    const post = posts.find(q => sx >= q.x && sx <= q.x + q.w && sy >= q.y && sy <= q.y + q.h);
    const id = post ? post.id : Object.keys(STATIONS).find(k => { const [a, b, w, h] = STATIONS[k].box; return x >= a && x <= a + w && y >= b && y <= b + h; });
    if (!id) return walk(me, [x, y]);
    walk(me, STATIONS[id].spot, () => { if (!id.startsWith('table')) me.dir = 'up'; if (active.includes(id)) on.use(id); });
  }
  return {
    on, draw, tap,
    get near() { return near; }, get me() { return me; }, screenOf: (x, y) => [(x - cam.x) * cam.s, (y - cam.y) * cam.s], stations: STATIONS,
    key(code, down) { if (!DIRS[code]) return false; down ? keys.add(code) : keys.delete(code); return true; },
    stopKeys() { keys.clear(); },
    /* withFriend: someone waits for their order at table 3 */
    enterShop(s, withFriend) { shop = s; bgShop = null; TABLES[2].guests = withFriend ? [[1, { coat: '#d8573f', hair: '#3a2430', bun: true, waiting: true }]] : []; shelves = shelvesOf(s); me = newPerson(135, 850, { coat: '#eaa52f', hair: '#2b1a1c', bun: true, scarf: true }); waiter = newPerson(1310, 385, { coat: '#24468f', hair: '#1d1a22', apron: true }); seat = null; served = false; near = null; contents = []; cam.s = 0; },
    setActive(ids) { active = ids; near = null; },
    carry(kind, ids) { me.carry = kind; contents = ids; },
    /* Sit at a table; the waiter then brings the bowl over and `done` runs. */
    sit(id, done) {
      seat = TABLES[+id.slice(5)]; Object.assign(me, { x: seat.x - 112, y: seat.y + 2, dir: 'right', sit: true, carry: null, moving: false, path: [] });
      Object.assign(waiter, { x: 1050, y: 505, carry: 'peony' });
      walk(waiter, [seat.x + 10, seat.y + 40], () => { waiter.carry = null; waiter.dir = 'up'; served = true; setTimeout(() => { me.eating = true; }, 300); setTimeout(done, 1300); });
    },
  };
})();
