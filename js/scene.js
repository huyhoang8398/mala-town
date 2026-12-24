/* Canvas stage: paper-cut Paris night, the bowl, and everything that moves.
   game.js owns the rules and only calls the methods returned at the bottom. */
const Scene = (() => {
  const TAU = Math.PI * 2, INK = '#0d2629', RED = '#d8402b', GOLD = '#e9b44c';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = document.getElementById('stage');
  const c = stage.getContext('2d');
  const lerp = (a, b, k) => a + (b - a) * k, rand = (a, b) => a + Math.random() * (b - a);
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const rgb = (v, a = 1) => `rgba(${v.map(Math.round)},${a})`;
  const disc = (g, x, y, rx, ry, fill, rot = 0) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
  const box = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

  let W, H, dpr, layers = [], t = 0, last = 0, mode = 'title', pointer = 0, sway = 0;
  const bowl = { x: 0, y: 0, r: 100, squash: 0, vs: 0 }, goal = { x: 0, y: 0, r: 100 };
  const broth = { level: 0, want: 0, col: [0, 0, 0], to: [0, 0, 0], pour: 0, spice: 0, dry: false };
  let clear = false, table = 0, scaleShow = 0, readout = '– – –', inside = {};
  let pieces = [], steam = [], drops = [], bubbles = [];

  /* ---------- background, pre-rendered as stacked sheets of paper ---------- */
  function sheet(depth, draw) {
    const k = document.createElement('canvas'), pad = 60;
    k.width = (W + pad * 2) * dpr; k.height = H * dpr;
    const g = k.getContext('2d'); g.scale(dpr, dpr); g.translate(pad, 0);
    g.shadowColor = 'rgba(4,16,18,.55)'; g.shadowBlur = 18 * dpr; g.shadowOffsetY = -3 * dpr;
    draw(g); return { k, pad, depth };
  }
  function cloud(g, x, y, s, fill, curl) { // 祥云
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = fill;
    g.beginPath(); g.moveTo(-90, 22);
    g.arc(-66, 2, 22, Math.PI * .8, Math.PI * 1.75); g.arc(-20, -14, 32, Math.PI * 1.1, Math.PI * 1.9);
    g.arc(34, -2, 25, Math.PI * 1.3, Math.PI * 2.1); g.arc(74, 9, 14, Math.PI * 1.3, Math.PI * 2.4); g.closePath(); g.fill();
    g.shadowColor = 'transparent'; g.strokeStyle = curl; g.lineWidth = 3.5; g.lineCap = 'round';
    for (const [cx, cy, r] of [[-66, 4, 14], [-20, -10, 22], [34, 0, 16]]) {
      g.beginPath();
      for (let i = 0; i <= 40; i++) { const a = Math.PI * .9 + i / 5, q = r * (1 - i / 48); g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
      g.stroke();
    }
    g.restore();
  }
  function eiffel(g, x, base, h, fill) {
    const w = h * .4; g.fillStyle = fill; g.beginPath(); g.moveTo(x - w / 2, base);
    g.quadraticCurveTo(x - w * .1, base - h * .4, x - 3, base - h * .94); g.lineTo(x, base - h); g.lineTo(x + 3, base - h * .94);
    g.quadraticCurveTo(x + w * .1, base - h * .4, x + w / 2, base); g.lineTo(x + w * .27, base);
    g.quadraticCurveTo(x, base - h * .26, x - w * .27, base); g.fill();
    g.fillRect(x - w * .3, base - h * .29, w * .6, h * .03); g.fillRect(x - w * .16, base - h * .53, w * .32, h * .025);
  }
  function block(g, x, base, w, h, wall, roof, lit) { // Haussmann block with mansard roof
    g.fillStyle = wall; g.fillRect(x, base - h, w, h + 500);
    const rh = Math.min(46, w * .32); g.fillStyle = roof;
    g.beginPath(); g.moveTo(x - 4, base - h); g.lineTo(x + 9, base - h - rh); g.lineTo(x + w - 9, base - h - rh); g.lineTo(x + w + 4, base - h); g.fill();
    for (let i = 0; i < 3; i++) g.fillRect(x + w * .2 + i * 9, base - h - rh - 13, 6, 14);
    g.save(); g.shadowColor = 'transparent';
    const n = Math.max(2, Math.floor(w / 34)), gap = w / n;
    for (let r = 0; r < 7; r++) for (let i = 0; i < n; i++) box(g, x + gap * (i + .5) - 6, base - h + 16 + r * 42, 12, 24, [6, 6, 0, 0], Math.random() < .45 ? lit : roof);
    g.restore();
  }
  function pagoda(g, x, base, w, wall, roof) {
    const th = w * .42; let y = base; g.fillStyle = wall; g.fillRect(x - w * .38, y, w * .76, 500);
    for (let i = 0; i < 3; i++) {
      const q = w * (1 - i * .17), top = y - th; g.fillStyle = wall; g.fillRect(x - q * .36, top, q * .72, th);
      g.save(); g.shadowColor = 'transparent'; g.fillStyle = '#f3a63e';
      for (let j = -1; j <= 1; j++) g.fillRect(x + j * q * .2 - q * .055, y - th * .55, q * .11, th * .36);
      g.restore();
      g.fillStyle = roof; g.beginPath(); g.moveTo(x - q * .66, top - 7);
      g.quadraticCurveTo(x - q * .4, top + 5, x - q * .3, top - th * .34); g.lineTo(x + q * .3, top - th * .34);
      g.quadraticCurveTo(x + q * .4, top + 5, x + q * .66, top - 7); g.quadraticCurveTo(x, top + 14, x - q * .66, top - 7); g.fill();
      y -= th * 1.22;
    }
    g.fillRect(x - 2.5, y - 24, 5, 36); disc(g, x, y - 24, 6, 6, roof);
  }
  function build() {
    const m = Math.min(W, H), base = H * .74;
    layers = [
      sheet(4, g => {
        g.shadowColor = 'transparent'; g.fillStyle = '#123b3e'; g.fillRect(-60, 0, W + 120, H);
        const x = W * .76, y = H * (W > 820 ? .27 : .56); // keep the moon clear of the title text on phones
        disc(g, x, y, m * .42, m * .42, '#17474a'); disc(g, x, y, m * .32, m * .32, '#1f5856'); disc(g, x, y, m * .2, m * .2, '#f6d9a0');
        for (const [a, b, r] of [[-.06, -.05, .035], [.07, .02, .05], [-.03, .08, .025]]) disc(g, x + a * m, y + b * m, r * m, r * m, '#f0c987');
        for (let i = 0; i < 50; i++) { const r = rand(.6, 1.7); disc(g, rand(0, W), rand(0, H * .55), r, r, `rgba(247,236,212,${rand(.2, .7)})`); }
      }),
      sheet(10, g => {
        cloud(g, W * .08, H * .24, m / 640, '#2c6d68', '#8fc2ad'); cloud(g, W * .92, H * .42, m / 560, '#2c6d68', '#8fc2ad'); cloud(g, W * .55, H * .14, m / 900, '#245f5c', '#74ab99');
      }),
      sheet(18, g => {
        eiffel(g, W * .22, base + 10, H * .5, '#1d5351');
        for (let x = -60, w; x < W + 60; x += w) { w = rand(70, 130); block(g, x, base + 20, w, rand(.06, .16) * H, '#1a4a4a', '#143d3f', '#d99a45'); }
      }),
      sheet(30, g => {
        for (let x = -60, w; x < W + 60; x += w + rand(0, 8)) { w = rand(110, 190); block(g, x, base + 90, w, rand(.05, .15) * H, '#123539', '#0c282c', '#f3b04a'); }
        pagoda(g, W * .9, base + 50, Math.max(90, m * .2), '#7d2430', '#4b1524');
      }),
    ];
  }

  function interior(kind) { // till: slate bricks and a shelf; table: wood slats
    return inside[kind] ||= sheet(12, g => {
      g.shadowColor = 'transparent';
      if (kind === 'wood') { g.fillStyle = '#7d4a29'; g.fillRect(-60, 0, W + 120, H); for (let x = -60, i = 0; x < W + 60; x += 34, i++) { g.fillStyle = i % 2 ? '#a26a3b' : '#96602f'; g.fillRect(x, 0, 24, H); } return; }
      g.fillStyle = '#17232a'; g.fillRect(-60, 0, W + 120, H); const bw = 110, bh = 44;
      for (let r = 0; r * bh < H; r++) for (let i = -1; i * bw < W + 120; i++) box(g, i * bw + (r % 2) * bw / 2 + 2 - 60, r * bh + 2, bw - 5, bh - 5, 3, ['#30414a', '#2a3a43', '#374a53'][(r * 5 + i * 2 + 9) % 3]);
      const y = H * (W > 820 ? .27 : .125); g.fillStyle = '#a8673a'; g.fillRect(-60, y, W * .62, 13); // cups on the shelf
      for (let x = 14; x < W * .55 - 60; x += 46) box(g, x, y - 36, 28, 36, [3, 3, 9, 9], (x / 46 | 0) % 3 ? 'rgba(205,228,228,.55)' : '#cf6040');
    });
  }

  /* ---------- props ---------- */
  function lanterns(g) {
    const n = Math.max(4, Math.round(W / 190)), y0 = 6;
    g.strokeStyle = '#081c1f'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(W / 2, y0 + 58, W, y0); g.stroke();
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n, s = Math.min(1, W / 900 + .25) * (i % 2 ? .82 : 1);
      g.save(); g.translate(u * W, y0 + 116 * u * (1 - u)); g.rotate(calm ? 0 : Math.sin(t * 1.1 + i * 1.3) * .07); g.scale(s, s);
      const glow = g.createRadialGradient(0, 40, 4, 0, 40, 78); glow.addColorStop(0, 'rgba(255,150,60,.34)'); glow.addColorStop(1, 'rgba(255,150,60,0)');
      g.fillStyle = glow; g.fillRect(-80, -40, 160, 160);
      g.fillStyle = '#081c1f'; g.fillRect(-1, 0, 2, 16);
      disc(g, 0, 41, 29, 23, i % 2 ? '#ee7f35' : RED);
      g.strokeStyle = 'rgba(255,220,150,.55)'; g.lineWidth = 1.6;
      for (const q of [8, 19]) { g.beginPath(); g.ellipse(0, 41, q, 23, 0, 0, TAU); g.stroke(); }
      g.fillStyle = g.strokeStyle = GOLD; g.fillRect(-12, 15, 24, 6); g.fillRect(-12, 61, 24, 6); g.lineWidth = 2;
      for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(j * 5, 67); g.lineTo(j * 5 + (calm ? 0 : Math.sin(t * 2 + i) * 3), 88); g.stroke(); }
      g.restore();
    }
  }
  function drawTable(g) {
    if (table < .01) return;
    const y = lerp(H + 40, bowl.y + bowl.r * .52, table), lip = y + bowl.r * .42, s = 30, top = lip + 16;
    g.fillStyle = '#6d1f2b'; g.fillRect(0, y, W, H); g.fillStyle = '#8f2b33'; g.fillRect(0, y, W, lip - y); g.fillStyle = GOLD; g.fillRect(0, lip, W, 3);
    g.strokeStyle = '#a8453f'; g.lineWidth = 3; g.beginPath(); // 回纹 fret
    for (let x = -s; x < W + s; x += s * 1.35) {
      g.moveTo(x, top + s); g.lineTo(x, top); g.lineTo(x + s, top); g.lineTo(x + s, top + s * .75);
      g.lineTo(x + s * .3, top + s * .75); g.lineTo(x + s * .3, top + s * .32); g.lineTo(x + s * .68, top + s * .32);
    }
    g.stroke();
  }
  function drawScale(g) {
    if (scaleShow < .01) return;
    const { x, r } = bowl, y = bowl.y + r * .84 + (1 - scaleShow) * H * .6;
    disc(g, x, y + r * .56, r * .95, r * .1, 'rgba(20,5,10,.35)');
    box(g, x - r * .82, y - r * .06, r * 1.64, r * .13, r * .03, '#b9c5c6'); box(g, x - r * .82, y - r * .06, r * 1.64, r * .05, r * .03, '#dfe8e8');
    box(g, x - r * .8, y + r * .09, r * 1.6, r * .46, r * .06, '#f4f1e8'); box(g, x - r * .8, y + r * .48, r * 1.6, r * .07, [0, 0, r * .06, r * .06], '#cfc9b8');
    box(g, x - r * .46, y + r * .2, r * .92, r * .28, r * .03, '#56645a'); box(g, x - r * .43, y + r * .225, r * .86, r * .23, r * .02, '#b4c9a6');
    g.fillStyle = INK; g.font = `700 ${r * .19}px ui-monospace,Menlo,Consolas,monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(readout + ' g', x, y + r * .345);
  }

  /* ---------- bowl ---------- */
  function restingPlace(p, i, n) { // the heap spreads and grows as n rises
    const fill = Math.min(1, n / 45), spread = p.u * (.52 + .26 * fill);
    const lift = -.13 + fill * .1 + (1 - p.u * p.u) * .36 * fill * (i / Math.max(1, n));
    return { x: Math.cos(p.a) * spread * bowl.r * .93, y: Math.sin(p.a) * spread * bowl.r * .385 - lift * bowl.r };
  }
  function drawPiece(g, p, i, n) {
    const q = restingPlace(p, i, n), wet = calm || broth.dry ? 0 : broth.level, s = bowl.r * .46;
    p.x = lerp(p.x, q.x, .14); p.y = lerp(p.y, q.y, .14);
    g.save(); g.translate(p.x, p.y - p.z + Math.sin(t * 2.2 + p.a * 5) * bowl.r * .014 * wet);
    g.rotate(p.rot + Math.sin(t * 1.6 + p.a * 3) * .05 * wet); g.scale(1 + p.sq * .3, 1 - p.sq * .3);
    g.drawImage(Sprites.get(p.id), -s / 2, -s / 2, s, s); g.restore();
  }
  function peony(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    for (const d of [-1, 1]) disc(g, d * 19, 3, 11, 5, '#3f8f5b', d * .4);
    for (let i = 0; i < 6; i++) disc(g, Math.cos(i / 6 * TAU) * 7, Math.sin(i / 6 * TAU) * 6, 6, 6, RED);
    disc(g, 0, 0, 6, 6, '#f59a8a'); disc(g, 0, 0, 3, 3, GOLD); g.restore();
  }
  function drawBowl(g) {
    const { x, y, r: R } = bowl, ry = R * .42, rx = R * .93, iy = R * .385;
    g.save(); g.translate(x, y); g.scale(1 + bowl.squash * .06, 1 - bowl.squash * .08);
    if (scaleShow < .5) disc(g, 0, R * .86, R * .72, R * .12, 'rgba(12,4,8,.4)');

    const body = new Path2D(); body.moveTo(-R, 0);
    body.bezierCurveTo(-R * .97, R * .5, -R * .62, R * .74, -R * .4, R * .78); body.lineTo(-R * .37, R * .86); body.quadraticCurveTo(0, R * .95, R * .37, R * .86);
    body.lineTo(R * .4, R * .78); body.bezierCurveTo(R * .62, R * .74, R * .97, R * .5, R, 0); body.closePath();
    g.fillStyle = clear ? '#d5e4e3' : '#fbf4e2'; g.fill(body);
    g.save(); g.clip(body); if (clear) { disc(g, 0, R * .2, R * .8, R * .5, '#c2d5d4'); disc(g, -R * .62, R * .32, R * .06, R * .24, 'rgba(255,255,255,.75)', -.5); }
    disc(g, R * .75, R * .3, R * .5, R * .9, 'rgba(60,110,110,.16)', .3);
    if (!clear) { g.strokeStyle = '#2b6f8f'; g.lineWidth = R * .03; g.beginPath(); g.ellipse(0, R * .1, R, ry * 1.02, 0, 0, Math.PI); g.stroke();
    for (const [a, s] of [[1.57, 1], [.88, .7], [2.26, .7]]) peony(g, Math.cos(a) * R * .86, Math.sin(a) * ry * .9 + R * .25, s * R / 100); }
    g.restore();

    disc(g, 0, 0, R, ry, clear ? '#f4fbfa' : '#fffaf0'); g.strokeStyle = clear ? '#a9c0bf' : '#2b6f8f'; g.lineWidth = R * .025; g.stroke();
    disc(g, 0, R * .012, rx, iy, clear ? '#b3c7c6' : '#d9cfb8');
    // clip to the bowl mouth: open above, cut by the front rim below
    g.save(); g.beginPath(); g.ellipse(0, R * .012, rx, iy, 0, 0, Math.PI); g.lineTo(-rx, -H * 2); g.lineTo(rx, -H * 2); g.closePath(); g.clip();
    disc(g, 0, R * .13, rx * .72, iy * .62, clear ? '#d0dfde' : '#ece3cd');

    const L = broth.level, n = pieces.length, cut = Math.floor(n * .45);
    const liquid = a => { if (L < .01) return; const k = (broth.dry ? .7 : 1) * (.55 + .42 * L); disc(g, 0, R * (.13 - .1 * L), rx * k, iy * k, rgb(broth.col, a)); };
    liquid(Math.min(1, L * 3));
    pieces.forEach((p, i) => { if (i < cut) drawPiece(g, p, i, n); });
    if (!broth.dry) liquid(.42 * L); // lower pieces look submerged
    if (L > .5) {
      const k = Math.min(1, (L - .5) * 2);
      for (const d of drops) {
        const a = d.a + (calm ? 0 : t * d.v), dx = Math.cos(a) * d.u * rx, dy = Math.sin(a) * d.u * iy + R * .03, s = R * d.s * k;
        disc(g, dx, dy, s * .05, s * .026, 'rgba(190,24,10,.82)'); disc(g, dx - s * .015, dy - s * .008, s * .013, s * .006, 'rgba(255,190,120,.8)');
      }
      g.lineWidth = 2;
      for (const b of bubbles) { g.strokeStyle = `rgba(255,248,225,${.75 * (1 - b.age)})`; g.beginPath(); g.ellipse(b.x * rx, b.y * iy + R * .03, R * .045 * b.age, R * .024 * b.age, 0, 0, TAU); g.stroke(); }
    }
    pieces.forEach((p, i) => { if (i >= cut) drawPiece(g, p, i, n); });
    if (L > .5) for (let i = 0; i < broth.spice * 3; i++) { // dried chillies
      const a = i * 2.4 + 1, u = .35 + (i % 3) * .17;
      g.save(); g.translate(Math.cos(a) * u * rx, Math.sin(a) * u * iy * .85 - R * .03); g.rotate(a);
      g.fillStyle = '#c21d14'; g.strokeStyle = '#fff3dc'; g.lineWidth = R * .02;
      g.beginPath(); g.moveTo(-R * .1, 0); g.quadraticCurveTo(0, -R * .055, R * .09, -R * .01); g.quadraticCurveTo(0, R * .035, -R * .1, 0); g.stroke(); g.fill();
      g.fillStyle = '#3f7d3e'; g.fillRect(R * .08, -R * .018, R * .035, R * .016); g.restore();
    }
    g.restore();
    if (broth.pour > 0) {
      const w = R * .07 * Math.min(1, broth.pour * 3), wob = calm ? 0 : Math.sin(t * 30) * .2; g.fillStyle = rgb(broth.to);
      g.beginPath(); g.moveTo(-w * .7, -y); g.lineTo(w * .7, -y); g.quadraticCurveTo(w * (1 + wob), -y * .4, w, 0); g.lineTo(-w, 0); g.quadraticCurveTo(-w * (1 - wob), -y * .4, -w * .7, -y); g.fill();
    }
    g.restore();
  }
  function drawSteam(g) { // steam curls like cloud motifs
    g.lineWidth = 6; g.lineCap = 'round';
    for (const s of steam) {
      const k = s.age, z = .5 + k * .7; g.save(); g.translate(s.x + Math.sin(k * 5 + s.p) * 16, s.y - k * bowl.r * 1.5); g.scale(s.d * z, z);
      g.strokeStyle = `rgba(247,236,212,${Math.sin(k * Math.PI) * .5})`; g.beginPath(); g.moveTo(0, 46); g.bezierCurveTo(-20, 28, 18, 14, 4, -6);
      for (let i = 0; i < 26; i++) { const q = 13 * (1 - i / 32), b = .4 - i * .27; g.lineTo(-8 + Math.cos(b) * q, -10 + Math.sin(b) * q); }
      g.stroke(); g.restore();
    }
  }
  const JUGGLED = ['shrimp', 'lotus', 'bokchoy', 'corn', 'beef', 'egg', 'shiitake', 'crab', 'enoki', 'broccoli'];
  function juggle(g) { // title screen: ingredients leap out of the bowl and back
    const n = JUGGLED.length;
    JUGGLED.forEach((id, i) => {
      const k = calm ? .15 + .7 * i / n : (t / 3.4 + i / n) % 1, d = i % 2 ? 1 : -1, arc = Math.sin(k * Math.PI);
      const reach = bowl.r * (.44 + (i % 5) * .1), rise = Math.min(bowl.y * .62, bowl.r * 1.7) * (.72 + (i % 3) * .14), s = bowl.r * .5 * Math.min(1, arc * 5);
      g.save(); g.translate(bowl.x + d * reach * (2 * k - 1), bowl.y - arc * rise); g.rotate((k - .5) * 4 * d);
      g.drawImage(Sprites.get(id), -s / 2, -s / 2, s, s); g.restore();
    });
  }
  /* ---------- simulation ---------- */
  function step(dt) {
    const k = 1 - Math.exp(-dt * 6);
    for (const q of ['x', 'y', 'r']) bowl[q] = lerp(bowl[q], goal[q], k);
    sway = lerp(sway, calm ? 0 : pointer, k * .5);
    table = lerp(table, mode === 'title' || mode === 'shops' ? 0 : 1, k);
    clear = mode === 'tongs' || mode === 'till'; scaleShow = lerp(scaleShow, mode === 'till' ? 1 : 0, k);
    bowl.vs += (-bowl.squash * 260 - bowl.vs * 14) * dt; bowl.squash += bowl.vs * dt;
    for (const p of pieces) {
      if (p.z > 0 || p.v) {
        p.v += bowl.r * 13 * dt; p.z -= p.v * dt;
        if (p.z <= 0) { p.z = 0; if (p.v > bowl.r * 1.4) { p.sv = 9; bowl.vs += 1.6; Sound.plop(); p.v *= -.28; } else p.v = 0; }
      }
      p.sv += (-p.sq * 320 - p.sv * 15) * dt; p.sq += p.sv * dt;
    }
    const gap = broth.want - broth.level; broth.level += Math.sign(gap) * Math.min(Math.abs(gap), dt * .8);
    broth.col = broth.col.map((v, i) => lerp(v, broth.to[i], k * .6)); broth.pour = Math.max(0, broth.pour - dt * .8);
    const hot = !calm && ((broth.level > .6 && !broth.dry) || mode === 'title');
    if (hot && Math.random() < dt * 2.2) steam.push({ x: bowl.x + rand(-.55, .55) * bowl.r, y: bowl.y - bowl.r * .3, age: 0, p: rand(0, 6), d: Math.random() < .5 ? -1 : 1 });
    if (hot && Math.random() < dt * 9) { const a = rand(0, TAU), u = rand(.4, .88); bubbles.push({ x: Math.cos(a) * u, y: Math.sin(a) * u, age: 0 }); }
    steam = steam.filter(s => (s.age += dt / 3) < 1); bubbles = bubbles.filter(b => (b.age += dt * 1.6) < 1);
  }
  function frame(now) {
    const dt = Math.max(0, Math.min(.034, (now - last) / 1000)); last = now; t += dt; step(dt);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); requestAnimationFrame(frame);
    if (mode === 'room') return Room.draw(c, dt, W, H, dpr);
    if (mode === 'tongs') { Tongs.back(c, dt); drawBowl(c); return Tongs.front(c); }
    const indoors = mode === 'till' || mode === 'broth' || mode === 'bill';
    for (const l of indoors ? [interior(mode === 'bill' ? 'wood' : 'brick')] : layers) c.drawImage(l.k, -l.pad - sway * l.depth, 0, W + l.pad * 2, H);
    lanterns(c); drawTable(c); drawScale(c);
    if (mode !== 'shops') { drawBowl(c); if (mode === 'title') juggle(c); drawSteam(c); }
  }
  function place() {
    const wide = W > 820, till = mode === 'till', set = (x, y, r) => Object.assign(goal, { x, y, r });
    if (mode === 'title') wide ? set(W * .7, H * .7, Math.min(W * .2, H * .29)) : set(W / 2, H * .78, Math.min(W * .36, H * .17));
    else if (mode === 'shops') set(W / 2, H * 1.5, 120);
    else if (mode === 'tongs') wide ? set(W * .82, H * .52, Math.min(W * .155, H * .3)) : set(W / 2, H * .7, Math.min(W * .34, H * .15));
    else if (wide) set(W * .27, H * (till ? .46 : .54), Math.min(W * .21, H * .31));
    else set(W / 2, H * (till ? .22 : .27), Math.min(W * .33, H * (till ? .125 : .155)));
  }
  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    stage.width = W * dpr; stage.height = H * dpr; inside = {}; build(); place(); if (mode === 'tongs') Tongs.layout(W, H);
  }
  addEventListener('resize', resize);
  addEventListener('pointermove', e => { pointer = e.clientX / W - .5; });
  resize(); Object.assign(bowl, goal); requestAnimationFrame(frame);

  return {
    setMode(m) { const jump = mode === 'room'; mode = m; place(); if (jump) Object.assign(bowl, goal); },
    /* Let a piece fall into the bowl from a screen point; uid links it to game state. */
    add(id, uid, x, y) {
      // land near the drop point, rolling toward whichever nearby spot is least crowded
      const cx = Math.max(-.6, Math.min(.6, (x - bowl.x) / bowl.r)), room = .35 + Math.min(.45, pieces.length / 60), recent = pieces.slice(-24);
      let best = null;
      for (let i = 0; i < 10; i++) {
        const dx = cx + rand(-room, room), dy = rand(-1, 1) * (room + .2), len = Math.max(1, Math.hypot(dx, dy)), q = [dx / len, dy / len];
        const gap = Math.min(9, ...recent.map(p => Math.hypot(Math.cos(p.a) * p.u - q[0], Math.sin(p.a) * p.u - q[1]))); if (!best || gap > best.gap) best = { q, gap };
      }
      pieces.push({ id, uid, a: Math.atan2(best.q[1], best.q[0]), u: Math.hypot(...best.q), rot: rand(-.7, .7), x: x - bowl.x, y: 0, z: Math.max(bowl.r * .3, bowl.y - y), v: 0, sq: 0, sv: 0 });
    },
    remove(uid) { pieces = pieces.filter(p => p.uid !== uid); },
    /* uids of up to `max` topmost pieces within `rad` of a screen point */
    near(x, y, rad, max) { return pieces.filter(p => Math.hypot(bowl.x + p.x - x, bowl.y + p.y - y) < rad).slice(-max).map(p => p.uid); },
    overBowl(x, y) { return Math.abs(x - bowl.x) < bowl.r * .95 && y > bowl.y - bowl.r * 1.3 && y < bowl.y + bowl.r * .6; },
    clear() { pieces = []; steam = []; drops = []; broth.level = broth.want = broth.pour = broth.spice = 0; },
    pour(b) {
      broth.to = hex(b.color); if (broth.level < .02) broth.col = [...broth.to];
      broth.dry = !!b.dry; broth.want = 1; broth.pour = b.dry ? 0 : 1; if (!b.dry) Sound.pour();
    },
    spice(n, oily) { broth.spice = n; drops = Array.from({ length: n * 9 + (oily ? 8 : 0) }, () => ({ a: rand(0, TAU), u: rand(.45, .9), v: rand(-.06, .06), s: rand(.5, 1.3) })); },
    thud() { bowl.vs += 9; Sound.thud(); },
    readout(s) { readout = s; },
  };
})();
