/* Game flow: title → shops → room ⇄ tongs → till → broth → room → bill.
   Owns state and the DOM; Room and Tongs report back through their `on` callbacks. */
(() => {
  const $ = id => document.getElementById(id);
  const euro = n => '€' + n.toFixed(2);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const state = { screen: 'title', shop: null, bowl: [], phase: 'bowl', shelf: 0, guess: null, broth: null, spice: 1 };
  let uid = 0;
  const grams = () => state.bowl.reduce((s, b) => s + b.g, 0);

  function go(screen) {
    state.screen = document.body.dataset.screen = screen;
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== screen;
    Scene.setMode(screen);
    enter[screen]?.();
    $(screen).querySelector('[tabindex="-1"]')?.focus({ preventScroll: true });
  }

  const enter = {
    shops() { resetBowl(); },
    room() { document.activeElement?.blur(); renderRoom(); },
    tongs() { document.activeElement?.blur(); renderTongs(); },
    till() {
      $('guessing').hidden = false; $('weighed').hidden = true; Scene.readout('– – –');
      // a vague hint: the true weight sits somewhere random inside a 200 g band
      const low = Math.max(0, Math.round((grams() - 30 - Math.random() * 140) / 50) * 50);
      $('heft').textContent = `You lift the bowl. Feels like somewhere between ${low} and ${low + 200} g.`;
      setTimeout(() => Scene.thud(), 380); showGuess();
    },
    broth() {
      const { broths, brothNote } = state.shop; $('broth-note').textContent = brothNote || '';
      $('broths').replaceChildren(...broths.map(id => {
        const b = BROTHS[id], n = el('button', 'pot', `<b lang="zh">${b.zh}</b>${b.name}`); n.style.setProperty('--c', b.color);
        n.setAttribute('aria-pressed', 'false');
        n.onclick = () => { state.broth = id; press($('broths'), n); Scene.pour(b); Scene.spice(state.spice, b.oily); $('to-seat').disabled = false; };
        return n;
      }));
      $('to-seat').disabled = true;
      press($('spices'), $('spices').children[state.spice]);
    },
    bill: renderBill,
  };
  const press = (group, on) => { for (const b of group.children) b.setAttribute('aria-pressed', String(b === on)); };

  function resetBowl() { state.bowl = []; state.guess = state.broth = null; state.spice = 1; state.phase = 'bowl'; Scene.clear(); }
  function enterShop() { resetBowl(); Room.enterShop(state.shop); go('room'); }

  /* ---------- shops ---------- */
  function showBest() {
    const best = localStorage.getItem('mala.best');
    $('best').textContent = best === null ? '' : `Your closest guess so far: ${euro(+best)} off`;
  }
  $('shop-list').append(...SHOPS.map(s => {
    const card = el('div', 'shop'); card.style.setProperty('--c', s.color);
    const open = el('button', 'open', `<span class="sign">${s.name}<span lang="zh">${s.zh}</span></span><span class="awning"></span>
      <span class="price">${euro(s.price)} <small>/ 100 g</small></span>
      <span class="where">${s.address}${s.min ? `<br>${s.min} g minimum` : ''}</span>`);
    open.onclick = () => { state.shop = s; for (const l of document.querySelectorAll('.shop-line')) l.textContent = `${s.name}, ${euro(s.price)} / 100 g${s.min ? `, ${s.min} g minimum` : ''}`; enterShop(); };
    const src = el('a', '', `Source: ${s.src}`); src.href = s.url; src.target = '_blank'; src.rel = 'noopener';
    card.append(open, src); return card;
  }));
  $('checked').textContent = `Prices were collected online on ${CHECKED} from listings, articles and visitor posts, some of them from 2024. Restaurants may have changed them since, and this list may not be complete.`;
  $('unpriced').append(...UNPRICED.map(u => el('li', '', `${u.name}, ${u.address} (${u.note})`)));

  /* ---------- room ---------- */
  const SHELVES = CATEGORIES.map((_, i) => 'shelf' + i);
  const isTable = id => id.startsWith('table');
  const label = id => id === 'rack' ? 'Take a bowl and tongs' : id === 'till' ? 'Weigh my bowl' : isTable(id) ? 'Sit here' : `Open ${CATEGORIES[+id[5]].name.toLowerCase()}`;
  function renderRoom() {
    const goals = { bowl: 'First, take a bowl and tongs from the rack on the left.', fill: state.bowl.length ? 'Keep filling from the fridge, or take your bowl to the till.' : 'Go to the fridge and fill your bowl.', seat: 'Your number is ready. Pick a free table.' };
    $('goal').textContent = goals[state.phase]; $('howto').hidden = state.phase !== 'bowl';
    Room.setActive({ bowl: ['rack'], fill: state.bowl.length ? [...SHELVES, 'till'] : SHELVES, seat: Object.keys(Room.stations).filter(isTable) }[state.phase]);
    Room.carry(state.phase === 'fill' ? 'clear' : null, state.bowl.map(b => b.id)); $('use').hidden = true;
  }
  Room.on.near = id => { $('use').hidden = !id; if (id) $('use').textContent = label(id); };
  Room.on.use = id => {
    if (state.screen !== 'room') return;
    Room.stopKeys();
    if (id === 'rack') { state.phase = 'fill'; Sound.grab(); renderRoom(); }
    else if (id === 'till') go('till');
    else if (isTable(id)) { $('use').hidden = true; $('goal').textContent = 'Here it comes…'; Room.sit(id, () => { if (state.screen === 'room') go('bill'); }); }
    else { state.shelf = +id[5]; go('tongs'); }
  };
  $('use').onclick = () => Room.near && Room.on.use(Room.near);

  /* ---------- tongs ---------- */
  function renderTongs() {
    const n = CATEGORIES.length, i = state.shelf; Tongs.open(CATEGORIES[i]);
    $('prev-shelf').textContent = '← ' + CATEGORIES[(i + n - 1) % n].name; $('next-shelf').textContent = CATEGORIES[(i + 1) % n].name + ' →';
    Tongs.on.say('Press and hold to squeeze the tongs, carry, then let go over the bowl.');
  }
  const turn = d => () => { Tongs.close(); state.shelf = (state.shelf + d + CATEGORIES.length) % CATEGORIES.length; renderTongs(); };
  $('prev-shelf').onclick = turn(-1); $('next-shelf').onclick = turn(1);
  $('step-back').onclick = () => { Tongs.close(); go('room'); };
  Tongs.on.say = msg => { $('tong-msg').textContent = msg; };
  Tongs.on.drop = (p, x, y) => {
    if (state.bowl.length >= MAX_PIECES || grams() + p.g > MAX_GRAMS) { Tongs.on.say('The bowl is full. Take something out, or go and weigh it.'); return false; }
    const piece = { uid: ++uid, id: p.id, g: p.g }; state.bowl.push(piece); Scene.add(p.id, piece.uid, x, y); return true;
  };
  Tongs.on.lift = (x, y, rad) => Scene.near(x, y, rad, 3).map(id => { const [b] = state.bowl.splice(state.bowl.findIndex(q => q.uid === id), 1); Scene.remove(id); return { id: b.id, g: b.g }; });

  /* ---------- input for the two canvas screens ---------- */
  const stage = $('stage');
  stage.addEventListener('pointerdown', e => { if (state.screen === 'room') Room.tap(e.clientX, e.clientY); if (state.screen === 'tongs') { stage.setPointerCapture(e.pointerId); Tongs.down(e); } });
  stage.addEventListener('pointermove', e => { if (state.screen === 'tongs') Tongs.move(e); });
  for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, () => { if (state.screen === 'tongs') Tongs.up(); });
  addEventListener('keydown', e => {
    const onButton = document.activeElement?.tagName === 'BUTTON';
    if (state.screen === 'room') { if ((e.code === 'KeyE' || (e.code === 'Enter' && !onButton)) && !e.repeat && Room.near) Room.on.use(Room.near); else if (!Room.key(e.code, true)) return; e.preventDefault(); }
    if (state.screen === 'tongs' && !(e.code === 'Space' && (onButton || e.repeat)) && Tongs.key(e.code, true)) e.preventDefault();
  });
  addEventListener('keyup', e => { Room.key(e.code, false); if (e.code !== 'Space') Tongs.key(e.code, false); });
  addEventListener('blur', () => Room.stopKeys());

  /* ---------- till ---------- */
  const showGuess = () => { $('guess-out').textContent = euro(+$('guess').value); };
  $('guess').oninput = () => { showGuess(); Sound.tick(); };
  $('to-room').onclick = () => go('room');
  $('lock').onclick = () => {
    state.guess = +$('guess').value; $('guessing').hidden = true; $('weighed').hidden = false;
    $('weighed-msg').textContent = `Your guess is locked at ${euro(state.guess)}. The scale is settling…`;
    const target = grams(), t0 = performance.now(), { min } = state.shop;
    (function roll(now) {
      if (state.screen !== 'till') return;
      const k = Math.max(0, Math.min(1, (now - t0) / 1300)); Scene.readout(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) return requestAnimationFrame(roll);
      $('weighed-msg').textContent = `${target} g. Your guess is locked at ${euro(state.guess)}.` + (min && target < min ? ` That is under the ${min} g minimum, so you pay for ${min} g.` : '') + ' The bill comes after the broth.';
    })(t0);
  };

  /* ---------- broth ---------- */
  $('spices').append(...SPICE.map((s, i) => {
    const b = el('button', '', `<b lang="zh">${s.zh}</b>${s.name}`);
    b.onclick = () => { state.spice = i; press($('spices'), b); Scene.spice(i, state.broth && BROTHS[state.broth].oily); Sound.grab(); }; return b;
  }));
  $('to-seat').onclick = () => { state.phase = 'seat'; go('room'); };

  /* ---------- bill ---------- */
  function renderBill() {
    const { shop, guess } = state, g = grams(), { billed, total } = bill(shop, g), r = rate(guess, total), off = Math.abs(guess - total);
    const row = (a, b, cls = '') => `<div class="row ${cls}"><span>${a}</span><span>${b}</span></div>`;
    const lines = Object.values(ITEMS).map(it => { const got = state.bowl.filter(b => b.id === it.id); return got.length ? row(`${it.name} × ${got.length}`, `${got.reduce((s, b) => s + b.g, 0)} g`) : ''; }).join('');
    const elsewhere = SHOPS.map(s => ({ s, p: bill(s, g).total })).sort((a, b) => a.p - b.p).map(({ s, p }) => row(`${s.name} (${s.arr})`, euro(p), s === shop ? 'here' : '')).join('');
    $('receipt').innerHTML = `<h2>${shop.name}</h2><p class="c small">${shop.address}</p><hr>
      ${row('Weight', `${g} g`)}${billed > g ? row('Billed at minimum', `${billed} g`) : ''}${row('Price per 100 g', euro(shop.price))}
      ${row(`${BROTHS[state.broth].name}, heat: ${SPICE[state.spice].name.toLowerCase()}`, 'included')}
      ${row('Total', euro(total), 'total')}${row('Your guess', euro(guess))}<hr>
      <div class="verdict"><div class="stamp" lang="zh">${r.zh}</div><div><h3>${r.title}</h3><p>${off < .005 ? 'Exactly right.' : `${euro(off)} off.`} ${r.line}</p></div></div><hr>
      <h3>The same bowl around Paris</h3>${elsewhere}<hr><h3>In your bowl</h3>${lines}`;
    $('receipt').scrollTop = 0; $('receipt').style.animation = 'none'; void $('receipt').offsetWidth; $('receipt').style.animation = '';
    const best = localStorage.getItem('mala.best');
    if (best === null || off < +best) localStorage.setItem('mala.best', off.toFixed(2));
    for (let i = 0; i < 17; i++) setTimeout(Sound.tick, i * 100);
    setTimeout(() => { if (off / total <= .08) Sound.win(); else Sound.thud(); }, 1850);
  }
  $('again').onclick = enterShop;

  for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => go(b.dataset.go));
  const soundLabel = () => { $('sound').textContent = Sound.on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', String(Sound.on)); };
  $('sound').onclick = () => { Sound.toggle(); soundLabel(); };
  soundLabel(); showBest();
})();
