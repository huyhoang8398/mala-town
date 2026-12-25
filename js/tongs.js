/* Close-up of one fridge section, worked with tongs.
   Press to squeeze, carry while holding, release to let go. How many pieces you get depends on
   what is really between the tips; jerky moves shake pieces loose. Nothing here shows a weight. */
const Tongs = (() => {
  const say = window.t; // `t` is the clock in this file
  const TAU = Math.PI * 2, STEEL = '#dfe8e6';
  const rand = (a, b) => a + Math.random() * (b - a), lerp = (a, b, k) => a + (b - a) * k;
  const on = { drop() { return true; }, lift() { return []; }, say() {} };
  let trays = [], cat = null, W = 0, H = 0, falling = [], held = [], t = 0;
  const tip = { x: 0, y: 0, px: 0, py: 0, speed: 0, grip: 0, down: false, tried: false, touch: 0 }, keys = new Set();

  const fresh = (tray, pop = 0) => { // piles are denser in the middle
    const a = rand(0, TAU), r = Math.sqrt(-Math.log(1 - Math.random() * .9)) * .24;
    return { x: Math.max(-.36, Math.min(.36, Math.cos(a) * r)), y: Math.max(-.27, Math.min(.27, Math.sin(a) * r * .85)), rot: rand(-1.2, 1.2), g: Math.round(tray.item.g * rand(.8, 1.2)), pop };
  };
  const byDepth = (a, b) => a.y - b.y;
  function open(category) {
    cat = category; held = []; falling = []; tip.down = false; tip.grip = 0;
    trays = cat.items.map(item => { const tr = { item, max: item.big ? 5 : 17, wait: 0, pieces: [] }; while (tr.pieces.length < tr.max) tr.pieces.push(fresh(tr, 1)); tr.pieces.sort(byDepth); return tr; });
    layout(innerWidth, innerHeight);
  }
  function layout(w, h) {
    W = w; H = h; const wide = W > 820, n = trays.length > 9 ? 4 : trays.length > 4 ? 3 : 2, rows = Math.ceil(trays.length / n);
    const area = wide ? { x: 30, y: 118, w: W * .64 - 40, h: H - 228 } : { x: 8, y: 66, w: W - 16, h: H * .47 };
    trays.forEach((tr, i) => { const gw = area.w / n, gh = area.h / rows; Object.assign(tr, { x: area.x + (i % n) * gw + 5, y: area.y + Math.floor(i / n) * gh + 4, w: gw - 10, h: gh - (wide ? 48 : 44) }); tr.size = Math.min(tr.w * .42, tr.h * .5) * (tr.item.big ? 1.35 : 1); });
    if (!tip.x) { tip.x = tip.px = W * .55; tip.y = tip.py = H * .5; }
  }
  const trayAt = (x, y) => trays.find(r => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h);
  const reach = () => Math.min(W, H) * .046;
  const spot = (tr, p) => [tr.x + tr.w * (.5 + p.x), tr.y + tr.h * (.5 + p.y)];

  function squeeze() { // tips have met: take whatever is between them
    tip.tried = true; const tr = trayAt(tip.x, tip.y);
    if (tr) {
      const hits = tr.pieces.map(p => ({ p, d: Math.hypot(spot(tr, p)[0] - tip.x, spot(tr, p)[1] - tip.y) })).filter(q => q.d < reach() * (tr.item.big ? 1.6 : 1)).sort((a, b) => a.d - b.d).slice(0, tr.item.big ? 1 : 6);
      held = hits.map(({ p }) => ({ id: tr.item.id, g: p.g, rot: p.rot, dx: rand(-.3, .3), dy: rand(-.15, .45) })); tr.pieces = tr.pieces.filter(p => !hits.some(q => q.p === p));
      if (held.length) { Sound.grab(); on.say(say('Got it: {s}. Keep holding, and let go over the bowl.', { s: tr.item.name })); } else on.say(say('Nothing between the tips. Aim for the pile.'));
    } else {
      held = on.lift(tip.x, tip.y, reach()).map(p => ({ ...p, rot: 0, dx: rand(-.3, .3), dy: rand(-.15, .45) }));
      if (held.length) { Sound.back(); on.say(say('Lifted out of the bowl. Let go away from the bowl to put it back.')); }
    }
  }
  function letGo(p, slipped) {
    if (Scene.overBowl(tip.x, tip.y) && on.drop(p, tip.x, tip.y)) return;
    const tr = trays.find(q => q.item.id === p.id); // home tray, or simply off to the shelf it came from
    falling.push({ ...p, x: tip.x, y: tip.y, tr, k: 0, sx: tip.x, sy: tip.y }); if (slipped) Sound.back();
  }
  function release() { const all = held; held = []; for (const p of all) letGo(p); }

  function update(dt) {
    t += dt; let kx = 0, ky = 0; for (const k of keys) { kx += { ArrowLeft: -1, ArrowRight: 1 }[k] || 0; ky += { ArrowUp: -1, ArrowDown: 1 }[k] || 0; }
    tip.x = Math.max(0, Math.min(W, tip.x + kx * 520 * dt)); tip.y = Math.max(0, Math.min(H, tip.y + ky * 520 * dt));
    const v = Math.hypot(tip.x - tip.px, tip.y - tip.py) / Math.max(dt, .008); tip.speed = lerp(tip.speed, v, .3); tip.vx = lerp(tip.vx || 0, (tip.x - tip.px) / Math.max(dt, .008), .2); tip.px = tip.x; tip.py = tip.y;
    const want = tip.down ? (held.length ? .72 : 1) : 0; tip.grip += Math.sign(want - tip.grip) * Math.min(Math.abs(want - tip.grip), dt * 7);
    if (tip.down && !tip.tried && tip.grip > .7) squeeze();
    const limit = Math.min(W, H) * 2.6; // jerky carrying shakes the outer pieces loose
    if (held.length && tip.speed > limit) { const i = held.findIndex(p => Math.random() < dt * 2.2 * (ITEMS[p.id].slippery ? 3 : 1)); if (i >= 0) { const [p] = held.splice(i, 1); letGo(p, true); on.say(say('Too fast, one slipped out of the tongs.')); } }
    falling = falling.filter(p => { p.k += dt * 2.6; const [x, y] = p.tr ? [p.tr.x + p.tr.w / 2, p.tr.y + p.tr.h / 2] : [p.sx, H + 80]; p.x = lerp(p.sx, x, p.k); p.y = lerp(p.sy, y, p.k) - Math.sin(p.k * Math.PI) * 60; if (p.k < 1) return true; if (p.tr) { p.tr.pieces.push({ ...fresh(p.tr, 1), g: p.g }); p.tr.pieces.sort(byDepth); } return false; });
    for (const tr of trays) { for (const p of tr.pieces) p.pop = Math.min(1, p.pop + dt * 4); if (tr.pieces.length < tr.max && (tr.wait += dt) > .8 && trayAt(tip.x, tip.y) !== tr) { tr.wait = 0; tr.pieces.push(fresh(tr)); tr.pieces.sort(byDepth); } }
  }

  const rect = (g, x, y, w, h, fill, r = 0) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const sprite = (g, id, x, y, s, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(Sprites.get(id), -s / 2, -s / 2, s, s); g.restore(); };
  function back(g, dt) { // fridge, trays; drawn behind the bowl
    update(dt); const wide = W > 820; g.fillStyle = '#dfe6d6'; g.fillRect(0, 0, W, H); g.fillStyle = '#cfd9ca'; for (let x = 0; x < W; x += 16) g.fillRect(x, 0, 6, H);
    if (wide) { rect(g, W * .64, 0, W, H, '#8f2b33'); rect(g, W * .64, 0, 8, H, '#e9b44c'); }
    else { rect(g, 0, H * .56, W, H, '#8f2b33'); rect(g, 0, H * .56, W, 5, '#e9b44c'); }
    for (const tr of trays) {
      rect(g, tr.x - 3, tr.y + 8, tr.w + 6, tr.h + 2, 'rgba(30,50,50,.3)', 16); rect(g, tr.x, tr.y, tr.w, tr.h, '#eef3f1', 14); rect(g, tr.x + 7, tr.y + 7, tr.w - 14, tr.h - 14, '#8fa0a1', 9); rect(g, tr.x + 10, tr.y + 14, tr.w - 20, tr.h - 24, '#b6c3c3', 8);
      g.save(); g.beginPath(); g.roundRect(tr.x + 2, tr.y - tr.h * .2, tr.w - 4, tr.h * 1.2 - 3, 12); g.clip(); for (const p of tr.pieces) { const [x, y] = spot(tr, p); sprite(g, tr.item.id, x, y - (1 - p.pop) * 40, tr.size * (.6 + .4 * p.pop), p.rot); } g.restore();
      const lw = Math.min(tr.w - 2, 190), lx = tr.x + tr.w / 2 - lw / 2, ly = tr.y + tr.h + 5, { color, ink } = GROUPS[tr.item.group], sure = tr.item.sure;
      rect(g, lx, ly, lw, 34, color, 5); if (!sure) rect(g, lx + 2, ly + 2, lw - 4, 30, '#fbf4e2', 4); g.fillStyle = sure ? ink || '#fff' : '#3b3a36';
      // pale label = typical food, not confirmed at this restaurant
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '700 14px "Noto Sans SC",sans-serif'; g.fillText(tr.item.zh, tr.x + tr.w / 2, ly + 10, lw - 8); g.font = '12px "Noto Sans","Noto Sans SC",sans-serif'; g.fillText(tr.item.name, tr.x + tr.w / 2, ly + 25, lw - 8);
    }
  }
  function arm(g, side, L) {
    const open = (1 - tip.grip) * .2 + .045; g.save(); g.rotate(.5); g.translate(0, -L); g.rotate(-side * open); // pivots at the handle end
    const w = L * .05; g.strokeStyle = 'rgba(20,40,40,.35)'; g.lineWidth = 2; g.fillStyle = side < 0 ? '#b9c7c6' : STEEL; g.beginPath(); g.moveTo(-w * .6, 0); g.lineTo(w * .6, 0); g.lineTo(w * .7 + side * L * .02, L * .72); g.quadraticCurveTo(side * L * .1 + w, L * .88, w * .5, L * 1.03); g.lineTo(-w * .5, L * 1.03); g.quadraticCurveTo(side * L * .1 - w, L * .88, -w * .7 + side * L * .02, L * .72); g.closePath(); g.fill(); g.stroke();
    rect(g, -w * .95, -L * .04, w * 1.9, L * .5, side < 0 ? '#a92c1b' : '#d8402b', w * .9); g.restore();
  }
  function front(g) { // everything above the bowl
    for (const p of falling) sprite(g, p.id, p.x, p.y, 70, p.k * 4);
    const L = Math.min(W, H) * .42, s = Math.min(W, H) * .125, sag = Math.max(-.5, Math.min(.5, -(tip.vx || 0) / 2200));
    g.save(); g.translate(tip.x + 14, tip.y + 26); g.fillStyle = 'rgba(20,30,30,.2)'; g.beginPath(); g.ellipse(0, 0, s * .5, s * .2, 0, 0, TAU); g.fill(); g.restore();
    g.save(); g.translate(tip.x, tip.y); arm(g, -1, L); g.save(); g.rotate(sag); for (const p of held) sprite(g, p.id, p.dx * s, p.dy * s, ITEMS[p.id].big ? s * 1.35 : s, p.rot); g.restore(); arm(g, 1, L); g.restore();
  }
  const aim = e => { const lift = e.pointerType === 'touch' ? 54 : 0; tip.x = e.clientX; tip.y = e.clientY - lift; }; // keep the tips clear of the finger
  const press = () => { if (!tip.down) { tip.down = true; tip.tried = false; } }, unpress = () => { if (tip.down) { tip.down = false; release(); } };
  return {
    on, open, layout, back, front,
    move: aim, down(e) { aim(e); if (e.pointerType === 'touch') { tip.px = tip.x; tip.py = tip.y; } press(); }, up() { unpress(); },
    /* arrows move, space squeezes and lets go */
    key(code, down) { if (code.startsWith('Arrow')) { down ? keys.add(code) : keys.delete(code); return true; } if (code === 'Space') { if (down) tip.down ? unpress() : press(); return true; } return false; },
    close() { unpress(); keys.clear(); held = []; falling = []; },
    get state() { return { trays, tip, held }; },
  };
})();
