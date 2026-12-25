/* Game flow: title → shops → room ⇄ tongs → till → broth → room → bill.
   Owns state and the DOM; Room and Tongs report back through their `on` callbacks. */
(() => {
  const $ = id => document.getElementById(id);
  const euro = n => Lang.money(n);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const state = { screen: 'title', shop: null, bowl: [], phase: 'bowl', shelf: 0, guess: null, broth: null, spice: 1, sides: new Set(), mode: 'ticket', challenge: null, heft: 0 };
  let uid = 0;
  const grams = () => state.bowl.reduce((s, b) => s + b.g, 0);

  function go(screen) {
    state.screen = document.body.dataset.screen = screen;
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== screen;
    Scene.setMode(screen);
    enter[screen]?.(); renderTicket();
    $(screen).querySelector('[tabindex="-1"]')?.focus({ preventScroll: true });
  }

  const enter = {
    shops() { resetBowl(); state.challenge = null; renderShops(); },
    room() { document.activeElement?.blur(); renderRoom(); },
    tongs() { document.activeElement?.blur(); if (innerWidth <= 820) $('ticket').open = false; renderTongs(); },
    till() {
      $('guessing').hidden = false; $('weighed').hidden = true; Scene.readout('– – –');
      // a vague 200 g band; its offset is fixed per bowl, so coming back does not narrow it down
      const low = Math.max(0, Math.round((grams() - state.heft) / 50) * 50);
      $('heft').textContent = t('You lift the bowl. Feels like somewhere between {a} and {b} g.', { a: low, b: low + 200 });
      const note = state.challenge.note; $('guess-box').hidden = !!note; $('lock').textContent = t(note ? 'Weigh it' : 'Lock my guess');
      $('till-title').firstChild.textContent = note ? t('Is this {p} or less?', { p: Challenge.euros(note) }) : t('What will the bowl cost?');
      setTimeout(() => Scene.thud(), 380); showGuess();
    },
    broth() {
      const { broths, sides, menuSrc } = state.shop; $('broth-note').textContent = t('Broths from: {s}.', { s: t(menuSrc) });
      $('side-box').hidden = !sides; $('sides').replaceChildren(...(sides || []).map((s, i) => {
        const n = el('button', '', `<b lang="zh">${s[1]}</b>${t(s[0])}<br>${euro(s[2])}`); n.setAttribute('aria-pressed', 'false');
        n.onclick = () => { const on = !state.sides.delete(i); if (on) state.sides.add(i); n.setAttribute('aria-pressed', String(on)); Sound.grab(); }; return n;
      }));
      state.sides.clear();
      $('broths').replaceChildren(...broths.map(id => {
        const b = BROTHS[id], n = el('button', 'pot', `<span><b lang="zh">${b.zh}</b>${b.name}${b.heat ? `<span class="heat" role="img" aria-label="${t('heat {n} of 3', { n: b.heat })}">${'<i></i>'.repeat(b.heat)}</span>` : ''}</span>`); n.style.setProperty('--c', b.color);
        n.setAttribute('aria-pressed', 'false');
        n.onclick = () => { state.broth = id; press($('broths'), n); Scene.pour(b); Scene.spice(state.spice, b.oily); $('to-seat').disabled = false; renderTicket(); };
        return n;
      }));
      $('to-seat').disabled = true;
      renderSpices();
    },
    bill: renderBill,
  };
  const press = (group, on) => { for (const b of group.children) b.setAttribute('aria-pressed', String(b === on)); };

  function resetBowl() { state.bowl = []; state.guess = state.broth = null; state.spice = 1; state.phase = 'bowl'; state.heft = 30 + Math.random() * 140; Scene.clear(); }
  function enterShop(challenge) {
    resetBowl(); state.challenge = challenge || Challenge.make(state.mode, state.shop, Passport.level(state.shop.id));
    $('ticket').open = true; Room.enterShop(state.shop, state.challenge.mode === 'ticket'); go('room');
  }

  /* ---------- order ticket, pinned while you play ---------- */
  const STARS = n => `<span class="stars" role="img" aria-label="${t('{n} of 3 stars', { n })}">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
  const progress = () => ({ ids: state.bowl.map(b => b.id), broth: state.broth, spice: state.spice, total: null });
  function renderTicket() {
    const ch = state.challenge, box = $('ticket'); box.hidden = !ch || ch.mode === 'free' || !['room', 'tongs', 'till', 'broth'].includes(state.screen); if (box.hidden) return;
    const [head, list] = box.children, price = ch.rules?.find(r => r.type === 'price');
    if (ch.note) { head.textContent = t('Your note: {p}', { p: Challenge.euros(ch.note) }); list.replaceChildren(el('li', '', t('Get as close as you can without going over.'))); return; }
    const now = progress(), marks = ch.rules.map(r => Challenge.check(r, now));
    head.textContent = t('Order: {a}/{b}, {low} to {high}', { a: marks.filter(Boolean).length, b: ch.rules.length, low: Challenge.euros(price.low), high: Challenge.euros(price.high) });
    list.replaceChildren(...ch.rules.map((r, i) => el('li', marks[i] ? 'ok' : marks[i] === false && r.type === 'veggie' ? 'bad' : '', Challenge.describe(r))));
  }

  /* ---------- shops ---------- */
  function renderShops() {
    $('modes').replaceChildren(...Object.entries(MODES).map(([id, m]) => {
      const b = el('button', '', `<b>${t(m.name)} <span lang="zh">${m.zh}</span></b>${t(m.text)}`); b.setAttribute('aria-pressed', String(id === state.mode));
      b.onclick = () => { state.mode = id; press($('modes'), b); Sound.grab(); }; return b;
    }));
    $('passport-count').textContent = t('Passport {a}/{b}', { a: Passport.stamps, b: SHOPS.length });
    [...$('shop-list').children].forEach((card, i) => { const p = Passport.of(SHOPS[i].id); card.querySelector('.won').innerHTML = `${t('Order')} ${STARS(p.ticket)} ${t('Budget')} ${STARS(p.budget)}`; });
  }
  function openPassport() {
    $('passport-sum').textContent = t('{a} of {b} stamps, {c} of {d} stars', { a: Passport.stamps, b: SHOPS.length, c: Passport.stars, d: Passport.maxStars }) + (Passport.stars === Passport.maxStars ? '. ' + t('You have eaten all of malatang Paris.') : '');
    $('stamps').replaceChildren(...SHOPS.map(s => {
      const p = Passport.of(s.id), n = el('div', `page${p.date ? ' got' : ''}${p.ticket + p.budget === 6 ? ' gold' : ''}`, `<div class="seal"><b>${s.arr}</b><span lang="zh">${p.date ? '已吃' : '未到'}</span></div><strong>${s.name}</strong><small>${p.date ? Lang.date(p.date) : t('No stamp yet')}</small><small>${t('Order')} ${STARS(p.ticket)}</small><small>${t('Budget')} ${STARS(p.budget)}</small>`);
      n.style.setProperty('--c', s.color); return n;
    }));
    Room.stopKeys(); $('passport').showModal(); $('passport-title').focus(); $('passport').scrollTop = 0;
  }
  function showBest() {
    const best = localStorage.getItem('mala.best');
    $('best').textContent = best === null ? '' : t('Your closest guess so far: {p} off', { p: euro(+best) });
  }
  const minimum = s => s.min ? t('{n} g minimum', { n: s.min }) : '';
  const renderCards = () => $('shop-list').replaceChildren(...SHOPS.map(s => {
    const card = el('div', 'shop'); card.style.setProperty('--c', s.color);
    const open = el('button', 'open', `<span class="sign">${s.name}<span lang="zh">${s.zh}</span></span><span class="awning"></span>
      <span class="price">${euro(s.price)} <small>/ 100 g</small></span>
      <span class="where">${s.address}${s.min ? `<br>${minimum(s)}` : ''}<br>${t('{a} foods and {b} broths found', { a: s.menu.split(' ').length, b: s.broths.length })}${s.branch ? t(' ({b} branch)', { b: Lang.now === 'vi' ? parseInt(s.branch) : s.branch }) : ''}</span><span class="won"></span>`);
    open.onclick = () => { state.shop = s; for (const l of document.querySelectorAll('.shop-line')) l.textContent = `${s.name}, ${euro(s.price)} / 100 g${s.min ? `, ${minimum(s)}` : ''}`; enterShop(); };
    const src = el('a', '', t('Price: {s}', { s: t(s.src) })); src.href = s.url; src.target = '_blank'; src.rel = 'noopener';
    card.append(open, src, el('p', 'from', t('Menu: {s}', { s: t(s.menuSrc) }))); return card;
  }));
  /* ---------- language ---------- */
  function applyLang() {
    document.documentElement.lang = Lang.now;
    for (const n of document.querySelectorAll('[data-i18n]')) { n.dataset.i18n ||= n.textContent; n.textContent = t(n.dataset.i18n); } // the page ships in English, which is the key
    for (const n of document.querySelectorAll('[data-i18n-aria]')) n.setAttribute('aria-label', t(n.dataset.i18nAria));
    $('langs').replaceChildren(...Object.entries(Lang.NAMES).map(([id, name]) => { const b = el('button', '', name); b.lang = id; b.setAttribute('aria-pressed', String(id === Lang.now)); b.onclick = () => { Lang.set(id); applyLang(); [...$('langs').children].find(x => x.lang === id).focus(); }; return b; }));
    $('checked').textContent = t('Prices were collected online on {d} from listings, articles and visitor posts, some of them from 2024. Restaurants may have changed them since, and this list may not be complete.', { d: Lang.date(CHECKED) });
    $('unpriced').replaceChildren(...UNPRICED.map(u => el('li', '', `${u.name}, ${u.address} (${t(u.note)})`)));
    renderCards(); renderShops(); showBest(); soundLabel();
  }

  /* ---------- room ---------- */
  const SHELVES = CATEGORIES.map((_, i) => 'shelf' + i);
  const isTable = id => id.startsWith('table');
  const label = id => id === 'rack' ? t('Take a bowl and tongs') : id === 'till' ? t('Weigh my bowl') : isTable(id) ? t('Sit here') : t('Open: {s}', { s: CATEGORIES[+id[5]].name });
  function renderRoom() {
    const goals = { bowl: 'First, take a bowl and tongs from the rack on the left.', fill: state.bowl.length ? 'Keep filling from the fridge, or take your bowl to the till.' : 'Go to the fridge and fill your bowl.', seat: 'Your number is ready. Pick a free table.' };
    $('goal').textContent = t(goals[state.phase]); $('howto').hidden = state.phase !== 'bowl';
    Room.setActive({ bowl: ['rack'], fill: state.bowl.length ? [...SHELVES, 'till'] : SHELVES, seat: Object.keys(Room.stations).filter(isTable) }[state.phase]);
    Room.carry(state.phase === 'fill' ? 'clear' : null, state.bowl.map(b => b.id)); $('use').hidden = true;
    if (state.phase === 'seat' && state.challenge.mode === 'ticket') { $('goal').textContent = t('Join your friend at table 3.'); Room.setActive(['table2']); }
  }
  Room.on.near = id => { $('use').hidden = !id; if (id) $('use').textContent = label(id); };
  Room.on.use = id => {
    if (state.screen !== 'room') return;
    Room.stopKeys();
    if (id === 'rack') { state.phase = 'fill'; Sound.grab(); renderRoom(); }
    else if (id === 'till') go('till');
    else if (isTable(id)) { $('use').hidden = true; $('goal').textContent = t('Here it comes…'); Room.sit(id, () => { if (state.screen === 'room') go('bill'); }); }
    else { state.shelf = +id[5]; go('tongs'); }
  };
  $('use').onclick = () => Room.near && Room.on.use(Room.near);

  /* ---------- tongs ---------- */
  function renderTongs() {
    const n = CATEGORIES.length, i = state.shelf; const shelf = shelvesOf(state.shop)[i]; Tongs.open(shelf); $('pale').hidden = shelf.items.every(x => x.sure);
    $('prev-shelf').textContent = '← ' + CATEGORIES[(i + n - 1) % n].name; $('next-shelf').textContent = CATEGORIES[(i + 1) % n].name + ' →';
    Tongs.on.say(t('Hold to squeeze the tongs, carry, and let go over the bowl.'));
  }
  const turn = d => () => { Tongs.close(); state.shelf = (state.shelf + d + CATEGORIES.length) % CATEGORIES.length; renderTongs(); };
  $('prev-shelf').onclick = turn(-1); $('next-shelf').onclick = turn(1);
  $('step-back').onclick = () => { Tongs.close(); go('room'); };
  Tongs.on.say = msg => { $('tong-msg').textContent = msg; };
  Tongs.on.drop = (p, x, y) => {
    if (state.bowl.length >= MAX_PIECES || grams() + p.g > MAX_GRAMS) { Tongs.on.say(t('The bowl is full. Take something out, or go and weigh it.')); return false; }
    const piece = { uid: ++uid, id: p.id, g: p.g }; state.bowl.push(piece); Scene.add(p.id, piece.uid, x, y); renderTicket(); return true;
  };
  Tongs.on.lift = (x, y, rad) => Scene.near(x, y, rad, 3).map(id => { const [b] = state.bowl.splice(state.bowl.findIndex(q => q.uid === id), 1); Scene.remove(id); renderTicket(); return { id: b.id, g: b.g }; });

  /* ---------- input for the two canvas screens ---------- */
  const stage = $('stage');
  stage.addEventListener('pointerdown', e => { if (state.screen === 'room') Room.tap(e.clientX, e.clientY); if (state.screen === 'tongs') { stage.setPointerCapture(e.pointerId); Tongs.down(e); } });
  stage.addEventListener('pointermove', e => { if (state.screen === 'tongs') Tongs.move(e); });
  for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, () => { if (state.screen === 'tongs') Tongs.up(); });
  addEventListener('keydown', e => {
    if ($('passport').open) return;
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
    const { note } = state.challenge, said = note ? t('You have {p}.', { p: Challenge.euros(note) }) : t('Your guess is locked at {p}.', { p: euro(+$('guess').value) });
    state.guess = note ? null : +$('guess').value; $('guessing').hidden = true; $('weighed').hidden = false;
    $('weighed-msg').textContent = `${said} ${t('The scale is settling…')}`;
    const target = grams(), t0 = performance.now(), { min } = state.shop;
    (function roll(now) {
      if (state.screen !== 'till') return;
      const k = Math.max(0, Math.min(1, (now - t0) / 1300)); Scene.readout(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) return requestAnimationFrame(roll);
      $('weighed-msg').textContent = `${target} g. ${said}` + (min && target < min ? ' ' + t('That is under the {n} g minimum, so you pay for {n} g.', { n: min }) : '') + ' ' + t('The bill comes after the broth.');
    })(t0);
  };

  /* ---------- broth ---------- */
  const renderSpices = () => $('spices').replaceChildren(...SPICE.map((s, i) => {
    const b = el('button', '', `<b lang="zh">${s.zh}</b>${s.name}`); b.setAttribute('aria-pressed', String(i === state.spice));
    b.onclick = () => { state.spice = i; press($('spices'), b); Scene.spice(i, state.broth && BROTHS[state.broth].oily); Sound.grab(); renderTicket(); }; return b;
  }));
  $('to-seat').onclick = () => { state.phase = 'seat'; go('room'); };

  /* ---------- bill ---------- */
  function renderBill() {
    const { shop, guess } = state, g = grams(), { billed, total } = bill(shop, g), ch = state.challenge, off = guess === null ? null : Math.abs(guess - total);
    const r = Challenge.score(ch, { ...progress(), guess, total }), stamped = Passport.record(shop.id, ch.mode, r.stars);
    const note = ch.mode === 'ticket' ? r.line : ch.note ? `${t('{a} from a {b} note.', { a: euro(total), b: Challenge.euros(ch.note) })} ${r.line}` : `${off < .005 ? t('Exactly right.') : t('{p} off.', { p: euro(off) })} ${r.line}`;
    const extras = [...state.sides].map(i => shop.sides[i]), toPay = total + extras.reduce((s, x) => s + x[2], 0);
    const row = (a, b, cls = '') => `<div class="row ${cls}"><span>${a}</span><span>${b}</span></div>`;
    const lines = Object.values(ITEMS).map(it => { const got = state.bowl.filter(b => b.id === it.id); return got.length ? row(`${it.name} × ${got.length}`, `${got.reduce((s, b) => s + b.g, 0)} g`) : ''; }).join('');
    const elsewhere = SHOPS.map(s => ({ s, p: bill(s, g).total })).sort((a, b) => a.p - b.p).map(({ s, p }) => row(`${s.name} (${s.arr})`, euro(p), s === shop ? 'here' : '')).join('');
    $('receipt').innerHTML = `<h2>${shop.name}</h2><p class="c small">${shop.address}</p><hr>
      ${row(t('Weight'), `${g} g`)}${billed > g ? row(t('Billed at minimum'), `${billed} g`) : ''}${row(t('Price per 100 g'), euro(shop.price))}
      ${row(t('{b}, heat: {h}', { b: BROTHS[state.broth].name, h: SPICE[state.spice].name.toLowerCase() }), t('included'))}
      ${row(t(extras.length ? 'Your bowl' : 'Total'), euro(total), 'total')}${guess === null ? row(t('Your note'), euro(ch.note)) : row(t('Your guess'), euro(guess))}
      ${extras.length ? `<hr>${extras.map(x => row(t(x[0]), euro(x[2]))).join('')}${row(t('To pay'), euro(toPay), 'here')}` : ''}<hr>
      <div class="verdict"><div class="stamp" lang="zh">${r.zh}</div><div><h3>${r.title} ${STARS(r.stars)}</h3><p>${note}</p></div></div>
      ${r.checks ? `<ul class="checks">${r.checks.map(c => `<li class="${c.ok ? 'ok' : 'bad'}">${Challenge.describe(c.rule)}</li>`).join('')}</ul>` : ''}
      ${stamped ? `<p class="new-stamp">${t('New passport stamp: {s}, {a} of {b}', { s: shop.name, a: Passport.stamps, b: SHOPS.length })}</p>` : ''}<hr>
      <h3>${t('The same bowl around Paris')}</h3>${elsewhere}<hr><h3>${t('In your bowl')}</h3>${lines}`;
    $('receipt').scrollTop = 0; $('receipt').style.animation = 'none'; void $('receipt').offsetWidth; $('receipt').style.animation = '';
    $('retry').hidden = ch.mode === 'free' || r.stars === 3;
    const best = localStorage.getItem('mala.best');
    if (off !== null) if (best === null || off < +best) localStorage.setItem('mala.best', off.toFixed(2));
    for (let i = 0; i < 17; i++) setTimeout(Sound.tick, i * 100);
    setTimeout(() => { if (r.stars > 1) Sound.win(); else Sound.thud(); }, 1850);
  }
  $('again').onclick = () => enterShop();
  $('retry').onclick = () => enterShop(state.challenge);
  for (const b of document.querySelectorAll('[data-passport]')) b.onclick = openPassport;

  for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => go(b.dataset.go));
  const soundLabel = () => { $('sound').textContent = t(Sound.on ? 'Sound on' : 'Sound off'); $('sound').setAttribute('aria-pressed', String(Sound.on)); };
  $('sound').onclick = () => { Sound.toggle(); soundLabel(); };
  applyLang();
})();
