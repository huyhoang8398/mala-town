/* Challenge rules and the passport. No DOM here: game.js draws, this file decides.
   Tickets name only foods and shelves with a source for that shop (`sure`), never the typical fillers. */
const MODES = {
  ticket: { name: 'Order ticket', zh: '点单', text: 'A friend is waiting. Bring exactly what they asked for.' },
  budget: { name: 'Exact budget', zh: '预算', text: 'Spend your banknote as closely as you can, never over.' },
  free: { name: 'Just eat', zh: '随便吃', text: 'Any bowl you like. Guess the price.' },
};

const Challenge = (() => {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const MEATY = ['meat', 'made'];
  const euros = n => Lang.money(n, true);

  /* level 0–3 grows with the stamps won in this shop */
  function ticket(shop, level) {
    const veggie = Math.random() < .25, shelves = shelvesOf(shop).map(c => ({ ...c, items: c.items.filter(i => i.sure && !(veggie && MEATY.includes(c.id))) })).filter(c => c.items.length);
    const rules = [], used = new Set(); let need = 0;
    if (veggie) rules.push({ type: 'veggie' });
    const add = {
      food() { const c = pick(shelves.filter(q => !used.has(q.id))), i = c && pick(c.items); if (!i) return; used.add(c.id); const n = i.big ? 1 : 2 + Math.floor(Math.random() * 2); rules.push({ type: 'food', id: i.id, n }); need += n * i.g * 1.2; },
      shelf() { const c = pick(shelves.filter(q => !used.has(q.id) && q.items.some(i => !i.big))); if (!c) return; used.add(c.id); rules.push({ type: 'shelf', id: c.id, n: 3 + (level > 1) }); need += 5 * 18; },
      variety() { const n = 5 + level; rules.push({ type: 'variety', n }); need += n * 10; },
    };
    add.food(); (Math.random() < .5 ? add.shelf : add.food)(); if (level > 0) add.variety(); if (level > 1) add.food();
    rules.push(level > 0 && Math.random() < .5 ? { type: 'broth', id: pick(shop.broths) } : { type: 'heat', n: Math.floor(Math.random() * SPICE.length) });
    const grams = Math.max(shop.min || 250, need + 60) + Math.random() * 120, low = Math.ceil(shop.price * grams / 100);
    rules.push({ type: 'price', low, high: low + [5, 4, 3, 2][level] });
    return { mode: 'ticket', level, rules };
  }
  function budget(shop, level) {
    const floor = shop.price * (shop.min || 250) / 100 + 1, note = pick([10, 12, 15, 18, 20, 25].filter(n => n > floor));
    return { mode: 'budget', level, note: note + (level > 1 ? .5 : 0) };
  }
  const make = (mode, shop, level) => mode === 'ticket' ? ticket(shop, level) : mode === 'budget' ? budget(shop, level) : { mode: 'free', level: 0 };

  const describe = r => ({
    veggie: () => t('No meat, seafood, egg, balls or sausage'),
    food: () => t('{s}, at least {n}', { s: ITEMS[r.id].name, n: r.n }),
    shelf: () => t('{n} or more from this shelf: {s}', { n: r.n, s: CATEGORIES.find(c => c.id === r.id).name }),
    variety: () => t('At least {n} different foods', { n: r.n }),
    heat: () => t('Heat: {s}', { s: SPICE[r.n].name }),
    broth: () => t('Broth: {s}', { s: BROTHS[r.id].name }),
    price: () => t('Bowl costs {low} to {high}', { low: euros(r.low), high: euros(r.high) }),
  })[r.type]();
  /* true, false, or null while it cannot be known yet; price stays null until the bill, so weight never leaks */
  const check = (r, { ids, broth, spice, total }) => ({
    veggie: () => !ids.some(i => MEATY.includes(ITEMS[i].group)),
    food: () => ids.filter(i => i === r.id).length >= r.n,
    shelf: () => ids.filter(i => ITEMS[i].group === r.id).length >= r.n,
    variety: () => new Set(ids).size >= r.n,
    heat: () => broth == null ? null : spice === r.n,
    broth: () => broth == null ? null : broth === r.id,
    price: () => total == null ? null : total >= r.low && total <= r.high,
  })[r.type]();

  /* → { stars 0–3, zh, title, line, checks } */
  function score(ch, result) {
    const { guess, total } = result;
    if (ch.mode === 'ticket') {
      const checks = ch.rules.map(rule => ({ rule, ok: check(rule, result) }));
      const order = checks.every(c => c.rule.type === 'price' || c.ok), price = checks.find(c => c.rule.type === 'price').ok, close = Math.abs(guess - total) / total <= .1;
      const stars = order ? 1 + price + close : 0; // the order itself comes first
      const missed = checks.filter(c => !c.ok).length;
      const line = !order ? t('Your friend sighs. {n|1 thing is|{n} things are} not what they asked for.', { n: missed })
        : t(stars === 3 ? 'Right food, right price, sharp guess.' : !price ? 'Right food, wrong price.' : 'Right food and price. Your own guess was off by more than 10%.');
      return { stars, checks, line, zh: ['不对', '还行', '满意', '完美'][stars], title: t(['Wrong order', 'Order delivered', 'Happy friend', 'Perfect order'][stars]) };
    }
    if (ch.mode === 'budget') {
      const left = Math.round((ch.note - total) * 100) / 100, k = left / ch.note, [a, b, c] = ch.level ? [.03, .08, .18] : [.05, .12, .25];
      const stars = left < 0 ? 0 : k <= a ? 3 : k <= b ? 2 : k <= c ? 1 : 0;
      const line = left < 0 ? t('{p} too much. The cashier raises an eyebrow.', { p: Lang.money(-left) }) : left === 0 ? t('Not a cent left.') : t('{p} left over.', { p: Lang.money(left) });
      return { stars, line, zh: left < 0 ? '超支' : ['太省', '还行', '精打', '神算'][stars], title: t(left < 0 ? 'Over budget' : ['Still hungry', 'Within budget', 'Careful spender', 'To the cent, almost'][stars]) };
    }
    const r = rate(guess, total), err = Math.abs(guess - total) / total;
    return { ...r, stars: err <= .03 ? 3 : err <= .08 ? 2 : err <= .18 ? 1 : 0 };
  }
  return { make, describe, check, score, euros };
})();

/* One stamp per restaurant, for the first starred ticket or budget bowl. Best stars are kept per mode. */
const Passport = (() => {
  const KEY = 'mala.passport'; let book = {};
  try { const b = JSON.parse(localStorage.getItem(KEY)); if (b && typeof b === 'object') book = b; } catch { /* unreadable save: start a new passport */ }
  const of = id => ({ ticket: 0, budget: 0, wins: 0, date: null, ...book[id] });
  return {
    of,
    level: id => Math.min(3, of(id).wins),
    get stamps() { return SHOPS.filter(s => of(s.id).date).length; },
    get stars() { return SHOPS.reduce((n, s) => n + of(s.id).ticket + of(s.id).budget, 0); },
    maxStars: SHOPS.length * 6,
    /* returns true when this earns the restaurant's first stamp */
    record(id, mode, stars) {
      if (mode === 'free' || !stars) return false;
      const p = of(id), first = !p.date; p[mode] = Math.max(p[mode], stars); if (stars > 1) p.wins++; if (first) p.date = new Date().toISOString();
      book[id] = p; try { localStorage.setItem(KEY, JSON.stringify(book)); } catch { /* storage full or blocked: keep playing */ }
      return first;
    },
  };
})();
