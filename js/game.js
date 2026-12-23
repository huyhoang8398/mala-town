/* Game flow: title → shops → pick → till → broth → bill. Owns state and the DOM. */
(() => {
  const $ = id => document.getElementById(id);
  const euro = n => '€' + n.toFixed(2);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const state = { screen: 'title', shop: null, bowl: [], tab: 'veg', guess: null, broth: null, spice: 1 };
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
    pick() { renderTrays(); say('Tap a tray to grab some. Tap a piece in the bowl to put it back.'); },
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
        n.onclick = () => { state.broth = id; press($('broths'), n); Scene.pour(b); Scene.spice(state.spice, b.oily); $('to-bill').disabled = false; };
        return n;
      }));
      $('to-bill').disabled = true;
      press($('spices'), $('spices').children[state.spice]);
    },
    bill: renderBill,
  };
  const press = (group, on) => { for (const b of group.children) b.setAttribute('aria-pressed', String(b === on)); };
  const say = msg => { $('pick-msg').textContent = msg; };

  function resetBowl() { state.bowl = []; state.guess = state.broth = null; state.spice = 1; Scene.clear(); }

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
    open.onclick = () => { state.shop = s; for (const l of document.querySelectorAll('.shop-line')) l.textContent = `${s.name}, ${euro(s.price)} / 100 g${s.min ? `, ${s.min} g minimum` : ''}`; go('pick'); };
    const src = el('a', '', `Source: ${s.src}`); src.href = s.url; src.target = '_blank'; src.rel = 'noopener';
    card.append(open, src); return card;
  }));
  $('checked').textContent = `Prices were collected online on ${CHECKED} from listings, articles and visitor posts, some of them from 2024. Restaurants may have changed them since, and this list may not be complete.`;
  $('unpriced').append(...UNPRICED.map(u => el('li', '', `${u.name}, ${u.address} (${u.note})`)));

  /* ---------- pick ---------- */
  $('tabs').append(...CATEGORIES.map(cat => {
    const b = el('button', '', `<b lang="zh">${cat.zh}</b>${cat.name}`);
    b.onclick = () => { state.tab = cat.id; renderTrays(); }; return b;
  }));
  function renderTrays() {
    const i = CATEGORIES.findIndex(c => c.id === state.tab); press($('tabs'), $('tabs').children[i]);
    $('trays').replaceChildren(...CATEGORIES[i].items.map(it => {
      const b = el('button', 'tray', `<img alt="" src="${Sprites.url(it.id)}">${it.name}<span lang="zh">${it.zh}</span><i hidden></i>`);
      b.dataset.id = it.id; b.onclick = () => grab(it, b); return b;
    }));
    counts();
  }
  function counts() {
    for (const b of $('trays').children) { const n = state.bowl.filter(x => x.id === b.dataset.id).length, i = b.querySelector('i'); i.hidden = !n; i.textContent = n; }
    $('undo').disabled = $('to-till').disabled = !state.bowl.length;
  }
  function grab(it, tray) {
    const g = Math.round(it.g * (.82 + Math.random() * .36)); // no two grabs weigh the same
    if (state.bowl.length >= MAX_PIECES || grams() + g > MAX_GRAMS) return say('The bowl is full. Put something back, or go and weigh it.');
    const piece = { uid: ++uid, id: it.id, g }; state.bowl.push(piece);
    Scene.drop(it.id, piece.uid, tray.getBoundingClientRect()); Sound.grab(); say(`${it.name} in the bowl.`); counts();
  }
  function putBack(id) {
    const i = state.bowl.findIndex(b => b.uid === id); if (i < 0) return;
    const [b] = state.bowl.splice(i, 1); Scene.remove(id); Sound.back(); say(`${ITEMS[b.id].name} back on the shelf.`); counts();
  }
  $('undo').onclick = () => state.bowl.length && putBack(state.bowl.at(-1).uid);
  $('stage').addEventListener('pointerdown', e => { if (state.screen === 'pick') { const id = Scene.hit(e.clientX, e.clientY); if (id) putBack(id); } });
  $('to-till').onclick = () => go('till');

  /* ---------- till ---------- */
  const showGuess = () => { $('guess-out').textContent = euro(+$('guess').value); };
  $('guess').oninput = () => { showGuess(); Sound.tick(); };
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
  $('to-bill').onclick = () => go('bill');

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
  $('again').onclick = () => { resetBowl(); go('pick'); };

  for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => go(b.dataset.go));
  const soundLabel = () => { $('sound').textContent = Sound.on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', String(Sound.on)); };
  $('sound').onclick = () => { Sound.toggle(); soundLabel(); };
  soundLabel(); showBest();
})();
